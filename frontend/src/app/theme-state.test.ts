import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { applyTheme, readTheme, useTheme, writeTheme } from './theme-state';
import { ThemeProvider } from './ThemeProvider';

/** A device whose light or dark setting the test can change. */
function stubDevice(dark: boolean) {
  const listeners = new Set<() => void>();
  const query = {
    matches: dark,
    addEventListener: (_: string, l: () => void) => listeners.add(l),
    removeEventListener: (_: string, l: () => void) => listeners.delete(l),
  };
  vi.stubGlobal('matchMedia', () => query);
  return {
    listeners,
    change(next: boolean) {
      query.matches = next;
      act(() => listeners.forEach((l) => l()));
    },
  };
}
const mode = () => document.documentElement.dataset.theme;
const useThemeInApp = () => renderHook(useTheme, { wrapper: ThemeProvider }).result;

describe('theme (G11, U12)', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    localStorage.clear();
    delete document.documentElement.dataset.theme;
  });

  it('is light when nothing is saved, or something unknown is', () => {
    expect(readTheme()).toBe('light');
    localStorage.setItem('accountable.theme', 'purple');
    expect(readTheme()).toBe('light');
  });

  it.each(['light', 'dark', 'system'] as const)('remembers %s', (choice) => {
    writeTheme(choice);
    expect(readTheme()).toBe(choice);
  });

  it('keeps a choice made with the earlier Dark mode switch', () => {
    localStorage.setItem('accountable.theme', 'dark');
    expect(useThemeInApp().current[0]).toBe('dark');
    expect(mode()).toBe('dark');
  });

  it('applies and saves a choice at once', () => {
    const theme = useThemeInApp();
    act(() => theme.current[1]('dark'));
    expect([theme.current[0], mode(), readTheme()]).toEqual(['dark', 'dark', 'dark']);
    act(() => theme.current[1]('light'));
    expect([theme.current[0], mode(), readTheme()]).toEqual(['light', 'light', 'light']);
  });

  it('follows the device with System, and stops with another choice', () => {
    const device = stubDevice(true);
    const theme = useThemeInApp();
    expect(mode()).toBe('light');

    act(() => theme.current[1]('system'));
    expect(mode()).toBe('dark');
    device.change(false);
    expect(mode()).toBe('light');
    device.change(true);
    expect(mode()).toBe('dark');

    act(() => theme.current[1]('light'));
    expect(device.listeners.size).toBe(0);
    expect(mode()).toBe('light');
  });

  it('is light with System on a browser that cannot say what the device uses', () => {
    applyTheme('system');
    expect(mode()).toBe('light');
  });

  it('is light when storage throws, and choosing still works', () => {
    for (const method of ['getItem', 'setItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('blocked');
      });
    }
    const theme = useThemeInApp();
    expect(theme.current[0]).toBe('light');
    act(() => theme.current[1]('dark'));
    expect([theme.current[0], mode()]).toEqual(['dark', 'dark']);
  });
});
