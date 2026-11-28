import type { CsvColumn } from '../../common/export/csv.js';
import type { BusinessCalendar } from '../../common/time/business-calendar.js';
import type { PaymentMethod, PaymentStatus } from '../../generated/prisma/enums.js';
import type { SaleDto } from './dto/sale.dto.js';
import { SALE_STATUS_LABEL } from './sale-status.js';

const PAYMENT_STATUS: Record<PaymentStatus, string> = {
  PAID: 'Pagado',
  PENDING: 'Pendiente',
  FAILED: 'Fallido',
};
const PAYMENT_METHOD: Record<PaymentMethod, string> = {
  CARD: 'Tarjeta',
  CASH: 'Efectivo',
  TRANSFER: 'Transferencia',
};

/** Columnas del CSV de ventas (mismos textos que el panel; fechas en hora de la tienda). */
export const salesCsvColumns = (calendar: BusinessCalendar): CsvColumn<SaleDto>[] => [
  { header: 'N.º de orden', value: (sale) => sale.orderNumber },
  { header: 'Fecha', value: (sale) => calendar.formatDateTime(sale.createdAt) },
  { header: 'Cliente', value: (sale) => sale.customer.name },
  { header: 'Email', value: (sale) => sale.customer.email },
  { header: 'Estado', value: (sale) => SALE_STATUS_LABEL[sale.status] },
  { header: 'Método de pago', value: (sale) => PAYMENT_METHOD[sale.paymentMethod] },
  { header: 'Pago', value: (sale) => PAYMENT_STATUS[sale.paymentStatus] },
  { header: 'Unidades', value: (sale) => sale.itemsCount },
  { header: 'Total', value: (sale) => sale.total },
];
