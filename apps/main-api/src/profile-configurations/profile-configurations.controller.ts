import { Body, Controller, Get, Param, Patch, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { AccessGuard } from '../auth/guards/access.guard';
import { CurrentUserId } from '../common/decorators/current-user-id.decorator';
import { BulkToggleProfileConfigurationsDto } from './dto/bulk-toggle-profile-configurations.dto';
import { ToggleProfileConfigurationDto } from './dto/toggle-profile-configuration.dto';
import { ProfileConfigurationsService } from './profile-configurations.service';

@ApiTags('profile-configurations')
@ApiBearerAuth()
@UseGuards(AccessGuard)
@Controller('profile-configurations')
export class ProfileConfigurationsController {
  constructor(private readonly profileConfigurationsService: ProfileConfigurationsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get active profile configurations and current user ON/OFF preferences',
  })
  @ApiOkResponse({ description: 'List of active profile configurations for current user' })
  async findAllForUser(@CurrentUserId() userId: string) {
    return this.profileConfigurationsService.findAllForUser(userId);
  }

  @Patch()
  @ApiOperation({ summary: 'Bulk toggle ON/OFF multiple active profile configurations' })
  @ApiOkResponse({ description: 'Updated list of active profile configurations' })
  @ApiNotFoundResponse({ description: 'One or more active profile configurations not found' })
  async bulkToggleForUser(
    @CurrentUserId() userId: string,
    @Body() dto: BulkToggleProfileConfigurationsDto,
  ) {
    return this.profileConfigurationsService.bulkToggleForUser(userId, dto);
  }

  @Patch(':configurationId')
  @ApiOperation({ summary: 'Toggle a single active profile configuration ON/OFF for current user' })
  @ApiParam({ name: 'configurationId', description: 'Profile configuration ID' })
  @ApiOkResponse({ description: 'Profile configuration preference updated' })
  @ApiNotFoundResponse({ description: 'Active profile configuration not found' })
  async toggleForUser(
    @CurrentUserId() userId: string,
    @Param('configurationId') configurationId: string,
    @Body() dto: ToggleProfileConfigurationDto,
  ) {
    return this.profileConfigurationsService.toggleForUser(userId, configurationId, dto);
  }
}
