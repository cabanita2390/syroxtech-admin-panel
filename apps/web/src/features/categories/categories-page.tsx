'use client';

import { ResourceCrudPage } from '@/components/resource/resource-crud-page';
import { categories } from './api';
import { CategoryFields } from './category-fields';
import { categoryColumns } from './columns';
import { categorySchema, emptyCategory, toCategoryInput, toCategoryValues } from './schema';

export function CategoriesPage() {
  return (
    <ResourceCrudPage
      resource={categories}
      title="Categorías"
      labels={{ singular: 'categoría', plural: 'categorías', create: 'Nueva Categoría' }}
      columns={categoryColumns}
      defaultSortBy="position"
      deleteHint="No se puede eliminar una categoría que tenga subcategorías o productos."
      form={{
        schema: categorySchema,
        emptyValues: emptyCategory,
        toValues: toCategoryValues,
        toInput: toCategoryInput,
        fields: (category) => <CategoryFields category={category} />,
      }}
    />
  );
}
