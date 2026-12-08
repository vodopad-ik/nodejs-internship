import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { UsersModule } from '../users/users.module';
import { AdminProfileConfigurationsController } from './admin-profile-configurations.controller';
import { ProfileConfigurationsController } from './profile-configurations.controller';
import { ProfileConfigurationsService } from './profile-configurations.service';

@Module({
  imports: [AuthModule, UsersModule],
  controllers: [ProfileConfigurationsController, AdminProfileConfigurationsController],
  providers: [ProfileConfigurationsService],
  exports: [ProfileConfigurationsService],
})
export class ProfileConfigurationsModule {}
