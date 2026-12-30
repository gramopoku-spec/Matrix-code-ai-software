import { useState, type FormEvent } from 'react';
import { Lock, X } from 'lucide-react';

interface AuthModalProps {
  open: boolean;
  busy: boolean;
  error: string | null;
  onClose: () => void;
  onSignInGoogle: () => Promise<void>;
}

export function AuthModal({
  open,
  busy,
  error,
  onClose,
  onSignInGoogle,
}: AuthModalProps) {
  const [submitting, setSubmitting] = useState(false);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      await onSignInGoogle();
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-md rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400">
            <Lock className="h-5 w-5" />
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sign-in dialog"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <h2
          id="auth-modal-title"
          className="mt-4 font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50"
        >
          Sign in to Matrix Code
        </h2>
        <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
          Sync your generated apps, chat history, version snapshots, and credit balance privately across sessions using Google Sign-In powered by Firebase Authentication.
        </p>

        {error && (
          <p
            role="alert"
            className="mt-4 rounded-lg border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 px-3 py-2 text-xs text-red-700 dark:text-red-300"
          >
            {error}
          </p>
        )}

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-6 space-y-3">
          <button
            type="submit"
            disabled={busy || submitting}
            className="flex w-full items-center justify-center gap-2.5 rounded-lg bg-zinc-950 dark:bg-emerald-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-zinc-800 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors cursor-pointer"
          >
            <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true">
              <path
                fill="#ffffff"
                d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.38-1.56 4.04-5.27 4.04-3.17 0-5.76-2.62-5.76-5.86s2.59-5.86 5.76-5.86c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.8 3.9 14.7 3 12.17 3 7.2 3 3.17 7.03 3.17 12s4.03 9 9 9c5.19 0 8.64-3.65 8.64-8.79 0-.59-.06-1.04-.14-1.11z"
              />
            </svg>
            {busy || submitting ? 'Opening Google Sign-In...' : 'Continue with Google'}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
          >
            Continue in local workspace
          </button>
        </form>

        <p className="mt-4 text-xs leading-relaxed text-zinc-500 dark:text-zinc-400">
          Your projects are isolated to your account with strict ownership rules. You can also explore templates and build locally without signing in.
        </p>
      </div>
    </div>
  );
}
