import type { RequestHandler, Request, Response } from 'express';

import { Router } from 'express';

import { requireAuth } from '../middleware/require-auth.js';
import { db } from '../prisma/db.js';

function parseRequestId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function userSummary() {
  return db.orm.public.User.select(
    'id',
    'githubId',
    'username',
    'displayName',
    'bio',
    'avatarUrl',
    'createdAt'
  );
}

export function createUserRouter(authGuard: RequestHandler = requireAuth): Router {
  const router: Router = Router();

  router.get('/', async (req: Request, res: Response) => {
    const users = await userSummary()
      .orderBy([u => u.id.desc()])
      .limit(30)
      .all();

    res.json({ users });
  });

  router.get('/:id', authGuard, async (req: Request, res: Response) => {
    const userId = parseRequestId(req.params.id);

    if (userId === null) {
      res.status(400).json({ error: 'Invalid user id' });
      return;
    }

    const user = await userSummary().where({ id: userId }).first();

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    res.json({ user });
  });

  return router;
}
