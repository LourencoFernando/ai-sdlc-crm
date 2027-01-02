import { databasePath } from '../config/database';
import { usesSupabase } from '../config/settings';
import { localToday } from '../common/dates';
import { createPrismaClient } from '../prisma/create-client';
import { seedDatabase } from './seed-database';

/** `npm run seed`: replaces all records and the company settings in the local database with fresh sample data. */
async function main(): Promise<void> {
  if (usesSupabase()) throw new Error("npm run seed only works on a local database, never on the team's in Supabase.");
  const file = databasePath();
  const prisma = await createPrismaClient({ kind: 'sqlite', file });
  try {
    const counts = await seedDatabase(prisma, localToday());
    console.log(
      `Sample data loaded into ${file}: ${counts.organizations} organizations, ${counts.contacts} contacts, ` +
        `${counts.deals} deals, ${counts.activities} activities and the company settings.`,
    );
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
