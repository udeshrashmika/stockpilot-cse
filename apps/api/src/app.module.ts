import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';

import { AppController } from './app.controller';
import { AppService } from './app.service';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { PortfoliosModule } from './portfolios/portfolios.module';
import { PrismaModule } from './prisma/prisma.module';
import { SecuritiesModule } from './securities/securities.module';
import { TransactionsModule } from './transactions/transactions.module';
import { UsersModule } from './users/users.module';
import { AnalyticsModule } from './analytics/analytics.module';
import { MarketDataModule } from './market-data/market-data.module';
import { WatchlistsModule } from './watchlists/watchlists.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    UsersModule,
    AuthModule,
    HealthModule,
    PortfoliosModule,
    SecuritiesModule,
    TransactionsModule,
    AnalyticsModule,
    MarketDataModule,
    WatchlistsModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
