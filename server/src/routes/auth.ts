import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { Router } from 'express';

import passport from '../auth/passport.js';
import { SESSION_COOKIE_NAME, SESSION_COOKIE_PATH } from '../auth/session.js';
import { env } from '../config/env.js';
import { JSONResponse } from '../helpers/json-response.js';
import { requireAuth } from '../middleware/require-auth.js';

const CLIENT_URL = env.CLIENT_URL;

const allowedOrigins = new Set([
  new URL(CLIENT_URL).origin,
  new URL(env.GITHUB_CALLBACK_URL).origin,
]);

function rejectCrossOrigin(req: Request, res: Response, next: NextFunction): void {
  const origin = req.get('origin');

  if (origin && !allowedOrigins.has(origin)) {
    JSONResponse.error(res, 403, 'Forbidden', { code: 'FORBIDDEN' });
    return;
  }

  next();
}

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, {
    path: SESSION_COOKIE_PATH,
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
  });
}

export function createAuthRouter(authGuard: RequestHandler = requireAuth): Router {
  const router = Router();

  router.get('/github', passport.authenticate('github'));

  router.get(
    '/github/callback',
    passport.authenticate('github', {
      failureRedirect: `${CLIENT_URL}/login`,
      successRedirect: CLIENT_URL,
    })
  );

  router.get('/me', authGuard, (req: Request, res: Response) => {
    JSONResponse.success(res, 200, 'User profile retrieved successfully', {
      id: req.user?.id,
      username: req.user?.username,
      displayName: req.user?.displayName,
      bio: req.user?.bio,
      avatarUrl: req.user?.avatarUrl,
      createdAt: req.user?.createdAt,
    });
  });

  router.post(
    '/logout',
    rejectCrossOrigin,
    authGuard,
    (req: Request, res: Response, next: NextFunction) => {
      req.logout(logoutError => {
        if (logoutError) {
          next(logoutError);
          return;
        }

        req.session.destroy(sessionError => {
          if (sessionError) {
            next(sessionError);
            return;
          }

          clearSessionCookie(res);
          JSONResponse.success(res, 200, 'Logged out successfully');
        });
      });
    }
  );

  return router;
}
