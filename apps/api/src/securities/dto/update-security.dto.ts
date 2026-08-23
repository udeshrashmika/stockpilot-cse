import {
  IsBoolean,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateSecurityDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(30)
  symbol?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  companyName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(150)
  sector?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean;
}
