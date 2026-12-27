// `npm start`: runs the built app against Supabase, on the droplet or on your own computer.
// It brings the database up to date first, and doesn't start if that fails.
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { prisma } from './prisma.mjs';
import { supabaseSettings } from './supabase-settings.mjs';

const root = resolve(import.meta.dirname, '..');
const server = resolve(root, 'backend/build/main.js');
const frontend = resolve(root, 'frontend/dist');

if (!existsSync(server) || !existsSync(resolve(frontend, 'index.html'))) {
  console.error('The app is not built yet. Run npm run build first.');
  process.exit(1);
}

Object.assign(process.env, supabaseSettings(['DATABASE_URL', 'SUPABASE_URL']), {
  NODE_ENV: 'production',
  ACCOUNTABLE_MODE: 'supabase',
  ACCOUNTABLE_FRONTEND: frontend,
});

if (!(await prisma('postgres', ['migrate', 'deploy'])).ok) {
  console.error("The database couldn't be brought up to date, so Accountable didn't start.");
  process.exit(1);
}

// In this process rather than another, which saves memory on the droplet.
await import(pathToFileURL(server).href);
