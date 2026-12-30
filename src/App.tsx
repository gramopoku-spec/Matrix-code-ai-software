import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ErrorBoundary } from './components/ErrorBoundary';
import { TopNav } from './components/TopNav';
import { HomeView } from './components/HomeView';
import { WorkspaceView } from './components/WorkspaceView';
import { ProjectsView } from './components/ProjectsView';
import { TemplatesView } from './components/TemplatesView';
import { PricingView } from './components/PricingView';
import { AuthModal } from './components/AuthModal';
import { EditProjectModal } from './components/EditProjectModal';
import { STARTER_TEMPLATES } from './data/templates';
import {
  auth,
  getFirebaseUpgradeUrl,
  isQuotaExceededError,
  signInWithGoogle,
  signOutUser,
  testConnection,
} from './lib/firebase';
import {
  appendCloudTurn,
  consumeCloudCredit,
  createCloudProjectWithInitialState,
  DEFAULT_STARTER_CREDITS,
  deleteCloudProject,
  deleteLocalProject,
  ensureCloudUserProfile,
  fetchCloudProjects,
  getLocalCredits,
  incrementLocalCredits,
  loadCloudProjectDetails,
  loadLocalProjectData,
  loadLocalProjects,
  renameCloudProject,
  saveLocalProjectBundle,
  setCloudActiveFragment,
  updateCloudDisplayName,
  updateCloudFragmentCode,
} from './lib/storage';
import {
  calculateCreditsRemaining,
  deriveProjectNameFromPrompt,
  generateSafeId,
  inferCategoryFromPrompt,
} from './lib/builderUtils';
import type {
  AppView,
  BuilderProject,
  CodeBundle,
  CodeFragment,
  GenerateResponsePayload,
  ProjectCategory,
  ProjectMessage,
  StarterTemplate,
  UserProfile,
} from './types';

function MatrixCodeApp() {
  const [view, setView] = useState<AppView>('home');
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return window.localStorage.getItem('matrix_code_theme') === 'dark';
    } catch {
      return false;
    }
  });

  const [authUser, setAuthUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<UserProfile | null>(null);
  const [authBusy, setAuthBusy] = useState(false);

  const [localCredits, setLocalCredits] = useState<{ used: number; limit: number }>(() =>
    getLocalCredits()
  );

  const [projects, setProjects] = useState<BuilderProject[]>([]);
  const [activeProject, setActiveProject] = useState<BuilderProject | null>(null);
  const [messages, setMessages] = useState<ProjectMessage[]>([]);
  const [fragments, setFragments] = useState<CodeFragment[]>([]);
  const [activeFragmentId, setActiveFragmentId] = useState<string>('');
  const [suggestedFollowUps, setSuggestedFollowUps] = useState<string[]>([]);

  const [isGenerating, setIsGenerating] = useState(false);
  const [generationError, setGenerationError] = useState<string | null>(null);
  const [bannerError, setBannerError] = useState<string | null>(null);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [editingProject, setEditingProject] = useState<BuilderProject | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem('matrix_code_theme', darkMode ? 'dark' : 'light');
    } catch {
      // ignore
    }
  }, [darkMode]);

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (user) => {
      setAuthUser(user);
      if (user && user.emailVerified) {
        void (async () => {
          try {
            const [profile, cloudProjects] = await Promise.all([
              ensureCloudUserProfile(user),
              fetchCloudProjects(user.uid),
            ]);
            setUserProfile(profile);
            setProjects(cloudProjects);
            setBannerError(null);
          } catch (err) {
            if (isQuotaExceededError(err)) {
              setBannerError(
                `Daily cloud database quota reached. Quotas reset at midnight Pacific. View details at ${getFirebaseUpgradeUrl()}`
              );
            } else {
              setBannerError('Unable to sync cloud projects right now. Using local mode temporarily.');
              setProjects(loadLocalProjects());
            }
          }
        })();
      } else {
        setUserProfile(null);
        setProjects(loadLocalProjects());
      }
    });
    return () => unsub();
  }, []);

  const activeFragment = useMemo(
    () =>
      fragments.find((f) => f.id === activeFragmentId) ??
      fragments[fragments.length - 1] ??
      null,
    [fragments, activeFragmentId]
  );

  const creditsUsed = userProfile ? userProfile.creditsUsed : localCredits.used;
  const creditsLimit = userProfile ? userProfile.creditsLimit : localCredits.limit;
  const creditsRemaining = calculateCreditsRemaining(creditsUsed, creditsLimit);

  const handleSignIn = async () => {
    setAuthBusy(true);
    setAuthError(null);
    setBannerError(null);
    try {
      await signInWithGoogle();
      setAuthModalOpen(false);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Sign-in was canceled.';
      if (!msg.includes('popup-closed-by-user')) {
        setAuthError('Could not complete Google sign-in. Please check popup permissions and try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleUpdateDisplayName = async (displayName: string) => {
    if (!userProfile) return;
    try {
      const updated = await updateCloudDisplayName(userProfile, displayName);
      setUserProfile(updated);
    } catch {
      setBannerError('Could not update your display name right now.');
    }
  };

  const handleSignOut = async () => {
    await signOutUser();
    setUserProfile(null);
    setActiveProject(null);
    setMessages([]);
    setFragments([]);
    setActiveFragmentId('');
    setProjects(loadLocalProjects());
    setView('home');
  };

  const handleOpenProject = useCallback(
    async (project: BuilderProject) => {
      setActiveProject(project);
      setGenerationError(null);
      setSuggestedFollowUps([]);
      setView('workspace');

      if (project.source === 'cloud' && authUser) {
        try {
          const data = await loadCloudProjectDetails(project.id);
          setMessages(data.messages);
          setFragments(data.fragments);
          setActiveFragmentId(
            project.activeFragmentId || data.fragments[data.fragments.length - 1]?.id || ''
          );
        } catch {
          setGenerationError('Could not load this project from cloud storage.');
        }
      } else {
        const local = loadLocalProjectData(project.id);
        setMessages(local.messages);
        setFragments(local.fragments);
        setActiveFragmentId(
          project.activeFragmentId || local.fragments[local.fragments.length - 1]?.id || ''
        );
      }
    },
    [authUser]
  );

  const handleStartFromTemplate = async (template: StarterTemplate) => {
    const ownerId = userProfile?.uid || 'guest';
    const projId = generateSafeId('proj');
    const fragId = generateSafeId('frag');
    const userMsgId = generateSafeId('msg');
    const asstMsgId = generateSafeId('msg');
    const now = new Date().toISOString();

    const newProject: BuilderProject = {
      id: projId,
      ownerId,
      name: template.name,
      description: template.description,
      category: template.category,
      activeFragmentId: fragId,
      messageCount: 2,
      createdAt: now,
      updatedAt: now,
      source: userProfile ? 'cloud' : 'local',
    };

    const initialFrag: CodeFragment = {
      id: fragId,
      ownerId,
      title: 'Starter Template',
      summary: template.previewSummary,
      version: 1,
      htmlContent: template.files.htmlContent,
      cssContent: template.files.cssContent,
      jsContent: template.files.jsContent,
      createdAt: now,
    };

    const initialMessages: ProjectMessage[] = [
      {
        id: userMsgId,
        ownerId,
        role: 'user',
        content: template.promptHint,
        fragmentId: '',
        createdAt: now,
      },
      {
        id: asstMsgId,
        ownerId,
        role: 'assistant',
        content: template.previewSummary,
        fragmentId: fragId,
        createdAt: now,
      },
    ];

    setActiveProject(newProject);
    setMessages(initialMessages);
    setFragments([initialFrag]);
    setActiveFragmentId(fragId);
    setSuggestedFollowUps([
      'Add a dark mode toggle',
      'Refine mobile card spacing',
      'Add a CSV export button',
    ]);
    setGenerationError(null);
    setProjects((prev) => [newProject, ...prev]);
    setView('workspace');

    if (userProfile) {
      try {
        await createCloudProjectWithInitialState(newProject, initialMessages, initialFrag);
      } catch {
        setGenerationError('Template opened locally — cloud save failed.');
      }
    } else {
      saveLocalProjectBundle(newProject, initialMessages, [initialFrag]);
    }
  };

  const callGenerateApi = async (
    promptText: string,
    proj: BuilderProject,
    currentFiles: CodeBundle | null,
    history: ProjectMessage[]
  ): Promise<GenerateResponsePayload> => {
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    const resp = await fetch('/api/generate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        prompt: promptText,
        projectName: proj.name,
        category: proj.category,
        currentFiles,
        history: history.map((m) => ({ role: m.role, content: m.content })),
      }),
    });
    const data = (await resp.json()) as GenerateResponsePayload & { error?: string };
    if (!resp.ok) {
      throw new Error(data.error || 'Failed to generate app code.');
    }
    return data;
  };

  const handleCancelGeneration = () => {
    abortRef.current?.abort();
    abortRef.current = null;
    setIsGenerating(false);
    setGenerationError('Generation canceled.');
  };

  const handleStartFromPrompt = async (promptText: string) => {
    if (creditsRemaining <= 0) {
      setBannerError(
        `You have used all ${creditsLimit} credits on your current plan. Visit Pricing to review your quota.`
      );
      return;
    }

    const ownerId = userProfile?.uid || 'guest';
    const projId = generateSafeId('proj');
    const userMsgId = generateSafeId('msg');
    const now = new Date().toISOString();
    const inferredCategory = inferCategoryFromPrompt(promptText);
    const draftName = deriveProjectNameFromPrompt(promptText);

    const newProject: BuilderProject = {
      id: projId,
      ownerId,
      name: draftName,
      description: promptText.slice(0, 220),
      category: inferredCategory,
      activeFragmentId: '',
      messageCount: 1,
      createdAt: now,
      updatedAt: now,
      source: userProfile ? 'cloud' : 'local',
    };

    const userMsg: ProjectMessage = {
      id: userMsgId,
      ownerId,
      role: 'user',
      content: promptText,
      fragmentId: '',
      createdAt: now,
    };

    setActiveProject(newProject);
    setMessages([userMsg]);
    setFragments([]);
    setActiveFragmentId('');
    setSuggestedFollowUps([]);
    setGenerationError(null);
    setProjects((prev) => [newProject, ...prev]);
    setView('workspace');
    setIsGenerating(true);

    try {
      const result = await callGenerateApi(promptText, newProject, null, []);
      const fragId = generateSafeId('frag');
      const asstMsgId = generateSafeId('msg');
      const doneAt = new Date().toISOString();

      const frag: CodeFragment = {
        id: fragId,
        ownerId,
        title: result.fragmentTitle || 'Initial Build',
        summary: result.summary,
        version: 1,
        htmlContent: result.htmlContent,
        cssContent: result.cssContent,
        jsContent: result.jsContent,
        createdAt: doneAt,
      };

      const asstMsg: ProjectMessage = {
        id: asstMsgId,
        ownerId,
        role: 'assistant',
        content: result.summary,
        fragmentId: fragId,
        createdAt: doneAt,
      };

      const finalizedProject: BuilderProject = {
        ...newProject,
        name: result.projectName || draftName,
        activeFragmentId: fragId,
        messageCount: 2,
        updatedAt: doneAt,
      };

      setActiveProject(finalizedProject);
      setMessages([userMsg, asstMsg]);
      setFragments([frag]);
      setActiveFragmentId(fragId);
      setSuggestedFollowUps(result.suggestedFollowUps || []);
      setProjects((prev) => [finalizedProject, ...prev.filter((p) => p.id !== finalizedProject.id)]);

      if (userProfile) {
        try {
          await createCloudProjectWithInitialState(finalizedProject, [userMsg, asstMsg], frag);
          const updatedProfile = await consumeCloudCredit(userProfile, 1);
          setUserProfile(updatedProfile);
        } catch {
          saveLocalProjectBundle(finalizedProject, [userMsg, asstMsg], [frag]);
          setBannerError('Generated app saved locally because cloud sync failed.');
        }
      } else {
        saveLocalProjectBundle(finalizedProject, [userMsg, asstMsg], [frag]);
        setLocalCredits(incrementLocalCredits(1));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Generation failed. Please try again.';
      setGenerationError(msg);
      if (!userProfile) {
        saveLocalProjectBundle(newProject, [userMsg], []);
      }
    } finally {
      abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleFollowUpPrompt = async (promptText: string) => {
    if (!activeProject) return;
    if (creditsRemaining <= 0) {
      setGenerationError(
        `You have used all ${creditsLimit} credits. Visit Pricing to inspect your usage.`
      );
      return;
    }

    const ownerId = activeProject.ownerId;
    const userMsgId = generateSafeId('msg');
    const now = new Date().toISOString();
    const userMsg: ProjectMessage = {
      id: userMsgId,
      ownerId,
      role: 'user',
      content: promptText,
      fragmentId: '',
      createdAt: now,
    };

    const nextMessagesWithUser = [...messages, userMsg];
    setMessages(nextMessagesWithUser);
    setGenerationError(null);
    setIsGenerating(true);

    try {
      const currentFiles: CodeBundle | null = activeFragment
        ? {
            htmlContent: activeFragment.htmlContent,
            cssContent: activeFragment.cssContent,
            jsContent: activeFragment.jsContent,
          }
        : null;

      const result = await callGenerateApi(promptText, activeProject, currentFiles, messages);
      const fragId = generateSafeId('frag');
      const asstMsgId = generateSafeId('msg');
      const doneAt = new Date().toISOString();
      const nextVersion = fragments.length > 0 ? Math.max(...fragments.map((f) => f.version)) + 1 : 1;

      const frag: CodeFragment = {
        id: fragId,
        ownerId,
        title: result.fragmentTitle || `Revision ${nextVersion}`,
        summary: result.summary,
        version: nextVersion,
        htmlContent: result.htmlContent,
        cssContent: result.cssContent,
        jsContent: result.jsContent,
        createdAt: doneAt,
      };

      const asstMsg: ProjectMessage = {
        id: asstMsgId,
        ownerId,
        role: 'assistant',
        content: result.summary,
        fragmentId: fragId,
        createdAt: doneAt,
      };

      const allMsgs = [...nextMessagesWithUser, asstMsg];
      const allFrags = [...fragments, frag];
      const updatedProj: BuilderProject = {
        ...activeProject,
        activeFragmentId: fragId,
        messageCount: allMsgs.length,
        updatedAt: doneAt,
      };

      setActiveProject(updatedProj);
      setMessages(allMsgs);
      setFragments(allFrags);
      setActiveFragmentId(fragId);
      setSuggestedFollowUps(result.suggestedFollowUps || []);
      setProjects((prev) => [updatedProj, ...prev.filter((p) => p.id !== updatedProj.id)]);

      if (userProfile && activeProject.source === 'cloud') {
        try {
          if (fragments.length === 0) {
            await createCloudProjectWithInitialState(updatedProj, allMsgs, frag);
          } else {
            await appendCloudTurn(activeProject.id, userMsg, asstMsg, frag, allMsgs.length);
          }
          const updatedProfile = await consumeCloudCredit(userProfile, 1);
          setUserProfile(updatedProfile);
        } catch {
          saveLocalProjectBundle(updatedProj, allMsgs, allFrags);
          setBannerError('Updated build saved locally because cloud sync failed.');
        }
      } else {
        saveLocalProjectBundle(updatedProj, allMsgs, allFrags);
        setLocalCredits(incrementLocalCredits(1));
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        return;
      }
      const msg = err instanceof Error ? err.message : 'Could not update the app.';
      setGenerationError(msg);
    } finally {
      abortRef.current = null;
      setIsGenerating(false);
    }
  };

  const handleSelectFragment = (fragmentId: string) => {
    setActiveFragmentId(fragmentId);
    if (!activeProject) return;
    const updatedProj: BuilderProject = {
      ...activeProject,
      activeFragmentId: fragmentId,
      updatedAt: new Date().toISOString(),
    };
    setActiveProject(updatedProj);
    setProjects((prev) => prev.map((p) => (p.id === updatedProj.id ? updatedProj : p)));

    if (userProfile && activeProject.source === 'cloud') {
      void setCloudActiveFragment(activeProject.id, fragmentId).catch(() => {});
    } else {
      saveLocalProjectBundle(updatedProj, messages, fragments);
    }
  };

  const handleSaveCodeEdit = async (fragmentId: string, files: CodeBundle) => {
    if (!activeProject) return;
    const nextFragments = fragments.map((f) =>
      f.id === fragmentId ? { ...f, ...files, summary: 'Edited directly in code explorer.' } : f
    );
    setFragments(nextFragments);

    if (userProfile && activeProject.source === 'cloud') {
      await updateCloudFragmentCode(
        activeProject.id,
        fragmentId,
        files,
        'Edited directly in code explorer.'
      );
    } else {
      saveLocalProjectBundle(activeProject, messages, nextFragments);
    }
  };

  const handleRenameProject = async (name: string) => {
    if (!activeProject) return;
    await handleUpdateProjectDetails(activeProject.id, {
      name,
      description: activeProject.description,
      category: activeProject.category,
    });
  };

  const handleUpdateProjectDetails = async (
    projectId: string,
    updates: { name: string; description: string; category: ProjectCategory }
  ) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    const updatedProj: BuilderProject = {
      ...target,
      name: updates.name,
      description: updates.description,
      category: updates.category,
      updatedAt: new Date().toISOString(),
    };
    setProjects((prev) => prev.map((p) => (p.id === projectId ? updatedProj : p)));
    if (activeProject?.id === projectId) {
      setActiveProject(updatedProj);
    }

    if (userProfile && target.source === 'cloud') {
      await renameCloudProject(projectId, updates.name, updates.description, updates.category);
    } else {
      const local =
        activeProject?.id === projectId
          ? { messages, fragments }
          : loadLocalProjectData(projectId);
      saveLocalProjectBundle(updatedProj, local.messages, local.fragments);
    }
  };

  const handleDeleteProject = async (projectId: string) => {
    const target = projects.find((p) => p.id === projectId);
    if (!target) return;
    if (userProfile && target.source === 'cloud') {
      await deleteCloudProject(projectId);
    } else {
      deleteLocalProject(projectId);
    }
    setProjects((prev) => prev.filter((p) => p.id !== projectId));
    if (activeProject?.id === projectId) {
      setActiveProject(null);
      setMessages([]);
      setFragments([]);
      setActiveFragmentId('');
    }
  };

  return (
    <div className="min-h-screen bg-[#FAFAFA] text-[#09090B] dark:bg-[#0B0D10] dark:text-[#F4F4F5]">
      <TopNav
        currentView={view}
        onNavigate={(next) => {
          setBannerError(null);
          setView(next);
        }}
        userProfile={userProfile}
        localCredits={localCredits}
        authBusy={authBusy}
        darkMode={darkMode}
        onToggleTheme={() => setDarkMode((d) => !d)}
        onSignIn={() => {
          setAuthError(null);
          setAuthModalOpen(true);
        }}
        onSignOut={() => void handleSignOut()}
      />

      {bannerError && (
        <div
          role="alert"
          className="border-b border-red-200 dark:border-red-900/60 bg-red-50 dark:bg-red-950/40 px-4 py-2.5 text-center text-xs font-medium text-red-700 dark:text-red-300"
        >
          {bannerError}
        </div>
      )}

      {view === 'home' && (
        <HomeView
          templates={STARTER_TEMPLATES}
          recentProjects={projects}
          creditsRemaining={creditsRemaining}
          creditsLimit={creditsLimit || DEFAULT_STARTER_CREDITS}
          isGenerating={isGenerating}
          isSignedIn={Boolean(userProfile)}
          darkMode={darkMode}
          onToggleTheme={() => setDarkMode((d) => !d)}
          onStartFromPrompt={handleStartFromPrompt}
          onStartFromTemplate={(tpl) => void handleStartFromTemplate(tpl)}
          onOpenProject={(proj) => void handleOpenProject(proj)}
          onViewAllProjects={() => setView('projects')}
          onViewAllTemplates={() => setView('templates')}
          onSignIn={() => {
            setAuthError(null);
            setAuthModalOpen(true);
          }}
        />
      )}

      {view === 'workspace' && activeProject && (
        <WorkspaceView
          project={activeProject}
          messages={messages}
          fragments={fragments}
          activeFragment={activeFragment}
          suggestedFollowUps={suggestedFollowUps}
          creditsRemaining={creditsRemaining}
          creditsLimit={creditsLimit}
          isGenerating={isGenerating}
          generationError={generationError}
          onBack={() => setView('home')}
          onSendPrompt={handleFollowUpPrompt}
          onCancelGeneration={handleCancelGeneration}
          onSelectFragment={handleSelectFragment}
          onSaveCodeEdit={handleSaveCodeEdit}
          onRenameProject={handleRenameProject}
          onClearError={() => setGenerationError(null)}
        />
      )}

      {view === 'projects' && (
        <ProjectsView
          projects={projects}
          userProfile={userProfile}
          creditsUsed={creditsUsed}
          creditsLimit={creditsLimit}
          onOpenProject={(proj) => void handleOpenProject(proj)}
          onEditProject={(proj) => setEditingProject(proj)}
          onDeleteProject={handleDeleteProject}
          onUpdateDisplayName={handleUpdateDisplayName}
          onOpenAuth={() => {
            setAuthError(null);
            setAuthModalOpen(true);
          }}
          onNewProject={() => setView('home')}
        />
      )}

      {view === 'templates' && (
        <TemplatesView
          templates={STARTER_TEMPLATES}
          onStartFromTemplate={(tpl) => void handleStartFromTemplate(tpl)}
        />
      )}

      {view === 'pricing' && (
        <PricingView
          activePlan={userProfile?.plan ?? 'starter'}
          creditsUsed={creditsUsed}
          creditsLimit={creditsLimit}
          onStartBuilding={() => setView('home')}
        />
      )}

      <AuthModal
        open={authModalOpen}
        busy={authBusy}
        error={authError}
        onClose={() => setAuthModalOpen(false)}
        onSignInGoogle={handleSignIn}
      />

      <EditProjectModal
        project={editingProject}
        onClose={() => setEditingProject(null)}
        onSave={handleUpdateProjectDetails}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MatrixCodeApp />
    </ErrorBoundary>
  );
}
