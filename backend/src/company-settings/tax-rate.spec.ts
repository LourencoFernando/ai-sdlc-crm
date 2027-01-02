import { isTaxRate, toPercent, toThousandths } from './tax-rate';

describe('tax rate (K2)', () => {
  it.each([
    [0, 0],
    [0.001, 1],
    [1.005, 1005],
    [8, 8000],
    [8.875, 8875],
    [99.999, 99_999],
    [100, 100_000],
  ])('takes %s%% and keeps it exactly', (percent, thousandths) => {
    expect(isTaxRate(percent)).toBe(true);
    expect(toThousandths(percent)).toBe(thousandths);
    expect(toPercent(thousandths)).toBe(percent);
  });

  it('keeps every rate there can be', () => {
    const lost = Array.from({ length: 100_001 }, (_, i) => i).filter(
      (i) => !isTaxRate(toPercent(i)) || toThousandths(toPercent(i)) !== i,
    );
    expect(lost).toEqual([]);
  });

  it.each([-1, -0.001, 100.001, 150, 8.8755, 0.0001, NaN, Infinity, '8.875', null, undefined])(
    'refuses %p',
    (value) => {
      expect(isTaxRate(value)).toBe(false);
    },
  );
});
