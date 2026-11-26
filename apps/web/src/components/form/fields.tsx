'use client';

import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { currencySymbol } from '@/lib/format';
import { type BaseFieldProps, FormField } from './form-field';

/* Campos conectados a react-hook-form. Todos comparten FormField (etiqueta, error, a11y). */

interface TextFieldProps extends BaseFieldProps {
  type?: 'text' | 'email' | 'password' | 'url' | 'search';
  placeholder?: string;
  autoComplete?: string;
  autoFocus?: boolean;
}

export function TextField({
  type = 'text',
  placeholder,
  autoComplete,
  autoFocus,
  ...props
}: TextFieldProps) {
  return (
    <FormField {...props}>
      {(field, control) => (
        <Input
          {...control}
          type={type}
          placeholder={placeholder}
          autoComplete={autoComplete}
          autoFocus={autoFocus}
          name={field.name}
          ref={field.ref}
          onBlur={field.onBlur}
          value={(field.value as string | null | undefined) ?? ''}
          onChange={field.onChange}
        />
      )}
    </FormField>
  );
}

interface TextareaFieldProps extends BaseFieldProps {
  placeholder?: string;
  rows?: number;
}

export function TextareaField({ placeholder, rows = 3, ...props }: TextareaFieldProps) {
  return (
    <FormField {...props}>
      {(field, control) => (
        <Textarea
          {...control}
          placeholder={placeholder}
          rows={rows}
          name={field.name}
          ref={field.ref}
          onBlur={field.onBlur}
          value={(field.value as string | null | undefined) ?? ''}
          onChange={field.onChange}
        />
      )}
    </FormField>
  );
}

interface NumberFieldProps extends BaseFieldProps {
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number | 'any';
  /** Contenido a la izquierda del input (por ejemplo el símbolo de moneda). */
  prefix?: string;
}

/** Input numérico: guarda `number` en el formulario (o `undefined` si está vacío). */
export function NumberField({
  placeholder,
  min,
  max,
  step = 1,
  prefix,
  ...props
}: NumberFieldProps) {
  return (
    <FormField {...props}>
      {(field, control) => (
        <div className="relative">
          {prefix && (
            <span className="pointer-events-none absolute inset-y-0 left-3 flex items-center text-sm text-muted-foreground">
              {prefix}
            </span>
          )}
          <Input
            {...control}
            type="number"
            inputMode="decimal"
            placeholder={placeholder}
            min={min}
            max={max}
            step={step}
            className={prefix ? (prefix.length > 2 ? 'pl-12' : 'pl-8') : undefined}
            name={field.name}
            ref={field.ref}
            onBlur={field.onBlur}
            value={typeof field.value === 'number' && !Number.isNaN(field.value) ? field.value : ''}
            onChange={(event) =>
              field.onChange(event.target.value === '' ? undefined : event.target.valueAsNumber)
            }
          />
        </div>
      )}
    </FormField>
  );
}

/** Monto en la moneda configurada (NEXT_PUBLIC_CURRENCY), con 2 decimales. */
export function MoneyField(props: Omit<NumberFieldProps, 'step' | 'prefix' | 'min'>) {
  return <NumberField {...props} step={0.01} min={0} prefix={currencySymbol} />;
}

export interface SelectOption {
  value: string;
  label: string;
}

interface SelectFieldProps extends BaseFieldProps {
  options: SelectOption[];
  placeholder?: string;
  /**
   * Agrega una opción que representa `null` (por ejemplo "Principal (sin padre)").
   * Radix Select no admite el valor vacío, así que se usa un valor centinela.
   */
  nullOption?: string;
}

const NULL_VALUE = '__null__';

export function SelectField({ options, placeholder, nullOption, ...props }: SelectFieldProps) {
  return (
    <FormField {...props}>
      {(field, control) => {
        const value = field.value as string | null | undefined;
        return (
          <Select
            name={field.name}
            disabled={control.disabled}
            value={value ?? (nullOption ? NULL_VALUE : '')}
            onValueChange={(next) => field.onChange(next === NULL_VALUE ? null : next)}
          >
            <SelectTrigger
              id={control.id}
              ref={field.ref}
              onBlur={field.onBlur}
              aria-invalid={control['aria-invalid']}
              aria-describedby={control['aria-describedby']}
              className="w-full"
            >
              <SelectValue placeholder={placeholder} />
            </SelectTrigger>
            <SelectContent>
              {nullOption && <SelectItem value={NULL_VALUE}>{nullOption}</SelectItem>}
              {options.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );
      }}
    </FormField>
  );
}

export function CheckboxField(props: BaseFieldProps) {
  return (
    <FormField {...props} inlineLabel>
      {(field, control) => (
        <Checkbox
          {...control}
          name={field.name}
          ref={field.ref}
          onBlur={field.onBlur}
          checked={Boolean(field.value)}
          onCheckedChange={(checked) => field.onChange(checked === true)}
        />
      )}
    </FormField>
  );
}
