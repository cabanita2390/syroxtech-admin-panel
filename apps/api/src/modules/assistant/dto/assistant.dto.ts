import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsIn,
  IsNotEmpty,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Trim } from '../../../common/dto/trim.js';

export const MAX_MESSAGE_LENGTH = 2000;
export const MAX_HISTORY = 20;

export class ChatMessageDto {
  @ApiProperty({ enum: ['user', 'assistant'] })
  @IsIn(['user', 'assistant'])
  role: 'user' | 'assistant';

  @ApiProperty({ maxLength: MAX_MESSAGE_LENGTH })
  @Trim()
  @IsString()
  @IsNotEmpty({ message: 'El mensaje no puede estar vacío' })
  @MaxLength(MAX_MESSAGE_LENGTH, { message: `Máximo ${MAX_MESSAGE_LENGTH} caracteres por mensaje` })
  content: string;
}

export class AssistantChatRequestDto {
  @ApiProperty({
    type: [ChatMessageDto],
    description: 'Historial corto; el último mensaje debe ser del usuario. El servidor lo recorta.',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(MAX_HISTORY)
  @ValidateNested({ each: true })
  @Type(() => ChatMessageDto)
  messages: ChatMessageDto[];
}

/** Acción que propone la IA. No se ejecuta: el panel la muestra para revisar y confirmar. */
export class AssistantProposalDto {
  @ApiProperty({ enum: ['product', 'sale'] })
  type: 'product' | 'sale';

  @ApiProperty({
    description: 'Cuerpo listo para POST /products o POST /sales (ya validado con sus DTOs)',
    type: Object,
  })
  payload: Record<string, unknown>;

  @ApiProperty({ description: 'Resumen legible de la propuesta' })
  summary: string;

  @ApiPropertyOptional({ description: 'Solo ventas: total estimado con los precios actuales' })
  estimatedTotal?: number;

  @ApiProperty({
    description:
      'Nombres para mostrar la propuesta sin consultar de nuevo (marca y categoría, o productos de la venta)',
    type: Object,
  })
  display: ProposalDisplay;
}

export interface ProposalDisplay {
  brand?: { id: string; name: string };
  category?: { id: string; name: string } | null;
  products?: { id: string; name: string; price: number }[];
}
export type AssistantProposal = AssistantProposalDto;

export class AssistantUsageDto {
  @ApiProperty({ description: 'Mensajes que quedan hoy para este usuario' })
  remainingToday: number;

  @ApiProperty()
  dailyLimit: number;
}

export class AssistantChatResponseDto {
  @ApiProperty({ description: 'Respuesta en markdown simple (listas y negritas)' })
  reply: string;

  @ApiProperty({ type: [AssistantProposalDto] })
  proposals: AssistantProposalDto[];

  @ApiProperty({ type: AssistantUsageDto })
  usage: AssistantUsageDto;
}

export class AssistantStatusDto {
  @ApiProperty({ description: 'false si falta OPENAI_API_KEY' })
  enabled: boolean;

  @ApiProperty({ type: AssistantUsageDto })
  usage: AssistantUsageDto;
}
