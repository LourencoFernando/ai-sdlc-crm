import type { Product } from '../api/products';
import type { Contact, Meta, OrganizationRow } from '../api/types';

export const meta: Meta = {
  stages: [
    { key: 'new', label: 'New', probability: 10 },
    { key: 'qualified', label: 'Qualified', probability: 25 },
    { key: 'proposal', label: 'Proposal', probability: 50 },
    { key: 'negotiation', label: 'Negotiation', probability: 75 },
    { key: 'won', label: 'Won', probability: 100 },
    { key: 'lost', label: 'Lost', probability: 0 },
  ],
  industries: ['Software', 'Retail', 'Other'],
};

const dana = { id: 'dana', name: 'Dana Reyes' };
const noah = { id: 'noah', name: 'Noah Kim' };
/** Added by one person and changed by another, so tests can tell the two apart. */
export const credited = { addedBy: noah, updatedBy: dana };

const stamp = { createdAt: '2026-11-01T00:00:00Z', updatedAt: '2026-11-01T00:00:00Z', ...credited };

export const organizations: OrganizationRow[] = [
  {
    id: 1,
    name: 'Acme',
    website: null,
    industry: 'Software',
    notes: null,
    contactCount: 1,
    openDealCount: 0,
    openPipeline: 0,
    ...stamp,
  },
  {
    id: 2,
    name: 'Brightwater Logistics',
    website: null,
    industry: 'Retail',
    notes: null,
    contactCount: 1,
    openDealCount: 0,
    openPipeline: 0,
    ...stamp,
  },
];

export const contacts: Contact[] = [
  {
    id: 10,
    firstName: 'Dana',
    lastName: 'Reyes',
    email: 'dana@acme.example',
    phone: null,
    jobTitle: null,
    status: 'lead',
    organizationId: 1,
    organization: { id: 1, name: 'Acme' },
    ...stamp,
  },
  {
    id: 11,
    firstName: 'Uma',
    lastName: 'Iyer',
    email: null,
    phone: null,
    jobTitle: null,
    status: 'customer',
    organizationId: 2,
    organization: { id: 2, name: 'Brightwater Logistics' },
    ...stamp,
  },
];

export const products: Product[] = [
  {
    id: 1,
    name: 'Consulting',
    description: null,
    unitPriceCents: 18_500,
    unit: 'hour',
    archived: false,
    ...stamp,
  },
  {
    id: 2,
    name: 'Starter license',
    description: 'The earlier entry license',
    unitPriceCents: 1_900,
    unit: 'user_year',
    archived: true,
    ...stamp,
  },
  {
    id: 3,
    name: 'Support plan',
    description: 'Help by email and phone',
    unitPriceCents: 4_950,
    unit: 'user_month',
    archived: false,
    ...stamp,
  },
];
