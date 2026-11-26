'use client';

import type { StatusMap } from '@/components/data-table';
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

/** `GET /sales/:id`: la venta con sus ítems. */
export interface SaleDetail extends Sale {
  items: SaleItem[];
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
