import type { InferEnv, UnwrapConfig } from 'cf/config';

import type config from '../cloudflare.config.ts';

import { proxyApi } from './lib/api-proxy.ts';

type Env = InferEnv<UnwrapConfig<typeof config>['worker']>;

export default {
  fetch(request: Request, env: Env): Promise<Response> {
    const { pathname } = new URL(request.url);
    if (pathname === '/api' || pathname.startsWith('/api/')) {
      return proxyApi(request, env.API_ORIGIN);
    }
    return env.ASSETS.fetch(request);
  },
} satisfies ExportedHandler<Env>;
