import { createServer, type AddressInfo, type Socket } from 'node:net';
import { PrismaBetterSqlite3 } from '@prisma/adapter-better-sqlite3';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../src/generated/sqlite/client';
import { PrismaClient as PostgresClient } from '../src/generated/postgres/client';
import { createTestApp, TestApp } from './support/test-app';
import { api } from './support/api';
import { addProductsIfNone, seedDatabase, seedIfNew } from '../src/seed/seed-database';
import { clearRecords } from '../src/seed/clear';
import { seedOnStart } from '../src/seed/seed-on-start';
import { SAMPLE_PRODUCTS } from '../src/seed/sample-products';
import { buildSampleData } from '../src/seed/sample-data';
import { databasePath } from '../src/config/database';
import { createPrismaClient } from '../src/prisma/create-client';
import { SAMPLE_PERSON } from '../src/domain/sample-person';

describe('database setting (G3, G4)', () => {
  let t: TestApp;
  beforeEach(async () => {
    t = await createTestApp();
  });
  afterEach(() => t.close());

  it('writes to the file named by ACCOUNTABLE_DB', async () => {
    expect(databasePath()).toBe(t.dbFile);
    await api(t).org({ name: 'Written to the file' });
    // A separate client opened on the file itself sees the row.
    const other = new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: `file:${t.dbFile}` }) });
    const rows = await other.organization.findMany({ select: { name: true } });
    await other.$disconnect();
    expect(rows).toEqual([{ name: 'Written to the file' }]);
  });

  it('fills a new database once, and not again after everything is deleted', async () => {
    await t.prisma.user.deleteMany();
    expect(await seedIfNew(t.prisma, '2026-11-20')).toBe(true);
    expect(await t.prisma.organization.count()).toBe(25);
    expect(await t.prisma.contact.count()).toBe(80);
    expect(await t.prisma.deal.count()).toBe(60);
    expect(await t.prisma.product.count()).toBe(13);

    await t.prisma.$transaction((tx) => clearRecords(tx));
    expect(await seedIfNew(t.prisma, '2026-11-20')).toBe(false);
    expect(await t.prisma.organization.count()).toBe(0);
  });

  it('leaves a database with records alone', async () => {
    await api(t).org({ name: 'Mine' });
    expect(await seedIfNew(t.prisma, '2026-11-20')).toBe(false);
    expect(await t.prisma.organization.count()).toBe(1);
  });

  it('credits every sample record to "Sample data" (S5)', async () => {
    await seedDatabase(t.prisma, '2026-11-20');
    const { http } = api(t);
    for (const path of ['organizations', 'contacts', 'deals']) {
      const rows = (await http().get(`/api/${path}`).expect(200)).body as { addedBy: { name: string } }[];
      expect(new Set(rows.map((row) => row.addedBy.name))).toEqual(new Set(['Sample data']));
    }
    expect(await t.prisma.activity.count({ where: { addedById: { not: SAMPLE_PERSON.id } } })).toBe(0);
  });

  it('lets the database give every id, and links the records by them', async () => {
    // Ids already given out mean the sample data's own numbering no longer matches the database's.
    await api(t).org();
    await seedDatabase(t.prisma, '2026-11-20');
    const organizations = await t.prisma.organization.findMany({ include: { deals: true } });
    expect(Math.min(...organizations.map((o) => o.id))).toBeGreaterThan(1);
    const sample = buildSampleData('2026-11-20');
    for (const { id, name } of sample.organizations) {
      const deals = sample.deals.filter((d) => d.organizationId === id).map((d) => d.name);
      const saved = organizations.find((o) => o.name === name)!;
      expect(saved.deals.map((d) => d.name).sort()).toEqual(deals.sort());
    }
    const contacts = await t.prisma.contact.findMany({ include: { deals: true } });
    for (const c of contacts) for (const d of c.deals) expect(d.organizationId).toBe(c.organizationId);
  });

  it("refuses to replace the team's records in Supabase", async () => {
    await api(t).org({ name: 'Mine' });
    process.env.ACCOUNTABLE_MODE = 'supabase';
    try {
      await expect(seedDatabase(t.prisma, '2026-11-20')).rejects.toThrow('Supabase');
    } finally {
      delete process.env.ACCOUNTABLE_MODE;
    }
    expect(await t.prisma.organization.count()).toBe(1);
  });

  it('replaces everything with fresh sample data on seed', async () => {
    await api(t).org({ name: 'Mine' });
    await seedDatabase(t.prisma, '2026-11-20');
    expect(await t.prisma.organization.count()).toBe(25);
    expect(await t.prisma.organization.findFirst({ where: { name: 'Mine' } })).toBeNull();
  });

  it('gives a dashboard with data in every panel after seeding', async () => {
    await seedDatabase(t.prisma, '2026-12-01');
    const res = await api(t).http().get('/api/dashboard?today=2026-12-01').expect(200);
    expect(res.body.headline.wonThisMonth.count).toBeGreaterThan(0);
    expect(res.body.followUps.overdue).toHaveLength(5);
    expect(res.body.followUps.dueSoon).toHaveLength(8);
    expect(res.body.headline.lateDeals).toBe(4);
    expect(res.body.months.every((m: { won: number; lost: number }) => m.won > 0 && m.lost > 0)).toBe(true);
    expect(res.body.recent).toHaveLength(10);
  });
});

describe('the sample products in a database already in use (G4)', () => {
  let t: TestApp;
  beforeEach(async () => {
    t = await createTestApp();
    await api(t).org({ name: 'Mine' });
  });
  afterEach(() => t.close());

  it('are added on start, once, and nothing else is touched', async () => {
    const log = jest.spyOn(console, 'log').mockImplementation(() => {});
    const before = await t.prisma.organization.findMany();
    await seedOnStart(t.app);
    await seedOnStart(t.app);
    expect(log.mock.calls).toEqual([['No products yet: added the sample products.']]);
    log.mockRestore();

    const products = await t.prisma.product.findMany({ include: { addedBy: true, updatedBy: true } });
    expect(products.map((p) => p.name).sort()).toEqual(SAMPLE_PRODUCTS.map((p) => p.name).sort());
    for (const p of products) {
      expect([p.addedBy.name, p.updatedBy.name]).toEqual(['Sample data', 'Sample data']);
    }
    expect(await t.prisma.organization.findMany()).toEqual(before);
    expect(await t.prisma.contact.count()).toBe(0);
  });

  it("don't come back once every product is archived", async () => {
    await addProductsIfNone(t.prisma);
    await t.prisma.product.updateMany({ data: { archived: true } });
    expect(await addProductsIfNone(t.prisma)).toBe(false);
    expect(await t.prisma.product.count({ where: { archived: false } })).toBe(0);
  });

  it('are replaced with fresh ones on seed', async () => {
    await addProductsIfNone(t.prisma);
    await t.prisma.product.updateMany({ data: { unitPriceCents: 1 } });
    await seedDatabase(t.prisma, '2026-11-20');
    expect(await t.prisma.product.count()).toBe(13);
    expect(await t.prisma.product.count({ where: { unitPriceCents: 1 } })).toBe(0);
  });
});

describe('seeded activities', () => {
  it('are never created later than now, so a new activity is the newest', async () => {
    const t = await createTestApp();
    const { localToday } = await import('../src/common/dates');
    await seedDatabase(t.prisma, localToday());
    const latest = await t.prisma.activity.findFirst({ orderBy: { createdAt: 'desc' } });
    expect(latest!.createdAt.getTime()).toBeLessThanOrEqual(Date.now());
    await t.close();
  });
});

describe("a database that can't be reached (G9)", () => {
  let t: TestApp;
  beforeEach(async () => {
    t = await createTestApp();
  });
  afterEach(() => t.close());

  /** Lists organizations with the query replaced by one that fails. */
  async function expectUnreachable(query: () => Promise<unknown>) {
    jest.spyOn(t.prisma.organization, 'findMany').mockImplementation(query as never);
    const res = await api(t).http().get('/api/organizations').expect(503);
    expect(res.body).toEqual({ detail: "Can't reach the database" });
  }

  it('gives 503 rather than a plain error', async () => {
    // Nothing listens on port 1, so this Postgres is never there.
    const url = 'postgresql://nobody:nothing@127.0.0.1:1/postgres';
    const unreachable = await createPrismaClient({ kind: 'postgres', url });
    await expectUnreachable(() => unreachable.organization.findMany());
    await unreachable.$disconnect();
  });

  it.each<[string, (socket: Socket) => void]>([
    ['never answers', () => {}],
    ['drops the connection', (socket) => socket.once('data', () => socket.destroy())],
  ])('gives 503 when the server %s', async (_, treat) => {
    const sockets: Socket[] = [];
    const server = createServer((socket) => {
      sockets.push(socket.on('error', () => {}));
      treat(socket);
    });
    await new Promise<void>((done) => server.listen(0, '127.0.0.1', done));
    const connectionString = `postgresql://nobody:nothing@127.0.0.1:${(server.address() as AddressInfo).port}/postgres`;
    const adapter = new PrismaPg({ connectionString, connectionTimeoutMillis: 100 });
    const client = new PostgresClient({ adapter });
    try {
      await expectUnreachable(() => client.organization.findMany());
      await expectUnreachable(() => client.$transaction((tx) => tx.organization.findMany()));
    } finally {
      await client.$disconnect();
      sockets.forEach((socket) => socket.destroy());
      server.close();
    }
  });

  it.each(['EAI_AGAIN', 'ENETUNREACH', 'EHOSTUNREACH'])('gives 503 when the network fails with %s', async (code) => {
    await expectUnreachable(() => Promise.reject(Object.assign(new Error(`connect ${code}`), { code })));
  });

  it('still gives 500 for a fault of our own', async () => {
    jest.spyOn(t.prisma.organization, 'findMany').mockRejectedValue(new Error('A bug'));
    const res = await api(t).http().get('/api/organizations').expect(500);
    expect(res.body).toEqual({ detail: 'Something went wrong' });
  });
});
