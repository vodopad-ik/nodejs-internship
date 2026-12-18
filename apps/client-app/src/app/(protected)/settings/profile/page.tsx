'use client';

import { AvatarUploadField } from '@/components/profile/avatar-upload-field';
import { DeleteProfileDialog } from '@/components/profile/delete-profile-dialog';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { extractErrorMessage } from '@/lib/api/api-error';
import { assetsApi } from '@/lib/api/assets.api';
import { profilesApi } from '@/lib/api/profiles.api';
import { getLocalTodayIsoDate } from '@/lib/validations/auth.schema';
import {
  MAX_BIO_LENGTH,
  updateProfileSchema,
  type UpdateProfileFormValues,
} from '@/lib/validations/profile.schema';
import type { UpdateMyProfilePayload } from '@/types/profile.types';
import { zodResolver } from '@hookform/resolvers/zod';
import { ArrowLeft, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

export default function EditProfileSettingsPage() {
  const { account, setAccount, refreshProfile } = useAuth();

  const [selectedAvatarFile, setSelectedAvatarFile] = useState<File | null>(null);
  const [isAvatarRemoved, setIsAvatarRemoved] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeletingProfile, setIsDeletingProfile] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const maxBirthDate = useMemo(() => getLocalTodayIsoDate(), []);

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<UpdateProfileFormValues>({
    resolver: zodResolver(updateProfileSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      displayName: account?.profile.displayName ?? '',
      bio: account?.profile.bio ?? '',
      birthday: account?.profile.birthday ?? '',
      isPublic: account?.profile.isPublic ?? true,
    },
  });

  useEffect(() => {
    if (!account) {
      return;
    }

    reset({
      displayName: account.profile.displayName ?? '',
      bio: account.profile.bio ?? '',
      birthday: account.profile.birthday ?? '',
      isPublic: account.profile.isPublic,
    });
  }, [account, reset]);

  if (!account) {
    return null;
  }

  const watchedBio = watch('bio') ?? '';
  const watchedDisplayName = watch('displayName');

  const handleAvatarFileSelect = (file: File | null) => {
    setSelectedAvatarFile(file);
    if (file) {
      setIsAvatarRemoved(false);
    }
  };

  const handleRemoveCurrentAvatar = () => {
    setSelectedAvatarFile(null);
    setIsAvatarRemoved(true);
  };

  const onSubmit = async (values: UpdateProfileFormValues) => {
    setSubmitError(null);
    setSuccessMessage(null);

    try {
      let nextAvatarUrl: string | null | undefined;
      if (selectedAvatarFile) {
        const uploadedAssets = await assetsApi.uploadFiles([selectedAvatarFile]);
        nextAvatarUrl = uploadedAssets[0]?.filePath;
      } else if (isAvatarRemoved) {
        nextAvatarUrl = null;
      }

      const payload: UpdateMyProfilePayload = {
        displayName: values.displayName.trim(),
        bio: values.bio.trim() ? values.bio.trim() : null,
        birthday: values.birthday ? values.birthday : null,
        isPublic: values.isPublic,
        ...(nextAvatarUrl !== undefined ? { avatarUrl: nextAvatarUrl } : {}),
      };

      const updatedAccount = await profilesApi.updateMe(payload);
      setAccount(updatedAccount);
      setSelectedAvatarFile(null);
      setIsAvatarRemoved(false);
      setSuccessMessage('Your profile changes have been saved.');
    } catch (error) {
      setSubmitError(extractErrorMessage(error, 'Failed to update profile. Please try again.'));
    }
  };

  const handleConfirmSoftDelete = async () => {
    setDeleteError(null);
    setIsDeletingProfile(true);

    try {
      await profilesApi.softDeleteMe();
      setIsDeleteDialogOpen(false);
      await refreshProfile();
    } catch (error) {
      setDeleteError(extractErrorMessage(error, 'Failed to delete profile. Please try again.'));
    } finally {
      setIsDeletingProfile(false);
    }
  };

  const effectiveCurrentAvatarUrl = isAvatarRemoved ? null : account.profile.avatarUrl;

  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-6">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-ink">Edit profile</h1>
          <p className="mt-0.5 text-sm text-ink-muted">
            Manage your public identity, privacy settings, and account status.
          </p>
        </div>

        <Link href={APP_ROUTES.PROFILE}>
          <Button variant="ghost" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to profile
          </Button>
        </Link>
      </div>

      <section
        aria-labelledby="profile-details-heading"
        className="rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8"
      >
        <h2 id="profile-details-heading" className="visually-hidden">
          Profile information
        </h2>

        {submitError ? (
          <Alert variant="error" className="mb-5">
            {submitError}
          </Alert>
        ) : null}

        {successMessage ? (
          <Alert variant="success" className="mb-5">
            {successMessage}
          </Alert>
        ) : null}

        <form
          method="post"
          action={APP_ROUTES.PROFILE_EDIT}
          onSubmit={handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-5"
        >
          <AvatarUploadField
            selectedFile={selectedAvatarFile}
            onFileSelect={handleAvatarFileSelect}
            currentAvatarUrl={effectiveCurrentAvatarUrl}
            onRemoveCurrent={handleRemoveCurrentAvatar}
            fallbackText={watchedDisplayName || account.profile.username}
            disabled={isSubmitting}
          />

          <Input
            label="Username"
            name="username_readonly"
            value={`@${account.profile.username}`}
            readOnly
            disabled
            helperText="Username is permanent and cannot be edited."
          />

          <Input
            label="Display name"
            type="text"
            placeholder="Your full name or nickname"
            autoComplete="name"
            required
            errorMessage={errors.displayName?.message}
            {...register('displayName')}
          />

          <Textarea
            label="Bio"
            placeholder="Write a short bio about yourself..."
            rows={4}
            maxLength={MAX_BIO_LENGTH}
            currentLength={watchedBio.length}
            errorMessage={errors.bio?.message}
            {...register('bio')}
          />

          <Input
            label="Date of birth"
            type="date"
            autoComplete="bday"
            max={maxBirthDate}
            errorMessage={errors.birthday?.message}
            {...register('birthday')}
          />

          <Switch
            label="Public profile"
            description="When enabled, anyone on Innogram can view your posts. Turn off to make your account private so only approved followers can view your posts."
            disabled={isSubmitting}
            {...register('isPublic')}
          />

          <div className="flex items-center justify-end gap-3 border-t border-border pt-4">
            <Link href={APP_ROUTES.PROFILE}>
              <Button type="button" variant="outline" size="md" disabled={isSubmitting}>
                Cancel
              </Button>
            </Link>
            <Button type="submit" variant="primary" size="md" isLoading={isSubmitting}>
              Save changes
            </Button>
          </div>
        </form>
      </section>

      <section
        aria-labelledby="danger-zone-heading"
        className="rounded-2xl border border-danger/30 bg-surface p-6 shadow-sm sm:p-8"
      >
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 id="danger-zone-heading" className="text-base font-bold text-danger">
              Delete profile
            </h2>
            <p className="mt-1 text-sm text-ink-muted">
              Deactivate your profile now. You can sign back in within 30 days to recover your
              account before permanent deletion.
            </p>
          </div>

          <Button
            type="button"
            variant="danger"
            size="md"
            leftIcon={<Trash2 className="h-4 w-4" />}
            onClick={() => {
              setDeleteError(null);
              setIsDeleteDialogOpen(true);
            }}
          >
            Delete profile
          </Button>
        </div>
      </section>

      <DeleteProfileDialog
        isOpen={isDeleteDialogOpen}
        isDeleting={isDeletingProfile}
        errorMessage={deleteError}
        onClose={() => setIsDeleteDialogOpen(false)}
        onConfirmDelete={() => {
          void handleConfirmSoftDelete();
        }}
      />
    </div>
  );
}
