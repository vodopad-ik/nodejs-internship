import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, User } from '@prisma/client';
import { ERROR_MESSAGES } from '../common/constants/messages.constants';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

export interface CreateUserWithProfileInput {
  id: string;
  email: string;
  username: string;
  displayName?: string;
  birthday?: string;
  avatarUrl?: string;
}

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getProfileByUserId(userId: string) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });
    if (!profile) {
      throw new NotFoundException(ERROR_MESSAGES.PROFILE_NOT_FOUND);
    }
    return profile;
  }

  create(data: CreateUserWithProfileInput) {
    return this.prisma.user.create({
      data: {
        id: data.id,
        email: data.email,
        profile: {
          create: {
            username: data.username,
            displayName: data.displayName || data.username,
            ...(data.birthday ? { birthday: new Date(data.birthday) } : {}),
            ...(data.avatarUrl ? { avatarUrl: data.avatarUrl } : {}),
          },
        },
      },
      include: {
        profile: true,
      },
    });
  }

  findAll(): Promise<User[]> {
    return this.prisma.user.findMany({
      include: {
        profile: true,
      },
    });
  }

  async findOne(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        profile: true,
      },
    });
    if (!user) {
      throw new NotFoundException(ERROR_MESSAGES.USER_NOT_FOUND);
    }
    return user;
  }

  update(id: string, dto: UpdateUserDto): Promise<User> {
    const profileUpdate: Prisma.ProfileUpdateWithoutUserInput = {
      ...(dto.username !== undefined && { username: dto.username }),
      ...(dto.displayName !== undefined && { displayName: dto.displayName }),
      ...(dto.bio !== undefined && { bio: dto.bio }),
      ...(dto.isPublic !== undefined && { isPublic: dto.isPublic }),
      ...(dto.avatarUrl !== undefined && { avatarUrl: dto.avatarUrl }),
      ...(dto.birthday !== undefined && { birthday: new Date(dto.birthday) }),
    };

    const hasProfileUpdates = Object.keys(profileUpdate).length > 0;

    return this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.email !== undefined && { email: dto.email }),
        profile: hasProfileUpdates ? { update: profileUpdate } : undefined,
      },
      include: {
        profile: true,
      },
    });
  }

  remove(id: string): Promise<User> {
    return this.prisma.user.delete({
      where: { id },
    });
  }
}
