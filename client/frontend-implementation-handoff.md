# Odin Book — Frontend Implementation Handoff

The API-driven frontend implementation is complete in `client/`. The existing GitHub/Passport flow and `/api` contract are preserved. Production integration and two-account verification remain environment-dependent.

## Implemented

- Persistent responsive header and a single reading column using Mist semantic tokens and Inter. Removed the editorial/sample UI and fixed stale imports.
- Home, People, Requests, `/users/:id`, login/sign-up and not-found states. Links support direct URLs, reloads and browser Back/Forward; auth redirects replace history entries. Route changes move keyboard focus to the main content.
- Session handling reads `/api/auth/me`'s `data` envelope and rechecks on window focus and every minute. Unauthorized responses and logout cancel pending queries and remove private query/mutation caches. The observed session query remains mounted with `null`, so the UI immediately shows sign-in. Temporary background session network failures preserve the loaded UI.
- Feed and profile post lists paginate with `limit` and `offset`. One body field publishes without a title. Only authors see edit/delete controls. Deletion uses the Base UI AlertDialog and removes the post from cached lists.
- Comments load only when expanded and support pagination and creation. Like/unlike and comment mutations synchronize cached post counts across Home and profiles before revalidation. Pending mutations prevent duplicate submissions.
- People lists show the API follow status and support follow requests. Requests supports accept/reject. Mutations revalidate affected user, request and post queries.
- Profiles fetch their details and posts in parallel. The current user can edit display name and bio. The form explains the existing GitHub display-name overwrite behavior.
- Zod validates trimmed input with the server limits: post/comment 1–200, display name 1–30, bio 0–200. Errors appear beside fields, invalid submission focuses the first field, and one Sonner Toaster reports validation summaries and mutation outcomes. Failed requests preserve drafts.
- React View Transitions reveal initially loaded content and hand off avatars between People/Requests and a ready profile. Profile links prefetch details and posts on hover/focus. Header, input, background refreshes and comment toggles stay immediate. Reduced motion disables animations.

## Code map

- `src/lib/api.ts`: typed request functions and API errors, with cookies sent to the configured backend.
- `src/lib/api-origin.ts`, `api-url.ts`: origin validation and URL construction shared by API calls and GitHub navigation. Vite injects the public origin; Node tests use the local backend.
- `src/lib/navigation.tsx`, `navigation-context.ts`: links and browser history.
- `src/lib/query-client.ts`, `query-keys.ts`: session cleanup and shared query configuration.
- `src/hooks/use-api-mutation.ts`: submission guards and mutation feedback.
- `src/features/posts/`: body forms, paginated posts/comments and cache updates.
- `src/features/people/`: person links, prefetching, follow actions and profile form.
- `src/pages/`: Home, People, Requests and Profile.
- `tests/`: native Node suites for HTTP behavior, validation and session cache regressions. CI runs these through `npm test`.

## Validation

Run from `client/` with Node.js 26:

```sh
npm test
npm run lint
npm run fmt:check
npm run build
```

Set `VITE_API_URL` in the build environment or `client/.env`; `.env.example` documents the local value. Production builds require a valid HTTP(S) origin without `/api`.

The automated checks pass. Vite reports a non-blocking warning for the main JavaScript chunk exceeding 500 kB before gzip.

Earlier Chromium checks used controlled API responses for pagination, form focus, failed-request drafts, editing/deletion, direct reloads, history and not-found states. The direct-connection checks additionally use the real Express API, disposable PostgreSQL and a local GitHub OAuth stub with two browser cookie jars: login, publishing, follow/accept/feed visibility, like/unlike, commenting, profile updates, foreign-origin logout rejection, expiry, logout and mobile layout. The README screenshot uses controlled test data. The compiled production bundle also passed a direct-API login/feed/logout check with the local OAuth stub.

The full server suite passes 40 tests, including OAuth/session integration against the disposable database. Public GitHub OAuth, HTTPS cookies and behavior on the actual Render/Cloudflare domains still need verification after provider configuration.

## Direct API connection and deployment

The Vite proxy has been removed. Local development uses `VITE_API_URL=http://localhost:4000` and server `CLIENT_URL=http://localhost:3000`; both use `localhost` consistently. Development defaults to this API origin if the variable is absent. The browser sends cookies directly to the API.

Set `VITE_API_URL` to the Render API's public HTTPS origin in the **Cloudflare build environment**, without `/api`. The value is public and compiled into the bundle, so changing it requires a rebuild. Configure Render's `CLIENT_URL` with the exact frontend origin, `GITHUB_CALLBACK_URL` with the API origin plus `/api/auth/github/callback`, and `NODE_ENV=production`. Register that callback with GitHub. No Cloudflare API forwarding is needed.

Express now allows CORS with credentials for exactly `CLIENT_URL`, handles preflight before sessions and rejects foreign-origin writes before parsing/loading sessions. Production session cookies are `HttpOnly; SameSite=None; Secure`; local HTTP uses `SameSite=Lax`. Creation and logout share the same attributes, and production trusts Render's immediate TLS ingress proxy.

The user accepts the third-party-cookie limitation of using the default Render and Cloudflare domains. Real public OAuth and browser-cookie behavior still need verification after provider configuration. No production deployment was performed.

The API does not provide standalone post detail, user search, unfollow or outgoing-request cancellation. GitHub may overwrite an edited display name on later sign-in.
