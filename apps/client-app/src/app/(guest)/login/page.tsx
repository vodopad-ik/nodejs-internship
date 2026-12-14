'use client';

import { AuthCard } from '@/components/auth/auth-card';
import { OAuthButtons } from '@/components/auth/oauth-buttons';
import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { APP_ROUTES } from '@/config/routes';
import { useAuth } from '@/context/auth-context';
import { extractErrorMessage } from '@/lib/api/api-error';
import { loginSchema, type LoginFormValues } from '@/lib/validations/auth.schema';
import { zodResolver } from '@hookform/resolvers/zod';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useState } from 'react';
import { useForm } from 'react-hook-form';

function OAuthQueryErrorBanner() {
  const searchParams = useSearchParams();
  const oauthError = searchParams.get('error');

  if (!oauthError) {
    return null;
  }

  return (
    <Alert variant="error" title="Authentication failed" className="mb-5">
      {oauthError}
    </Alert>
  );
}

export default function LoginPage() {
  const { login } = useAuth();
  const router = useRouter();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onBlur',
    reValidateMode: 'onChange',
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitError(null);
    try {
      await login(values);
      router.replace(APP_ROUTES.FEED);
    } catch (error) {
      setSubmitError(extractErrorMessage(error, 'Unable to sign in. Check your credentials.'));
    }
  };

  return (
    <AuthCard
      title="Sign in to Innogram"
      subtitle="Welcome back! Enter your credentials to continue."
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link href={APP_ROUTES.SIGNUP} className="font-semibold text-brand hover:underline">
            Sign up
          </Link>
        </>
      }
    >
      <Suspense fallback={null}>
        <OAuthQueryErrorBanner />
      </Suspense>

      {submitError ? (
        <Alert variant="error" className="mb-5">
          {submitError}
        </Alert>
      ) : null}

      <form
        method="post"
        action={APP_ROUTES.LOGIN}
        onSubmit={handleSubmit(onSubmit)}
        noValidate
        className="flex flex-col gap-4"
      >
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
          label="Password"
          type="password"
          placeholder="Enter your password"
          autoComplete="current-password"
          enterKeyHint="done"
          enablePasswordToggle
          required
          errorMessage={errors.password?.message}
          {...register('password')}
        />

        <Button type="submit" variant="primary" size="lg" fullWidth isLoading={isSubmitting}>
          Sign in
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
