import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { Router } from 'express';

import passport from '../auth/passport.js';
import { getSessionCookieOptions, SESSION_COOKIE_NAME } from '../auth/session-cookie.js';
import { env } from '../config/env.js';
import { JSONResponse } from '../helpers/json-response.js';
import { requireAuth } from '../middleware/require-auth.js';

const CLIENT_URL = env.CLIENT_URL;

function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions());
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

  router.post('/logout', authGuard, (req: Request, res: Response, next: NextFunction) => {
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
  });

  return router;
}
