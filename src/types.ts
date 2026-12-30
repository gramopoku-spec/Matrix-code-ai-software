export type ProjectCategory = 'saas' | 'landing' | 'dashboard' | 'portfolio' | 'tool';

export type PlanTier = 'starter' | 'pro' | 'team';

export type ViewportMode = 'desktop' | 'tablet' | 'mobile';

export type AppView = 'home' | 'workspace' | 'projects' | 'templates' | 'pricing';

export interface UserProfile {
  uid: string;
  displayName: string;
  email: string;
  plan: PlanTier;
  creditsUsed: number;
  creditsLimit: number;
  createdAt: string;
  updatedAt: string;
}

export interface CodeBundle {
  htmlContent: string;
  cssContent: string;
  jsContent: string;
}

export interface CodeFragment extends CodeBundle {
  id: string;
  ownerId: string;
  title: string;
  summary: string;
  version: number;
  createdAt: string;
}

export interface ProjectMessage {
  id: string;
  ownerId: string;
  role: 'user' | 'assistant';
  content: string;
  fragmentId: string;
  createdAt: string;
}

export interface BuilderProject {
  id: string;
  ownerId: string;
  name: string;
  description: string;
  category: ProjectCategory;
  activeFragmentId: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
  source?: 'cloud' | 'local';
}

export interface StarterTemplate {
  id: string;
  name: string;
  description: string;
  category: ProjectCategory;
  promptHint: string;
  imageUrl?: string;
  previewSummary: string;
  files: CodeBundle;
}

export interface GenerateResponsePayload {
  projectName: string;
  fragmentTitle: string;
  summary: string;
  htmlContent: string;
  cssContent: string;
  jsContent: string;
  suggestedFollowUps: string[];
}

export interface CodeExplanation {
  overview: string;
  highlights: string[];
  suggestions: { title: string; prompt: string }[];
}
