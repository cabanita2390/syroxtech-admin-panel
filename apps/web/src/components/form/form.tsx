'use client';

import { AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import {
  type FieldPath,
  type FieldValues,
  FormProvider,
  type UseFormReturn,
  useFormContext,
} from 'react-hook-form';
import { toast } from 'sonner';
import { ApiError, getErrorMessage } from '@/lib/api/errors';
import { cn } from '@/lib/utils';

interface FormProps<TValues extends FieldValues, TOutput extends FieldValues = TValues> {
  /** Formulario de `useForm`; `TOutput` es el tipo ya transformado por el resolver (Zod). */
  form: UseFormReturn<TValues, unknown, TOutput>;
  onSubmit: (values: TOutput) => Promise<unknown> | void;
  children: ReactNode;
  id?: string;
  className?: string;
}

/**
 * `<form>` conectado a react-hook-form. Si `onSubmit` falla con un error del API:
 * - los `details` de validación se asignan a cada campo (`items.1.quantity` incluido);
 * - cualquier otro error (409, 404, red) se muestra arriba del formulario y en un toast.
 */
export function Form<TValues extends FieldValues, TOutput extends FieldValues = TValues>({
  form,
  onSubmit,
  children,
  id,
  className,
}: FormProps<TValues, TOutput>) {
  const submit = form.handleSubmit(async (values) => {
    try {
      await onSubmit(values);
    } catch (error) {
      applyApiError(error, form);
    }
  });

  return (
    <FormProvider {...form}>
      <form id={id} noValidate onSubmit={(event) => void submit(event)} className={className}>
        {children}
      </form>
    </FormProvider>
  );
}

export function applyApiError<TValues extends FieldValues>(
  error: unknown,
  form: Pick<UseFormReturn<TValues>, 'setError'>,
): void {
  if (error instanceof ApiError && error.details.length > 0) {
    error.details.forEach(({ field, message }, index) => {
      form.setError(
        field as FieldPath<TValues>,
        { type: 'server', message },
        { shouldFocus: index === 0 },
      );
    });
    toast.error('Revisa los campos marcados');
    return;
  }
  const message = getErrorMessage(error);
  form.setError('root.server', { type: 'server', message });
  toast.error(message);
}

/** Error general del formulario (por ejemplo un 409 del API). */
export function FormRootError({ className }: { className?: string }) {
  const {
    formState: { errors },
  } = useFormContext();
  const message = errors.root?.server?.message;
  if (!message) return null;
  return (
    <div
      role="alert"
      className={cn(
        'flex items-start gap-2 rounded-md border border-destructive/30 bg-danger-soft px-3 py-2 text-sm text-destructive',
        className,
      )}
    >
      <AlertCircle className="mt-0.5 size-4 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
