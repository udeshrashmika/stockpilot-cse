import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreateMarketPriceDto {
  @IsString()
  securityId!: string;

  @IsNumber()
  @IsPositive()
  lastPrice!: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  previousClose?: number;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  source?: string;

  @IsDateString()
  asOf!: string;
}
