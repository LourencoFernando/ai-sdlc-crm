import { UNITS } from '../src/products/units';
import { api } from './support/api';
import { createTestApp, TestApp } from './support/test-app';

describe('products', () => {
  let t: TestApp;
  let a: ReturnType<typeof api>;
  beforeEach(async () => {
    t = await createTestApp();
    a = api(t);
  });
  afterEach(() => t.close());
  const post = (body: object) => a.http().post('/api/products').send(body);
  const patch = (id: number, body: object) => a.http().patch(`/api/products/${id}`).send(body);
  const read = async (path = '') => (await a.http().get(`/api/products${path}`).expect(200)).body;
  const valid = { name: 'Support plan', unitPriceCents: 4_950, unit: 'user_month' };

  it('are added active, with what the page shows and nothing internal (R1, R4)', async () => {
    const res = await post({ ...valid, name: '  Support plan ', description: '  Help by phone ', archived: true });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({
      id: expect.any(Number),
      name: 'Support plan',
      description: 'Help by phone',
      unitPriceCents: 4_950,
      unit: 'user_month',
      archived: false,
      addedBy: expect.any(Object),
      updatedBy: expect.any(Object),
      createdAt: expect.any(String),
      updatedAt: expect.any(String),
    });
    expect(await read(`/${res.body.id}`)).toEqual(res.body);
    expect(await read()).toEqual([res.body]);
  });

  it('are listed by name, archived ones included (R5, R6)', async () => {
    await a.product({ name: 'training' });
    const { id } = await a.product({ name: 'Consulting' });
    await a.product({ name: 'API access' });
    await patch(id, { archived: true }).expect(200);
    const list: { name: string; archived: boolean }[] = await read();
    expect(list.map((p) => [p.name, p.archived])).toEqual([
      ['API access', false],
      ['Consulting', true],
      ['training', false],
    ]);
  });

  it('change only in what an edit sends', async () => {
    const product = await a.product({ description: 'Help by phone' });
    const res = await patch(product.id, { unitPriceCents: 100, description: '' }).expect(200);
    expect(res.body).toMatchObject({ name: product.name, unit: product.unit, unitPriceCents: 100, description: null });
  });

  it("aren't found under an id that doesn't exist", async () => {
    await a.http().get('/api/products/99').expect(404);
    await patch(99, { name: 'Nothing' }).expect(404);
  });

  describe('names (R1, R2)', () => {
    it.each([undefined, null, '', '   ', 7])('refuses %j', async (name) => {
      const res = await post({ ...valid, name }).expect(422);
      expect(res.body.fields).toEqual({ name: 'Enter a name' });
    });

    it('takes up to 200 characters', async () => {
      await post({ ...valid, name: 'a'.repeat(200) }).expect(201);
      const res = await post({ ...valid, name: 'b'.repeat(201) }).expect(422);
      expect(res.body.fields).toEqual({ name: 'Use 200 characters or fewer' });
    });

    it.each([
      [false, 'Already used by another product'],
      [true, 'Already used by an archived product'],
    ])('refuses one in use in other capitals, when archived is %s', async (archived, message) => {
      const { id } = await a.product({ name: 'Formação' });
      await patch(id, { archived }).expect(200);
      const other = await a.product({ name: 'Other' });
      for (const res of [await post({ ...valid, name: ' FORMAÇÃO' }), await patch(other.id, { name: 'formação' })]) {
        expect(res.status).toBe(409);
        expect(res.body).toEqual({ detail: message, fields: { name: message } });
      }
      expect(await read()).toHaveLength(2);
    });

    it('lets a product keep its own, or change only its capitals', async () => {
      const { id } = await a.product({ name: 'API access' });
      await patch(id, { name: 'API access', unitPriceCents: 1 }).expect(200);
      expect((await patch(id, { name: 'API Access' }).expect(200)).body.name).toBe('API Access');
      await patch(id, { name: 'Calls' }).expect(200);
      await a.product({ name: 'API access' });
    });

    it('saves only one of two sent at the same moment', async () => {
      // Holds each save's first look for the name until both have looked, so both find it free.
      const { findUnique } = t.prisma.product;
      let looks = 0;
      let bothLooked = () => {};
      const both = new Promise<void>((resolve) => (bothLooked = resolve));
      jest.spyOn(t.prisma.product, 'findUnique').mockImplementation((async (args: never) => {
        const found = await findUnique.call(t.prisma.product, args);
        if (++looks === 2) bothLooked();
        await both;
        return found;
      }) as never);

      const results = await Promise.all([post(valid), post({ ...valid, name: 'SUPPORT PLAN' })]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(results.find((r) => r.status === 409)!.body.fields).toEqual({ name: 'Already used by another product' });
      jest.restoreAllMocks();
      expect(await read()).toHaveLength(1);
    });
  });

  it.each([0, 1, 1_000_000_000])('take a price of %i cents (R1)', async (unitPriceCents) => {
    expect((await post({ ...valid, unitPriceCents }).expect(201)).body.unitPriceCents).toBe(unitPriceCents);
  });

  it.each([-1, 49.5, '4950', null, undefined, 1_000_000_001])('refuse a price of %j (R1, R3)', async (price) => {
    const res = await post({ ...valid, unitPriceCents: price }).expect(422);
    expect(res.body.fields).toEqual({ unitPriceCents: 'Enter a price from USD 0.00 to USD 10,000,000.00' });
  });

  it('take every unit on the list and no other (R8)', async () => {
    const { id } = await a.product();
    for (const unit of UNITS) expect((await patch(id, { unit }).expect(200)).body.unit).toBe(unit);
    for (const unit of ['week', 'Each', '', null]) {
      const res = await patch(id, { unit }).expect(422);
      expect(res.body.fields).toEqual({ unit: 'Choose a unit from the list' });
    }
  });

  it('are archived and restored with everything else as it was, and editing restores nothing (R4, R5)', async () => {
    const product = await a.product({ description: 'Help by phone' });
    const same = { ...product, updatedAt: expect.any(String) };
    expect((await patch(product.id, { archived: true }).expect(200)).body).toEqual({ ...same, archived: true });
    expect((await patch(product.id, { unitPriceCents: 5 }).expect(200)).body.archived).toBe(true);
    await patch(product.id, { unitPriceCents: product.unitPriceCents }).expect(200);
    expect((await patch(product.id, { archived: false }).expect(200)).body).toEqual(same);
    await patch(product.id, { archived: null }).expect(422);
  });

  it("can't be deleted (R4)", async () => {
    const { id } = await a.product();
    await a.http().delete(`/api/products/${id}`).expect(404);
    await read(`/${id}`);
  });
});
