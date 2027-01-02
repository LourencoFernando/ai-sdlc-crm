import { describe, expect, it } from 'vitest';
import { formatPrice, parsePrice, priceToType } from './prices';

describe('showing a price (G7, R3)', () => {
  it.each([
    [0, 'USD 0.00'],
    [5, 'USD 0.05'],
    [4_950, 'USD 49.50'],
    [120_000, 'USD 1,200.00'],
    [1_000_000_000, 'USD 10,000,000.00'],
  ])('shows %i cents as %s', (cents, text) => {
    expect(formatPrice(cents)).toBe(text);
  });
});

describe('reading a typed price (R3)', () => {
  it.each([
    ['49.5', 4_950],
    ['49.50', 4_950],
    ['49', 4_900],
    ['0', 0],
    ['1.15', 115],
    ['1,200.00', 120_000],
    [' USD 1,200 ', 120_000],
    ['$49.50', 4_950],
    ['10,000,000.00', 1_000_000_000],
  ])('reads %s as %i cents', (typed, cents) => {
    expect(parsePrice(typed)).toBe(cents);
  });

  it.each(['', ' ', 'free', '49,50', '1,20,000', '1.005', '49.', '-1', '1e3', '10000000.01'])(
    'refuses "%s"',
    (typed) => {
      expect(parsePrice(typed)).toBeNull();
    },
  );

  it('reads back every price it gives the form to edit', () => {
    for (const cents of [0, 5, 115, 4_950, 999_999_999]) expect(parsePrice(priceToType(cents))).toBe(cents);
  });
});
