# Odin Book

- Run npm commands inside `server/` or `client/`. There is no root manifest.
- `src/app.ts` builds the Hono app: `GET /api/health` (runs `SELECT 1` against Neon), `GET /api/auth/me`, and the JSON 404/500 handlers.
- `src/http-server.ts` creates the single Node HTTP listener. Public routes go straight to Hono through `@hono/node-server`; `/api/auth/*` requests first run the Connect-style chain in `src/auth/node-chain.ts` (express-session, Passport GitHub, login/callback/logout), then the remaining auth routes are handled by Hono. Authenticated identity is passed to Hono through request-scoped `HttpBindings` (`src/types/app-env.ts`), never a shared user or client header.

## Project style

- Name every new folder and file in kebab-case (for example `auth-routes.ts`, `user-profile/`).

## Server workflow

- `npm run dev` loads `.env` through Node and runs TypeScript with `--import tsx`. Prisma CLI loads `server/.env` separately in `prisma7.config.ts`; use native env loading rather than adding `dotenv`.
- The server uses pooled `DATABASE_URL`; Prisma CLI uses direct `DIRECT_URL`. Set `DIRECT_URL` before `npm ci`: the postinstall hook runs `prisma generate`, and loading the Prisma config requires that variable even for generation.
- Prisma Client is generated to `server/generated/prisma/` and ignored by Git. `lib/prisma.ts` imports it from outside `src/`; keep relative imports suffixed with `.js` for NodeNext.
- `npm run build` regenerates the client before compiling. With `rootDir: "."`, the entrypoint is emitted to `dist/src/server.js`; `npm start` runs `node --env-file-if-exists=.env dist/src/server.js`.
- `npm test` runs the `node:test` suite with `--import tsx`. The Hono `app.request()` checks always run; the listener/OAuth/session suite runs only when `TEST_DATABASE_URL` points to a dedicated test database (never the application Neon database) and uses a local stub GitHub provider, so it needs no GitHub credentials.
- Focused checks from `server/`: `npx tsc --noEmit` after generating Prisma Client, `npm run lint -- src lib test`, and `npm run fmt:check -- src lib test`.

## Migrations and commits

- Check `npx prisma migrate status` and review SQL before applying migrations to Neon. `20261213013247_rename_tables/migration.sql` contains `DROP TABLE`; if it is still pending and data must be retained, replace the drop/recreate operations with renames before applying it.
- For commit messages and staging rules, see `.opencode/skills/commit-conventions/SKILL.md`.

## Commit & Pull Request Guidelines

Whenever the user requests Git commits, delegate the task to the committer subagent. Wait for it to finish and report the results.
