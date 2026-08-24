import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AddWatchlistItemDto } from './dto/add-watchlist-item.dto';
import { CreateWatchlistDto } from './dto/create-watchlist.dto';
import { UpdateWatchlistItemDto } from './dto/update-watchlist-item.dto';
import { UpdateWatchlistDto } from './dto/update-watchlist.dto';

@Injectable()
export class WatchlistsService {
  constructor(private readonly prisma: PrismaService) {}

  create(userId: string, dto: CreateWatchlistDto) {
    return this.prisma.watchlist.create({
      data: {
        name: dto.name.trim(),
        userId,
      },
    });
  }

  findAll(userId: string) {
    return this.prisma.watchlist.findMany({
      where: {
        userId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  async findOne(userId: string, watchlistId: string) {
    const watchlist = await this.prisma.watchlist.findFirst({
      where: {
        id: watchlistId,
        userId,
      },
      include: {
        items: {
          include: {
            security: true,
          },
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!watchlist) {
      throw new NotFoundException('Watchlist not found');
    }

    const items = await Promise.all(
      watchlist.items.map(async (item) => {
        const latestPrice = await this.prisma.marketPrice.findFirst({
          where: {
            securityId: item.securityId,
          },
          orderBy: {
            asOf: 'desc',
          },
        });

        if (!latestPrice) {
          return {
            ...item,
            currentPrice: null,
            previousClose: null,
            dayChange: null,
            dayChangePercent: null,
            targetReached: false,
            stopTriggered: false,
            distanceToTarget: null,
            distanceToTargetPercent: null,
            priceAsOf: null,
          };
        }

        const currentPrice = Number(latestPrice.lastPrice);

        const previousClose =
          latestPrice.previousClose === null
            ? null
            : Number(latestPrice.previousClose);

        const targetPrice =
          item.targetPrice === null ? null : Number(item.targetPrice);

        const stopPrice =
          item.stopPrice === null ? null : Number(item.stopPrice);

        const dayChange =
          previousClose === null ? null : currentPrice - previousClose;

        const dayChangePercent =
          previousClose === null || previousClose === 0
            ? null
            : (dayChange! / previousClose) * 100;

        const targetReached =
          targetPrice !== null && currentPrice >= targetPrice;

        const stopTriggered = stopPrice !== null && currentPrice <= stopPrice;

        const distanceToTarget =
          targetPrice === null ? null : targetPrice - currentPrice;

        const distanceToTargetPercent =
          targetPrice === null || currentPrice === 0
            ? null
            : ((targetPrice - currentPrice) / currentPrice) * 100;

        return {
          ...item,

          currentPrice: this.round(currentPrice),

          previousClose:
            previousClose === null ? null : this.round(previousClose),

          dayChange: dayChange === null ? null : this.round(dayChange),

          dayChangePercent:
            dayChangePercent === null ? null : this.round(dayChangePercent),

          targetReached,
          stopTriggered,

          distanceToTarget:
            distanceToTarget === null ? null : this.round(distanceToTarget),

          distanceToTargetPercent:
            distanceToTargetPercent === null
              ? null
              : this.round(distanceToTargetPercent),

          priceAsOf: latestPrice.asOf,
        };
      }),
    );

    return {
      ...watchlist,
      items,
    };
  }

  async update(userId: string, watchlistId: string, dto: UpdateWatchlistDto) {
    await this.findOne(userId, watchlistId);

    return this.prisma.watchlist.update({
      where: {
        id: watchlistId,
      },
      data: {
        ...(dto.name !== undefined && {
          name: dto.name.trim(),
        }),
      },
    });
  }

  async remove(userId: string, watchlistId: string) {
    await this.findOne(userId, watchlistId);

    await this.prisma.watchlist.delete({
      where: {
        id: watchlistId,
      },
    });

    return {
      message: 'Watchlist deleted successfully',
    };
  }

  async addItem(userId: string, watchlistId: string, dto: AddWatchlistItemDto) {
    await this.findOne(userId, watchlistId);

    const security = await this.prisma.security.findUnique({
      where: {
        id: dto.securityId,
      },
    });

    if (!security || !security.isActive) {
      throw new NotFoundException('Security not found or inactive');
    }

    const existingItem = await this.prisma.watchlistItem.findUnique({
      where: {
        watchlistId_securityId: {
          watchlistId,
          securityId: dto.securityId,
        },
      },
    });

    if (existingItem) {
      throw new ConflictException('Security is already in this watchlist');
    }

    return this.prisma.watchlistItem.create({
      data: {
        watchlistId,
        securityId: dto.securityId,
        targetPrice: dto.targetPrice,
        stopPrice: dto.stopPrice,
        notes: dto.notes?.trim(),
      },
      include: {
        security: true,
      },
    });
  }

  async updateItem(
    userId: string,
    watchlistId: string,
    itemId: string,
    dto: UpdateWatchlistItemDto,
  ) {
    await this.findOne(userId, watchlistId);

    const item = await this.prisma.watchlistItem.findFirst({
      where: {
        id: itemId,
        watchlistId,
      },
    });

    if (!item) {
      throw new NotFoundException('Watchlist item not found');
    }

    return this.prisma.watchlistItem.update({
      where: {
        id: itemId,
      },
      data: {
        ...(dto.targetPrice !== undefined && {
          targetPrice: dto.targetPrice,
        }),
        ...(dto.stopPrice !== undefined && {
          stopPrice: dto.stopPrice,
        }),
        ...(dto.notes !== undefined && {
          notes: dto.notes.trim(),
        }),
      },
      include: {
        security: true,
      },
    });
  }

  async removeItem(userId: string, watchlistId: string, itemId: string) {
    await this.findOne(userId, watchlistId);

    const item = await this.prisma.watchlistItem.findFirst({
      where: {
        id: itemId,
        watchlistId,
      },
    });

    if (!item) {
      throw new NotFoundException('Watchlist item not found');
    }

    await this.prisma.watchlistItem.delete({
      where: {
        id: itemId,
      },
    });

    return {
      message: 'Watchlist item removed successfully',
    };
  }

  private round(value: number) {
    return Math.round((value + Number.EPSILON) * 100) / 100;
  }
}
