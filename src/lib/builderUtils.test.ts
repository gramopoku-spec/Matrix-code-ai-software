import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildPreviewDocument,
  buildWorkspaceFileTree,
  calculateCreditsRemaining,
  deriveProjectNameFromPrompt,
  filterProjects,
  formatRelativeTime,
  generateSafeId,
  inferCategoryFromPrompt,
  validateProjectName,
  validatePrompt,
} from './builderUtils';
import type { BuilderProject } from '../types';

test('validatePrompt enforces empty, min, and max bounds', () => {
  assert.equal(validatePrompt('').valid, false);
  assert.equal(validatePrompt('   ').valid, false);
  assert.equal(validatePrompt('hi').valid, false);
  assert.equal(validatePrompt('Build a pricing page').valid, true);
  assert.equal(validatePrompt('a'.repeat(4001)).valid, false);
});

test('validateProjectName enforces required and max length', () => {
  assert.equal(validateProjectName('').valid, false);
  assert.equal(validateProjectName('Revenue Studio').valid, true);
  assert.equal(validateProjectName('x'.repeat(101)).valid, false);
});

test('generateSafeId matches strict Firestore ID regex', () => {
  const id = generateSafeId('proj');
  assert.match(id, /^[a-zA-Z0-9_-]+$/);
  assert.ok(id.length >= 8 && id.length <= 128);
});

test('inferCategoryFromPrompt classifies common app requests', () => {
  assert.equal(inferCategoryFromPrompt('Build a SaaS revenue analytics dashboard'), 'dashboard');
  assert.equal(inferCategoryFromPrompt('Create an architecture studio portfolio'), 'portfolio');
  assert.equal(inferCategoryFromPrompt('Make a mortgage calculator web tool'), 'tool');
  assert.equal(inferCategoryFromPrompt('Build a cloud billing pricing platform'), 'saas');
  assert.equal(inferCategoryFromPrompt('Design a launch page for headphones'), 'landing');
});

test('deriveProjectNameFromPrompt creates concise title-cased names', () => {
  assert.equal(
    deriveProjectNameFromPrompt('Build me a modern revenue tracker app'),
    'Modern Revenue Tracker App'
  );
  assert.equal(deriveProjectNameFromPrompt('   '), 'New Matrix Project');
});

test('buildPreviewDocument safely bundles HTML, CSS, JS and escapes closing tags', () => {
  const html = buildPreviewDocument(
    {
      htmlContent: '<main><h1>Hello</h1></main>',
      cssContent: 'h1 { color: green; } /* </style> */',
      jsContent: 'const x = "</script>";',
    },
    'My <App>'
  );
  assert.match(html, /<title>My &lt;App&gt;<\/title>/);
  assert.match(html, /<main><h1>Hello<\/h1><\/main>/);
  assert.match(html, /<\\\/style/);
  assert.match(html, /<\\\/script/);
});

test('buildPreviewDocument unwraps full HTML documents to avoid nested body tags', () => {
  const html = buildPreviewDocument({
    htmlContent: '<html><body><section>Clean</section></body></html>',
    cssContent: '',
    jsContent: '',
  });
  const bodyMatches = html.match(/<body>/g) ?? [];
  assert.equal(bodyMatches.length, 1);
  assert.match(html, /<section>Clean<\/section>/);
});

test('calculateCreditsRemaining clamps at zero', () => {
  assert.equal(calculateCreditsRemaining(12, 50), 38);
  assert.equal(calculateCreditsRemaining(60, 50), 0);
  assert.equal(calculateCreditsRemaining(0, 50), 50);
});

test('filterProjects matches query text and category accurately', () => {
  const sample: BuilderProject[] = [
    {
      id: 'p1',
      ownerId: 'u1',
      name: 'RevStream Analytics',
      description: 'Monthly recurring revenue dashboard',
      category: 'dashboard',
      activeFragmentId: 'f1',
      messageCount: 2,
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-20T00:00:00Z',
    },
    {
      id: 'p2',
      ownerId: 'u1',
      name: 'Nordic Villa Studio',
      description: 'Architecture firm showcase',
      category: 'portfolio',
      activeFragmentId: 'f2',
      messageCount: 1,
      createdAt: '2026-12-20T00:00:00Z',
      updatedAt: '2026-12-20T00:00:00Z',
    },
  ];

  assert.equal(filterProjects(sample, '', 'all').length, 2);
  assert.equal(filterProjects(sample, 'revenue', 'all')[0].id, 'p1');
  assert.equal(filterProjects(sample, '', 'portfolio')[0].id, 'p2');
  assert.equal(filterProjects(sample, 'revenue', 'portfolio').length, 0);
});

test('formatRelativeTime produces crisp relative strings', () => {
  const now = Date.parse('2026-12-30T12:00:00Z');
  assert.equal(formatRelativeTime('2026-12-30T11:59:45Z', now), 'Just now');
  assert.equal(formatRelativeTime('2026-12-30T11:45:00Z', now), '15m ago');
  assert.equal(formatRelativeTime('2026-12-30T09:00:00Z', now), '3h ago');
  assert.equal(formatRelativeTime('2026-12-27T12:00:00Z', now), '3d ago');
});

test('buildWorkspaceFileTree includes index, styles, scripts, and optional manifest', () => {
  const withManifest = buildWorkspaceFileTree(true);
  assert.equal(withManifest.length, 4);
  const withoutManifest = buildWorkspaceFileTree(false);
  assert.equal(withoutManifest.length, 3);
});
