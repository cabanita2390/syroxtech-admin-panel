import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUrl,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { ListQueryDto } from '../../../common/dto/list-query.dto.js';
import { Trim, TrimToNull } from '../../../common/dto/trim.js';
import { ProductGender, ProductStatus } from '../../../generated/prisma/enums.js';

const isPresent = (_: unknown, value: unknown) => value !== null && value !== undefined;

export class CreateProductDto {
  @ApiProperty({ example: 'Tenis Runner Pro', maxLength: 150 })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(150)
  name: string;

  @ApiPropertyOptional({ example: 'Tenis livianos para correr.', nullable: true, type: String })
  @TrimToNull()
  @ValidateIf(isPresent)
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @ApiProperty({ enum: ProductGender, enumName: 'ProductGender' })
  @IsEnum(ProductGender, { message: 'Género inválido' })
  gender: ProductGender;

  @ApiProperty({ example: 1299.9, minimum: 0 })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'El precio debe tener máximo 2 decimales' })
  @Min(0)
  @Max(9_999_999_999.99)
  price: number;

  @ApiPropertyOptional({ enum: ProductStatus, enumName: 'ProductStatus', default: 'ACTIVE' })
  @IsOptional()
  @IsEnum(ProductStatus, { message: 'Estado inválido' })
  status?: ProductStatus;

  @ApiPropertyOptional({ example: 'https://example.com/image.jpg', nullable: true, type: String })
  @TrimToNull()
  @ValidateIf(isPresent)
  @IsUrl(
    { protocols: ['http', 'https'], require_protocol: true },
    { message: 'URL de imagen inválida' },
  )
  @MaxLength(2048)
  imageUrl?: string | null;

  @ApiProperty({ format: 'uuid' })
  @IsUUID('all', { message: 'La marca es obligatoria' })
  brandId: string;

  @ApiPropertyOptional({ format: 'uuid', nullable: true, type: String })
  @ValidateIf(isPresent)
  @IsUUID('all')
  categoryId?: string | null;
}

export class UpdateProductDto extends PartialType(CreateProductDto) {}

export class ProductListQueryDto extends ListQueryDto {
  @ApiPropertyOptional({ enum: ProductStatus, enumName: 'ProductStatus' })
  @IsOptional()
  @IsEnum(ProductStatus)
  status?: ProductStatus;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('all')
  brandId?: string;

  @ApiPropertyOptional({ format: 'uuid' })
  @IsOptional()
  @IsUUID('all')
  categoryId?: string;
}

export class ProductRefDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;
}

export class ProductDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ nullable: true, type: String })
  description: string | null;

  @ApiProperty({ enum: ProductGender, enumName: 'ProductGender' })
  gender: ProductGender;

  @ApiProperty({ enum: ProductStatus, enumName: 'ProductStatus' })
  status: ProductStatus;

  @ApiProperty({ example: 1299.9 })
  price: number;

  @ApiProperty({ nullable: true, type: String })
  imageUrl: string | null;

  @ApiProperty({ type: ProductRefDto })
  brand: ProductRefDto;

  @ApiProperty({ type: ProductRefDto, nullable: true })
  category: ProductRefDto | null;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
