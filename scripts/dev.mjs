// `npm run dev`: the backend and frontend together, with a local SQLite database and a local sign-in.
// `npm run dev:supabase` (`--supabase`): the same with the team's real sign-in and records.
import { copyFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import concurrently from 'concurrently';
import people from './made-up-people.json' with { type: 'json' };
import { prisma } from './prisma.mjs';
import { supabaseSettings } from './supabase-settings.mjs';

const root = resolve(import.meta.dirname, '..');
const onSupabase = process.argv.includes('--supabase');
const apiPort = process.env.API_PORT ?? '3100';
const webPort = process.env.WEB_PORT ?? '5173';
const authUrl = `http://127.0.0.1:${process.env.AUTH_PORT ?? 3190}`;
const apiUrl = `http://127.0.0.1:${apiPort}/api`;

const env = {
  PORT: apiPort,
  API_PORT: apiPort,
  WEB_PORT: webPort,
  ...(await (onSupabase ? supabaseEnv() : localEnv())),
};

async function supabaseEnv() {
  const settings = supabaseSettings(['DATABASE_URL', 'SUPABASE_URL', 'SUPABASE_PUBLISHABLE_KEY']);
  // Never applies migrations here, so unfinished work can't change the team's database.
  const { ok, output } = await prisma('postgres', ['migrate', 'status'], { env: settings, show: false });
  if (!ok) {
    console.error(output);
    console.error(
      "The team's database doesn't match this code, or can't be reached. Only npm start applies migrations.",
    );
    process.exit(1);
  }
  return { ...settings, ACCOUNTABLE_MODE: 'supabase' };
}

async function localEnv() {
  await upgradeLocalDatabase();
  return {
    ACCOUNTABLE_MODE: '',
    ACCOUNTABLE_AUTH_URL: authUrl,
    SUPABASE_URL: authUrl,
    SUPABASE_PUBLISHABLE_KEY: 'local',
  };
}

/** Keeps a copy of the database before changing it, in case an upgrade goes wrong. */
async function upgradeLocalDatabase() {
  const database = resolve(root, process.env.ACCOUNTABLE_DB ?? 'data/accountable.db');
  if (existsSync(database) && !(await prisma('sqlite', ['migrate', 'status'], { show: false })).ok) {
    const copy = `${database}.before-${new Date().toISOString().replace(/[:.]/g, '-')}`;
    copyFileSync(database, copy);
    console.log(`The database is about to be upgraded. A copy is in ${copy}`);
  }
  if (!(await prisma('sqlite', ['migrate', 'deploy'])).ok) process.exit(1);
}

/** Waits until an address answers at all: a refusal counts, because the backend refuses anyone signed out. */
async function answers(url) {
  for (;;) {
    const res = await fetch(url).catch(() => null);
    if (res && res.status < 500) return;
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
}

/** Signs in the made-up people who have a name and gives it, unless they have one already. */
async function nameMadeUpPeople() {
  for (const { email, password, name } of people.filter((p) => p.name)) {
    const signIn = await fetch(`${authUrl}/auth/v1/token?grant_type=password`, {
      method: 'POST',
      body: JSON.stringify({ email, password }),
    });
    const { access_token: token } = await signIn.json();
    const headers = { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' };
    const me = await (await fetch(`${apiUrl}/me`, { headers })).json();
    if (me.name === null) await fetch(`${apiUrl}/me`, { method: 'PUT', headers, body: JSON.stringify({ name }) });
  }
}

const commands = [
  { name: 'api', command: 'npm run dev -w backend', prefixColor: 'blue' },
  { name: 'web', command: 'npm run dev -w frontend', prefixColor: 'magenta' },
  ...(onSupabase ? [] : [{ name: 'auth', command: 'node scripts/auth-stand-in.mjs', prefixColor: 'green' }]),
];
const { result } = concurrently(
  commands.map((c) => ({ ...c, env })),
  { cwd: root, killOthersOn: ['failure', 'success'] },
);
result.catch(() => process.exit(1));

await Promise.all([answers(`${apiUrl}/meta`), answers(`http://localhost:${webPort}`)]);
console.log(`\n  Accountable is running. Open http://localhost:${webPort} in your browser.`);
if (onSupabase) {
  console.log("  You are working on the team's real records in Supabase.\n");
} else {
  await nameMadeUpPeople();
  const [named, unnamed] = people;
  console.log(`  Sign in as ${named.email} with the password ${named.password}.`);
  console.log(`  To try a first sign-in, use ${unnamed.email} with ${unnamed.password}.\n`);
}
