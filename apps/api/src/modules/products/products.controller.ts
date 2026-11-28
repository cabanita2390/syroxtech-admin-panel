import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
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
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiProduces,
  ApiTags,
} from '@nestjs/swagger';
import type { Response } from 'express';
import { ApiPaginatedResponse } from '../../common/dto/paginated-response.dto.js';
import { setCsvDownload, toCsv } from '../../common/export/csv.js';
import { BusinessCalendarService } from '../../common/time/business-calendar.js';
import { productsCsvColumns } from './products.csv.js';
import { ProductsService } from './products.service.js';
import {
  CreateProductDto,
  ProductDto,
  ProductListQueryDto,
  UpdateProductDto,
} from './dto/product.dto.js';

@ApiTags('products')
@ApiBearerAuth()
@Controller('products')
export class ProductsController {
  constructor(
    private readonly products: ProductsService,
    private readonly calendar: BusinessCalendarService,
  ) {}

  @Get()
  @ApiOperation({
    summary: 'Lista productos',
    description:
      'Búsqueda por nombre y filtros opcionales (status, brandId, categoryId). sortBy: name | price | status | gender | brand | category | createdAt',
  })
  @ApiPaginatedResponse(ProductDto)
  findAll(@Query() query: ProductListQueryDto) {
    return this.products.findAll(query);
  }

  // Antes de `:id`: si no, "export" se tomaría como un id.
  @Get('export')
  @ApiOperation({
    summary: 'Exporta productos a CSV',
    description:
      'Mismos parámetros que el listado (búsqueda, filtros y orden), sin paginar (máximo 10.000 filas). CSV UTF-8 con BOM para Excel.',
  })
  @ApiProduces('text/csv')
  @ApiOkResponse({ description: 'Archivo productos-AAAA-MM-DD.csv' })
  async export(@Query() query: ProductListQueryDto, @Res({ passthrough: true }) res: Response) {
    setCsvDownload(res, 'productos', this.calendar.today());
    return toCsv(productsCsvColumns(this.calendar), await this.products.findForExport(query));
  }

  @Get(':id')
  @ApiOkResponse({ type: ProductDto })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.products.findOne(id);
  }

  @Post()
  @ApiCreatedResponse({ type: ProductDto })
  @ApiBadRequestResponse({ description: 'Datos inválidos, o la marca o la categoría no existen' })
  create(@Body() dto: CreateProductDto) {
    return this.products.create(dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: ProductDto })
  @ApiNotFoundResponse()
  @ApiBadRequestResponse({ description: 'Datos inválidos, o la marca o la categoría no existen' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateProductDto) {
    return this.products.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'El producto tiene ventas asociadas' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.products.remove(id);
  }
}
