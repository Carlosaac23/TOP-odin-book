import type { NextFunction, Request, Response } from 'express';

import { Router } from 'express';

import passport from '../auth/passport.js';
import { env } from '../config/env.js';
import { requireAuth } from '../middleware/require-auth.js';

const CLIENT_URL = env.CLIENT_URL;

export const authRouter = Router();

authRouter.get('/github', passport.authenticate('github'));

authRouter.get(
  '/github/callback',
  passport.authenticate('github', {
    failureRedirect: `${CLIENT_URL}/login`,
    successRedirect: CLIENT_URL,
  })
);

authRouter.post('/logout', requireAuth, (req: Request, res: Response, next: NextFunction) => {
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

      res.clearCookie('connect.sid', { path: '/' });
      res.json({ ok: true });
    });
  });
});

authRouter.get('/me', requireAuth, (req: Request, res: Response) => {
  res.json({
    user: {
      id: req.user?.id,
      username: req.user?.username,
      displayName: req.user?.displayName,
      bio: req.user?.bio,
      avatarUrl: req.user?.avatarUrl,
      createdAt: req.user?.createdAt,
    },
  });
});
