import { byName } from '../common/names';

export const MIN_SEARCH_LENGTH = 2;
export const MAX_RESULTS = 5;

export interface Matches<T> {
  /** How many matched, of which `results` holds the first few. */
  total: number;
  results: T[];
}

/** Ignores case, accented letters included, and whether an accent is stored as one character or two (F2). */
const normalize = (text: string): string => text.normalize('NFC').toLowerCase();

/** Null when there's too little to search for (F3). */
export function searchText(typed: unknown): string | null {
  if (typeof typed !== 'string') return null;
  const text = normalize(typed.trim());
  return [...text].length < MIN_SEARCH_LENGTH ? null : text;
}

/** The records whose name contains `text`, which comes from `searchText`: names that start with it first (F4). */
export function search<T extends { name: string }>(records: T[], text: string): Matches<T> {
  const starting: T[] = [];
  const others: T[] = [];
  for (const record of records) {
    const at = normalize(record.name).indexOf(text);
    if (at === 0) starting.push(record);
    else if (at > 0) others.push(record);
  }
  const matches = [...starting.sort(byName), ...others.sort(byName)];
  return { total: matches.length, results: matches.slice(0, MAX_RESULTS) };
}
