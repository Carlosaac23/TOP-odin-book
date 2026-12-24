import type { ResultType } from '@prisma/orm-framework/components/runtime';
import type { DoneCallback, Profile } from 'passport';
import type { StrategyOptions } from 'passport-github2';

import passport from 'passport';
import { Strategy as GitHubStrategy } from 'passport-github2';

import { env } from '../config/env.js';
import { db } from '../prisma/db.js';

type DBUser = ResultType<typeof db.orm.public.User>;

declare global {
  namespace Express {
    interface User extends DBUser {}
  }
}

const clientID = env.GITHUB_CLIENT_ID;
const clientSecret = env.GITHUB_CLIENT_SECRET;

if (!clientID || !clientSecret) {
  throw new Error('Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET in environment');
}

const strategyOptions = {
  clientID,
  clientSecret,
  callbackURL: env.GITHUB_CALLBACK_URL,
  state: true,
} as unknown as StrategyOptions;

passport.use(
  new GitHubStrategy(
    strategyOptions,
    async (_access_token: string, _refreshToken: string, profile: Profile, done: DoneCallback) => {
      try {
        const user = await db.orm.public.User.upsert({
          create: {
            githubId: profile.id,
            username: profile.username ?? profile.id,
            displayName: profile.displayName ?? profile.username ?? profile.id,
            avatarUrl: profile.photos?.[0]?.value ?? null,
          },
          update: {
            displayName: profile.displayName ?? profile.username ?? profile.id,
            avatarUrl: profile.photos?.[0]?.value ?? null,
          },
          conflictOn: ['githubId'],
        });

        done(null, user);
      } catch (error) {
        done(error instanceof Error ? error : new Error('GitHub authentication failed'));
      }
    }
  )
);

passport.serializeUser((user, done) => {
  done(null, user.id);
});

passport.deserializeUser(async (id, done) => {
  try {
    const user = await db.orm.public.User.first({ id: Number(id) });
    done(null, user);
  } catch (error) {
    done(error instanceof Error ? error : new Error('Failed to load session user'));
  }
});

export default passport;
