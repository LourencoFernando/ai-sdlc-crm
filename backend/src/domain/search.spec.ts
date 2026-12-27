import { byLastName } from './names';
import { search, searchText } from './search';

const named = (...names: string[]) => names.map((name) => ({ name }));
const find = (typed: string, ...names: string[]) =>
  search(named(...names), searchText(typed)!).results.map((r) => r.name);

describe('what is searched for (F2, F3)', () => {
  it('drops the spaces at either end and the case', () => {
    expect(searchText('  ACME ')).toBe('acme');
  });
  it.each(['', ' ', 'a', ' a ', undefined, ['ac', 'me'], { a: 1 }])('is nothing for %j', (typed) => {
    expect(searchText(typed)).toBeNull();
  });
});

describe('searching names (F1, F2, F4)', () => {
  it('matches part of a name in any case', () => {
    expect(find('NIFER', 'Conifer Works', 'Acme')).toEqual(['Conifer Works']);
  });

  it('ignores the case of accented letters, however they are stored', () => {
    expect(find('ÉCLAIR', 'Café éclair')).toEqual(['Café éclair']);
    expect(find('caf\u00e9', 'Cafe\u0301 Rio')).toEqual(['Cafe\u0301 Rio']);
  });

  it('takes % and _ as typed', () => {
    expect(find('0%', '100% Cotton', '100 Days')).toEqual(['100% Cotton']);
    expect(find('a_b', 'a_b', 'axb')).toEqual(['a_b']);
  });

  it('puts names that start with the text first, each part in alphabetical order', () => {
    expect(find('ac', 'Pacific', 'acorn', 'Blackbird', 'Acme', 'Zed')).toEqual([
      'Acme',
      'acorn',
      'Blackbird',
      'Pacific',
    ]);
  });

  it('gives the first five and how many matched', () => {
    const { total, results } = search(
      named('a7', 'a6', 'a5', 'a4', 'a3', 'a2', 'a1').map((r) => ({ name: `x${r.name}` })),
      'xa',
    );
    expect(total).toBe(7);
    expect(results.map((r) => r.name)).toEqual(['xa1', 'xa2', 'xa3', 'xa4', 'xa5']);
  });

  it('gives nothing when nothing matches', () => {
    expect(search(named('Acme'), 'zz')).toEqual({ total: 0, results: [] });
  });
});

it('contacts sort by last name then first name, whatever the case or accents', () => {
  const people = ['zoe Adams', 'Ana Ébano', 'Bo Eaton', 'Al adams'].map((n) => {
    const [firstName, lastName] = n.split(' ');
    return { firstName, lastName };
  });
  expect(people.sort(byLastName).map((p) => p.firstName)).toEqual(['Al', 'zoe', 'Bo', 'Ana']);
});
