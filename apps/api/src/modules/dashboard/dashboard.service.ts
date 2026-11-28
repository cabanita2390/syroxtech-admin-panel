import { Injectable } from '@nestjs/common';
import { Prisma, SaleStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SalesService } from '../sales/sales.service.js';
import type {
  DailySalesDto,
  DashboardSummaryDto,
  SalesMetricsDto,
  TopProductDto,
} from './dto/dashboard.dto.js';

const RECENT_SALES = 5;
const TOP_PRODUCTS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

const isoDay = (date: Date) => date.toISOString().slice(0, 10);
const startOfUtcDay = (date: Date) =>
  Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());

/** Las ventas canceladas no cuentan en ninguna métrica. */
const notCancelled = { status: { not: SaleStatus.CANCELLED } } satisfies Prisma.SaleWhereInput;

/** Rango de fechas [from, to) sobre la fecha de la venta; sin límites = todo el historial. */
export interface DateRange {
  from?: Date;
  to?: Date;
}

const inRange = ({ from, to }: DateRange = {}): Prisma.SaleWhereInput =>
  from || to ? { createdAt: { ...(from && { gte: from }), ...(to && { lt: to }) } } : {};

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sales: SalesService,
  ) {}

  async summary(days: number): Promise<DashboardSummaryDto> {
    const periodStart = new Date(Date.now() - days * DAY_MS);
    const [period, allTime, recentSales, topProducts, daily] = await Promise.all([
      this.metrics({ from: periodStart }),
      this.metrics(),
      this.sales.findRecent(RECENT_SALES),
      this.topProducts({ limit: TOP_PRODUCTS }),
      this.daily(periodStart),
    ]);
    return { periodDays: days, periodStart, period, allTime, recentSales, topProducts, daily };
  }

  /**
   * Serie diaria (día UTC) con el mismo filtro que las métricas del período: desde
   * `periodStart`, sin canceladas, e ingresos solo de ventas pagadas. Así el gráfico
   * suma exactamente lo que muestran las tarjetas. Los días sin ventas van en 0.
   */
  private async daily(periodStart: Date): Promise<DailySalesDto[]> {
    const rows = await this.prisma.$queryRaw<
      { date: string; salesCount: number; revenue: Prisma.Decimal | null }[]
    >(Prisma.sql`
      SELECT to_char(s.created_at, 'YYYY-MM-DD') AS date,
             COUNT(*)::int AS "salesCount",
             SUM(s.total) FILTER (WHERE s.payment_status = 'PAID') AS revenue
      FROM sales s
      WHERE s.status <> 'CANCELLED' AND s.created_at >= ${periodStart}
      GROUP BY 1
    `);
    const byDay = new Map(rows.map((row) => [row.date, row]));
    const series: DailySalesDto[] = [];
    for (let day = startOfUtcDay(periodStart); day <= Date.now(); day += DAY_MS) {
      const date = isoDay(new Date(day));
      const row = byDay.get(date);
      series.push({
        date,
        salesCount: row?.salesCount ?? 0,
        revenue: row?.revenue ? Number(row.revenue) : 0,
      });
    }
    return series;
  }

  /**
   * Ventas = no canceladas. Ingresos = solo las pagadas (una venta pendiente o con pago
   * fallido todavía no es dinero recibido). Ticket promedio = ingresos / ventas pagadas.
   * Público: el asistente de IA usa las mismas reglas para cualquier rango.
   */
  async metrics(range: DateRange = {}): Promise<SalesMetricsDto> {
    const where = inRange(range);
    const [salesCount, paid] = await Promise.all([
      this.prisma.sale.count({ where: { ...where, ...notCancelled } }),
      this.prisma.sale.aggregate({
        where: { ...where, ...notCancelled, paymentStatus: 'PAID' },
        _count: true,
        _sum: { total: true },
      }),
    ]);
    const revenue = paid._sum.total?.toNumber() ?? 0;
    const averageTicket = paid._count > 0 ? Math.round((revenue / paid._count) * 100) / 100 : 0;
    return { salesCount, revenue, averageTicket };
  }

  /** Top por unidades (desde SaleItem, con el precio congelado de cada venta). */
  async topProducts({ from, to, limit }: DateRange & { limit: number }): Promise<TopProductDto[]> {
    const rows = await this.prisma.$queryRaw<
      {
        productId: string;
        name: string;
        imageUrl: string | null;
        unitsSold: number;
        revenue: Prisma.Decimal;
      }[]
    >(Prisma.sql`
      SELECT p.id AS "productId", p.name, p.image_url AS "imageUrl",
             SUM(si.quantity)::int AS "unitsSold",
             SUM(si.quantity * si.unit_price) AS revenue
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      JOIN products p ON p.id = si.product_id
      WHERE s.status <> 'CANCELLED'
        ${from ? Prisma.sql`AND s.created_at >= ${from}` : Prisma.empty}
        ${to ? Prisma.sql`AND s.created_at < ${to}` : Prisma.empty}
      GROUP BY p.id
      ORDER BY "unitsSold" DESC, revenue DESC, p.name
      LIMIT ${limit}
    `);
    return rows.map((row) => ({ ...row, revenue: Number(row.revenue) }));
  }
}
