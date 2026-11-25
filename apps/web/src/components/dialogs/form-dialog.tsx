'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { Loader2 } from 'lucide-react';
import { type ReactNode, useId } from 'react';
import { type DefaultValues, type FieldValues, useForm, type UseFormReturn } from 'react-hook-form';
import type { z } from 'zod';
import { Form, FormRootError } from '@/components/form';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { cn } from '@/lib/utils';

interface FormDialogProps<TSchema extends z.ZodType<FieldValues, FieldValues>> {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description?: string;
  schema: TSchema;
  /** Valores iniciales: vacíos para crear, los del registro para editar. */
  defaultValues: DefaultValues<z.input<TSchema>>;
  /** Si falla con un error del API, el formulario muestra los errores y el diálogo sigue abierto. */
  onSubmit: (values: z.output<TSchema>) => Promise<unknown>;
  submitLabel?: string;
  size?: 'sm' | 'md' | 'lg';
  /** Campos del formulario, o una función que recibe el form (para valores derivados). */
  children:
    ReactNode | ((form: UseFormReturn<z.input<TSchema>, unknown, z.output<TSchema>>) => ReactNode);
}

const sizes = { sm: 'sm:max-w-md', md: 'sm:max-w-lg', lg: 'sm:max-w-2xl' };

/**
 * Diálogo con formulario validado por Zod. Sirve igual para crear y para editar:
 * solo cambian el título, los valores iniciales y `onSubmit`.
 */
export function FormDialog<TSchema extends z.ZodType<FieldValues, FieldValues>>({
  open,
  onOpenChange,
  title,
  description,
  size = 'sm',
  ...props
}: FormDialogProps<TSchema>) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className={cn('max-h-[90vh] overflow-y-auto', sizes[size])}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          {description && <DialogDescription>{description}</DialogDescription>}
        </DialogHeader>
        {/* DialogContent se desmonta al cerrar: cada apertura crea un formulario limpio. */}
        <FormDialogBody {...props} onDone={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  );
}

function FormDialogBody<TSchema extends z.ZodType<FieldValues, FieldValues>>({
  schema,
  defaultValues,
  onSubmit,
  submitLabel = 'Guardar',
  children,
  onDone,
}: Pick<
  FormDialogProps<TSchema>,
  'schema' | 'defaultValues' | 'onSubmit' | 'submitLabel' | 'children'
> & { onDone: () => void }) {
  const formId = useId();
  const form = useForm<z.input<TSchema>, unknown, z.output<TSchema>>({
    resolver: zodResolver(schema),
    defaultValues,
  });
  const { isSubmitting } = form.formState;

  return (
    <>
      <Form
        id={formId}
        form={form}
        className="grid gap-4"
        onSubmit={async (values) => {
          await onSubmit(values);
          onDone();
        }}
      >
        <FormRootError />
        {typeof children === 'function' ? children(form) : children}
      </Form>
      <DialogFooter>
        <Button type="submit" form={formId} disabled={isSubmitting}>
          {isSubmitting && <Loader2 className="size-4 animate-spin" />}
          {submitLabel}
        </Button>
      </DialogFooter>
    </>
  );
}
