import { request } from './client';
import type { PersonRef } from './common';

/** The settings a person can change. Null means not set (K3). */
export interface CompanySettingsValues {
  companyName: string | null;
  address: string | null;
  email: string | null;
  phone: string | null;
  taxLabel: string | null;
  /** A percentage, such as 8.875. */
  taxRate: number | null;
  paymentTermsDays: number | null;
  quotePrefix: string | null;
  invoicePrefix: string | null;
}

export interface CompanySettings extends CompanySettingsValues {
  /** Null until the first save. */
  updatedBy: PersonRef | null;
  updatedAt: string | null;
}

export const companySettings = {
  get: () => request<CompanySettings>('GET', '/settings'),
  /** Settings left out of `changes` stay as they are (K7). */
  save: (changes: Partial<CompanySettingsValues>) => request<CompanySettings>('PATCH', '/settings', changes),
};

export const companySettingsKey = ['company-settings'] as const;
