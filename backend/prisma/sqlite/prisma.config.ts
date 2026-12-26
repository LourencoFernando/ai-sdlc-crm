import { defineConfig } from 'prisma/config';
import { sqliteUrl } from '../../src/config/database';

export default defineConfig({
  schema: 'schema.prisma',
  migrations: { path: 'migrations' },
  datasource: { url: sqliteUrl() },
});
