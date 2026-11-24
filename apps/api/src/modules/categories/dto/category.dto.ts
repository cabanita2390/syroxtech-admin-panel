import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { Trim } from '../../../common/dto/trim.js';

export class CreateCategoryDto {
  @ApiProperty({ example: 'Running', maxLength: 80 })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80)
  name: string;

  @ApiPropertyOptional({
    format: 'uuid',
    nullable: true,
    description: 'Categoría padre. null o ausente = categoría principal',
  })
  @ValidateIf((_, value) => value !== null && value !== undefined)
  @IsUUID('all', { message: 'parentId debe ser un UUID' })
  parentId?: string | null;

  @ApiPropertyOptional({ example: 1, default: 1, minimum: 0 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(9999)
  position?: number;
}

export class UpdateCategoryDto extends PartialType(CreateCategoryDto) {}

export class CategoryParentDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Hombre' })
  name: string;
}

export class CategoryDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Running' })
  name: string;

  @ApiProperty({ example: 1 })
  position: number;

  @ApiProperty({ format: 'uuid', nullable: true, type: String })
  parentId: string | null;

  @ApiProperty({ type: CategoryParentDto, nullable: true })
  parent: CategoryParentDto | null;

  @ApiProperty({ example: 3 })
  subcategoriesCount: number;

  @ApiProperty({ example: 12 })
  productsCount: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
