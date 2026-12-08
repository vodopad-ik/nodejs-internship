import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateProfileConfigurationDto {
  @ApiPropertyOptional({
    example: 'Email notifications when another user likes your post',
    description: 'Updated human-readable description',
    maxLength: 255,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({
    example: true,
    description: 'Set true to disable configuration globally and hide it from users',
  })
  @IsOptional()
  @IsBoolean()
  isDisabled?: boolean;
}
