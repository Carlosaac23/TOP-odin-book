import 'dotenv/config';
import type { Application } from 'express';
import type { IncomingMessage, Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Response as TestResponse } from 'supertest';

import assert from 'node:assert/strict';
import { createHmac, randomBytes } from 'node:crypto';
import { createServer } from 'node:http';
import { after, before, describe, it } from 'node:test';
import { Pool } from 'pg';
import request from 'supertest';

const testDbUrl = process.env.TEST_DATABASE_URL;
const CLIENT_URL = 'http://localhost:3000';
const CALLBACK_URL = 'http://localhost:4000/api/auth/github/callback';
const SESSION_SECRET = 'test-session-secret-with-enough-entropy';
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

type BrowserAgent = ReturnType<typeof request.agent>;

interface StubProfile {
  id: string;
  login: string;
  name: string;
  avatar_url: string;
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

function setCookieHeaders(response: TestResponse): string[] {
  const header = response.headers['set-cookie'] as string | string[] | undefined;

  if (!header) {
    return [];
  }

  return Array.isArray(header) ? header : [header];
}

function cookieValue(response: TestResponse, name: string): string | undefined {
  for (const setCookie of setCookieHeaders(response)) {
    const [pair = ''] = setCookie.split(';');
    const separator = pair.indexOf('=');

    if (separator === -1) {
      continue;
    }

    if (pair.slice(0, separator).trim() === name) {
      return pair.slice(separator + 1).trim();
    }
  }

  return undefined;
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
  'auth flow through the Express app',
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
    let app: Application;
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
      process.env.DIRECT_URL = testDbUrl;
      process.env.CLIENT_URL = CLIENT_URL;
      process.env.GITHUB_CLIENT_ID = 'stub-client-id';
      process.env.GITHUB_CLIENT_SECRET = 'stub-client-secret';
      process.env.GITHUB_CALLBACK_URL = CALLBACK_URL;
      process.env.GITHUB_AUTHORIZATION_URL = `${githubUrl}/login/oauth/authorize`;
      process.env.GITHUB_TOKEN_URL = `${githubUrl}/login/oauth/access_token`;
      process.env.GITHUB_USER_PROFILE_URL = `${githubUrl}/user`;
      process.env.SESSION_SECRET = SESSION_SECRET;

      const appModule = await import('../src/app.js');
      const sessionModule = await import('../src/auth/session.js');
      const passportModule = await import('../src/auth/passport.js');
      const githubStrategy = (
        passportModule.default as unknown as {
          _strategy(name: string): {
            _oauth2: { _authorizeUrl: string; _accessTokenUrl: string };
            _userProfileURL: string;
          };
        }
      )._strategy('github');

      githubStrategy._oauth2._authorizeUrl = `${githubUrl}/login/oauth/authorize`;
      githubStrategy._oauth2._accessTokenUrl = `${githubUrl}/login/oauth/access_token`;
      githubStrategy._userProfileURL = `${githubUrl}/user`;

      app = appModule.app;
      closeSessionStore = sessionModule.closeSessionStore;
      pool = new Pool({ connectionString: testDbUrl });
    });

    async function findPost(id: number) {
      const result = await pool.query<{ id: number; authorId: number; body: string }>(
        'SELECT "id", "authorId", "body" FROM "posts" WHERE "id" = $1',
        [id]
      );

      return result.rows[0] ?? null;
    }

    after(async () => {
      await close(githubServer);

      if (createdSessionIds.length > 0) {
        await pool.query('DELETE FROM "session" WHERE sid = ANY($1::text[])', [createdSessionIds]);
      }

      if (createdGithubIds.size > 0) {
        await pool.query('DELETE FROM "users" WHERE "githubId" = ANY($1::text[])', [
          [...createdGithubIds],
        ]);
      }

      await pool.end();
      await closeSessionStore();
    });

    async function startLogin(agent: BrowserAgent): Promise<{
      location: string;
      cookie: string | undefined;
      setCookie: string[];
    }> {
      const response = await agent.get('/api/auth/github').redirects(0);

      assert.equal(response.status, 302);

      const location = response.headers.location;

      assert.ok(location, 'expected a redirect to GitHub');

      const cookie = cookieValue(response, 'connect.sid');

      if (cookie) {
        createdSessionIds.push(sessionIdFromCookieValue(cookie));
      }

      return { location, cookie, setCookie: setCookieHeaders(response) };
    }

    async function followStubAuthorize(authorizeLocation: string): Promise<URL> {
      const stubResponse = await fetch(authorizeLocation, { redirect: 'manual' });
      const callbackLocation = stubResponse.headers.get('location');

      assert.equal(stubResponse.status, 302);
      assert.ok(callbackLocation, 'expected the stub provider to redirect back');

      return new URL(callbackLocation);
    }

    async function completeLogin(
      agent: BrowserAgent,
      profile: StubProfile
    ): Promise<{ userId: number; cookie: string | undefined; callbackUrl: URL }> {
      nextProfile = profile;
      createdGithubIds.add(profile.id);

      const login = await startLogin(agent);
      const beforeCookie = login.cookie;
      const callbackUrl = await followStubAuthorize(login.location);
      const callbackResponse = await agent
        .get(`${callbackUrl.pathname}${callbackUrl.search}`)
        .redirects(0);

      assert.equal(callbackResponse.status, 302);
      assert.equal(callbackResponse.headers.location, CLIENT_URL);

      const setCookie = setCookieHeaders(callbackResponse).join('\n');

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

      const rotatedCookie = cookieValue(callbackResponse, 'connect.sid');

      assert.ok(rotatedCookie);
      assert.notEqual(rotatedCookie, beforeCookie, 'session id should rotate');
      createdSessionIds.push(sessionIdFromCookieValue(rotatedCookie));

      const meResponse = await agent.get('/api/auth/me');
      const meBody = meResponse.body as { data: Record<string, unknown> };

      assert.equal(meResponse.status, 200);

      return { userId: meBody.data.id as number, cookie: rotatedCookie, callbackUrl };
    }

    async function assertNoLogin(agent: BrowserAgent): Promise<void> {
      const response = await agent.get('/api/auth/me');

      assert.equal(response.status, 401);
      assert.deepEqual(response.body, {
        success: false,
        message: 'Authentication required',
        error: { code: 'UNAUTHORIZED' },
      });
    }

    it('GET /api/health returns 200 without a session cookie', async () => {
      const response = await request(app).get('/api/health');

      assert.equal(response.status, 200);
      assert.deepEqual(response.body, {
        success: true,
        message: 'Service is healthy',
        data: { db: 'up' },
      });
      assert.deepEqual(setCookieHeaders(response), []);
    });

    it('GET /api/auth/me returns 401 without a session', async () => {
      const response = await request(app).get('/api/auth/me');

      assert.equal(response.status, 401);
      assert.deepEqual(response.body, {
        success: false,
        message: 'Authentication required',
        error: { code: 'UNAUTHORIZED' },
      });
    });

    it('GET /api/auth/github redirects with the configured callback and a session-bound state', async () => {
      const agent = request.agent(app);
      const { location, cookie, setCookie } = await startLogin(agent);
      const authorizeUrl = new URL(location);

      assert.equal(authorizeUrl.origin, new URL(process.env.GITHUB_AUTHORIZATION_URL!).origin);
      assert.equal(authorizeUrl.searchParams.get('redirect_uri'), CALLBACK_URL);
      assert.ok(authorizeUrl.searchParams.get('state'), 'state param is required');
      assert.ok(cookie, 'session cookie is required');
      assert.match(setCookie.join('\n'), /HttpOnly/);
      assert.match(setCookie.join('\n'), /SameSite=Lax/);
      assert.match(setCookie.join('\n'), /Path=\//);
    });

    it('completes login, rotates the session, returns /me fields and reuses the account', async () => {
      const firstAgent = request.agent(app);
      const first = await completeLogin(firstAgent, profiles.a);

      const meResponse = await firstAgent.get('/api/auth/me');
      const meBody = meResponse.body as { data: Record<string, unknown> };

      assert.equal(meResponse.status, 200);
      assert.deepEqual(Object.keys(meBody.data).sort(), [
        'avatarUrl',
        'bio',
        'createdAt',
        'displayName',
        'id',
        'username',
      ]);
      assert.equal(meBody.data.username, profiles.a.login);
      assert.equal(meBody.data.displayName, profiles.a.name);
      assert.equal(meBody.data.avatarUrl, profiles.a.avatar_url);
      assert.equal(meBody.data.bio, null);

      const secondAgent = request.agent(app);
      const second = await completeLogin(secondAgent, profiles.a);

      assert.equal(second.userId, first.userId, 'second sign-in must reuse the user');

      const countResult = await pool.query<{ count: number }>(
        'SELECT COUNT(*)::int AS count FROM "users" WHERE "githubId" = $1',
        [profiles.a.id]
      );

      assert.equal(countResult.rows[0]?.count, 1);

      const otherMe = await secondAgent.get('/api/auth/me');

      assert.equal(otherMe.status, 200);
      assert.equal((otherMe.body as { data: { id: number } }).data.id, first.userId);
    });

    it('returns each user to their own cookie jar', async () => {
      const agentA = request.agent(app);
      const a = await completeLogin(agentA, profiles.a);
      const agentB = request.agent(app);
      const b = await completeLogin(agentB, profiles.b);

      assert.notEqual(a.userId, b.userId);

      const meA = await agentA.get('/api/auth/me');
      const meB = await agentB.get('/api/auth/me');

      assert.equal(meA.status, 200);
      assert.equal(meB.status, 200);
      assert.equal((meA.body as { data: { username: string } }).data.username, profiles.a.login);
      assert.equal((meB.body as { data: { username: string } }).data.username, profiles.b.login);
    });

    it('accepts an unexpired session in the previous store format', async () => {
      const agent = request.agent(app);
      const { userId } = await completeLogin(agent, profiles.a);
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

      const response = await request(app)
        .get('/api/auth/me')
        .set('Cookie', signedSessionCookie(sid));

      assert.equal(response.status, 200);
      assert.equal((response.body as { data: { id: number } }).data.id, userId);
    });

    it('rejects denied, missing, mismatched and replayed state without logging in', async () => {
      const missingState = await request(app)
        .get('/api/auth/github/callback?code=stub-code')
        .redirects(0);

      assert.equal(missingState.status, 302);
      assert.equal(missingState.headers.location, `${CLIENT_URL}/login`);

      const mismatchAgent = request.agent(app);
      nextProfile = profiles.a;
      createdGithubIds.add(profiles.a.id);

      const mismatchLogin = await startLogin(mismatchAgent);
      const mismatchCallbackUrl = await followStubAuthorize(mismatchLogin.location);
      const tampered = new URL(mismatchCallbackUrl);

      tampered.searchParams.set('state', 'tampered-state');

      const mismatchResponse = await mismatchAgent
        .get(`${tampered.pathname}${tampered.search}`)
        .redirects(0);

      assert.equal(mismatchResponse.status, 302);
      assert.equal(mismatchResponse.headers.location, `${CLIENT_URL}/login`);
      await assertNoLogin(mismatchAgent);

      assert.ok(mismatchLogin.cookie, 'expected a pre-login session cookie');

      const originalCallbackAfterMismatch = await request(app)
        .get(`${mismatchCallbackUrl.pathname}${mismatchCallbackUrl.search}`)
        .set('Cookie', `connect.sid=${mismatchLogin.cookie}`)
        .redirects(0);

      assert.equal(originalCallbackAfterMismatch.status, 302);
      assert.equal(originalCallbackAfterMismatch.headers.location, `${CLIENT_URL}/login`);
      await assertNoLogin(mismatchAgent);

      const denialAgent = request.agent(app);
      nextProfile = profiles.a;

      const denialLogin = await startLogin(denialAgent);
      const denialCallbackUrl = await followStubAuthorize(denialLogin.location);
      const deniedParams = new URLSearchParams({
        error: 'access_denied',
        state: denialCallbackUrl.searchParams.get('state') ?? '',
      });

      const denialResponse = await denialAgent
        .get(`/api/auth/github/callback?${deniedParams.toString()}`)
        .redirects(0);

      assert.equal(denialResponse.status, 302);
      assert.equal(denialResponse.headers.location, `${CLIENT_URL}/login`);
      await assertNoLogin(denialAgent);

      const replayAgent = request.agent(app);
      nextProfile = profiles.a;

      const replayLogin = await startLogin(replayAgent);

      assert.ok(replayLogin.cookie, 'expected a pre-login session cookie');

      const replayCallbackUrl = await followStubAuthorize(replayLogin.location);
      const firstCallback = await replayAgent
        .get(`${replayCallbackUrl.pathname}${replayCallbackUrl.search}`)
        .redirects(0);

      assert.equal(firstCallback.status, 302);
      assert.equal(firstCallback.headers.location, CLIENT_URL);

      const rotatedCookie = cookieValue(firstCallback, 'connect.sid');

      assert.ok(rotatedCookie);
      assert.notEqual(rotatedCookie, replayLogin.cookie);
      createdSessionIds.push(sessionIdFromCookieValue(rotatedCookie));

      const oldCookieHeader = `connect.sid=${replayLogin.cookie}`;
      const replayResponse = await request(app)
        .get(`${replayCallbackUrl.pathname}${replayCallbackUrl.search}`)
        .set('Cookie', oldCookieHeader)
        .redirects(0);

      assert.equal(replayResponse.status, 302);
      assert.equal(replayResponse.headers.location, `${CLIENT_URL}/login`);

      const replayedMe = await request(app).get('/api/auth/me').set('Cookie', oldCookieHeader);

      assert.equal(replayedMe.status, 401);

      const currentAgentReplay = await replayAgent
        .get(`${replayCallbackUrl.pathname}${replayCallbackUrl.search}`)
        .redirects(0);

      assert.equal(currentAgentReplay.status, 302);
      assert.equal(currentAgentReplay.headers.location, `${CLIENT_URL}/login`);
    });

    it('logout clears the cookie, deletes the stored session and rejects old cookies', async () => {
      const agent = request.agent(app);
      const { cookie } = await completeLogin(agent, profiles.a);

      assert.ok(cookie);

      const sid = sessionIdFromCookieValue(cookie);
      const oldCookie = `connect.sid=${cookie}`;
      const logoutResponse = await agent.post('/api/auth/logout').set('Origin', CLIENT_URL);

      assert.equal(logoutResponse.status, 200);
      assert.deepEqual(logoutResponse.body, {
        success: true,
        message: 'Logged out successfully',
      });

      const setCookie = setCookieHeaders(logoutResponse).join('\n');

      assert.match(setCookie, /connect\.sid=;/);
      assert.match(setCookie, /Path=\//);
      assert.match(setCookie, /HttpOnly/i);
      assert.match(setCookie, /SameSite=Lax/i);
      assert.match(setCookie, /Expires=Thu, 01 Jan 1970 00:00:00 GMT/);

      const stored = await pool.query('SELECT 1 FROM "session" WHERE sid = $1', [sid]);

      assert.equal(stored.rowCount, 0, 'session row should be removed');

      const meWithOldCookie = await request(app).get('/api/auth/me').set('Cookie', oldCookie);

      assert.equal(meWithOldCookie.status, 401);
    });

    it('logout returns 401 when signed out and rejects cross-origin requests', async () => {
      const signedOut = await request(app).post('/api/auth/logout');

      assert.equal(signedOut.status, 401);
      assert.deepEqual(signedOut.body, {
        success: false,
        message: 'Authentication required',
        error: { code: 'UNAUTHORIZED' },
      });

      const crossOriginSignedOut = await request(app)
        .post('/api/auth/logout')
        .set('Origin', 'https://evil.example');

      assert.equal(crossOriginSignedOut.status, 403);
      assert.deepEqual(crossOriginSignedOut.body, {
        success: false,
        message: 'Forbidden',
        error: { code: 'FORBIDDEN' },
      });

      const agent = request.agent(app);

      await completeLogin(agent, profiles.b);

      const crossOrigin = await agent
        .post('/api/auth/logout')
        .set('Origin', 'https://evil.example');

      assert.equal(crossOrigin.status, 403);
      assert.deepEqual(crossOrigin.body, {
        success: false,
        message: 'Forbidden',
        error: { code: 'FORBIDDEN' },
      });

      const meAfter = await agent.get('/api/auth/me');

      assert.equal(meAfter.status, 200);
    });

    it('creates, updates and deletes posts with ownership checks', async () => {
      const agentA = request.agent(app);
      const a = await completeLogin(agentA, profiles.a);
      const agentB = request.agent(app);
      const b = await completeLogin(agentB, profiles.b);

      const createResponse = await agentA
        .post('/api/posts')
        .send({ body: '  First post from A  ' });

      assert.equal(createResponse.status, 201);

      const createdPost = (createResponse.body as { data: Record<string, unknown> }).data;

      assert.deepEqual(Object.keys(createdPost).sort(), [
        '_count',
        'author',
        'body',
        'createdAt',
        'id',
      ]);
      assert.equal(createdPost.body, 'First post from A');

      const author = createdPost.author as Record<string, unknown>;

      assert.deepEqual(Object.keys(author).sort(), ['avatarUrl', 'displayName', 'id', 'username']);
      assert.equal(author.id, a.userId);
      assert.equal(author.username, profiles.a.login);
      assert.equal(author.displayName, profiles.a.name);
      assert.equal(author.avatarUrl, profiles.a.avatar_url);
      assert.deepEqual(createdPost._count, { comments: 0, likes: 0 });

      const postId = createdPost.id as number;
      const stored = await findPost(postId);

      assert.ok(stored);
      assert.equal(stored.authorId, a.userId);
      assert.equal(stored.body, 'First post from A');

      const updateResponse = await agentA
        .put(`/api/posts/${postId}`)
        .send({ body: 'Updated post from A' });

      assert.equal(updateResponse.status, 200);

      const updatedPost = (updateResponse.body as { data: Record<string, unknown> }).data;

      assert.equal(updatedPost.id, postId);
      assert.equal(updatedPost.body, 'Updated post from A');

      const storedAfterUpdate = await findPost(postId);

      assert.ok(storedAfterUpdate);
      assert.equal(storedAfterUpdate.body, 'Updated post from A');

      const otherUpdate = await agentB.put(`/api/posts/${postId}`).send({ body: 'Hijacked post' });

      assert.equal(otherUpdate.status, 404);
      assert.deepEqual(otherUpdate.body, {
        success: false,
        message: 'Post not found',
        error: { code: 'NOT_FOUND' },
      });

      const otherDelete = await agentB.delete(`/api/posts/${postId}`);

      assert.equal(otherDelete.status, 404);
      assert.deepEqual(otherDelete.body, {
        success: false,
        message: 'Post not found',
        error: { code: 'NOT_FOUND' },
      });

      const storedAfterAttempts = await findPost(postId);

      assert.ok(storedAfterAttempts);
      assert.equal(storedAfterAttempts.authorId, a.userId);
      assert.equal(storedAfterAttempts.body, 'Updated post from A');

      const createBResponse = await agentB.post('/api/posts').send({ body: 'Post from B' });

      assert.equal(createBResponse.status, 201);

      const postBId = (createBResponse.body as { data: { id: number } }).data.id;
      const storedB = await findPost(postBId);

      assert.ok(storedB);
      assert.equal(storedB.authorId, b.userId);

      const deleteBResponse = await agentB.delete(`/api/posts/${postBId}`);

      assert.equal(deleteBResponse.status, 204);
      assert.equal(deleteBResponse.text, '');

      const storedBAfterDelete = await findPost(postBId);

      assert.equal(storedBAfterDelete, null);
    });

    it('unknown routes return 404', async () => {
      const response = await request(app).get('/api/false-route');

      assert.equal(response.status, 404);
      assert.deepEqual(response.body, {
        success: false,
        message: 'Route not found',
        error: { code: 'NOT_FOUND' },
      });
    });
  }
);
