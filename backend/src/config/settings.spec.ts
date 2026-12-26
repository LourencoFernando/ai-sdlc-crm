import * as os from 'node:os';
import * as path from 'node:path';
import { postgresConnection, postgresMigrationUrl } from './database';
import { readSettings } from './settings';

const file = path.join(os.tmpdir(), 'accountable-settings.db');
const supabase = {
  DATABASE_URL: 'postgresql://user:secret@db.example:5432/postgres',
  SUPABASE_URL: 'https://project.supabase.co',
  SUPABASE_PUBLISHABLE_KEY: 'public',
};

describe('settings', () => {
  it('stays on SQLite and the local sign-in with every Supabase setting present (criterion 1)', () => {
    const settings = readSettings({ ...supabase, ACCOUNTABLE_DB: file });
    expect(settings.database).toEqual({ kind: 'sqlite', file });
    expect(settings.authUrl).toBe('http://127.0.0.1:3190');
  });

  it('uses Supabase when the run command asks for it', () => {
    expect(readSettings({ ...supabase, ACCOUNTABLE_MODE: 'supabase' })).toMatchObject({
      database: { kind: 'postgres', url: supabase.DATABASE_URL },
      authUrl: supabase.SUPABASE_URL,
    });
  });

  it.each([
    [{ DATABASE_URL: undefined }, 'Missing settings: DATABASE_URL.'],
    [{ DATABASE_URL: '', SUPABASE_URL: '' }, 'Missing settings: DATABASE_URL and SUPABASE_URL.'],
  ])('names the settings that are missing', (missing, message) => {
    expect(() => readSettings({ ...supabase, ...missing, ACCOUNTABLE_MODE: 'supabase' })).toThrow(message);
  });

  it('refuses test mode without a SQLite file of its own', () => {
    expect(() => readSettings({ ACCOUNTABLE_TEST: '1' })).toThrow('ACCOUNTABLE_DB');
    expect(() =>
      readSettings({ ...supabase, ACCOUNTABLE_TEST: '1', ACCOUNTABLE_DB: file, ACCOUNTABLE_MODE: 'supabase' }),
    ).toThrow('ACCOUNTABLE_DB');
    expect(readSettings({ ACCOUNTABLE_TEST: '1', ACCOUNTABLE_DB: file }).testMode).toBe(true);
  });
});

describe('the connection to Postgres', () => {
  const lax = `${supabase.DATABASE_URL}?sslmode=disable&ssl=false&application_name=x`;

  it('is always encrypted and checked, whatever the address says', () => {
    const { connectionString, ssl } = postgresConnection(lax);
    expect(connectionString).toBe(`${supabase.DATABASE_URL}?application_name=x`);
    expect(ssl.rejectUnauthorized).toBe(true);
    expect(ssl.ca).toContain('BEGIN CERTIFICATE');
  });

  it('follows the same rules for migrations', () => {
    const { searchParams } = new URL(postgresMigrationUrl(lax));
    expect(searchParams.getAll('sslmode')).toEqual(['require']);
    expect(searchParams.get('sslaccept')).toBe('strict');
    expect(searchParams.get('sslcert')).toMatch(/supabase-ca\.crt$/);
  });

  it('refuses an address it cannot read, without repeating it', () => {
    expect(() => postgresConnection('secret')).toThrow('DATABASE_URL is not a valid address.');
  });
});
