'use client';

import { useState } from 'react';
import { useWatch } from 'react-hook-form';
import { FormDialog } from '@/components/dialogs/form-dialog';
import { ComboboxField, FieldArray, NumberField, SelectField, TextField } from '@/components/form';
import { useActiveProductOptions } from '@/features/products/api';
import { formatMoney } from '@/lib/format';
import { PAYMENT_METHOD_LABELS, type PaymentMethod, type Sale, sales } from './api';
import { emptySale, newSaleItem, type SaleFormValues, saleSchema, toSaleInput } from './schema';

const paymentOptions = (Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((value) => ({
  value,
  label: PAYMENT_METHOD_LABELS[value],
}));

interface GenerateSaleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated?: (sale: Sale) => void;
  /** Valores iniciales (por ejemplo, una propuesta del asistente de IA). */
  initialValues?: SaleFormValues;
  /** Nombre y precio de los productos de `initialValues`, para mostrarlos sin buscar. */
  initialProducts?: { id: string; name: string; price: number }[];
}

/** "Generar Venta": cliente, ítems dinámicos (productos activos + cantidad) y método de pago. */
export function GenerateSaleDialog({
  open,
  onOpenChange,
  onCreated,
  initialValues,
  initialProducts = [],
}: GenerateSaleDialogProps) {
  const create = sales.useCreate();
  // Precio de cada producto elegido, solo para el total estimado (el real lo calcula el API).
  const [prices, setPrices] = useState<Record<string, number>>(() =>
    Object.fromEntries(initialProducts.map((p) => [p.id, p.price])),
  );
  const initialOption = (index: number) => {
    const product = initialProducts.find((p) => p.id === initialValues?.items[index]?.productId);
    return product
      ? {
          value: product.id,
          label: product.name,
          description: formatMoney(product.price),
          meta: { price: product.price },
        }
      : null;
  };

  return (
    <FormDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Generar Venta"
      description="El total final lo calcula el servidor con el precio actual de cada producto."
      schema={saleSchema}
      defaultValues={initialValues ?? emptySale}
      submitLabel="Generar Venta"
      size="lg"
      onSubmit={async (values) => {
        const sale = await create.mutateAsync(toSaleInput(values));
        onCreated?.(sale);
      }}
    >
      <fieldset className="grid gap-3">
        <legend className="mb-3 text-sm font-semibold">Cliente</legend>
        {/* items-start: la descripción del email no estira la celda del nombre. */}
        <div className="grid items-start gap-4 sm:grid-cols-2">
          <TextField
            name="customer.name"
            label="Nombre"
            placeholder="Nombre del cliente"
            required
          />
          <TextField
            name="customer.email"
            type="email"
            label="Email"
            placeholder="cliente@correo.com"
            description="Si el cliente ya existe, se reutiliza."
            required
          />
        </div>
      </fieldset>

      <FieldArray
        name="items"
        label="Productos"
        addLabel="Agregar producto"
        newItem={newSaleItem}
        minItems={1}
        maxItems={50}
        renderItem={(index) => (
          <div className="grid gap-3 sm:grid-cols-[1fr_7rem]">
            <ComboboxField<{ price: number }>
              name={`items.${index}.productId`}
              label="Producto"
              placeholder="Buscar producto…"
              searchPlaceholder="Buscar producto activo…"
              emptyText="No hay productos activos con ese nombre"
              useOptions={useActiveProductOptions}
              initialOption={initialOption(index)}
              onSelectOption={(option) =>
                option.meta &&
                setPrices((prev) => ({ ...prev, [option.value]: option.meta!.price }))
              }
              required
            />
            <NumberField
              name={`items.${index}.quantity`}
              label="Cantidad"
              min={1}
              max={999}
              required
            />
          </div>
        )}
      />

      <SelectField name="paymentMethod" label="Método de pago" options={paymentOptions} required />

      <EstimatedTotal prices={prices} />
    </FormDialog>
  );
}

function EstimatedTotal({ prices }: { prices: Record<string, number> }) {
  const items = useWatch<SaleFormValues, 'items'>({ name: 'items' }) ?? [];
  const total = items.reduce(
    (sum, item) => sum + (prices[item.productId] ?? 0) * (Number(item.quantity) || 0),
    0,
  );
  return (
    <div className="flex items-baseline justify-between rounded-md bg-muted px-4 py-3">
      <span className="text-sm text-muted-foreground">Total estimado (informativo)</span>
      <span className="text-lg font-semibold tabular-nums">{formatMoney(total)}</span>
    </div>
  );
}
