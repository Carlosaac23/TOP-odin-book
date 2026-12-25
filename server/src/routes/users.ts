import type { RequestHandler, Request, Response } from 'express';

import { Router } from 'express';

import { MAX_BIO_LENGTH, MAX_DISPLAY_NAME_LENGTH } from '../helpers/constants.js';
import { JSONResponse } from '../helpers/json-response.js';
import { parseId, parseBio, parseDisplayName } from '../helpers/parsers.js';
import { requireAuth } from '../middleware/require-auth.js';
import { db } from '../prisma/db.js';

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
  router.use(authGuard);

  router.get('/', async (req: Request, res: Response) => {
    const users = await userSummary()
      .orderBy([u => u.id.desc()])
      .limit(30)
      .all();

    JSONResponse.success(res, 200, 'Users retrieved successfully', users);
  });

  router.get('/:id', async (req: Request, res: Response) => {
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

    JSONResponse.success(res, 200, 'User retrieved successfully', user);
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

  router.post('/:id/follow', (req: Request, res: Response) => {
    const userId = req.user?.id;

    if (!userId) {
      JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
      return;
    }
  });

  return router;
}
