import { createTestApp, TestApp } from './support/test-app';
import { api } from './support/api';

describe('search (F1–F4)', () => {
  let t: TestApp;
  beforeAll(async () => {
    t = await createTestApp();
    const a = api(t);
    const acme = await a.org({ name: 'Acme' });
    const cafe = await a.org({ name: 'Café Ótimo', industry: null });
    await a.contact({ organizationId: acme.id, email: 'findme@acme.example' });
    await a.contact({ firstName: 'Rey', lastName: 'Marsh' });
    await a.deal(acme.id, { name: '100% renewal' });
    for (let i = 1; i <= 7; i++) await a.deal(cafe.id, { name: `Supply ${i}`, stage: 'won' });
    await a.product({ name: 'Training day', description: 'With a handbook', unitPriceCents: 145_000, unit: 'day' });
    const old = await a.product({ name: 'Training video' });
    await a.http().patch(`/api/products/${old.id}`).send({ archived: true }).expect(200);
  });
  afterAll(() => t.close());
  const find = async (query: string) => (await api(t).http().get(`/api/search${query}`).expect(200)).body;
  const none = { total: 0, results: [] };

  it('finds each kind of record, with what its second line shows', async () => {
    const body = await find('?q=ac');
    expect(body.organizations).toEqual({
      total: 1,
      results: [{ id: expect.any(Number), name: 'Acme', industry: 'Software' }],
    });
    expect((await find('?q=renewal')).deals.results).toEqual([
      {
        id: expect.any(Number),
        name: '100% renewal',
        stage: 'new',
        organization: { id: expect.any(Number), name: 'Acme' },
      },
    ]);
  });

  it('finds a contact by part of the full name, first names that start with it first', async () => {
    expect((await find('?q=dana%20rey')).contacts.results).toEqual([
      { id: expect.any(Number), name: 'Dana Reyes', organization: { id: expect.any(Number), name: 'Acme' } },
    ]);
    const { results } = (await find('?q=rey')).contacts;
    expect(results.map((r: { name: string }) => r.name)).toEqual(['Rey Marsh', 'Dana Reyes']);
    expect(results[0].organization).toBeNull();
  });

  it('ignores case and accents in case, and takes % as typed', async () => {
    expect((await find(`?q=${encodeURIComponent('ÓTIMO')}`)).organizations.total).toBe(1);
    expect((await find('?q=0%25')).deals.total).toBe(1);
    expect((await find('?q=%25%25')).deals.total).toBe(0);
  });

  it('gives five of a longer list and the total', async () => {
    const { deals } = await find('?q=supply');
    expect(deals.total).toBe(7);
    expect(deals.results).toHaveLength(5);
  });

  it('finds an active product with its price and unit, and not an archived one (R5)', async () => {
    expect((await find('?q=TRAIN')).products).toEqual({
      total: 1,
      results: [{ id: expect.any(Number), name: 'Training day', unitPriceCents: 145_000, unit: 'day' }],
    });
    expect((await find('?q=handbook')).products).toEqual(none);
  });

  it("doesn't match emails", async () => {
    expect((await find('?q=findme')).contacts).toEqual(none);
  });

  it.each(['', '?q=', '?q=a', '?q=ac&q=me', '?q[a]=acme'])('finds nothing for "%s"', async (query) => {
    expect(await find(query)).toEqual({ organizations: none, contacts: none, deals: none, products: none });
  });
});
