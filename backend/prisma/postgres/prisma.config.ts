import { defineConfig } from 'prisma/config';
import { postgresMigrationUrl } from '../../src/config/database';

// Generating the client needs no database, so the address is needed only by the migrate commands.
// `npm start` gives the address of its relay (scripts/postgres-relay.mjs), which does the encryption.
const { ACCOUNTABLE_RELAY_URL: relay, DATABASE_URL: direct } = process.env;
const url = relay ?? (direct && postgresMigrationUrl(direct));

export default defineConfig({
  schema: 'schema.prisma',
  migrations: { path: 'migrations' },
  datasource: url ? { url } : undefined,
});
