import type { RequestHandler, Request, Response } from 'express';

import { Router } from 'express';

import { requireAuth } from '../middleware/require-auth.js';
import { db } from '../prisma/db.js';

const MAX_BODY_LENGTH = 1200;
const BODY_ERROR = 'Body must be between 1 and 1200 characters';

function postSummary() {
  return db.orm.public.Post.select('id', 'body', 'createdAt')
    .include('author', author => author.select('id', 'username', 'displayName', 'avatarUrl'))
    .include('comments', comments => comments.count())
    .include('likes', likes => likes.count());
}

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

    const posts = await postSummary()
      .where({ authorId: userId })
      .orderBy([p => p.createdAt.desc(), p => p.id.desc()])
      .limit(20)
      .all();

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

    const post = await postSummary().create({ authorId: userId, body });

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

    const post = await postSummary().where({ id: postId, authorId: userId }).updateFirst({ body });

    if (!post) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    res.json({ post });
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

    const deleted = await db.orm.public.Post.where({
      id: postId,
      authorId: userId,
    }).deleteAndCount();

    if (deleted === 0) {
      res.status(404).json({ error: 'Post not found' });
      return;
    }

    res.json({ ok: true });
  });

  return router;
}
