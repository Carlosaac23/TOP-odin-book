import type { HttpBindings } from '@hono/node-server';

import type { User as DBUser } from '../../generated/prisma/client.js';

export type AppEnv = {
  Bindings: HttpBindings;
  Variables: {
    user: DBUser;
  };
};
