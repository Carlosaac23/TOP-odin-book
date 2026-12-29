import type { Request, RequestHandler, Response } from 'express';

import { Router } from 'express';

import { JSONResponse } from '../helpers/json-response.js';
import { parseId } from '../helpers/parsers.js';
import { requireAuth } from '../middleware/require-auth.js';
import { db } from '../prisma/db.js';

export function createFollowRouter(authGuard: RequestHandler = requireAuth): Router {
  const router = Router();
  router.use(authGuard);

  router.post('/:userId', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const recipientId = parseId(req.params.userId);

    if (recipientId === null) {
      JSONResponse.error(res, 400, 'Invalid user id', { code: 'BAD_REQUEST' });
      return;
    }

    if (userId === recipientId) {
      JSONResponse.error(res, 400, 'You cannot follow yourself', { code: 'BAD_REQUEST' });
      return;
    }

    const recipient = await db.orm.public.User.select('id').where({ id: recipientId }).first();

    if (!recipient) {
      JSONResponse.error(res, 404, 'User not found', { code: 'USER_NOT_FOUND' });
      return;
    }

    const [follow] = await db.orm.public.Follow.createAll([{ requesterId: userId, recipientId }], {
      onConflict: 'skip',
    });

    if (!follow) {
      JSONResponse.error(res, 409, 'Follow request already exists', { code: 'CONFLICT' });
      return;
    }

    JSONResponse.success(res, 201, 'Follow request sent successfully', follow);
  });

  router.get('/', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const followRequests = await db.orm.public.Follow.select(
      'id',
      'requesterId',
      'status',
      'createdAt',
      'respondedAt'
    )
      .include('requester', requester =>
        requester.select('id', 'username', 'displayName', 'avatarUrl')
      )
      .where({ recipientId: userId, status: 'PENDING' })
      .orderBy([follow => follow.createdAt.asc(), follow => follow.id.asc()])
      .all();

    JSONResponse.success(res, 200, 'Follow requests retrieved successfully', followRequests);
  });

  router.post('/:id/accept', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const followId = parseId(req.params.id);

    if (followId === null) {
      JSONResponse.error(res, 400, 'Invalid follow request id', { code: 'BAD_REQUEST' });
      return;
    }

    const update = db.sql.public.follows
      .update({ status: 'ACCEPTED', respondedAt: new Date() })
      .where((follow, { and, eq }) =>
        and(eq(follow.id, followId), eq(follow.recipientId, userId), eq(follow.status, 'PENDING'))
      )
      .returning('id', 'requesterId', 'recipientId', 'status', 'createdAt', 'respondedAt')
      .build();
    const [follow] = await db.query(update);

    if (!follow) {
      JSONResponse.error(res, 404, 'Follow request not found', { code: 'NOT_FOUND' });
      return;
    }

    JSONResponse.success(res, 200, 'Follow request accepted', follow);
  });

  router.post('/:id/reject', async (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }

    const followId = parseId(req.params.id);

    if (followId === null) {
      JSONResponse.error(res, 400, 'Invalid follow request id', { code: 'BAD_REQUEST' });
      return;
    }

    const deleted = await db.orm.public.Follow.where({
      id: followId,
      recipientId: userId,
      status: 'PENDING',
    }).deleteAndCount();

    if (deleted === 0) {
      JSONResponse.error(res, 404, 'Follow request not found', { code: 'NOT_FOUND' });
      return;
    }

    JSONResponse.noContent(res);
  });

  return router;
}
