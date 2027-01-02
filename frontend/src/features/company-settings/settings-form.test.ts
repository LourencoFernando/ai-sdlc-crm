import { describe, expect, it } from 'vitest';
import { larkfield, notSaved } from '../../test/company-settings';
import { settingsSchema, toChanges, toText, type SettingsField } from './settings-form';

const text = toText(larkfield);
const messageFor = (field: SettingsField, value: string) =>
  settingsSchema.safeParse({ ...text, [field]: value }).error?.issues[0].message;

const RATE_MESSAGE = 'Enter a tax rate from 0 to 100, with up to three decimal places';
const TERMS_MESSAGE = 'Enter a whole number of days from 0 to 365';
const PREFIX_MESSAGE = 'Use up to 10 letters, digits and hyphens';

describe('the settings as text', () => {
  it('shows what is saved, with blank for not set and 0 for zero (K3)', () => {
    expect(text).toMatchObject({ companyName: 'Larkfield Systems', taxRate: '8.875', paymentTermsDays: '30' });
    expect(new Set(Object.values(toText(notSaved)))).toEqual(new Set(['']));
    expect(toText({ ...larkfield, taxRate: 0, paymentTermsDays: 0 })).toMatchObject({
      taxRate: '0',
      paymentTermsDays: '0',
    });
  });
});

describe('the checks (K2)', () => {
  it.each<[SettingsField, string]>([
    ['companyName', 'x'.repeat(200)],
    ['address', 'x'.repeat(500)],
    ['email', ' billing@larkfield.example '],
    ['phone', ''],
    ['taxRate', ''],
    ['taxRate', '0'],
    ['taxRate', '.5'],
    ['taxRate', ' 8.875 '],
    ['taxRate', '100.000'],
    ['paymentTermsDays', ''],
    ['paymentTermsDays', '0'],
    ['paymentTermsDays', '365'],
    ['quotePrefix', 'Quote-2027'],
    ['invoicePrefix', ''],
  ])('take %s as "%s"', (field, value) => {
    expect(messageFor(field, value)).toBeUndefined();
  });

  it.each<[SettingsField, string, string]>([
    ['companyName', '  ', 'Enter the company name'],
    ['companyName', 'x'.repeat(201), 'Use up to 200 characters'],
    ['address', 'x'.repeat(501), 'Use up to 500 characters'],
    ['email', 'billing', 'Enter a valid email address'],
    ['phone', 'x'.repeat(51), 'Use up to 50 characters'],
    ['taxLabel', 'x'.repeat(51), 'Use up to 50 characters'],
    ['taxRate', '150', RATE_MESSAGE],
    ['taxRate', '100.001', RATE_MESSAGE],
    ['taxRate', '-1', RATE_MESSAGE],
    ['taxRate', '8.8755', RATE_MESSAGE],
    ['taxRate', '8,875', RATE_MESSAGE],
    ['taxRate', '8%', RATE_MESSAGE],
    ['taxRate', '1e1', RATE_MESSAGE],
    ['paymentTermsDays', '400', TERMS_MESSAGE],
    ['paymentTermsDays', '-1', TERMS_MESSAGE],
    ['paymentTermsDays', '1.5', TERMS_MESSAGE],
    ['paymentTermsDays', 'thirty', TERMS_MESSAGE],
    ['quotePrefix', 'QUOTE-2027-', PREFIX_MESSAGE],
    ['quotePrefix', 'QT 1', PREFIX_MESSAGE],
    ['invoicePrefix', 'INV/', PREFIX_MESSAGE],
  ])('refuse %s as "%s"', (field, value, message) => {
    expect(messageFor(field, value)).toBe(message);
  });
});

describe('the changes to send (K7)', () => {
  it('leave out what the person did not change', () => {
    expect(toChanges({ ...text, phone: ' 555 ' }, { phone: true, email: false })).toEqual({ phone: '555' });
  });

  it('keep blank and zero apart (K3)', () => {
    const numbers = { taxRate: true, paymentTermsDays: true };
    expect(toChanges({ ...text, taxRate: ' ', paymentTermsDays: '' }, numbers)).toEqual({
      taxRate: null,
      paymentTermsDays: null,
    });
    expect(toChanges({ ...text, taxRate: '0', paymentTermsDays: '0' }, numbers)).toEqual({
      taxRate: 0,
      paymentTermsDays: 0,
    });
  });
});
