'use client';

import type { UseQueryResult } from '@tanstack/react-query';
import type { ReactNode } from 'react';
import { ErrorState } from '@/components/feedback/error-state';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Skeleton } from '@/components/ui/skeleton';
import { getErrorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';

interface DetailDialogProps<T> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Subtítulo; puede depender del registro ya cargado. */
  description?: (data: T | undefined) => ReactNode;
  /** Consulta del registro (por ejemplo `resource.useOne(id)`). */
  query: UseQueryResult<T>;
  size?: 'md' | 'lg';
  children: (data: T) => ReactNode;
}

const sizes = { md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' };

/** Diálogo de solo lectura para el detalle de un registro, con estados de carga y error. */
export function DetailDialog<T>({
  open,
  onOpenChange,
  title,
  description,
  query,
  size = 'lg',
  children,
}: DetailDialogProps<T>) {
  const subtitle = description?.(query.data);
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('max-h-[90vh] overflow-y-auto', sizes[size])}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {/* Siempre presente para que el lector de pantalla tenga una descripción. */}
          <DialogDescription>{subtitle ?? 'Cargando…'}</DialogDescription>
        </DialogHeader>
        {query.isError ? (
          <ErrorState
            title="No se pudo cargar el detalle"
            message={getErrorMessage(query.error)}
            onRetry={() => void query.refetch()}
          />
        ) : query.data === undefined ? (
          <div className="grid gap-4" aria-busy>
            <Skeleton className="h-28 w-full" />
            <Skeleton className="h-40 w-full" />
          </div>
        ) : (
          children(query.data)
        )}
      </DialogContent>
    </Dialog>
  );
}
