import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';
import { PROFILE_CONFIGURATION_KEY_REGEX } from '../constants/profile-configurations.constants';

export class CreateProfileConfigurationDto {
  @ApiProperty({
    example: 'notification.post_like.email',
    description: 'Unique configuration key used as a feature flag',
    minLength: 3,
    maxLength: 100,
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(100)
  @Matches(PROFILE_CONFIGURATION_KEY_REGEX, {
    message: 'key must contain only lowercase letters, numbers, dots, underscores, or hyphens',
  })
  key: string;

  @ApiPropertyOptional({
    example: 'Email notifications for post likes',
    description: 'Human-readable description displayed on profile settings',
    maxLength: 255,
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MaxLength(255)
  description?: string;

  @ApiPropertyOptional({
    example: false,
    description: 'Whether this configuration is disabled by admin and hidden from users',
    default: false,
  })
  @IsOptional()
  @IsBoolean()
  isDisabled?: boolean;
}
