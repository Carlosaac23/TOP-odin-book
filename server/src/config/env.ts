import type { EnvVariables } from '../types/env.js';

export const env: EnvVariables = {
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  TEST_DATABASE_URL: process.env.TEST_DATABASE_URL ?? '',
  DIRECT_URL: process.env.DIRECT_URL ?? '',
  PORT: Number(process.env.PORT) || 4000,
  CLIENT_URL: process.env.CLIENT_URL ?? 'http://localhost:3000',
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID ?? '',
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET ?? '',
  GITHUB_CALLBACK_URL:
    process.env.GITHUB_CALLBACK_URL ?? 'http://localhost:4000/api/auth/github/callback',
  SESSION_SECRET: process.env.SESSION_SECRET ?? '',
};
