import { IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class CreatePortfolioDto {
  @IsString()
  @Length(1, 100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  @Length(3, 3)
  currency?: string;
}
