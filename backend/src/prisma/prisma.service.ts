import { PrismaClient } from '../generated/sqlite/client';

/**
 * The shared Prisma client, made by `createPrismaClient` for the database in use. Both clients have
 * the same models, so the code is written against SQLite's, which offers the fewer options of the two.
 */
export abstract class PrismaService extends PrismaClient {}
