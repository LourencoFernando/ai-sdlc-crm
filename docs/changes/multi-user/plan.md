# Plan: sign-in, search and a user menu

This plan turns `docs/changes/multi-user/intent.md` into work. Requirement IDs (U1, F1, G4…) refer to the area files in `docs/specs/`, which already describe the product with this change.

## Files that change

The files are grouped into ten parts. **Every file has one owner**, and only that part edits it, so different agents can build the parts. A part that needs a change in another part's file asks its owner. New files are marked (new).

### Part 1: Packages and running the app

| File | Change |
|------|--------|
| `package.json`, `backend/package.json`, `frontend/package.json`, `package-lock.json` | The three packages below and the new commands. `prisma` moves to the backend's `dependencies`, because the server applies migrations. No other part installs anything |
| `scripts/auth-stand-in.mjs` (new) | The local stand-in for Supabase Auth: password sign-in, renewal, sign-out and public keys, with made-up people. It makes its signing key the first time and keeps it in `data/`, which git ignores, so no key is in the repo and a restart doesn't sign anyone out |
| `scripts/dev.mjs`, `scripts/start.mjs` (new) | Back `npm run dev`, `npm run dev:supabase` and `npm start` |
| `scripts/check-schemas.mjs` (new), `scripts/check.mjs` | Fail if the two Prisma schemas' models differ |
| `frontend/vite.config.ts` | Passes in `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` by name, and nothing else |

| New package | Version | Why |
|-------------|---------|-----|
| `@prisma/adapter-pg` (backend) | 7.10.1, matching Prisma | Prisma 7 needs a driver adapter for each kind of database |
| `jose` (backend) | 6.3.1 | Checks tokens and keeps the public keys. Security code we shouldn't write ourselves |
| `@supabase/auth-js` (frontend) | 2.120.0 | Signs in, stores and renews the session, across tabs too. Only the sign-in part of Supabase's client, because the browser never reads data from Supabase |

All three versions are over 14 days old. Install exact versions, then run `npm audit` and `npm audit signatures`, and allow no new install scripts.

### Part 2: Database

| File | Change |
|------|--------|
| `backend/prisma/sqlite/`, `backend/prisma/postgres/` (new) | Each has a schema, its migrations and a Prisma config. The existing schema, migration and `backend/prisma.config.ts` move into `sqlite/`. The models are the same text in both: a new `User`, and `addedBy` and `updatedBy` on the four kinds of record |
| `backend/src/config/database.ts` | Chooses SQLite or Postgres. The run command decides, never the mere presence of `DATABASE_URL` |
| `backend/src/config/settings.ts` (new), `settings.spec.ts` (new) | The settings for the current way of running. Names any that are missing, and refuses `ACCOUNTABLE_TEST=1` without `ACCOUNTABLE_DB` |
| `backend/src/prisma/` | Creates the client for the chosen database and loads only that adapter |
| `backend/src/seed/` | The "Sample data" person, loading only once, ids given by the database, and refusing to run against Supabase |
| `backend/test/database.e2e-spec.ts`, `backend/test/migrations.e2e-spec.ts` (new), `backend/test/support/global-setup.ts` | Seeding, upgrading an older database, and row level security |
| `.prettierignore` | The new migration folders |

### Part 3: Sign-in in the backend

| File | Change |
|------|--------|
| `backend/src/auth/` (new) | `TokenVerifier`, the global guard (401 and 403), `@CurrentUser()`, and `GET` and `PUT /api/me` |
| `backend/src/app.module.ts`, `app.setup.ts`, `main.ts` | Turn on the guard, serve the built frontend with `index.html` for any address outside `/api`, and load the search module in Phase 2 |
| `backend/src/common/allowed-hosts.ts`, `backend/test/hosts.e2e-spec.ts` | Deleted: the token replaces the host name check |
| `backend/src/common/api-exception.filter.ts` | 503 when the database can't be reached |
| `backend/src/test-support/` | Reset also puts the made-up people back |
| `backend/test/support/api.ts`, `backend/test/support/test-app.ts` | A token on every test request, signed with a key made for the run |
| `backend/test/auth.e2e-spec.ts`, `me.e2e-spec.ts`, `static.e2e-spec.ts` (new); `errors`, `json-only`, `meta` and `test-support` specs | The tests under Proof, and tokens in the existing ones |
| `backend/jest.config.js`, `backend/tsconfig*.json` | Only if `jose`, which ships as an ES module, needs it |

### Part 4: Who added what, in the backend

| File | Change |
|------|--------|
| `backend/src/organizations/`, `contacts/`, `deals/`, `activities/`, `dashboard/` | Services take the current person, record who added and last changed each record, and return `addedBy` and `updatedBy` |
| `backend/src/common/views.ts` | The names in every response |
| `backend/src/domain/positions.ts`, `positions.spec.ts` | Work out which cards shift, so a move takes one query for them all |
| `backend/test/added-by.e2e-spec.ts` (new); `organizations`, `contacts`, `deals`, `activities`, `dashboard`, `deleting` and `move` specs | The tests under Proof |

### Part 5: Sign-in and layout in the browser

| File | Change |
|------|--------|
| `frontend/src/auth/` (new) | The auth client, the session, `SignInPage`, `NamePage`, `auth.css`, and the gate that shows them in place of the app |
| `frontend/src/api/client.ts`, `frontend/src/api/me.ts` (new) | Send the token. On 401, renew once, then show the sign-in screen. A 503 counts as unreachable |
| `frontend/src/app/App.tsx`, `query-client.ts`, `Unreachable.tsx`, `Unreachable.test.tsx`, `app-shell.test.tsx`, `main.test.tsx` | The gate, emptying loaded data on sign-out, and the new message (G9) |
| `frontend/src/app/TopBar.tsx` (new), `frontend/src/app/Layout.tsx` | The top bar. Places the search box in Phase 2 and the user menu in Phase 3 |
| `frontend/src/styles/global.css` | The top bar's styles, and removing the switch's in Phase 3 |
| `frontend/src/test/render.tsx`, `setup.ts` | A ready session for component tests |

### Part 6: "Added by" in the browser

| File | Change |
|------|--------|
| `frontend/src/components/AddedBy.tsx` (new), `frontend/src/components/RecordPage.tsx` | "Added by Dana Reyes" in the header panel |
| `frontend/src/features/organizations/`, `contacts/`, `deals/`, `activities/`, `dashboard/` | The name on record pages, timeline entries and recent activity |
| `frontend/src/api/types.ts`, `frontend/src/test/fixtures.ts`, `frontend/src/test/records.ts` | `addedBy` and `updatedBy` |

### Part 7: Search

| File | Change |
|------|--------|
| `backend/src/domain/search.ts`, `search.spec.ts` (new) | Matching, ranking and limits as plain functions, so both databases behave the same |
| `backend/src/search/`, `backend/test/search.e2e-spec.ts` (new) | `GET /api/search` |
| `frontend/src/api/search.ts`, `frontend/src/features/search/` (new) | The box, its results, its keyboard handling, its tests and `search.css` |
| `e2e/search.spec.ts` (new) | The end-to-end test |

### Part 8: User menu

| File | Change |
|------|--------|
| `frontend/src/features/users/` (new) | `UserMenu`, `ChangeNameDialog`, `initials`, their tests and `users.css` |
| `frontend/src/app/theme-state.ts`, `theme-state.test.ts`, `frontend/index.html` | `system` as a third choice, following the device while the app is open |
| `frontend/src/app/Sidebar.tsx`, `Sidebar.test.tsx` | The Dark mode switch goes |
| `e2e/user-menu.spec.ts` (new), `e2e/dark-mode.spec.ts` | The menu's tests, which replace those of the switch |
| `.claude/skills/brand/DESIGN.md` | The top bar and the user menu. The switch leaves the Sidebar section |

### Part 9: End-to-end tests

| File | Change |
|------|--------|
| `playwright.config.ts`, `e2e/fixtures.ts`, `e2e/api.ts`, `e2e/servers.ts` | Start the stand-in, sign in once for all tests, and send the token |
| `e2e/sign-in.spec.ts`, `e2e/added-by.spec.ts` (new) | The new tests |
| `e2e/offline.spec.ts`, `e2e/persistence.spec.ts`, and the other existing specs if they need it | The new message and signing in |

### Part 10: Deployment and docs

| File | Change |
|------|--------|
| `scripts/pack.mjs` (new), `deploy/release.sh` (new), `deploy/accountable.service` (new), `deploy/accountable.conf` (new), `.github/workflows/ci.yml` | Packing and installing a release, the systemd service, the Apache site, and the jobs that deploy `main` |
| `.claude/agents/ui-check.md` | How to sign in, and the new screens |
| `docs/TECH_STACK.md`, `docs/STATUS.md`, and `docs/specs/` if something turns out differently | Postgres, sign-in, the new commands and progress |

## Order of work

Each phase ends with `npm run check:quick` passing, a line in `docs/STATUS.md` and a commit. Phases 3 and 4 end with the full `npm run check`.

### Phase 1: Sign-in and the database

1. **Part 1** installs the packages and proves that `jose` loads in the CommonJS build and in Jest.
2. **Agree what the parts share,** and write it down before they split up:
   - the `User` model, and the names `addedById` and `updatedById`
   - `@CurrentUser()`, which gives `{id, name, email}`
   - `addedBy` and `updatedBy` as `{id, name}`
   - the stand-in's address and its two people, one with a name and one without
   - in the browser, `useSession()`, which gives the person, `saveName` and `signOut`
3. **Part 2** makes the two schemas, clients and migrations, and changes the seed.
   - The SQLite migration credits existing records to "Sample data". In an empty database it adds nobody, so the sample data still loads.
   - The Postgres migration is written by `prisma migrate diff`, without a database, and turns on row level security for every table, Prisma's own included.
4. **At the same time:** Part 1 writes the stand-in and run commands, Part 3 the backend's sign-in, and Part 5 the browser's.
5. **Then, at the same time:** Part 4 and Part 6 add who added what.
6. **Part 9** signs the end-to-end tests in. All the existing ones pass again before Phase 2.

### Phase 2: Search

1. **Part 7** writes the domain functions, then the route, then the box.
2. **Part 3** loads the search module. **Part 5** adds the top bar with the box in it.

### Phase 3: User menu

1. **Part 8** adds System to the theme, then the menu and "Change name", and updates the brand reference.
2. **Part 5** places the menu in the top bar. The switch leaves the sidebar in the same commit.
3. Use every section by eye in both modes, and run `ui-check`.

### Phase 4: Against Supabase

**Needs the owner's OK,** because the first run creates the tables and loads the sample data.

1. `npm run build` and `npm start` on this computer.
2. Call Supabase's own API for each table with the publishable key, signed out and signed in, and confirm that it gives nothing back. Run Supabase's security advisor.
3. By hand: sign in, give a name, then add, change, move, search for and delete a record. Time a move in a long column.
4. Confirm that the database connection is encrypted and checks Supabase's certificate.
5. Measure the memory the app uses, to set its limit on the server.

### Phase 5: Deploy

After the review and the merge, following `docs/IMPROVE.md`. **Needs the owner** to add an `accountable` A record in Cloudflare, proxied, and to confirm that `free -h` on the droplet shows about 1.9 GB.

The droplet runs Ubuntu 24.04 (x86_64) with Apache, Certbot and three other apps. Port 3100 is free. Study Tracker runs as a systemd service with its own copy of Node, and Accountable follows the same pattern.

**Once:**

1. Note how every existing address answers, to compare afterwards. `www.olhosdeaguia.net` already gives 403.
2. Add a 1 GB swap file as a safety net.
3. Create a system user `accountable` that can't log in, and `/opt/accountable` with `releases/`, its own Node 24 (the version CI uses, checksum verified) and an `.env` only that user can read. The owner fills in the `.env`.
4. Install the service. It starts at boot, restarts after a crash and has a memory limit. If memory runs out, the system stops it before the other apps.
5. Add the Apache site for the subdomain, passing requests to `127.0.0.1:3100`. No existing site file changes.
6. Run `apache2ctl configtest`. Only if it passes, **reload** Apache, never restart it.
7. Run Certbot for `accountable.olhosdeaguia.net` alone, then `certbot renew --dry-run`.
8. Copy `deploy/release.sh` to `/usr/local/sbin/accountable-release`, owned by root. Make a key for GitHub that can run only that script, with `sudo` and no password, and add it to GitHub's `production` environment, which only `main` can use.

**Each release,** by GitHub Actions on every push to `main`:

1. Stop unless the checks pass. CI leaves out the end-to-end tests, so run `npm run check` before merging.
2. Build and pack the release on GitHub, because a build on the droplet could starve the other apps. Send it to the droplet, into a new folder in `releases/`, and install production packages there.
3. Point `current` at the new folder and restart the service, which applies migrations. The app is away for a few seconds.
4. Check on the droplet that the page loads and `/api/meta` answers 401. If not, go back to the previous release.
5. Keep the last three releases, and check that the page loads over HTTPS.

Going back doesn't undo a migration, so later migrations must keep working with the release before them. To remove Accountable, run `a2dissite accountable`, reload Apache and stop the service. The other apps aren't touched.

## Risks

| Risk | What we do about it |
|------|---------------------|
| **Adding records fails on Postgres after the sample data loads.** The sample data sets its own ids today. Postgres doesn't count those, so the first new records would clash with them. SQLite hides this. | The database gives out every id. A test checks that the seed passes none, and Phase 4 adds a record. |
| **Supabase's own API exposes the tables** to anyone with the browser's key. | Row level security with no policies. A test fails if a Postgres migration creates a table without it. Phase 4 tries it for real. |
| **A route is left open.** | The guard is global. A test lists every registered route and calls each without a token. |
| **Tests or development reach Supabase by accident.** | Only `npm start` and `npm run dev:supabase` read `.env`. A test sets every Supabase value and checks that SQLite is still chosen. The end-to-end tests fail on any request that leaves this computer. |
| **The database connection isn't encrypted,** because the Postgres driver doesn't insist on it. | Require it in code, with Supabase's certificate authority, whatever the connection string says. Checked in Phase 4. |
| **Moving a card is slow or times out.** Each card that shifts is its own query today, and queries now cross the internet. Prisma gives up on a transaction after 5 seconds. | Shift them with one query. Time it in Phase 4. |
| **Two people move cards at the same moment.** | Serializable transactions, retried on a collision. |
| **No automated test runs on Postgres,** and the stand-in may differ from Supabase Auth. | The schema check, search rules kept in code, the real auth client in the tests, and Phase 4 by hand. |
| **`jose` doesn't load in Jest,** which runs CommonJS. | Tried first, in Phase 1. If needed, Jest transforms that one package. |
| **One person's data stays in memory for the next.** | Signing out empties the loaded data. An end-to-end test signs in as someone else and checks. |
| **Existing local data is lost** when `data/accountable.db` is upgraded. | A test upgrades a database with records. `npm run dev` copies the file before upgrading it. |
| **Unit tests go over a second.** The slowest takes 786 ms today. | Component tests start with a ready session. List test times after each phase and split any over 700 ms. |
| **Two agents edit the same file.** | One owner per file, new CSS and API files for each feature, and wiring done only by Parts 3 and 5. |
| **Accountable starves the other apps on the droplet.** | More memory, swap, a memory limit, and builds done elsewhere. |

## Proof

### Unit and API tests, backend (Jest)

- **Tokens** (`auth`): missing, expired, unsigned, wrongly signed, wrong issuer and wrong audience all give 401. An unknown key fetches the keys again.
- **Every route** (`auth`): each registered route, and an unknown one, gives 401 without a token and 403 before a name is given, except `/api/me`.
- **Names** (`me`): trimmed, required, up to 80 characters, changed later, and only one's own.
- **Who added what** (`added-by`): adding, editing, moving, marking done, unlinking by a delete, and stage changes. Cards that only shift keep theirs. `addedBy` in a request is ignored.
- **Moves** (`move`, `positions`): the existing tests, a column with gaps, and the retry.
- **Settings** (`settings`): SQLite unless Supabase is asked for, missing settings named, and test mode refused without a SQLite file.
- **Sample data** (`database`): loads once, doesn't come back after everything is deleted, sets no ids and refuses Supabase.
- **Migrations** (`migrations`): an older SQLite database keeps its records, and every Postgres table has row level security.
- **Search** (`search`): part of a name, full names, case, accents, `%` and `_`, ranking, limits and totals.
- **The built app** (`static`): a record's address returns the page, and an unknown `/api` address doesn't.

### Unit tests, frontend (Vitest)

- **Sign-in:** each error message, a remembered session, renewal, a refused token, and signing out.
- **Names:** the first-time screen, "Change name", and initials for one, two and more words.
- **Added by:** record pages, timeline entries and recent activity.
- **Search:** from 2 characters, a late answer ignored, keyboard use, no matches and a failure.
- **Theme:** Light, Dark and System, following the device, an old saved choice, and storage that throws.
- **Top bar and sidebar:** the box and menu are there, and the switch is gone.

### End-to-end tests (Playwright)

- **`sign-in.spec.ts`:** signed out on every page, a wrong password, landing on the page asked for, giving a name the first time, signing out, and a second person seeing none of the first one's data left on screen.
- **`added-by.spec.ts`:** a new organization, contact, deal and activity each show who added them.
- **`search.spec.ts`:** finds an organization, a contact and a deal by part of a name in any case, and opens each.
- **`user-menu.spec.ts`:** the theme kept after a refresh, System following the device, and a changed name showing on older records.
- **`dark-mode.spec.ts`:** no flash of light, and every screen in dark mode, now chosen from the menu.
- **All the existing specs,** signed in.

### Success criteria

| Criterion | Proved by |
|-----------|-----------|
| 1. Checks never touch Supabase | `settings`, and `npm run check` with and without the settings in `.env` |
| 2. Signed out refuses, signed in works | `auth`, `sign-in.spec.ts` and the existing suites |
| 3. Who added it | `added-by` and `added-by.spec.ts` |
| 4. Search | `search` and `search.spec.ts` |
| 5. Theme | The theme tests and `user-menu.spec.ts` |
| 6. The built app on this computer | Phase 4, by hand |
| 7. Names | `me`, `sign-in.spec.ts` and `user-menu.spec.ts` |
| Every unit test under a second | The times Jest and Vitest report, listed after each phase |

After Phase 5, by hand: sign in at `https://accountable.olhosdeaguia.net`, compare every existing address with how it answered before, and reboot the droplet once, at a time the owner picks, to see every app come back.
