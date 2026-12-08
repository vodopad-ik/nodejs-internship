import { ApiProperty } from '@nestjs/swagger';
import { IsBoolean } from 'class-validator';

export class ToggleProfileConfigurationDto {
  @ApiProperty({
    example: false,
    description: 'Whether this configuration is enabled for the current user profile',
  })
  @IsBoolean()
  isEnabled: boolean;
}
