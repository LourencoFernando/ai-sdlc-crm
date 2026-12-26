import { defineConfig } from 'prisma/config';
import { postgresMigrationUrl } from '../../src/config/database';

// Generating the client needs no database, so the address is needed only by the migrate commands.
const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: 'schema.prisma',
  migrations: { path: 'migrations' },
  datasource: url ? { url: postgresMigrationUrl(url) } : undefined,
});
