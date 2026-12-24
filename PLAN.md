# Odin Book — Implementation Plan

Last updated: 2026-12-18  
Repository: TOP-odin-book

## 1. Status

- Phase 0 is complete: server scaffold, Prisma 7 schema, initial migration,
  health endpoint, lint/format config, and API collection in `server/bruno`.
- Phase 1 authentication is complete: GitHub OAuth, `express-session` with
  `connect-pg-simple` sessions, Passport GitHub strategy, logout, and the React
  client login/home pages.
- The HTTP API runs on Express 5 (`server/src/app.ts` and `server/src/server.ts`).
  `express-session` and Passport middleware are mounted only on the `/api/auth`
  router in `server/src/routes/auth.ts`, so `/api/health` bypasses the session
  store.
- Pending: posts, follows, comments, likes, seed data, remaining client UI,
  and deployment.
- Known issues:
  - Migration `20261213013247_rename_tables` still contains `DROP TABLE` and has
    not been applied to Neon. Replace it with renames if data must be kept.
  - The rename migration was committed as generated; review it before deploy.

## 2. Product Scope (MVP)

A private social feed. Visitors see only the sign-in page.

- Sign in with GitHub.
- Profile with display name, bio, avatar, and own posts.
- User directory with follow requests.
- Accept or reject incoming follow requests.
- Text posts, comments, and likes.
- Feed with own posts and posts from accepted follows, newest first.
- Seed data with Faker and a deployed public URL.
- Out of scope: chat, notifications, real-time updates, image uploads,
  and guest sign-in. Revisit after the MVP is deployed.

## 3. Architecture

- `client/`: React 19 + Vite 8 + TypeScript 7
- `server/`: Express 5 on Node.js + Prisma 7 + TypeScript 7 + PostgreSQL (Neon)
- Each package has its own `package.json`; no root workspace.
- Development: client on `:3000`, server on `:4000`.
- Vite proxies `/api` to `http://localhost:4000`, so cookies stay same-origin.
- Server uses pooled `DATABASE_URL`; Prisma CLI uses direct `DIRECT_URL`.
- `.env` is loaded by Node (server) and by `prisma7.config.ts` (Prisma CLI).
  Do not add `dotenv`.
- `server/src/server.ts` starts Express directly with `app.listen`. In
  `server/src/app.ts`, `express.json()` and `GET /api/health` run without session
  middleware; `/api/auth/*` passes through `express-session` and Passport in
  `server/src/routes/auth.ts`. Unknown routes return JSON 404 and errors return
  JSON 500.
- Production: serve `client/dist` from the Express server so the app deploys as
  one service.

## 4. Data Model

| Model   | Fields                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| User    | id, githubId (unique), username (unique), displayName, bio, avatarUrl, createdAt   |
| Follow  | id, requesterId, recipientId, status (PENDING \| ACCEPTED), createdAt, respondedAt |
| Post    | id, authorId, body, createdAt; index on (authorId, createdAt)                      |
| Comment | id, postId, authorId, body, createdAt; index on (postId, createdAt)                |
| Like    | userId, postId, createdAt; primary key (userId, postId)                            |

Follow constraints: `unique(requesterId, recipientId)`; indexes on
`(recipientId, status)` and `(requesterId, status)`.

Rules:

- Follow is directed: A following B does not imply B following A.
- Pending requests do not affect the feed.
- A rejected request is deleted, so the sender can request again.
- Profiles are visible to any signed-in user; only the feed is filtered.
- Server derives the actor from the session; never trust a client-sent `userId`.
- Table names are mapped to plural snake_case with `@@map`.

## 5. API Surface

### Done

| Method | Endpoint                    |
| ------ | --------------------------- |
| GET    | `/api/health`               |
| GET    | `/api/auth/github`          |
| GET    | `/api/auth/github/callback` |
| POST   | `/api/auth/logout`          |
| GET    | `/api/auth/me`              |

### Planned

| Method | Endpoint                          | Purpose                   |
| ------ | --------------------------------- | ------------------------- |
| GET    | `/api/posts`                      | Feed for the current user |
| POST   | `/api/posts`                      | Create a post             |
| GET    | `/api/users`                      | List users                |
| GET    | `/api/users/:id`                  | User profile              |
| PATCH  | `/api/users/me`                   | Update current user       |
| POST   | `/api/users/:id/follow`           | Request to follow a user  |
| GET    | `/api/follow-requests`            | Incoming follow requests  |
| POST   | `/api/follow-requests/:id/accept` | Accept a follow request   |
| POST   | `/api/follow-requests/:id/reject` | Reject a follow request   |
| POST   | `/api/posts/:id/comments`         | Add a comment             |
| POST   | `/api/posts/:id/like`             | Like a post               |
| DELETE | `/api/posts/:id/like`             | Unlike a post             |

## 6. Phases

### Phase 0 — Base (done)

- Express, TypeScript, Prisma 7, Neon connection, health route, migrations.
- **Exit:** `GET /api/health` returns `{"ok":true,"db":"up"}`.

### Phase 1 — Authentication (done)

- Create the client with Vite and the `/api` proxy.
- Add `express-session` with `connect-pg-simple` and a Session table.
- Configure `passport-github2`; create the user on first login.
- Add `requireAuth` middleware and the sign-in screen.
- **Exit:** sign in, reload, sign out, and sign in again without duplicates.
- `express-session` and Passport middleware are scoped to `/api/auth` in the
  Express 5 router; `/api/health` bypasses the session store.

### Phase 2 — Posts

- `POST /api/posts` with server-side validation.
- Feed query for the current user only (own posts at first).
- Post component with author, body, date, comments, and like count.
- **Exit:** create a post and see it after reload.

### Phase 3 — Follows

- User directory with Follow, Pending, and Following states.
- Follow requests page with accept and reject.
- Include accepted follows in the feed query.
- **Exit:** with two accounts, a post appears in the feed only after acceptance.

### Phase 4 — Comments and Likes

- Add and list comments; toggle likes.
- Reuse the same post component in feed and profile.
- **Exit:** interactions persist and are visible from both screens.

### Phase 5 — Client UI

- Routes for feed, users, requests, profile, and login.
- Loading, empty, and error states; responsive layout.
- **Exit:** full flow works on mobile width without console errors.

### Phase 6 — Seed and Polish

- `prisma/seed.ts` with Faker: users, follows, posts, comments, likes.
- Configure `migrations.seed` in `prisma7.config.ts`.
- **Exit:** a fresh database can be seeded with one command.

### Phase 7 — Deployment

- Deploy server and database; run `prisma migrate deploy`.
- Configure GitHub OAuth callback and session cookie for HTTPS.
- Build the client and serve it from the Express server.
- **Exit:** the complete flow works from the public URL with two accounts.

## 7. End-to-End Verification

1. Signed out, feed and profiles redirect to sign-in; writes are blocked.
2. User B posts. User A sees it on B's profile but not in A's feed.
3. A requests to follow B. The button shows Pending; the feed does not change.
4. B accepts. B's post appears in A's feed; A's posts do not appear in B's.
5. A comments and likes. Both changes persist and match on feed and profile.
6. A signs out and back in. Data and session survive.
7. A third user cannot accept a request addressed to B.

## 8. Risks and Notes

- Prisma 7 does not load `.env` automatically; `prisma7.config.ts` uses
  `loadEnvFile` from `node:process`.
- Prisma Client is generated into `server/generated/prisma` and ignored by Git.
  Run `prisma generate` after schema changes; build and postinstall already do.
- Relative imports need `.js` suffixes under NodeNext.
- The postinstall hook runs `prisma generate` and therefore needs `DIRECT_URL`.
- Neon pooled connections are for app traffic; migrations need the direct URL.
- If Prisma Migrate fails on the shadow database, add a second Neon branch
  and set `shadowDatabaseUrl`.

## 9. Commands

### From `server/`

```sh
npm run dev          # start the API with watch mode
npm run build        # prisma generate + tsc
npm start            # run compiled server (dist/src/server.js)
npm test             # node:test + supertest suite (auth suite needs TEST_DATABASE_URL)
npm run db:migrate   # prisma migrate dev
npm run db:deploy    # prisma migrate deploy
npm run db:studio    # prisma studio
npm run lint         # oxlint
npm run fmt:check    # oxfmt --check
npx tsc --noEmit     # typecheck after generating Prisma Client
```

### From `client/`

```sh
npm run dev
npm run build
```
