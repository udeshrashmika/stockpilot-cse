import {
  IsDateString,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
} from 'class-validator';

export class CreateMarketPriceDto {
  @IsString()
  securityId: string;

  @IsNumber()
  @IsPositive()
  lastPrice: number;

  @IsOptional()
  @IsNumber()
  @IsPositive()
  previousClose?: number;

  @IsOptional()
  @IsString()
  source?: string;

  @IsDateString()
  asOf: string;
}
