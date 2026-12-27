import type { Prisma, PrismaClient } from '../generated/sqlite/client';

const ATTEMPTS = 5;

/**
 * Runs a transaction as if no other ran at the same time, for changes to the order of a column.
 * When two people move cards at once, Postgres refuses one of them, which then runs again.
 */
export async function inOrder<T>(prisma: PrismaClient, run: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await prisma.$transaction(run, { isolationLevel: 'Serializable' });
    } catch (error) {
      if (attempt === ATTEMPTS || !isCollision(error)) throw error;
      // A random wait, so the two don't collide again.
      await new Promise((resolve) => setTimeout(resolve, Math.random() * 40 * attempt));
    }
  }
}

/** Prisma's own code for it, or the driver's when Postgres only refuses at the commit. */
function isCollision(error: unknown): boolean {
  const { code, cause } = (error ?? {}) as { code?: unknown; cause?: { kind?: unknown } };
  return code === 'P2034' || cause?.kind === 'TransactionWriteConflict';
}
