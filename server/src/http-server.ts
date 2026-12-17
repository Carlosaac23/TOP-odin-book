import type { Server } from 'node:http';

import { getRequestListener } from '@hono/node-server';
import { createServer } from 'node:http';

import { app } from './app.js';
import { isAuthPath, runAuthChain } from './auth/node-chain.js';

const honoListener = getRequestListener(app.fetch);

function sendServerError(res: Parameters<typeof honoListener>[1]): void {
  if (res.headersSent) {
    res.end();
    return;
  }

  res.statusCode = 500;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify({ error: 'Server error' }));
}

export function createNodeServer(): Server {
  return createServer((req, res) => {
    if (!isAuthPath(req.url)) {
      void honoListener(req, res);
      return;
    }

    runAuthChain(req, res, error => {
      if (error !== undefined) {
        console.error('Authentication middleware failed:', error);
        sendServerError(res);
        return;
      }

      void honoListener(req, res);
    });
  });
}
