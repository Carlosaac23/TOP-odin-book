import type { RequestHandler } from 'express';

import { JSONResponse } from '../helpers/json-response.js';

export function rejectForeignOrigin(clientOrigin: string): RequestHandler {
  return (req, res, next) => {
    res.vary('Origin');
    const origin = req.get('origin');

    // CORS controls response access; reject foreign writes before they reach a session or route.
    // Top-level OAuth GETs and API tools without an Origin header keep their existing behavior.
    if (origin && origin !== clientOrigin && !['GET', 'HEAD'].includes(req.method)) {
      JSONResponse.error(res, 403, 'Forbidden', { code: 'FORBIDDEN' });
      return;
    }

    next();
  };
}
