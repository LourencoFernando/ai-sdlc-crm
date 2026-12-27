This project will use the following high level technical stack:

Node.js 26, the current LTS (24 or later works), and TypeScript throughout:

1. The frontend uses React and Vite, in `frontend/`
2. The backend uses NestJS, in `backend/`

The frontend gets its data from the backend's JSON API. The backend keeps the data in Postgres on Supabase when deployed, and in a local SQLite database file for development and the tests, using Prisma with no raw SQL. It fills a new database with the sample data.

People sign in with Supabase Auth: the browser uses `@supabase/auth-js`, and the backend checks each token with `jose`. Development and the tests use a local stand-in for it, so they need no internet connection.

Prefer popular, well-supported libraries to custom code, such as for the data tables, the charts and the drag-and-drop pipeline. Don't hand-roll what a mature library does well.

It is deployed to a DigitalOcean droplet as one Node process that serves the built frontend and the API, behind Apache.

Commands are npm scripts in a `package.json` at the repo root, with `frontend/` and `backend/` as npm workspaces, so they work the same on Mac, Linux and Windows:

- `npm run dev` starts the backend, the frontend and the local sign-in together
- `npm run dev:supabase` starts the same code with the team's real sign-in and records
- `npm run build` builds both, and `npm start` runs the build against Supabase
- There is no command to deploy: GitHub Actions puts each push to `main` on the droplet
- `npm test` runs all the tests and fails if any test fails
- `npm run seed` resets the local database to the sample data

`docs/STATUS.md` says how to run the app. `README.md` is the course's own guide, so leave it as it is.

Testing will cover:

1. Unit tests for the frontend, using Vitest
2. Unit and API tests for the backend, using Jest and Supertest
3. End-to-end tests of the whole app in a browser, in `e2e/`, using Playwright Test (`@playwright/test`) with the installed Google Chrome. They start the app themselves, so `npm test` needs nothing else running.

The tests use a database of their own, so running them never changes your data.