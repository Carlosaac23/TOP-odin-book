import type { CookieOptions } from 'express';

export const SESSION_COOKIE_NAME = 'connect.sid';

export function getSessionCookieOptions(
  production = process.env.NODE_ENV === 'production'
): CookieOptions {
  return {
    httpOnly: true,
    sameSite: production ? 'none' : 'lax',
    secure: production,
    path: '/',
  };
}
