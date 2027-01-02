import { Prisma } from '../generated/sqlite/client';

/** Deletes every record and the company settings, children first. The people stay, so nobody has to give their name again. */
export async function clearRecords(tx: Prisma.TransactionClient): Promise<void> {
  await tx.activity.deleteMany();
  await tx.deal.deleteMany();
  await tx.contact.deleteMany();
  await tx.organization.deleteMany();
  await tx.companySettings.deleteMany();
}
