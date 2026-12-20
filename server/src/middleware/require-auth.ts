import type { NextFunction, Request, Response } from 'express';

import { clerkClient, getAuth } from '@clerk/express';

export async function requireAuth(req: Request, res: Response, next: NextFunction) {
  const { isAuthenticated, userId } = getAuth(req);

  // if (req.isAuthenticated()) {
  //   next();
  //   return;
  // }

  if (!isAuthenticated) {
    res.status(401).json({ error: 'User not authenticated' });
    return;
  }

  const user = await clerkClient.users.getUser(userId);

  res.json({ user });
}
