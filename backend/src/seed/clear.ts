import { Prisma } from '../generated/sqlite/client';

/** Deletes every record, children first. The people stay, so nobody has to give their name again. */
export async function clearRecords(tx: Prisma.TransactionClient): Promise<void> {
  await tx.activity.deleteMany();
  await tx.deal.deleteMany();
  await tx.contact.deleteMany();
  await tx.organization.deleteMany();
  await tx.product.deleteMany();
}
