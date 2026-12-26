// Fails if the models in the two Prisma schemas, one for SQLite and one for Postgres, differ.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const FIRST_MODEL = /^(\/\/\/.*\n)*model /m;

function models(kind) {
  const file = resolve(import.meta.dirname, `../backend/prisma/${kind}/schema.prisma`);
  const schema = readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
  return schema.slice(schema.search(FIRST_MODEL)).split('\n');
}

const sqlite = models('sqlite');
const postgres = models('postgres');
const lines = Math.max(sqlite.length, postgres.length);
const differences = Array.from({ length: lines }, (_, i) => i).filter((i) => sqlite[i] !== postgres[i]);

if (differences.length > 0) {
  const [first] = differences;
  console.error(
    `The models in backend/prisma/sqlite and backend/prisma/postgres differ on ${differences.length} lines.`,
  );
  console.error(
    `First difference:\n  sqlite:   ${sqlite[first] ?? '(nothing)'}\n  postgres: ${postgres[first] ?? '(nothing)'}`,
  );
  process.exit(1);
}
console.log('The models in the two Prisma schemas are the same.');
