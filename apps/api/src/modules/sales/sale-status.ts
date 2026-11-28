import { SaleStatus } from '../../generated/prisma/enums.js';

/**
 * Flujo de "Gestionar Orden": PREPARING → SHIPPED → DELIVERED, y CANCELLED desde
 * PREPARING o SHIPPED. DELIVERED y CANCELLED son finales. Es la única definición del
 * flujo: el API valida con ella y el detalle de la venta expone las transiciones
 * permitidas para que el panel no repita las reglas.
 */
export const SALE_TRANSITIONS: Record<SaleStatus, readonly SaleStatus[]> = {
  [SaleStatus.PREPARING]: [SaleStatus.SHIPPED, SaleStatus.CANCELLED],
  [SaleStatus.SHIPPED]: [SaleStatus.DELIVERED, SaleStatus.CANCELLED],
  [SaleStatus.DELIVERED]: [],
  [SaleStatus.CANCELLED]: [],
};

export const SALE_STATUS_LABEL: Record<SaleStatus, string> = {
  [SaleStatus.PREPARING]: 'En Preparación',
  [SaleStatus.SHIPPED]: 'Enviado',
  [SaleStatus.DELIVERED]: 'Entregado',
  [SaleStatus.CANCELLED]: 'Cancelado',
};

export const canTransition = (from: SaleStatus, to: SaleStatus) =>
  SALE_TRANSITIONS[from].includes(to);
