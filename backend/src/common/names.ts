const collator = new Intl.Collator('en');

/** Alphabetical order. Sorted here rather than by the database, because SQLite and Postgres order letters differently. */
export const compareNames = (a: string, b: string): number => collator.compare(a, b);

export const byName = (a: { name: string }, b: { name: string }): number => compareNames(a.name, b.name);
