import type { MiddlewareHandler } from 'hono';

import type { AppEnv } from '../types/app-env.js';

export const requireAuth: MiddlewareHandler<AppEnv> = async (c, next) => {
  const user = c.env?.incoming?.user;

  if (!user) {
    return c.json({ error: 'Unauthorized' }, 401);
  }

  c.set('user', user);

  await next();
};
