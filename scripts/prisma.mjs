// Runs the Prisma command-line tool against one of the two databases, on any operating system.
import { spawnSync } from 'node:child_process';
import { resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

/** `kind` is `sqlite` or `postgres`. Returns the exit code and, unless it's shown as it comes, the output. */
export function prisma(kind, args, { env = {}, show = true } = {}) {
  const cli = resolve(root, 'node_modules/prisma/build/index.js');
  const config = `prisma/${kind}/prisma.config.ts`;
  const { status, stdout, stderr } = spawnSync(process.execPath, [cli, ...args, '--config', config], {
    cwd: resolve(root, 'backend'),
    env: { ...process.env, ...env },
    stdio: show ? 'inherit' : 'pipe',
    encoding: 'utf8',
  });
  return { ok: status === 0, output: `${stdout ?? ''}${stderr ?? ''}` };
}
