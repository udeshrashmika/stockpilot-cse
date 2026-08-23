import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';

import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CreateSecurityDto } from './dto/create-security.dto';
import { UpdateSecurityDto } from './dto/update-security.dto';
import { SecuritiesService } from './securities.service';

@Controller('securities')
@UseGuards(JwtAuthGuard)
export class SecuritiesController {
  constructor(private readonly securitiesService: SecuritiesService) {}

  @Post()
  create(@Body() dto: CreateSecurityDto) {
    return this.securitiesService.create(dto);
  }

  @Get()
  findAll() {
    return this.securitiesService.findAll();
  }

  @Get('symbol/:symbol')
  findBySymbol(@Param('symbol') symbol: string) {
    return this.securitiesService.findBySymbol(symbol);
  }

  @Get(':id')
  findById(@Param('id') id: string) {
    return this.securitiesService.findById(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSecurityDto) {
    return this.securitiesService.update(id, dto);
  }
}
