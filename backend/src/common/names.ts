const collator = new Intl.Collator('en');

/** Alphabetical order. Sorted here rather than by the database, because SQLite and Postgres order letters differently. */
export const compareNames = (a: string, b: string): number => collator.compare(a, b);

export const byName = (a: { name: string }, b: { name: string }): number => compareNames(a.name, b.name);

/**
 * A name as it's compared: ignores case, accented letters included, spaces at either end, and whether an
 * accent is stored as one character or two. Worked out here because SQLite and Postgres compare letters differently.
 */
export const nameKey = (name: string): string => name.trim().normalize('NFC').toLowerCase();
