'use client';

import { Plus, Trash2 } from 'lucide-react';
import type { ReactNode } from 'react';
import { type FieldValues, useFieldArray, useFormContext } from 'react-hook-form';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';

interface FieldArrayProps<TItem extends FieldValues> {
  /** Nombre del array en el formulario, por ejemplo `items`. */
  name: string;
  label?: string;
  addLabel?: string;
  /** Valores con los que se agrega una fila nueva. */
  newItem: TItem;
  /** Filas mínimas (no se puede eliminar por debajo de este número). */
  minItems?: number;
  maxItems?: number;
  /** Renderiza los campos de una fila; usa `${name}.${index}.campo` como nombre. */
  renderItem: (index: number) => ReactNode;
}

/** Lista dinámica de filas (por ejemplo los ítems de una venta) sobre `useFieldArray`. */
export function FieldArray<TItem extends FieldValues>({
  name,
  label,
  addLabel = 'Agregar',
  newItem,
  minItems = 0,
  maxItems = Infinity,
  renderItem,
}: FieldArrayProps<TItem>) {
  const { control, formState, getFieldState } = useFormContext();
  const { fields, append, remove } = useFieldArray({ control, name });
  // Error del array en sí (por ejemplo "al menos un producto"), no de sus filas.
  const arrayError = getFieldState(name, formState).error;
  const message = arrayError?.message ?? arrayError?.root?.message;

  return (
    <div className="grid gap-3">
      {label && <Label>{label}</Label>}
      <ul className="grid gap-3">
        {fields.map((field, index) => (
          <li key={field.id} className="flex items-start gap-2 rounded-md border p-3">
            <div className="min-w-0 flex-1">{renderItem(index)}</div>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="mt-6 text-destructive hover:text-destructive"
              disabled={fields.length <= minItems}
              onClick={() => remove(index)}
              aria-label={`Quitar fila ${index + 1}`}
            >
              <Trash2 className="size-4" />
            </Button>
          </li>
        ))}
      </ul>
      {message && <p className="text-xs font-medium text-destructive">{message}</p>}
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="justify-self-start"
        disabled={fields.length >= maxItems}
        onClick={() => append(newItem)}
      >
        <Plus className="size-4" /> {addLabel}
      </Button>
    </div>
  );
}
