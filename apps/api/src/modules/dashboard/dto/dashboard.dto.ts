import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { SaleDto } from '../../sales/dto/sale.dto.js';

export class DashboardQueryDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 365, default: 30, description: 'Días del período' })
  @IsOptional()
  @Type(() => Number)
  @IsInt({ message: 'days debe ser un número entero' })
  @Min(1, { message: 'days debe ser al menos 1' })
  @Max(365, { message: 'days no puede ser mayor a 365' })
  days: number = 30;
}

export class SalesMetricsDto {
  @ApiProperty({ example: 12, description: 'Ventas no canceladas' })
  salesCount: number;

  @ApiProperty({
    example: 25480.5,
    description: 'Suma del total de las ventas pagadas y no canceladas',
  })
  revenue: number;

  @ApiProperty({ example: 2123.38, description: 'Ingresos / ventas pagadas (0 si no hay)' })
  averageTicket: number;
}

export class DailySalesDto {
  @ApiProperty({
    example: '2026-11-27',
    description: 'Día en la zona del negocio (BUSINESS_TIMEZONE), YYYY-MM-DD',
  })
  date: string;

  @ApiProperty({ description: 'Ventas no canceladas del día' })
  salesCount: number;

  @ApiProperty({ description: 'Ingresos del día (solo ventas pagadas)' })
  revenue: number;
}

export class TopProductDto {
  @ApiProperty({ format: 'uuid' })
  productId: string;

  @ApiProperty({ example: 'Tenis Runner Pro' })
  name: string;

  @ApiProperty({ type: String, nullable: true })
  imageUrl: string | null;

  @ApiProperty({ example: 7, description: 'Unidades vendidas (ventas no canceladas)' })
  unitsSold: number;

  @ApiProperty({ example: 9093, description: 'Suma de cantidad × precio unitario congelado' })
  revenue: number;
}

export class DashboardSummaryDto {
  @ApiProperty({ example: 30 })
  periodDays: number;

  @ApiProperty({ description: 'Inicio del período (00:00 del primer día, hora del negocio)' })
  periodStart: Date;

  @ApiProperty({ type: SalesMetricsDto, description: 'Métricas de los últimos `periodDays` días' })
  period: SalesMetricsDto;

  @ApiProperty({ type: SalesMetricsDto, description: 'Métricas históricas' })
  allTime: SalesMetricsDto;

  @ApiProperty({ type: [SaleDto], description: 'Las 5 ventas más recientes' })
  recentSales: SaleDto[];

  @ApiProperty({ type: [TopProductDto], description: 'Top 5 productos por unidades vendidas' })
  topProducts: TopProductDto[];

  @ApiProperty({
    type: [DailySalesDto],
    description:
      'Ventas e ingresos por día del período (días sin ventas en 0). Suma lo mismo que `period`.',
  })
  daily: DailySalesDto[];
}
