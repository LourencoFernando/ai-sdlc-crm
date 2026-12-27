// `npm run deploy`: checks and builds the app here, copies it to the droplet and switches to it, and goes
// back to the release before if the new one doesn't answer. ACCOUNTABLE_SERVER says where, as for ssh
// (user@address), and that user needs sudo. deploy/ holds what the droplet needs once, before the first release.
// `--pack <file>` only puts the release together, without the checks or the droplet, to look at it.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const SITE = 'https://accountable.olhosdeaguia.net';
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

function stop(message) {
  console.error(message);
  process.exit(1);
}
const run = (command) => spawnSync(command, { cwd: root, stdio: 'inherit', shell: true }).status === 0;
const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8' }).trim();

function pack(archive) {
  const folder = mkdtempSync(join(tmpdir(), 'accountable-release-'));
  for (const item of CONTENTS) cpSync(join(root, item), join(folder, item), { recursive: true });
  // Without the extra entries a Mac adds.
  const env = { ...process.env, COPYFILE_DISABLE: '1' };
  execFileSync('tar', ['-czf', archive, '-C', folder, '.'], { stdio: 'inherit', env });
  rmSync(folder, { recursive: true });
}

function requireReadyMain() {
  if (git('branch', '--show-current') !== 'main') stop('Deploy from main.');
  if (git('status', '--porcelain')) stop('There are changes that are not committed.');
  git('fetch', 'origin', 'main');
  if (git('rev-parse', 'HEAD') !== git('rev-parse', 'origin/main')) stop('main is not the same as on GitHub.');
}

/** Runs deploy/release.sh on the droplet. */
function onServer(server, ...args) {
  const script = readFileSync(join(root, 'deploy/release.sh'));
  const { status } = spawnSync('ssh', [server, 'sudo', 'bash', '-s', '--', ...args], {
    input: script,
    stdio: ['pipe', 'inherit', 'inherit'],
  });
  return status === 0;
}

/** The page loads over HTTPS, and the API is up and refuses anyone signed out. */
async function answers() {
  try {
    const options = { signal: AbortSignal.timeout(5000) };
    const [page, api] = await Promise.all([fetch(SITE, options), fetch(`${SITE}/api/meta`, options)]);
    return page.ok && (await page.text()).includes('<title>Accountable</title>') && api.status === 401;
  } catch {
    return false;
  }
}

/** Gives the app a minute to apply its migrations and start. */
async function answersSoon() {
  for (let i = 0; i < 20; i++) {
    if (await answers()) return true;
    await new Promise((done) => setTimeout(done, 3000));
  }
  return false;
}

async function deploy(server) {
  requireReadyMain();
  if (!run('npm run check')) stop('The checks failed, so nothing was deployed.');
  if (!run('npm run build')) stop('The build failed, so nothing was deployed.');

  const time = new Date().toISOString().slice(0, 19).replace(/[-:]/g, '');
  const name = `${time}-${git('rev-parse', '--short', 'HEAD')}`;
  const folder = mkdtempSync(join(tmpdir(), 'accountable-deploy-'));
  const archive = join(folder, `accountable-${name}.tgz`);
  pack(archive);
  const copied = spawnSync('scp', [archive, `${server}:/tmp/`], { stdio: 'inherit' }).status === 0;
  rmSync(folder, { recursive: true });
  if (!copied) stop("The release couldn't be copied to the droplet, so nothing changed there.");

  const installed = onServer(server, 'install', name);
  if (!installed) stop("The release couldn't be installed. Check which one is running: systemctl status accountable");
  if (await answersSoon()) {
    onServer(server, 'tidy');
    console.log(`\nRelease ${name} is running at ${SITE}`);
    return;
  }
  const back = onServer(server, 'back');
  stop(
    back
      ? `Release ${name} didn't answer, so the one before is running again. See: journalctl -u accountable`
      : `Release ${name} didn't answer, and going back failed. See: journalctl -u accountable`,
  );
}

const [option, file] = process.argv.slice(2);
if (option === '--pack') {
  if (!file) stop('Give a file to pack the release into.');
  pack(resolve(file));
} else if (process.env.ACCOUNTABLE_SERVER) {
  await deploy(process.env.ACCOUNTABLE_SERVER);
} else {
  stop('Set ACCOUNTABLE_SERVER to the droplet, as for ssh, such as user@address.');
}
