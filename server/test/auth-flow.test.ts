import type { IncomingMessage, Server } from 'node:http';
import type { AddressInfo } from 'node:net';

import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { Pool } from 'pg';

const testDbUrl = process.env.TEST_DATABASE_URL;
const CLIENT_URL = 'http://localhost:3000';
const CALLBACK_URL = 'http://localhost:4000/api/auth/github/callback';
const SESSION_SECRET = 'test-session-secret-with-enough-entropy';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

interface StubProfile {
  id: string;
  login: string;
  name: string;
  avatar_url: string;
}

class CookieJar {
  private cookies = new Map<string, string>();
  lastSetCookie = '';

  store(response: Response): void {
    const setCookies = response.headers.getSetCookie();

    this.lastSetCookie = setCookies.join('\n');

    for (const setCookie of setCookies) {
      const [pair] = setCookie.split(';');
      const separator = pair.indexOf('=');

      if (separator === -1) {
        continue;
      }

      const name = pair.slice(0, separator).trim();
      const value = pair.slice(separator + 1).trim();
      const cleared =
        value === '' ||
        setCookie.includes('Max-Age=0') ||
        setCookie.includes('Expires=Thu, 01 Jan 1970 00:00:00 GMT');

      if (cleared) {
        this.cookies.delete(name);
      } else {
        this.cookies.set(name, value);
      }
    }
  }

  getCookie(name: string): string | undefined {
    return this.cookies.get(name);
  }

  header(): string {
    return [...this.cookies].map(([name, value]) => `${name}=${value}`).join('; ');
  }
}

function listen(server: Server): Promise<number> {
  return new Promise(resolve => {
    server.listen(0, '127.0.0.1', () => {
      resolve((server.address() as AddressInfo).port);
    });
  });
}

function close(server: Server): Promise<void> {
  return new Promise(resolve => {
    server.close(() => resolve());
  });
}

function readBody(req: IncomingMessage): Promise<string> {
  return new Promise((resolve, reject) => {
    let body = '';

    req.setEncoding('utf8');
    req.on('data', chunk => {
      body += chunk;
    });
    req.on('end', () => resolve(body));
    req.on('error', reject);
  });
}

function sessionIdFromCookieValue(value: string | undefined): string {
  assert.ok(value, 'expected a session cookie value');

  const decoded = decodeURIComponent(value);

  assert.ok(decoded.startsWith('s:'), 'expected a signed session cookie');

  const unsigned = decoded.slice(2);
  const separator = unsigned.lastIndexOf('.');

  assert.notEqual(separator, -1, 'expected a signed session cookie');

  return unsigned.slice(0, separator);
}

function signedSessionCookie(sid: string): string {
  const signature = createHmac('sha256', SESSION_SECRET)
    .update(sid)
    .digest('base64')
    .replace(/=+$/, '');
  const signed = `s:${sid}.${signature}`;

  return `connect.sid=${encodeURIComponent(signed)}`;
}

describe(
  'auth flow through the Node listener',
  { skip: testDbUrl ? false : 'TEST_DATABASE_URL is not set' },
  () => {
    const suffix = `${Date.now()}-${randomBytes(4).toString('hex')}`;
    const profiles: Record<'a' | 'b', StubProfile> = {
      a: {
        id: `stub-a-${suffix}`,
        login: `stub-user-a-${suffix}`,
        name: 'Stub User A',
        avatar_url: 'https://example.com/a.png',
      },
      b: {
        id: `stub-b-${suffix}`,
        login: `stub-user-b-${suffix}`,
        name: 'Stub User B',
        avatar_url: 'https://example.com/b.png',
      },
    };

    const authCodes = new Map<string, StubProfile>();
    const accessTokens = new Map<string, StubProfile>();
    const createdGithubIds = new Set<string>();
    const createdSessionIds: string[] = [];

    let nextProfile: StubProfile = profiles.a;
    let codeCounter = 0;
    let githubServer: Server;
    let appServer: Server;
    let baseUrl: string;
    let prisma: typeof import('../lib/prisma.js').prisma;
    let closeSessionStore: () => Promise<void>;
    let pool: Pool;

    before(async () => {
      githubServer = createServer(async (req, res) => {
        const url = new URL(req.url ?? '/', 'http://localhost');

        try {
          if (req.method === 'GET' && url.pathname === '/login/oauth/authorize') {
            const redirectUri = url.searchParams.get('redirect_uri') ?? '';
            const state = url.searchParams.get('state') ?? '';
            const code = `stub-code-${codeCounter++}`;

            authCodes.set(code, nextProfile);

            const location = `${redirectUri}?code=${encodeURIComponent(code)}&state=${encodeURIComponent(state)}`;

            res.writeHead(302, { Location: location });
            res.end();
            return;
          }

          if (req.method === 'POST' && url.pathname === '/login/oauth/access_token') {
            const params = new URLSearchParams(await readBody(req));
            const code = params.get('code') ?? '';
            const profile = authCodes.get(code);

            if (!profile) {
              res.writeHead(400, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ error: 'invalid_grant' }));
              return;
            }

            authCodes.delete(code);

            const token = `stub-token-${randomBytes(8).toString('hex')}`;

            accessTokens.set(token, profile);

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify({ access_token: token, token_type: 'bearer' }));
            return;
          }

          if (req.method === 'GET' && url.pathname === '/user') {
            const authorization = req.headers.authorization ?? '';
            const token = authorization.replace(/^Bearer\s+/i, '');
            const profile = accessTokens.get(token);

            if (!profile) {
              res.writeHead(401, { 'Content-Type': 'application/json' });
              res.end(JSON.stringify({ message: 'Bad credentials' }));
              return;
            }

            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(profile));
            return;
          }

          res.writeHead(404);
          res.end();
        } catch (error) {
          res.writeHead(500, { 'Content-Type': 'application/json' });
          res.end(
            JSON.stringify({ error: error instanceof Error ? error.message : 'Stub failure' })
          );
        }
      });

      const githubPort = await listen(githubServer);
      const githubUrl = `http://127.0.0.1:${githubPort}`;

      process.env.DATABASE_URL = testDbUrl;
      process.env.CLIENT_URL = CLIENT_URL;
      process.env.GITHUB_CLIENT_ID = 'stub-client-id';
      process.env.GITHUB_CLIENT_SECRET = 'stub-client-secret';
      process.env.GITHUB_CALLBACK_URL = CALLBACK_URL;
      process.env.GITHUB_AUTHORIZATION_URL = `${githubUrl}/login/oauth/authorize`;
      process.env.GITHUB_TOKEN_URL = `${githubUrl}/login/oauth/access_token`;
      process.env.GITHUB_USER_PROFILE_URL = `${githubUrl}/user`;
      process.env.SESSION_SECRET = SESSION_SECRET;

      const { createNodeServer } = await import('../src/http-server.js');
      const prismaModule = await import('../lib/prisma.js');
      const sessionModule = await import('../src/auth/session.js');

      prisma = prismaModule.prisma;
      closeSessionStore = sessionModule.closeSessionStore;
      pool = new Pool({ connectionString: testDbUrl });

      appServer = createNodeServer();
      const appPort = await listen(appServer);
      baseUrl = `http://127.0.0.1:${appPort}`;
    });

    after(async () => {
      await close(appServer);
      await close(githubServer);

      if (createdSessionIds.length > 0) {
        await pool.query('DELETE FROM "session" WHERE sid = ANY($1::text[])', [createdSessionIds]);
      }

      if (createdGithubIds.size > 0) {
        await prisma.user.deleteMany({ where: { githubId: { in: [...createdGithubIds] } } });
      }

      await pool.end();
      await prisma.$disconnect();
      await closeSessionStore();
    });

    async function startLogin(jar: CookieJar): Promise<string> {
      const response = await fetch(`${baseUrl}/api/auth/github`, { redirect: 'manual' });

      assert.equal(response.status, 302);

      const location = response.headers.get('location');

      assert.ok(location, 'expected a redirect to GitHub');

      jar.store(response);

      const cookie = jar.getCookie('connect.sid');

      if (cookie) {
        createdSessionIds.push(sessionIdFromCookieValue(cookie));
      }

      return location;
    }

    async function followStubAuthorize(authorizeLocation: string): Promise<URL> {
      const stubResponse = await fetch(authorizeLocation, { redirect: 'manual' });
      const callbackLocation = stubResponse.headers.get('location');

      assert.equal(stubResponse.status, 302);
      assert.ok(callbackLocation, 'expected the stub provider to redirect back');

      return new URL(callbackLocation);
    }

    async function completeLogin(
      jar: CookieJar,
      profile: StubProfile
    ): Promise<{ userId: number; cookie: string | undefined; callbackUrl: URL }> {
      nextProfile = profile;
      createdGithubIds.add(profile.id);

      const authorizeLocation = await startLogin(jar);
      const beforeCookie = jar.getCookie('connect.sid');
      const callbackUrl = await followStubAuthorize(authorizeLocation);
      const callbackResponse = await fetch(
        `${baseUrl}${callbackUrl.pathname}${callbackUrl.search}`,
        { redirect: 'manual', headers: { Cookie: jar.header() } }
      );

      assert.equal(callbackResponse.status, 302);
      assert.equal(callbackResponse.headers.get('location'), CLIENT_URL);

      const setCookie = callbackResponse.headers.getSetCookie().join('\n');

      assert.match(setCookie, /connect\.sid=/);
      assert.match(setCookie, /HttpOnly/);
      assert.match(setCookie, /SameSite=Lax/);
      assert.match(setCookie, /Path=\//);
      const expiresMatch = /Expires=([^;]+)/.exec(setCookie);
      assert.ok(expiresMatch, 'session cookie should include an Expires attribute');

      const expiresAt = Date.parse(expiresMatch[1]);
      assert.ok(Number.isFinite(expiresAt), 'session cookie should have a valid Expires date');
      assert.ok(
        Math.abs(expiresAt - Date.now() - SEVEN_DAYS_MS) <= 60_000,
        'session cookie should expire in seven days'
      );

      jar.store(callbackResponse);

      const rotatedCookie = jar.getCookie('connect.sid');

      assert.ok(rotatedCookie);
      assert.notEqual(rotatedCookie, beforeCookie, 'session id should rotate');
      createdSessionIds.push(sessionIdFromCookieValue(rotatedCookie));

      const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: jar.header() },
      });
      const meBody = (await meResponse.json()) as {
        user: Record<string, unknown>;
      };

      assert.equal(meResponse.status, 200);

      return { userId: meBody.user.id as number, cookie: rotatedCookie, callbackUrl };
    }

    async function assertNoLogin(jar: CookieJar): Promise<void> {
      const response = await fetch(`${baseUrl}/api/auth/me`, {
        headers: jar.header() ? { Cookie: jar.header() } : undefined,
      });

      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: 'Unauthorized' });
    }

    it('GET /api/health returns 200 through the listener without touching the session chain', async () => {
      const response = await fetch(`${baseUrl}/api/health`);

      assert.equal(response.status, 200);
      assert.deepEqual(await response.json(), { ok: true, db: 'up' });
      assert.equal(response.headers.getSetCookie().length, 0);
    });

    it('GET /api/auth/me returns 401 without a session', async () => {
      const response = await fetch(`${baseUrl}/api/auth/me`);

      assert.equal(response.status, 401);
      assert.deepEqual(await response.json(), { error: 'Unauthorized' });
    });

    it('GET /api/auth/github redirects with the configured callback and a session-bound state', async () => {
      const jar = new CookieJar();
      const authorizeLocation = await startLogin(jar);
      const authorizeUrl = new URL(authorizeLocation);

      assert.equal(authorizeUrl.origin, new URL(process.env.GITHUB_AUTHORIZATION_URL!).origin);
      assert.equal(authorizeUrl.searchParams.get('redirect_uri'), CALLBACK_URL);
      assert.ok(authorizeUrl.searchParams.get('state'), 'state param is required');
      assert.ok(jar.getCookie('connect.sid'), 'session cookie is required');
      assert.match(jar.lastSetCookie, /HttpOnly/);
      assert.match(jar.lastSetCookie, /SameSite=Lax/);
      assert.match(jar.lastSetCookie, /Path=\//);
    });

    it('completes login, rotates the session, returns /me fields and reuses the account', async () => {
      const firstJar = new CookieJar();
      const first = await completeLogin(firstJar, profiles.a);

      const meResponse = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: firstJar.header() },
      });
      const meBody = (await meResponse.json()) as { user: Record<string, unknown> };

      assert.equal(meResponse.status, 200);
      assert.deepEqual(Object.keys(meBody.user).sort(), [
        'avatarUrl',
        'bio',
        'createdAt',
        'displayName',
        'id',
        'username',
      ]);
      assert.equal(meBody.user.username, profiles.a.login);
      assert.equal(meBody.user.displayName, profiles.a.name);
      assert.equal(meBody.user.avatarUrl, profiles.a.avatar_url);
      assert.equal(meBody.user.bio, null);

      const secondJar = new CookieJar();
      const second = await completeLogin(secondJar, profiles.a);

      assert.equal(second.userId, first.userId, 'second sign-in must reuse the user');

      const count = await prisma.user.count({ where: { githubId: profiles.a.id } });

      assert.equal(count, 1);

      const otherMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: secondJar.header() },
      });

      assert.equal(otherMe.status, 200);
      assert.equal(((await otherMe.json()) as { user: { id: number } }).user.id, first.userId);
    });

    it('returns each user to their own cookie jar', async () => {
      const jarA = new CookieJar();
      const a = await completeLogin(jarA, profiles.a);
      const jarB = new CookieJar();
      const b = await completeLogin(jarB, profiles.b);

      assert.notEqual(a.userId, b.userId);

      const meA = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: jarA.header() },
      });
      const meB = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: jarB.header() },
      });

      assert.equal(meA.status, 200);
      assert.equal(meB.status, 200);
      assert.equal(
        ((await meA.json()) as { user: { username: string } }).user.username,
        profiles.a.login
      );
      assert.equal(
        ((await meB.json()) as { user: { username: string } }).user.username,
        profiles.b.login
      );
    });

    it('accepts an unexpired session in the previous Express store format', async () => {
      const jar = new CookieJar();
      const { userId } = await completeLogin(jar, profiles.a);
      const sid = randomBytes(24).toString('hex');
      const expires = new Date(Date.now() + 24 * 60 * 60 * 1000);
      const session = {
        cookie: {
          originalMaxAge: 7 * 24 * 60 * 60 * 1000,
          expires: expires.toISOString(),
          secure: false,
          httpOnly: true,
          path: '/',
          sameSite: 'lax',
        },
        passport: { user: userId },
      };

      await pool.query('INSERT INTO "session" (sid, sess, expire) VALUES ($1, $2, $3)', [
        sid,
        JSON.stringify(session),
        expires,
      ]);
      createdSessionIds.push(sid);

      const response = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: signedSessionCookie(sid) },
      });

      assert.equal(response.status, 200);
      assert.equal(((await response.json()) as { user: { id: number } }).user.id, userId);
    });

    it('rejects denied, missing, mismatched and replayed state without logging in', async () => {
      const missingState = await fetch(`${baseUrl}/api/auth/github/callback?code=stub-code`, {
        redirect: 'manual',
      });

      assert.equal(missingState.status, 302);
      assert.equal(missingState.headers.get('location'), `${CLIENT_URL}/login`);

      const mismatchJar = new CookieJar();
      nextProfile = profiles.a;
      createdGithubIds.add(profiles.a.id);

      const mismatchAuthorize = await startLogin(mismatchJar);
      const mismatchCallbackUrl = await followStubAuthorize(mismatchAuthorize);
      const tampered = new URL(mismatchCallbackUrl);

      tampered.searchParams.set('state', 'tampered-state');

      const mismatchResponse = await fetch(`${baseUrl}${tampered.pathname}${tampered.search}`, {
        redirect: 'manual',
        headers: { Cookie: mismatchJar.header() },
      });

      assert.equal(mismatchResponse.status, 302);
      assert.equal(mismatchResponse.headers.get('location'), `${CLIENT_URL}/login`);
      await assertNoLogin(mismatchJar);

      const originalCallbackAfterMismatch = await fetch(
        `${baseUrl}${mismatchCallbackUrl.pathname}${mismatchCallbackUrl.search}`,
        { redirect: 'manual', headers: { Cookie: mismatchJar.header() } }
      );

      assert.equal(originalCallbackAfterMismatch.status, 302);
      assert.equal(originalCallbackAfterMismatch.headers.get('location'), `${CLIENT_URL}/login`);
      await assertNoLogin(mismatchJar);

      const denialJar = new CookieJar();
      nextProfile = profiles.a;

      const denialAuthorize = await startLogin(denialJar);
      const denialCallbackUrl = await followStubAuthorize(denialAuthorize);
      const denied = new URL(`${baseUrl}/api/auth/github/callback`);

      denied.searchParams.set('error', 'access_denied');
      denied.searchParams.set('state', denialCallbackUrl.searchParams.get('state') ?? '');

      const denialResponse = await fetch(denied, {
        redirect: 'manual',
        headers: { Cookie: denialJar.header() },
      });

      assert.equal(denialResponse.status, 302);
      assert.equal(denialResponse.headers.get('location'), `${CLIENT_URL}/login`);
      await assertNoLogin(denialJar);

      const replayJar = new CookieJar();
      nextProfile = profiles.a;

      const replayAuthorize = await startLogin(replayJar);
      const preLoginCookie = replayJar.getCookie('connect.sid');

      assert.ok(preLoginCookie);

      const replayCallbackUrl = await followStubAuthorize(replayAuthorize);
      const firstCallback = await fetch(
        `${baseUrl}${replayCallbackUrl.pathname}${replayCallbackUrl.search}`,
        { redirect: 'manual', headers: { Cookie: replayJar.header() } }
      );

      assert.equal(firstCallback.status, 302);
      assert.equal(firstCallback.headers.get('location'), CLIENT_URL);

      replayJar.store(firstCallback);

      const rotatedCookie = replayJar.getCookie('connect.sid');

      assert.ok(rotatedCookie);
      assert.notEqual(rotatedCookie, preLoginCookie);
      createdSessionIds.push(sessionIdFromCookieValue(rotatedCookie));

      const oldCookieHeader = `connect.sid=${preLoginCookie}`;
      const replayResponse = await fetch(
        `${baseUrl}${replayCallbackUrl.pathname}${replayCallbackUrl.search}`,
        { redirect: 'manual', headers: { Cookie: oldCookieHeader } }
      );

      assert.equal(replayResponse.status, 302);
      assert.equal(replayResponse.headers.get('location'), `${CLIENT_URL}/login`);

      const replayedMe = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: oldCookieHeader },
      });

      assert.equal(replayedMe.status, 401);

      const currentJarReplay = await fetch(
        `${baseUrl}${replayCallbackUrl.pathname}${replayCallbackUrl.search}`,
        { redirect: 'manual', headers: { Cookie: replayJar.header() } }
      );

      assert.equal(currentJarReplay.status, 302);
      assert.equal(currentJarReplay.headers.get('location'), `${CLIENT_URL}/login`);
    });

    it('logout clears the cookie, deletes the stored session and rejects old cookies', async () => {
      const jar = new CookieJar();
      const { cookie } = await completeLogin(jar, profiles.a);
      const oldCookieValue = cookie;

      assert.ok(oldCookieValue);

      const sid = sessionIdFromCookieValue(oldCookieValue);
      const oldCookie = `connect.sid=${oldCookieValue}`;
      const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: jar.header(), Origin: CLIENT_URL },
      });

      assert.equal(logoutResponse.status, 200);
      assert.deepEqual(await logoutResponse.json(), { ok: true });

      const setCookie = logoutResponse.headers.getSetCookie().join('\n');

      assert.match(setCookie, /connect\.sid=;/);
      assert.match(setCookie, /Path=\//);
      assert.match(setCookie, /Expires=Thu, 01 Jan 1970 00:00:00 GMT/);

      jar.store(logoutResponse);

      assert.equal(jar.header(), '', 'cookie jar should drop the cleared cookie');

      const stored = await pool.query('SELECT 1 FROM "session" WHERE sid = $1', [sid]);

      assert.equal(stored.rowCount, 0, 'session row should be removed');

      const meWithOldCookie = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: oldCookie },
      });

      assert.equal(meWithOldCookie.status, 401);
    });

    it('logout returns 401 when signed out and rejects cross-origin requests', async () => {
      const signedOut = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });

      assert.equal(signedOut.status, 401);
      assert.deepEqual(await signedOut.json(), { error: 'Unauthorized' });

      const jar = new CookieJar();

      await completeLogin(jar, profiles.b);

      const crossOrigin = await fetch(`${baseUrl}/api/auth/logout`, {
        method: 'POST',
        headers: { Cookie: jar.header(), Origin: 'https://evil.example' },
      });

      assert.equal(crossOrigin.status, 403);

      const meAfter = await fetch(`${baseUrl}/api/auth/me`, {
        headers: { Cookie: jar.header() },
      });

      assert.equal(meAfter.status, 200);
    });

    it('unknown routes return 404', async () => {
      const response = await fetch(`${baseUrl}/api/false-route`);

      assert.equal(response.status, 404);
      assert.deepEqual(await response.json(), { error: 'Route not found' });
    });
  }
);
