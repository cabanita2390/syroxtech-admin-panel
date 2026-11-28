'use client';

import { Plus } from 'lucide-react';
import { useState } from 'react';
import { DataTable, ExportButton, RowActions, useTableState } from '@/components/data-table';
import { PageCard, PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { useSearchParam } from '@/hooks/use-search-param';
import { sales } from './api';
import { saleColumns } from './columns';
import { GenerateSaleDialog } from './generate-sale-dialog';
import { SaleDetailDialog } from './sale-detail-dialog';

/**
 * Listado de ventas reales (más recientes primero), "Generar Venta" y detalle de solo
 * lectura (`?venta=<id>`, enlazable desde Inicio). Sin editar ni eliminar.
 */
export function SalesPage() {
  // Sin orden por defecto: el API ordena por fecha descendente.
  const table = useTableState();
  const query = sales.useList(table.params);
  const [creating, setCreating] = useState(false);
  const [saleId, setSaleId] = useSearchParam('venta');

  return (
    <>
      <PageHeader
        title="Ventas"
        actions={
          <>
            <ExportButton path="/sales/export" params={table.params} fileName="ventas.csv" />
            <Button onClick={() => setCreating(true)}>
              <Plus className="size-4" /> Generar Venta
            </Button>
          </>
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
          rowActions={(sale) => (
            <RowActions
              actions={[{ type: 'view', label: 'Ver detalle', onClick: () => setSaleId(sale.id) }]}
            />
          )}
        />
      </PageCard>

      <GenerateSaleDialog
        open={creating}
        onOpenChange={setCreating}
        // Volver a la primera página y al orden por fecha para que la venta nueva quede arriba.
        onCreated={() => table.reset()}
      />
      <SaleDetailDialog saleId={saleId} onClose={() => setSaleId(undefined)} />
    </>
  );
}
