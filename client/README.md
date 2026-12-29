# Odin Book client

React 19.3, TypeScript, Vite, TanStack Query, React Hook Form, Zod, Sonner and shadcn Base UI. The UI uses Mist semantic colors and Inter, with one reading column and a persistent header.

## Development

Run commands from `client/` with Node.js 26:

```sh
npm ci
npm run dev
```

Open http://localhost:3000. Vite forwards `/api` to the Express server at http://localhost:4000. Start the server separately using the repository README. GitHub sign-in uses the existing server session cookie.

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

The native Node test suites cover API envelopes, authentication expiry, pagination parameters, mutation payloads, network errors, aborts and trimmed form limits. They require no database or GitHub credentials. Real OAuth, cookies and interactions between two accounts still need verification against the server.

## Deployment

`cloudflare.config.ts` serves SPA routes, but currently has no API proxy. Before deploying for real use, configure same-origin `/api` forwarding to the Express API's confirmed HTTPS origin, preserving cookies and redirects. Align server `CLIENT_URL` and `GITHUB_CALLBACK_URL` with the public client URL and `/api/auth/github/callback`. Verify `/api/health`, OAuth, session persistence and logout on that public origin.

The API does not support user search, unfollow, outgoing-request cancellation or a standalone post detail route. GitHub may replace an edited display name on a subsequent sign-in.
