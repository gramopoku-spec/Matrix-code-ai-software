import { useMemo, useState } from 'react';
import {
  FolderOpen,
  LayoutGrid,
  List,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import type { BuilderProject, ProjectCategory, UserProfile } from '../types';
import {
  calculateCreditsRemaining,
  categoryLabel,
  filterProjects,
  formatRelativeTime,
} from '../lib/builderUtils';

interface ProjectsViewProps {
  projects: BuilderProject[];
  userProfile: UserProfile | null;
  creditsUsed: number;
  creditsLimit: number;
  onOpenProject: (project: BuilderProject) => void;
  onEditProject: (project: BuilderProject) => void;
  onDeleteProject: (projectId: string) => Promise<void>;
  onUpdateDisplayName: (displayName: string) => Promise<void>;
  onOpenAuth: () => void;
  onNewProject: () => void;
}

const CATEGORIES: { id: ProjectCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'saas', label: 'SaaS' },
  { id: 'dashboard', label: 'Dashboard' },
  { id: 'landing', label: 'Landing' },
  { id: 'portfolio', label: 'Portfolio' },
  { id: 'tool', label: 'Tool' },
];

export function ProjectsView({
  projects,
  userProfile,
  creditsUsed,
  creditsLimit,
  onOpenProject,
  onEditProject,
  onDeleteProject,
  onUpdateDisplayName,
  onOpenAuth,
  onNewProject,
}: ProjectsViewProps) {
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<ProjectCategory | 'all'>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [editingProfile, setEditingProfile] = useState(false);
  const [displayNameDraft, setDisplayNameDraft] = useState(userProfile?.displayName ?? '');

  const filtered = useMemo(
    () => filterProjects(projects, search, category),
    [projects, search, category]
  );

  const totalMessages = useMemo(
    () => projects.reduce((sum, p) => sum + (p.messageCount || 0), 0),
    [projects]
  );

  const creditsRemaining = calculateCreditsRemaining(creditsUsed, creditsLimit);

  const handleConfirmDelete = async (id: string) => {
    setDeletingId(id);
    try {
      await onDeleteProject(id);
      setConfirmId(null);
    } finally {
      setDeletingId(null);
    }
  };

  const handleSaveName = async () => {
    if (!displayNameDraft.trim() || !userProfile) {
      setEditingProfile(false);
      return;
    }
    await onUpdateDisplayName(displayNameDraft.trim());
    setEditingProfile(false);
  };

  return (
    <main className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10 pb-20">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-zinc-200 dark:border-zinc-800">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-zinc-950 dark:text-zinc-50">
            Dashboard
          </h1>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            {userProfile
              ? 'Manage your cloud-synced AI builder projects, details, and usage credits.'
              : 'Manage projects saved in this browser, or sign in to sync across devices.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onNewProject}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <Plus className="h-4 w-4" />
          New project
        </button>
      </div>

      {/* Account & Usage KPI Strip */}
      <section className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-4">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Account</p>
          {userProfile ? (
            editingProfile ? (
              <div className="mt-1.5 flex items-center gap-1.5">
                <input
                  autoFocus
                  type="text"
                  maxLength={120}
                  value={displayNameDraft}
                  onChange={(e) => setDisplayNameDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleSaveName();
                    if (e.key === 'Escape') setEditingProfile(false);
                  }}
                  aria-label="Update display name"
                  className="w-full min-w-0 rounded border border-emerald-500 bg-transparent px-2 py-0.5 text-sm font-medium text-zinc-950 dark:text-zinc-50 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleSaveName()}
                  className="text-xs font-medium text-emerald-700 dark:text-emerald-400 cursor-pointer shrink-0"
                >
                  Save
                </button>
              </div>
            ) : (
              <div className="mt-1 flex items-center justify-between gap-2">
                <p className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                  {userProfile.displayName}
                </p>
                <button
                  type="button"
                  aria-label="Edit display name"
                  onClick={() => {
                    setDisplayNameDraft(userProfile.displayName);
                    setEditingProfile(true);
                  }}
                  className="rounded p-1 text-zinc-400 hover:text-zinc-700 dark:hover:text-zinc-200 cursor-pointer shrink-0"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
              </div>
            )
          ) : (
            <p className="mt-1 font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
              Local Guest
            </p>
          )}
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 truncate">
            {userProfile ? (
              userProfile.email
            ) : (
              <button
                type="button"
                onClick={onOpenAuth}
                className="underline underline-offset-2 hover:text-zinc-900 dark:hover:text-zinc-100 cursor-pointer"
              >
                Sign in to sync
              </button>
            )}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-4">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Saved Projects</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
            {projects.length}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {userProfile ? 'Synced with cloud' : 'Stored locally'}
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-4">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Builder Turns</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
            {totalMessages}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            Prompts & iterations
          </p>
        </div>

        <div className="rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-4">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">Credits Left</p>
          <p className="mt-1 font-display text-2xl font-bold tabular-nums text-zinc-950 dark:text-zinc-50">
            {creditsRemaining}
          </p>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400 tabular-nums">
            of {creditsLimit} on {userProfile ? userProfile.plan : 'starter'}
          </p>
        </div>
      </section>

      {/* Filter Toolbar */}
      <div className="mt-8 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap sm:flex-nowrap items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-900 p-1 w-full sm:w-auto">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => setCategory(cat.id)}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                category === cat.id
                  ? 'bg-white dark:bg-[#13161B] text-zinc-950 dark:text-zinc-50 shadow-xs'
                  : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search projects..."
              aria-label="Search projects"
              className="w-full rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] py-2 pl-9 pr-3 text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:border-emerald-600 focus:outline-none"
            />
          </div>
          <div className="flex items-center gap-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-0.5">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`rounded-md p-1.5 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              aria-label="Table view"
              onClick={() => setViewMode('table')}
              className={`rounded-md p-1.5 cursor-pointer ${
                viewMode === 'table'
                  ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50'
                  : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Empty / Grid / Table States */}
      {filtered.length === 0 ? (
        <div className="mt-8 rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-[#13161B]/60 px-6 py-16 text-center">
          <FolderOpen className="mx-auto h-8 w-8 text-zinc-400 mb-3" />
          <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50">
            {projects.length === 0 ? 'No projects created yet' : 'No matching projects'}
          </h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400 mb-5">
            {projects.length === 0
              ? 'Start from a natural-language prompt or clone a template.'
              : 'Try adjusting your search query or category filter.'}
          </p>
          {projects.length === 0 && (
            <button
              type="button"
              onClick={onNewProject}
              className="rounded-lg bg-emerald-600 px-4 py-2 text-sm font-medium text-white hover:bg-emerald-700 cursor-pointer"
            >
              Create first project
            </button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((proj) => (
            <div
              key={proj.id}
              className="flex flex-col rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="text-xs text-zinc-500 dark:text-zinc-400">
                  <span>{categoryLabel(proj.category)}</span>
                  <span aria-hidden="true"> · </span>
                  <span className="tabular-nums">{formatRelativeTime(proj.updatedAt)}</span>
                </div>
                {confirmId === proj.id ? (
                  <div className="flex items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      disabled={deletingId === proj.id}
                      onClick={() => void handleConfirmDelete(proj.id)}
                      className="font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      {deletingId === proj.id ? 'Removing...' : 'Confirm'}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmId(null)}
                      className="text-zinc-500 hover:text-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      aria-label={`Edit ${proj.name}`}
                      onClick={() => onEditProject(proj)}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-zinc-800 dark:hover:bg-zinc-800 dark:hover:text-zinc-200 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete ${proj.name}`}
                      onClick={() => setConfirmId(proj.id)}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 hover:text-red-600 dark:hover:bg-zinc-800 dark:hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => onOpenProject(proj)}
                className="mt-2 flex-1 text-left cursor-pointer group"
              >
                <h2 className="font-display text-lg font-semibold text-zinc-950 dark:text-zinc-50 group-hover:text-emerald-700 dark:group-hover:text-emerald-400 transition-colors">
                  {proj.name}
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-zinc-600 dark:text-zinc-400 line-clamp-2">
                  {proj.description || 'Interactive web application'}
                </p>
              </button>

              <div className="mt-5 pt-3 border-t border-zinc-100 dark:border-zinc-800 flex items-center justify-between text-xs text-zinc-500 dark:text-zinc-400">
                <span className="tabular-nums">{proj.messageCount} messages</span>
                <button
                  type="button"
                  onClick={() => onOpenProject(proj)}
                  className="font-medium text-emerald-700 dark:text-emerald-400 hover:underline underline-offset-4 cursor-pointer"
                >
                  Open workspace
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-6 overflow-x-auto rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B]">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-zinc-200 dark:border-zinc-800 text-xs text-zinc-500 dark:text-zinc-400">
                <th className="py-3 px-4 font-medium">Project</th>
                <th className="py-3 px-4 font-medium">Category</th>
                <th className="py-3 px-4 font-medium text-right">Messages</th>
                <th className="py-3 px-4 font-medium">Updated</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((proj) => (
                <tr
                  key={proj.id}
                  className="border-b border-zinc-100 dark:border-zinc-800/80 last:border-b-0 hover:bg-zinc-50/70 dark:hover:bg-zinc-800/30"
                >
                  <td className="py-3 px-4">
                    <button
                      type="button"
                      onClick={() => onOpenProject(proj)}
                      className="font-medium text-zinc-950 dark:text-zinc-50 hover:text-emerald-700 dark:hover:text-emerald-400 text-left cursor-pointer"
                    >
                      {proj.name}
                    </button>
                    <p className="text-xs text-zinc-500 dark:text-zinc-400 truncate max-w-xs">
                      {proj.description || 'Interactive web application'}
                    </p>
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-600 dark:text-zinc-400 whitespace-nowrap">
                    {categoryLabel(proj.category)}
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-600 dark:text-zinc-400 text-right tabular-nums">
                    {proj.messageCount}
                  </td>
                  <td className="py-3 px-4 text-xs text-zinc-500 dark:text-zinc-400 whitespace-nowrap tabular-nums">
                    {formatRelativeTime(proj.updatedAt)}
                  </td>
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    {confirmId === proj.id ? (
                      <span className="inline-flex items-center gap-2 text-xs">
                        <button
                          type="button"
                          disabled={deletingId === proj.id}
                          onClick={() => void handleConfirmDelete(proj.id)}
                          className="font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          {deletingId === proj.id ? 'Removing...' : 'Confirm'}
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(null)}
                          className="text-zinc-500 cursor-pointer"
                        >
                          Cancel
                        </button>
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onEditProject(proj)}
                          aria-label={`Edit ${proj.name}`}
                          className="text-xs font-medium text-zinc-600 dark:text-zinc-300 hover:text-zinc-950 dark:hover:text-zinc-50 cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmId(proj.id)}
                          aria-label={`Delete ${proj.name}`}
                          className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  );
}
