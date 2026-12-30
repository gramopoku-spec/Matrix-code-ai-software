import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronDown,
  ChevronRight,
  Code2,
  Copy,
  Download,
  Eye,
  FileCode2,
  Folder,
  MessageSquareText,
  Monitor,
  Pencil,
  RefreshCw,
  Save,
  Send,
  Smartphone,
  Square,
  Tablet,
  Wand2,
  X,
} from 'lucide-react';
import type {
  BuilderProject,
  CodeBundle,
  CodeExplanation,
  CodeFragment,
  ProjectMessage,
  ViewportMode,
} from '../types';
import {
  buildPreviewDocument,
  buildWorkspaceFileTree,
  categoryLabel,
  formatRelativeTime,
  getViewportWidth,
  type FileTreeNode,
  validateProjectName,
  validatePrompt,
} from '../lib/builderUtils';

interface WorkspaceViewProps {
  project: BuilderProject;
  messages: ProjectMessage[];
  fragments: CodeFragment[];
  activeFragment: CodeFragment | null;
  suggestedFollowUps: string[];
  creditsRemaining: number;
  creditsLimit: number;
  isGenerating: boolean;
  generationError: string | null;
  onBack: () => void;
  onSendPrompt: (prompt: string) => Promise<void>;
  onCancelGeneration: () => void;
  onSelectFragment: (fragmentId: string) => void;
  onSaveCodeEdit: (fragmentId: string, files: CodeBundle) => Promise<void>;
  onRenameProject: (name: string) => Promise<void>;
  onClearError: () => void;
}

type EditableFilePath = 'index.html' | 'styles.css' | 'app.js' | 'matrix.json';

export function WorkspaceView({
  project,
  messages,
  fragments,
  activeFragment,
  suggestedFollowUps,
  creditsRemaining,
  creditsLimit,
  isGenerating,
  generationError,
  onBack,
  onSendPrompt,
  onCancelGeneration,
  onSelectFragment,
  onSaveCodeEdit,
  onRenameProject,
  onClearError,
}: WorkspaceViewProps) {
  const [rightTab, setRightTab] = useState<'preview' | 'code'>('preview');
  const [viewport, setViewport] = useState<ViewportMode>('desktop');
  const [mobilePane, setMobilePane] = useState<'chat' | 'stage'>('stage');
  const [selectedFile, setSelectedFile] = useState<EditableFilePath>('index.html');
  const [expandedFolders, setExpandedFolders] = useState<Record<string, boolean>>({
    styles: true,
    scripts: true,
  });
  const [draftCode, setDraftCode] = useState<CodeBundle>({
    htmlContent: '',
    cssContent: '',
    jsContent: '',
  });
  const [isDirty, setIsDirty] = useState(false);
  const [savingCode, setSavingCode] = useState(false);
  const [copied, setCopied] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [prompt, setPrompt] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [enhancing, setEnhancing] = useState(false);

  const [elapsedSec, setElapsedSec] = useState(0);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [explainOpen, setExplainOpen] = useState(false);
  const [explaining, setExplaining] = useState(false);
  const [explainError, setExplainError] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<CodeExplanation | null>(null);

  const [renaming, setRenaming] = useState(false);
  const [nameInput, setNameInput] = useState(project.name);

  const chatEndRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);

  useEffect(() => {
    setNameInput(project.name);
  }, [project.name]);

  useEffect(() => {
    if (activeFragment) {
      setDraftCode({
        htmlContent: activeFragment.htmlContent,
        cssContent: activeFragment.cssContent,
        jsContent: activeFragment.jsContent,
      });
      setIsDirty(false);
    } else {
      setDraftCode({ htmlContent: '', cssContent: '', jsContent: '' });
      setIsDirty(false);
    }
  }, [activeFragment?.id]);

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isGenerating]);

  useEffect(() => {
    if (!isGenerating) {
      setElapsedSec(0);
      return;
    }
    const timer = window.setInterval(() => {
      setElapsedSec((prev) => prev + 1);
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isGenerating]);

  useEffect(() => {
    setPreviewError(null);
  }, [activeFragment?.id, refreshKey]);

  useEffect(() => {
    const onMessage = (ev: MessageEvent) => {
      if (!iframeRef.current || ev.source !== iframeRef.current.contentWindow) return;
      const data = ev.data as { type?: string; message?: string } | null;
      if (data && data.type === 'matrix-preview-error' && typeof data.message === 'string') {
        setPreviewError(data.message.slice(0, 400));
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, []);

  const previewDoc = useMemo(
    () => buildPreviewDocument(draftCode, project.name),
    [draftCode, project.name]
  );

  const fileTree = useMemo(() => buildWorkspaceFileTree(true), []);

  const manifestJson = useMemo(
    () =>
      JSON.stringify(
        {
          name: project.name,
          category: project.category,
          version: activeFragment?.version ?? 1,
          fragment: activeFragment?.title ?? 'Initial Build',
          updatedAt: project.updatedAt,
        },
        null,
        2
      ),
    [project.name, project.category, project.updatedAt, activeFragment?.version, activeFragment?.title]
  );

  const activeFileContent =
    selectedFile === 'index.html'
      ? draftCode.htmlContent
      : selectedFile === 'styles.css'
      ? draftCode.cssContent
      : selectedFile === 'app.js'
      ? draftCode.jsContent
      : manifestJson;

  const handleFileChange = (value: string) => {
    if (selectedFile === 'matrix.json') return;
    setDraftCode((prev) => {
      if (selectedFile === 'index.html') return { ...prev, htmlContent: value };
      if (selectedFile === 'styles.css') return { ...prev, cssContent: value };
      return { ...prev, jsContent: value };
    });
    setIsDirty(true);
  };

  const handleSaveCode = async () => {
    if (!activeFragment || !isDirty) return;
    setSavingCode(true);
    try {
      await onSaveCodeEdit(activeFragment.id, draftCode);
      setIsDirty(false);
      setRefreshKey((k) => k + 1);
    } finally {
      setSavingCode(false);
    }
  };

  const handleCopyFile = async () => {
    try {
      await navigator.clipboard.writeText(activeFileContent);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // clipboard unavailable
    }
  };

  const handleDownloadBundle = () => {
    const blob = new Blob([previewDoc], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    const slug = project.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'matrix-app';
    a.download = `${slug}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleSubmitPrompt = async (e: FormEvent) => {
    e.preventDefault();
    const check = validatePrompt(prompt);
    if (!check.valid) {
      setLocalError(check.error || 'Enter a follow-up request.');
      return;
    }
    setLocalError(null);
    onClearError();
    const next = prompt.trim();
    setPrompt('');
    await onSendPrompt(next);
  };

  const handleEnhance = async () => {
    if (!prompt.trim()) {
      setLocalError('Write a brief change request first to refine it.');
      return;
    }
    setLocalError(null);
    setEnhancing(true);
    try {
      const resp = await fetch('/api/enhance-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: prompt.trim() }),
      });
      const data = (await resp.json()) as { enhancedPrompt?: string; error?: string };
      if (!resp.ok || !data.enhancedPrompt) {
        setLocalError(data.error || 'Could not refine prompt.');
        return;
      }
      setPrompt(data.enhancedPrompt);
    } catch {
      setLocalError('Unable to reach the prompt enhancer right now.');
    } finally {
      setEnhancing(false);
    }
  };

  const handleExplainCode = async () => {
    if (!activeFileContent.trim() || selectedFile === 'matrix.json') return;
    setExplainOpen(true);
    setExplaining(true);
    setExplainError(null);
    setExplanation(null);
    try {
      const resp = await fetch('/api/explain', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          fileName: selectedFile,
          code: activeFileContent,
          projectName: project.name,
        }),
      });
      const data = (await resp.json()) as CodeExplanation & { error?: string };
      if (!resp.ok || !data.overview) {
        setExplainError(data.error || 'Could not explain this file.');
        return;
      }
      setExplanation(data);
    } catch {
      setExplainError('Unable to reach the code reviewer right now.');
    } finally {
      setExplaining(false);
    }
  };

  const handleFixPreviewError = async () => {
    if (!previewError || isGenerating) return;
    const errText = previewError;
    setPreviewError(null);
    await onSendPrompt(
      `Fix this runtime error occurring in the preview while keeping all existing features intact: ${errText}`
    );
  };

  const commitRename = async () => {
    const check = validateProjectName(nameInput);
    if (!check.valid) {
      setNameInput(project.name);
      setRenaming(false);
      return;
    }
    setRenaming(false);
    if (nameInput.trim() !== project.name) {
      await onRenameProject(nameInput.trim());
    }
  };

  const renderTree = (nodes: FileTreeNode[], depth = 0) =>
    nodes.map((node) => {
      if (node.kind === 'folder') {
        const isOpen = expandedFolders[node.path] !== false;
        return (
          <div key={node.path}>
            <button
              type="button"
              onClick={() =>
                setExpandedFolders((prev) => ({ ...prev, [node.path]: !isOpen }))
              }
              style={{ paddingLeft: `${10 + depth * 12}px` }}
              className="flex w-full items-center gap-1.5 py-1.5 pr-2 text-left text-xs font-medium text-zinc-600 dark:text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800/70 rounded-md cursor-pointer"
            >
              {isOpen ? (
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5 shrink-0" />
              )}
              <Folder className="h-3.5 w-3.5 shrink-0 text-zinc-400" />
              <span className="truncate">{node.name}</span>
            </button>
            {isOpen && node.children && <div>{renderTree(node.children, depth + 1)}</div>}
          </div>
        );
      }

      const active = selectedFile === node.path;
      return (
        <button
          key={node.path}
          type="button"
          onClick={() => setSelectedFile(node.path as EditableFilePath)}
          style={{ paddingLeft: `${26 + depth * 12}px` }}
          className={`flex w-full items-center gap-1.5 py-1.5 pr-2 text-left text-xs rounded-md transition-colors cursor-pointer ${
            active
              ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-800 dark:text-emerald-300 font-medium'
              : 'text-zinc-700 dark:text-zinc-300 hover:bg-zinc-100 dark:hover:bg-zinc-800/70'
          }`}
        >
          <FileCode2 className="h-3.5 w-3.5 shrink-0 opacity-75" />
          <span className="truncate">{node.name}</span>
        </button>
      );
    });

  return (
    <div className="flex h-[calc(100vh-3.5rem)] flex-col bg-[#FAFAFA] dark:bg-[#0B0D10]">
      {/* Mobile Pane Switcher */}
      <div className="flex lg:hidden items-center justify-between border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#13161B] px-3 py-2">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-600 dark:text-zinc-300 cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Back
        </button>
        <div className="flex items-center gap-1 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5">
          <button
            type="button"
            onClick={() => setMobilePane('chat')}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
              mobilePane === 'chat'
                ? 'bg-white dark:bg-[#13161B] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Chat
          </button>
          <button
            type="button"
            onClick={() => setMobilePane('stage')}
            className={`px-3 py-1 text-xs font-medium rounded-md cursor-pointer ${
              mobilePane === 'stage'
                ? 'bg-white dark:bg-[#13161B] text-zinc-950 dark:text-zinc-50 shadow-xs'
                : 'text-zinc-600 dark:text-zinc-400'
            }`}
          >
            Preview
          </button>
        </div>
      </div>

      <div className="flex flex-1 min-h-0">
        {/* Left Conversation Rail */}
        <aside
          className={`${
            mobilePane === 'chat' ? 'flex' : 'hidden'
          } lg:flex w-full lg:w-[390px] xl:w-[420px] shrink-0 flex-col border-r border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111419]`}
        >
          {/* Project Header */}
          <div className="flex items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 px-4 py-3">
            <div className="flex items-center gap-2 min-w-0">
              <button
                type="button"
                onClick={onBack}
                aria-label="Back to home"
                className="hidden lg:inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-400 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
              <div className="min-w-0">
                {renaming ? (
                  <input
                    autoFocus
                    type="text"
                    value={nameInput}
                    maxLength={100}
                    onChange={(e) => setNameInput(e.target.value)}
                    onBlur={() => void commitRename()}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void commitRename();
                      if (e.key === 'Escape') {
                        setNameInput(project.name);
                        setRenaming(false);
                      }
                    }}
                    aria-label="Edit project name"
                    className="w-full rounded border border-emerald-500 bg-transparent px-1.5 py-0.5 text-sm font-semibold text-zinc-950 dark:text-zinc-50 focus:outline-none"
                  />
                ) : (
                  <button
                    type="button"
                    onClick={() => setRenaming(true)}
                    className="group flex items-center gap-1.5 max-w-full text-left cursor-pointer"
                    title="Rename project"
                  >
                    <h1 className="font-display text-sm font-semibold text-zinc-950 dark:text-zinc-50 truncate">
                      {project.name}
                    </h1>
                    <Pencil className="h-3 w-3 shrink-0 text-zinc-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                )}
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  {categoryLabel(project.category)}
                  {activeFragment ? ` · v${activeFragment.version}` : ''}
                </p>
              </div>
            </div>
          </div>

          {/* Messages & Fragment Versions */}
          <div className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {messages.length === 0 && (
              <div className="rounded-xl border border-dashed border-zinc-200 dark:border-zinc-800 p-4 text-sm text-zinc-500 dark:text-zinc-400">
                Send a message below to generate or refine your application.
              </div>
            )}

            {messages.map((msg) => {
              const linkedFragment = msg.fragmentId
                ? fragments.find((f) => f.id === msg.fragmentId)
                : undefined;
              const isSelectedFrag = Boolean(
                linkedFragment && activeFragment && linkedFragment.id === activeFragment.id
              );

              return (
                <div
                  key={msg.id}
                  className={msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'}
                >
                  <div
                    className={`max-w-[92%] rounded-xl px-3.5 py-2.5 text-sm leading-relaxed ${
                      msg.role === 'user'
                        ? 'bg-zinc-900 text-white dark:bg-emerald-700'
                        : 'border border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#171B22] text-zinc-800 dark:text-zinc-200'
                    }`}
                  >
                    <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    {linkedFragment && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectFragment(linkedFragment.id);
                          setRightTab('preview');
                          setMobilePane('stage');
                        }}
                        className={`mt-2.5 flex w-full items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors cursor-pointer ${
                          isSelectedFrag
                            ? 'border-emerald-500 bg-emerald-50 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                            : 'border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#111419] text-zinc-700 dark:text-zinc-300 hover:border-emerald-400'
                        }`}
                      >
                        <span className="truncate font-medium">
                          v{linkedFragment.version} · {linkedFragment.title}
                        </span>
                        <span className="shrink-0 text-[11px] opacity-80">
                          {isSelectedFrag ? 'Viewing' : 'Preview'}
                        </span>
                      </button>
                    )}
                    <p
                      className={`mt-1.5 text-[11px] ${
                        msg.role === 'user' ? 'text-zinc-300 dark:text-emerald-100/80' : 'text-zinc-400'
                      }`}
                    >
                      {formatRelativeTime(msg.createdAt)}
                    </p>
                  </div>
                </div>
              );
            })}

            {isGenerating && (
              <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-sm font-medium text-emerald-950 dark:text-emerald-100">
                    {elapsedSec < 4
                      ? 'Planning layout & interactions...'
                      : elapsedSec < 12
                      ? 'Writing HTML, CSS & JavaScript...'
                      : 'Polishing responsive details...'}
                  </p>
                  <span className="text-xs font-mono tabular-nums text-emerald-800 dark:text-emerald-300">
                    {elapsedSec}s
                  </span>
                </div>
                <div className="mt-2.5 flex items-center justify-between gap-2">
                  <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                    Saving a new version snapshot when ready.
                  </p>
                  <button
                    type="button"
                    onClick={onCancelGeneration}
                    className="inline-flex items-center gap-1 rounded-md border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#111419] px-2 py-1 text-xs font-medium text-zinc-700 dark:text-zinc-200 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer shrink-0"
                  >
                    <Square className="h-3 w-3" />
                    Stop
                  </button>
                </div>
              </div>
            )}

            {(generationError || localError) && (
              <div
                role="alert"
                className="rounded-xl border border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/30 p-3 text-xs text-red-700 dark:text-red-300"
              >
                {localError || generationError}
              </div>
            )}

            <div ref={chatEndRef} />
          </div>

          {/* Suggested Follow-Ups */}
          {suggestedFollowUps.length > 0 && !isGenerating && (
            <div className="flex flex-wrap gap-1.5 px-4 pb-2">
              {suggestedFollowUps.map((idea) => (
                <button
                  key={idea}
                  type="button"
                  onClick={() => setPrompt(idea)}
                  className="rounded-md border border-zinc-200 dark:border-zinc-800 bg-zinc-50 dark:bg-[#171B22] px-2.5 py-1 text-xs text-zinc-700 dark:text-zinc-300 hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  {idea}
                </button>
              ))}
            </div>
          )}

          {/* Prompt Composer */}
          <form
            onSubmit={handleSubmitPrompt}
            className="border-t border-zinc-200 dark:border-zinc-800 p-3"
          >
            <div className="rounded-xl border border-zinc-200 dark:border-zinc-700 bg-[#FAFAFA] dark:bg-[#171B22] p-2.5 focus-within:border-emerald-600 transition-colors">
              <label htmlFor="workspace-prompt-input" className="sr-only">
                Ask for changes or new features
              </label>
              <textarea
                id="workspace-prompt-input"
                rows={2}
                value={prompt}
                maxLength={4000}
                onChange={(e) => {
                  setPrompt(e.target.value);
                  if (localError) setLocalError(null);
                }}
                onKeyDown={(e) => {
                  if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
                    e.preventDefault();
                    void handleSubmitPrompt(e as unknown as FormEvent);
                  }
                }}
                placeholder="Ask Matrix Code to adjust layout, add a feature, or restyle..."
                className="w-full resize-none bg-transparent text-sm text-zinc-950 dark:text-zinc-50 placeholder:text-zinc-400 focus:outline-none"
              />
              <div className="mt-2 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleEnhance}
                    disabled={enhancing || isGenerating}
                    aria-label="Refine prompt"
                    className="inline-flex h-7 items-center gap-1 rounded-md border border-zinc-200 dark:border-zinc-700 px-2 text-xs text-zinc-600 dark:text-zinc-300 hover:bg-white dark:hover:bg-zinc-800 disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Wand2 className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                    {enhancing ? '...' : 'Refine'}
                  </button>
                  <span className="text-[11px] text-zinc-500 dark:text-zinc-400 tabular-nums whitespace-nowrap">
                    {creditsRemaining}/{creditsLimit} left
                  </span>
                </div>
                <button
                  type="submit"
                  disabled={isGenerating}
                  aria-label="Send prompt"
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                  Send
                </button>
              </div>
            </div>
          </form>
        </aside>

        {/* Right Live Preview & Code Explorer */}
        <section
          className={`${
            mobilePane === 'stage' ? 'flex' : 'hidden'
          } lg:flex flex-1 min-w-0 flex-col bg-[#F4F4F5] dark:bg-[#0B0D10]`}
        >
          {/* Stage Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111419] px-3 py-2">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-0.5 rounded-lg bg-zinc-100 dark:bg-zinc-800 p-0.5">
                <button
                  type="button"
                  onClick={() => setRightTab('preview')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    rightTab === 'preview'
                      ? 'bg-white dark:bg-[#111419] text-zinc-950 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                  }`}
                >
                  <Eye className="h-3.5 w-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setRightTab('code')}
                  className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                    rightTab === 'code'
                      ? 'bg-white dark:bg-[#111419] text-zinc-950 dark:text-zinc-50 shadow-xs'
                      : 'text-zinc-600 dark:text-zinc-400 hover:text-zinc-950 dark:hover:text-zinc-100'
                  }`}
                >
                  <Code2 className="h-3.5 w-3.5" />
                  Code
                </button>
              </div>

              {fragments.length > 1 && (
                <select
                  aria-label="Select version snapshot"
                  value={activeFragment?.id ?? ''}
                  onChange={(e) => onSelectFragment(e.target.value)}
                  className="hidden sm:block rounded-lg border border-zinc-200 dark:border-zinc-700 bg-white dark:bg-[#171B22] px-2.5 py-1.5 text-xs text-zinc-800 dark:text-zinc-200 focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  {fragments.map((f) => (
                    <option key={f.id} value={f.id}>
                      v{f.version} · {f.title}
                    </option>
                  ))}
                </select>
              )}
            </div>

            <div className="flex items-center gap-1.5">
              {rightTab === 'preview' ? (
                <>
                  <div className="hidden sm:flex items-center gap-0.5 rounded-lg border border-zinc-200 dark:border-zinc-800 p-0.5">
                    {(
                      [
                        ['desktop', Monitor, 'Desktop preview'],
                        ['tablet', Tablet, 'Tablet preview'],
                        ['mobile', Smartphone, 'Mobile preview'],
                      ] as const
                    ).map(([mode, Icon, label]) => (
                      <button
                        key={mode}
                        type="button"
                        aria-label={label}
                        onClick={() => setViewport(mode)}
                        className={`rounded-md p-1.5 transition-colors cursor-pointer ${
                          viewport === mode
                            ? 'bg-zinc-100 dark:bg-zinc-800 text-zinc-950 dark:text-zinc-50'
                            : 'text-zinc-500 hover:text-zinc-900 dark:hover:text-zinc-200'
                        }`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    aria-label="Refresh preview"
                    onClick={() => setRefreshKey((k) => k + 1)}
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-zinc-200 dark:border-zinc-800 text-zinc-600 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={explaining || selectedFile === 'matrix.json' || !activeFileContent.trim()}
                    onClick={() => void handleExplainCode()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                  >
                    <MessageSquareText className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                    {explaining ? 'Reviewing...' : 'Explain'}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyFile}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
                  >
                    {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                    {copied ? 'Copied' : 'Copy'}
                  </button>
                  <button
                    type="button"
                    disabled={!isDirty || savingCode || selectedFile === 'matrix.json'}
                    onClick={() => void handleSaveCode()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 text-xs font-medium text-white hover:bg-emerald-700 disabled:opacity-45 cursor-pointer whitespace-nowrap"
                  >
                    <Save className="h-3.5 w-3.5" />
                    {savingCode ? 'Saving...' : 'Save edits'}
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={handleDownloadBundle}
                aria-label="Download HTML bundle"
                className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-zinc-200 dark:border-zinc-800 px-2.5 text-xs font-medium text-zinc-700 dark:text-zinc-300 hover:bg-zinc-50 dark:hover:bg-zinc-800 cursor-pointer whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            </div>
          </div>

          {/* Preview or Code Body */}
          {rightTab === 'preview' ? (
            <div className="flex flex-1 min-h-0 flex-col overflow-auto p-3 sm:p-4 gap-3">
              {previewError && (
                <div
                  role="alert"
                  className="mx-auto flex w-full max-w-full flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 dark:border-amber-900/60 bg-amber-50 dark:bg-amber-950/40 px-3.5 py-2.5 text-xs text-amber-900 dark:text-amber-200"
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span className="truncate font-mono">{previewError}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      disabled={isGenerating}
                      onClick={() => void handleFixPreviewError()}
                      className="rounded-md bg-amber-600 px-2.5 py-1 text-xs font-medium text-white hover:bg-amber-700 disabled:opacity-50 cursor-pointer"
                    >
                      Fix error
                    </button>
                    <button
                      type="button"
                      aria-label="Dismiss error"
                      onClick={() => setPreviewError(null)}
                      className="p-0.5 text-amber-700 dark:text-amber-300 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              )}
              <div className="flex flex-1 min-h-0 items-start justify-center">
                {activeFragment ? (
                  <div
                    style={{ width: getViewportWidth(viewport) }}
                    className="h-full min-h-[520px] max-w-full overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800 bg-white shadow-sm transition-all duration-200"
                  >
                    <iframe
                      ref={iframeRef}
                      key={`${activeFragment.id}-${refreshKey}`}
                      title={`${project.name} live preview`}
                      sandbox="allow-scripts"
                      srcDoc={previewDoc}
                      className="h-full w-full border-0 bg-white"
                    />
                  </div>
                ) : (
                  <div className="flex h-full w-full items-center justify-center rounded-xl border border-dashed border-zinc-300 dark:border-zinc-700 bg-white/60 dark:bg-[#111419]/60 p-8 text-center">
                    <div>
                      <Eye className="mx-auto h-7 w-7 text-zinc-400 mb-3" />
                      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100">
                        {isGenerating ? 'Rendering your live preview...' : 'No build yet'}
                      </p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        Your interactive app will appear here once generated.
                      </p>
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="flex flex-1 min-h-0 bg-white dark:bg-[#0F1216]">
              {/* File Tree */}
              <div className="hidden sm:flex w-52 shrink-0 flex-col border-r border-zinc-200 dark:border-zinc-800 p-2.5 overflow-y-auto">
                <p className="px-2 pb-2 text-xs font-semibold text-zinc-500 dark:text-zinc-400">
                  Files
                </p>
                <div className="space-y-0.5">{renderTree(fileTree)}</div>
              </div>

              {/* Editor Pane */}
              <div className="flex flex-1 min-w-0 flex-col">
                <div className="flex items-center justify-between border-b border-zinc-200 dark:border-zinc-800 px-3 py-2 text-xs">
                  <div className="flex items-center gap-2 overflow-x-auto">
                    <span className="font-mono font-medium text-zinc-800 dark:text-zinc-200">
                      {selectedFile}
                    </span>
                    {isDirty && selectedFile !== 'matrix.json' && (
                      <span className="text-amber-600 dark:text-amber-400">Unsaved changes</span>
                    )}
                    {selectedFile === 'matrix.json' && (
                      <span className="text-zinc-400">Read-only manifest</span>
                    )}
                  </div>
                  <select
                    aria-label="Choose file"
                    value={selectedFile}
                    onChange={(e) => setSelectedFile(e.target.value as EditableFilePath)}
                    className="sm:hidden rounded border border-zinc-200 dark:border-zinc-700 bg-transparent px-2 py-1 text-xs"
                  >
                    <option value="index.html">index.html</option>
                    <option value="styles.css">styles.css</option>
                    <option value="app.js">app.js</option>
                    <option value="matrix.json">matrix.json</option>
                  </select>
                </div>

                <label htmlFor="code-editor-area" className="sr-only">
                  Code editor for {selectedFile}
                </label>
                <textarea
                  id="code-editor-area"
                  value={activeFileContent}
                  readOnly={selectedFile === 'matrix.json'}
                  onChange={(e) => handleFileChange(e.target.value)}
                  spellCheck={false}
                  className="flex-1 w-full resize-none bg-[#FAFAFA] dark:bg-[#0D1014] p-4 font-mono text-[13px] leading-relaxed text-zinc-900 dark:text-zinc-100 focus:outline-none"
                />
              </div>

              {explainOpen && (
                <aside className="fixed inset-y-14 right-0 z-30 flex w-80 max-w-[90vw] shrink-0 flex-col border-l border-zinc-200 dark:border-zinc-800 bg-white dark:bg-[#111419] p-4 overflow-y-auto shadow-xl xl:static xl:inset-auto xl:z-auto xl:shadow-none">
                  <div className="flex items-center justify-between gap-2 pb-3 border-b border-zinc-100 dark:border-zinc-800">
                    <h2 className="font-display text-sm font-semibold text-zinc-950 dark:text-zinc-50">
                      Code Explanation · {selectedFile}
                    </h2>
                    <button
                      type="button"
                      aria-label="Close explanation"
                      onClick={() => setExplainOpen(false)}
                      className="rounded p-1 text-zinc-400 hover:bg-zinc-100 dark:hover:bg-zinc-800 cursor-pointer"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {explaining && (
                    <p className="mt-4 text-xs text-zinc-500 dark:text-zinc-400">
                      Analyzing {selectedFile}...
                    </p>
                  )}

                  {explainError && (
                    <p role="alert" className="mt-4 text-xs text-red-600 dark:text-red-400">
                      {explainError}
                    </p>
                  )}

                  {explanation && (
                    <div className="mt-4 space-y-4 text-xs leading-relaxed">
                      <p className="text-zinc-700 dark:text-zinc-300">{explanation.overview}</p>

                      {explanation.highlights.length > 0 && (
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100 mb-1.5">
                            Key parts
                          </p>
                          <ul className="space-y-1.5 list-disc pl-4 text-zinc-600 dark:text-zinc-400">
                            {explanation.highlights.map((item, i) => (
                              <li key={i}>{item}</li>
                            ))}
                          </ul>
                        </div>
                      )}

                      {explanation.suggestions.length > 0 && (
                        <div>
                          <p className="font-semibold text-zinc-900 dark:text-zinc-100 mb-2">
                            Suggested improvements
                          </p>
                          <div className="space-y-2">
                            {explanation.suggestions.map((sug, i) => (
                              <button
                                key={i}
                                type="button"
                                disabled={isGenerating}
                                onClick={() => {
                                  setExplainOpen(false);
                                  setRightTab('preview');
                                  void onSendPrompt(sug.prompt);
                                }}
                                className="flex w-full flex-col rounded-lg border border-zinc-200 dark:border-zinc-800 bg-[#FAFAFA] dark:bg-[#171B22] p-2.5 text-left hover:border-emerald-500 transition-colors cursor-pointer disabled:opacity-50"
                              >
                                <span className="font-medium text-zinc-900 dark:text-zinc-100">
                                  {sug.title}
                                </span>
                                <span className="mt-1 text-[11px] text-emerald-700 dark:text-emerald-400">
                                  Apply change →
                                </span>
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </aside>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
