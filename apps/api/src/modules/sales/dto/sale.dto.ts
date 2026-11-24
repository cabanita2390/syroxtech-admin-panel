import { ApiProperty } from '@nestjs/swagger';
import { Transform, Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsEmail,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../../common/dto/trim.js';
import { PaymentMethod, PaymentStatus, SaleStatus } from '../../../generated/prisma/enums.js';

export class SaleCustomerInputDto {
  @ApiProperty({ example: 'Laura Martínez', maxLength: 120 })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'El nombre del cliente es obligatorio' })
  @MaxLength(120)
  name: string;

  @ApiProperty({ example: 'laura.martinez@example.com' })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail({}, { message: 'El email del cliente no es válido' })
  @MaxLength(254)
  email: string;
}

export class SaleItemInputDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('all', { message: 'productId debe ser un UUID' })
  productId: string;

  @ApiProperty({ example: 2, minimum: 1, maximum: 999 })
  @Type(() => Number)
  @IsInt()
  @Min(1, { message: 'La cantidad mínima es 1' })
  @Max(999)
  quantity: number;
}

export class CreateSaleDto {
  @ApiProperty({
    type: SaleCustomerInputDto,
    description: 'Si el email ya existe se reutiliza el cliente (y se actualiza su nombre)',
  })
  @ValidateNested()
  @Type(() => SaleCustomerInputDto)
  customer: SaleCustomerInputDto;

  @ApiProperty({ type: [SaleItemInputDto], minItems: 1 })
  @IsArray()
  @ArrayMinSize(1, { message: 'La venta debe tener al menos un producto' })
  @ArrayMaxSize(50)
  @ValidateNested({ each: true })
  @Type(() => SaleItemInputDto)
  items: SaleItemInputDto[];

  @ApiProperty({ enum: PaymentMethod, enumName: 'PaymentMethod' })
  @IsEnum(PaymentMethod, { message: 'Método de pago inválido' })
  paymentMethod: PaymentMethod;
}

export class SaleCustomerDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;
}

export class SaleDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ example: 'AB1850E7', description: 'Primeros 8 caracteres del id, en mayúsculas' })
  orderNumber: string;

  @ApiProperty({ type: SaleCustomerDto })
  customer: SaleCustomerDto;

  @ApiProperty({ enum: SaleStatus, enumName: 'SaleStatus' })
  status: SaleStatus;

  @ApiProperty({ enum: PaymentMethod, enumName: 'PaymentMethod' })
  paymentMethod: PaymentMethod;

  @ApiProperty({ enum: PaymentStatus, enumName: 'PaymentStatus' })
  paymentStatus: PaymentStatus;

  @ApiProperty({ example: 2598 })
  total: number;

  @ApiProperty({ example: 2, description: 'Unidades totales de la venta' })
  itemsCount: number;

  @ApiProperty()
  createdAt: Date;
}

export class SaleItemDto {
  @ApiProperty({ format: 'uuid' })
  id: string;

  @ApiProperty({ format: 'uuid' })
  productId: string;

  @ApiProperty()
  productName: string;

  @ApiProperty({ example: 2 })
  quantity: number;

  @ApiProperty({ example: 1299, description: 'Precio congelado al momento de la venta' })
  unitPrice: number;

  @ApiProperty({ example: 2598 })
  subtotal: number;
}

export class SaleDetailDto extends SaleDto {
  @ApiProperty({ type: [SaleItemDto] })
  items: SaleItemDto[];
}
