import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT) || 3000;

app.use(express.json({ limit: '1mb' }));

function getGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });
}

function mapGeminiError(err: unknown): { status: number; message: string } {
  const raw = err instanceof Error ? err.message : String(err);
  if (raw.includes('API_KEY_INVALID') || raw.includes('PERMISSION_DENIED') || raw.includes('403')) {
    return {
      status: 403,
      message: 'Please check your Gemini API key in Settings > Secrets and try again.',
    };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || raw.includes('429')) {
    return {
      status: 429,
      message: 'Generation quota reached. Please wait a moment or upgrade your API key plan in Settings > Secrets.',
    };
  }
  return {
    status: 500,
    message: raw.length > 260 ? 'Generation failed due to an upstream error. Please try again.' : raw,
  };
}

app.get('/api/health', (_req, res) => {
  res.json({
    ok: true,
    aiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
  });
});

const BUILDER_SYSTEM_INSTRUCTION = `You are Matrix Code, a senior frontend product designer and full-stack UI engineer.
Your job is to generate complete, polished, responsive, genuinely interactive single-page web applications based on user prompts.

Output rules:
1. Split your code cleanly into three fields:
   - htmlContent: Clean semantic HTML5 markup for the <body> contents only (do NOT include <html>, <head>, or <body> wrapper tags, and do NOT include <script> or <style> tags inside htmlContent — put styles in cssContent and interactivity in jsContent).
   - cssContent: Modern CSS3 with custom properties, responsive flexbox/grid layouts, refined typography (system-ui/sans-serif fallbacks), crisp hairline borders, subtle shadows, accessible contrast, and smooth hover/focus transitions. Include mobile responsiveness (@media max-width: 768px).
   - jsContent: Clean vanilla JavaScript powering real interactive features (tabs, modals, filters, calculators, forms, state updates, local rendering, animated charts via SVG/Canvas, theme switches, etc.). Guard DOM queries safely so it never throws runtime errors.
2. Visual craft rules:
   - Design thoughtfully for the requested domain — crisp spacing, strong hierarchy, intentional color palette (never generic purple neon slop).
   - NEVER reference external unverified image URLs (no unsplash, picsum, placeholder.com, or external CDN images). Use clean inline SVG illustrations, CSS geometric compositions, crisp typographic cards, or Canvas graphics instead.
   - Do not leave dead placeholder buttons; wire every primary button, tab, filter, search box, and form to working client-side JavaScript state.
   - Never use alert(), confirm(), or prompt() — use inline feedback banners or custom in-page modals.
3. Keep summaries concise, friendly, and plain-English (1–2 sentences describing what you built or changed).
4. Provide 3 concise, actionable suggestedFollowUps strings (under 8 words each) for iterating on the app.`;

function extractJsonObject(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) return fenced[1].trim();
  const start = trimmed.indexOf('{');
  const end = trimmed.lastIndexOf('}');
  if (start !== -1 && end > start) {
    return trimmed.slice(start, end + 1);
  }
  return trimmed;
}

const GENERATE_SCHEMA = {
  type: 'object',
  properties: {
    projectName: {
      type: 'string',
      description: 'Short, memorable 2–4 word project title.',
    },
    fragmentTitle: {
      type: 'string',
      description: 'Short label for this version snapshot (e.g., "Initial SaaS Landing", "Added Pricing Toggle").',
    },
    summary: {
      type: 'string',
      description: 'Plain-language 1–2 sentence summary of what was created or updated.',
    },
    htmlContent: {
      type: 'string',
      description: 'Semantic HTML body markup only (no <html>, <head>, <body>, <style>, or <script> tags).',
    },
    cssContent: {
      type: 'string',
      description: 'Complete CSS stylesheet for the app.',
    },
    jsContent: {
      type: 'string',
      description: 'Complete vanilla JavaScript powering all interactivity.',
    },
    suggestedFollowUps: {
      type: 'array',
      items: { type: 'string' },
      description: 'Three concise next-step improvement prompts.',
    },
  },
  required: [
    'projectName',
    'fragmentTitle',
    'summary',
    'htmlContent',
    'cssContent',
    'jsContent',
    'suggestedFollowUps',
  ],
};

const EXPLAIN_SCHEMA = {
  type: 'object',
  properties: {
    overview: {
      type: 'string',
      description: 'Clear 2–3 sentence plain-language summary of what this file does.',
    },
    highlights: {
      type: 'array',
      items: { type: 'string' },
      description: '2–4 brief bullet points explaining the main parts or logic.',
    },
    suggestions: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short 3–6 word improvement label.' },
          prompt: { type: 'string', description: 'Actionable follow-up prompt to apply this improvement.' },
        },
        required: ['title', 'prompt'],
      },
      description: '2–3 concrete improvements the user can apply with one click.',
    },
  },
  required: ['overview', 'highlights', 'suggestions'],
};

app.post('/api/generate', async (req, res) => {
  const { prompt, projectName, category, currentFiles, history } = req.body ?? {};

  if (typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'Please enter a prompt describing what you want to build.' });
    return;
  }

  const trimmedPrompt = prompt.trim();
  if (trimmedPrompt.length > 4000) {
    res.status(400).json({ error: 'Prompt must be 4,000 characters or fewer.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const contextParts: string[] = [];
  if (typeof projectName === 'string' && projectName.trim()) {
    contextParts.push(`Project name: ${projectName.trim().slice(0, 100)}`);
  }
  if (typeof category === 'string' && category.trim()) {
    contextParts.push(`Category: ${category.trim().slice(0, 40)}`);
  }
  if (Array.isArray(history) && history.length > 0) {
    const recent = history
      .slice(-6)
      .filter((m): m is { role: string; content: string } => Boolean(m && typeof m.role === 'string' && typeof m.content === 'string'))
      .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content.slice(0, 400)}`)
      .join('\n');
    if (recent) {
      contextParts.push(`Recent conversation:\n${recent}`);
    }
  }
  if (
    currentFiles &&
    typeof currentFiles === 'object' &&
    typeof currentFiles.htmlContent === 'string' &&
    currentFiles.htmlContent.trim().length > 0
  ) {
    contextParts.push(
      `Existing code to modify and preserve where appropriate:\n` +
        `--- index.html (body) ---\n${currentFiles.htmlContent.slice(0, 28000)}\n` +
        `--- styles.css ---\n${String(currentFiles.cssContent ?? '').slice(0, 18000)}\n` +
        `--- app.js ---\n${String(currentFiles.jsContent ?? '').slice(0, 18000)}`
    );
  }

  const fullInput = [
    contextParts.length > 0 ? contextParts.join('\n\n') : null,
    `User request:\n${trimmedPrompt}`,
  ]
    .filter(Boolean)
    .join('\n\n');

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: fullInput,
      system_instruction: BUILDER_SYSTEM_INSTRUCTION,
      generation_config: { thinking_level: 'low' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: GENERATE_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'The generator returned an empty response. Please try again.' });
      return;
    }

    const parsed = JSON.parse(extractJsonObject(rawText)) as {
      projectName?: string;
      fragmentTitle?: string;
      summary?: string;
      htmlContent?: string;
      cssContent?: string;
      jsContent?: string;
      suggestedFollowUps?: string[];
    };

    res.json({
      projectName: String(parsed.projectName || projectName || 'Untitled App').slice(0, 100),
      fragmentTitle: String(parsed.fragmentTitle || 'Updated Build').slice(0, 120),
      summary: String(parsed.summary || 'Generated your interactive web application.').slice(0, 600),
      htmlContent: String(parsed.htmlContent || '').slice(0, 120000),
      cssContent: String(parsed.cssContent || '').slice(0, 60000),
      jsContent: String(parsed.jsContent || '').slice(0, 80000),
      suggestedFollowUps: Array.isArray(parsed.suggestedFollowUps)
        ? parsed.suggestedFollowUps.map((item) => String(item).slice(0, 80)).slice(0, 3)
        : [],
    });
  } catch (err) {
    console.error('[Matrix Code /api/generate]', err);
    const { status, message } = mapGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/explain', async (req, res) => {
  const { fileName, code, projectName } = req.body ?? {};
  if (typeof code !== 'string' || !code.trim()) {
    res.status(400).json({ error: 'Open a non-empty file first to explain it.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  const safeFile = typeof fileName === 'string' && fileName.trim() ? fileName.trim().slice(0, 64) : 'code';
  const safeProject = typeof projectName === 'string' && projectName.trim() ? projectName.trim().slice(0, 100) : 'Web app';

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Project: ${safeProject}\nFile: ${safeFile}\n\nCode:\n${code.slice(0, 24000)}\n\nExplain what this file does clearly and suggest 2–3 concrete improvements as actionable prompts.`,
      system_instruction: 'You are a concise senior code reviewer helping builders understand and improve their frontend code.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: EXPLAIN_SCHEMA,
      },
    });

    const rawText = interaction.output_text?.trim();
    if (!rawText) {
      res.status(502).json({ error: 'Could not generate a code explanation right now.' });
      return;
    }

    const parsed = JSON.parse(extractJsonObject(rawText)) as {
      overview?: string;
      highlights?: string[];
      suggestions?: { title?: string; prompt?: string }[];
    };

    res.json({
      overview: String(parsed.overview || '').slice(0, 800),
      highlights: Array.isArray(parsed.highlights)
        ? parsed.highlights.map((h) => String(h).slice(0, 240)).slice(0, 4)
        : [],
      suggestions: Array.isArray(parsed.suggestions)
        ? parsed.suggestions
            .filter((s) => s && typeof s.title === 'string' && typeof s.prompt === 'string')
            .map((s) => ({
              title: String(s.title).slice(0, 80),
              prompt: String(s.prompt).slice(0, 300),
            }))
            .slice(0, 3)
        : [],
    });
  } catch (err) {
    console.error('[Matrix Code /api/explain]', err);
    const { status, message } = mapGeminiError(err);
    res.status(status).json({ error: message });
  }
});

app.post('/api/enhance-prompt', async (req, res) => {
  const { prompt } = req.body ?? {};
  if (typeof prompt !== 'string' || !prompt.trim()) {
    res.status(400).json({ error: 'Enter a short idea first to enhance it.' });
    return;
  }

  const ai = getGeminiClient();
  if (!ai) {
    res.status(500).json({
      error: 'Gemini API key is not configured. Please add GEMINI_API_KEY in Settings > Secrets.',
    });
    return;
  }

  try {
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      input: `Expand this short web app idea into a clear, specific 2–3 sentence product build prompt (layout, key sections, color mood, and interactive controls). Return only the improved prompt text, no quotes or markdown:\n\n${prompt.trim().slice(0, 1000)}`,
      system_instruction: 'You write crisp, concrete prompts for a web application builder.',
      generation_config: { thinking_level: 'minimal' },
      store: false,
    });

    const enhanced = interaction.output_text?.trim();
    if (!enhanced) {
      res.status(502).json({ error: 'Could not enhance prompt right now.' });
      return;
    }

    res.json({ enhancedPrompt: enhanced.slice(0, 1500) });
  } catch (err) {
    console.error('[Matrix Code /api/enhance-prompt]', err);
    const { status, message } = mapGeminiError(err);
    res.status(status).json({ error: message });
  }
});

async function startServer() {
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Matrix Code server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start Matrix Code server:', err);
  process.exit(1);
});
