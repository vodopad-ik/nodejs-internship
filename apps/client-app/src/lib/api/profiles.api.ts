import type {
  MyProfileData,
  PublicProfileData,
  SoftDeleteProfileResponse,
  UpdateMyProfilePayload,
} from '@/types/profile.types';
import { httpClient } from './http-client';

export const profilesApi = {
  getMe(): Promise<MyProfileData> {
    return httpClient.get<MyProfileData>('/profiles/me');
  },

  getByUsername(username: string): Promise<PublicProfileData> {
    return httpClient.get<PublicProfileData>(
      `/profiles/by-username/${encodeURIComponent(username)}`,
    );
  },

  updateMe(payload: UpdateMyProfilePayload, accessTokenOverride?: string): Promise<MyProfileData> {
    return httpClient.patch<MyProfileData>('/profiles/me', payload, {
      accessTokenOverride,
    });
  },

  softDeleteMe(): Promise<SoftDeleteProfileResponse> {
    return httpClient.delete<SoftDeleteProfileResponse>('/profiles/me');
  },

  recoverMe(): Promise<MyProfileData> {
    return httpClient.post<MyProfileData>('/profiles/me/recover');
  },
};
