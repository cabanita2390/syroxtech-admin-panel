import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { BusinessCalendarModule } from './common/time/business-calendar.js';
import { validateEnv } from './config/env.js';
import { AssistantModule } from './modules/assistant/assistant.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { BrandsModule } from './modules/brands/brands.module.js';
import { CategoriesModule } from './modules/categories/categories.module.js';
import { HealthController } from './modules/health/health.controller.js';
import { ProductsModule } from './modules/products/products.module.js';
import { DashboardModule } from './modules/dashboard/dashboard.module.js';
import { SalesModule } from './modules/sales/sales.module.js';
import { PrismaModule } from './prisma/prisma.module.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, cache: true, validate: validateEnv }),
    BusinessCalendarModule,
    PrismaModule,
    AuthModule,
    CategoriesModule,
    BrandsModule,
    ProductsModule,
    SalesModule,
    DashboardModule,
    AssistantModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
