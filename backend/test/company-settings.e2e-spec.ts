import { createTestApp, TestApp } from './support/test-app';
import { api } from './support/api';
import { DANA, NOAH } from './support/sign-in';

const PATH = '/api/settings';
const NOT_SAVED = {
  companyName: null,
  address: null,
  email: null,
  phone: null,
  taxLabel: null,
  taxRate: null,
  paymentTermsDays: null,
  quotePrefix: null,
  invoicePrefix: null,
  updatedBy: null,
  updatedAt: null,
};
const LARKFIELD = {
  companyName: 'Larkfield Systems',
  address: '48 Alder Street\nNew York',
  email: 'billing@larkfield.example',
  phone: '+1 212 555 0198',
  taxLabel: 'Sales tax',
  taxRate: 8.875,
  paymentTermsDays: 30,
  quotePrefix: 'QT-',
  invoicePrefix: 'INV-',
};
const RATE_MESSAGE = 'Enter a tax rate from 0 to 100, with up to three decimal places';
const TERMS_MESSAGE = 'Enter a whole number of days from 0 to 365';
const PREFIX_MESSAGE = 'Use up to 10 letters, digits and hyphens';

describe('company settings', () => {
  let t: TestApp;
  let noahsToken: string;
  beforeAll(async () => {
    t = await createTestApp({ people: [DANA, NOAH] });
    noahsToken = await t.signIn.token(NOAH);
  });
  afterAll(() => t.close());
  beforeEach(() => t.prisma.companySettings.deleteMany());

  const read = async (token?: string) => (await api(t, token).http().get(PATH).expect(200)).body;
  const patch = (body: object, token?: string) => api(t, token).http().patch(PATH).send(body);
  const save = async (body: object, token?: string) => (await patch(body, token).expect(200)).body;

  describe('before the first save (K6)', () => {
    it('gives every value as null', async () => {
      expect(await read()).toEqual(NOT_SAVED);
    });

    it.each([
      ['left out', { phone: '555' }],
      ['null', { companyName: null }],
      ['blank', { companyName: '  ' }],
    ])('refuses a save with the company name %s', async (_, body) => {
      const res = await patch(body).expect(422);
      expect(res.body.fields).toEqual({ companyName: 'Enter the company name' });
      expect(await read()).toEqual(NOT_SAVED);
    });

    it('lets two people save at the same moment', async () => {
      await Promise.all([
        save({ companyName: 'Larkfield', phone: '555' }),
        save({ companyName: 'Larkfield', taxLabel: 'VAT' }, noahsToken),
      ]);
      expect(await read()).toMatchObject({ companyName: 'Larkfield', phone: '555', taxLabel: 'VAT' });
      expect(await t.prisma.companySettings.count()).toBe(1);
    });
  });

  it('saves every setting, the same ones for everyone (K1)', async () => {
    const saved = await save(LARKFIELD);
    expect(saved).toMatchObject(LARKFIELD);
    expect(await read(noahsToken)).toEqual(saved);
  });

  describe('each value (K2, K3, K4)', () => {
    beforeEach(() => save(LARKFIELD));

    it.each([
      ['companyName', 'x'.repeat(200)],
      ['address', 'x'.repeat(500)],
      ['phone', 'x'.repeat(50)],
      ['taxLabel', 'x'.repeat(50)],
      ['taxRate', 0],
      ['taxRate', 100],
      ['taxRate', 1.005],
      ['taxRate', null],
      ['paymentTermsDays', 0],
      ['paymentTermsDays', 365],
      ['paymentTermsDays', null],
      ['quotePrefix', 'Quote-2027'],
      ['invoicePrefix', null],
    ])('keeps %s at its limit, or not set: %p', async (field, value) => {
      await save({ [field]: value });
      expect(await read()).toMatchObject({ ...LARKFIELD, [field]: value });
    });

    it.each([
      ['companyName', null, 'Enter the company name'],
      ['companyName', 5, 'Enter the company name'],
      ['companyName', 'x'.repeat(201), 'Use up to 200 characters'],
      ['address', 'x'.repeat(501), 'Use up to 500 characters'],
      ['address', 5, 'Enter text'],
      ['email', 'billing', 'Enter a valid email address'],
      ['phone', 'x'.repeat(51), 'Use up to 50 characters'],
      ['taxLabel', 'x'.repeat(51), 'Use up to 50 characters'],
      ['taxRate', 150, RATE_MESSAGE],
      ['taxRate', 100.001, RATE_MESSAGE],
      ['taxRate', -1, RATE_MESSAGE],
      ['taxRate', 8.8755, RATE_MESSAGE],
      ['taxRate', '8.875', RATE_MESSAGE],
      ['taxRate', '', RATE_MESSAGE],
      ['paymentTermsDays', 400, TERMS_MESSAGE],
      ['paymentTermsDays', 366, TERMS_MESSAGE],
      ['paymentTermsDays', -1, TERMS_MESSAGE],
      ['paymentTermsDays', 1.5, TERMS_MESSAGE],
      ['paymentTermsDays', '30', TERMS_MESSAGE],
      ['quotePrefix', 'QUOTE-2027-', PREFIX_MESSAGE],
      ['quotePrefix', 'QT 1', PREFIX_MESSAGE],
      ['invoicePrefix', 'INV/', PREFIX_MESSAGE],
      ['invoicePrefix', 'É-', PREFIX_MESSAGE],
      ['invoicePrefix', 5, PREFIX_MESSAGE],
    ])('refuses %s as %p', async (field, value, message) => {
      const res = await patch({ [field]: value }).expect(422);
      expect(res.body.fields).toEqual({ [field]: message });
      expect(await read()).toMatchObject(LARKFIELD);
    });

    it('trims text, and saves blank text as not set', async () => {
      await save({ companyName: '  Larkfield ', address: ' ', email: '', phone: '  555 ', quotePrefix: ' Q- ' });
      expect(await read()).toMatchObject({
        companyName: 'Larkfield',
        address: null,
        email: null,
        phone: '555',
        quotePrefix: 'Q-',
      });
    });

    it('saves nothing if any value is refused', async () => {
      const res = await patch({ phone: '555', taxRate: 150, paymentTermsDays: 400 }).expect(422);
      expect(Object.keys(res.body.fields).sort()).toEqual(['paymentTermsDays', 'taxRate']);
      expect(await read()).toMatchObject(LARKFIELD);
    });
  });

  describe('two people at once (K7)', () => {
    beforeEach(() => save(LARKFIELD));

    it('keeps both changes when the settings differ', async () => {
      await Promise.all([save({ phone: '555' }), save({ taxRate: 7 }, noahsToken)]);
      expect(await read()).toMatchObject({ ...LARKFIELD, phone: '555', taxRate: 7 });
    });

    it('keeps the last change to the same one', async () => {
      await save({ taxRate: 6 });
      await save({ taxRate: 7 }, noahsToken);
      expect(await read()).toMatchObject({ ...LARKFIELD, taxRate: 7, updatedBy: { id: NOAH.id, name: 'Noah Kim' } });
    });
  });

  describe('who changed them last, and when (K5)', () => {
    it('comes from the token and the clock, whatever the request says', async () => {
      const before = Date.now();
      const claims = { updatedBy: NOAH, updatedById: NOAH.id, updatedAt: '2020-01-01T00:00:00.000Z', id: 2 };
      const saved = await save({ ...LARKFIELD, ...claims });
      expect(saved.updatedBy).toEqual({ id: DANA.id, name: DANA.name });
      expect(Date.parse(saved.updatedAt)).toBeGreaterThanOrEqual(before);
      expect(Date.parse(saved.updatedAt)).toBeLessThanOrEqual(Date.now());
    });

    it('stays the same when a request has no settings in it', async () => {
      const saved = await save(LARKFIELD);
      expect(await save({ updatedBy: NOAH }, noahsToken)).toEqual(saved);
    });

    it('shows a name changed later (U10)', async () => {
      await save(LARKFIELD);
      await api(t).http().put('/api/me').send({ name: 'Dana Cruz' }).expect(200);
      expect((await read()).updatedBy).toEqual({ id: DANA.id, name: 'Dana Cruz' });
      await api(t).http().put('/api/me').send({ name: DANA.name }).expect(200);
    });
  });
});
