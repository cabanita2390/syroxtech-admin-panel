'use client';

import { createResource } from '@/lib/api/resource';

export interface Category {
  id: string;
  name: string;
  position: number;
  parentId: string | null;
  parent: { id: string; name: string } | null;
  subcategoriesCount: number;
  productsCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryInput {
  name: string;
  parentId: string | null;
  position: number;
}

export const categories = createResource<Category, CategoryInput>({
  key: 'categories',
  path: '/categories',
  label: 'Categoría',
  feminine: true,
});

/** Opciones para selects de categoría (padre de otra categoría, categoría de un producto). */
export function useCategoryOptions(excludeId?: string) {
  const { data } = categories.useList({ page: 1, pageSize: 100, sortBy: 'name', sortOrder: 'asc' });
  return (data?.data ?? [])
    .filter((category) => category.id !== excludeId)
    .map((category) => ({
      value: category.id,
      label: category.parent ? `${category.parent.name} › ${category.name}` : category.name,
    }));
}
