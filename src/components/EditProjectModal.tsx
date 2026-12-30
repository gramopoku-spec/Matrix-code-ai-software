import { useEffect, useState, type FormEvent } from 'react';
import { X } from 'lucide-react';
import type { BuilderProject, ProjectCategory } from '../types';
import { validateProjectName } from '../lib/builderUtils';

interface EditProjectModalProps {
  project: BuilderProject | null;
  onClose: () => void;
  onSave: (
    projectId: string,
    updates: { name: string; description: string; category: ProjectCategory }
  ) => Promise<void>;
}

const CATEGORY_OPTIONS: { value: ProjectCategory; label: string }[] = [
  { value: 'saas', label: 'SaaS' },
  { value: 'dashboard', label: 'Dashboard' },
  { value: 'landing', label: 'Landing Page' },
  { value: 'portfolio', label: 'Portfolio' },
  { value: 'tool', label: 'Web Tool' },
];

export function EditProjectModal({ project, onClose, onSave }: EditProjectModalProps) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<ProjectCategory>('saas');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (project) {
      setName(project.name);
      setDescription(project.description);
      setCategory(project.category);
      setError(null);
    }
  }, [project]);

  if (!project) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const check = validateProjectName(name);
    if (!check.valid) {
      setError(check.error || 'Project name is required.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(project.id, {
        name: name.trim(),
        description: description.trim().slice(0, 320),
        category,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not update project.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-project-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[2px]"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="w-full max-w-lg rounded-2xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-6 shadow-xl">
        <div className="flex items-center justify-between gap-4">
          <h2
            id="edit-project-title"
            className="font-display text-xl font-semibold text-zinc-950 dark:text-zinc-50"
          >
            Edit project details
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close edit project dialog"
            className="rounded-lg p-1.5 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-700 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="edit-proj-name"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Project name
            </label>
            <input
              id="edit-proj-name"
              type="text"
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-zinc-50 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          <div>
            <label
              htmlFor="edit-proj-category"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Category
            </label>
            <select
              id="edit-proj-category"
              value={category}
              onChange={(e) => setCategory(e.target.value as ProjectCategory)}
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#171B22] px-3 py-2 text-sm text-zinc-950 dark:text-zinc-50 focus:border-emerald-600 focus:outline-none"
            >
              {CATEGORY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="edit-proj-desc"
              className="block text-xs font-medium text-zinc-700 dark:text-zinc-300 mb-1.5"
            >
              Description
            </label>
            <textarea
              id="edit-proj-desc"
              rows={3}
              maxLength={320}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full resize-none rounded-lg border border-zinc-200 dark:border-zinc-700 bg-transparent px-3 py-2 text-sm text-zinc-950 dark:text-zinc-50 focus:border-emerald-600 focus:outline-none"
            />
          </div>

          {error && (
            <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
              {error}
            </p>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-zinc-200 dark:border-zinc-700 px-4 py-2 text-sm font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 disabled:opacity-60 cursor-pointer"
            >
              {saving ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
