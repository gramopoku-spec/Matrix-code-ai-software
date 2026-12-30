import { useState } from 'react';
import { ArrowRight, Layers } from 'lucide-react';
import type { ProjectCategory, StarterTemplate } from '../types';
import { categoryLabel } from '../lib/builderUtils';

interface TemplatesViewProps {
  templates: StarterTemplate[];
  onStartFromTemplate: (template: StarterTemplate) => void;
}

const FILTERS: { id: ProjectCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All Templates' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'landing', label: 'Landing' },
  { id: 'tool', label: 'Tool' },
];

export function TemplatesView({ templates, onStartFromTemplate }: TemplatesViewProps) {
  const [filter, setFilter] = useState<ProjectCategory | 'all'>('all');

  const visible =
    filter === 'all' ? templates : templates.filter((t) => t.category === filter);

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 pb-20">
      <div className="pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
          Templates
        </h1>
        <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
          Start from a clean, working foundation and adapt it through conversation or direct code edits.
        </p>
      </div>

      <div className="mt-6 flex items-center gap-1 overflow-x-auto rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1 w-fit max-w-full">
        {FILTERS.map((f) => (
          <button
            key={f.id}
            type="button"
            onClick={() => setFilter(f.id)}
            className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              filter === f.id
                ? 'bg-white dark:bg-[#13161B] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-6">
        {visible.map((tpl) => (
          <article
            key={tpl.id}
            className="flex flex-col overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B]"
          >
            <div className="aspect-[16/10] w-full overflow-hidden bg-zinc-100 dark:bg-zinc-900 border-b border-zinc-100 dark:border-zinc-800">
              {tpl.imageUrl ? (
                <img
                  src={tpl.imageUrl}
                  alt={`${tpl.name} preview`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-zinc-400">
                  <Layers className="h-8 w-8" />
                </div>
              )}
            </div>
            <div className="flex flex-1 flex-col p-6">
              <p className="text-xs text-zinc-500 dark:text-zinc-400">
                {categoryLabel(tpl.category)}
              </p>
              <h2 className="mt-1 font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50">
                {tpl.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 flex-1">
                {tpl.description}
              </p>
              <div className="mt-5 flex items-center justify-between gap-4 pt-4 border-t border-zinc-100 dark:border-zinc-800">
                <span className="text-xs text-zinc-500 dark:text-zinc-400">
                  HTML · CSS · JavaScript
                </span>
                <button
                  type="button"
                  onClick={() => onStartFromTemplate(tpl)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-950 dark:bg-emerald-600 px-4 py-2 text-xs font-medium text-white hover:bg-zinc-800 dark:hover:bg-emerald-500 transition-colors cursor-pointer whitespace-nowrap"
                >
                  Use template
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </main>
  );
}
