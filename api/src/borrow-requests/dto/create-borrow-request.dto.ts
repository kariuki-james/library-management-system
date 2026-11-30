import {
  ArrayNotEmpty,
  ArrayUnique,
  IsArray,
  IsInt,
  IsOptional,
  IsString,
  Min,
  ValidateIf,
} from 'class-validator';

/**
 * Accepts either a single book (`bookId`) or the whole reading list
 * (`bookIds`). `books` is a convenience alias for clients that post the
 * reading-list items directly.
 */
export class CreateBorrowRequestDto {
  @ValidateIf(
    (dto: CreateBorrowRequestDto) =>
      dto.bookId === undefined && !dto.books?.length,
  )
  @IsArray()
  @ArrayNotEmpty()
  @ArrayUnique()
  @IsInt({ each: true })
  @Min(1, { each: true })
  bookIds?: number[];

  @ValidateIf(
    (dto: CreateBorrowRequestDto) => !dto.bookIds?.length && !dto.books?.length,
  )
  @IsInt()
  @Min(1)
  bookId?: number;

  @IsOptional()
  @IsArray()
  books?: Array<number | { id?: number; bookId?: number }>;

  @IsOptional()
  @IsString()
  notes?: string;
}
