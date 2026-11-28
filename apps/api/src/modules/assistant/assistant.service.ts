import {
  BadRequestException,
  HttpException,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import { AssistantRateLimiter } from './assistant-rate-limiter.js';
import { AssistantToolsService, type ToolRunContext } from './assistant-tools.js';
import { BusinessCalendarService } from '../../common/time/business-calendar.js';
import { buildSystemPrompt } from './assistant.prompt.js';
import type {
  AssistantChatRequestDto,
  AssistantChatResponseDto,
  AssistantStatusDto,
} from './dto/assistant.dto.js';
import { LLM_PROVIDER, type LlmProvider } from './llm/llm-provider.js';

/** Turnos que se envían al modelo: el historial largo encarece cada mensaje. */
const HISTORY_TURNS = 10;
const MAX_TOOL_ROUNDS = 5;
const MAX_PROPOSALS = 3;

@Injectable()
export class AssistantService {
  private readonly logger = new Logger(AssistantService.name);
  private readonly maxOutputTokens: number;
  private readonly storeName: string;

  constructor(
    @Inject(LLM_PROVIDER) private readonly provider: LlmProvider | null,
    private readonly tools: AssistantToolsService,
    private readonly limiter: AssistantRateLimiter,
    private readonly calendar: BusinessCalendarService,
    config: ConfigService<Env, true>,
  ) {
    this.maxOutputTokens = config.get('ASSISTANT_MAX_OUTPUT_TOKENS', { infer: true });
    this.storeName = config.get('STORE_NAME', { infer: true });
    if (config.get('STORE_NAME_IS_DEFAULT', { infer: true })) {
      this.logger.warn(
        `STORE_NAME no está definida: el asistente llamará a la tienda "${this.storeName}". Configúrala con el mismo valor que NEXT_PUBLIC_APP_NAME.`,
      );
    }
  }

  status(userId: string): AssistantStatusDto {
    return { enabled: this.provider !== null, usage: this.usage(userId) };
  }

  async chat(userId: string, dto: AssistantChatRequestDto): Promise<AssistantChatResponseDto> {
    if (!this.provider) {
      throw new ServiceUnavailableException(
        'El asistente de IA no está disponible en este entorno (falta configurar la clave del proveedor).',
      );
    }
    if (dto.messages.at(-1)?.role !== 'user') {
      throw new BadRequestException('El último mensaje debe ser del usuario');
    }

    this.limiter.consume(userId);
    const ctx: ToolRunContext = { proposals: [] };
    const started = Date.now();
    try {
      const result = await this.provider.run({
        system: buildSystemPrompt(this.storeName, this.calendar.today(), this.calendar.timeZone),
        messages: dto.messages.slice(-HISTORY_TURNS),
        tools: this.tools.definitions,
        executeTool: (call) => this.tools.execute(call.name, call.arguments, ctx),
        maxOutputTokens: this.maxOutputTokens,
        maxToolRounds: MAX_TOOL_ROUNDS,
      });
      this.logger.log(
        `chat ok · ${this.provider.model} · ${result.usage.inputTokens} in / ${result.usage.outputTokens} out · ${Date.now() - started} ms`,
      );
      return {
        reply:
          result.text.trim() ||
          'No pude generar una respuesta completa. Intenta con una pregunta más concreta.',
        proposals: ctx.proposals.slice(0, MAX_PROPOSALS),
        usage: this.usage(userId),
      };
    } catch (error) {
      // Un fallo del proveedor no consume el cupo del usuario.
      this.limiter.refund(userId);
      if (error instanceof HttpException) throw error;
      this.logger.error(`chat falló: ${error instanceof Error ? error.message : String(error)}`);
      throw new ServiceUnavailableException(
        'El asistente no pudo responder en este momento. Inténtalo de nuevo en unos segundos.',
      );
    }
  }

  private usage(userId: string) {
    return { remainingToday: this.limiter.remaining(userId), dailyLimit: this.limiter.dailyLimit };
  }
}
