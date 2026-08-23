import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';
import { PortfoliosService } from './portfolios.service';

@Controller('portfolios')
@UseGuards(JwtAuthGuard)
export class PortfoliosController {
  constructor(private readonly portfoliosService: PortfoliosService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreatePortfolioDto,
  ) {
    return this.portfoliosService.create(request.user!.userId, dto);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.portfoliosService.findAll(request.user!.userId);
  }

  @Get(':id')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id') portfolioId: string,
  ) {
    return this.portfoliosService.findOne(request.user!.userId, portfolioId);
  }

  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') portfolioId: string,
    @Body() dto: UpdatePortfolioDto,
  ) {
    return this.portfoliosService.update(
      request.user!.userId,
      portfolioId,
      dto,
    );
  }

  @Delete(':id')
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id') portfolioId: string,
  ) {
    return this.portfoliosService.remove(request.user!.userId, portfolioId);
  }
}
