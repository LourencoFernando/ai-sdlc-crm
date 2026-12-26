import * as fs from 'node:fs';
import * as path from 'node:path';

/** The repo root: the nearest folder above this file whose package.json has workspaces. */
export function repoRoot(): string {
  let dir = __dirname;
  for (;;) {
    const pkg = path.join(dir, 'package.json');
    if (fs.existsSync(pkg) && JSON.parse(fs.readFileSync(pkg, 'utf8')).workspaces) return dir;
    const parent = path.dirname(dir);
    if (parent === dir) return process.cwd();
    dir = parent;
  }
}

/**
 * The SQLite file: `ACCOUNTABLE_DB` when set (relative paths are read from the repo root),
 * otherwise `data/accountable.db`. Its folder is created if it's missing.
 */
export function databasePath(env: Record<string, string | undefined> = process.env): string {
  const configured = env.ACCOUNTABLE_DB;
  const file = configured ? path.resolve(repoRoot(), configured) : path.join(repoRoot(), 'data', 'accountable.db');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  return file;
}

/** The SQLite URL for Prisma, with forward slashes so it also works on Windows. */
export function sqliteUrl(file = databasePath()): string {
  return `file:${file.split(path.sep).join('/')}`;
}

/** Supabase's own certificate authority, which signs its database servers' certificates. */
const supabaseCa = () => path.join(repoRoot(), 'backend', 'prisma', 'postgres', 'supabase-ca.crt');

/**
 * How the app connects to Postgres: always encrypted, and only to a server Supabase vouches for.
 * The driver lets the address turn that off, so anything it says about TLS is dropped.
 */
export function postgresConnection(url: string) {
  return {
    connectionString: withoutTlsOptions(url).toString(),
    ssl: { ca: fs.readFileSync(supabaseCa(), 'utf8'), rejectUnauthorized: true },
  };
}

/** The same rules for `prisma migrate`, which connects by itself and takes them from the address. */
export function postgresMigrationUrl(url: string): string {
  const address = withoutTlsOptions(url);
  address.searchParams.set('sslmode', 'require');
  address.searchParams.set('sslaccept', 'strict');
  address.searchParams.set('sslcert', supabaseCa());
  return address.toString();
}

function withoutTlsOptions(url: string): URL {
  if (!URL.canParse(url)) throw new Error('DATABASE_URL is not a valid address.');
  const address = new URL(url);
  for (const name of [...address.searchParams.keys()]) {
    if (/^(ssl|uselibpqcompat)/i.test(name)) address.searchParams.delete(name);
  }
  return address;
}
