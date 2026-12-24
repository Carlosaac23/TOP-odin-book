import type { RequestHandler, Request, Response } from 'express';

import { Router } from 'express';

import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../lib/prisma.js';
import { requireAuth } from '../middleware/require-auth.js';

const MAX_BODY_LENGTH = 1200;
const BODY_ERROR = 'Body must be between 1 and 1200 characters';

const postSelect = {
  id: true,
  body: true,
  createdAt: true,
  author: {
    select: {
      id: true,
      username: true,
      displayName: true,
      avatarUrl: true,
    },
  },
  _count: {
    select: { comments: true, likes: true },
  },
} satisfies Prisma.PostSelect;

function parseBody(value: unknown): string | null {
  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();

  if (trimmed.length === 0 || trimmed.length > MAX_BODY_LENGTH) {
    return null;
  }

  return trimmed;
}

function parsePostId(value: unknown): number | null {
  if (typeof value !== 'string' || !/^\d+$/.test(value)) {
    return null;
  }

  const id = Number(value);

  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function createPostRouter(authGuard: RequestHandler = requireAuth): Router {
  const router = Router();
  router.use(authGuard);

  router.get('/', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const posts = await prisma.post.findMany({
      where: { authorId: userId },
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: 20,
      select: postSelect,
    });

    res.json({ posts });
  });

  router.post('/', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const body = parseBody((req.body as { body?: unknown } | undefined)?.body);

    if (body === null) {
      res.status(400).json({ error: BODY_ERROR });
      return;
    }

    const post = await prisma.post.create({
      data: { authorId: userId, body },
      select: postSelect,
    });

    res.status(201).json({ post });
  });

  router.put('/:id', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const postId = parsePostId(req.params.id);

    if (postId === null) {
      res.status(400).json({ error: 'Invalid post id' });
      return;
    }

    const body = parseBody((req.body as { body?: unknown } | undefined)?.body);

    if (body === null) {
      res.status(400).json({ error: BODY_ERROR });
      return;
    }

    try {
      const post = await prisma.post.update({
        where: { id: postId, authorId: userId },
        data: { body },
        select: postSelect,
      });

      res.json({ post });
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        res.status(404).json({ error: 'Post not found' });
        return;
      }

      throw error;
    }
  });

  router.delete('/:id', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }

    const postId = parsePostId(req.params.id);

    if (postId === null) {
      res.status(400).json({ error: 'Invalid post id' });
      return;
    }

    const result = await prisma.post.deleteMany({
      where: { id: postId, authorId: userId },
    });

    if (result.count === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    res.json({ ok: true });
  });

  return router;
}
