import 'dotenv/config';
import postgres from '@prisma/orm-postgres/runtime';
import { contractFromJson } from '@prisma/orm-postgres/static';

import type { Contract } from './prisma/contract.js';

import { assertSafeTestDatabaseUrl } from './helpers/test-database.js';
import contractJson from './prisma/contract.json' with { type: 'json' };

const contract = contractFromJson<Contract>(contractJson);
const BASE_TIME = Date.parse('2026-01-01T12:00:00.000Z');

function timestamp(minutes: number): Date {
  return new Date(BASE_TIME + minutes * 60_000);
}

const seedUsers = [
  {
    githubId: 'seed-github-alice',
    username: 'seed_alice',
    displayName: 'Alice Seed',
    bio: 'Book lover and coffee drinker.',
    avatarUrl: 'https://example.com/avatars/seed-alice.png',
  },
  {
    githubId: 'seed-github-bob',
    username: 'seed_bob',
    displayName: 'Bob Seed',
    bio: 'Reading through the classics.',
    avatarUrl: 'https://example.com/avatars/seed-bob.png',
  },
  {
    githubId: 'seed-github-carol',
    username: 'seed_carol',
    displayName: 'Carol Seed',
    bio: null,
    avatarUrl: null,
  },
  {
    githubId: 'seed-github-dave',
    username: 'seed_dave',
    displayName: 'Dave Seed',
    bio: 'Sharing notes from the library.',
    avatarUrl: 'https://example.com/avatars/seed-dave.png',
  },
] as const;

const seedFollows = [
  {
    requester: 'seed_alice',
    recipient: 'seed_bob',
    status: 'ACCEPTED',
    createdAt: timestamp(10),
    respondedAt: timestamp(11),
  },
  {
    requester: 'seed_bob',
    recipient: 'seed_carol',
    status: 'ACCEPTED',
    createdAt: timestamp(20),
    respondedAt: timestamp(21),
  },
  {
    requester: 'seed_carol',
    recipient: 'seed_dave',
    status: 'PENDING',
    createdAt: timestamp(30),
    respondedAt: null,
  },
  {
    requester: 'seed_dave',
    recipient: 'seed_alice',
    status: 'ACCEPTED',
    createdAt: timestamp(40),
    respondedAt: timestamp(41),
  },
] as const;

const seedPosts = [
  {
    author: 'seed_alice',
    body: 'Finished my first chapter of the month.',
    createdAt: timestamp(60),
  },
  {
    author: 'seed_alice',
    body: 'Looking for recommendations on short stories.',
    createdAt: timestamp(61),
  },
  {
    author: 'seed_bob',
    body: 'Today I started reading a new novel.',
    createdAt: timestamp(62),
  },
  {
    author: 'seed_bob',
    body: 'What is on your reading list this week?',
    createdAt: timestamp(63),
  },
  {
    author: 'seed_carol',
    body: 'Shared notes from the library visit.',
    createdAt: timestamp(64),
  },
  {
    author: 'seed_dave',
    body: 'Trying to read twenty pages every evening.',
    createdAt: timestamp(65),
  },
] as const;

const seedComments = [
  {
    author: 'seed_bob',
    postBody: 'Finished my first chapter of the month.',
    body: 'Nice start!',
    createdAt: timestamp(70),
  },
  {
    author: 'seed_alice',
    postBody: 'Today I started reading a new novel.',
    body: 'What are you reading?',
    createdAt: timestamp(71),
  },
  {
    author: 'seed_carol',
    postBody: 'Today I started reading a new novel.',
    body: 'Keep us posted!',
    createdAt: timestamp(72),
  },
  {
    author: 'seed_alice',
    postBody: 'Trying to read twenty pages every evening.',
    body: 'That is a great habit.',
    createdAt: timestamp(73),
  },
] as const;

const seedLikes = [
  {
    user: 'seed_alice',
    postBody: 'Today I started reading a new novel.',
    createdAd: timestamp(80),
  },
  {
    user: 'seed_bob',
    postBody: 'Finished my first chapter of the month.',
    createdAd: timestamp(81),
  },
  {
    user: 'seed_carol',
    postBody: 'Looking for recommendations on short stories.',
    createdAd: timestamp(82),
  },
  {
    user: 'seed_dave',
    postBody: 'What is on your reading list this week?',
    createdAd: timestamp(83),
  },
  {
    user: 'seed_alice',
    postBody: 'Shared notes from the library visit.',
    createdAd: timestamp(84),
  },
] as const;

function createClient(url: string) {
  return postgres({ contract, url });
}

type SeedClient = ReturnType<typeof createClient>;

async function ensureUser(db: SeedClient, user: (typeof seedUsers)[number]): Promise<number> {
  const existing = await db.orm.public.User.select('id').where({ githubId: user.githubId }).first();

  if (existing) {
    return existing.id;
  }

  const created = await db.orm.public.User.select('id').create(user);

  return created.id;
}

async function ensureFollow(
  db: SeedClient,
  requesterId: number,
  recipientId: number,
  follow: (typeof seedFollows)[number]
): Promise<void> {
  const existing = await db.orm.public.Follow.select('id')
    .where({ requesterId, recipientId })
    .first();

  if (existing) {
    return;
  }

  await db.orm.public.Follow.create({
    requesterId,
    recipientId,
    status: follow.status,
    createdAt: follow.createdAt,
    respondedAt: follow.respondedAt,
  });
}

async function ensurePost(
  db: SeedClient,
  authorId: number,
  post: (typeof seedPosts)[number]
): Promise<number> {
  const existing = await db.orm.public.Post.select('id')
    .where({ authorId, body: post.body })
    .first();

  if (existing) {
    return existing.id;
  }

  const created = await db.orm.public.Post.select('id').create({
    authorId,
    body: post.body,
    createdAt: post.createdAt,
  });

  return created.id;
}

async function ensureComment(
  db: SeedClient,
  postId: number,
  authorId: number,
  comment: (typeof seedComments)[number]
): Promise<void> {
  const existing = await db.orm.public.Comment.select('id')
    .where({ postId, authorId, body: comment.body })
    .first();

  if (existing) {
    return;
  }

  await db.orm.public.Comment.create({
    postId,
    authorId,
    body: comment.body,
    createdAt: comment.createdAt,
  });
}

async function ensureLike(
  db: SeedClient,
  userId: number,
  postId: number,
  like: (typeof seedLikes)[number]
): Promise<void> {
  const existing = await db.orm.public.Like.select('userId').where({ userId, postId }).first();

  if (existing) {
    return;
  }

  await db.orm.public.Like.create({
    userId,
    postId,
    createdAd: like.createdAd,
  });
}

async function seed(db: SeedClient): Promise<void> {
  const userIds = new Map<string, number>();
  const postIds = new Map<string, number>();

  for (const user of seedUsers) {
    userIds.set(user.username, await ensureUser(db, user));
  }

  for (const follow of seedFollows) {
    const requesterId = userIds.get(follow.requester);
    const recipientId = userIds.get(follow.recipient);

    if (requesterId === undefined || recipientId === undefined) {
      throw new Error(
        `Seed follow references unknown users: ${follow.requester} -> ${follow.recipient}`
      );
    }

    await ensureFollow(db, requesterId, recipientId, follow);
  }

  for (const post of seedPosts) {
    const authorId = userIds.get(post.author);

    if (authorId === undefined) {
      throw new Error(`Seed post references unknown user: ${post.author}`);
    }

    postIds.set(post.body, await ensurePost(db, authorId, post));
  }

  for (const comment of seedComments) {
    const authorId = userIds.get(comment.author);
    const postId = postIds.get(comment.postBody);

    if (authorId === undefined || postId === undefined) {
      throw new Error(`Seed comment references unknown records: ${comment.author}`);
    }

    await ensureComment(db, postId, authorId, comment);
  }

  for (const like of seedLikes) {
    const userId = userIds.get(like.user);
    const postId = postIds.get(like.postBody);

    if (userId === undefined || postId === undefined) {
      throw new Error(`Seed like references unknown records: ${like.user}`);
    }

    await ensureLike(db, userId, postId, like);
  }
}

async function main(): Promise<void> {
  const testDatabaseUrl = process.env.TEST_DATABASE_URL;

  if (!testDatabaseUrl) {
    throw new Error('TEST_DATABASE_URL is required to run the seed script');
  }

  assertSafeTestDatabaseUrl(testDatabaseUrl, [process.env.DATABASE_URL, process.env.DIRECT_URL], {
    allowLocalEquality: true,
  });

  const db = createClient(testDatabaseUrl);

  try {
    await seed(db);
    console.log('Seed data applied successfully');
  } finally {
    await db.close();
  }
}

await main();
