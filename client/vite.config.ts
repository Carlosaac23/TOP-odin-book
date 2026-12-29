import { cloudflare } from '@cloudflare/vite-plugin';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';

import { LOCAL_API_ORIGIN, parseApiOrigin } from './src/lib/api-origin.ts';

// https://vite.dev/config/
export default defineConfig(({ command, mode }) => {
  const { VITE_API_URL } = loadEnv(mode, process.cwd(), 'VITE_');
  const configuredOrigin = command === 'serve' ? (VITE_API_URL ?? LOCAL_API_ORIGIN) : '';
  const apiOrigin = configuredOrigin === '' ? '' : parseApiOrigin(configuredOrigin);
  return {
    define: { __API_ORIGIN__: JSON.stringify(apiOrigin) },
    plugins: [react(), tailwindcss(), cloudflare()],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      port: 3000,
      strictPort: true,
    },
  };
});
