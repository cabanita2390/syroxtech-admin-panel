import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Env } from '../../config/env.js';
import { BrandsModule } from '../brands/brands.module.js';
import { CategoriesModule } from '../categories/categories.module.js';
import { DashboardModule } from '../dashboard/dashboard.module.js';
import { ProductsModule } from '../products/products.module.js';
import { AssistantRateLimiter } from './assistant-rate-limiter.js';
import { AssistantToolsService } from './assistant-tools.js';
import { AssistantController } from './assistant.controller.js';
import { AssistantService } from './assistant.service.js';
import { LLM_PROVIDER, type LlmProvider } from './llm/llm-provider.js';
import { OpenAiProvider } from './llm/openai.provider.js';

@Module({
  imports: [DashboardModule, ProductsModule, BrandsModule, CategoriesModule],
  controllers: [AssistantController],
  providers: [
    AssistantService,
    AssistantToolsService,
    AssistantRateLimiter,
    {
      // Sin clave no hay proveedor: el asistente responde 503 y el resto del API sigue igual.
      provide: LLM_PROVIDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService<Env, true>): LlmProvider | null => {
        const apiKey = config.get('OPENAI_API_KEY', { infer: true });
        return apiKey
          ? new OpenAiProvider({
              apiKey,
              model: config.get('ASSISTANT_MODEL', { infer: true }),
              timeoutMs: config.get('ASSISTANT_TIMEOUT_MS', { infer: true }),
            })
          : null;
      },
    },
  ],
})
export class AssistantModule {}
