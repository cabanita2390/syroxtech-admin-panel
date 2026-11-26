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
  ApiBadRequestResponse,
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
import { CategoriesService } from './categories.service.js';
import { CategoryDto, CreateCategoryDto, UpdateCategoryDto } from './dto/category.dto.js';

@ApiTags('categories')
@ApiBearerAuth()
@Controller('categories')
export class CategoriesController {
  constructor(private readonly categories: CategoriesService) {}

  @Get()
  @ApiOperation({
    summary: 'Lista categorías',
    description:
      'Búsqueda por nombre. sortBy: hierarchy (default: cada padre seguido de sus hijas, por posición) | position | name | subcategoriesCount | parent | createdAt',
  })
  @ApiPaginatedResponse(CategoryDto)
  findAll(@Query() query: ListQueryDto) {
    return this.categories.findAll(query);
  }

  @Get(':id')
  @ApiOkResponse({ type: CategoryDto })
  @ApiNotFoundResponse()
  findOne(@Param('id', ParseUUIDPipe) id: string) {
    return this.categories.findOne(id);
  }

  @Post()
  @ApiCreatedResponse({ type: CategoryDto })
  @ApiBadRequestResponse({ description: 'Datos inválidos o categoría padre inválida' })
  create(@Body() dto: CreateCategoryDto) {
    return this.categories.create(dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: CategoryDto })
  @ApiNotFoundResponse()
  @ApiBadRequestResponse({ description: 'Datos inválidos o categoría padre inválida' })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCategoryDto) {
    return this.categories.update(id, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiNoContentResponse()
  @ApiNotFoundResponse()
  @ApiConflictResponse({ description: 'La categoría tiene subcategorías o productos asociados' })
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.categories.remove(id);
  }
}
