import { useState, type FormEvent } from 'react';
import {
  ArrowRight,
  Code2,
  FolderOpen,
  Layers,
  Moon,
  Sparkles,
  Sun,
  Wand2,
} from 'lucide-react';
import type { BuilderProject, StarterTemplate } from '../types';
import {
  categoryLabel,
  formatRelativeTime,
  validatePrompt,
} from '../lib/builderUtils';

interface HomeViewProps {
  templates: StarterTemplate[];
  recentProjects: BuilderProject[];
  creditsRemaining: number;
  creditsLimit: number;
  isGenerating: boolean;
  isSignedIn: boolean;
  darkMode: boolean;
  onToggleTheme: () => void;
  onStartFromPrompt: (prompt: string) => Promise<void>;
  onStartFromTemplate: (template: StarterTemplate) => void;
  onOpenProject: (project: BuilderProject) => void;
  onViewAllProjects: () => void;
  onViewAllTemplates: () => void;
  onSignIn: () => void;
}

const QUICK_IDEAS = [
  {
    label: 'SaaS pricing page',
    prompt: 'Build a modern SaaS pricing page for a cloud database with monthly and annual toggle, three plans, and an interactive cost estimator.',
  },
  {
    label: 'Expense tracker',
    prompt: 'Build a clean personal expense tracker web app with an add-expense form, category breakdown bars, and total balance summary.',
  },
  {
    label: 'Portfolio showcase',
    prompt: 'Create a minimalist product designer portfolio website with case study filters, crisp editorial layout, and a contact form.',
  },
  {
    label: 'Pomodoro timer',
    prompt: 'Build a calm focus Pomodoro timer with start, pause, reset controls, session log, and customizable work durations.',
  },
];

export function HomeView({
  templates,
  recentProjects,
  creditsRemaining,
  creditsLimit,
  isGenerating,
  isSignedIn,
  darkMode,
  onToggleTheme,
  onStartFromPrompt,
  onStartFromTemplate,
  onOpenProject,
  onViewAllProjects,
  onViewAllTemplates,
  onSignIn,
}: HomeViewProps) {
  const [prompt, setPrompt] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [enhancing, setEnhancing] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validatePrompt(prompt);
    if (!check.valid) {
      setError(check.error || 'Please describe what you want to build.');
      return;
    }
    setError(null);
    await onStartFromPrompt(prompt.trim());
  };

  const handleEnhance = async () => {
    if (!prompt.trim()) {
      setError('Type a short idea first, then enhance it.');
      return;
    }
    setError(null);
    setEnhancing(true);
    try {
      const resp = await fetch('/api/enhance-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const data = (await resp.json()) as { enhancedPrompt?: string; error?: string };
      if (!resp.ok || !data.enhancedPrompt) {
        setError(data.error || 'Could not enhance prompt right now.');
        return;
      }
      setPrompt(data.enhancedPrompt);
    } catch {
      setError('Unable to reach the prompt enhancer right now.');
    } finally {
      setEnhancing(false);
    }
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 pb-20">
      {/* Hero Composer */}
      <section className="pt-14 pb-16 sm:pt-20 sm:pb-20 text-center">
        <h1 className="font-display mx-auto max-w-3xl text-4xl sm:text-5xl lg:text-[56px] font-bold tracking-tight leading-[1.08] text-zinc-950 dark:text-zinc-50 [text-wrap:balance]">
          Build working web apps from a prompt.
        </h1>
        <p className="mx-auto mt-4 max-w-xl text-base sm:text-lg leading-relaxed text-zinc-600 dark:text-zinc-400">
          Describe an interface, watch it render live in an isolated preview, inspect every file, and iterate with versioned snapshots.
        </p>

        <form
          onSubmit={handleSubmit}
          className="mx-auto mt-9 max-w-2xl rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-3 text-left shadow-sm focus-within:border-emerald-600 dark:focus-within:border-emerald-500 transition-colors"
        >
          <label htmlFor="hero-prompt-input" className="sr-only">
            Describe the app you want to build
          </label>
          <textarea
            id="hero-prompt-input"
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              if (error) setError(null);
            }}
            onKeyDown={(e) => {
              if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                e.preventDefault();
                void handleSubmit(e as unknown as FormEvent);
              }
            }}
            rows={3}
            maxLength={4000}
            placeholder="Example: Build a SaaS analytics dashboard with timeframe filters, KPI cards, and a searchable customer table..."
            className="w-full resize-none bg-transparent px-2 py-1.5 text-[15px] leading-relaxed text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 dark:placeholder:text-zinc-500 focus:outline-none"
          />

          {error && (
            <p role="alert" className="px-2 pb-2 text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-zinc-100 dark:border-zinc-800/80 pt-3 px-1">
            <div className="flex items-center gap-3 text-xs text-zinc-500 dark:text-zinc-400">
              <button
                type="button"
                onClick={handleEnhance}
                disabled={enhancing || isGenerating}
                className="inline-flex items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-700 px-2.5 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Wand2 className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                {enhancing ? 'Refining...' : 'Refine prompt'}
              </button>
              <span className="tabular-nums whitespace-nowrap">
                {creditsRemaining} of {creditsLimit} credits left
              </span>
            </div>

            <button
              type="submit"
              disabled={isGenerating}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-5 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {isGenerating ? 'Building...' : 'Build app'}
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </form>

        <div className="mx-auto mt-5 flex max-w-2xl flex-wrap items-center justify-center gap-2">
          {QUICK_IDEAS.map((idea) => (
            <button
              key={idea.label}
              type="button"
              onClick={() => {
                setPrompt(idea.prompt);
                setError(null);
              }}
              className="rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] px-3 py-1.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 hover:text-emerald-700 dark:hover:text-emerald-400 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {idea.label}
            </button>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-center gap-4 text-xs text-zinc-500 dark:text-zinc-400">
          {!isSignedIn && (
            <>
              <button
                type="button"
                onClick={onSignIn}
                className="underline underline-offset-4 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                Sign in with Google to sync projects
              </button>
              <span aria-hidden="true">·</span>
            </>
          )}
          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex items-center gap-1.5 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
          >
            {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
            {darkMode ? 'Light mode' : 'Dark mode'}
          </button>
        </div>
      </section>

      {/* Starter Templates Grid */}
      <section className="pt-8 border-t border-zinc-200 dark:border-zinc-800">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Starter Templates
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              Open a complete interactive app instantly, then customize it with chat or code edits.
            </p>
          </div>
          <button
            type="button"
            onClick={onViewAllTemplates}
            className="text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Browse all
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {templates.map((tpl) => (
            <button
              key={tpl.id}
              type="button"
              onClick={() => onStartFromTemplate(tpl)}
              className="group flex flex-col overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] text-left transition-colors hover:border-emerald-500 dark:hover:border-emerald-500 cursor-pointer focus-visible:outline-2 focus-visible:outline-emerald-600"
            >
              <div className="relative aspect-[4/3] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800">
                {tpl.imageUrl ? (
                  <img
                    src={tpl.imageUrl}
                    alt={`${tpl.name} interface preview`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.02]"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-zinc-400">
                    <Layers className="h-8 w-8" />
                  </div>
                )}
              </div>
              <div className="flex flex-1 flex-col p-4">
                <div className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">
                  {categoryLabel(tpl.category)}
                </div>
                <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
                  {tpl.name}
                </h3>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                  {tpl.description}
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Recent Projects */}
      <section className="mt-16 pt-8 border-t border-zinc-200 dark:border-zinc-800">
        <div className="flex items-end justify-between gap-4 mb-6">
          <div>
            <h2 className="font-display text-2xl font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
              Recent Projects
            </h2>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {isSignedIn
                ? 'Synced privately to your Matrix Code account.'
                : 'Saved locally in this browser. Sign in to sync across devices.'}
            </p>
          </div>
          {recentProjects.length > 0 && (
            <button
              type="button"
              onClick={onViewAllProjects}
              className="text-sm font-medium text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 whitespace-nowrap shrink-0 cursor-pointer"
            >
              View library
            </button>
          )}
        </div>

        {recentProjects.length === 0 ? (
          <div className="rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-[#13161B]/60 px-6 py-10 text-center">
            <FolderOpen className="mx-auto h-7 w-7 text-zinc-400 mb-3" />
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
              No projects yet
            </p>
            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
              Enter a prompt above or launch one of the starter templates to create your first app.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {recentProjects.slice(0, 6).map((proj) => (
              <button
                key={proj.id}
                type="button"
                onClick={() => onOpenProject(proj)}
                className="flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-5 text-left hover:border-emerald-500 dark:hover:border-emerald-500 transition-colors cursor-pointer"
              >
                <div className="flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                  <span>{categoryLabel(proj.category)}</span>
                  <span aria-hidden="true">·</span>
                  <span>{formatRelativeTime(proj.updatedAt)}</span>
                </div>
                <h3 className="mt-2 font-display text-base font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                  {proj.name}
                </h3>
                <p className="mt-1.5 text-sm text-zinc-600 dark:text-zinc-400 line-clamp-2">
                  {proj.description || 'Interactive web application'}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Compact How-It-Works Strip */}
      <section className="mt-16 pt-8 border-t border-zinc-200 dark:border-zinc-800 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <Sparkles className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mb-3" />
          <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
            01. Prompt to Running App
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Describe layouts, controls, and data states in plain English to generate clean HTML, CSS, and JavaScript.
          </p>
        </div>
        <div>
          <Layers className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mb-3" />
          <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
            02. Versioned Fragments
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Every iteration saves a snapshot you can compare, switch back to, or refine with follow-up messages.
          </p>
        </div>
        <div>
          <Code2 className="h-5 w-5 text-emerald-600 dark:text-emerald-400 mb-3" />
          <h3 className="font-display text-base font-semibold text-zinc-950 dark:text-zinc-50">
            03. Full Code Control
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400">
            Inspect the file tree, edit code live beside the preview, or export a standalone HTML bundle in one click.
          </p>
        </div>
      </section>

      <footer className="mt-16 pt-6 border-t border-zinc-200 dark:border-zinc-800 flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500 dark:text-zinc-400">
        <span>Matrix Code</span>
        <span>Built for prompt-to-app prototyping</span>
      </footer>
    </main>
  );
}
