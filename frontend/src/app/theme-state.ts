import { createContext, useContext } from 'react';

export type Theme = 'light' | 'dark';
/** System follows the device, and changes with it while the app is open (G11). */
export type ThemeChoice = Theme | 'system';

/** The inline script in index.html reads this same key before the first paint, so keep the two in step. */
const KEY = 'accountable.theme';

/** The choice, remembered per browser. Storage can be missing or throw; then it's light and isn't remembered. */
export function readTheme(): ThemeChoice {
  try {
    const saved = window.localStorage.getItem(KEY);
    return saved === 'dark' || saved === 'system' ? saved : 'light';
  } catch {
    return 'light';
  }
}

export function writeTheme(choice: ThemeChoice): void {
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // Not remembered, but the choice still works for this visit.
  }
}

const device = () => window.matchMedia?.('(prefers-color-scheme: dark)');

/** The tokens in tokens.css switch on this attribute, and portals inherit it because it sits on <html>. */
export function applyTheme(choice: ThemeChoice): void {
  const system = device()?.matches ? 'dark' : 'light';
  document.documentElement.dataset.theme = choice === 'system' ? system : choice;
}

/** Calls back whenever the device switches between light and dark. */
export function onDeviceChange(callback: () => void): () => void {
  const query = device();
  query?.addEventListener('change', callback);
  return () => query?.removeEventListener('change', callback);
}

export const ThemeContext = createContext<[ThemeChoice, (choice: ThemeChoice) => void]>(['light', () => {}]);

export const useTheme = () => useContext(ThemeContext);
