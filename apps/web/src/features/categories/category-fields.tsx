'use client';

import { NumberField, SelectField, TextField } from '@/components/form';
import { type Category, useCategoryOptions } from './api';

export function CategoryFields({ category }: { category: Category | null }) {
  const parentOptions = useCategoryOptions(category?.id);
  return (
    <>
      <TextField
        name="name"
        label="Nombre"
        placeholder="Nombre de la categoría"
        required
        autoFocus
      />
      <SelectField
        name="parentId"
        label="Categoría Padre"
        options={parentOptions}
        nullOption="Principal (sin padre)"
      />
      <NumberField name="position" label="Posición" min={0} required />
    </>
  );
}
