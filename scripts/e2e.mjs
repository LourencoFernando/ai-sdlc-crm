// `npm run test:e2e`: runs Playwright on a block of ports that no other run on this computer is using,
// so several worktrees can test at the same time. Arguments go to Playwright.
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { createRequire } from 'node:module';
import { connect, createServer } from 'node:net';

// Away from the ports of `npm run dev`, and below those the system hands out by itself.
const FIRST_BLOCK = 23100;
const BLOCK_SIZE = 10;
const BLOCKS = 50;

/**
 * Listens on the block's first port for the whole run, which reserves the rest: some tests open theirs
 * minutes later. The system frees it however the run ends, so a crash leaves nothing to clean up.
 */
async function reserve(port) {
  const server = createServer();
  try {
    await once(server.listen(port, '127.0.0.1'), 'listening');
    return server;
  } catch (error) {
    if (error.code === 'EADDRINUSE') return null;
    throw error;
  }
}

function answers(port, host) {
  return new Promise((resolve) => {
    const socket = connect({ port, host });
    socket.once('connect', () => resolve(true) || socket.destroy());
    socket.once('error', () => resolve(false));
  });
}

/** Whether a program that knows nothing of the blocks is using one of the ports. */
async function inUse(firstPort) {
  const ports = Array.from({ length: BLOCK_SIZE - 1 }, (_, i) => firstPort + 1 + i);
  const answered = await Promise.all(ports.flatMap((port) => [answers(port, '127.0.0.1'), answers(port, '::1')]));
  return answered.includes(true);
}

async function reserveBlock() {
  for (let block = 0; block < BLOCKS; block++) {
    const firstPort = FIRST_BLOCK + block * BLOCK_SIZE;
    const reservation = await reserve(firstPort);
    if (!reservation) continue;
    if (!(await inUse(firstPort))) return { firstPort, reservation };
    reservation.close();
  }
  throw new Error('Every block of ports for the end-to-end tests is in use.');
}

const { firstPort, reservation } = await reserveBlock();
console.log(`End-to-end tests on ports ${firstPort + 1} to ${firstPort + BLOCK_SIZE - 1}`);

const playwright = createRequire(import.meta.url).resolve('@playwright/test/cli');
const child = spawn(process.execPath, [playwright, 'test', ...process.argv.slice(2)], {
  stdio: 'inherit',
  env: { ...process.env, E2E_FIRST_PORT: String(firstPort) },
});
// Keep the ports until Playwright has stopped its servers. Ctrl+C reaches it without help.
process.on('SIGINT', () => {});
process.on('SIGTERM', () => child.kill('SIGTERM'));

const [code] = await once(child, 'exit');
reservation.close();
process.exitCode = code ?? 1;
