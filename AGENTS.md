# Odin Book

- Run npm commands inside `server/` or `client/`. There is no root manifest.
- `src/app.ts` creates the Express app: `express.json()`, `GET /api/health` (runs `SELECT 1` against Neon), the `/api/auth` router (`src/routes/auth.ts`: session, Passport GitHub, login/callback, `/me`, logout), and the JSON 404/500 handlers. express-session and Passport middleware are mounted only under `/api/auth`, so `/api/health` bypasses the session store.
- `src/server.ts` starts Express directly with `app.listen(env.PORT, ...)`.

## Project style

- Name every new folder and file in kebab-case (for example `auth-routes.ts`, `user-profile/`).

## Server workflow

- `npm run dev` loads `.env` through Node and runs TypeScript with `--import tsx`. Prisma CLI loads `server/.env` separately in `prisma7.config.ts`; use native env loading rather than adding `dotenv`.
- The server uses pooled `DATABASE_URL`; Prisma CLI uses direct `DIRECT_URL`. Set `DIRECT_URL` before `npm ci`: the postinstall hook runs `prisma generate`, and loading the Prisma config requires that variable even for generation.
- Prisma Client is generated to `server/generated/prisma/` and ignored by Git. `lib/prisma.ts` imports it from outside `src/`; keep relative imports suffixed with `.js` for NodeNext.
- `npm run build` regenerates the client before compiling. With `rootDir: "."`, the entrypoint is emitted to `dist/src/server.js`; `npm start` runs `node --env-file-if-exists=.env dist/src/server.js`.
- `npm test` runs the `node:test` suite with `--import tsx`; HTTP tests use `supertest`. The unit checks in `test/app.test.ts` always run; the OAuth/session integration suite in `test/auth-flow.test.ts` runs only when `TEST_DATABASE_URL` points to a dedicated test database (never the application Neon database) and uses a local stub GitHub provider, so it needs no GitHub credentials.
- Focused checks from `server/`: `npx tsc --noEmit` after generating Prisma Client, `npm run lint -- src lib test`, and `npm run fmt:check -- src lib test`.

## Migrations and commits

- Check `npx prisma migrate status` and review SQL before applying migrations to Neon. `20261213013247_rename_tables/migration.sql` contains `DROP TABLE`; if it is still pending and data must be retained, replace the drop/recreate operations with renames before applying it.
- For commit messages and staging rules, see `.opencode/skills/commit-conventions/SKILL.md`.

## Commit & Pull Request Guidelines

Whenever the user requests Git commits, delegate the task to the committer subagent. Wait for it to finish and report the results.
