import { Body, Controller, Get, Param, ParseUUIDPipe, Post, Query } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ListQueryDto } from '../../common/dto/list-query.dto.js';
import { ApiPaginatedResponse } from '../../common/dto/paginated-response.dto.js';
import { CreateSaleDto, SaleDetailDto, SaleDto } from './dto/sale.dto.js';
import { SalesService } from './sales.service.js';

@ApiTags('sales')
@ApiBearerAuth()
@Controller('sales')
export class SalesController {
  constructor(private readonly sales: SalesService) {}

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
}
