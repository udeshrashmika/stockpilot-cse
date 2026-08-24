import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';

import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AnalyticsService } from './analytics.service';

@Controller('analytics')
@UseGuards(JwtAuthGuard)
export class AnalyticsController {
  constructor(private readonly analyticsService: AnalyticsService) {}

  @Get('portfolios/:portfolioId/holdings')
  getPortfolioHoldings(
    @Req() request: AuthenticatedRequest,
    @Param('portfolioId') portfolioId: string,
  ) {
    return this.analyticsService.getPortfolioHoldings(
      request.user!.userId,
      portfolioId,
    );
  }

  @Get('portfolios/:portfolioId/summary')
  getPortfolioSummary(
    @Req() request: AuthenticatedRequest,
    @Param('portfolioId') portfolioId: string,
  ) {
    return this.analyticsService.getPortfolioSummary(
      request.user!.userId,
      portfolioId,
    );
  }
}
