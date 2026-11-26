'use client';

import { keepPreviousData, useQuery } from '@tanstack/react-query';
import { useApiMutation } from '@/hooks/use-api-mutation';
import { api, toQueryString } from './client';
import type { ListParams, Paginated } from './types';

interface ResourceConfig {
  /** Clave base de TanStack Query, por ejemplo 'categories'. */
  key: string;
  /** Ruta del recurso en el API, por ejemplo '/categories'. */
  path: string;
  /** Nombre en singular para los toasts: "Categoría creada". */
  label: string;
  /** Concordancia de género para los toasts ("creada" / "creado"). */
  feminine?: boolean;
}

/**
 * Fábrica de un recurso CRUD: funciones del API, claves de caché y hooks de datos.
 * Un recurso nuevo se declara en una línea y obtiene listado paginado, detalle,
 * crear, editar y eliminar con toasts e invalidación de caché.
 * `TDetail` es el tipo de `GET /:id` cuando trae más datos que el listado (por ejemplo
 * los ítems de una venta); por defecto es el mismo que el de la fila.
 */
export function createResource<
  TEntity extends { id: string },
  TInput,
  TDetail extends { id: string } = TEntity,
>(config: ResourceConfig) {
  const { key, path, label, feminine = false } = config;
  const done = (verb: string) => `${label} ${verb}${feminine ? 'a' : 'o'}`;

  const keys = {
    all: [key] as const,
    list: (params: ListParams) => [key, 'list', params] as const,
    detail: (id: string) => [key, 'detail', id] as const,
  };

  const endpoints = {
    list: (params: ListParams) => api.get<Paginated<TEntity>>(`${path}${toQueryString(params)}`),
    get: (id: string) => api.get<TDetail>(`${path}/${id}`),
    create: (input: TInput) => api.post<TEntity>(path, input),
    update: ({ id, input }: { id: string; input: Partial<TInput> }) =>
      api.patch<TEntity>(`${path}/${id}`, input),
    remove: (id: string) => api.delete(`${path}/${id}`),
  };

  return {
    keys,
    endpoints,
    useList: (params: ListParams) =>
      useQuery({
        queryKey: keys.list(params),
        queryFn: () => endpoints.list(params),
        placeholderData: keepPreviousData,
      }),
    useOne: (id: string | undefined) =>
      useQuery({
        queryKey: keys.detail(id ?? ''),
        queryFn: () => endpoints.get(id!),
        enabled: Boolean(id),
      }),
    useCreate: () =>
      useApiMutation({
        mutationFn: endpoints.create,
        successMessage: done('cread'),
        invalidate: [keys.all],
      }),
    useUpdate: () =>
      useApiMutation({
        mutationFn: endpoints.update,
        successMessage: done('actualizad'),
        invalidate: [keys.all],
      }),
    useRemove: () =>
      useApiMutation({
        mutationFn: endpoints.remove,
        successMessage: done('eliminad'),
        invalidate: [keys.all],
      }),
  };
}

export type Resource<
  TEntity extends { id: string },
  TInput,
  TDetail extends { id: string } = TEntity,
> = ReturnType<typeof createResource<TEntity, TInput, TDetail>>;
