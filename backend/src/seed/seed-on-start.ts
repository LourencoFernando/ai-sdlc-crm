import { INestApplication } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { localToday } from '../common/dates';
import { addProductsIfNone, seedIfNew } from './seed-database';

/** On start, a new database gets the sample data, and one from before products existed the sample products (G4). */
export async function seedOnStart(app: INestApplication): Promise<void> {
  const prisma = app.get(PrismaService);
  if (await seedIfNew(prisma, localToday())) {
    console.log('New database: loaded the sample data.');
  } else if (await addProductsIfNone(prisma)) {
    console.log('No products yet: added the sample products.');
  }
}
