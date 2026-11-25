'use client';

import { type ReactNode, useId } from 'react';
import {
  type ControllerFieldState,
  type ControllerRenderProps,
  type FieldValues,
  useController,
  useFormContext,
} from 'react-hook-form';
import { Label } from '@/components/ui/label';
import { cn } from '@/lib/utils';

export interface BaseFieldProps {
  /** Ruta del campo en el formulario: `name`, `customer.email`, `items.0.quantity`. */
  name: string;
  label?: string;
  description?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
}

export interface FieldControlProps {
  id: string;
  'aria-invalid': boolean;
  'aria-describedby'?: string;
  disabled?: boolean;
}

interface FormFieldProps extends BaseFieldProps {
  children: (
    field: ControllerRenderProps<FieldValues, string>,
    control: FieldControlProps,
    state: ControllerFieldState,
  ) => ReactNode;
  /** Para checkboxes: la etiqueta va al lado del control. */
  inlineLabel?: boolean;
}

/**
 * Envoltorio común de todos los campos: etiqueta, control, descripción y error,
 * con los atributos de accesibilidad conectados. Lee el formulario del contexto.
 */
export function FormField({
  name,
  label,
  description,
  required,
  disabled,
  className,
  inlineLabel,
  children,
}: FormFieldProps) {
  const { control } = useFormContext();
  const { field, fieldState } = useController({ name, control, disabled });
  const id = useId();
  const descriptionId = description ? `${id}-description` : undefined;
  const errorId = fieldState.error ? `${id}-error` : undefined;

  const controlProps: FieldControlProps = {
    id,
    'aria-invalid': Boolean(fieldState.error),
    'aria-describedby': [descriptionId, errorId].filter(Boolean).join(' ') || undefined,
    disabled,
  };

  const labelNode = label ? (
    <Label htmlFor={id} className={cn(inlineLabel && 'font-normal')}>
      {label}
      {required && <span className="text-destructive">*</span>}
    </Label>
  ) : null;

  return (
    <div className={cn('grid gap-2', className)}>
      {inlineLabel ? (
        <div className="flex items-center gap-2">
          {children(field, controlProps, fieldState)}
          {labelNode}
        </div>
      ) : (
        <>
          {labelNode}
          {children(field, controlProps, fieldState)}
        </>
      )}
      {description && (
        <p id={descriptionId} className="text-xs text-muted-foreground">
          {description}
        </p>
      )}
      {fieldState.error?.message && (
        <p id={errorId} className="text-xs font-medium text-destructive">
          {fieldState.error.message}
        </p>
      )}
    </div>
  );
}
