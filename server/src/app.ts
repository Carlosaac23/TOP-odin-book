import type { NextFunction, Request, RequestHandler, Response } from 'express';

import cors from 'cors';
import express from 'express';

import passport from './auth/passport.js';
import { sessionMiddleware } from './auth/session.js';
import { env } from './config/env.js';
import { JSONResponse } from './helpers/json-response.js';
import { rejectForeignOrigin } from './middleware/client-origin.js';
import { requireAuth } from './middleware/require-auth.js';
import { db } from './prisma/db.js';
import { createAuthRouter } from './routes/auth.js';
import { createFollowRouter } from './routes/follow.js';
import { createPostRouter } from './routes/posts.js';
import { createUserRouter } from './routes/users.js';

export type DatabaseCheck = () => Promise<void>;

export const checkDatabase: DatabaseCheck = async () => {
  await db.query(db.raw.sql`SELECT 1 as ok`.returnsRow({ ok: 'pg/int4@1' }).build());
};

export function createApp(
  checkDb: DatabaseCheck = checkDatabase,
  authGuard: RequestHandler = requireAuth
) {
  const app = express();
  const clientOrigin = new URL(env.CLIENT_URL).origin;

  // Render terminates TLS at its ingress proxy; trust the immediate hop for req.secure.
  if (process.env.NODE_ENV === 'production') app.set('trust proxy', 1);

  app.use(
    '/api',
    rejectForeignOrigin(clientOrigin),
    cors({
      origin: (origin, callback) => callback(null, origin === clientOrigin),
      credentials: true,
      methods: ['GET', 'HEAD', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Accept'],
    })
  );

  app.use(express.json());

  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      await checkDb();

      JSONResponse.success(res, 200, 'Service is healthy', { db: 'up' });
    } catch (error) {
      console.error('Health check failed:', error);
      JSONResponse.error(res, 503, 'Database is unavailable', { code: 'SERVICE_UNAVAILABLE' });
    }
  });

  const authMiddleware = [sessionMiddleware, passport.initialize(), passport.session()];

  app.use('/api/auth', ...authMiddleware, createAuthRouter(authGuard));
  app.use('/api/posts', ...authMiddleware, createPostRouter(authGuard));
  app.use('/api/users', ...authMiddleware, createUserRouter(authGuard));
  app.use('/api/follow', ...authMiddleware, createFollowRouter(authGuard));

  app.use((_req: Request, res: Response) => {
    JSONResponse.error(res, 404, 'Route not found', { code: 'NOT_FOUND' });
  });

  app.use((error: unknown, _req: Request, res: Response, next: NextFunction) => {
    console.error(error);

    if (res.headersSent) {
      next(error);
      return;
    }

    JSONResponse.error(res, 500, 'Server error', { code: 'INTERNAL_SERVER_ERROR' });
  });

  return app;
}

export const app = createApp();
