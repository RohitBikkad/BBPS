import React, { useSyncExternalStore, useState } from 'react';
import { Download, LoaderCircle } from 'lucide-react';
import {
  getInstallState,
  requestPwaInstall,
  subscribeToInstallState,
} from '../pwa/installPrompt';

interface InstallAppButtonProps {
  compact?: boolean;
}

export const InstallAppButton: React.FC<InstallAppButtonProps> = ({ compact = false }) => {
  const installState = useSyncExternalStore(subscribeToInstallState, getInstallState, getInstallState);
  const [installing, setInstalling] = useState(false);
  const [error, setError] = useState('');

  if (!installState.canInstall) return null;

  const handleInstall = async () => {
    setError('');
    setInstalling(true);
    try {
      await requestPwaInstall();
    } catch (installError) {
      console.error('Unable to open the native app installation prompt.', installError);
      setError('Unable to open the install prompt. Please try again.');
    } finally {
      setInstalling(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={handleInstall}
        disabled={installing}
        aria-label="Install app"
        aria-busy={installing}
        title="Install app"
        className={compact
          ? 'inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-slate-600 transition hover:bg-emerald-50 hover:text-emerald-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 disabled:opacity-60'
          : 'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 text-sm font-semibold text-emerald-800 transition hover:border-emerald-300 hover:bg-emerald-100 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-emerald-100 disabled:cursor-wait disabled:opacity-60'}
      >
        {installing
          ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          : <Download className="h-4 w-4" aria-hidden="true" />}
        {!compact && 'Install App'}
      </button>
      {error && (
        <p role="alert" className="mt-2 text-center text-xs text-rose-700">
          {error}
        </p>
      )}
    </>
  );
};
