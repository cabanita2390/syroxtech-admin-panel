import type { LucideIcon } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';

interface StatCardProps {
  label: string;
  value: string;
  icon: LucideIcon;
  /** Texto secundario bajo el valor (por ejemplo el total histórico). */
  hint?: string;
  loading?: boolean;
}

/** Tarjeta de métrica (KPI) con estado de carga. */
export function StatCard({ label, value, icon: Icon, hint, loading = false }: StatCardProps) {
  return (
    <section className="rounded-xl border bg-card p-5 shadow-sm" aria-busy={loading}>
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-medium text-muted-foreground">{label}</h2>
        <Icon className="size-4 text-muted-foreground" aria-hidden />
      </div>
      {loading ? (
        <>
          <Skeleton className="mt-3 h-8 w-28" />
          <Skeleton className="mt-2 h-3 w-36" />
        </>
      ) : (
        <>
          <p className="mt-2 text-2xl font-bold tabular-nums">{value}</p>
          {hint && <p className="mt-1 text-xs text-muted-foreground">{hint}</p>}
        </>
      )}
    </section>
  );
}
