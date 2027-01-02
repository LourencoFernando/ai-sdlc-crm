/** The highest price the backend takes: USD 10,000,000.00 (R1). */
export const MAX_PRICE_CENTS = 1_000_000_000;

const price = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', currencyDisplay: 'code' });

/** `USD 49.50`: always dollars and cents, with the currency (G7). */
export const formatPrice = (cents: number): string => price.format(cents / 100).replace(/\s/g, ' ');

/** Commas only between thousands, so 49,50 is refused rather than read as 4950. */
const TYPED_PRICE = /^(\d+|\d{1,3}(?:,\d{3})+)(?:\.(\d{1,2}))?$/;

/**
 * The cents in a price typed in dollars, or null when it isn't one the backend takes (R3).
 * Read from the digits, because multiplying decimals goes wrong: 1.15 * 100 is 114.99999999999999.
 */
export function parsePrice(typed: string): number | null {
  const match = TYPED_PRICE.exec(typed.replace(/\s/g, '').replace(/^(USD|\$)/i, ''));
  if (!match) return null;
  const [, dollars, cents = ''] = match;
  const total = Number(dollars.replaceAll(',', '') + cents.padEnd(2, '0'));
  return total <= MAX_PRICE_CENTS ? total : null;
}

/** A saved price as the form shows it for editing: `1200.00`. */
export const priceToType = (cents: number): string => (cents / 100).toFixed(2);
