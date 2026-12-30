import { useEffect, useRef, useState } from 'react';
import { LogOut, Menu, Moon, Sun, User as UserIcon, X } from 'lucide-react';
import type { AppView, UserProfile } from '../types';
import { calculateCreditsRemaining } from '../lib/builderUtils';

interface TopNavProps {
  currentView: AppView;
  onNavigate: (view: AppView) => void;
  userProfile: UserProfile | null;
  localCredits: { used: number; limit: number };
  authBusy: boolean;
  darkMode: boolean;
  onToggleTheme: () => void;
  onSignIn: () => void;
  onSignOut: () => void;
}

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'home', label: 'Home' },
  { id: 'projects', label: 'Dashboard' },
  { id: 'templates', label: 'Templates' },
  { id: 'pricing', label: 'Pricing' },
];

export function TopNav({
  currentView,
  onNavigate,
  userProfile,
  localCredits,
  authBusy,
  darkMode,
  onToggleTheme,
  onSignIn,
  onSignOut,
}: TopNavProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const used = userProfile ? userProfile.creditsUsed : localCredits.used;
  const limit = userProfile ? userProfile.creditsLimit : localCredits.limit;
  const remaining = calculateCreditsRemaining(used, limit);

  return (
    <header className="sticky top-0 z-40 h-14 border-b border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA]/95 dark:bg-[#0B0D10]/95 backdrop-blur-sm">
      <div className="mx-auto flex h-full max-w-[1440px] items-center justify-between gap-4 md:gap-8 px-4 sm:px-6">
        {/* Zone 1: Single-element brand wordmark (+ mobile menu trigger on narrow screens) */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileNavOpen}
            className="inline-flex md:hidden h-9 w-9 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-700 dark:text-zinc-300 cursor-pointer"
          >
            {mobileNavOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
          </button>
          <button
            type="button"
            onClick={() => {
              setMobileNavOpen(false);
              onNavigate('home');
            }}
            className="font-display text-lg font-bold tracking-tight text-zinc-950 dark:text-zinc-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-emerald-600"
          >
            Matrix Code
          </button>
        </div>

        {/* Zone 2: Clean single-line navigation links */}
        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-7">
          {NAV_ITEMS.map((item) => {
            const active = currentView === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onNavigate(item.id)}
                className={`text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer py-1 border-b-2 ${
                  active
                    ? 'border-emerald-600 text-zinc-950 dark:text-zinc-50'
                    : 'border-transparent text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action / account trigger */}
        <div className="relative flex items-center shrink-0" ref={menuRef}>
          {userProfile ? (
            <>
              <button
                type="button"
                onClick={() => setMenuOpen((prev) => !prev)}
                aria-expanded={menuOpen}
                aria-label="Open account menu"
                className="inline-flex items-center gap-2 rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#13161B] px-3 py-1.5 text-sm font-medium text-zinc-900 dark:text-zinc-100 hover:bg-zinc-50 dark:hover:bg-zinc-800/80 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <UserIcon className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <span className="max-w-[120px] truncate">{userProfile.displayName}</span>
              </button>
              {menuOpen && (
                <div className="absolute right-0 top-12 w-64 rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-3 shadow-lg">
                  <div className="border-b border-zinc-100 dark:border-zinc-800 pb-3 mb-2">
                    <p className="text-sm font-medium text-zinc-950 dark:text-zinc-50 truncate">
                      {userProfile.displayName}
                    </p>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate">
                      {userProfile.email}
                    </p>
                    <p className="mt-2 text-xs text-zinc-600 dark:text-zinc-300 tabular-nums">
                      {remaining} of {limit} credits remaining
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onToggleTheme();
                      setMenuOpen(false);
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800 transition-colors cursor-pointer"
                  >
                    {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                    {darkMode ? 'Light appearance' : 'Dark appearance'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setMenuOpen(false);
                      onSignOut();
                    }}
                    className="flex w-full items-center gap-2.5 rounded-lg px-2.5 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30 transition-colors cursor-pointer"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              )}
            </>
          ) : (
            <button
              type="button"
              onClick={onSignIn}
              disabled={authBusy}
              className="rounded-lg bg-zinc-950 dark:bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-800 dark:hover:bg-emerald-500 disabled:opacity-60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              {authBusy ? 'Signing in...' : 'Sign in'}
            </button>
          )}
        </div>
      </div>

      {mobileNavOpen && (
        <nav
          aria-label="Mobile navigation"
          className="md:hidden border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] px-4 py-3 shadow-sm"
        >
          <div className="grid gap-1">
            {NAV_ITEMS.map((item) => {
              const active = currentView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onNavigate(item.id);
                    setMobileNavOpen(false);
                  }}
                  className={`flex w-full items-center rounded-lg px-3 py-2 text-left text-sm font-medium cursor-pointer ${
                    active
                      ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-800 dark:text-emerald-300'
                      : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => {
                onToggleTheme();
                setMobileNavOpen(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-left text-sm text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
            >
              {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
              {darkMode ? 'Light mode' : 'Dark mode'}
            </button>
          </div>
        </nav>
      )}
    </header>
  );
}
