/**
 * The ports the end-to-end tests use: a block that `scripts/e2e.mjs` reserves for this run, so runs in
 * different worktrees never share one. The first port is the reservation itself.
 */
const first = Number(process.env.E2E_FIRST_PORT);
if (!first) {
  throw new Error(
    'Run the end-to-end tests with npm run test:e2e, which finds free ports. Put any arguments after --.',
  );
}

export const PORTS = {
  api: first + 1,
  web: first + 2,
  auth: first + 3,
  /** For the tests that stop and start a backend of their own. */
  persistence: { api: first + 4, web: first + 5 },
  offline: { api: first + 6, web: first + 7 },
};
