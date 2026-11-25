'use client';

import { Eye, type LucideIcon, Pencil, Trash2 } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';

type Preset = 'view' | 'edit' | 'delete';

export interface RowAction {
  /** Acción predefinida (ícono y etiqueta) o una propia con `icon` y `label`. */
  type?: Preset;
  label?: string;
  icon?: LucideIcon;
  onClick?: () => void;
  /** Navega en lugar de ejecutar `onClick`. */
  href?: Route;
  destructive?: boolean;
}

const presets: Record<Preset, { label: string; icon: LucideIcon; destructive?: boolean }> = {
  view: { label: 'Ver', icon: Eye },
  edit: { label: 'Editar', icon: Pencil },
  delete: { label: 'Eliminar', icon: Trash2, destructive: true },
};

/** Botones de acción por fila (íconos con tooltip), configurables por recurso. */
export function RowActions({ actions }: { actions: RowAction[] }) {
  return (
    <div className="flex items-center justify-end gap-1">
      {actions.map((action, index) => {
        const preset = action.type ? presets[action.type] : undefined;
        const label = action.label ?? preset?.label ?? 'Acción';
        const Icon = action.icon ?? preset?.icon ?? Eye;
        const destructive = action.destructive ?? preset?.destructive;
        const className = cn('size-8', destructive && 'text-destructive hover:text-destructive');

        return (
          <Tooltip key={`${label}-${index}`}>
            <TooltipTrigger asChild>
              {action.href ? (
                <Button asChild variant="ghost" size="icon" className={className}>
                  <Link href={action.href} aria-label={label}>
                    <Icon className="size-4" />
                  </Link>
                </Button>
              ) : (
                <Button
                  variant="ghost"
                  size="icon"
                  className={className}
                  onClick={action.onClick}
                  aria-label={label}
                >
                  <Icon className="size-4" />
                </Button>
              )}
            </TooltipTrigger>
            <TooltipContent>{label}</TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}
