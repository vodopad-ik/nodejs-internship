import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import {
  ApiBadRequestResponse,
  ApiBearerAuth,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { AccessGuard } from '../auth/guards/access.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateProfileConfigurationDto } from './dto/create-profile-configuration.dto';
import { UpdateProfileConfigurationDto } from './dto/update-profile-configuration.dto';
import { ProfileConfigurationsService } from './profile-configurations.service';

@ApiTags('admin/profile-configurations')
@ApiBearerAuth()
@UseGuards(AccessGuard, RolesGuard)
@Roles(Role.ADMIN)
@Controller('admin/profile-configurations')
export class AdminProfileConfigurationsController {
  constructor(private readonly profileConfigurationsService: ProfileConfigurationsService) {}

  @Get()
  @ApiOperation({ summary: 'List all profile configurations including disabled ones (Admin only)' })
  @ApiOkResponse({ description: 'List of all profile configurations' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  async findAllForAdmin() {
    return this.profileConfigurationsService.findAllForAdmin();
  }

  @Get('catalog')
  @ApiOperation({
    summary: 'List built-in notification feature-flag keys and their creation status (Admin only)',
  })
  @ApiOkResponse({ description: 'Catalog of supported notification configuration keys' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  async getCatalogForAdmin() {
    return this.profileConfigurationsService.getCatalogForAdmin();
  }

  @Post()
  @ApiOperation({ summary: 'Create a new profile configuration feature flag (Admin only)' })
  @ApiCreatedResponse({ description: 'Profile configuration created successfully' })
  @ApiConflictResponse({ description: 'Profile configuration with this key already exists' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  async create(@Body() dto: CreateProfileConfigurationDto) {
    return this.profileConfigurationsService.create(dto);
  }

  @Patch(':configurationId')
  @ApiOperation({
    summary: 'Update description or disable/enable a profile configuration (Admin only)',
  })
  @ApiParam({ name: 'configurationId', description: 'Profile configuration ID' })
  @ApiOkResponse({ description: 'Profile configuration updated successfully' })
  @ApiBadRequestResponse({ description: 'At least one field must be provided for update' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  @ApiNotFoundResponse({ description: 'Profile configuration not found' })
  async update(
    @Param('configurationId') configurationId: string,
    @Body() dto: UpdateProfileConfigurationDto,
  ) {
    return this.profileConfigurationsService.update(configurationId, dto);
  }

  @Delete(':configurationId')
  @ApiOperation({ summary: 'Delete a profile configuration (Admin only)' })
  @ApiParam({ name: 'configurationId', description: 'Profile configuration ID' })
  @ApiOkResponse({ description: 'Profile configuration deleted successfully' })
  @ApiForbiddenResponse({ description: 'Admin role required' })
  @ApiNotFoundResponse({ description: 'Profile configuration not found' })
  async remove(@Param('configurationId') configurationId: string) {
    return this.profileConfigurationsService.remove(configurationId);
  }
}
