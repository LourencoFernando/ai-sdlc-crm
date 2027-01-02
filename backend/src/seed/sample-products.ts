import type { Unit } from '../products/units';

export interface SampleProduct {
  name: string;
  description: string;
  unitPriceCents: number;
  unit: Unit;
  archived?: boolean;
}

/** What a business with the sample deals would sell (S6). */
export const SAMPLE_PRODUCTS: SampleProduct[] = [
  {
    name: 'Analytics license',
    description: 'Dashboards, scheduled reports and data exports for one person.',
    unitPriceCents: 4_950,
    unit: 'user_month',
  },
  {
    name: 'Client portal license',
    description: 'Lets one member of staff share files, messages and invoices with clients.',
    unitPriceCents: 29_900,
    unit: 'user_year',
  },
  {
    name: 'Shift planning license',
    description: 'Rotas, time off and timesheets for one person, with the phone app included.',
    unitPriceCents: 1_275,
    unit: 'user_month',
  },
  {
    name: 'Standard support plan',
    description: 'Help by email and phone on working days, with an answer within eight hours.',
    unitPriceCents: 240_000,
    unit: 'year',
  },
  {
    name: 'Enterprise support plan',
    description: 'Help at any hour, an answer within one hour, and a named support engineer.',
    unitPriceCents: 960_000,
    unit: 'year',
  },
  {
    name: 'API access',
    description: 'Up to one million calls a month, with a test environment.',
    unitPriceCents: 34_999,
    unit: 'month',
  },
  {
    name: 'On-site training day',
    description: 'One trainer at your office for up to 12 people. Travel is charged separately.',
    unitPriceCents: 145_000,
    unit: 'day',
  },
  {
    name: 'Online training session',
    description: 'A live session for up to 20 people, recorded so others can watch it later.',
    unitPriceCents: 39_500,
    unit: 'each',
  },
  {
    name: 'Consulting',
    description: 'Advice on setup, reporting and integrations from a senior consultant.',
    unitPriceCents: 18_500,
    unit: 'hour',
  },
  {
    name: 'Data migration',
    description: 'Moves records from one existing system, with a trial run and a check afterwards.',
    unitPriceCents: 650_000,
    unit: 'each',
  },
  {
    name: 'Fleet tracking unit',
    description: 'A GPS tracker for one vehicle, with its fitting kit and a two-year warranty.',
    unitPriceCents: 12_999,
    unit: 'each',
  },
  {
    name: 'Starter license',
    description: 'The earlier entry license, replaced by the Analytics license.',
    unitPriceCents: 1_900,
    unit: 'user_month',
    archived: true,
  },
  {
    name: 'Printed user guide',
    description: 'A bound copy of the user guide. The guide is now online only.',
    unitPriceCents: 3_450,
    unit: 'each',
    archived: true,
  },
];
