'use client';

import type { ComboboxOption } from '@/components/form';
import { createResource } from '@/lib/api/resource';

export interface Brand {
  id: string;
  name: string;
  productsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface BrandInput {
  name: string;
}

export const brands = createResource<Brand, BrandInput>({
  key: 'brands',
  path: '/brands',
  label: 'Marca',
  feminine: true,
});

/** Búsqueda remota de marcas para el combobox del producto. */
export function useBrandOptions(search: string): { options: ComboboxOption[]; isLoading: boolean } {
  const { data, isPending, isPlaceholderData } = brands.useList({
    page: 1,
    pageSize: 20,
    search,
    sortBy: 'name',
  });
  return {
    options: (data?.data ?? []).map((brand) => ({ value: brand.id, label: brand.name })),
    // Con keepPreviousData, mientras llega la búsqueda nueva se ven los resultados viejos.
    isLoading: isPending || isPlaceholderData,
  };
}
