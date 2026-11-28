import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiServiceUnavailableResponse,
  ApiTags,
  ApiTooManyRequestsResponse,
} from '@nestjs/swagger';
import { type AuthUser, CurrentUser } from '../../common/decorators/current-user.decorator.js';
import { AssistantService } from './assistant.service.js';
import {
  AssistantChatRequestDto,
  AssistantChatResponseDto,
  AssistantStatusDto,
} from './dto/assistant.dto.js';

@ApiTags('assistant')
@ApiBearerAuth()
@Controller('assistant')
export class AssistantController {
  constructor(private readonly assistant: AssistantService) {}

  @Get('status')
  @ApiOperation({ summary: 'Si el asistente está habilitado y cuántos mensajes quedan hoy' })
  @ApiOkResponse({ type: AssistantStatusDto })
  status(@CurrentUser() user: AuthUser) {
    return this.assistant.status(user.id);
  }

  @Post('chat')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Conversa con el asistente de IA de la tienda',
    description:
      'Function calling sobre herramientas propias de solo lectura (sin SQL generado por el modelo). Las acciones (crear producto o venta) vuelven como `proposals`: el panel las muestra y el usuario las confirma con los endpoints de siempre.',
  })
  @ApiOkResponse({ type: AssistantChatResponseDto })
  @ApiTooManyRequestsResponse({ description: 'Límite de mensajes por día o por minuto' })
  @ApiServiceUnavailableResponse({
    description: 'Sin clave configurada o el proveedor no respondió',
  })
  chat(@CurrentUser() user: AuthUser, @Body() dto: AssistantChatRequestDto) {
    return this.assistant.chat(user.id, dto);
  }
}
