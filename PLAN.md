# Odin Book — Implementation Plan

Last updated: 2026-12-25
Repository: TOP-odin-book

## 1. Status

- Phase 0 is complete: server scaffold, Prisma 8 contract and baseline migration,
  health endpoint, lint/format config, and API collection in `server/bruno`.
- Phase 1 authentication is complete: GitHub OAuth, `express-session` with
  `connect-pg-simple` sessions, Passport GitHub strategy, logout, and the React
  client login/home pages.
- Backend posts, users, follows, and likes are complete. The feed returns the
  current user's posts plus posts from accepted follows; pending requests do not
  affect it. Bruno collections cover status, auth, posts, users, follows, and
  likes.
- Pending: comments, seed data, remaining client UI, and deployment.
- Known issues:
  - `Like.createdAd` is misspelled in the Prisma contract; renaming it is pending.
  - No migration was applied or changed in this work; review migrations before
    applying them to Neon.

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

- `client/`: React 19 + Vite 8 + TypeScript 7, with the Cloudflare Vite plugin.
- `server/`: Express 5 on Node.js + Prisma 8 + TypeScript 7 + PostgreSQL (Neon).
- Each package has its own `package.json`; no root workspace.
- Development: client on `:3000`, server on `:4000`.
- Vite proxies `/api` to `http://localhost:4000`, so cookies stay same-origin.
- Session storage uses pooled `DATABASE_URL`; the Prisma ORM runtime and Prisma
  CLI use direct `DIRECT_URL`.
- Prisma 8 uses the contract at `server/src/prisma/contract.prisma`, with
  generated `server/src/prisma/contract.json` and `contract.d.ts` emitted by
  `prisma contract emit`. `server/src/prisma/db.ts` uses the
  `@prisma/orm-postgres/runtime` client; `server/prisma.config.ts` configures the
  Prisma CLI.
- `.env` is loaded with `dotenv/config` in `server/src/server.ts`,
  `server/src/prisma/db.ts`, and `server/prisma.config.ts`.
- `server/src/app.ts` registers `express.json()` and `GET /api/health` before
  session middleware. The `/api/auth`, `/api/posts`, `/api/users`, and
  `/api/follow` routers mount `express-session` and Passport; `/api/health`
  bypasses the session store. Unknown routes return JSON 404 and errors return
  JSON 500.
- Responses use the `JSONResponse` envelope: `{ success: true, message, data? }`
  for success and `{ success: false, message, error: { code } }` for errors.
  `204` responses have no body.

## 4. Data Model

| Model   | Fields                                                                             |
| ------- | ---------------------------------------------------------------------------------- |
| User    | id, githubId (unique), username (unique), displayName, bio, avatarUrl, createdAt   |
| Follow  | id, requesterId, recipientId, status (PENDING \| ACCEPTED), createdAt, respondedAt |
| Post    | id, authorId, body, createdAt; index on (authorId, createdAt)                      |
| Comment | id, postId, authorId, body, createdAt; index on (postId, createdAt)                |
| Like    | userId, postId, createdAd (typo for createdAt; pending rename); primary key (userId, postId) |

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
| GET    | `/api/posts`                |
| POST   | `/api/posts`                |
| PUT    | `/api/posts/:id`            |
| DELETE | `/api/posts/:id`            |
| POST   | `/api/posts/:id/like`       |
| DELETE | `/api/posts/:id/like`       |
| GET    | `/api/users`                |
| GET    | `/api/users/:id`            |
| PUT    | `/api/users/me`             |
| POST   | `/api/follow/:userId`       |
| GET    | `/api/follow`               |
| POST   | `/api/follow/:id/accept`    |
| POST   | `/api/follow/:id/reject`    |

### Planned

| Method | Endpoint                  | Purpose       |
| ------ | ------------------------- | ------------- |
| POST   | `/api/posts/:id/comments` | Add a comment |

## 6. Phases

### Phase 0 — Base (done)

- Express, TypeScript, Prisma 8, Neon connection, health route, migrations.
- **Exit:** `GET /api/health` returns
  `{"success":true,"message":"Service is healthy","data":{"db":"up"}}`.

### Phase 1 — Authentication (done)

- Create the client with Vite and the `/api` proxy.
- Add `express-session` with `connect-pg-simple` and a Session table.
- Configure `passport-github2`; create the user on first login.
- Add `requireAuth` middleware and the sign-in screen.
- **Exit:** sign in, reload, sign out, and sign in again without duplicates.
- Session and Passport middleware are mounted on the API routers in
  `server/src/app.ts`; `/api/health` bypasses the session store.

### Phase 2 — Posts (backend done; client pending)

- Backend: `GET/POST /api/posts` and `PUT/DELETE /api/posts/:id` with server-side
  body validation; feed returns the current user's posts plus posts from
  accepted follows, newest first, limit 20.
- Client: post component with author, body, date, comments, and like count is
  pending.
- **Exit:** create a post and see it after reload.

### Phase 3 — Follows (backend done; client pending)

- Backend: `POST /api/follow/:userId`, `GET /api/follow`,
  `POST /api/follow/:id/accept`, and `POST /api/follow/:id/reject`; the feed
  includes only accepted follows.
- Client: user directory states and follow requests page are pending.
- **Exit:** with two accounts, a post appears in the feed only after acceptance.

### Phase 4 — Comments and Likes (likes backend done; comments pending)

- Likes backend: `POST /api/posts/:id/like` and `DELETE /api/posts/:id/like`.
- Comments backend and the client comment/like interactions are pending.
- **Exit:** interactions persist and are visible from both screens.

### Phase 5 — Client UI

- Routes for feed, users, requests, profile, and login.
- Loading, empty, and error states; responsive layout.
- **Exit:** full flow works on mobile width without console errors.

### Phase 6 — Seed and Polish

- `prisma/seed.ts` with Faker: users, follows, posts, comments, likes.
- Configure the seed command in `server/prisma.config.ts`.
- **Exit:** a fresh database can be seeded with one command.

### Phase 7 — Deployment

- Deploy server and database; apply database migrations with
  `npm run db:deploy`.
- Configure GitHub OAuth callback and session cookie for HTTPS.
- Build and deploy the client.
- **Exit:** the complete flow works from the public URL with two accounts.

## 7. End-to-End Verification

For Bruno, run `server/bruno/follows/` with two signed-in test accounts. Set
`sessionCookie` to the requester's cookie value, `recipientSessionCookie` to
the recipient's cookie value, and `recipientId` to the recipient's user ID.
Use a pair without an existing follow in that direction: the run rejects the
first request, resends it, checks that the requester cannot accept it, and
ends with an accepted follow. Run `server/bruno/likes/` with `sessionCookie`;
it creates and deletes its own test post.

1. Signed out, feed and profiles redirect to sign-in; writes are blocked.
2. User B posts. User A sees it on B's profile but not in A's feed.
3. A requests to follow B. The button shows Pending; the feed does not change.
4. B accepts. B's post appears in A's feed; A's posts do not appear in B's.
5. A comments and likes. Both changes persist and match on feed and profile.
6. A signs out and back in. Data and session survive.
7. A third user cannot accept a request addressed to B.

## 8. Risks and Notes

- Prisma 8 contract generation runs through `prisma contract emit`, including the
  `prebuild` script; generated `contract.json` and `contract.d.ts` live under
  `server/src/prisma/`.
- `DIRECT_URL` is read by `server/src/prisma/db.ts` and
  `server/prisma.config.ts`; set it in `server/.env` before starting the server
  or running Prisma commands.
- Neon pooled connections are used for session storage (`DATABASE_URL`); the
  Prisma ORM runtime and migrations use the direct `DIRECT_URL`.
- Relative imports need `.js` suffixes under NodeNext.
- `Like.createdAd` is a typo in the Prisma contract; renaming it requires a
  pending migration.
- Review generated migrations before applying them to Neon; no migration was
  changed or applied in this work.

## 9. Commands

### From `server/`

```sh
npm run dev          # start the API with watch mode
npm run build        # prisma contract emit (prebuild) + tsc
npm start            # run compiled server (dist/src/server.js)
npm test             # node:test + supertest suite (auth suite needs TEST_DATABASE_URL)
npm run db:deploy    # prisma db migrate
npm run db:init      # prisma db init
npm run db:plan      # prisma contract emit && prisma migration plan
npm run db:update    # prisma contract emit && prisma db update
npm run db:studio    # prisma studio
npm run lint         # oxlint
npm run fmt:check    # oxfmt --check
npx tsc --noEmit     # typecheck
```

### From `client/`

```sh
npm run dev
npm run build
```
