'use client';

import { Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts';
import {
  type ChartConfig,
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from '@/components/ui/chart';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDayMonth, formatLongDay, formatMoney } from '@/lib/format';
import type { DailySales } from './api';

const config = {
  revenue: { label: 'Ingresos', color: 'var(--chart-1)' },
} satisfies ChartConfig;

/** Montos cortos para el eje: "$12k". */
const compactMoney = (value: number) =>
  value >= 1000 ? `$${Math.round(value / 100) / 10}k` : `$${value}`;

/**
 * Ingresos por día del período (solo ventas pagadas, como las tarjetas). Los colores
 * salen de variables CSS, así que el gráfico respeta el modo oscuro.
 */
export function SalesChart({ data, loading }: { data?: DailySales[]; loading: boolean }) {
  if (loading || !data) return <Skeleton className="h-64 w-full" />;
  const total = data.reduce((sum, day) => sum + day.revenue, 0);

  return (
    <figure aria-label="Ingresos por día">
      <ChartContainer config={config} className="aspect-auto h-64 w-full">
        <BarChart data={data} margin={{ left: 4, right: 12, top: 8 }}>
          <CartesianGrid vertical={false} />
          <XAxis
            dataKey="date"
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            minTickGap={24}
            tickFormatter={formatDayMonth}
          />
          <YAxis
            tickLine={false}
            axisLine={false}
            width={48}
            tickFormatter={compactMoney}
            allowDecimals={false}
          />
          <ChartTooltip
            cursor={{ fill: 'var(--muted)', opacity: 0.6 }}
            content={
              <ChartTooltipContent
                labelFormatter={(_, payload) => {
                  const day = payload?.[0]?.payload as DailySales | undefined;
                  return day
                    ? `${formatLongDay(day.date)} · ${day.salesCount} ${day.salesCount === 1 ? 'venta' : 'ventas'}`
                    : '';
                }}
                formatter={(value) => (
                  <span className="flex w-full justify-between gap-4">
                    <span className="text-muted-foreground">Ingresos</span>
                    <span className="font-medium tabular-nums">{formatMoney(Number(value))}</span>
                  </span>
                )}
              />
            }
          />
          <Bar
            dataKey="revenue"
            fill="var(--color-revenue)"
            radius={[4, 4, 0, 0]}
            maxBarSize={28}
          />
        </BarChart>
      </ChartContainer>
      <figcaption className="sr-only">
        Ingresos del período: {formatMoney(total)}, en {data.length} días.
      </figcaption>
    </figure>
  );
}
