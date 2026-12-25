import type { NextFunction, Request, RequestHandler, Response } from 'express';

import express from 'express';

import passport from './auth/passport.js';
import { sessionMiddleware } from './auth/session.js';
import { requireAuth } from './middleware/require-auth.js';
import { db } from './prisma/db.js';
import { createAuthRouter } from './routes/auth.js';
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

  app.use(express.json());

  app.get('/api/health', async (_req: Request, res: Response) => {
    try {
      await checkDb();

      res.json({ ok: true, db: 'up' });
    } catch (error) {
      console.error('Health check failed:', error);
      res.status(503).json({ ok: false, db: 'down' });
    }
  });

  const authMiddleware = [sessionMiddleware, passport.initialize(), passport.session()];

  app.use('/api/auth', ...authMiddleware, createAuthRouter(authGuard));
  app.use('/api/posts', ...authMiddleware, createPostRouter(authGuard));
  app.use('/api/users', ...authMiddleware, createUserRouter(authGuard));

  app.use((_req: Request, res: Response) => {
    res.status(404).json({ error: 'Route not found' });
  });

  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error(error);
    res.status(500).json({ error: 'Server error' });
  });

  return app;
}

export const app = createApp();
