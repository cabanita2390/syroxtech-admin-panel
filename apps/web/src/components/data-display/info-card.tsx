import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** Tarjeta de solo lectura con título (bloques del detalle de un registro). */
export function InfoCard({
  title,
  children,
  className,
}: {
  title: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={cn('rounded-lg border p-4', className)}>
      <h3 className="mb-3 text-sm font-semibold">{title}</h3>
      {children}
    </section>
  );
}

export interface InfoItem {
  label: string;
  value: ReactNode;
}

/** Lista de pares etiqueta / valor, en una o dos columnas. */
export function InfoList({ items, columns = 1 }: { items: InfoItem[]; columns?: 1 | 2 }) {
  return (
    <dl className={cn('grid gap-3 text-sm', columns === 2 && 'sm:grid-cols-2')}>
      {items.map((item) => (
        <div key={item.label} className="grid gap-0.5">
          <dt className="text-xs text-muted-foreground">{item.label}</dt>
          <dd className="min-w-0 font-medium break-words">{item.value}</dd>
        </div>
      ))}
    </dl>
  );
}
