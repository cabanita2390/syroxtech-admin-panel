'use client';

import { Plus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { DataTable, ExportButton, RowActions, useTableState } from '@/components/data-table';
import { ConfirmDialog } from '@/components/dialogs/confirm-dialog';
import { PageCard, PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import { useHrefWithReturnTo } from '@/hooks/use-return-to';
import { type Product, products } from './api';
import { productColumns } from './columns';

/**
 * Productos usa páginas para crear y editar (como el Figma) en lugar de un diálogo,
 * pero comparte DataTable, RowActions, ConfirmDialog y los campos de formulario.
 */
export function ProductsPage() {
  const table = useTableState({ defaultSortBy: 'name' });
  const query = products.useList(table.params);
  const remove = products.useRemove();
  const [deleting, setDeleting] = useState<Product | null>(null);
  // Crear y editar recuerdan los filtros de la tabla para volver a ellos.
  const withReturnTo = useHrefWithReturnTo();

  return (
    <>
      <PageHeader
        title="Productos"
        actions={
          <>
            <ExportButton path="/products/export" params={table.params} fileName="productos.csv" />
            <Button asChild>
              <Link href={withReturnTo('/productos/new')}>
                <Plus className="size-4" /> Nuevo Producto
              </Link>
            </Button>
          </>
        }
      />
      <PageCard>
        <DataTable
          columns={productColumns}
          state={table}
          query={query}
          getRowKey={(product) => product.id}
          searchPlaceholder="Buscar productos por nombre…"
          itemLabel="productos"
          emptyMessage="Todavía no hay productos."
          rowActions={(product) => (
            <RowActions
              actions={[
                { type: 'edit', href: withReturnTo(`/productos/${product.id}/edit`) },
                { type: 'delete', onClick: () => setDeleting(product) },
              ]}
            />
          )}
        />
      </PageCard>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title="Eliminar producto"
        description={
          <>
            ¿Seguro que quieres eliminar <strong>{deleting?.name}</strong>? Si ya tiene ventas no se
            puede eliminar: en ese caso márcalo como Inactivo.
          </>
        }
        onConfirm={() => remove.mutateAsync(deleting!.id)}
      />
    </>
  );
}
