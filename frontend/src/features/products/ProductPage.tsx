import { useQuery } from '@tanstack/react-query';
import { useParams } from 'react-router';
import { productKeys, productsApi } from '../../api/products';
import { useForms } from '../../app/forms';
import { Empty, Fact, RecordHeader, RecordState } from '../../components/RecordPage';
import { ArchivedPill } from './ArchivedPill';
import { priceWithUnit } from './units';
import { useArchive } from './use-archive';

export function ProductPage() {
  const id = Number(useParams().id);
  const { data: product, error } = useQuery({ queryKey: productKeys.one(id), queryFn: () => productsApi.get(id) });
  const forms = useForms();
  const toggleArchived = useArchive();
  if (!product) return <RecordState error={error} what="product" columns={false} />;

  return (
    <div className="page">
      <RecordHeader
        back={{ to: '/products', label: 'Products' }}
        title={product.name}
        pills={product.archived && <ArchivedPill />}
        addedBy={product.addedBy}
        onEdit={() => forms.openProduct(product)}
        archived={product.archived}
        onArchive={() => void toggleArchived(product)}
      >
        <div className="facts">
          <Fact label="Unit price">
            <span className="num nowrap">{priceWithUnit(product)}</span>
          </Fact>
          <div className="product-description">
            <Fact label="Description">{product.description ?? <Empty />}</Fact>
          </div>
        </div>
      </RecordHeader>
    </div>
  );
}
