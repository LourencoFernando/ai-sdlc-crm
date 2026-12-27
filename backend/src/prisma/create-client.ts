import { postgresConnection, sqliteUrl } from '../config/database';
import type { Settings } from '../config/settings';
import type { PrismaClient } from '../generated/sqlite/client';

/** The database can be on the other side of the internet, so transactions get longer than Prisma's 5 seconds. */
const transactionOptions = { maxWait: 10_000, timeout: 20_000 };

/** Connects to the chosen database, loading only the client and driver it needs. */
export async function createPrismaClient(database: Settings['database']): Promise<PrismaClient> {
  if (database.kind === 'postgres') {
    const { PrismaPg } = await import('@prisma/adapter-pg');
    const { PrismaClient } = await import('../generated/postgres/client');
    const adapter = new PrismaPg({ ...postgresConnection(database.url), connectionTimeoutMillis: 10_000 });
    return new PrismaClient({ adapter, transactionOptions }) as unknown as PrismaClient;
  }
  const { PrismaBetterSqlite3 } = await import('@prisma/adapter-better-sqlite3');
  const { PrismaClient } = await import('../generated/sqlite/client');
  return new PrismaClient({ adapter: new PrismaBetterSqlite3({ url: sqliteUrl(database.file) }), transactionOptions });
}
