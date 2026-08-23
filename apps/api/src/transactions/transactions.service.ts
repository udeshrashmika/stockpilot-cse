import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { TransactionType } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';

@Injectable()
export class TransactionsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: string, dto: CreateTransactionDto) {
    if (dto.type !== TransactionType.BUY && dto.type !== TransactionType.SELL) {
      throw new BadRequestException(
        'Only BUY and SELL transactions are currently supported',
      );
    }

    const portfolio = await this.prisma.portfolio.findFirst({
      where: {
        id: dto.portfolioId,
        userId,
      },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const security = await this.prisma.security.findUnique({
      where: {
        id: dto.securityId,
      },
    });

    if (!security || !security.isActive) {
      throw new NotFoundException('Security not found or inactive');
    }

    if (dto.type === TransactionType.SELL) {
      const availableQuantity = await this.getAvailableQuantity(
        dto.portfolioId,
        dto.securityId,
      );

      if (dto.quantity > availableQuantity) {
        throw new BadRequestException(
          `Insufficient shares. Available quantity: ${availableQuantity}`,
        );
      }
    }

    return this.prisma.transaction.create({
      data: {
        type: dto.type,
        quantity: dto.quantity,
        price: dto.price,
        fees: dto.fees ?? 0,
        tradeDate: new Date(dto.tradeDate),
        notes: dto.notes?.trim(),
        portfolioId: dto.portfolioId,
        securityId: dto.securityId,
      },
      include: {
        security: true,
      },
    });
  }

  findAllByPortfolio(userId: string, portfolioId: string) {
    return this.prisma.transaction.findMany({
      where: {
        portfolioId,
        portfolio: {
          userId,
        },
      },
      include: {
        security: true,
      },
      orderBy: {
        tradeDate: 'desc',
      },
    });
  }

  private async getAvailableQuantity(portfolioId: string, securityId: string) {
    const transactions = await this.prisma.transaction.findMany({
      where: {
        portfolioId,
        securityId,
        type: {
          in: [TransactionType.BUY, TransactionType.SELL],
        },
      },
      select: {
        type: true,
        quantity: true,
      },
    });

    return transactions.reduce((total, transaction) => {
      const quantity = Number(transaction.quantity);

      if (transaction.type === TransactionType.BUY) {
        return total + quantity;
      }

      return total - quantity;
    }, 0);
  }
}
