import test from 'node:test';
import assert from 'node:assert/strict';
import {
  ApkItem,
  INITIAL_APK_ITEMS,
  INITIAL_FOLDERS,
  INITIAL_PROMPT_ITEMS,
  PromptItem,
  buildPromptDownloadFile,
  buildWhatsappOrderUrl,
  deriveAppNameFromApkFile,
  filterApkItems,
  filterPromptItems,
  formatApkMeta,
  formatPromptLength,
  formatWhatsappDigits,
  isSafeDownloadUrl,
  isSafeExternalHttpUrl,
  isSafeMediaUrl,
  parseInitialMode,
  pickColorForIndex,
} from './catalog';

const SAMPLE_APKS: ApkItem[] = [
  {
    id: 'apk-1',
    name: 'NoteSlate',
    packageName: 'app.test.noteslate',
    version: '2.4.1',
    sizeMb: 14.8,
    minAndroid: 'Android 10+',
    category: 'Productivity',
    folderId: 'folder-apk-1',
    colorTheme: 'cobalt',
    summary: 'Markdown notes.',
    changelog: 'Initial release',
    whatsInside: ['Offline notes', 'Tagging'],
    downloadUrl: '/api/apks/download/noteslate.apk',
    fileName: 'noteslate.apk',
    downloadsCount: 15,
    likesCount: 4,
    isPublished: true,
    isPinned: false,
    createdAt: 1000,
    sortOrder: 1,
  },
  {
    id: 'apk-2',
    name: 'WaveFrame Player',
    packageName: 'app.test.waveframe',
    version: '3.1.0',
    sizeMb: 22.4,
    minAndroid: 'Android 11+',
    category: 'Media',
    folderId: 'folder-apk-2',
    colorTheme: 'emerald',
    summary: 'Audio player.',
    changelog: 'EQ update',
    whatsInside: ['FLAC decoding', '10-band EQ'],
    downloadUrl: '',
    fileName: 'waveframe.apk',
    downloadsCount: 5,
    likesCount: 25,
    isPublished: true,
    isPinned: true,
    createdAt: 2000,
    sortOrder: 2,
  },
  {
    id: 'apk-draft',
    name: 'Draft App',
    packageName: 'app.test.draft',
    version: '0.1.0',
    sizeMb: 5.0,
    minAndroid: 'Android 10+',
    category: 'Tools',
    folderId: 'folder-apk-1',
    colorTheme: 'amber',
    summary: 'Unpublished draft',
    changelog: '',
    whatsInside: [],
    downloadUrl: '',
    fileName: 'draft.apk',
    downloadsCount: 0,
    likesCount: 0,
    isPublished: false,
    sortOrder: 3,
  },
];

const SAMPLE_PROMPTS: PromptItem[] = [
  {
    id: 'prompt-1',
    title: 'UI Architect',
    category: 'Coding',
    folderId: 'folder-prompt-1',
    modelTarget: 'General LLM',
    colorTheme: 'cobalt',
    summary: 'Clean TypeScript React builder.',
    promptText: 'Use semantic HTML and strict WCAG AA contrast.',
    copiesCount: 20,
    likesCount: 3,
    isPublished: true,
    isPinned: false,
    createdAt: 1000,
    sortOrder: 1,
  },
  {
    id: 'prompt-2',
    title: 'Landing Copy',
    category: 'Writing',
    folderId: 'folder-prompt-2',
    modelTarget: 'Copywriting',
    colorTheme: 'emerald',
    summary: 'Crisp hero headlines.',
    promptText: 'Write a short hero headline.',
    copiesCount: 5,
    likesCount: 18,
    isPublished: true,
    isPinned: true,
    createdAt: 3000,
    sortOrder: 2,
  },
];

test('starter catalog arrays ship empty with zero demo items', () => {
  assert.equal(INITIAL_FOLDERS.length, 0);
  assert.equal(INITIAL_APK_ITEMS.length, 0);
  assert.equal(INITIAL_PROMPT_ITEMS.length, 0);
});

test('filterApkItems filters by category, published flag, folderId, and whatsInside search', () => {
  assert.equal(filterApkItems(SAMPLE_APKS, '', 'All', false).length, 2);
  assert.equal(filterApkItems(SAMPLE_APKS, '', 'All', true).length, 3);

  const mediaOnly = filterApkItems(SAMPLE_APKS, '', 'Media');
  assert.equal(mediaOnly.length, 1);
  assert.equal(mediaOnly[0].id, 'apk-2');

  const whatsInsideMatch = filterApkItems(SAMPLE_APKS, 'FLAC', 'All');
  assert.equal(whatsInsideMatch.length, 1);
  assert.equal(whatsInsideMatch[0].id, 'apk-2');

  const folderMatch = filterApkItems(SAMPLE_APKS, '', 'All', false, 'folder-apk-1');
  assert.equal(folderMatch.length, 1);
  assert.equal(folderMatch[0].id, 'apk-1');
});

test('filterApkItems & filterPromptItems respect featured pinned, popular, liked, and newest sorts', () => {
  const apkFeatured = filterApkItems(SAMPLE_APKS, '', 'All', false, 'all', 'featured');
  assert.equal(apkFeatured[0].id, 'apk-2');

  const apkPopular = filterApkItems(SAMPLE_APKS, '', 'All', false, 'all', 'popular');
  assert.equal(apkPopular[0].id, 'apk-1');

  const apkLiked = filterApkItems(SAMPLE_APKS, '', 'All', false, 'all', 'liked');
  assert.equal(apkLiked[0].id, 'apk-2');

  const promptFeatured = filterPromptItems(SAMPLE_PROMPTS, '', 'All', false, 'all', 'featured');
  assert.equal(promptFeatured[0].id, 'prompt-2');

  const promptPopular = filterPromptItems(SAMPLE_PROMPTS, '', 'All', false, 'all', 'popular');
  assert.equal(promptPopular[0].id, 'prompt-1');

  const promptNewest = filterPromptItems(SAMPLE_PROMPTS, '', 'All', false, 'all', 'newest');
  assert.equal(promptNewest[0].id, 'prompt-2');
});

test('filterPromptItems filters by category, folderId, and text content', () => {
  const coding = filterPromptItems(SAMPLE_PROMPTS, '', 'Coding');
  assert.equal(coding.length, 1);
  assert.equal(coding[0].id, 'prompt-1');

  const searchInsidePrompt = filterPromptItems(SAMPLE_PROMPTS, 'wcag aa', 'Coding');
  assert.equal(searchInsidePrompt.length, 1);
  assert.equal(searchInsidePrompt[0].id, 'prompt-1');

  const folderMatch = filterPromptItems(SAMPLE_PROMPTS, '', 'All', false, 'folder-prompt-2');
  assert.equal(folderMatch.length, 1);
  assert.equal(folderMatch[0].id, 'prompt-2');
});

test('buildPromptDownloadFile and URL validators enforce strict safety', () => {
  const file = buildPromptDownloadFile({
    title: 'Frontend Component Architecture!',
    promptText: 'Line 1\nLine 2',
  });
  assert.equal(file.filename, 'frontend-component-architecture.txt');
  assert.equal(file.content, 'Line 1\nLine 2');

  assert.equal(isSafeDownloadUrl(''), true);
  assert.equal(isSafeDownloadUrl('/api/apks/download/app.apk'), true);
  assert.equal(isSafeDownloadUrl('https://example.com/app.apk'), true);
  assert.equal(isSafeDownloadUrl('javascript:alert(1)'), false);
  assert.equal(isSafeDownloadUrl('data:text/html,<script>'), false);

  assert.equal(isSafeMediaUrl('/api/media/shot-1.png'), true);
  assert.equal(isSafeMediaUrl('https://cdn.example.com/pic.webp'), true);
  assert.equal(isSafeMediaUrl('javascript:alert(1)'), false);

  assert.equal(isSafeExternalHttpUrl('https://youtube.com/watch?v=abc'), true);
  assert.equal(isSafeExternalHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeExternalHttpUrl(''), false);
});

test('pickColorForIndex, deriveAppNameFromApkFile, formatters, and parseInitialMode work', () => {
  assert.equal(pickColorForIndex(0), 'cobalt');
  assert.equal(pickColorForIndex(6), 'cobalt');
  assert.equal(pickColorForIndex(1), 'emerald');
  assert.equal(deriveAppNameFromApkFile('my_cool-app_v2.apk'), 'My Cool App V2');
  assert.equal(
    formatApkMeta({ version: '2.4.1', sizeMb: 14.8, minAndroid: 'Android 10+' }),
    'v2.4.1 · 14.8 MB · Android 10+'
  );
  assert.equal(formatPromptLength('Hello world test'), '3 words · 16 chars');
  assert.equal(parseInitialMode('?mode=prompt', ''), 'prompt');
  assert.equal(parseInitialMode('', '#prompt'), 'prompt');
  assert.equal(parseInitialMode('', '', 'prompt'), 'prompt');
});

test('formatWhatsappDigits and buildWhatsappOrderUrl generate valid wa.me links', () => {
  assert.equal(formatWhatsappDigits('01318456746'), '8801318456746');
  assert.equal(formatWhatsappDigits('+880 1318-456746'), '8801318456746');
  const url = buildWhatsappOrderUrl('01318456746', 'Pro AI Kit', 'ZINXART');
  assert.ok(url.startsWith('https://wa.me/8801318456746?text='));
  assert.ok(decodeURIComponent(url).includes('Pro AI Kit'));
});


