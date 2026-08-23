import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';

import type { AuthenticatedRequest } from '../auth/guards/jwt-auth.guard';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { TransactionsService } from './transactions.service';

@Controller('transactions')
@UseGuards(JwtAuthGuard)
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateTransactionDto,
  ) {
    return this.transactionsService.create(request.user!.userId, dto);
  }

  @Get('portfolio/:portfolioId')
  findAllByPortfolio(
    @Req() request: AuthenticatedRequest,
    @Param('portfolioId') portfolioId: string,
  ) {
    return this.transactionsService.findAllByPortfolio(
      request.user!.userId,
      portfolioId,
    );
  }
}
