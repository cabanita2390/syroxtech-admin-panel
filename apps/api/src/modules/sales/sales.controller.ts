import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Res,
} from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { type AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { ListQueryDto } from '../../common/dto/list-query.dto.js';
import { ApiPaginatedResponse } from '../../common/dto/paginated-response.dto.js';
import { setCsvDownload, toCsv } from '../../common/export/csv.js';
import { BusinessCalendarService } from '../../common/time/business-calendar.js';
import { CreateSaleDto, SaleDetailDto, SaleDto, UpdateSaleStatusDto } from './dto/sale.dto.js';
import { salesCsvColumns } from './sales.csv.js';
import { SalesService } from './sales.service.js';

@ApiTags('sales')
@ApiBearerAuth()
@Controller('sales')
export class SalesController {
  constructor(
    private readonly sales: SalesService,
    private readonly calendar: BusinessCalendarService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Lista ventas',
    description:
      'Búsqueda por nombre o email del cliente. sortBy: createdAt (default, desc) | customer | orderNumber | status | total | paymentStatus',
  })
  @ApiPaginatedResponse(SaleDto)
  findAll(@Query() query: ListQueryDto) {
    return this.sales.findAll(query);
  }

  // Antes de `:id`: si no, "export" se tomaría como un id.
  @Get('export')
  @ApiOperation({
    summary: 'Exporta ventas a CSV',
    description:
      'Mismos parámetros que el listado (búsqueda y orden), sin paginar (máximo 10.000 filas). CSV UTF-8 con BOM para Excel.',
  })
  @ApiProduces('text/csv')
  @ApiOkResponse({ description: 'Archivo ventas-AAAA-MM-DD.csv' })
  async export(@Query() query: ListQueryDto, @Res({ passthrough: true }) res: Response) {
    setCsvDownload(res, 'ventas', this.calendar.today());
    return toCsv(salesCsvColumns(this.calendar), await this.sales.findForExport(query));
  }

  @Get(':id')
  @ApiOperation({ summary: 'Detalle de una venta con sus ítems' })
  @ApiOkResponse({ type: SaleDetailDto })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.sales.findOne(id);
  }

  @Post()
  @ApiOperation({
    summary: 'Generar venta',
    description:
      'Crea la venta en una transacción: upsert del cliente por email, ítems con el precio actual y total calculado en el servidor. Estado inicial PREPARING, pago PAID.',
  })
  @ApiCreatedResponse({ type: SaleDetailDto })
  @ApiBadRequestResponse({ description: 'Datos inválidos o productos inexistentes o inactivos' })
  create(@Body() dto: CreateSaleDto) {
    return this.sales.create(dto);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Gestionar Orden: cambiar el estado',
    description:
      'Transiciones válidas: PREPARING → SHIPPED → DELIVERED, y CANCELLED desde PREPARING o SHIPPED. Registra el cambio en el historial con la nota opcional y el usuario.',
  })
  @ApiOkResponse({ type: SaleDetailDto })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Transición no permitida o la venta cambió entre medio' })
  updateStatus(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSaleStatusDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.sales.updateStatus(id, dto, user.id);
  }
}
