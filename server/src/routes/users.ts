import type { RequestHandler, Request, Response } from 'express';

import { Router } from 'express';

import { MAX_BIO_LENGTH, MAX_DISPLAY_NAME_LENGTH } from '../helpers/constants.js';
import { JSONResponse } from '../helpers/json-response.js';
import { parseId, parseBio, parseDisplayName, parsePagination } from '../helpers/parsers.js';
import { addLikedByMe, postSummary } from '../helpers/post-summary.js';
import { requireAuth } from '../middleware/require-auth.js';
import { db } from '../prisma/db.js';

type FollowStatus = 'PENDING' | 'ACCEPTED';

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

async function followStatusByRecipient(
  userId: number,
  recipientIds: number[]
): Promise<Map<number, FollowStatus>> {
  if (recipientIds.length === 0) {
    return new Map();
  }

  const follows = await db.orm.public.Follow.select('recipientId', 'status')
    .where({ requesterId: userId })
    .where(follow => follow.recipientId.in(recipientIds))
    .all();

  return new Map(follows.map(follow => [follow.recipientId, follow.status]));
}

export function createUserRouter(authGuard: RequestHandler = requireAuth): Router {
  const router: Router = Router();
  router.use(authGuard);

  router.get('/', async (req: Request, res: Response) => {
    const actorId = req.user?.id;

    if (!actorId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const pagination = parsePagination(req.query, 30);

    if (pagination === null) {
      JSONResponse.error(res, 400, 'Invalid pagination parameters', { code: 'BAD_REQUEST' });
      return;
    }

    const users = await userSummary()
      .orderBy([u => u.id.desc()])
      .limit(pagination.limit)
      .offset(pagination.offset)
      .all();
    const followStatuses = await followStatusByRecipient(
      actorId,
      users.map(user => user.id)
    );
    const data = users.map(user => ({
      ...user,
      followStatus: followStatuses.get(user.id) ?? null,
    }));

    JSONResponse.success(res, 200, 'Users retrieved successfully', data);
  });

  router.get('/:id/posts', async (req: Request, res: Response) => {
    const actorId = req.user?.id;

    if (!actorId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const userId = parseId(req.params.id);

    if (userId === null) {
      JSONResponse.error(res, 400, 'Invalid user id', { code: 'BAD_REQUEST' });
      return;
    }

    const pagination = parsePagination(req.query, 20);

    if (pagination === null) {
      JSONResponse.error(res, 400, 'Invalid pagination parameters', { code: 'BAD_REQUEST' });
      return;
    }

    const user = await db.orm.public.User.select('id').where({ id: userId }).first();

    if (!user) {
      JSONResponse.error(res, 404, 'User not found', { code: 'USER_NOT_FOUND' });
      return;
    }

    const posts = await postSummary()
      .where(post => post.authorId.eq(userId))
      .orderBy([post => post.createdAt.desc(), post => post.id.desc()])
      .limit(pagination.limit)
      .offset(pagination.offset)
      .all();

    JSONResponse.success(
      res,
      200,
      'Posts retrieved successfully',
      await addLikedByMe(actorId, posts)
    );
  });

  router.get('/:id', async (req: Request, res: Response) => {
    const actorId = req.user?.id;

    if (!actorId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const userId = parseId(req.params.id);

    if (userId === null) {
      JSONResponse.error(res, 400, 'Invalid user id', { code: 'BAD_REQUEST' });
      return;
    }

    const user = await userSummary().where({ id: userId }).first();

    if (!user) {
      JSONResponse.error(res, 404, 'User not found', { code: 'USER_NOT_FOUND' });
      return;
    }

    const followStatuses = await followStatusByRecipient(actorId, [userId]);

    JSONResponse.success(res, 200, 'User retrieved successfully', {
      ...user,
      followStatus: followStatuses.get(userId) ?? null,
    });
  });

  router.put('/me', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    if (typeof req.body !== 'object' || req.body === null || Array.isArray(req.body)) {
      JSONResponse.error(res, 400, 'Invalid request body', { code: 'BAD_REQUEST' });
      return;
    }

    const { bio: rawBio, displayName: rawDisplayName } = req.body as {
      bio?: unknown;
      displayName?: unknown;
    };
    const update: { bio?: string; displayName?: string } = {};

    if (rawBio !== undefined) {
      const bio = parseBio(rawBio);

      if (bio === null) {
        JSONResponse.error(res, 400, `Bio must be at most ${MAX_BIO_LENGTH} characters`, {
          code: 'BAD_REQUEST',
        });
        return;
      }

      update.bio = bio;
    }

    if (rawDisplayName !== undefined) {
      const displayName = parseDisplayName(rawDisplayName);

      if (displayName === null) {
        JSONResponse.error(
          res,
          400,
          `Display name must be between 1 and ${MAX_DISPLAY_NAME_LENGTH} characters`,
          { code: 'BAD_REQUEST' }
        );
        return;
      }

      update.displayName = displayName;
    }

    if (Object.keys(update).length === 0) {
      JSONResponse.error(res, 400, 'Provide bio or displayName to update', {
        code: 'BAD_REQUEST',
      });
      return;
    }

    const user = await userSummary().where({ id: userId }).updateFirst(update);

    if (!user) {
      JSONResponse.error(res, 404, 'User not found', { code: 'USER_NOT_FOUND' });
      return;
    }

    JSONResponse.success(res, 200, 'User updated successfully', user);
  });

  return router;
}
