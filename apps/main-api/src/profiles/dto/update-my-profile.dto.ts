import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  MinLength,
} from 'class-validator';

export class UpdateMyProfileDto {
  @ApiPropertyOptional({ example: 'Jane Doe', maxLength: 100 })
  @IsOptional()
  @IsString()
  @MinLength(1, { message: 'Display name cannot be empty' })
  @MaxLength(100, { message: 'Display name must not exceed 100 characters' })
  displayName?: string;

  @ApiPropertyOptional({ example: 'Photography & travel enthusiast', maxLength: 500 })
  @IsOptional()
  @IsString()
  @MaxLength(500, { message: 'Bio must not exceed 500 characters' })
  bio?: string | null;

  @ApiPropertyOptional({ example: '1999-08-21', description: 'ISO 8601 date string' })
  @IsOptional()
  @IsDateString({}, { message: 'Birthday must be a valid ISO date string' })
  birthday?: string | null;

  @ApiPropertyOptional({ example: true, description: 'Whether the profile is public' })
  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;

  @ApiPropertyOptional({
    example: 'http://localhost:9000/innogram-media/posts/avatar.webp',
    nullable: true,
  })
  @IsOptional()
  @IsUrl({ require_tld: false }, { message: 'Avatar URL must be a valid URL' })
  avatarUrl?: string | null;
}
