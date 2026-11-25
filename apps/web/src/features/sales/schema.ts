import { z } from 'zod';
import type { SaleInput } from './api';

export const saleSchema = z.object({
  customer: z.object({
    name: z
      .string()
      .trim()
      .min(1, 'El nombre del cliente es obligatorio')
      .max(120, 'Máximo 120 caracteres'),
    email: z.email('Ingresa un email válido').trim().toLowerCase(),
  }),
  items: z
    .array(
      z.object({
        productId: z.string({ error: 'Selecciona un producto' }).min(1, 'Selecciona un producto'),
        quantity: z
          .number({ error: 'Ingresa una cantidad' })
          .int('Debe ser un número entero')
          .min(1, 'Mínimo 1')
          .max(999, 'Máximo 999'),
      }),
    )
    .min(1, 'Agrega al menos un producto')
    .refine(
      (items) => new Set(items.map((item) => item.productId)).size === items.length,
      'Hay productos repetidos: suma las cantidades en una sola fila',
    ),
  paymentMethod: z.enum(['CARD', 'CASH', 'TRANSFER'], { error: 'Selecciona un método de pago' }),
});

export type SaleFormValues = z.infer<typeof saleSchema>;

export const newSaleItem = { productId: '', quantity: 1 };

export const emptySale = {
  customer: { name: '', email: '' },
  items: [newSaleItem],
  paymentMethod: 'CARD',
} satisfies SaleFormValues;

export const toSaleInput = (values: SaleFormValues): SaleInput => values;
