import { Hono } from 'hono';

import type { AppEnv } from './types/app-env.js';

import { prisma } from '../lib/prisma.js';
import { requireAuth } from './middleware/require-auth.js';

export type DatabaseCheck = () => Promise<void>;

export const checkDatabase: DatabaseCheck = async () => {
  await prisma.$queryRaw`SELECT 1`;
};

export function createApp(checkDb: DatabaseCheck = checkDatabase) {
  const app = new Hono<AppEnv>();

  app.get('/api/health', async c => {
    try {
      await checkDb();

      return c.json({ ok: true, db: 'up' });
    } catch (error) {
      console.error('Health check failed:', error);

      return c.json({ ok: false, db: 'down' }, 503);
    }
  });

  app.get('/api/auth/me', requireAuth, c => {
    const user = c.get('user');

    return c.json({
      user: {
        id: user.id,
        username: user.username,
        displayName: user.displayName,
        bio: user.bio,
        avatarUrl: user.avatarUrl,
        createdAt: user.createdAt,
      },
    });
  });

  app.notFound(c => {
    return c.json({ error: 'Route not found' }, 404);
  });

  app.onError((error, c) => {
    console.error(error);

    return c.json({ error: 'Server error' }, 500);
  });

  return app;
}

export const app = createApp();
