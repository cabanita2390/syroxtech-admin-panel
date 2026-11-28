'use client';

import { DollarSign, Receipt, ShoppingCart, Wallet } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { MediaCell, StatusBadge } from '@/components/data-table';
import { StatCard } from '@/components/data-display/stat-card';
import { ErrorState } from '@/components/feedback/error-state';
import { PageHeader } from '@/components/layout/page-header';
import { Skeleton } from '@/components/ui/skeleton';
import { SALE_STATUS } from '@/features/sales/api';
import { getErrorMessage } from '@/lib/api/errors';
import { formatDateTime, formatMoney, initials } from '@/lib/format';
import { cn } from '@/lib/utils';
import { type DashboardSummary, useDashboardSummary } from './api';
import { SalesChart } from './sales-chart';

const plural = (count: number, singular: string, pluralForm: string) =>
  `${count} ${count === 1 ? singular : pluralForm}`;

/** Inicio: métricas del período, ventas recientes y productos más vendidos (sin inventario). */
export function DashboardPage() {
  const query = useDashboardSummary();
  const data = query.data;
  const loading = query.isPending;

  if (query.isError) {
    return (
      <>
        <PageHeader title="Inicio" />
        <ErrorState
          title="No se pudo cargar el resumen"
          message={getErrorMessage(query.error)}
          onRetry={() => void query.refetch()}
        />
      </>
    );
  }

  const days = data?.periodDays ?? 30;
  return (
    <>
      <PageHeader title="Inicio" description={`Resumen de los últimos ${days} días`} />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Ventas"
          icon={ShoppingCart}
          loading={loading}
          value={String(data?.period.salesCount ?? 0)}
          hint={data && `${plural(data.allTime.salesCount, 'venta', 'ventas')} en total`}
        />
        <StatCard
          label="Ingresos"
          icon={DollarSign}
          loading={loading}
          value={formatMoney(data?.period.revenue ?? 0)}
          hint="Solo ventas pagadas"
        />
        <StatCard
          label="Ticket promedio"
          icon={Receipt}
          loading={loading}
          value={formatMoney(data?.period.averageTicket ?? 0)}
          hint={data && `Histórico: ${formatMoney(data.allTime.averageTicket)}`}
        />
        <StatCard
          label="Ingresos totales"
          icon={Wallet}
          loading={loading}
          value={formatMoney(data?.allTime.revenue ?? 0)}
          hint="Desde la primera venta"
        />
      </div>

      <div className="mt-6">
        <Panel title="Ingresos por día">
          <SalesChart data={data?.daily} loading={loading} />
        </Panel>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Panel
          title="Ventas Recientes"
          action={
            <Link href="/ventas" className="text-sm text-muted-foreground hover:text-foreground">
              Ver todas
            </Link>
          }
        >
          <RecentSales sales={data?.recentSales} loading={loading} />
        </Panel>
        <Panel title="Productos Más Vendidos">
          <TopProducts products={data?.topProducts} loading={loading} />
        </Panel>
      </div>
    </>
  );
}

function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="rounded-xl border bg-card p-4 shadow-sm md:p-6">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 className="text-base font-semibold">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function ListSkeleton() {
  return (
    <ul className="grid gap-3" aria-busy>
      {Array.from({ length: 5 }, (_, index) => (
        <li key={index} className="flex items-center gap-3">
          <Skeleton className="size-9 rounded-full" />
          <div className="grid flex-1 gap-1.5">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-3 w-24" />
          </div>
          <Skeleton className="h-4 w-16" />
        </li>
      ))}
    </ul>
  );
}

function EmptyMessage({ children }: { children: ReactNode }) {
  return <p className="py-10 text-center text-sm text-muted-foreground">{children}</p>;
}

function RecentSales({
  sales,
  loading,
}: {
  sales?: DashboardSummary['recentSales'];
  loading: boolean;
}) {
  if (loading) return <ListSkeleton />;
  if (!sales?.length) return <EmptyMessage>Todavía no hay ventas registradas.</EmptyMessage>;

  return (
    <ul className="-mx-2 grid">
      {sales.map((sale) => (
        <li key={sale.id}>
          <Link
            href={`/ventas?venta=${sale.id}` as Route}
            className="flex items-center gap-3 rounded-lg px-2 py-2.5 transition-colors hover:bg-muted/60 focus-visible:bg-muted/60 focus-visible:outline-none"
            aria-label={`Ver detalle de la orden ${sale.orderNumber}`}
          >
            <span
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-muted text-xs font-medium text-muted-foreground"
              aria-hidden
            >
              {initials(sale.customer.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">{sale.customer.name}</p>
              <p className="truncate text-xs text-muted-foreground">
                <span className="font-mono">#{sale.orderNumber}</span> ·{' '}
                {formatDateTime(sale.createdAt)}
              </p>
            </div>
            <div className="grid justify-items-end gap-1">
              <span
                className={cn(
                  'text-sm font-semibold tabular-nums',
                  sale.status === 'CANCELLED'
                    ? 'text-muted-foreground line-through'
                    : 'text-success',
                )}
              >
                {formatMoney(sale.total)}
              </span>
              <StatusBadge value={sale.status} map={SALE_STATUS} />
            </div>
          </Link>
        </li>
      ))}
    </ul>
  );
}

function TopProducts({
  products,
  loading,
}: {
  products?: DashboardSummary['topProducts'];
  loading: boolean;
}) {
  if (loading) return <ListSkeleton />;
  // Texto tomado del Figma (único estado vacío que muestra).
  if (!products?.length) return <EmptyMessage>No hay productos top para mostrar.</EmptyMessage>;

  return (
    <ol className="grid gap-3">
      {products.map((product, index) => (
        <li key={product.productId} className="flex items-center gap-3">
          <span className="w-4 shrink-0 text-sm font-medium text-muted-foreground tabular-nums">
            {index + 1}
          </span>
          <div className="min-w-0 flex-1">
            <MediaCell
              src={product.imageUrl}
              title={product.name}
              subtitle={plural(product.unitsSold, 'unidad vendida', 'unidades vendidas')}
            />
          </div>
          <span className="text-sm font-medium tabular-nums">{formatMoney(product.revenue)}</span>
        </li>
      ))}
    </ol>
  );
}
