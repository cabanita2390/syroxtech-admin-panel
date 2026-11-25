'use client';

import { Plus } from 'lucide-react';
import { type ReactNode, useState } from 'react';
import type { DefaultValues, FieldValues } from 'react-hook-form';
import type { z } from 'zod';
import {
  DataTable,
  type DataTableColumn,
  RowActions,
  useTableState,
} from '@/components/data-table';
import { ConfirmDialog } from '@/components/dialogs/confirm-dialog';
import { FormDialog } from '@/components/dialogs/form-dialog';
import { PageCard, PageHeader } from '@/components/layout/page-header';
import { Button } from '@/components/ui/button';
import type { Resource } from '@/lib/api/resource';

export interface ResourceFormConfig<
  TEntity,
  TSchema extends z.ZodType<FieldValues, FieldValues>,
  TInput,
> {
  schema: TSchema;
  /** Valores del formulario al crear. */
  emptyValues: DefaultValues<z.input<TSchema>>;
  /** Registro → valores del formulario al editar. */
  toValues: (entity: TEntity) => DefaultValues<z.input<TSchema>>;
  /** Valores del formulario → body del API. */
  toInput: (values: z.output<TSchema>) => TInput;
  /** Campos del formulario. Recibe el registro que se edita (o null al crear). */
  fields: (entity: TEntity | null) => ReactNode;
}

export interface ResourceCrudPageProps<
  TEntity extends { id: string; name: string },
  TSchema extends z.ZodType<FieldValues, FieldValues>,
  TInput,
> {
  resource: Resource<TEntity, TInput>;
  title: string;
  labels: {
    /** "categoría" — se usa en "Editar categoría" y en la confirmación. */
    singular: string;
    /** "categorías" — "Mostrando X de Y categorías". */
    plural: string;
    /** Texto del botón principal: "Nueva Categoría". */
    create: string;
  };
  columns: DataTableColumn<TEntity>[];
  form: ResourceFormConfig<TEntity, TSchema, TInput>;
  searchPlaceholder?: string;
  defaultSortBy?: string;
  /** Texto extra de la confirmación de eliminar (por ejemplo las reglas de borrado). */
  deleteHint?: string;
}

type Editing<TEntity> = { mode: 'create' } | { mode: 'edit'; entity: TEntity } | null;

/**
 * Página CRUD completa a partir de configuración: tabla con búsqueda, orden y paginación
 * del servidor, diálogo de crear/editar y confirmación de eliminar.
 * Categorías y Marcas son solo una declaración de esta página.
 */
export function ResourceCrudPage<
  TEntity extends { id: string; name: string },
  TSchema extends z.ZodType<FieldValues, FieldValues>,
  TInput,
>({
  resource,
  title,
  labels,
  columns,
  form,
  searchPlaceholder = 'Buscar por nombre…',
  defaultSortBy,
  deleteHint,
}: ResourceCrudPageProps<TEntity, TSchema, TInput>) {
  const table = useTableState({ defaultSortBy });
  const query = resource.useList(table.params);
  const create = resource.useCreate();
  const update = resource.useUpdate();
  const remove = resource.useRemove();

  const [editing, setEditing] = useState<Editing<TEntity>>(null);
  const [deleting, setDeleting] = useState<TEntity | null>(null);
  const editingEntity = editing?.mode === 'edit' ? editing.entity : null;

  return (
    <>
      <PageHeader
        title={title}
        actions={
          <Button onClick={() => setEditing({ mode: 'create' })}>
            <Plus className="size-4" /> {labels.create}
          </Button>
        }
      />
      <PageCard>
        <DataTable
          columns={columns}
          state={table}
          query={query}
          getRowKey={(row) => row.id}
          searchPlaceholder={searchPlaceholder}
          itemLabel={labels.plural}
          emptyMessage={`Todavía no hay ${labels.plural}.`}
          rowActions={(row) => (
            <RowActions
              actions={[
                { type: 'edit', onClick: () => setEditing({ mode: 'edit', entity: row }) },
                { type: 'delete', onClick: () => setDeleting(row) },
              ]}
            />
          )}
        />
      </PageCard>

      <FormDialog
        open={editing !== null}
        onOpenChange={(open) => !open && setEditing(null)}
        title={editingEntity ? `Editar ${labels.singular}` : labels.create}
        schema={form.schema}
        defaultValues={editingEntity ? form.toValues(editingEntity) : form.emptyValues}
        submitLabel={editingEntity ? 'Guardar' : 'Crear'}
        onSubmit={(values) => {
          const input = form.toInput(values);
          return editingEntity
            ? update.mutateAsync({ id: editingEntity.id, input })
            : create.mutateAsync(input);
        }}
      >
        {form.fields(editingEntity)}
      </FormDialog>

      <ConfirmDialog
        open={deleting !== null}
        onOpenChange={(open) => !open && setDeleting(null)}
        title={`Eliminar ${labels.singular}`}
        description={
          <>
            ¿Seguro que quieres eliminar <strong>{deleting?.name}</strong>? Esta acción no se puede
            deshacer.
            {deleteHint && <span className="mt-2 block">{deleteHint}</span>}
          </>
        }
        onConfirm={() => remove.mutateAsync(deleting!.id)}
      />
    </>
  );
}
