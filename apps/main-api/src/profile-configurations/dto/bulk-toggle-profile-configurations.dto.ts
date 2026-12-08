import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsString,
  ValidateNested,
} from 'class-validator';

export class ProfileConfigurationToggleItemDto {
  @ApiProperty({
    example: 'clx111aaa222bbb333',
    description: 'ProfileConfiguration ID',
  })
  @IsString()
  @IsNotEmpty()
  configurationId: string;

  @ApiProperty({
    example: false,
    description: 'Whether this configuration should be enabled for the current user profile',
  })
  @IsBoolean()
  isEnabled: boolean;
}

export class BulkToggleProfileConfigurationsDto {
  @ApiProperty({
    type: [ProfileConfigurationToggleItemDto],
    description: 'List of profile configuration toggle updates',
  })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => ProfileConfigurationToggleItemDto)
  items: ProfileConfigurationToggleItemDto[];
}
