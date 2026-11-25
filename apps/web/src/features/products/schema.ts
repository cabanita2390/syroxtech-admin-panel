import { z } from 'zod';
import type { Product, ProductInput } from './api';

const hasTwoDecimalsMax = (value: number) => Math.round(value * 100) === value * 100;

export const productSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(150, 'Máximo 150 caracteres'),
  description: z.string().trim().max(2000, 'Máximo 2000 caracteres'),
  gender: z.enum(['MEN', 'WOMEN', 'KIDS', 'UNISEX'], { error: 'Selecciona un género' }),
  brandId: z.string({ error: 'La marca es obligatoria' }).min(1, 'La marca es obligatoria'),
  categoryId: z.string().nullable(),
  price: z
    .number({ error: 'El precio es obligatorio' })
    .min(0, 'El precio no puede ser negativo')
    .max(9_999_999_999.99, 'Precio demasiado alto')
    .refine(hasTwoDecimalsMax, 'Máximo 2 decimales'),
  status: z.enum(['ACTIVE', 'INACTIVE']),
  imageUrl: z.union([
    z.literal(''),
    z.url({ protocol: /^https?$/, error: 'Ingresa una URL válida (http o https)' }),
  ]),
});

export type ProductFormValues = z.infer<typeof productSchema>;

/** Valores iniciales al crear. Género, marca y precio quedan vacíos a propósito (obligatorios). */
export const emptyProduct = {
  name: '',
  description: '',
  categoryId: null,
  status: 'ACTIVE',
  imageUrl: '',
} satisfies Partial<ProductFormValues>;

export const toProductValues = (product: Product): ProductFormValues => ({
  name: product.name,
  description: product.description ?? '',
  gender: product.gender,
  brandId: product.brand.id,
  categoryId: product.category?.id ?? null,
  price: product.price,
  status: product.status,
  imageUrl: product.imageUrl ?? '',
});

export const toProductInput = (values: ProductFormValues): ProductInput => ({
  ...values,
  description: values.description || null,
  imageUrl: values.imageUrl || null,
});
