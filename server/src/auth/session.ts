import connectPgSimple from 'connect-pg-simple';
import session from 'express-session';
import { Pool } from 'pg';

import { env } from '../config/env.js';

const connectionString = env.DATABASE_URL;
const secret = env.SESSION_SECRET;

if (!connectionString) {
  throw new Error('Missing DATABASE_URL in environment');
}

if (!secret) {
  throw new Error('Missing SESSION_SECRET in environment');
}

const PGStore = connectPgSimple(session);
const pool = new Pool({ connectionString });

const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

export const sessionMiddleware = session({
  store: new PGStore({ pool, createTableIfMissing: true, tableName: 'session' }),
  secret,
  resave: false,
  saveUninitialized: false,
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: SEVEN_DAYS,
  },
});
