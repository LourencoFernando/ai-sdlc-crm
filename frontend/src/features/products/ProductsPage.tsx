import { useMemo, useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Link, useNavigate } from 'react-router';
import { Plus } from 'lucide-react';
import type { ColumnDef } from '@tanstack/react-table';
import { productKeys, productsApi, UNITS, type Product } from '../../api/products';
import { useForms } from '../../app/forms';
import { Button } from '../../components/Button';
import { DataTable } from '../../components/DataTable';
import { PageHead } from '../../components/PageHead';
import { RowActions } from '../../components/RowActions';
import { SearchBox } from '../../components/SearchBox';
import { PanelSkeleton } from '../../components/Skeleton';
import { plural } from '../../lib/format';
import { formatPrice } from '../../lib/prices';
import { ArchivedPill } from './ArchivedPill';
import { UNIT_LABEL } from './units';
import { useArchive } from './use-archive';

const searchFields = (p: Product) => [p.name, p.description];

export function ProductsPage() {
  const { data } = useQuery({ queryKey: productKeys.list, queryFn: productsApi.list });
  const [search, setSearch] = useState('');
  const [showArchived, setShowArchived] = useState(false);
  const navigate = useNavigate();
  const forms = useForms();
  const columns = useColumns();

  const active = useMemo(() => data?.filter((p) => !p.archived), [data]);
  const archivedCount = data && active ? data.length - active.length : 0;
  const rows = showArchived ? data : active;
  const hidden = archivedCount > 0 && !showArchived;

  const newButton = (
    <Button variant="primary" onClick={() => forms.openProduct()}>
      <Plus aria-hidden="true" /> New product
    </Button>
  );

  return (
    <div className="page">
      <PageHead
        title="Products"
        sub={active ? `${plural(active.length, 'product')}${archivedCount ? ` · ${archivedCount} archived` : ''}` : ' '}
        actions={newButton}
      />
      <div className="toolbar">
        <SearchBox value={search} onChange={setSearch} placeholder="Search products" label="Search products" />
        <button
          type="button"
          className="toggle"
          aria-pressed={showArchived}
          onClick={() => setShowArchived((shown) => !shown)}
        >
          Show archived {data && <span className="count num">{archivedCount}</span>}
        </button>
      </div>
      {rows ? (
        <DataTable
          label="Products"
          data={rows}
          columns={columns}
          search={search}
          searchFields={searchFields}
          minWidth={960}
          noun={hidden ? 'active products' : 'products'}
          onRowClick={(p) => navigate(`/products/${p.id}`)}
          onClearSearch={() => setSearch('')}
          emptyAction={newButton}
        />
      ) : (
        <PanelSkeleton rows={8} />
      )}
    </div>
  );
}

function useColumns(): ColumnDef<Product, unknown>[] {
  const forms = useForms();
  const toggleArchived = useArchive();
  return useMemo(
    () => [
      {
        id: 'name',
        meta: { width: '26%' },
        header: 'Name',
        accessorFn: (p) => p.name.toLowerCase(),
        cell: ({ row }) => (
          <span className="name-cell">
            <Link to={`/products/${row.original.id}`} onClick={(e) => e.stopPropagation()}>
              {row.original.name}
            </Link>
            {row.original.archived && <ArchivedPill />}
          </span>
        ),
      },
      {
        id: 'description',
        meta: { width: '33%' },
        header: 'Description',
        accessorFn: (p) => p.description?.toLowerCase(),
        sortUndefined: 'last',
        cell: ({ row }) => row.original.description ?? <span className="empty-value">—</span>,
      },
      {
        id: 'unitPrice',
        meta: { width: '16%', align: 'right' },
        header: 'Unit price',
        accessorKey: 'unitPriceCents',
        cell: ({ row }) => formatPrice(row.original.unitPriceCents),
      },
      {
        id: 'unit',
        meta: { width: '16%' },
        header: 'Unit',
        accessorFn: (p) => UNITS.indexOf(p.unit),
        cell: ({ row }) => UNIT_LABEL[row.original.unit],
      },
      {
        id: 'actions',
        header: () => <span className="visually-hidden">Actions</span>,
        enableSorting: false,
        meta: { width: '9%', actions: true },
        cell: ({ row }) => (
          <RowActions
            name={row.original.name}
            onEdit={() => forms.openProduct(row.original)}
            archived={row.original.archived}
            onArchive={() => void toggleArchived(row.original)}
          />
        ),
      },
    ],
    [forms, toggleArchived],
  );
}
