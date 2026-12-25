# Odin Book

Odin Book is a social networking project for [The Odin Project](https://www.theodinproject.com/). It pairs a React and TypeScript client with an Express API backed by PostgreSQL and Prisma ORM.

![Odin Book welcome screen with the GitHub sign-in button](docs/images/home.png)

## What works

- Sign in with GitHub, stay signed in through a database-backed session, and sign out from the client.
- The home page shows a sample feed and community activity. The entry composer previews drafts locally. Publishing, likes, comments, and follows are not wired to the API.
- The API lets signed-in users list, create, edit, and delete their own posts. The sample feed does not use those endpoints.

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
| `PORT` | `4000` |
| `CLIENT_URL` | `http://localhost:3000` |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Credentials for your GitHub OAuth App |
| `GITHUB_CALLBACK_URL` | `http://localhost:4000/api/auth/github/callback` |
| `SESSION_SECRET` | A random secret for signing session cookies |

In your GitHub OAuth App settings, use `http://localhost:3000` as the **Homepage URL** and the `GITHUB_CALLBACK_URL` above as the **Authorization callback URL**.

For a **new, empty development database**, run `npm run db:init` from `server/` once to apply the current Prisma contract. If you already have a database initialized for this contract, skip initialization. `npm run db:deploy` applies pending Prisma migrations when migration files exist; this checkout does not include application migrations.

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
| `GET` | `/api/posts` | List up to 20 of the signed-in user's latest posts |
| `POST` | `/api/posts` | Create a post |
| `PUT` | `/api/posts/:id` | Update a post owned by the signed-in user |
| `DELETE` | `/api/posts/:id` | Delete a post owned by the signed-in user |

Post endpoints require a signed-in session. Create and update requests take a JSON `body` string of 1–1,200 characters after trimming.

## Project scripts

Run `npm run lint`, `npm run fmt:check`, and `npm run build` inside `client/` or `server/`.

Run `npm test` in `server/` to run the API tests. The OAuth integration suite is skipped unless `TEST_DATABASE_URL` is set. Use a dedicated test database for integration tests.
