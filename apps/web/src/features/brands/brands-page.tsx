'use client';

import { z } from 'zod';
import { type DataTableColumn, Pill } from '@/components/data-table';
import { TextField } from '@/components/form';
import { ResourceCrudPage } from '@/components/resource/resource-crud-page';
import { formatShortDate } from '@/lib/format';
import { type Brand, brands } from './api';

/*
 * Marcas: el CRUD completo es solo esta declaración (esquema, columnas y campos)
 * sobre ResourceCrudPage, igual que Categorías.
 */

const brandSchema = z.object({
  name: z.string().trim().min(1, 'El nombre es obligatorio').max(80, 'Máximo 80 caracteres'),
});

const columns: DataTableColumn<Brand>[] = [
  {
    id: 'name',
    header: 'Nombre',
    sortKey: 'name',
    cell: (brand) => <span className="font-medium">{brand.name}</span>,
  },
  {
    id: 'products',
    header: 'Productos',
    sortKey: 'productsCount',
    cell: ({ productsCount: count }) => (
      <Pill variant="outline">
        {count} {count === 1 ? 'producto' : 'productos'}
      </Pill>
    ),
  },
  {
    id: 'createdAt',
    header: 'Creada',
    sortKey: 'createdAt',
    className: 'hidden sm:table-cell',
    cell: (brand) => (
      <span className="text-muted-foreground">{formatShortDate(brand.createdAt)}</span>
    ),
  },
];

export function BrandsPage() {
  return (
    <ResourceCrudPage
      resource={brands}
      title="Marcas"
      labels={{ singular: 'marca', plural: 'marcas', create: 'Nueva Marca' }}
      columns={columns}
      deleteHint="No se puede eliminar una marca que tenga productos."
      form={{
        schema: brandSchema,
        emptyValues: { name: '' },
        toValues: (brand) => ({ name: brand.name }),
        toInput: (values) => values,
        fields: () => (
          <TextField
            name="name"
            label="Nombre"
            placeholder="Nombre de la marca"
            required
            autoFocus
          />
        ),
      }}
    />
  );
}
