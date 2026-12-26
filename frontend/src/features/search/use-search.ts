import { useEffect, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { searchFor } from '../../api/search';

const MIN_LENGTH = 2;
const PAUSE_MS = 150;

/**
 * Searches for the text once the person pauses typing. Each text has its own answer, so a late one
 * for an earlier text is never shown (F3). `asked` is false while there's too little to search for.
 */
export function useSearch(typed: string) {
  const text = typed.trim();
  const [settled, setSettled] = useState(text);
  useEffect(() => {
    const timer = setTimeout(() => setSettled(text), PAUSE_MS);
    return () => clearTimeout(timer);
  }, [text]);

  const asked = [...text].length >= MIN_LENGTH;
  const { data, isError } = useQuery({
    queryKey: ['search', text],
    queryFn: () => searchFor(text),
    enabled: asked && text === settled,
    retry: false,
    // The box says itself that a search failed (F6), so the page behind it stays.
    meta: { ownMessage: true },
  });
  return { text, asked, results: asked ? data : undefined, failed: asked && isError };
}
