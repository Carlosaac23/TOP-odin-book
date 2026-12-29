# Odin Book client

React 19.3, TypeScript, Vite, TanStack Query, React Hook Form, Zod, Sonner and shadcn Base UI. The UI uses Mist semantic colors and Inter, with one reading column and a persistent header.

## Development

Run commands from `client/` with Node.js 26:

```sh
cp .env.example .env
npm ci
npm run dev
```

Open http://localhost:3000. The browser calls the Express server at http://localhost:4000 directly, with cookies. Set `VITE_API_URL=http://localhost:4000` in `client/.env`; if the file already exists, add this variable without replacing the file. Development defaults to this origin when the variable is absent. There is no Vite proxy. Start the server separately using the repository README and set its `CLIENT_URL=http://localhost:3000`. Use the same hostname for the frontend, backend and OAuth callback.

## Routes and data

- `/`: paginated feed, publishing, editing, deletion, likes and expandable comments.
- `/people`: paginated member directory and follow requests.
- `/requests`: incoming follow requests with accept and reject actions.
- `/users/:id`: profile and posts fetched in parallel; the current user can edit their name and bio.
- `/login` and `/sign-up`: GitHub access. Signed-out visitors keep their requested URL; successful OAuth follows the server's configured redirect.
- Unknown paths render a not-found state.

Navigation supports links, direct reloads and browser history. `src/lib/query-keys.ts` owns cache keys. Post mutations update all cached post lists and revalidate server counts. Logout and unauthorized responses cancel pending queries and clear private caches. The session rechecks on focus and every minute. Failed forms keep their drafts until success or navigation.

React View Transitions provide the first content reveal and a shared avatar between the directory or requests and a cached profile. Profile links prefetch the profile and first page of posts on hover or focus. Background refreshes, form input and comment toggles stay immediate. Reduced motion disables animations.

## Checks

```sh
npm test
npm run lint
npm run fmt:check
npm run build
```

Provide `VITE_API_URL` through `.env` or the build environment before building.

The native Node test suites cover origin validation, absolute API URLs, cookie credentials, API envelopes, authentication expiry, pagination parameters, mutation payloads, network errors, aborts and trimmed form limits. They require no database or GitHub credentials. Real OAuth, cookies and interactions between two accounts still need verification against the server.

## Deployment

Set `VITE_API_URL` to the public HTTPS origin of the Render backend **in the Cloudflare build environment**, without `/api` or any other path. The endpoints already contain `/api/...`; the same URL builder is used for requests and GitHub navigation. Production builds reject absent or invalid origins. This value is public and embedded during compilation, so changing it requires rebuilding. Runtime Worker variables do not change the compiled bundle.

`cloudflare.config.ts` serves SPA routes; API forwarding is unnecessary. In Render, set `NODE_ENV=production`, `CLIENT_URL` to the exact public frontend origin, and `GITHUB_CALLBACK_URL` to the API origin plus `/api/auth/github/callback`. Register that same callback with GitHub. The API permits credentialed CORS only for `CLIENT_URL`.

The backend uses `HttpOnly; SameSite=None; Secure` cookies in production and `SameSite=Lax` cookies for local HTTP. Creation and logout use matching cookie attributes. Render's HTTPS ingress is trusted as the immediate proxy. The default Cloudflare and Render domains need third-party cookies to maintain this session; browsers blocking them may prevent login. This limitation is accepted for the current deployment.

Verify `/api/health`, the GitHub redirect to the API, the return to the frontend, `/api/auth/me`, publishing and logout on the real public origins after configuring both providers.

The API does not support user search, unfollow, outgoing-request cancellation or a standalone post detail route. GitHub may replace an edited display name on a subsequent sign-in.
