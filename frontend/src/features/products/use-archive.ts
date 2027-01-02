import { useCallback } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { isUnreachable } from '../../api/client';
import { productsApi, type Product } from '../../api/products';
import { refreshAll } from '../../app/query-client';
import { useToast } from '../../app/toasts';

/** Archives an active product or restores an archived one, straight away (R4). */
export function useArchive(): (product: Product) => Promise<void> {
  const client = useQueryClient();
  const toast = useToast();
  return useCallback(
    async ({ id, archived }) => {
      const done = archived ? 'restored' : 'archived';
      try {
        await productsApi.setArchived(id, !archived);
        await refreshAll(client);
        toast(`Product ${done}`);
      } catch (error) {
        const advice = isUnreachable(error) ? "Can't reach Accountable. Check your internet connection." : 'Try again.';
        toast(`The product wasn't ${done}. ${advice}`, 'error');
      }
    },
    [client, toast],
  );
}
