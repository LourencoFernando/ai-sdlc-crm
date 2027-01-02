import { nameKey } from './names';

describe('the name two records are compared by (R2)', () => {
  it.each([
    ['capitals', 'SUPPORT Plan', 'support plan'],
    ['accented capitals', 'FORMAÇÃO', 'formação'],
    ['an accent stored as a character of its own', 'Cafe\u0301', 'café'],
    ['spaces at either end', '  Consulting ', 'consulting'],
  ])('ignores %s', (_, name, key) => {
    expect(nameKey(name)).toBe(key);
  });

  it('tells an accented letter from a plain one', () => {
    expect(nameKey('Café')).not.toBe(nameKey('Cafe'));
  });
});
