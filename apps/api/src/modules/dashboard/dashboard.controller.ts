import { Controller, Get, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { DashboardService } from './dashboard.service.js';
import { DashboardQueryDto, DashboardSummaryDto } from './dto/dashboard.dto.js';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('dashboard')
export class DashboardController {
  constructor(private readonly dashboard: DashboardService) {}

  @Get('summary')
  @ApiOperation({
    summary: 'Resumen para la vista de Inicio',
    description:
      'Ventas e ingresos del período y totales, las 5 ventas más recientes y el top 5 de productos por unidades. Las ventas canceladas no cuentan; los ingresos solo suman ventas pagadas. Sin inventario (el stock está fuera del alcance).',
  })
  @ApiOkResponse({ type: DashboardSummaryDto })
  @ApiBadRequestResponse({ description: '`days` fuera de rango (1 a 365)' })
  summary(@Query() query: DashboardQueryDto) {
    return this.dashboard.summary(query.days);
  }
}
