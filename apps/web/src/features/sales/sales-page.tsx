'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { DataTable, useTableState } from '@/components/data-table';
import { PageCard, PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { sales } from './api';
import { saleColumns } from './columns';
import { GenerateSaleDialog } from './generate-sale-dialog';

/** Listado de ventas reales (más recientes primero) y "Generar Venta". Sin editar ni eliminar. */
export function SalesPage() {
  // Sin orden por defecto: el API ordena por fecha descendente.
  const table = useTableState();
  const query = sales.useList(table.params);
  const [creating, setCreating] = useState(false);

  return (
    <>
      <PageHeader
        title="Ventas"
        actions={
          <Button onClick={() => setCreating(true)}>
            <Plus className="size-4" /> Generar Venta
          </Button>
        }
      />
      <PageCard>
        <DataTable
          columns={saleColumns}
          state={table}
          query={query}
          getRowKey={(sale) => sale.id}
          searchPlaceholder="Buscar por cliente o email…"
          itemLabel="ventas"
          emptyMessage="Todavía no hay ventas. Genera la primera."
        />
      </PageCard>

      <GenerateSaleDialog
        open={creating}
        onOpenChange={setCreating}
        // Volver a la primera página y al orden por fecha para que la venta nueva quede arriba.
        onCreated={() => table.reset()}
      />
    </>
  );
}
