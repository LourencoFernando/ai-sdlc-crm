import { z } from 'zod';
import type { CompanySettings, CompanySettingsValues } from '../../api/company-settings';
import { emptyToNull } from '../../lib/form-errors';

/** In the order they are on the page. */
export const SETTINGS_FIELDS = [
  'companyName',
  'address',
  'email',
  'phone',
  'taxLabel',
  'taxRate',
  'paymentTermsDays',
  'quotePrefix',
  'invoicePrefix',
] as const;
export type SettingsField = (typeof SETTINGS_FIELDS)[number];

const PERCENT = /^(\d+(\.\d{1,3})?|\.\d{1,3})$/;
const WHOLE_NUMBER = /^\d+$/;
const PREFIX = /^[A-Za-z0-9-]{1,10}$/;

const upTo = (length: number) => z.string().trim().max(length, `Use up to ${length} characters`);

/** Blank is always fine: it means not set (K3). */
const blankOr = (isValid: (text: string) => boolean, message: string) =>
  z
    .string()
    .trim()
    .refine((text) => text === '' || isValid(text), message);

const prefix = blankOr((text) => PREFIX.test(text), 'Use up to 10 letters, digits and hyphens');

/** The same rules and messages as the backend's (K2). Numbers stay text, so blank is never mistaken for 0. */
export const settingsSchema = z.object({
  companyName: upTo(200).min(1, 'Enter the company name'),
  address: upTo(500),
  email: blankOr((text) => z.email().safeParse(text).success, 'Enter a valid email address'),
  phone: upTo(50),
  taxLabel: upTo(50),
  taxRate: blankOr(
    (text) => PERCENT.test(text) && Number(text) <= 100,
    'Enter a tax rate from 0 to 100, with up to three decimal places',
  ),
  paymentTermsDays: blankOr(
    (text) => WHOLE_NUMBER.test(text) && Number(text) <= 365,
    'Enter a whole number of days from 0 to 365',
  ),
  quotePrefix: prefix,
  invoicePrefix: prefix,
});
export type SettingsText = Record<SettingsField, string>;

export function toText(settings: CompanySettings): SettingsText {
  return Object.fromEntries(SETTINGS_FIELDS.map((field) => [field, String(settings[field] ?? '')])) as SettingsText;
}

/** Only the changed settings, so a save leaves the others as someone else may have set them (K7). */
export function toChanges(
  text: SettingsText,
  changed: Partial<Record<SettingsField, boolean>>,
): Partial<CompanySettingsValues> {
  return Object.fromEntries(SETTINGS_FIELDS.filter((field) => changed[field]).map((f) => [f, toValue(f, text[f])]));
}

function toValue(field: SettingsField, text: string): string | number | null {
  const value = emptyToNull(text);
  const isNumber = field === 'taxRate' || field === 'paymentTermsDays';
  return isNumber && value !== null ? Number(value) : value;
}
