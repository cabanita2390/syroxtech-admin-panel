import { z } from 'zod';
import type { Category, CategoryInput } from './api';

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'Máximo 80 caracteres'),
  parentId: z.string().nullable(),
  position: z
    .number({ error: 'La posición es obligatoria' })
    .int('Debe ser un número entero')
    .min(0, 'Mínimo 0')
    .max(9999, 'Máximo 9999'),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;

export const emptyCategory: CategoryFormValues = { name: '', parentId: null, position: 1 };

export const toCategoryValues = (category: Category): CategoryFormValues => ({
  name: category.name,
  parentId: category.parentId,
  position: category.position,
});

export const toCategoryInput = (values: CategoryFormValues): CategoryInput => values;
