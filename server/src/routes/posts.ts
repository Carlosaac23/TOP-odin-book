import type { RequestHandler, Request, Response } from 'express';

import { Router } from 'express';

import { BODY_ERROR } from '../helpers/constants.js';
import { JSONResponse } from '../helpers/json-response.js';
import { parseId, parseBody } from '../helpers/parsers.js';
import { requireAuth } from '../middleware/require-auth.js';
import { db } from '../prisma/db.js';

function postSummary() {
  return db.orm.public.Post.select('id', 'body', 'createdAt')
    .include('author', author => author.select('id', 'username', 'displayName', 'avatarUrl'))
    .include('comments', comments => comments.count())
    .include('likes', likes => likes.count());
}

export function createPostRouter(authGuard: RequestHandler = requireAuth): Router {
  const router = Router();
  router.use(authGuard);

  router.get('/', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const followedUsers = await db.orm.public.Follow.select('recipientId')
      .where({ requesterId: userId, status: 'ACCEPTED' })
      .all();
    const authors = [userId, ...followedUsers.map(followedUser => followedUser.recipientId)];

    const posts = await postSummary()
      .where(post => post.authorId.in(authors))
      .orderBy([p => p.createdAt.desc(), p => p.id.desc()])
      .limit(20)
      .all();

    JSONResponse.success(res, 200, 'Posts retrieved successfully', posts);
  });

  router.post('/', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const body = parseBody((req.body as { body?: unknown } | undefined)?.body);

    if (body === null) {
      JSONResponse.error(res, 400, BODY_ERROR, { code: 'BAD_REQUEST' });
      return;
    }

    const post = await postSummary().create({ authorId: userId, body });

    JSONResponse.success(res, 201, 'Post created successfully', post);
  });

  router.put('/:id', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const postId = parseId(req.params.id);

    if (postId === null) {
      JSONResponse.error(res, 400, 'Invalid post id', { code: 'BAD_REQUEST' });
      return;
    }

    const body = parseBody((req.body as { body?: unknown } | undefined)?.body);

    if (body === null) {
      JSONResponse.error(res, 400, BODY_ERROR, { code: 'BAD_REQUEST' });
      return;
    }

    const post = await postSummary().where({ id: postId, authorId: userId }).updateFirst({ body });

    if (!post) {
      JSONResponse.error(res, 404, 'Post not found', { code: 'NOT_FOUND' });
      return;
    }

    JSONResponse.success(res, 200, 'Post updated successfully', post);
  });

  router.delete('/:id', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const postId = parseId(req.params.id);

    if (postId === null) {
      JSONResponse.error(res, 400, 'Invalid post id', { code: 'BAD_REQUEST' });
      return;
    }

    const deleted = await db.orm.public.Post.where({
      id: postId,
      authorId: userId,
    }).deleteAndCount();

    if (deleted === 0) {
      JSONResponse.error(res, 404, 'Post not found', { code: 'NOT_FOUND' });
      return;
    }

    JSONResponse.noContent(res);
  });

  router.post('/:id/like', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const postId = parseId(req.params.id);

    if (postId === null) {
      JSONResponse.error(res, 400, 'Invalid post id', { code: 'BAD_REQUEST' });
      return;
    }

    const post = await db.orm.public.Post.select('id').where({ id: postId }).first();

    if (!post) {
      JSONResponse.error(res, 404, 'Post not found', { code: 'NOT_FOUND' });
      return;
    }

    const [like] = await db.orm.public.Like.select('userId', 'postId').createAll(
      [{ userId, postId }],
      { onConflict: 'skip' }
    );

    if (!like) {
      JSONResponse.error(res, 409, 'Post already liked', { code: 'CONFLICT' });
      return;
    }

    JSONResponse.success(res, 201, 'Post liked successfully', like);
  });

  router.delete('/:id/like', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const postId = parseId(req.params.id);

    if (postId === null) {
      JSONResponse.error(res, 400, 'Invalid post id', { code: 'BAD_REQUEST' });
      return;
    }

    const deleted = await db.orm.public.Like.where({ userId, postId }).deleteAndCount();

    if (deleted === 0) {
      JSONResponse.error(res, 404, 'Like not found', { code: 'NOT_FOUND' });
      return;
    }

    JSONResponse.noContent(res);
  });

  return router;
}
