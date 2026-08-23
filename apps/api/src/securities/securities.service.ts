import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { CreateSecurityDto } from './dto/create-security.dto';
import { UpdateSecurityDto } from './dto/update-security.dto';

@Injectable()
export class SecuritiesService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateSecurityDto) {
    const symbol = dto.symbol.trim().toUpperCase();

    const existing = await this.prisma.security.findUnique({
      where: { symbol },
    });

    if (existing) {
      throw new ConflictException('Security symbol already exists');
    }

    return this.prisma.security.create({
      data: {
        symbol,
        companyName: dto.companyName.trim(),
        sector: dto.sector?.trim(),
        isActive: dto.isActive ?? true,
      },
    });
  }

  findAll() {
    return this.prisma.security.findMany({
      orderBy: {
        symbol: 'asc',
      },
    });
  }

  async findById(id: string) {
    const security = await this.prisma.security.findUnique({
      where: { id },
    });

    if (!security) {
      throw new NotFoundException('Security not found');
    }

    return security;
  }

  async findBySymbol(symbol: string) {
    const normalizedSymbol = symbol.trim().toUpperCase();

    const security = await this.prisma.security.findUnique({
      where: {
        symbol: normalizedSymbol,
      },
    });

    if (!security) {
      throw new NotFoundException('Security not found');
    }

    return security;
  }

  async update(id: string, dto: UpdateSecurityDto) {
    await this.findById(id);

    if (dto.symbol !== undefined) {
      const symbol = dto.symbol.trim().toUpperCase();

      const existing = await this.prisma.security.findUnique({
        where: { symbol },
      });

      if (existing && existing.id !== id) {
        throw new ConflictException('Security symbol already exists');
      }
    }

    return this.prisma.security.update({
      where: { id },
      data: {
        ...(dto.symbol !== undefined && {
          symbol: dto.symbol.trim().toUpperCase(),
        }),
        ...(dto.companyName !== undefined && {
          companyName: dto.companyName.trim(),
        }),
        ...(dto.sector !== undefined && {
          sector: dto.sector.trim(),
        }),
        ...(dto.isActive !== undefined && {
          isActive: dto.isActive,
        }),
      },
    });
  }
}
