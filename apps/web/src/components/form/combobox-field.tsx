'use client';

import { Check, ChevronsUpDown, Loader2 } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from '@/components/ui/command';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { cn } from '@/lib/utils';
import { type BaseFieldProps, FormField } from './form-field';

export interface ComboboxOption<TMeta = unknown> {
  value: string;
  label: string;
  description?: string;
  /** Datos extra de la opción (por ejemplo el precio de un producto). */
  meta?: TMeta;
}

/** Hook de búsqueda remota: recibe el texto (con debounce) y devuelve las opciones. */
export type UseComboboxOptions<TMeta = unknown> = (search: string) => {
  options: ComboboxOption<TMeta>[];
  isLoading: boolean;
};

interface ComboboxFieldProps<TMeta> extends BaseFieldProps {
  useOptions: UseComboboxOptions<TMeta>;
  placeholder?: string;
  searchPlaceholder?: string;
  emptyText?: string;
  /** Opción ya seleccionada al editar (para mostrar su etiqueta antes de buscar). */
  initialOption?: ComboboxOption<TMeta> | null;
  onSelectOption?: (option: ComboboxOption<TMeta>) => void;
}

/**
 * Combobox con búsqueda del lado del servidor (Popover + Command). Guarda el `value`
 * (un id) en el formulario y recuerda la etiqueta de la opción elegida.
 */
export function ComboboxField<TMeta = unknown>({
  useOptions,
  placeholder = 'Seleccionar…',
  searchPlaceholder = 'Buscar…',
  emptyText = 'Sin resultados',
  initialOption = null,
  onSelectOption,
  ...props
}: ComboboxFieldProps<TMeta>) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState<ComboboxOption<TMeta> | null>(initialOption);
  const debouncedSearch = useDebouncedValue(search);
  const { options, isLoading } = useOptions(debouncedSearch);
  // Mientras corre el debounce o llega la respuesta no se muestran opciones viejas:
  // así un clic o Enter rápido no elige un resultado de la búsqueda anterior.
  const searching = isLoading || search !== debouncedSearch;

  return (
    <FormField {...props}>
      {(field, control) => {
        const value = field.value as string | null | undefined;
        const current =
          options.find((option) => option.value === value) ??
          (selected?.value === value ? selected : null);

        return (
          <Popover open={open} onOpenChange={setOpen}>
            <PopoverTrigger asChild>
              <Button
                {...control}
                ref={field.ref}
                type="button"
                variant="outline"
                role="combobox"
                aria-expanded={open}
                onBlur={field.onBlur}
                className={cn(
                  'w-full justify-between font-normal',
                  !current && 'text-muted-foreground',
                  control['aria-invalid'] && 'border-destructive',
                )}
              >
                <span className="truncate">{current?.label ?? placeholder}</span>
                <ChevronsUpDown className="size-4 shrink-0 opacity-50" />
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-(--radix-popover-trigger-width) p-0" align="start">
              <Command shouldFilter={false}>
                <CommandInput
                  placeholder={searchPlaceholder}
                  value={search}
                  onValueChange={setSearch}
                />
                <CommandList>
                  {searching ? (
                    <div className="flex items-center justify-center gap-2 py-6 text-sm text-muted-foreground">
                      <Loader2 className="size-4 animate-spin" /> Buscando…
                    </div>
                  ) : (
                    <>
                      <CommandEmpty>{emptyText}</CommandEmpty>
                      <CommandGroup>
                        {options.map((option) => (
                          <CommandItem
                            key={option.value}
                            value={option.value}
                            onSelect={() => {
                              setSelected(option);
                              field.onChange(option.value);
                              onSelectOption?.(option);
                              setOpen(false);
                            }}
                          >
                            <Check
                              className={cn(
                                'size-4',
                                option.value === value ? 'opacity-100' : 'opacity-0',
                              )}
                            />
                            <div className="flex min-w-0 flex-col">
                              <span className="truncate">{option.label}</span>
                              {option.description && (
                                <span className="truncate text-xs text-muted-foreground">
                                  {option.description}
                                </span>
                              )}
                            </div>
                          </CommandItem>
                        ))}
                      </CommandGroup>
                    </>
                  )}
                </CommandList>
              </Command>
            </PopoverContent>
          </Popover>
        );
      }}
    </FormField>
  );
}
