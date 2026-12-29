# Odin Book

Odin Book is a social networking project for [The Odin Project](https://www.theodinproject.com/). It pairs a React and TypeScript client with an Express API backed by PostgreSQL and Prisma ORM.

![Odin Book Home with the post composer, followed accounts, likes and comments](docs/images/home.png)

## What works

- Sign in with GitHub, stay signed in through a database-backed session, and sign out from the client.
- Home shows your posts and posts from accepted follows. Publish, edit or delete your posts, like posts, and open conversations to read or add comments.
- Browse People, send and respond to follow requests, and view or edit your profile. Lists are paginated and failed submissions preserve your drafts.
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

| Variable                                   | Local value                                                                             |
| ------------------------------------------ | --------------------------------------------------------------------------------------- |
| `DATABASE_URL`                             | Pooled PostgreSQL connection string for the session store                               |
| `DIRECT_URL`                               | Direct connection string to the same database, used by Prisma at runtime and by its CLI |
| `TEST_DATABASE_URL`                        | Dedicated database (name contains `test`) for integration tests and `npm run db:seed`   |
| `PORT`                                     | `4000`                                                                                  |
| `CLIENT_URL`                               | `http://localhost:3000`                                                                 |
| `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` | Credentials for your GitHub OAuth App                                                   |
| `GITHUB_CALLBACK_URL`                      | `http://localhost:4000/api/auth/github/callback`                                        |
| `SESSION_SECRET`                           | A random secret for signing session cookies                                             |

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
cp .env.example .env
npm ci
npm run dev
```

Set `VITE_API_URL=http://localhost:4000` in `client/.env`. If that file already exists, add or update this variable instead of replacing the file. The value is the backend origin without `/api`; endpoint paths already contain that prefix.

Open [http://localhost:3000](http://localhost:3000) and sign in with GitHub. The browser calls the API at port 4000 directly, including cookies; there is no Vite proxy. Use `localhost` consistently for both applications and the OAuth callback. CORS permits exactly the origin configured by the server's `CLIENT_URL`. Check the API's database connection at [http://localhost:4000/api/health](http://localhost:4000/api/health).
