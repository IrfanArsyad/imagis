import { IsString, IsOptional, IsDateString } from 'class-validator';

export class CreateShareDto {
  @IsString()
  imageId: string;

  @IsString()
  @IsOptional()
  password?: string;

  @IsDateString()
  @IsOptional()
  expiresAt?: string;
}
