// Runs the Prisma command-line tool against one of the two databases, on any operating system.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { resolve } from 'node:path';
import { text } from 'node:stream/consumers';
import { openRelay } from './postgres-relay.mjs';

const root = resolve(import.meta.dirname, '..');

/** `kind` is `sqlite` or `postgres`. Returns whether it worked and, unless it's shown as it comes, the output. */
export async function prisma(kind, args, { env = {}, show = true } = {}) {
  const cli = resolve(root, 'node_modules/prisma/build/index.js');
  const config = `prisma/${kind}/prisma.config.ts`;
  const all = { ...process.env, ...env };
  const relay = kind === 'postgres' ? await openRelay(all.DATABASE_URL) : null;
  try {
    const child = spawn(process.execPath, [cli, ...args, '--config', config], {
      cwd: resolve(root, 'backend'),
      env: relay ? { ...all, ACCOUNTABLE_RELAY_URL: relay.url } : all,
      stdio: show ? 'inherit' : ['ignore', 'pipe', 'pipe'],
    });
    const output = show ? [] : [text(child.stdout), text(child.stderr)];
    const [status] = await once(child, 'close');
    return { ok: status === 0, output: (await Promise.all(output)).join('') };
  } finally {
    relay?.close();
  }
}
