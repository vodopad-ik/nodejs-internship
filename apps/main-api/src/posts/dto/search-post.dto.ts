import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { PostFilterQueryDto } from './post-filter-query.dto';

export class SearchPostDto extends PostFilterQueryDto {
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  query!: string;
}
