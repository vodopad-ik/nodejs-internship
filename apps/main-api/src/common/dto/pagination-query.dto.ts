import { Transform } from 'class-transformer';
import { IsInt, IsOptional, Max, Min } from 'class-validator';

export const SORT_ORDER_VALUES = ['desc', 'asc'] as const;
export type SortOrder = (typeof SORT_ORDER_VALUES)[number];
export const DEFAULT_SORT_ORDER: SortOrder = 'desc';

export class PaginationQueryDto {
  @IsOptional()
  @Transform(({ value }) => (value !== undefined ? Number(value) : 1))
  @IsInt()
  @Min(1)
  page: number = 1;

  @IsOptional()
  @Transform(({ value }) => (value !== undefined ? Number(value) : 10))
  @IsInt()
  @Min(1)
  @Max(50)
  limit: number = 10;
}
