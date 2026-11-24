import { ApiProperty, PartialType } from '@nestjs/swagger';
import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { Trim } from '../../../common/dto/trim.js';

export class CreateBrandDto {
  @ApiProperty({ example: 'Adidas', maxLength: 80 })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'El nombre es obligatorio' })
  @MaxLength(80)
  name: string;
}

export class UpdateBrandDto extends PartialType(CreateBrandDto) {}

export class BrandDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'Adidas' })
  name: string;

  @ApiProperty({ example: 12, description: 'Cantidad de productos de la marca' })
  productsCount: number;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;
}
