import { Body, Controller, Delete, Get, Param, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { AccessGuard } from '../auth/guards/access.guard';
import { CurrentUserId } from '../common/decorators/current-user-id.decorator';
import { UpdateMyProfileDto } from './dto/update-my-profile.dto';
import { ProfilesService } from './profiles.service';

@ApiTags('profiles')
@ApiBearerAuth()
@UseGuards(AccessGuard)
@Controller('profiles')
export class ProfilesController {
  constructor(private readonly profilesService: ProfilesService) {}

  @Get('me')
  @ApiOperation({ summary: 'Get authenticated user profile and account stats' })
  getMyProfile(@CurrentUserId() userId: string) {
    return this.profilesService.getMyProfile(userId);
  }

  @Get('by-username/:username')
  @ApiOperation({ summary: 'Get profile by username with follow relationship status' })
  getProfileByUsername(@Param('username') username: string, @CurrentUserId() userId: string) {
    return this.profilesService.getProfileByUsername(username, userId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Update authenticated user profile (username is immutable)' })
  updateMyProfile(@CurrentUserId() userId: string, @Body() dto: UpdateMyProfileDto) {
    return this.profilesService.updateMyProfile(userId, dto);
  }

  @Delete('me')
  @ApiOperation({ summary: 'Soft delete authenticated user profile with 30-day recovery window' })
  softDeleteMyProfile(@CurrentUserId() userId: string) {
    return this.profilesService.softDeleteMyProfile(userId);
  }

  @Post('me/recover')
  @ApiOperation({ summary: 'Recover soft-deleted profile within the 30-day recovery period' })
  recoverMyProfile(@CurrentUserId() userId: string) {
    return this.profilesService.recoverMyProfile(userId);
  }
}
