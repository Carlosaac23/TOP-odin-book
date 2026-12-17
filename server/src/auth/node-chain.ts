import type { Session, SessionData } from 'express-session';
import type { IncomingMessage, ServerResponse } from 'node:http';

import type { User as DBUser } from '../../generated/prisma/client.js';

import { env } from '../config/env.js';
import passport from './passport.js';
import { sessionCookieClearHeader, sessionMiddleware } from './session.js';

export type NodeNext = (error?: unknown) => void;

export type NodeMiddleware = (req: IncomingMessage, res: ServerResponse, next: NodeNext) => void;

type AuthRequest = IncomingMessage & {
  query: Record<string, string>;
  session: Session & Partial<SessionData>;
};

const CLIENT_URL = env.CLIENT_URL;
const LOGIN_FAILURE_URL = `${CLIENT_URL}/login`;

const allowedOrigins = new Set([
  new URL(CLIENT_URL).origin,
  new URL(env.GITHUB_CALLBACK_URL).origin,
]);

export function isAuthPath(url: string | undefined): boolean {
  const pathname = new URL(url ?? '/', 'http://localhost').pathname;

  return pathname === '/api/auth' || pathname.startsWith('/api/auth/');
}

function asNodeMiddleware(handler: unknown): NodeMiddleware {
  return handler as NodeMiddleware;
}

function sendJson(res: ServerResponse, status: number, body: unknown): void {
  const payload = JSON.stringify(body);

  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Length', Buffer.byteLength(payload));
  res.end(payload);
}

function redirect(res: ServerResponse, location: string): void {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.end();
}

function appendClearSessionCookie(res: ServerResponse): void {
  const clearHeader = sessionCookieClearHeader();
  const existing = res.getHeader('Set-Cookie');

  if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, clearHeader]);
    return;
  }

  if (typeof existing === 'string') {
    res.setHeader('Set-Cookie', [existing, clearHeader]);
    return;
  }

  res.setHeader('Set-Cookie', clearHeader);
}

function isCrossOriginRequest(req: IncomingMessage): boolean {
  const origin = req.headers.origin;

  if (!origin) {
    return false;
  }

  return !allowedOrigins.has(origin);
}

function parseQuery(req: IncomingMessage, _res: ServerResponse, next: NodeNext): void {
  const url = new URL(req.url ?? '/', 'http://localhost');

  (req as AuthRequest).query = Object.fromEntries(url.searchParams);
  next();
}

function handleLogin(req: IncomingMessage, res: ServerResponse, next: NodeNext): void {
  const middleware = passport.authenticate('github');

  asNodeMiddleware(middleware)(req, res, next);
}

function handleCallback(req: IncomingMessage, res: ServerResponse, next: NodeNext): void {
  const url = new URL(req.url ?? '/', 'http://localhost');
  const hasCode = url.searchParams.has('code');
  const hasState = Boolean(url.searchParams.get('state'));

  if (!hasCode || !hasState) {
    redirect(res, LOGIN_FAILURE_URL);
    return;
  }

  const middleware = passport.authenticate(
    'github',
    (error: unknown, user?: DBUser | false | null) => {
      if (error) {
        next(error);
        return;
      }

      if (!user) {
        redirect(res, LOGIN_FAILURE_URL);
        return;
      }

      (req as AuthRequest).login(user, loginError => {
        if (loginError) {
          next(loginError);
          return;
        }

        redirect(res, CLIENT_URL);
      });
    }
  );

  asNodeMiddleware(middleware)(req, res, next);
}

function handleLogout(req: IncomingMessage, res: ServerResponse, next: NodeNext): void {
  if (isCrossOriginRequest(req)) {
    sendJson(res, 403, { error: 'Forbidden' });
    return;
  }

  const authRequest = req as AuthRequest;

  if (!authRequest.isAuthenticated()) {
    sendJson(res, 401, { error: 'Unauthorized' });
    return;
  }

  authRequest.logout(logoutError => {
    if (logoutError) {
      next(logoutError);
      return;
    }

    authRequest.session.destroy(sessionError => {
      if (sessionError) {
        next(sessionError);
        return;
      }

      appendClearSessionCookie(res);
      sendJson(res, 200, { ok: true });
    });
  });
}

function routeAuthRequest(req: IncomingMessage, res: ServerResponse, next: NodeNext): void {
  const pathname = new URL(req.url ?? '/', 'http://localhost').pathname;

  if (req.method === 'GET' && pathname === '/api/auth/github') {
    handleLogin(req, res, next);
    return;
  }

  if (req.method === 'GET' && pathname === '/api/auth/github/callback') {
    handleCallback(req, res, next);
    return;
  }

  if (req.method === 'POST' && pathname === '/api/auth/logout') {
    handleLogout(req, res, next);
    return;
  }

  next();
}

const authChain: NodeMiddleware[] = [
  parseQuery,
  asNodeMiddleware(sessionMiddleware),
  asNodeMiddleware(passport.initialize()),
  asNodeMiddleware(passport.session()),
  routeAuthRequest,
];

export function runAuthChain(req: IncomingMessage, res: ServerResponse, done: NodeNext): void {
  let index = 0;

  const next: NodeNext = error => {
    if (error != null) {
      done(error);
      return;
    }

    const middleware = authChain[index];
    index += 1;

    if (!middleware) {
      done();
      return;
    }

    try {
      middleware(req, res, next);
    } catch (thrown) {
      done(thrown);
    }
  };

  next();
}
