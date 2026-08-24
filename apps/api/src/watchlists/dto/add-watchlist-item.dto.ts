import {
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class AddWatchlistItemDto {
  @IsString()
  securityId!: string;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  targetPrice?: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  stopPrice?: number;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string;
}
