import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateMarketPriceDto } from './dto/create-market-price.dto';
import { MarketDataService } from './market-data.service';

@Controller('market-data')
@UseGuards(JwtAuthGuard)
export class MarketDataController {
  constructor(private readonly marketDataService: MarketDataService) {}

  @Post('prices')
  createPrice(@Body() dto: CreateMarketPriceDto) {
    return this.marketDataService.createPrice(dto);
  }

  @Get('securities/:securityId/latest')
  getLatestPrice(@Param('securityId') securityId: string) {
    return this.marketDataService.getLatestPrice(securityId);
  }

  @Get('securities/:securityId/history')
  getPriceHistory(@Param('securityId') securityId: string) {
    return this.marketDataService.getPriceHistory(securityId);
  }
}
