import { createContext, useContext, useMemo, useState, type ReactNode } from 'react';
import type { Activity, Contact, Deal, Organization } from '../api/types';
import type { Product } from '../api/products';
import { OrganizationForm } from '../features/organizations/OrganizationForm';
import { ContactForm, type ContactDefaults } from '../features/contacts/ContactForm';
import { DealForm, type DealDefaults } from '../features/deals/DealForm';
import { ActivityForm, type ActivityTarget } from '../features/activities/ActivityForm';
import { ProductForm } from '../features/products/ProductForm';
import { DeleteDialog, type DeleteRequest } from '../features/deleting';
import { useMeta } from '../lib/meta';

type Open =
  | { kind: 'organization'; record?: Organization }
  | { kind: 'contact'; record?: Contact; defaults?: ContactDefaults }
  | { kind: 'deal'; record?: Deal; defaults?: DealDefaults }
  | { kind: 'activity'; record?: Activity; target?: ActivityTarget }
  | { kind: 'product'; record?: Product }
  | { kind: 'delete'; request: DeleteRequest };

/** Opens the record forms and delete dialogs from anywhere: the sidebar, tables, record pages, the board. */
export interface FormsApi {
  openOrganization: (record?: Organization) => void;
  openContact: (record?: Contact, defaults?: ContactDefaults) => void;
  openDeal: (record?: Deal, defaults?: DealDefaults) => void;
  openActivity: (options: { record?: Activity; target?: ActivityTarget }) => void;
  openProduct: (record?: Product) => void;
  confirmDelete: (request: DeleteRequest) => void;
}

const noop = () => {};
const FormsContext = createContext<FormsApi>({
  openOrganization: noop,
  openContact: noop,
  openDeal: noop,
  openActivity: noop,
  openProduct: noop,
  confirmDelete: noop,
});

export function FormsProvider({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState<Open | null>(null);
  const { data: meta } = useMeta();
  const api = useMemo<FormsApi>(
    () => ({
      openOrganization: (record) => setOpen({ kind: 'organization', record }),
      openContact: (record, defaults) => setOpen({ kind: 'contact', record, defaults }),
      openDeal: (record, defaults) => setOpen({ kind: 'deal', record, defaults }),
      openActivity: ({ record, target }) => setOpen({ kind: 'activity', record, target }),
      openProduct: (record) => setOpen({ kind: 'product', record }),
      confirmDelete: (request) => setOpen({ kind: 'delete', request }),
    }),
    [],
  );
  const close = () => setOpen(null);

  return (
    <FormsContext.Provider value={api}>
      {children}
      {open && <OpenForm open={open} metaLoaded={Boolean(meta)} onClose={close} />}
    </FormsContext.Provider>
  );
}

/** The CRM's forms fill in stage probabilities, so they wait for /api/meta. */
function OpenForm({ open, metaLoaded, onClose }: { open: Open; metaLoaded: boolean; onClose: () => void }) {
  if (open.kind === 'delete') return <DeleteDialog request={open.request} onClose={onClose} />;
  if (open.kind === 'product') return <ProductForm record={open.record} onClose={onClose} />;
  if (!metaLoaded) return null;
  switch (open.kind) {
    case 'organization':
      return <OrganizationForm record={open.record} onClose={onClose} />;
    case 'contact':
      return <ContactForm record={open.record} defaults={open.defaults} onClose={onClose} />;
    case 'deal':
      return <DealForm record={open.record} defaults={open.defaults} onClose={onClose} />;
    case 'activity':
      return <ActivityForm record={open.record} target={open.target} onClose={onClose} />;
  }
}

export function useForms(): FormsApi {
  return useContext(FormsContext);
}
