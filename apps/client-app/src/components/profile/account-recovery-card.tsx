'use client';

import { Alert } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { extractErrorMessage } from '@/lib/api/api-error';
import { profilesApi } from '@/lib/api/profiles.api';
import type { MyProfileData } from '@/types/profile.types';
import { LogOut, RotateCcw, ShieldAlert } from 'lucide-react';
import { useState } from 'react';

export interface AccountRecoveryCardProps {
  account: MyProfileData;
  onRecovered: (recoveredAccount: MyProfileData) => void;
  onSignOut: () => void;
}

function formatTimestamp(isoString: string | null): string {
  if (!isoString) {
    return 'Unknown date';
  }

  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return 'Unknown date';
  }

  return new Intl.DateTimeFormat('en-US', {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(date);
}

export function AccountRecoveryCard({ account, onRecovered, onSignOut }: AccountRecoveryCardProps) {
  const [isRecovering, setIsRecovering] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const handleRecover = async () => {
    setErrorMessage(null);
    setIsRecovering(true);

    try {
      const recovered = await profilesApi.recoverMe();
      onRecovered(recovered);
    } catch (error) {
      setErrorMessage(extractErrorMessage(error, 'Failed to recover your profile.'));
    } finally {
      setIsRecovering(false);
    }
  };

  return (
    <section
      aria-labelledby="account-recovery-heading"
      className="mx-auto max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-sm sm:p-8"
    >
      <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-100 text-amber-800">
        <ShieldAlert aria-hidden="true" className="h-6 w-6" />
      </div>

      <h1 id="account-recovery-heading" className="text-xl font-bold text-ink">
        Profile scheduled for deletion
      </h1>

      <p className="mt-2 text-sm text-ink-muted">
        Your profile <span className="font-semibold text-ink">@{account.profile.username}</span> was
        deactivated on{' '}
        <span className="font-medium text-ink">{formatTimestamp(account.profile.deletedAt)}</span>.
        You can restore full access until{' '}
        <span className="font-semibold text-ink">
          {formatTimestamp(account.profile.recoveryDeadline)}
        </span>
        . After this deadline, recovery is no longer possible.
      </p>

      {errorMessage ? (
        <Alert variant="error" className="mt-4">
          {errorMessage}
        </Alert>
      ) : null}

      <div className="mt-6 flex flex-col gap-3 sm:flex-row">
        <Button
          type="button"
          variant="primary"
          size="md"
          fullWidth
          isLoading={isRecovering}
          leftIcon={<RotateCcw className="h-4 w-4" />}
          onClick={handleRecover}
        >
          Recover profile
        </Button>

        <Button
          type="button"
          variant="outline"
          size="md"
          fullWidth
          disabled={isRecovering}
          leftIcon={<LogOut className="h-4 w-4" />}
          onClick={onSignOut}
        >
          Sign out
        </Button>
      </div>
    </section>
  );
}
