import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils';

const statusBadge = cva(
  'inline-flex items-center rounded-md border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        neutral: 'border-border bg-muted text-muted-foreground',
        outline: 'border-border bg-transparent text-foreground',
        success: 'border-success/30 bg-success-soft text-success',
        info: 'border-info/30 bg-info-soft text-info',
        warning: 'border-warning/30 bg-warning-soft text-warning',
        danger: 'border-destructive/30 bg-danger-soft text-destructive',
        solid: 'border-transparent bg-primary text-primary-foreground',
        'solid-danger': 'border-transparent bg-destructive text-white',
      },
    },
    defaultVariants: { variant: 'neutral' },
  },
);

export type StatusVariant = NonNullable<VariantProps<typeof statusBadge>['variant']>;

/** Mapa valor → etiqueta y variante, declarado una vez por enum (estado, pago, etc.). */
export type StatusMap<TValue extends string> = Record<
  TValue,
  { label: string; variant: StatusVariant }
>;

interface StatusBadgeProps<TValue extends string> {
  value: TValue;
  map: StatusMap<TValue>;
  className?: string;
}

export function StatusBadge<TValue extends string>({
  value,
  map,
  className,
}: StatusBadgeProps<TValue>) {
  const entry = map[value] ?? { label: value, variant: 'neutral' as const };
  return (
    <span className={cn(statusBadge({ variant: entry.variant }), className)}>{entry.label}</span>
  );
}

/** Badge suelto (sin mapa) con las mismas variantes. */
export function Pill({
  children,
  variant,
  className,
}: {
  children: React.ReactNode;
  variant?: StatusVariant;
  className?: string;
}) {
  return <span className={cn(statusBadge({ variant }), className)}>{children}</span>;
}
