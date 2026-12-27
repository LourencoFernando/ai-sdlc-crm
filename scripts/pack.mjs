// `node scripts/pack.mjs <file>`, after `npm run build`: puts together what the droplet needs to run the app.
// GitHub runs it for each release (.github/workflows/ci.yml), and deploy/release.sh installs the result.
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');

/** Everything a release needs, by name, so nothing else in the folder (such as .env or data/) can slip in. */
const CONTENTS = [
  'package.json',
  'package-lock.json',
  'backend/package.json',
  'backend/build',
  'backend/prisma',
  'backend/src/config/database.ts', // used by the Prisma configs
  'frontend/package.json',
  'frontend/dist',
  'scripts/start.mjs',
  'scripts/postgres-relay.mjs',
  'scripts/prisma.mjs',
  'scripts/supabase-settings.mjs',
];

const [file] = process.argv.slice(2);
if (!file) {
  console.error('Give a file to pack the release into.');
  process.exit(1);
}

const folder = mkdtempSync(join(tmpdir(), 'accountable-release-'));
try {
  for (const item of CONTENTS) cpSync(join(root, item), join(folder, item), { recursive: true });
  // Without the extra entries a Mac adds.
  const env = { ...process.env, COPYFILE_DISABLE: '1' };
  execFileSync('tar', ['-czf', resolve(file), '-C', folder, '.'], { stdio: 'inherit', env });
} finally {
  rmSync(folder, { recursive: true });
}
