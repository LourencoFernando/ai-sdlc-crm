import { nameKey } from '../common/names';
import { UNITS } from '../products/units';
import { SAMPLE_PRODUCTS } from './sample-products';

describe('the sample products (S6)', () => {
  it('are 13, two of them archived', () => {
    expect(SAMPLE_PRODUCTS).toHaveLength(13);
    expect(SAMPLE_PRODUCTS.filter((p) => p.archived)).toHaveLength(2);
  });

  it('never use a name twice (R2)', () => {
    expect(new Set(SAMPLE_PRODUCTS.map((p) => nameKey(p.name))).size).toBe(13);
  });

  it('each have a description, a unit from the list and a price in whole cents', () => {
    for (const { description, unit, unitPriceCents } of SAMPLE_PRODUCTS) {
      expect(description).not.toBe('');
      expect(UNITS).toContain(unit);
      expect(Number.isInteger(unitPriceCents)).toBe(true);
      expect(unitPriceCents).toBeGreaterThan(0);
      expect(unitPriceCents).toBeLessThan(1_000_000);
    }
  });

  it('use several units, and some prices have cents', () => {
    expect(new Set(SAMPLE_PRODUCTS.map((p) => p.unit)).size).toBeGreaterThanOrEqual(5);
    expect(SAMPLE_PRODUCTS.some((p) => p.unitPriceCents % 100 !== 0)).toBe(true);
  });
});
