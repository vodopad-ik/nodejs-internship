import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsNotEmpty, IsString, MinLength } from 'class-validator';
import { PostFilterQueryDto } from './post-filter-query.dto';

export class SearchPostDto extends PostFilterQueryDto {
  @ApiProperty({
    description: 'Case-insensitive text query matched against post captions',
    minLength: 1,
    example: 'sunset',
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MinLength(1)
  query!: string;
}
