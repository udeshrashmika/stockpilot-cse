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
import { AddWatchlistItemDto } from './dto/add-watchlist-item.dto';
import { CreateWatchlistDto } from './dto/create-watchlist.dto';
import { UpdateWatchlistItemDto } from './dto/update-watchlist-item.dto';
import { UpdateWatchlistDto } from './dto/update-watchlist.dto';
import { WatchlistsService } from './watchlists.service';

@Controller('watchlists')
@UseGuards(JwtAuthGuard)
export class WatchlistsController {
  constructor(private readonly watchlistsService: WatchlistsService) {}

  @Post()
  create(
    @Req() request: AuthenticatedRequest,
    @Body() dto: CreateWatchlistDto,
  ) {
    return this.watchlistsService.create(request.user!.userId, dto);
  }

  @Get()
  findAll(@Req() request: AuthenticatedRequest) {
    return this.watchlistsService.findAll(request.user!.userId);
  }

  @Get(':id')
  findOne(
    @Req() request: AuthenticatedRequest,
    @Param('id') watchlistId: string,
  ) {
    return this.watchlistsService.findOne(request.user!.userId, watchlistId);
  }

  @Patch(':id')
  update(
    @Req() request: AuthenticatedRequest,
    @Param('id') watchlistId: string,
    @Body() dto: UpdateWatchlistDto,
  ) {
    return this.watchlistsService.update(
      request.user!.userId,
      watchlistId,
      dto,
    );
  }

  @Delete(':id')
  remove(
    @Req() request: AuthenticatedRequest,
    @Param('id') watchlistId: string,
  ) {
    return this.watchlistsService.remove(request.user!.userId, watchlistId);
  }

  @Post(':id/items')
  addItem(
    @Req() request: AuthenticatedRequest,
    @Param('id') watchlistId: string,
    @Body() dto: AddWatchlistItemDto,
  ) {
    return this.watchlistsService.addItem(
      request.user!.userId,
      watchlistId,
      dto,
    );
  }

  @Patch(':id/items/:itemId')
  updateItem(
    @Req() request: AuthenticatedRequest,
    @Param('id') watchlistId: string,
    @Param('itemId') itemId: string,
    @Body() dto: UpdateWatchlistItemDto,
  ) {
    return this.watchlistsService.updateItem(
      request.user!.userId,
      watchlistId,
      itemId,
      dto,
    );
  }

  @Delete(':id/items/:itemId')
  removeItem(
    @Req() request: AuthenticatedRequest,
    @Param('id') watchlistId: string,
    @Param('itemId') itemId: string,
  ) {
    return this.watchlistsService.removeItem(
      request.user!.userId,
      watchlistId,
      itemId,
    );
  }
}
