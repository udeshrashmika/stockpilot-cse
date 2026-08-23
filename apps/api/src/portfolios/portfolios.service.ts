import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePortfolioDto } from './dto/create-portfolio.dto';
import { UpdatePortfolioDto } from './dto/update-portfolio.dto';

@Injectable()
export class PortfoliosService {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, dto: CreatePortfolioDto) {
    return this.prisma.portfolio.create({
      data: {
        name: dto.name.trim(),
        description: dto.description?.trim(),
        currency: dto.currency?.toUpperCase() ?? 'LKR',
        userId,
      },
    });
  }

  findAll(userId: string) {
    return this.prisma.portfolio.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(userId: string, portfolioId: string) {
    const portfolio = await this.prisma.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId,
      },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    return portfolio;
  }

  async update(userId: string, portfolioId: string, dto: UpdatePortfolioDto) {
    await this.findOne(userId, portfolioId);

    return this.prisma.portfolio.update({
      where: {
        id: portfolioId,
      },
      data: {
        ...(dto.name !== undefined && {
          name: dto.name.trim(),
        }),

        ...(dto.description !== undefined && {
          description: dto.description.trim(),
        }),

        ...(dto.currency !== undefined && {
          currency: dto.currency.toUpperCase(),
        }),
      },
    });
  }

  async remove(userId: string, portfolioId: string) {
    await this.findOne(userId, portfolioId);

    await this.prisma.portfolio.delete({
      where: {
        id: portfolioId,
      },
    });

    return {
      message: 'Portfolio deleted successfully',
    };
  }
}
