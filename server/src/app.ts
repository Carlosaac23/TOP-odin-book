import type { NextFunction, Request, Response } from 'express';

import express from 'express';

import { prisma } from '../lib/prisma.js';
import passport from './auth/passport.js';
import { sessionMiddleware } from './auth/session.js';
import { authRouter } from './routes/auth.js';

export const app = express();

app.use(express.json());
app.use(sessionMiddleware);
app.use(passport.initialize());
app.use(passport.session());

app.get('/api/health', async (_req: Request, res: Response) => {
  try {
    await prisma.$queryRaw`SELECT 1`;

    res.json({ ok: true, db: 'up' });
  } catch (error) {
    console.error('Health check failed:', error);
    res.status(503).json({ ok: false, db: 'down' });
  }
});

app.use('/api/auth', authRouter);

app.use((_req: Request, res: Response) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error(error);
  res.status(500).json({ error: 'Server error' });
});
