# Architecture

```
browser ── React app (Vite, frontend/) ──JSON over HTTP──▶ NestJS (backend/) ──Prisma──▶ SQLite file
```

- In development, Vite serves the frontend and proxies `/api` to NestJS, so the browser sees one address.
- The backend owns every rule: probabilities, close dates, stage-change entries, delete effects and validation. The frontend repeats a few of them only to update the screen straight away (P5) and to show form errors early.
- The backend listens on 127.0.0.1 only. It answers only requests addressed to `localhost`, `127.0.0.1` or `[::1]` (403 otherwise), so a web page can't reach the data through DNS rebinding, and it accepts changes only as JSON (415 otherwise), so a web page on another site can't post a plain form to it.
- The mode is a `data-theme` attribute on the `<html>` element (`light` or `dark`). A small inline script in `index.html` reads the saved choice from the browser's storage and sets it before the app's styles and scripts load; with nothing saved, or storage unavailable, the mode is light. `tokens.css` and `global.css` are linked from `index.html` rather than imported by the app's script, so the first paint is already styled in the saved mode, with `npm run dev` as well as a build. The switch changes the attribute and saves the choice.
- Tables search, sort and page in the browser. Each list endpoint returns every row, which is fine for a few thousand. If the data grows past about 10,000 rows, these move to the server.
- The database file is `data/accountable.db`, which git ignores. The tests set `ACCOUNTABLE_DB` to a temporary file. The schema lives in `backend/prisma/schema.prisma`, and `prisma migrate deploy` creates and updates the database before the backend starts.

## Libraries

| Need | Library |
|------|---------|
| Routing | React Router |
| Server data and caching | TanStack Query |
| Tables | TanStack Table |
| Drag and drop | dnd-kit (`@dnd-kit/core`, `@dnd-kit/sortable`) |
| Charts | Recharts (with its peer `react-is`) |
| Forms and validation | React Hook Form with Zod |
| Dialogs, menus, selects, tooltips | Radix UI primitives |
| Icons | Lucide |
| Dates | date-fns |
| Font | `@fontsource/poppins` |
| Run both servers | concurrently |
| Backend | NestJS 11, Prisma 7 with SQLite through its better-sqlite3 driver adapter (`@prisma/adapter-better-sqlite3`), class-validator and class-transformer |
| Tests | Vitest with jsdom and Testing Library; Jest (ts-jest) and Supertest against the Nest app; Playwright Test |

## Frontend structure

```
frontend/src/
  app/          router, layout, navigation, query client, the remembered sidebar and mode
  api/          one typed client function per endpoint
  features/     dashboard/, organizations/, contacts/, deals/, pipeline/, activities/
  components/   Button, Dialog, ConfirmDelete, DataTable, StatusPill, Money, DateText, EmptyState…
  lib/          formatting, dates (today, due soon, late), stage colors
  styles/       tokens.css (the brand tokens, light and dark), global.css
```

Routes: `/` Dashboard, `/organizations` and `/organizations/:id`, `/contacts` and `/contacts/:id`, `/deals` and `/deals/:id`, `/pipeline`.
