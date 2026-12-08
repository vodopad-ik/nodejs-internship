import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { ERROR_MESSAGES, SUCCESS_MESSAGES } from '../common/constants/messages.constants';
import { PrismaService } from '../prisma/prisma.service';
import { UsersService } from '../users/users.service';
import { NOTIFICATION_CONFIGURATION_CATALOG } from './constants/profile-configurations.constants';
import { BulkToggleProfileConfigurationsDto } from './dto/bulk-toggle-profile-configurations.dto';
import { CreateProfileConfigurationDto } from './dto/create-profile-configuration.dto';
import { ToggleProfileConfigurationDto } from './dto/toggle-profile-configuration.dto';
import { UpdateProfileConfigurationDto } from './dto/update-profile-configuration.dto';
import {
  AdminProfileConfigurationResponse,
  toAdminProfileConfigurationResponse,
  toUserProfileConfigurationResponse,
  UserProfileConfigurationResponse,
} from './mappers/profile-configuration.mapper';

@Injectable()
export class ProfileConfigurationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly usersService: UsersService,
  ) {}

  async findAllForUser(userId: string): Promise<UserProfileConfigurationResponse[]> {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const configurations = await this.prisma.profileConfiguration.findMany({
      where: { isDisabled: false },
      orderBy: { key: 'asc' },
      include: {
        profile: {
          where: { profileId: currentProfile.id },
          select: { isEnabled: true },
        },
      },
    });

    return configurations.map((configuration) => toUserProfileConfigurationResponse(configuration));
  }

  async toggleForUser(
    userId: string,
    configurationId: string,
    dto: ToggleProfileConfigurationDto,
  ): Promise<UserProfileConfigurationResponse> {
    const currentProfile = await this.usersService.getProfileByUserId(userId);
    const configuration = await this.prisma.profileConfiguration.findUnique({
      where: { id: configurationId },
    });

    if (!configuration || configuration.isDisabled) {
      throw new NotFoundException(ERROR_MESSAGES.PROFILE_CONFIGURATION_NOT_FOUND);
    }

    await this.prisma.profileToProfileConfiguration.upsert({
      where: {
        profileId_configurationId: {
          profileId: currentProfile.id,
          configurationId,
        },
      },
      create: {
        profileId: currentProfile.id,
        configurationId,
        isEnabled: dto.isEnabled,
      },
      update: {
        isEnabled: dto.isEnabled,
      },
    });

    return {
      id: configuration.id,
      key: configuration.key,
      description: configuration.description,
      isEnabled: dto.isEnabled,
    };
  }

  async bulkToggleForUser(
    userId: string,
    dto: BulkToggleProfileConfigurationsDto,
  ): Promise<UserProfileConfigurationResponse[]> {
    const currentProfile = await this.usersService.getProfileByUserId(userId);

    const updatesById = new Map<string, boolean>();
    for (const item of dto.items) {
      updatesById.set(item.configurationId, item.isEnabled);
    }

    const configurationIds = Array.from(updatesById.keys());
    const activeCount = await this.prisma.profileConfiguration.count({
      where: {
        id: { in: configurationIds },
        isDisabled: false,
      },
    });

    if (activeCount !== configurationIds.length) {
      throw new NotFoundException(ERROR_MESSAGES.PROFILE_CONFIGURATION_NOT_FOUND);
    }

    await this.prisma.$transaction(
      Array.from(updatesById.entries()).map(([configurationId, isEnabled]) =>
        this.prisma.profileToProfileConfiguration.upsert({
          where: {
            profileId_configurationId: {
              profileId: currentProfile.id,
              configurationId,
            },
          },
          create: {
            profileId: currentProfile.id,
            configurationId,
            isEnabled,
          },
          update: {
            isEnabled,
          },
        }),
      ),
    );

    return this.findAllForUser(userId);
  }

  async findAllForAdmin(): Promise<AdminProfileConfigurationResponse[]> {
    const configurations = await this.prisma.profileConfiguration.findMany({
      orderBy: { key: 'asc' },
      include: {
        _count: {
          select: {
            profile: true,
          },
        },
      },
    });

    return configurations.map((configuration) =>
      toAdminProfileConfigurationResponse(configuration),
    );
  }

  async getCatalogForAdmin() {
    const existing = await this.prisma.profileConfiguration.findMany({
      select: {
        id: true,
        key: true,
        isDisabled: true,
      },
    });

    const existingByKey = new Map(existing.map((item) => [item.key, item]));

    return NOTIFICATION_CONFIGURATION_CATALOG.map((item) => {
      const record = existingByKey.get(item.key);
      return {
        ...item,
        isCreated: Boolean(record),
        configurationId: record?.id ?? null,
        isDisabled: record?.isDisabled ?? null,
      };
    });
  }

  async create(dto: CreateProfileConfigurationDto): Promise<AdminProfileConfigurationResponse> {
    try {
      const configuration = await this.prisma.profileConfiguration.create({
        data: {
          key: dto.key,
          description: dto.description,
          isDisabled: dto.isDisabled ?? false,
        },
        include: {
          _count: {
            select: {
              profile: true,
            },
          },
        },
      });

      return toAdminProfileConfigurationResponse(configuration);
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ConflictException(ERROR_MESSAGES.PROFILE_CONFIGURATION_KEY_EXISTS);
      }
      throw error;
    }
  }

  async update(
    configurationId: string,
    dto: UpdateProfileConfigurationDto,
  ): Promise<AdminProfileConfigurationResponse> {
    if (dto.description === undefined && dto.isDisabled === undefined) {
      throw new BadRequestException(ERROR_MESSAGES.NO_FIELDS_TO_UPDATE);
    }

    try {
      const configuration = await this.prisma.profileConfiguration.update({
        where: { id: configurationId },
        data: {
          ...(dto.description !== undefined && { description: dto.description }),
          ...(dto.isDisabled !== undefined && { isDisabled: dto.isDisabled }),
        },
        include: {
          _count: {
            select: {
              profile: true,
            },
          },
        },
      });

      return toAdminProfileConfigurationResponse(configuration);
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(ERROR_MESSAGES.PROFILE_CONFIGURATION_NOT_FOUND);
      }
      throw error;
    }
  }

  async remove(configurationId: string): Promise<{ message: string }> {
    try {
      await this.prisma.profileConfiguration.delete({
        where: { id: configurationId },
      });
    } catch (error: unknown) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025') {
        throw new NotFoundException(ERROR_MESSAGES.PROFILE_CONFIGURATION_NOT_FOUND);
      }
      throw error;
    }

    return { message: SUCCESS_MESSAGES.PROFILE_CONFIGURATION_DELETED };
  }
}
