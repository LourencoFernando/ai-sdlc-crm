import { request } from './client';
import type { Credited, Ref } from './common';

/** What a price covers, in the order the form offers them (R8). */
export const UNITS = ['each', 'hour', 'day', 'month', 'year', 'user_month', 'user_year'] as const;
export type Unit = (typeof UNITS)[number];

export interface Price {
  unitPriceCents: number;
  unit: Unit;
}

export interface Product extends Ref, Price, Credited {
  description: string | null;
  archived: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput extends Price {
  name: string;
  description: string | null;
}

export const productsApi = {
  list: () => request<Product[]>('GET', '/products'),
  get: (id: number) => request<Product>('GET', `/products/${id}`),
  create: (body: ProductInput) => request<Product>('POST', '/products', body),
  update: (id: number, body: Partial<ProductInput>) => request<Product>('PATCH', `/products/${id}`, body),
  setArchived: (id: number, archived: boolean) => request<Product>('PATCH', `/products/${id}`, { archived }),
};

export const productKeys = {
  list: ['products'] as const,
  one: (id: number) => ['product', id] as const,
};
