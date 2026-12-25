import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsNotEmpty,
  IsString,
  MaxLength,
} from 'class-validator';

export class CreatePostDto {
  @ApiProperty({
    description: 'Post text caption (supports @username mentions)',
    minLength: 1,
    maxLength: 2200,
    example: 'Golden hour by the river @alex',
  })
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @IsNotEmpty()
  @MaxLength(2200)
  content!: string;

  @ApiProperty({
    description: 'Ordered list of uploaded media asset IDs (1 to 10 items)',
    type: [String],
    minItems: 1,
    maxItems: 10,
  })
  @IsArray()
  @ArrayMaxSize(10)
  @ArrayMinSize(1)
  @IsString({ each: true })
  assetIds!: string[];
}
