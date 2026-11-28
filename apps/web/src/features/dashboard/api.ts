'use client';

import { useQuery } from '@tanstack/react-query';
import { api } from '@/lib/api/client';
import type { Sale } from '@/features/sales/api';
import { sales } from '@/features/sales/api';

export interface SalesMetrics {
  salesCount: number;
  revenue: number;
  averageTicket: number;
}

export interface TopProduct {
  productId: string;
  name: string;
  imageUrl: string | null;
  unitsSold: number;
  revenue: number;
}

/** Un día (UTC) del período: ventas no canceladas e ingresos (solo pagadas). */
export interface DailySales {
  date: string;
  salesCount: number;
  revenue: number;
}

export interface DashboardSummary {
  periodDays: number;
  periodStart: string;
  period: SalesMetrics;
  allTime: SalesMetrics;
  recentSales: Sale[];
  topProducts: TopProduct[];
  daily: DailySales[];
}

/** Días del período que resume la vista de Inicio. */
export const DASHBOARD_PERIOD_DAYS = 30;

/**
 * Cuelga de la clave de ventas: al generar una venta se invalida `sales` y el
 * resumen se recalcula solo.
 */
export const dashboardKeys = {
  summary: (days: number) => [...sales.keys.all, 'dashboard', days] as const,
};

export function useDashboardSummary(days = DASHBOARD_PERIOD_DAYS) {
  return useQuery({
    queryKey: dashboardKeys.summary(days),
    queryFn: () => api.get<DashboardSummary>(`/dashboard/summary?days=${days}`),
  });
}
