# Odin Book

Odin Book is a social networking project for [The Odin Project](https://www.theodinproject.com/). It pairs a React and TypeScript client with an Express API backed by PostgreSQL and Prisma ORM.

![Odin Book welcome screen with the GitHub sign-in button](docs/images/home.png)

## What works

- Sign in with GitHub, stay signed in through a database-backed session, and sign out from the client.
- The home page shows a sample feed and community activity. The entry composer previews drafts locally. Publishing, likes, comments, and follows are not wired to the client UI yet.
- The API covers posts (feed, create, update, delete), likes, comments, users, profile posts, and follow requests. Feed and lists are paginated and include the signed-in user's like and follow state.
- A deterministic seed script populates a dedicated test database on demand.

## Run locally

You need Node.js and npm (CI uses Node.js `26.13.1`), a PostgreSQL database such as Neon, and a GitHub OAuth App.

### Set up the API

From the repository root:

```sh
cd server
cp .env.example .env
npm ci
```

In `server/.env`, set:

| Variable | Local value |
| --- | --- |
| `DATABASE_URL` | Pooled PostgreSQL connection string for the session store |
| `DIRECT_URL` | Direct connection string to the same database, used by Prisma at runtime and by its CLI |
| `TEST_DATABASE_URL` | Dedicated database (name contains `test`) for integration tests and `npm run db:seed` |
| `PORT` | `4000` |
| `CLIENT_URL` | `http://localhost:3000` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Credentials for your GitHub OAuth App |
| `GITHUB_CALLBACK_URL` | `http://localhost:4000/api/auth/github/callback` |
| `SESSION_SECRET` | A random secret for signing session cookies |

In your GitHub OAuth App settings, use `http://localhost:3000` as the **Homepage URL** and the `GITHUB_CALLBACK_URL` above as the **Authorization callback URL**.

Run `npm run db:deploy` from `server/` to apply pending Prisma migrations, including on a new empty database. `npm run db:init` bootstraps the current Prisma contract directly on an empty database. The `server/migrations/app` directory contains the baseline and the contract alignment migration; review new migrations before applying them to a database with existing data.

To load deterministic sample data into the dedicated test database, set `TEST_DATABASE_URL` and run `npm run db:seed`. The seed command is never run automatically and refuses to target the application database.

Start the API from `server/`:

```sh
npm run dev
```

### Start the client

In a second terminal, from the repository root:

```sh
cd client
npm ci
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) and sign in with GitHub. The client proxies `/api` requests to `http://localhost:4000` during development. Check the API's database connection at [http://localhost:4000/api/health](http://localhost:4000/api/health).

## API

| Method | Path | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | Check API and database availability |
| `GET` | `/api/auth/github` | Start GitHub sign-in |
| `GET` | `/api/auth/github/callback` | Complete sign-in and redirect to the client |
| `GET` | `/api/auth/me` | Get the signed-in user |
| `POST` | `/api/auth/logout` | End the current session |
| `GET` | `/api/posts` | Feed of the signed-in user and accepted follows, paginated |
| `POST` | `/api/posts` | Create a post |
| `PUT` | `/api/posts/:id` | Update a post owned by the signed-in user |
| `DELETE` | `/api/posts/:id` | Delete a post owned by the signed-in user |
| `GET` | `/api/posts/:id/comments` | List comments for a post, oldest first, paginated |
| `POST` | `/api/posts/:id/comments` | Add a comment to a post |
| `POST` | `/api/posts/:id/like` | Like a post |
| `DELETE` | `/api/posts/:id/like` | Remove a like from a post |
| `GET` | `/api/users` | List users with the actor's outgoing follow status |
| `GET` | `/api/users/:id` | Get a user profile with follow status |
| `GET` | `/api/users/:id/posts` | List a user's posts, paginated |
| `PUT` | `/api/users/me` | Update the signed-in user's bio or display name |
| `POST` | `/api/follow/:userId` | Send a follow request |
| `GET` | `/api/follow` | List incoming pending follow requests |
| `POST` | `/api/follow/:id/accept` | Accept a pending follow request |
| `POST` | `/api/follow/:id/reject` | Reject a pending follow request |

All endpoints except `/api/health` and `/api/auth/github` require a signed-in session. Post and comment requests take a JSON `body` string of 1–200 characters after trimming; bios allow up to 200 characters and display names 1–30. List endpoints accept `limit` (max 100) and `offset` query parameters; defaults are 20 for posts and comments and 30 for users. Invalid pagination parameters return `400`.

## Project scripts

Run `npm run lint`, `npm run fmt:check`, and `npm run build` inside `client/` or `server/`.

Run `npm test` in `server/` to run the API tests. The integration suite runs only with `TEST_DATABASE_URL` set to a dedicated test database whose name contains `test` and that does not target the application database; in CI the suite fails when `TEST_DATABASE_URL` is missing. The suite requires a migrated test database (`npx prisma db migrate --db "$TEST_DATABASE_URL"`).

The seed script uses the same dedicated database guard. Run it explicitly from `server/`:

```sh
TEST_DATABASE_URL=postgresql://user:password@localhost:5432/odin_book_test npm run db:seed
```

Bruno collections live in `server/bruno/`. The `comments` folder creates and deletes its own post; set `sessionCookie` to run it. Set `recipientId`, `sessionCookie`, and `recipientSessionCookie` for the users and follows collections.
