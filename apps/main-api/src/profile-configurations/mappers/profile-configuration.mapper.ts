export interface UserProfileConfigurationSource {
  id: string;
  key: string;
  description: string | null;
  profile: Array<{ isEnabled: boolean }>;
}

export interface AdminProfileConfigurationSource {
  id: string;
  key: string;
  description: string | null;
  isDisabled: boolean;
  _count?: {
    profile: number;
  };
}

export interface UserProfileConfigurationResponse {
  id: string;
  key: string;
  description: string | null;
  isEnabled: boolean;
}

export interface AdminProfileConfigurationResponse {
  id: string;
  key: string;
  description: string | null;
  isDisabled: boolean;
  userSettingsCount: number;
}

export function toUserProfileConfigurationResponse(
  configuration: UserProfileConfigurationSource,
): UserProfileConfigurationResponse {
  return {
    id: configuration.id,
    key: configuration.key,
    description: configuration.description,
    isEnabled: configuration.profile[0]?.isEnabled ?? true,
  };
}

export function toAdminProfileConfigurationResponse(
  configuration: AdminProfileConfigurationSource,
): AdminProfileConfigurationResponse {
  return {
    id: configuration.id,
    key: configuration.key,
    description: configuration.description,
    isDisabled: configuration.isDisabled,
    userSettingsCount: configuration._count?.profile ?? 0,
  };
}
