import type { UploadedAsset } from '@/types/asset.types';
import { httpClient } from './http-client';

export const assetsApi = {
  uploadFiles(files: File[], accessTokenOverride?: string): Promise<UploadedAsset[]> {
    const formData = new FormData();
    files.forEach((file) => {
      formData.append('files', file);
    });

    return httpClient.post<UploadedAsset[]>('/assets/upload', formData, {
      accessTokenOverride,
    });
  },
};
