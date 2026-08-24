import { Injectable, NotFoundException } from '@nestjs/common';
import { TransactionType } from '@prisma/client';

import { PrismaService } from '../prisma/prisma.service';

export interface PortfolioInfo {
  id: string;
  name: string;
  currency: string;
}

export interface HoldingAccumulator {
  securityId: string;
  symbol: string;
  companyName: string;
  sector: string | null;

  quantity: number;
  averageCost: number;
  costBasis: number;

  totalBuyQuantity: number;
  totalSellQuantity: number;

  totalBuyValue: number;
  totalSellValue: number;

  totalFees: number;
  realizedPnL: number;
}

export interface HoldingsResult {
  portfolio: PortfolioInfo;
  holdings: HoldingAccumulator[];
}

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPortfolioHoldings(userId: string, portfolioId: string) {
    const result = await this.calculateHoldings(userId, portfolioId);

    return {
      portfolio: result.portfolio,
      holdings: result.holdings.map((holding) => this.formatHolding(holding)),
    };
  }

  async getPortfolioSummary(userId: string, portfolioId: string) {
    const result = await this.calculateHoldings(userId, portfolioId);

    const totals = result.holdings.reduce(
      (summary, holding) => {
        summary.totalCostBasis += holding.costBasis;
        summary.totalBuyValue += holding.totalBuyValue;
        summary.totalSellValue += holding.totalSellValue;
        summary.totalFees += holding.totalFees;
        summary.realizedPnL += holding.realizedPnL;

        if (holding.quantity > 0) {
          summary.activeHoldings += 1;
        }

        return summary;
      },
      {
        totalCostBasis: 0,
        totalBuyValue: 0,
        totalSellValue: 0,
        totalFees: 0,
        realizedPnL: 0,
        activeHoldings: 0,
      },
    );

    return {
      portfolio: result.portfolio,

      summary: {
        totalCostBasis: this.round(totals.totalCostBasis),
        totalBuyValue: this.round(totals.totalBuyValue),
        totalSellValue: this.round(totals.totalSellValue),
        totalFees: this.round(totals.totalFees),
        realizedPnL: this.round(totals.realizedPnL),
        activeHoldings: totals.activeHoldings,
      },
    };
  }

  private async calculateHoldings(
    userId: string,
    portfolioId: string,
  ): Promise<HoldingsResult> {
    const portfolio = await this.prisma.portfolio.findFirst({
      where: {
        id: portfolioId,
        userId,
      },
      select: {
        id: true,
        name: true,
        currency: true,
      },
    });

    if (!portfolio) {
      throw new NotFoundException('Portfolio not found');
    }

    const transactions = await this.prisma.transaction.findMany({
      where: {
        portfolioId,
        type: {
          in: [TransactionType.BUY, TransactionType.SELL],
        },
      },
      include: {
        security: true,
      },
      orderBy: [
        {
          tradeDate: 'asc',
        },
        {
          createdAt: 'asc',
        },
      ],
    });

    const holdings = new Map<string, HoldingAccumulator>();

    for (const transaction of transactions) {
      const quantity = Number(transaction.quantity);
      const price = Number(transaction.price);
      const fees = Number(transaction.fees);

      let holding = holdings.get(transaction.securityId);

      if (!holding) {
        holding = {
          securityId: transaction.securityId,
          symbol: transaction.security.symbol,
          companyName: transaction.security.companyName,
          sector: transaction.security.sector,

          quantity: 0,
          averageCost: 0,
          costBasis: 0,

          totalBuyQuantity: 0,
          totalSellQuantity: 0,

          totalBuyValue: 0,
          totalSellValue: 0,

          totalFees: 0,
          realizedPnL: 0,
        };

        holdings.set(transaction.securityId, holding);
      }

      if (transaction.type === TransactionType.BUY) {
        const purchaseValue = quantity * price;

        holding.totalBuyQuantity += quantity;
        holding.totalBuyValue += purchaseValue;
        holding.totalFees += fees;

        holding.quantity += quantity;
        holding.costBasis += purchaseValue + fees;

        holding.averageCost =
          holding.quantity > 0 ? holding.costBasis / holding.quantity : 0;
      }

      if (transaction.type === TransactionType.SELL) {
        const saleValue = quantity * price;
        const soldCostBasis = quantity * holding.averageCost;

        const realizedPnL = saleValue - fees - soldCostBasis;

        holding.totalSellQuantity += quantity;
        holding.totalSellValue += saleValue;
        holding.totalFees += fees;
        holding.realizedPnL += realizedPnL;

        holding.quantity -= quantity;
        holding.costBasis -= soldCostBasis;

        if (holding.quantity <= 0) {
          holding.quantity = 0;
          holding.costBasis = 0;
          holding.averageCost = 0;
        }
      }
    }

    return {
      portfolio,
      holdings: Array.from(holdings.values()),
    };
  }

  private formatHolding(holding: HoldingAccumulator) {
    return {
      ...holding,
      quantity: this.round(holding.quantity),
      averageCost: this.round(holding.averageCost),
      costBasis: this.round(holding.costBasis),

      totalBuyQuantity: this.round(holding.totalBuyQuantity),

      totalSellQuantity: this.round(holding.totalSellQuantity),

      totalBuyValue: this.round(holding.totalBuyValue),

      totalSellValue: this.round(holding.totalSellValue),

      totalFees: this.round(holding.totalFees),
      realizedPnL: this.round(holding.realizedPnL),
    };
  }

  private round(value: number) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
