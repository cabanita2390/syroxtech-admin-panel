'use client';

import type { StatusMap } from '@/components/data-table';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { api } from '@/lib/api/client';
import { createResource } from '@/lib/api/resource';

export type SaleStatus = 'PREPARING' | 'SHIPPED' | 'DELIVERED' | 'CANCELLED';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED';
export type PaymentMethod = 'CARD' | 'CASH' | 'TRANSFER';

export interface Sale {
  id: string;
  orderNumber: string;
  customer: { id: string; name: string; email: string };
  status: SaleStatus;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  total: number;
  itemsCount: number;
  createdAt: string;
}

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  quantity: number;
  /** Precio congelado al generar la venta. */
  unitPrice: number;
  subtotal: number;
}

/** Un cambio de estado de "Gestionar Orden". */
export interface SaleStatusChange {
  id: string;
  fromStatus: SaleStatus;
  toStatus: SaleStatus;
  note: string | null;
  /** `null` si el usuario que hizo el cambio ya no existe. */
  user: { id: string; name: string } | null;
  createdAt: string;
}

/** `GET /sales/:id`: la venta con sus ítems, su historial y los estados a los que puede pasar. */
export interface SaleDetail extends Sale {
  items: SaleItem[];
  history: SaleStatusChange[];
  /** Lo decide el API (única fuente de las reglas); vacío si el estado es final. */
  allowedTransitions: SaleStatus[];
}

export interface SaleStatusInput {
  status: SaleStatus;
  note?: string | null;
}

export interface SaleInput {
  customer: { name: string; email: string };
  items: { productId: string; quantity: number }[];
  paymentMethod: PaymentMethod;
}

export const SALE_STATUS: StatusMap<SaleStatus> = {
  PREPARING: { label: 'En Preparación', variant: 'warning' },
  SHIPPED: { label: 'Enviado', variant: 'info' },
  DELIVERED: { label: 'Entregado', variant: 'success' },
  CANCELLED: { label: 'Cancelado', variant: 'danger' },
};

export const PAYMENT_STATUS: StatusMap<PaymentStatus> = {
  PAID: { label: 'Pagado', variant: 'solid' },
  PENDING: { label: 'Pendiente', variant: 'outline' },
  FAILED: { label: 'Fallido', variant: 'solid-danger' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  CARD: 'Tarjeta',
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
};

export const sales = createResource<Sale, SaleInput, SaleDetail>({
  key: 'sales',
  path: '/sales',
  label: 'Venta',
  feminine: true,
});

/**
 * "Gestionar Orden": `PATCH /sales/:id/status`. Invalida todo lo de ventas (listado,
 * detalle e Inicio, cuyas métricas excluyen las canceladas).
 */
export function useUpdateSaleStatus() {
  return useApiMutation({
    mutationFn: ({ id, input }: { id: string; input: SaleStatusInput }) =>
      api.patch<SaleDetail>(`/sales/${id}/status`, input),
    successMessage: (sale: SaleDetail) =>
      `Estado actualizado a "${SALE_STATUS[sale.status].label}"`,
    invalidate: [sales.keys.all],
  });
}
