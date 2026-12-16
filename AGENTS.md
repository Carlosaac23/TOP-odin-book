# Odin Book

- Run npm commands from `server/`, the only package currently present. There is no root manifest, `client/`, or test suite.
- `src/server.ts` starts Express on `PORT` (fallback: `4000`). `src/app.ts` exposes `GET /api/health`, which runs `SELECT 1` against Neon.

## Project style

- Name every new folder and file in kebab-case (for example `auth-routes.ts`, `user-profile/`).

## Server workflow

- `npm run dev` loads `.env` through Node and runs TypeScript with `--import tsx`. Prisma CLI loads `server/.env` separately in `prisma7.config.ts`; use native env loading rather than adding `dotenv`.
- Express uses pooled `DATABASE_URL`; Prisma CLI uses direct `DIRECT_URL`. Set `DIRECT_URL` before `npm ci`: the postinstall hook runs `prisma generate`, and loading the Prisma config requires that variable even for generation.
- Prisma Client is generated to `server/generated/prisma/` and ignored by Git. `lib/prisma.ts` imports it from outside `src/`; keep relative imports suffixed with `.js` for NodeNext.
- `npm run build` regenerates the client before compiling. With the current `rootDir: "."`, the entrypoint is emitted to `dist/src/server.js`; `npm start` still points to `dist/server.js`.
- Focused checks from `server/`: `npx tsc --noEmit` after generating Prisma Client, `npm run lint -- src lib`, and `npm run fmt:check -- src lib`.

## Migrations and commits

- Check `npx prisma migrate status` and review SQL before applying migrations to Neon. `20261213013247_rename_tables/migration.sql` contains `DROP TABLE`; if it is still pending and data must be retained, replace the drop/recreate operations with renames before applying it.
- For commit messages and staging rules, see `.opencode/skills/commit-conventions/SKILL.md`.

## Commit & Pull Request Guidelines

Whenever the user requests Git commits, delegate the task to the committer subagent. Wait for it to finish and report the results.
