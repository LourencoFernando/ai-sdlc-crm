import type { Stage } from '../lib/stages';
import { request } from './client';
import type { Ref } from './common';
import type { Price } from './products';

export interface Matches<T> {
  /** How many matched, of which `results` holds the first few. */
  total: number;
  results: T[];
}

export interface SearchResults {
  organizations: Matches<Ref & { industry: string | null }>;
  contacts: Matches<Ref & { organization: Ref | null }>;
  deals: Matches<Ref & { organization: Ref; stage: Stage }>;
  products: Matches<Ref & Price>;
}

export const searchFor = (text: string) => request<SearchResults>('GET', `/search?q=${encodeURIComponent(text)}`);
