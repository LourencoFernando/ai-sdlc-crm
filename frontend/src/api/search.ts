import type { Stage } from '../lib/stages';
import { request } from './client';
import type { Ref } from './common';

export interface Matches<T> {
  /** How many matched, of which `results` holds the first few. */
  total: number;
  results: T[];
}

export interface SearchResults {
  organizations: Matches<Ref & { industry: string | null }>;
  contacts: Matches<Ref & { organization: Ref | null }>;
  deals: Matches<Ref & { organization: Ref; stage: Stage }>;
}

export const searchFor = (text: string) => request<SearchResults>('GET', `/search?q=${encodeURIComponent(text)}`);
