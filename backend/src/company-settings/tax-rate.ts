/** The tax rate is a percentage to people and the API, and a whole number of thousandths in the database (K2). */

const MAX_PERCENT = 100;

export const toThousandths = (percent: number): number => Math.round(percent * 1000);
export const toPercent = (thousandths: number): number => thousandths / 1000;

/** From 0 to 100 with up to three decimal places. Converting back gives the same number only if nothing was lost. */
export function isTaxRate(value: unknown): value is number {
  return typeof value === 'number' && value >= 0 && value <= MAX_PERCENT && toPercent(toThousandths(value)) === value;
}
