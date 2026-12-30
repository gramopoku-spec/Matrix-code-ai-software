import type { BuilderProject, CodeBundle, ProjectCategory } from '../types';

export interface FileTreeNode {
  name: string;
  path: string;
  kind: 'file' | 'folder';
  language?: 'html' | 'css' | 'js' | 'json';
  children?: FileTreeNode[];
}

export function generateSafeId(prefix = 'id'): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'id';
  const rand = Math.random().toString(36).slice(2, 10);
  const ts = Date.now().toString(36);
  return `${cleanPrefix}_${ts}_${rand}`.slice(0, 64);
}

export function validatePrompt(prompt: string): { valid: boolean; error?: string } {
  const trimmed = prompt.trim();
  if (!trimmed) {
    return { valid: false, error: 'Describe what you want Matrix Code to build.' };
  }
  if (trimmed.length < 6) {
    return { valid: false, error: 'Please write at least a short phrase (6+ characters).' };
  }
  if (trimmed.length > 4000) {
    return { valid: false, error: 'Prompts must be 4,000 characters or fewer.' };
  }
  return { valid: true };
}

export function validateProjectName(name: string): { valid: boolean; error?: string } {
  const trimmed = name.trim();
  if (!trimmed) {
    return { valid: false, error: 'Project name is required.' };
  }
  if (trimmed.length > 100) {
    return { valid: false, error: 'Project name must be 100 characters or fewer.' };
  }
  return { valid: true };
}

export function clampString(value: string, maxLength: number): string {
  return value.length > maxLength ? value.slice(0, maxLength) : value;
}

export function inferCategoryFromPrompt(prompt: string): ProjectCategory {
  const p = prompt.toLowerCase();
  if (/(dashboard|analytics|chart|revenue|kpi|metrics|admin|crm|kanban|tracker)/.test(p)) {
    return 'dashboard';
  }
  if (/(portfolio|studio|architect|photographer|agency|resume|gallery)/.test(p)) {
    return 'portfolio';
  }
  if (/(calculator|converter|timer|editor|generator|planner|tool|todo|notes|pomodoro)/.test(p)) {
    return 'tool';
  }
  if (/(saas|pricing|subscription|platform|workspace|billing|cloud|api)/.test(p)) {
    return 'saas';
  }
  return 'landing';
}

export function deriveProjectNameFromPrompt(prompt: string): string {
  const cleaned = prompt
    .replace(/^(build|create|make|design|generate|write)\s+(me\s+)?(a|an|the)?\s*/i, '')
    .trim();
  if (!cleaned) return 'New Matrix Project';
  const words = cleaned.split(/\s+/).slice(0, 4);
  const title = words.join(' ').replace(/[^\w\s-]/g, '').trim();
  if (!title) return 'New Matrix Project';
  return title
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ')
    .slice(0, 60);
}

export function buildPreviewDocument(files: CodeBundle, title = 'Matrix Code Preview'): string {
  const safeTitle = title.replace(/[<>&"]/g, (ch) => {
    switch (ch) {
      case '<':
        return '&lt;';
      case '>':
        return '&gt;';
      case '&':
        return '&amp;';
      case '"':
        return '&quot;';
      default:
        return ch;
    }
  });

  // Escape closing style/script tags inside generated snippets so inline injection stays valid
  const safeCss = (files.cssContent || '').replace(/<\/style/gi, '<\\/style');
  const safeJs = (files.jsContent || '').replace(/<\/script/gi, '<\\/script');

  // If the user/model happened to supply a full HTML doc, extract its inner body content cleanly
  let bodyContent = files.htmlContent || '';
  const bodyMatch = bodyContent.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  if (bodyMatch) {
    bodyContent = bodyMatch[1];
  }

  return `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${safeTitle}</title>
    <style>
      *, *::before, *::after { box-sizing: border-box; }
      html, body { margin: 0; padding: 0; }
      ${safeCss}
    </style>
  </head>
  <body>
    ${bodyContent}
    <script>
      (function () {
        function report(msg) {
          try {
            window.parent.postMessage({ type: 'matrix-preview-error', message: String(msg || 'Runtime error').slice(0, 400) }, '*');
          } catch (_) {}
        }
        window.addEventListener('error', function (ev) {
          if (ev && ev.message) report(ev.message);
        });
        window.addEventListener('unhandledrejection', function (ev) {
          var reason = ev && ev.reason;
          report(reason && reason.message ? reason.message : reason);
        });
        try {
          ${safeJs}
        } catch (err) {
          console.error('Preview runtime error:', err);
          report(err && err.message ? err.message : err);
        }
      })();
    </script>
  </body>
</html>`;
}

export function buildWorkspaceFileTree(hasManifest = true): FileTreeNode[] {
  const files: FileTreeNode[] = [
    { name: 'index.html', path: 'index.html', kind: 'file', language: 'html' },
    {
      name: 'styles',
      path: 'styles',
      kind: 'folder',
      children: [{ name: 'styles.css', path: 'styles.css', kind: 'file', language: 'css' }],
    },
    {
      name: 'scripts',
      path: 'scripts',
      kind: 'folder',
      children: [{ name: 'app.js', path: 'app.js', kind: 'file', language: 'js' }],
    },
  ];
  if (hasManifest) {
    files.push({ name: 'matrix.json', path: 'matrix.json', kind: 'file', language: 'json' });
  }
  return files;
}

export function calculateCreditsRemaining(used: number, limit: number): number {
  const safeLimit = Number.isFinite(limit) && limit >= 0 ? limit : 0;
  const safeUsed = Number.isFinite(used) && used >= 0 ? used : 0;
  return Math.max(0, safeLimit - safeUsed);
}

export function filterProjects(
  projects: BuilderProject[],
  queryText: string,
  category: ProjectCategory | 'all'
): BuilderProject[] {
  const q = queryText.trim().toLowerCase();
  return projects.filter((proj) => {
    const matchesCat = category === 'all' || proj.category === category;
    if (!matchesCat) return false;
    if (!q) return true;
    return (
      proj.name.toLowerCase().includes(q) ||
      proj.description.toLowerCase().includes(q) ||
      proj.category.toLowerCase().includes(q)
    );
  });
}

export function formatRelativeTime(isoDate: string, nowMs = Date.now()): string {
  const parsed = Date.parse(isoDate);
  if (Number.isNaN(parsed)) return 'Just now';
  const diffSec = Math.max(0, Math.floor((nowMs - parsed) / 1000));
  if (diffSec < 45) return 'Just now';
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 30) return `${diffDay}d ago`;
  return new Date(parsed).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function categoryLabel(category: ProjectCategory): string {
  switch (category) {
    case 'saas':
      return 'SaaS';
    case 'landing':
      return 'Landing Page';
    case 'dashboard':
      return 'Dashboard';
    case 'portfolio':
      return 'Portfolio';
    case 'tool':
      return 'Web Tool';
  }
}

export function getViewportWidth(mode: 'desktop' | 'tablet' | 'mobile'): string {
  switch (mode) {
    case 'mobile':
      return '390px';
    case 'tablet':
      return '768px';
    case 'desktop':
    default:
      return '100%';
  }
}
