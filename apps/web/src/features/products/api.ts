'use client';

import type { StatusMap } from '@/components/data-table';
import type { ComboboxOption } from '@/components/form';
import { createResource } from '@/lib/api/resource';
import { formatMoney } from '@/lib/format';

export type ProductGender = 'MEN' | 'WOMEN' | 'KIDS' | 'UNISEX';
export type ProductStatus = 'ACTIVE' | 'INACTIVE';

export interface Product {
  id: string;
  name: string;
  description: string | null;
  gender: ProductGender;
  status: ProductStatus;
  price: number;
  imageUrl: string | null;
  brand: { id: string; name: string };
  category: { id: string; name: string } | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProductInput {
  name: string;
  description: string | null;
  gender: ProductGender;
  status: ProductStatus;
  price: number;
  imageUrl: string | null;
  brandId: string;
  categoryId: string | null;
}

export const GENDER_LABELS: Record<ProductGender, string> = {
  MEN: 'Hombre',
  WOMEN: 'Mujer',
  KIDS: 'Niño',
  UNISEX: 'Unisex',
};

export const PRODUCT_STATUS: StatusMap<ProductStatus> = {
  ACTIVE: { label: 'Activo', variant: 'success' },
  INACTIVE: { label: 'Inactivo', variant: 'neutral' },
};

export const products = createResource<Product, ProductInput>({
  key: 'products',
  path: '/products',
  label: 'Producto',
});

/** Búsqueda remota de productos activos (ítems de una venta). `meta.price` alimenta el total estimado. */
export function useActiveProductOptions(search: string): {
  options: ComboboxOption<{ price: number }>[];
  isLoading: boolean;
} {
  const { data, isPending, isPlaceholderData } = products.useList({
    page: 1,
    pageSize: 20,
    search,
    status: 'ACTIVE',
    sortBy: 'name',
  });
  return {
    options: (data?.data ?? []).map((product) => ({
      value: product.id,
      label: product.name,
      description: `${product.brand.name} · ${formatMoney(product.price)}`,
      meta: { price: product.price },
    })),
    isLoading: isPending || isPlaceholderData,
  };
}
