import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateMarketPriceDto } from './dto/create-market-price.dto';

@Injectable()
export class MarketDataService {
  constructor(private readonly prisma: PrismaService) {}

  async createPrice(dto: CreateMarketPriceDto) {
    const security = await this.prisma.security.findUnique({
      where: {
        id: dto.securityId,
      },
    });

    if (!security) {
      throw new NotFoundException('Security not found');
    }

    const price = await this.prisma.marketPrice.create({
      data: {
        securityId: dto.securityId,
        lastPrice: dto.lastPrice,
        previousClose: dto.previousClose,
        source: dto.source ?? 'MANUAL',
        asOf: new Date(dto.asOf),
      },
      include: {
        security: {
          select: {
            id: true,
            symbol: true,
            companyName: true,
          },
        },
      },
    });

    return this.formatPrice(price);
  }

  async getLatestPrice(securityId: string) {
    await this.ensureSecurityExists(securityId);

    const price = await this.prisma.marketPrice.findFirst({
      where: {
        securityId,
      },
      orderBy: {
        asOf: 'desc',
      },
      include: {
        security: {
          select: {
            id: true,
            symbol: true,
            companyName: true,
          },
        },
      },
    });

    if (!price) {
      throw new NotFoundException('No market price found for this security');
    }

    return this.formatPrice(price);
  }

  async getPriceHistory(securityId: string) {
    await this.ensureSecurityExists(securityId);

    const prices = await this.prisma.marketPrice.findMany({
      where: {
        securityId,
      },
      orderBy: {
        asOf: 'desc',
      },
      include: {
        security: {
          select: {
            id: true,
            symbol: true,
            companyName: true,
          },
        },
      },
    });

    return prices.map((price) => this.formatPrice(price));
  }

  private async ensureSecurityExists(securityId: string) {
    const security = await this.prisma.security.findUnique({
      where: {
        id: securityId,
      },
      select: {
        id: true,
      },
    });

    if (!security) {
      throw new NotFoundException('Security not found');
    }
  }

  private formatPrice<
    T extends {
      lastPrice: unknown;
      previousClose: unknown;
    },
  >(price: T) {
    const lastPrice = Number(price.lastPrice);

    const previousClose =
      price.previousClose === null ? null : Number(price.previousClose);

    const change = previousClose === null ? null : lastPrice - previousClose;

    const changePercent =
      previousClose === null || previousClose === 0
        ? null
        : (change! / previousClose) * 100;

    return {
      ...price,
      lastPrice: this.round(lastPrice),
      previousClose: previousClose === null ? null : this.round(previousClose),
      change: change === null ? null : this.round(change),
      changePercent: changePercent === null ? null : this.round(changePercent),
    };
  }

  private round(value: number) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
