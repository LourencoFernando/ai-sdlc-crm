import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { applyTheme, onDeviceChange, readTheme, ThemeContext, writeTheme, type ThemeChoice } from './theme-state';

/** Holds the theme choice. It sits outside signing in, so those screens follow it too. */
export function ThemeProvider({ children }: { children: ReactNode }) {
  const [choice, setChoice] = useState(readTheme);

  useEffect(() => {
    applyTheme(choice);
    return choice === 'system' ? onDeviceChange(() => applyTheme(choice)) : undefined;
  }, [choice]);

  const value = useMemo<[ThemeChoice, (next: ThemeChoice) => void]>(
    () => [
      choice,
      (next) => {
        writeTheme(next);
        setChoice(next);
      },
    ],
    [choice],
  );
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
