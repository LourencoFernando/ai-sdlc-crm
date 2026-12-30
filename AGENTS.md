# Accountable

## Where to find things

- `docs/spec.md`: read this first. It summarizes the whole product as it stands today and indexes the area files.
- `docs/specs/<area>.md`: the detail, one file per area. Read only the ones the current change touches. With `docs/spec.md`, they are the authority on how the product behaves.
- `docs/changes/<branch name>/`: one folder per change, named after its branch, with `intent.md` (why and what) and `plan.md` (how). Read only the folder for the current branch; the other folders are past changes and aren't current.
- `docs/TECH_STACK.md`: the stack
- `docs/STANDARDS.md`: the coding standards every change follows
- `docs/STATUS.md`: what's done so far

When a change alters what the product does, update every area file it affects in the same change, and `docs/spec.md` too if its summary or index no longer matches. That includes what the scripts and the deployment do, not only the screens and the API.

Update `docs/STATUS.md` in the same commit as the work it describes. Record steps done by hand too, such as a run against Supabase, with what was checked and what is left.

At Deploy, after the review fixes and before the merge, follow `docs/IMPROVE.md`.

## Checks and testing

Run `npm run check` before you call a piece of work done, and fix anything that fails without weakening a rule. If a rule doesn't suit the code, ask first. It runs Prettier, ESLint (recommended TypeScript, React Hooks and accessibility rules, and a cyclomatic complexity of at most 15 per function), a check that the two Prisma schemas match, tsc for the frontend and backend, gitleaks over the git history and the working tree, and `npm test`. It keeps going after a failing check, prints a pass/fail summary and exits non-zero if any check failed. It needs gitleaks installed.

- `npm run check:quick`: the same checks without the end-to-end tests, for while you work.
- `npm run format`: fixes the formatting.
- `npm test`: the backend (Jest and Supertest), frontend (Vitest) and end-to-end (Playwright, needs Google Chrome) tests. The backend and frontend suites fail below 80% coverage of statements, branches, functions or lines. It starts the app itself, so nothing else needs to be running, and finds free ports, so other worktrees can run it at the same time. For some of the end-to-end tests, run `npm run test:e2e -- e2e/deals.spec.ts` rather than `npx playwright test`.

In a test, after each action wait for what it changes on the screen (focus, path, position) before the next action or a direct read. Don't rely on timing or add fixed waits.

## Screenshots

To capture a whole page, set the viewport to the page's full height and take a plain screenshot, once the sidebar's transition has ended. A `fullPage` capture draws the fixed sidebar only as tall as the window, so it stops partway down.

## Commits

Write short, objective commit messages: a subject line of 72 characters or fewer saying what changed. Add a body of one or two lines only when the reason isn't clear from the diff.

## Hooks

- A lefthook pre-commit hook (`lefthook.yml`, installed by `npm install`) formats the staged files and adds the fixes to the commit, then runs ESLint on them, tsc and gitleaks over the staged changes. It skips the tests.
- A Claude Code Stop hook (`.claude/hooks/check-on-stop.mjs`) runs `npm run check:quick` when you finish a turn and sends any failure back once. Fix it rather than stopping again.
- A Claude Code PreToolUse hook (`.claude/hooks/protect-env.mjs`) blocks edits to any `.env` file. Ask the user to change it.
- GitHub Actions (`.github/workflows/ci.yml`) runs one `check` job on every push: gitleaks over the history and working tree first, then `npm run check:quick`, so CI leaves out the end-to-end tests. Run `npm run check` locally to cover them. On `main`, a `build` and a `deploy` job follow, so every push to `main` that passes goes live.
