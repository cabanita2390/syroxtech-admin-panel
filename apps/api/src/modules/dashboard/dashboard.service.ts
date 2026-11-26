import { Injectable } from '@nestjs/common';
import { Prisma, SaleStatus } from '../../generated/prisma/client.js';
import { PrismaService } from '../../prisma/prisma.service.js';
import { SalesService } from '../sales/sales.service.js';
import type { DashboardSummaryDto, SalesMetricsDto, TopProductDto } from './dto/dashboard.dto.js';

const RECENT_SALES = 5;
const TOP_PRODUCTS = 5;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Las ventas canceladas no cuentan en ninguna métrica. */
const notCancelled = { status: { not: SaleStatus.CANCELLED } } satisfies Prisma.SaleWhereInput;

@Injectable()
export class DashboardService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly sales: SalesService,
  ) {}

  async summary(days: number): Promise<DashboardSummaryDto> {
    const periodStart = new Date(Date.now() - days * DAY_MS);
    const [period, allTime, recentSales, topProducts] = await Promise.all([
      this.metrics({ createdAt: { gte: periodStart } }),
      this.metrics({}),
      this.sales.findRecent(RECENT_SALES),
      this.topProducts(),
    ]);
    return { periodDays: days, periodStart, period, allTime, recentSales, topProducts };
  }

  /**
   * Ventas = no canceladas. Ingresos = solo las pagadas (una venta pendiente o con pago
   * fallido todavía no es dinero recibido). Ticket promedio = ingresos / ventas pagadas.
   */
  private async metrics(where: Prisma.SaleWhereInput): Promise<SalesMetricsDto> {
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
  private async topProducts(): Promise<TopProductDto[]> {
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
      GROUP BY p.id
      ORDER BY "unitsSold" DESC, revenue DESC, p.name
      LIMIT ${TOP_PRODUCTS}
    `);
    return rows.map((row) => ({ ...row, revenue: Number(row.revenue) }));
  }
}
