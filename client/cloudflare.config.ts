import { bindings, defineConfig } from 'cf/config';
import { loadEnv } from 'vite';

import { LOCAL_API_ORIGIN, parseApiOrigin } from './src/lib/api-origin.ts';
import * as entrypoint from './src/worker.ts' with { type: 'cf-worker' };

export default defineConfig(({ mode = 'production' }) => {
  const apiOrigin = parseApiOrigin(
    loadEnv(mode, process.cwd(), 'API_').API_ORIGIN ??
      (mode === 'production' ? undefined : LOCAL_API_ORIGIN),
    'API_ORIGIN'
  );
  if (mode === 'production' && new URL(apiOrigin).protocol !== 'https:') {
    throw new Error('API_ORIGIN must use HTTPS in production.');
  }

  return {
    worker: {
      name: 'odin-book-client',
      compatibilityDate: '2026-12-08',
      entrypoint,
      env: {
        ASSETS: bindings.assets(),
        API_ORIGIN: bindings.text(apiOrigin),
      },
      observability: {
        enabled: true,
        traces: { enabled: true },
      },
      assets: {
        notFoundHandling: 'single-page-application',
        runWorkerFirst: ['/api', '/api/*'],
      },
    },
  };
});
