import type { NextFunction, Request, Response } from 'express';

import { JSONResponse } from '../helpers/json-response.js';

export function requireAuth(req: Request, res: Response, next: NextFunction): void {
  if (req.isAuthenticated()) {
    next();
    return;
  }

  JSONResponse.error(res, 401, 'Authentication required', { code: 'UNAUTHORIZED' });
}
