import {
  AvatarCell,
  CodeCell,
  type DataTableColumn,
  MoneyCell,
  StatusBadge,
} from '@/components/data-table';
import { formatDateTime } from '@/lib/format';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS, SALE_STATUS, type Sale } from './api';

export const saleColumns: DataTableColumn<Sale>[] = [
  {
    id: 'customer',
    header: 'Cliente',
    sortKey: 'customer',
    cell: (sale) => <AvatarCell name={sale.customer.name} subtitle={sale.customer.email} />,
  },
  {
    id: 'order',
    header: 'N.º de Orden',
    sortKey: 'createdAt',
    className: 'hidden md:table-cell',
    cell: (sale) => (
      <CodeCell code={`#${sale.orderNumber}`} subtitle={formatDateTime(sale.createdAt)} />
    ),
  },
  {
    id: 'status',
    header: 'Estado',
    sortKey: 'status',
    cell: (sale) => <StatusBadge value={sale.status} map={SALE_STATUS} />,
  },
  {
    id: 'total',
    header: 'Total',
    sortKey: 'total',
    align: 'right',
    cell: (sale) => (
      <MoneyCell amount={sale.total} subtitle={PAYMENT_METHOD_LABELS[sale.paymentMethod]} />
    ),
  },
  {
    id: 'payment',
    header: 'Pago',
    sortKey: 'paymentStatus',
    className: 'hidden sm:table-cell',
    cell: (sale) => <StatusBadge value={sale.paymentStatus} map={PAYMENT_STATUS} />,
  },
];
