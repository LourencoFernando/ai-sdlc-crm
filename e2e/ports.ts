/**
 * The ports the end-to-end tests use, away from those of `npm run dev`. `E2E_SLOT` (1, 2, …) moves
 * them all, so parts of the suite can run at the same time:
 * `E2E_SLOT=1 npx playwright test --shard=1/3`.
 */
const offset = Number(process.env.E2E_SLOT ?? 0) * 100;

export const PORTS = {
  api: 3101 + offset,
  web: 5174 + offset,
  auth: 3191 + offset,
  /** For the tests that stop and start a backend of their own. */
  persistence: { api: 3111 + offset, web: 5181 + offset },
  offline: { api: 3112 + offset, web: 5182 + offset },
};
