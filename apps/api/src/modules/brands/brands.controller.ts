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
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ListQueryDto } from '../../common/dto/list-query.dto.js';
import { ApiPaginatedResponse } from '../../common/dto/paginated-response.dto.js';
import { BrandsService } from './brands.service.js';
import { BrandDto, CreateBrandDto, UpdateBrandDto } from './dto/brand.dto.js';

@ApiTags('brands')
@ApiBearerAuth()
@Controller('brands')
export class BrandsController {
  constructor(private readonly brands: BrandsService) {}

  @Get()
  @ApiOperation({
    summary: 'Lista marcas',
    description: 'Búsqueda por nombre. sortBy: name | productsCount | createdAt',
  })
  @ApiPaginatedResponse(BrandDto)
  findAll(@Query() query: ListQueryDto) {
    return this.brands.findAll(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: BrandDto })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.brands.findOne(id);
  }

  @Post()
  @ApiCreatedResponse({ type: BrandDto })
  @ApiConflictResponse({ description: 'Ya existe una marca con ese nombre' })
  create(@Body() dto: CreateBrandDto) {
    return this.brands.create(dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: BrandDto })
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'Ya existe una marca con ese nombre' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateBrandDto) {
    return this.brands.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'La marca tiene productos asociados' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.brands.remove(id);
  }
}
