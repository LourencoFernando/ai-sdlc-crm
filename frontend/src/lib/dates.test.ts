import { describe, expect, it } from 'vitest';
import { addDays, todayLocal } from './dates';

describe('dates', () => {
  it('handles month and year ends', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDays('2027-03-01', -1)).toBe('2027-02-28');
  });

  it('reads today from the local clock', () => {
    expect(todayLocal(new Date(2026, 10, 20, 23, 59))).toBe('2026-11-20');
  });
});
