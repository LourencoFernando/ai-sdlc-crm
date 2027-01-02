import type { CompanySettings } from '../api/company-settings';

export const larkfield: CompanySettings = {
  companyName: 'Larkfield Systems',
  address: '48 Alder Street\nNew York',
  email: 'billing@larkfield.example',
  phone: '+1 212 555 0198',
  taxLabel: 'Sales tax',
  taxRate: 8.875,
  paymentTermsDays: 30,
  quotePrefix: 'QT-',
  invoicePrefix: 'INV-',
  updatedBy: { id: 'noah', name: 'Noah Kim' },
  // No zone, so it's this time of day wherever the tests run.
  updatedAt: '2027-01-02T15:45:00',
};

/** What the backend gives before the first save. */
export const notSaved = Object.fromEntries(
  Object.keys(larkfield).map((field) => [field, null]),
) as unknown as CompanySettings;
