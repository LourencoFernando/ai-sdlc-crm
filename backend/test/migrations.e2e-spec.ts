import * as fs from 'node:fs';
import * as os from 'node:os';
import * as path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { SAMPLE_PERSON } from '../src/domain/sample-person';

const prismaDir = path.resolve(__dirname, '../prisma');

function migrations(kind: 'sqlite' | 'postgres'): string[] {
  const dir = path.join(prismaDir, kind, 'migrations');
  return fs
    .readdirSync(dir)
    .filter((name) => fs.statSync(path.join(dir, name)).isDirectory())
    .sort()
    .map((name) => fs.readFileSync(path.join(dir, name, 'migration.sql'), 'utf8'));
}

describe('upgrading a SQLite database from before people signed in', () => {
  const [before, ...after] = migrations('sqlite');
  let dir: string;
  let db: DatabaseSync;
  beforeEach(() => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'accountable-upgrade-'));
    db = new DatabaseSync(path.join(dir, 'old.db'));
    db.exec(before);
  });
  afterEach(() => {
    db.close();
    fs.rmSync(dir, { recursive: true, force: true });
  });
  const upgrade = () => after.forEach((sql) => db.exec(sql));

  it('keeps every record and its links, credited to "Sample data"', () => {
    const at = '2026-11-20T10:00:00.000+00:00';
    db.exec(`
      INSERT INTO organizations (id, name, updated_at) VALUES (7, 'Acme', '${at}');
      INSERT INTO contacts (id, first_name, last_name, organization_id, updated_at) VALUES (3, 'Dana', 'Reyes', 7, '${at}');
      INSERT INTO deals (id, name, organization_id, contact_id, stage, value, probability, close_date, position, updated_at)
        VALUES (9, 'Renewal', 7, 3, 'new', 100, 10, '2026-12-01', 0, '${at}');
      INSERT INTO activities (id, kind, deal_id, contact_id, description, occurred_on, updated_at)
        VALUES (4, 'note', 9, 3, 'Spoke', '2026-11-20', '${at}');`);
    upgrade();

    const credited = { added_by_id: SAMPLE_PERSON.id, updated_by_id: SAMPLE_PERSON.id, updated_at: at };
    const row = (table: string) => db.prepare(`SELECT * FROM ${table}`).get();
    expect(row('organizations')).toMatchObject({ id: 7, name: 'Acme', ...credited });
    expect(row('contacts')).toMatchObject({ id: 3, last_name: 'Reyes', organization_id: 7, ...credited });
    expect(row('deals')).toMatchObject({ id: 9, organization_id: 7, contact_id: 3, value: 100, ...credited });
    expect(row('activities')).toMatchObject({ id: 4, deal_id: 9, contact_id: 3, description: 'Spoke', ...credited });
    expect(row('users')).toMatchObject(SAMPLE_PERSON);
    expect(db.prepare('PRAGMA foreign_key_check').all()).toEqual([]);
  });

  it('adds nobody to an empty database, so the sample data still loads (G4)', () => {
    upgrade();
    expect(db.prepare('SELECT count(*) AS n FROM users').get()).toEqual({ n: 0 });
  });
});

describe('upgrading a SQLite database from before products', () => {
  it('adds an empty table and keeps every record', () => {
    const all = migrations('sqlite');
    const products = all.findIndex((sql) => sql.includes('CREATE TABLE "products"'));
    const db = new DatabaseSync(':memory:');
    all.slice(0, products).forEach((sql) => db.exec(sql));
    const at = '2026-12-27T10:00:00.000+00:00';
    db.exec(`
      INSERT INTO users (id, name, updated_at) VALUES ('dana', 'Dana Reyes', '${at}');
      INSERT INTO organizations (id, name, added_by_id, updated_by_id, updated_at)
        VALUES (7, 'Acme', 'dana', 'dana', '${at}');`);
    const rows = () => ['users', 'organizations'].map((table) => db.prepare(`SELECT * FROM ${table}`).all());
    const before = rows();
    all.slice(products).forEach((sql) => db.exec(sql));
    expect(rows()).toEqual(before);
    expect(db.prepare('SELECT count(*) AS n FROM products').get()).toEqual({ n: 0 });
    db.close();
  });
});

describe('the Postgres migrations', () => {
  const sql = migrations('postgres').join('\n');

  it("turn on row level security for every table, so Supabase's own API gives nothing back", () => {
    const tables = [...sql.matchAll(/CREATE TABLE "(\w+)"/g)].map(([, name]) => name);
    expect(tables).toEqual(
      expect.arrayContaining(['users', 'organizations', 'contacts', 'deals', 'activities', 'products']),
    );
    for (const table of [...tables, '_prisma_migrations']) {
      expect(sql).toMatch(new RegExp(`ALTER TABLE (IF EXISTS )?"${table}" ENABLE ROW LEVEL SECURITY;`));
    }
  });

  it('add no policies, which would open the tables again', () => {
    expect(sql).not.toMatch(/CREATE POLICY|DISABLE ROW LEVEL SECURITY/i);
  });
});
