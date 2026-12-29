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

- `src/lib/api.ts`: typed request functions and API errors.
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

The automated checks pass. Vite reports a non-blocking warning for the main JavaScript chunk exceeding 500 kB before gzip.

Local Chromium checks use controlled API responses rather than real GitHub accounts. They cover publishing/editing/deleting, lazy comments, like/unlike, profile editing, follow/accept/reject, pagination, form focus and failed-request draft retention, history/direct reloads, not-found, mobile layout, session expiry and logout cache cleanup.

Still verify against the real API with two accounts: sign in, publish, send and accept a follow request, see the followed account's post in the requester's feed, comment, like/unlike, and sign out. Also check real OAuth cookies and reduced motion in the target browsers.

## Deployment prerequisite

`cloudflare.config.ts` serves SPA routes without forwarding `/api`. The API's confirmed HTTPS origin is not supplied in this handoff. Before production verification, configure same-origin `/api` forwarding to that origin, preserving session cookies and redirects, and align server `CLIENT_URL` and `GITHUB_CALLBACK_URL` with the public client URL. Then verify `/api/health`, OAuth redirects, session persistence and logout on the public origin. No production deployment was performed.

The API does not provide standalone post detail, user search, unfollow or outgoing-request cancellation. GitHub may overwrite an edited display name on later sign-in.
