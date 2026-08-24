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

export interface MarketAwareHolding extends HoldingAccumulator {
  currentPrice: number | null;
  previousClose: number | null;
  marketValue: number | null;
  unrealizedPnL: number | null;
  totalPnL: number | null;
  returnPercent: number | null;
  dayChange: number | null;
  dayChangePercent: number | null;
  priceAsOf: Date | null;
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

    const marketHoldings = await this.attachMarketData(result.holdings);

    return {
      portfolio: result.portfolio,
      holdings: marketHoldings.map((holding) => this.formatHolding(holding)),
    };
  }

  async getPortfolioSummary(userId: string, portfolioId: string) {
    const result = await this.calculateHoldings(userId, portfolioId);

    const marketHoldings = await this.attachMarketData(result.holdings);

    const totals = marketHoldings.reduce(
      (summary, holding) => {
        summary.totalCostBasis += holding.costBasis;
        summary.totalBuyValue += holding.totalBuyValue;
        summary.totalSellValue += holding.totalSellValue;
        summary.totalFees += holding.totalFees;
        summary.realizedPnL += holding.realizedPnL;

        if (holding.quantity > 0) {
          summary.activeHoldings += 1;
        }

        if (holding.marketValue !== null) {
          summary.totalMarketValue += holding.marketValue;
          summary.pricedHoldings += 1;
        } else if (holding.quantity > 0) {
          summary.unpricedHoldings += 1;
        }

        if (holding.unrealizedPnL !== null) {
          summary.unrealizedPnL += holding.unrealizedPnL;
        }

        if (holding.totalPnL !== null) {
          summary.totalPnL += holding.totalPnL;
        }

        if (holding.dayChange !== null && holding.quantity > 0) {
          summary.todayPnL += holding.dayChange * holding.quantity;
        }

        return summary;
      },
      {
        totalMarketValue: 0,
        totalCostBasis: 0,
        totalBuyValue: 0,
        totalSellValue: 0,
        totalFees: 0,

        unrealizedPnL: 0,
        realizedPnL: 0,
        totalPnL: 0,

        todayPnL: 0,

        activeHoldings: 0,
        pricedHoldings: 0,
        unpricedHoldings: 0,
      },
    );

    const returnPercent =
      totals.totalCostBasis > 0
        ? (totals.unrealizedPnL / totals.totalCostBasis) * 100
        : null;

    const previousMarketValue = totals.totalMarketValue - totals.todayPnL;

    const todayChangePercent =
      previousMarketValue > 0
        ? (totals.todayPnL / previousMarketValue) * 100
        : null;

    return {
      portfolio: result.portfolio,

      summary: {
        totalMarketValue: this.round(totals.totalMarketValue),

        totalCostBasis: this.round(totals.totalCostBasis),

        totalBuyValue: this.round(totals.totalBuyValue),

        totalSellValue: this.round(totals.totalSellValue),

        totalFees: this.round(totals.totalFees),

        unrealizedPnL: this.round(totals.unrealizedPnL),

        realizedPnL: this.round(totals.realizedPnL),

        totalPnL: this.round(totals.totalPnL),

        returnPercent:
          returnPercent === null ? null : this.round(returnPercent),

        todayPnL: this.round(totals.todayPnL),

        todayChangePercent:
          todayChangePercent === null ? null : this.round(todayChangePercent),

        activeHoldings: totals.activeHoldings,
        pricedHoldings: totals.pricedHoldings,
        unpricedHoldings: totals.unpricedHoldings,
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

  private async attachMarketData(
    holdings: HoldingAccumulator[],
  ): Promise<MarketAwareHolding[]> {
    return Promise.all(
      holdings.map(async (holding) => {
        const latestPrice = await this.prisma.marketPrice.findFirst({
          where: {
            securityId: holding.securityId,
          },
          orderBy: {
            asOf: 'desc',
          },
        });

        if (!latestPrice) {
          return {
            ...holding,
            currentPrice: null,
            previousClose: null,
            marketValue: null,
            unrealizedPnL: null,
            totalPnL: null,
            returnPercent: null,
            dayChange: null,
            dayChangePercent: null,
            priceAsOf: null,
          };
        }

        const currentPrice = Number(latestPrice.lastPrice);

        const previousClose =
          latestPrice.previousClose === null
            ? null
            : Number(latestPrice.previousClose);

        const marketValue = holding.quantity * currentPrice;

        const unrealizedPnL = marketValue - holding.costBasis;

        const totalPnL = unrealizedPnL + holding.realizedPnL;

        const returnPercent =
          holding.costBasis > 0
            ? (unrealizedPnL / holding.costBasis) * 100
            : null;

        const dayChange =
          previousClose === null ? null : currentPrice - previousClose;

        const dayChangePercent =
          previousClose === null || previousClose === 0
            ? null
            : (dayChange! / previousClose) * 100;

        return {
          ...holding,

          currentPrice: this.round(currentPrice),

          previousClose:
            previousClose === null ? null : this.round(previousClose),

          marketValue: this.round(marketValue),

          unrealizedPnL: this.round(unrealizedPnL),

          totalPnL: this.round(totalPnL),

          returnPercent:
            returnPercent === null ? null : this.round(returnPercent),

          dayChange: dayChange === null ? null : this.round(dayChange),

          dayChangePercent:
            dayChangePercent === null ? null : this.round(dayChangePercent),

          priceAsOf: latestPrice.asOf,
        };
      }),
    );
  }

  private formatHolding(holding: HoldingAccumulator | MarketAwareHolding) {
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
