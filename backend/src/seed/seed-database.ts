import { Prisma, PrismaClient } from '../generated/sqlite/client';
import { usesSupabase } from '../config/settings';
import { CalendarDate } from '../common/dates';
import { nameKey } from '../common/names';
import { SAMPLE_PERSON } from '../domain/sample-person';
import { buildSampleData, SampleActivity, SampleData } from './sample-data';
import { SAMPLE_PRODUCTS } from './sample-products';
import { clearRecords } from './clear';

const credit = { addedById: SAMPLE_PERSON.id, updatedById: SAMPLE_PERSON.id };

/** Replaces all records with fresh sample data built for `today` (G4). Only ever on a local database. */
export async function seedDatabase(prisma: PrismaClient, today: CalendarDate) {
  if (usesSupabase()) throw new Error("The sample data can't replace the team's records in Supabase.");
  const data = buildSampleData(today);
  await prisma.$transaction(async (tx) => {
    await clearRecords(tx);
    await insertSampleData(tx, data);
  });
  return {
    organizations: data.organizations.length,
    contacts: data.contacts.length,
    deals: data.deals.length,
    activities: data.activities.length,
    products: SAMPLE_PRODUCTS.length,
  };
}

/**
 * Fills a new database with sample data, once: afterwards the "Sample data" person is there,
 * so a team that deletes the sample records doesn't get them back (G4).
 */
export async function seedIfNew(prisma: PrismaClient, today: CalendarDate): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const counts = [
      await tx.user.count(),
      await tx.organization.count(),
      await tx.contact.count(),
      await tx.deal.count(),
      await tx.activity.count(),
      await tx.product.count(),
    ];
    if (counts.some((n) => n > 0)) return false;
    await insertSampleData(tx, buildSampleData(today));
    return true;
  });
}

/**
 * Gives the sample products to a database in use from before products existed, the team's in Supabase
 * included, and touches nothing else (G4). Products can't be deleted, so this can't happen twice.
 */
export async function addProductsIfNone(prisma: PrismaClient): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    if ((await tx.product.count()) > 0) return false;
    await addSamplePerson(tx);
    await insertSampleProducts(tx);
    return true;
  });
}

const addSamplePerson = (tx: Prisma.TransactionClient) =>
  tx.user.upsert({ where: { id: SAMPLE_PERSON.id }, create: SAMPLE_PERSON, update: {} });

const insertSampleProducts = (tx: Prisma.TransactionClient) =>
  tx.product.createMany({ data: SAMPLE_PRODUCTS.map((p) => ({ ...p, nameKey: nameKey(p.name), ...credit })) });

/**
 * The database gives every id. The ids in `data` only link the sample records to each other, so they
 * are swapped for the real ones: Postgres doesn't count ids it didn't give, and would hand them out again.
 */
async function insertSampleData(tx: Prisma.TransactionClient, data: SampleData): Promise<void> {
  await addSamplePerson(tx);
  await insertSampleProducts(tx);

  const organizations = await tx.organization.createManyAndReturn({
    data: data.organizations.map((o) => ({ ...withoutId(o), ...credit })),
    select: { id: true },
  });
  const organizationId = realIds(data.organizations, organizations);

  const contacts = await tx.contact.createManyAndReturn({
    data: data.contacts.map((c) => ({
      ...withoutId(c),
      ...credit,
      organizationId: organizationId(c.organizationId),
    })),
    select: { id: true },
  });
  const contactId = realIds(data.contacts, contacts);

  const deals = await tx.deal.createManyAndReturn({
    data: data.deals.map((d) => ({
      ...withoutId(d),
      ...credit,
      organizationId: organizationId(d.organizationId)!,
      contactId: contactId(d.contactId),
    })),
    select: { id: true },
  });
  const dealId = realIds(data.deals, deals);

  const createdAt = creationTimes(data.activities);
  await tx.activity.createMany({
    data: data.activities.map(({ seq, ...a }) => ({
      ...withoutId(a),
      ...credit,
      contactId: contactId(a.contactId),
      dealId: dealId(a.dealId),
      createdAt: createdAt(a.occurredOn, seq),
    })),
  });
}

function withoutId<T extends { id: number }>(row: T): Omit<T, 'id'> {
  const fields: Partial<T> = { ...row };
  delete fields.id;
  return fields as Omit<T, 'id'>;
}

/** Rows get rising ids in the order they were sent, though they may come back in another order. */
function realIds(sent: { id: number }[], created: { id: number }[]): (id: number | null) => number | null {
  const rising = created.map((row) => row.id).sort((a, b) => a - b);
  const byId = new Map(sent.map((row, i) => [row.id, rising[i]]));
  return (id) => (id === null ? null : byId.get(id)!);
}

/**
 * Creation times follow the activity dates, so "newest first" reads naturally, and are never later
 * than now, so anything logged after seeding comes first.
 */
function creationTimes(activities: SampleActivity[]): (date: CalendarDate, seq: number) => Date {
  const latest = Date.now() - 60_000 - activities.length * 1000;
  return (date, seq) => new Date(Math.min(new Date(`${date}T09:00:00.000Z`).getTime(), latest) + seq * 1000);
}
