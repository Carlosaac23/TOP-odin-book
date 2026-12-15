import type { DoneCallback, Profile } from 'passport';

import passport from 'passport';
import { Strategy as GitHubStrategy } from 'passport-github2';

import type { User as DBUser } from '../../generated/prisma/client.js';

import { prisma } from '../../lib/prisma.js';
import { env } from '../config/env.js';

declare global {
  namespace Express {
    interface User extends DBUser {}
  }
}

const clientID = env.GITHUB_CLIENT_ID;
const clientSecret = env.GITHUB_CLIENT_SECRET;
const callbackURL = env.GITHUB_CALLBACK_URL;

if (!clientID || !clientSecret) {
  throw new Error('Missing GITHUB_CLIENT_ID or GITHUB_CLIENT_SECRET in environment');
}

passport.use(
  new GitHubStrategy(
    { clientID, clientSecret, callbackURL },
    async (_access_token: string, _refreshToken: string, profile: Profile, done: DoneCallback) => {
      try {
        const user = await prisma.user.upsert({
          where: { githubId: profile.id },
          update: {
            displayName: profile.displayName ?? profile.username ?? profile.id,
            avatarUrl: profile.photos?.[0]?.value ?? null,
          },
          create: {
            githubId: profile.id,
            username: profile.username ?? profile.id,
            displayName: profile.displayName ?? profile.username ?? profile.id,
            avatarUrl: profile.photos?.[0]?.value ?? null,
          },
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
    const user = await prisma.user.findUnique({ where: { id: Number(id) } });
    done(null, user);
  } catch (error) {
    done(error instanceof Error ? error : new Error('Failed to load session user'));
  }
});

export default passport;
