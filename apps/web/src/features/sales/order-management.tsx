'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { z } from 'zod';
import { InfoCard } from '@/components/data-display/info-card';
import { StatusBadge } from '@/components/data-table';
import { Form, FormRootError, SelectField, TextareaField } from '@/components/form';
import { Button } from '@/components/ui/button';
import { formatDateTime } from '@/lib/format';
import { SALE_STATUS, type SaleDetail, type SaleStatus, useUpdateSaleStatus } from './api';

const statusSchema = z.object({
  status: z.enum(['PREPARING', 'SHIPPED', 'DELIVERED', 'CANCELLED'], {
    error: 'Elige el estado nuevo',
  }),
  note: z.string().trim().max(500, 'Máximo 500 caracteres'),
});
type StatusFormValues = z.input<typeof statusSchema>;

/**
 * "Gestionar Orden": cambio de estado con nota opcional e historial (quién y cuándo).
 * Las opciones salen de `allowedTransitions` del API, así el panel no repite las reglas
 * del flujo. En un estado final (Entregado o Cancelado) solo se muestra el historial.
 */
export function OrderManagement({ sale }: { sale: SaleDetail }) {
  const final = sale.allowedTransitions.length === 0;
  return (
    <InfoCard title="Gestionar Orden">
      <div className="grid gap-5">
        {final ? (
          <p className="text-sm text-muted-foreground">
            La venta está en un estado final ({SALE_STATUS[sale.status].label}) y ya no cambia.
          </p>
        ) : (
          // `key`: al cambiar el estado se reinicia el formulario con las opciones nuevas.
          <StatusForm key={sale.status} sale={sale} />
        )}
        <StatusHistory sale={sale} />
      </div>
    </InfoCard>
  );
}

function StatusForm({ sale }: { sale: SaleDetail }) {
  const update = useUpdateSaleStatus();
  const form = useForm<StatusFormValues, unknown, z.output<typeof statusSchema>>({
    resolver: zodResolver(statusSchema),
    defaultValues: { status: sale.allowedTransitions[0], note: '' },
  });
  const target = useWatch({ control: form.control, name: 'status' }) as SaleStatus | undefined;
  const cancelling = target === 'CANCELLED';

  const onSubmit = async ({ status, note }: z.output<typeof statusSchema>) => {
    await update.mutateAsync({ id: sale.id, input: { status, note: note || null } });
  };

  return (
    <Form form={form} onSubmit={onSubmit} className="grid gap-3">
      <FormRootError />
      <div className="grid gap-3 sm:grid-cols-[minmax(0,14rem)_1fr]">
        <SelectField
          name="status"
          label="Cambiar estado a"
          options={sale.allowedTransitions.map((status) => ({
            value: status,
            label: SALE_STATUS[status].label,
          }))}
        />
        <TextareaField
          name="note"
          label="Nota (opcional)"
          placeholder="Por ejemplo: guía de envío o motivo de la cancelación"
          rows={2}
        />
      </div>
      <div className="flex flex-wrap items-center justify-end gap-3">
        {cancelling && (
          <p className="text-xs text-muted-foreground">
            Cancelar es definitivo y la venta deja de contar en las métricas.
          </p>
        )}
        <Button
          type="submit"
          variant={cancelling ? 'destructive' : 'default'}
          disabled={form.formState.isSubmitting}
        >
          {form.formState.isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {cancelling ? 'Cancelar venta' : 'Actualizar estado'}
        </Button>
      </div>
    </Form>
  );
}

/** Línea de tiempo: la creación de la venta y cada cambio de estado, del más antiguo al último. */
function StatusHistory({ sale }: { sale: SaleDetail }) {
  return (
    <div className="grid gap-2">
      <h4 className="text-sm font-medium">Historial</h4>
      <ol className="grid gap-3 border-l pl-4" aria-label="Historial de estados">
        <HistoryItem
          title={
            <>
              Venta creada · <StatusBadge value="PREPARING" map={SALE_STATUS} />
            </>
          }
          meta={formatDateTime(sale.createdAt)}
        />
        {sale.history.map((change) => (
          <HistoryItem
            key={change.id}
            title={
              <>
                <StatusBadge value={change.fromStatus} map={SALE_STATUS} />
                <span aria-label="a">→</span>
                <StatusBadge value={change.toStatus} map={SALE_STATUS} />
              </>
            }
            meta={`${change.user?.name ?? 'Usuario eliminado'} · ${formatDateTime(change.createdAt)}`}
            note={change.note}
          />
        ))}
      </ol>
    </div>
  );
}

function HistoryItem({
  title,
  meta,
  note,
}: {
  title: ReactNode;
  meta: string;
  note?: string | null;
}) {
  return (
    <li className="relative grid gap-1 text-sm">
      <span
        aria-hidden
        className="absolute top-1.5 -left-[21px] size-2.5 rounded-full border-2 border-background bg-muted-foreground"
      />
      <div className="flex flex-wrap items-center gap-1.5">{title}</div>
      <p className="text-xs text-muted-foreground">{meta}</p>
      {note && <p className="rounded-md bg-muted px-2 py-1 whitespace-pre-wrap">{note}</p>}
    </li>
  );
}
