import type { EnvVariables } from '../types/env.js';

export const env: EnvVariables = {
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  DIRECT_URL: process.env.DIRECT_URL ?? '',
  PORT: Number(process.env.PORT) || 4000,
  CLIENT_URL: process.env.CLIENT_URL ?? 'http://localhost:3000',
  GITHUB_CLIENT_ID: process.env.GITHUB_CLIENT_ID ?? '',
  GITHUB_CLIENT_SECRET: process.env.GITHUB_CLIENT_SECRET ?? '',
  GITHUB_CALLBACK_URL:
    process.env.GITHUB_CALLBACK_URL ?? 'http://localhost:4000/api/auth/github/callback',
  GITHUB_AUTHORIZATION_URL: process.env.GITHUB_AUTHORIZATION_URL,
  GITHUB_TOKEN_URL: process.env.GITHUB_TOKEN_URL,
  GITHUB_USER_PROFILE_URL: process.env.GITHUB_USER_PROFILE_URL,
  SESSION_SECRET: process.env.SESSION_SECRET ?? '',
};
