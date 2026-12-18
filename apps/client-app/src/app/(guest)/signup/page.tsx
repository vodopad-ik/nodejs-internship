'use client';

import { AuthCard } from '@/components/auth/auth-card';
import { OAuthButtons } from '@/components/auth/oauth-buttons';
import { AvatarUploadField } from '@/components/profile/avatar-upload-field';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { extractErrorMessage } from '@/lib/api/api-error';
import {
  getLocalTodayIsoDate,
  MIN_PASSWORD_LENGTH,
  signUpSchema,
  type SignUpFormValues,
} from '@/lib/validations/auth.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';

export default function SignUpPage() {
  const { signUp } = useAuth();
  const router = useRouter();

  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const maxBirthDate = useMemo(() => getLocalTodayIsoDate(), []);

  const {
    register,
    handleSubmit,
    watch,
    getValues,
    trigger,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<SignUpFormValues>({
    resolver: zodResolver(signUpSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      username: '',
      displayName: '',
      birthday: '',
      password: '',
      confirmPassword: '',
    },
  });

  const watchedDisplayName = watch('displayName');
  const watchedUsername = watch('username');

  const passwordRegistration = register('password', {
    onChange: () => {
      if (getValues('confirmPassword')) {
        void trigger('confirmPassword');
      }
    },
  });

  const onSubmit = async (values: SignUpFormValues) => {
    setSubmitError(null);

    try {
      await signUp(
        {
          email: values.email.trim(),
          username: values.username.trim(),
          displayName: values.displayName.trim(),
          birthday: values.birthday,
          password: values.password,
        },
        avatarFile,
      );
      router.replace(APP_ROUTES.FEED);
    } catch (error) {
      const message = extractErrorMessage(error, 'Registration failed. Please try again.');
      const lowerMessage = message.toLowerCase();

      if (lowerMessage.includes('username')) {
        setError('username', { type: 'server', message });
      } else if (lowerMessage.includes('email') || lowerMessage.includes('user already exists')) {
        setError('email', { type: 'server', message });
      }

      setSubmitError(message);
    }
  };

  return (
    <AuthCard
      title="Create your account"
      subtitle="Sign up to share photos, videos, and connect with friends."
      footer={
        <>
          Already have an account?{' '}
          <Link href={APP_ROUTES.LOGIN} className="font-semibold text-brand hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      {submitError ? (
        <Alert variant="error" className="mb-5">
          {submitError}
        </Alert>
      ) : null}

      <form
        method="post"
        action={APP_ROUTES.SIGNUP}
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
        <AvatarUploadField
          selectedFile={avatarFile}
          onFileSelect={setAvatarFile}
          fallbackText={watchedDisplayName || watchedUsername || 'New user'}
          disabled={isSubmitting}
        />

        <Input
          label="Email"
          type="email"
          placeholder="you@example.com"
          autoComplete="email"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          required
          errorMessage={errors.email?.message}
          {...register('email')}
        />

        <Input
          label="Username"
          type="text"
          placeholder="johndoe"
          autoComplete="username"
          autoCorrect="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="next"
          helperText="3–30 characters: letters, numbers, dots, or underscores. Cannot be changed later."
          required
          errorMessage={errors.username?.message}
          {...register('username')}
        />

        <Input
          label="Display name"
          type="text"
          placeholder="John Doe"
          autoComplete="name"
          enterKeyHint="next"
          required
          errorMessage={errors.displayName?.message}
          {...register('displayName')}
        />

        <Input
          label="Date of birth"
          type="date"
          autoComplete="bday"
          max={maxBirthDate}
          enterKeyHint="next"
          required
          errorMessage={errors.birthday?.message}
          {...register('birthday')}
        />

        <Input
          label="Password"
          type="password"
          placeholder="Create a password"
          autoComplete="new-password"
          enterKeyHint="next"
          helperText={`At least ${MIN_PASSWORD_LENGTH} characters.`}
          enablePasswordToggle
          required
          errorMessage={errors.password?.message}
          {...passwordRegistration}
        />

        <Input
          label="Confirm password"
          type="password"
          placeholder="Repeat your password"
          autoComplete="new-password"
          enterKeyHint="done"
          enablePasswordToggle
          required
          errorMessage={errors.confirmPassword?.message}
          {...register('confirmPassword')}
        />

        <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
          Create account
        </Button>
      </form>

      <div className="my-6 flex items-center gap-3">
        <div className="h-px flex-1 bg-border" />
        <span className="text-xs font-semibold uppercase tracking-wider text-ink-subtle">or</span>
        <div className="h-px flex-1 bg-border" />
      </div>

      <OAuthButtons disabled={isSubmitting} />
    </AuthCard>
  );
}
