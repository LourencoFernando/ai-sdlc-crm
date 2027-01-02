# Architecture

```
browser ── React app (frontend/) ──JSON and token──▶ NestJS (backend/) ──Prisma──▶ Postgres on Supabase
   │                                                    │                      (SQLite in development and the tests)
   └── email and password ──▶ Supabase Auth ◀── public keys, to check the token
```

- In development, Vite serves the frontend and proxies `/api` to NestJS, so the browser sees one address. The built app is one web service: NestJS serves the built frontend and the API from the same address, and any address outside `/api` that isn't a file returns the app, so a link to a record's page works.
- The backend owns every rule: probabilities, close dates, stage-change entries, delete effects and validation. The frontend repeats a few of them only to update the screen straight away (P5) and to show form errors early.
- The browser signs in with Supabase Auth directly and sends the access token in the `Authorization` header of every API request. The backend checks its signature against the project's public keys, and its issuer, audience and expiry. It keeps the public keys for a while rather than fetching them for each request, so checking a token needs no call to Supabase and no secret. A key it doesn't know makes it fetch them again.
- The browser talks to Supabase only to sign in, renew and sign out. All data goes through the backend. Supabase also offers its own API to tables in the `public` schema, which the browser's key can call, so the Postgres migrations turn on row level security with no policies on every table, Prisma's own included. That API then returns nothing and changes nothing, while the backend, which connects as the tables' owner, isn't affected.
- The backend listens on 127.0.0.1 only. On the droplet, the HTTPS server in front of it passes requests on. It answers requests addressed to any host name, because every API route needs a token and a web page on another site can't get one: the token is never in a cookie. It accepts changes only as JSON (415 otherwise).
- The mode is a `data-theme` attribute on the `<html>` element (`light` or `dark`). A small inline script in `index.html` reads the saved choice (`light`, `dark` or `system`) from the browser's storage, works out System from the device's setting, and sets the attribute before the app's styles and scripts load; with nothing saved, or storage unavailable, the mode is light. `tokens.css` and `global.css` are linked from `index.html` rather than imported by the app's script, so the first paint is already styled in the saved mode, with `npm run dev` as well as a build. The user menu changes the attribute and saves the choice.
- Tables search, sort and page in the browser. Each list endpoint returns every row, which is fine for a few thousand. If the data grows past about 10,000 rows, these move to the server.
- The team's data lives in Postgres on Supabase. Development and the tests use SQLite files instead: `data/accountable.db`, which git ignores, or the file set with `ACCOUNTABLE_DB`. The tests always set their own.
- A Prisma schema targets one kind of database, so there are two, one for Postgres and one for SQLite, each with its own migrations. A check in `npm run check` fails if their models differ. `npm run dev` and `npm start` bring their database up to date with `prisma migrate deploy` before the backend starts, and if a migration fails, the app doesn't start.
- Anything that could differ between the two databases, such as ignoring case in a search, is done in the backend's code rather than in the query, so both behave the same. There is no raw SQL outside the migrations.

## Ways to run it

| Command | Database | Sign-in | For |
|---------|----------|---------|-----|
| `npm run dev` | Local SQLite | Local stand-in, made-up people | Everyday development, and ui-check |
| `npm run dev:supabase` | Supabase | Supabase Auth | Development against the real thing, only when asked for |
| `npm start`, after `npm run build` | Supabase | Supabase Auth | The deployed app, and trying the build on your own computer |
| `npm test`, `npm run check` | Temporary SQLite | Local stand-in, made-up people | Tests |

- Connecting development to Supabase takes its own command rather than a setting, so it can't be left on by accident. It works on the team's real records, and says so when it starts.
- `npm run dev:supabase` never applies migrations. If the database doesn't match the code, it stops and says so, so unfinished work can't change the team's database. Only `npm start` applies migrations to Supabase.
- The local stand-in for Supabase Auth has its own signing key and answers the same calls, so sign-in and the token check work the same way everywhere, and the app has no bypass. It listens on this computer only, and isn't part of the build. One of its people already has a name, and another doesn't, to try the first sign-in.

## Settings

The settings live in `.env`, which git ignores:

| Setting | Used by | What it is |
|---------|---------|------------|
| `DATABASE_URL` | Backend | The Postgres connection string from Supabase, with its password. Use the session pooler: the droplet has no IPv6, which the direct connection needs. The transaction pooler (port 6543) doesn't suit migrations |
| `SUPABASE_URL` | Both | The project's address |
| `SUPABASE_PUBLISHABLE_KEY` | Browser | The key that identifies the project to Supabase Auth. It is public by design |

- The frontend's build takes `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` by name and nothing else from `.env`, so the database password can't reach the browser.
- Only `npm start` and `npm run dev:supabase` read `.env`. If a setting is missing, they stop and say which one. Everything else ignores the file, so the settings being there never connects development or the tests to Supabase.
- With `ACCOUNTABLE_TEST=1`, the backend refuses to start unless `ACCOUNTABLE_DB` is set, so the test-only routes can never reach the team's data.

## Deployment

- The app runs at `https://accountable.olhosdeaguia.net`, on a DigitalOcean basic droplet, as one Node process. The app already running on `olhosdeaguia.net` isn't changed or interrupted. `npm run build` builds the frontend and backend, and `npm start` applies the migrations, then serves both on one port. The same two commands run the built app on your own computer.
- The droplet's Apache server, which also serves the other apps, handles HTTPS and passes requests for the subdomain to Accountable. Plain HTTP redirects to HTTPS, and the certificate renews by itself. Cloudflare sits in front.
- GitHub Actions deploys every push to `main`, once the checks in CI pass. It builds and packs the release, then sends it to the droplet over SSH, where `deploy/release.sh` installs its packages, switches to it and restarts the app, which is away for a few seconds. If the page or the API doesn't answer within a minute, the script goes back to the release before, and the deployment shows as failed. The last three releases are kept. Going back doesn't undo a migration.
- The build runs in a job of its own, without the deploy key. GitHub gives the key only to `main`, and on the droplet it can run nothing but the release script. The database password is only on the droplet.
- It starts again by itself after a crash or a reboot.

## Libraries

| Need | Library |
|------|---------|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables | TanStack Table |
| Sign-in in the browser | Supabase's Auth client for JavaScript (`@supabase/auth-js`) |
| Checking tokens in the backend | jose |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Charts | Recharts (with its peer `react-is`) |
| Forms and validation | React Hook Form with Zod |
| Dialogs, menus, selects, tooltips | Radix UI primitives |
| Icons | Lucide |
| Dates | date-fns |
| Font | `@fontsource/poppins` |
| Run both servers | concurrently |
| Backend | NestJS 11, Prisma 7 with Postgres through its pg driver adapter (`@prisma/adapter-pg`), and SQLite in development and the tests through its better-sqlite3 one (`@prisma/adapter-better-sqlite3`), class-validator and class-transformer |
| Tests | Vitest with jsdom and Testing Library; Jest (ts-jest) and Supertest against the Nest app; Playwright Test |

## Backend structure

```
backend/src/
  common/       what any area needs: who added and last changed a record, checks on what's sent, errors, dates, sorting and comparing names
  auth/         the token check and the signed-in person
  config/       settings and the database address
  prisma/       the database client
  domain/       the CRM's rules and record shapes: stages, deals, follow-ups, positions, delete effects, search, dashboard figures
  organizations/, contacts/, deals/, activities/, dashboard/, search/, meta/
                the CRM's areas, each with its controller and service; search/ covers products too
  products/     the price list
  seed/         the sample data
  test-support/ the reset route for the end-to-end tests
```

A business area beside the CRM, such as products, or invoices later, gets a folder of its own. It imports from `common/`, `auth/`, `config/` and `prisma/`, and never from `domain/` or the CRM's areas. `common/` imports nothing from them either. Three folders cover every area: `search/`, `seed/` and `test-support/`.

## Frontend structure

```
frontend/src/
  app/          router, layout, navigation, query client, the top bar, the remembered sidebar and theme
  api/          one typed client function per endpoint; common.ts has the types any area's records use
  features/     dashboard/, organizations/, contacts/, deals/, pipeline/, activities/, products/, users/, search/
  components/   Button, Dialog, ConfirmDelete, DataTable, Field, AddedBy, Money, DateText, EmptyState…; Pills is the CRM's
  lib/          for any area: formatting, dates, websites, showing a save's errors beside its fields
                for the CRM: stages (labels, colors, late deals), follow-ups (due soon, overdue), pipeline, meta
  styles/       tokens.css (the brand tokens, light and dark), global.css
```

A new area gets its own folder in `features/` and its own types and client functions in `api/`. It imports what's for any area from `api/`, `components/`, `lib/` and `app/`, and never from the CRM's folders in `features/` or the files marked as the CRM's. The general files import nothing from the CRM, except in `app/`, which puts the areas together (the router, the top bar and the record forms). `features/search/` covers every area's records.

Routes: `/` Dashboard, `/organizations` and `/organizations/:id`, `/contacts` and `/contacts/:id`, `/deals` and `/deals/:id`, `/pipeline`, `/products` and `/products/:id`. The sign-in and name screens have no address of their own: they show in place of any page (U1, U6).
