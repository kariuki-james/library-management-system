import { BorrowStatus } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpdateBorrowRequestDto {
  @IsOptional()
  @IsEnum(BorrowStatus)
  status?: BorrowStatus;

  @IsOptional()
  @IsDateString()
  dueDate?: string;

  @IsOptional()
  @IsDateString()
  returnedAt?: string;

  /** Alias for `returnedAt`, matching the fine calculator's vocabulary. */
  @IsOptional()
  @IsDateString()
  returnDate?: string;

  @IsOptional()
  @IsString()
  notes?: string;

  /** Optional per-request override for the daily late fee. */
  @IsOptional()
  @IsNumber()
  @Min(0)
  ratePerDay?: number;
}
