import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto';

export const POST_SORT_BY_VALUES = [
  'updatedAt',
  'createdAt',
  'likesCount',
  'commentsCount',
] as const;
export type PostSortBy = (typeof POST_SORT_BY_VALUES)[number];
export const DEFAULT_POST_SORT_BY: PostSortBy = 'updatedAt';

export const SORT_ORDER_VALUES = ['desc', 'asc'] as const;
export type SortOrder = (typeof SORT_ORDER_VALUES)[number];
export const DEFAULT_SORT_ORDER: SortOrder = 'desc';

export const POST_MEDIA_FILTER_VALUES = ['all', 'image', 'video'] as const;
export type PostMediaFilter = (typeof POST_MEDIA_FILTER_VALUES)[number];
export const DEFAULT_POST_MEDIA_FILTER: PostMediaFilter = 'all';

export class PostFilterQueryDto extends PaginationQueryDto {
  @ApiPropertyOptional({
    enum: POST_SORT_BY_VALUES,
    default: DEFAULT_POST_SORT_BY,
    description: 'Field used to sort posts',
  })
  @IsOptional()
  @IsIn(POST_SORT_BY_VALUES)
  sortBy?: PostSortBy;

  @ApiPropertyOptional({
    enum: SORT_ORDER_VALUES,
    default: DEFAULT_SORT_ORDER,
    description: 'Sorting direction',
  })
  @IsOptional()
  @IsIn(SORT_ORDER_VALUES)
  sortOrder: SortOrder = DEFAULT_SORT_ORDER;

  @ApiPropertyOptional({
    enum: POST_MEDIA_FILTER_VALUES,
    default: DEFAULT_POST_MEDIA_FILTER,
    description: 'Filter posts by attached media asset type',
  })
  @IsOptional()
  @IsIn(POST_MEDIA_FILTER_VALUES)
  mediaType: PostMediaFilter = DEFAULT_POST_MEDIA_FILTER;
}
