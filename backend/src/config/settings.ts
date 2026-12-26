import { databasePath } from './database';

type Env = Record<string, string | undefined>;

/** Where the local stand-in for Supabase Auth listens, unless `ACCOUNTABLE_AUTH_URL` says otherwise. */
const STAND_IN_URL = 'http://127.0.0.1:3190';

export interface Settings {
  database: { kind: 'sqlite'; file: string } | { kind: 'postgres'; url: string };
  /** The project that signs people in: Supabase, or the local stand-in. */
  authUrl: string;
  testMode: boolean;
  /** The built frontend to serve, or null when Vite serves it. */
  frontendDir: string | null;
}

/**
 * The run command chooses Supabase, by setting `ACCOUNTABLE_MODE=supabase`. The Supabase
 * settings on their own change nothing, so having them never connects development or the tests to it.
 */
export function usesSupabase(env: Env = process.env): boolean {
  return env.ACCOUNTABLE_MODE === 'supabase';
}

export function readSettings(env: Env = process.env): Settings {
  const testMode = env.ACCOUNTABLE_TEST === '1';
  if (testMode && (usesSupabase(env) || !env.ACCOUNTABLE_DB)) {
    throw new Error('ACCOUNTABLE_TEST=1 needs ACCOUNTABLE_DB, so the test routes never reach real data.');
  }
  const frontendDir = env.ACCOUNTABLE_FRONTEND || null;
  if (!usesSupabase(env)) {
    return {
      database: { kind: 'sqlite', file: databasePath(env) },
      authUrl: env.ACCOUNTABLE_AUTH_URL || STAND_IN_URL,
      testMode,
      frontendDir,
    };
  }
  const missing = ['DATABASE_URL', 'SUPABASE_URL'].filter((name) => !env[name]);
  if (missing.length > 0) throw new Error(`Missing settings: ${missing.join(' and ')}.`);
  return {
    database: { kind: 'postgres', url: env.DATABASE_URL! },
    authUrl: env.SUPABASE_URL!.replace(/\/+$/, ''),
    testMode,
    frontendDir,
  };
}
