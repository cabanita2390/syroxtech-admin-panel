'use client';

import { InfoCard, InfoList } from '@/components/data-display/info-card';
import { StatusBadge } from '@/components/data-table';
import { DetailDialog } from '@/components/dialogs/detail-dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDateTime, formatMoney } from '@/lib/format';
import { PAYMENT_METHOD_LABELS, PAYMENT_STATUS, SALE_STATUS, sales } from './api';
import { OrderManagement } from './order-management';

interface SaleDetailDialogProps {
  /** Id de la venta abierta; `undefined` cierra el diálogo. */
  saleId: string | undefined;
  onClose: () => void;
}

/**
 * Detalle de una venta: cliente, estado, pago, ítems con el precio congelado al generarla
 * y "Gestionar Orden" (cambio de estado con nota e historial).
 */
export function SaleDetailDialog({ saleId, onClose }: SaleDetailDialogProps) {
  const query = sales.useOne(saleId);

  return (
    <DetailDialog
      open={Boolean(saleId)}
      onOpenChange={(open) => !open && onClose()}
      title="Detalle de la venta"
      description={(sale) =>
        sale && `Orden #${sale.orderNumber} · ${formatDateTime(sale.createdAt)}`
      }
      query={query}
    >
      {(sale) => (
        <div className="grid gap-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <InfoCard title="Cliente">
              <InfoList
                items={[
                  { label: 'Nombre', value: sale.customer.name },
                  { label: 'Email', value: sale.customer.email },
                ]}
              />
            </InfoCard>
            <InfoCard title="Orden">
              <InfoList
                columns={2}
                items={[
                  { label: 'Estado', value: <StatusBadge value={sale.status} map={SALE_STATUS} /> },
                  {
                    label: 'Pago',
                    value: <StatusBadge value={sale.paymentStatus} map={PAYMENT_STATUS} />,
                  },
                  { label: 'Método de pago', value: PAYMENT_METHOD_LABELS[sale.paymentMethod] },
                  { label: 'Fecha', value: formatDateTime(sale.createdAt) },
                ]}
              />
            </InfoCard>
          </div>

          <InfoCard title={`Productos (${sale.items.length})`} className="p-0 pt-4 [&>h3]:px-4">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="pl-4">Producto</TableHead>
                  <TableHead className="text-right">Cantidad</TableHead>
                  <TableHead className="text-right">Precio unitario</TableHead>
                  <TableHead className="pr-4 text-right">Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sale.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="pl-4 font-medium whitespace-normal">
                      {item.productName}
                    </TableCell>
                    <TableCell className="text-right tabular-nums">{item.quantity}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {formatMoney(item.unitPrice)}
                    </TableCell>
                    <TableCell className="pr-4 text-right tabular-nums">
                      {formatMoney(item.subtotal)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={3} className="pl-4 font-semibold">
                    Total
                  </TableCell>
                  <TableCell className="pr-4 text-right font-semibold tabular-nums">
                    {formatMoney(sale.total)}
                  </TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </InfoCard>
          <p className="text-xs text-muted-foreground">
            Los precios unitarios son los vigentes al generar la venta y el total lo calculó el
            servidor.
          </p>

          <OrderManagement sale={sale} />
        </div>
      )}
    </DetailDialog>
  );
}
