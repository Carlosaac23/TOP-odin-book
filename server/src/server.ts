import { env } from './config/env.js';
import { createNodeServer } from './http-server.js';

const PORT = env.PORT;

createNodeServer().listen(PORT, () => {
  console.log(`API working on http://localhost:${PORT}`);
});
