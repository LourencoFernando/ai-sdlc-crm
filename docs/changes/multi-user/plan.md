# Plan: sign-in, search and a user menu

This plan turns `docs/changes/multi-user/intent.md` into work. Requirement IDs (U1, F1, G4…) refer to the area files in `docs/specs/`, which already describe the product with this change.

## Before Phase 7: what only the owner can do

Phases 1 to 6 need none of this.

1. **Give the droplet more memory.** It has 961 MB with about 98 MB available, no swap and one CPU, and already runs Apache, MariaDB and two other apps. Resize it to 2 GB, CPU and memory only, so it can be reversed. The droplet is off for a few minutes, so every site on it is down for that time: the owner picks when. Adding swap alone costs nothing, but a server that short of memory would be slow for every app on it.
2. **Use the session pooler in `DATABASE_URL`.** The droplet has no IPv6, so the direct connection (a host starting with `db.`) can't work there. The host must end in `pooler.supabase.com`, with port 5432. Port 5432 alone doesn't tell the two apart.
3. **Add the DNS record in Cloudflare:** an A record named `accountable` with the droplet's IP address, proxied like the others.
4. **Agree to the first run against Supabase,** which creates the tables and loads the sample data.

## New packages

| Package | Version | Why |
|---------|---------|-----|
| `@prisma/adapter-pg` (backend) | 7.10.1, matching Prisma | Prisma 7 needs a driver adapter for each database |
| `jose` (backend) | 6.3.1 | Checks token signatures, issuer, audience and expiry, and keeps the public keys. Security code we shouldn't write ourselves |
| `@supabase/auth-js` (frontend) | 2.120.0 | Signs in, stores and renews the session, including across tabs. Only the sign-in part of Supabase's client, because the browser never reads data from Supabase |

All three versions are over 14 days old. Before installing: exact versions, `npm audit`, `npm audit signatures`, and no new install scripts. `prisma` moves from the backend's `devDependencies` to `dependencies`, because the server applies migrations. Everything else uses what's there: Radix for the menu, and Node for reading `.env` and running the scripts.

## Files that change

### Backend

| File | Change |
|------|--------|
| `prisma/sqlite/`, `prisma/postgres/` | Each has a `schema.prisma`, its migrations and a Prisma config. The existing schema and migration move to `sqlite/`. The models are the same text in both: a new `User`, and `addedBy` and `updatedBy` on the four record models |
| `src/config/database.ts` | Chooses SQLite (`ACCOUNTABLE_DB`, or `data/accountable.db`) or Postgres. The run command makes the choice, never the mere presence of `DATABASE_URL` |
| `src/config/settings.ts` (new) | The settings for the current way of running. Names any that are missing. Refuses `ACCOUNTABLE_TEST=1` without `ACCOUNTABLE_DB` |
| `src/prisma/` | Creates the client for the chosen database, loading only that adapter |
| `src/auth/` (new) | `TokenVerifier` (jose), a global guard that answers 401 and 403, a `@CurrentUser()` decorator, and `GET` and `PUT /api/me` |
| `src/search/` (new), `src/domain/search.ts` (new) | `GET /api/search`. Matching, ranking and limits are plain functions, so both databases behave the same |
| `src/{organizations,contacts,deals,activities}/` | Services take the current person and set who added and last changed each record. Responses include `addedBy` and `updatedBy` |
| `src/deals/deals.service.ts`, `src/domain/positions.ts` | Moves shift the cards below with one query instead of one per card, in a transaction that is retried when two moves collide |
| `src/common/views.ts`, `src/dashboard/` | Names on timeline entries and recent activity |
| `src/common/allowed-hosts.ts` | Deleted with its test: the token replaces it (see `architecture.md`) |
| `src/common/api-exception.filter.ts` | 503 when the database can't be reached |
| `src/app.setup.ts`, `src/main.ts` | The guard, and the built frontend with a fallback to `index.html` outside `/api` |
| `src/seed/` | The "Sample data" person, loading only once, database-given ids, and refusing to run against Supabase |
| `src/test-support/` | Reset also puts the made-up people back |

### Frontend

| File | Change |
|------|--------|
| `src/auth/` (new) | The Supabase Auth client, the session state, `SignInPage`, `NamePage` and the gate that shows them in place of the app |
| `src/api/client.ts` | Sends the token. On 401 it renews once, then shows the sign-in screen. A 503 counts as unreachable |
| `src/app/TopBar.tsx` (new), `src/app/Layout.tsx` | The top bar above every page |
| `src/features/users/` (new) | `UserMenu`, `ChangeNameDialog`, `AddedBy`, `initials` |
| `src/features/search/` (new) | `GlobalSearch` and its results list |
| `src/app/theme-state.ts`, `index.html` | `system` as a third choice, following the device while the app is open |
| `src/app/Sidebar.tsx` | The Dark mode switch goes |
| Record pages, `Timeline.tsx`, `RecentActivity.tsx` | "Added by …" |
| `src/app/Unreachable.tsx`, `src/api/client.ts` | The new message (G9) |
| `src/styles/global.css` | Styles for the new parts, using existing tokens only |
| `vite.config.ts` | Passes in `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` by name, and nothing else |

### Scripts, tests and docs

| File | Change |
|------|--------|
| `scripts/auth-stand-in.mjs` (new) | The local stand-in for Supabase Auth. It makes its signing key the first time and keeps it in `data/`, which git ignores, so no key is in the repo and a restart doesn't sign anyone out |
| `scripts/dev.mjs`, `scripts/start.mjs` (new) | Back `npm run dev`, `npm run dev:supabase` and `npm start` |
| `scripts/check-schemas.mjs` (new), `scripts/check.mjs` | Fail if the two schemas' models differ |
| `scripts/deploy.mjs` (new), `deploy/` (new) | The release script, the systemd service and the Apache site |
| `e2e/` | Signed-in state for every test, the token in API helpers, and the new specs under Proof |
| `.claude/agents/ui-check.md` | How to sign in, and the new screens |
| `.claude/skills/brand/DESIGN.md` | The top bar and user menu; the Dark mode switch leaves the Sidebar section |
| `docs/TECH_STACK.md`, `docs/STATUS.md` | Postgres and sign-in, the new commands, and progress after each phase |

## Order of work

Each phase ends with `npm run check:quick` passing, a line in `docs/STATUS.md` and a commit. Phase 6 ends with `npm run check`.

### Phase 1: Two databases

1. Install the packages. First prove that `jose`, which ships only as an ES module, loads in the CommonJS build and in Jest. If Jest can't load it, have Jest transform that one package.
2. Split the Prisma schema, add the models and generate both clients. The app's code uses the types of one; the matching models make them interchangeable.
3. SQLite migration. In a database that already has records, it adds the "Sample data" person and credits them with everything. In an empty one it adds nobody, so the sample data still loads.
4. Postgres migration, written by `prisma migrate diff` without a database. Row level security is turned on for every table, Prisma's own included.
5. Change the seed to let the database give out ids and to link records by the ids it returns.
6. Add the schema check to `npm run check`.

### Phase 2: Sign-in in the backend

1. `TokenVerifier`: signature (ES256 only), issuer, audience and expiry. The person's id and email come only from the token.
2. The global guard, covering unknown routes too, and `/api/me`.
3. The current person in every service, and `addedBy` and `updatedBy` in every response.
4. Moves as single queries, with a retry.
5. Give the existing API tests a token through `test/support/api.ts`, signed with a key made for the run.

### Phase 3: Sign-in in the browser

1. The stand-in, then `npm run dev` on top of it.
2. The auth client, the gate, and the sign-in and name screens.
3. The token in `client.ts`, renewal, and signing out, which also empties the query cache.
4. Signed-in state for the end-to-end tests, so the existing ones pass again.

### Phase 4: Top bar, user menu and names

1. The top bar and user menu. Move the theme, add System, and remove the switch.
2. "Change name", and "Added by" on record pages, timelines and recent activity.
3. Update the brand reference.

### Phase 5: Search

The domain functions, then the endpoint, then the box with its keyboard handling and late answers.

### Phase 6: Finish locally

1. The built frontend served by NestJS, `npm start` and `npm run dev:supabase`.
2. The new end-to-end tests, then `npm run check`.
3. Use every section by eye in both modes, and run `ui-check`.

### Phase 7: Against Supabase

Needs items 2 and 4 of the owner's list.

1. `npm run build` and `npm start` on this computer. This creates the tables and loads the sample data.
2. Confirm that Supabase's own API gives nothing back: call it for each table with the publishable key, signed out and signed in. Run Supabase's security advisor.
3. By hand: sign in, give a name, then add, change, move, search for and delete a record. Move cards in a long column and time it.
4. Confirm that the database connection is encrypted and checks Supabase's certificate.

### Phase 8: Deploy

Needs the whole owner's list. After the review and the merge, following `docs/IMPROVE.md` as usual. The steps are below.

## Deployment

The server runs Ubuntu 24.04 (x86_64). Apache handles ports 80 and 443, with Certbot for certificates and Cloudflare in front. Port 3100 is free. Study Tracker already runs as a systemd service with its own copy of Node, and Accountable follows the same pattern.

**Building happens on the developer's computer, not on the droplet,** because a build could use up its memory and take the other apps down.

### Once

1. Record that `olhosdeaguia.net`, `www`, `learnvps` and `study` all load, to compare afterwards.
2. Add a 1 GB swap file as a safety net.
3. Create a system user `accountable` that can't log in, and `/opt/accountable` with `releases/`, its own Node 24 (the version CI uses, checksum verified) and an `.env` only that user can read. The owner fills in the `.env`.
4. Install `deploy/accountable.service`. It runs `npm start` in `/opt/accountable/current`, starts at boot and restarts after a crash. It has a memory limit, and the system stops it before MariaDB or the other apps if memory runs out.
5. Add `deploy/accountable.conf` as a new Apache site for the subdomain, passing requests to `127.0.0.1:3100`. No existing site file changes.
6. Run `apache2ctl configtest`. Only if it passes, **reload** Apache, never restart it, so the other sites stay up.
7. Run Certbot for `accountable.olhosdeaguia.net` alone. It gets its own certificate, which the existing timer renews. Check with `certbot renew --dry-run`.

No firewall change is needed: 80 and 443 are open, and 3100 stays private.

### Each release: `npm run deploy`

1. Stop unless on a clean, up-to-date `main` with `npm run check` passing.
2. Build, then copy the result to a new folder in `releases/`. `.env` is never copied.
3. Install production packages there with `npm ci`.
4. Point `current` at the new folder and restart the service, which applies migrations. The app is away for a few seconds.
5. Check that the page loads over HTTPS and `/api/meta` answers 401. If not, point `current` back at the previous release and restart.
6. Keep the last three releases.

Going back doesn't undo a migration, so later migrations must keep working with the release before them.

### If it goes wrong

`a2dissite accountable`, an Apache reload and `systemctl stop accountable` remove Accountable without touching the other apps.

## Risks

| Risk | What we do about it |
|------|---------------------|
| **The droplet runs out of memory and takes the other apps down.** | The resize comes first, builds happen elsewhere, and the service has a memory limit. Measure its memory in Phase 7 before setting the limit. |
| **Records fail to save on Postgres after the sample data loads.** The sample data sets its own ids today. Postgres doesn't count those, so the first new records would clash with them. SQLite hides this. | The database gives out every id (Phase 1). A test checks that the seed passes none. Adding a record is part of the check by hand. |
| **Supabase's own API exposes the tables** to anyone with the browser's key. | Row level security with no policies. A test reads the Postgres migrations and fails if a table is created without it. Phase 7 tries it for real. |
| **Moving a card is slow or times out.** Today each card that shifts is its own query, and each query now crosses the internet. Prisma gives up on a transaction after 5 seconds. | Shift the cards with one query. Time a move in the longest column in Phase 7. |
| **Two people move cards at the same moment.** | Serializable transactions, retried on a collision. A test checks the retry. |
| **The database connection isn't encrypted,** because the Postgres driver doesn't insist on it. | Require it in code, with Supabase's certificate authority, whatever the connection string says. Checked in Phase 7. |
| **A route is left open.** | The guard is global. A test lists every registered route and calls each without a token. |
| **Tests or development reach Supabase by accident.** | Only `npm start` and `npm run dev:supabase` read `.env`. A test runs the settings with a full set of Supabase values present and checks that SQLite is still chosen. The end-to-end tests already fail on any request that leaves this computer. |
| **The stand-in differs from Supabase Auth.** | It answers the same calls through the real client. Phase 7 covers the real service. |
| **One person's data stays in memory for the next.** | Signing out empties the query cache. An end-to-end test signs in as someone else and checks. |
| **Unit tests go over a second.** The slowest takes 786 ms today, and signing in adds work. | Give component tests a ready session, not the sign-in screen. List test times at the end of each phase and split any over 700 ms. |
| **Existing local data is lost** when `data/accountable.db` is migrated. | Test the migration on a database with records. `npm run dev` copies the file before the first migration. |

## Proof

**Backend (Jest)**
- Tokens: missing, expired, wrongly signed, wrong issuer, wrong audience and unsigned all give 401. An unknown key fetches the keys again.
- Every registered route, and an unknown one, gives 401 without a token, and 403 before a name is given, except `/api/me`.
- Names: trimmed, required, up to 80 characters, changed later, and only one's own.
- Who added and last changed each kind of record: editing, moving, marking done, unlinking by a delete, and stage changes. Cards that only shift keep theirs. `addedBy` in a request is ignored.
- Search: part of a name, full names, case, accents, `%` and `_`, ranking, limits and totals.
- Sample data loads once, isn't loaded again after everything is deleted, and refuses Supabase.
- The migration keeps the records in an older SQLite database.
- Moves: the existing tests, a column with gaps, and the retry.
- The built app: a record's address returns the page, and an unknown `/api` address doesn't.

**Frontend (Vitest)**
- Sign-in errors, a remembered session, renewal, a refused token, and signing out.
- The name screen and "Change name".
- Initials, for one word, two words and more.
- Theme: Light, Dark and System, following the device, an old saved choice, and storage that throws.
- Search: from 2 characters, a late answer ignored, keyboard use, no matches and a failure.

**End to end (Playwright)**
- `sign-in.spec.ts`: signed out on every page, a wrong password, landing on the page asked for, a first name, signing out, and a second person.
- `user-menu.spec.ts`: the theme, kept after a refresh with no flash, System, and changing a name that then shows on older records. It replaces the switch tests in `dark-mode.spec.ts`.
- `search.spec.ts`: an organization, a contact and a deal, by part of a name in any case.
- `added-by.spec.ts`: each kind of record and an activity.

**By hand:** Phase 7 for Supabase. After Phase 8: sign in at `https://accountable.olhosdeaguia.net`, reboot the droplet once at a time the owner picks and see every app come back, and confirm that the four existing addresses still load.

| Success criterion | Proved by |
|-------------------|-----------|
| 1. Checks never touch Supabase | The settings test, and `npm run check` with and without the settings |
| 2. Signed out refuses, signed in works | The route test, `sign-in.spec.ts` and the existing suites |
| 3. Who added it | The backend tests and `added-by.spec.ts` |
| 4. Search | The backend tests and `search.spec.ts` |
| 5. Theme | The theme tests and `user-menu.spec.ts` |
| 6. The built app on this computer | Phase 7 |
| 7. Names | The name tests, `sign-in.spec.ts` and `user-menu.spec.ts` |
