// The settings for running against Supabase, for the two commands that do: `npm start` and
// `npm run dev:supabase`. Nothing else reads .env, so it never connects development or the tests to Supabase.
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parseEnv } from 'node:util';

const root = resolve(import.meta.dirname, '..');

/** Takes the named settings from the environment or .env, and stops, naming them, if any are missing. */
export function supabaseSettings(names) {
  const file = resolve(root, process.env.ACCOUNTABLE_ENV_FILE ?? '.env');
  const saved = existsSync(file) ? parseEnv(readFileSync(file, 'utf8')) : {};
  const settings = Object.fromEntries(names.map((name) => [name, process.env[name] || saved[name]]));
  const missing = names.filter((name) => !settings[name]);
  if (missing.length > 0) {
    console.error(`Missing settings: ${missing.join(', ')}. Add them to ${file}, then try again.`);
    process.exit(1);
  }
  return settings;
}
