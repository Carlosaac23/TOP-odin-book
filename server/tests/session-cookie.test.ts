import express from 'express';
import session from 'express-session';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import request from 'supertest';

import { getSessionCookieOptions, SESSION_COOKIE_NAME } from '../src/auth/session-cookie.js';

for (const production of [false, true]) {
  test(`${production ? 'production HTTPS' : 'local HTTP'} creates and clears matching session cookies`, async () => {
    const app = express();
    if (production) app.set('trust proxy', 1);
    app.use(
      session({
        name: SESSION_COOKIE_NAME,
        secret: 'test-session-secret-with-enough-entropy',
        resave: false,
        saveUninitialized: false,
        cookie: { ...getSessionCookieOptions(production), maxAge: 60_000 },
      })
    );
    app.get('/login', (req, res) => {
      (req.session as session.Session & { userId: number }).userId = 1;
      res.sendStatus(204);
    });
    app.post('/logout', (req, res, next) => {
      req.session.destroy(error => {
        if (error) return next(error);
        res.clearCookie(SESSION_COOKIE_NAME, getSessionCookieOptions(production));
        res.sendStatus(204);
      });
    });
    const login = await request(app)
      .get('/login')
      .set('X-Forwarded-Proto', production ? 'https' : 'http');
    const logout = await request(app)
      .post('/logout')
      .set('X-Forwarded-Proto', production ? 'https' : 'http');
    for (const response of [login, logout]) {
      const cookie = response.headers['set-cookie']?.[0] ?? '';
      assert.match(cookie, /HttpOnly/);
      assert.match(cookie, /Path=\//);
      assert.match(cookie, production ? /SameSite=None/ : /SameSite=Lax/);
      assert.equal(/; Secure(?:;|$)/.test(cookie), production);
      assert.doesNotMatch(cookie, /Domain=/);
    }
    assert.match(logout.headers['set-cookie']?.[0] ?? '', /Expires=Thu, 01 Jan 1970/);
    if (production) {
      const insecure = await request(app).get('/login');
      assert.equal(insecure.headers['set-cookie'], undefined);
    }
  });
}
