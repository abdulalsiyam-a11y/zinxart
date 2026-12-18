import fs from 'node:fs';
import path from 'node:path';
import {
  APK_CATEGORIES,
  ApkCategory,
  ApkItem,
  DEFAULT_SITE_CONFIG,
  FolderItem,
  PROMPT_CATEGORIES,
  PromptCategory,
  PromptItem,
  ROW_COLOR_THEMES,
  RowColorTheme,
  SiteConfig,
  THEME_PRESETS,
  UserRequestItem,
  isSafeDownloadUrl,
  isSafeExternalHttpUrl,
  isSafeMediaUrl,
} from '../src/utils/catalog';

export interface WorkspaceState {
  config: SiteConfig;
  folders: FolderItem[];
  apks: ApkItem[];
  prompts: PromptItem[];
  requests: UserRequestItem[];
}

const DEFAULT_WORKSPACE_FILE = path.resolve(process.cwd(), 'server', 'data', 'workspace.json');

const VALID_APK_CATEGORIES = new Set<Exclude<ApkCategory, 'All'>>(
  APK_CATEGORIES.filter((c): c is Exclude<ApkCategory, 'All'> => c !== 'All')
);
const VALID_PROMPT_CATEGORIES = new Set<Exclude<PromptCategory, 'All'>>(
  PROMPT_CATEGORIES.filter((c): c is Exclude<PromptCategory, 'All'> => c !== 'All')
);
const VALID_ROW_COLORS = new Set<RowColorTheme>(ROW_COLOR_THEMES);
const VALID_THEME_PRESETS = new Set(THEME_PRESETS);

function sanitizeId(raw: unknown, prefix: string): string {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
    if (cleaned.length >= 1) return cleaned;
  }
  return `${prefix}-${Date.now()}`;
}

function sanitizeColorTheme(raw: unknown): RowColorTheme {
  if (typeof raw === 'string' && VALID_ROW_COLORS.has(raw as RowColorTheme)) {
    return raw as RowColorTheme;
  }
  return 'cobalt';
}

function sanitizeOptionalHttpUrl(raw: unknown, fallback: string, maxLen = 320): string {
  if (typeof raw !== 'string') return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return isSafeExternalHttpUrl(trimmed) ? trimmed.slice(0, maxLen) : fallback;
}

function sanitizeScreenshots(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const entry of raw) {
    if (typeof entry !== 'string') continue;
    const trimmed = entry.trim().slice(0, 500);
    if (!trimmed || !isSafeMediaUrl(trimmed) || seen.has(trimmed)) continue;
    seen.add(trimmed);
    result.push(trimmed);
    if (result.length >= 4) break;
  }
  return result;
}

export function sanitizeSiteConfig(raw: Partial<SiteConfig> | undefined, fallback: SiteConfig): SiteConfig {
  const src = raw || {};
  return {
    appName:
      typeof src.appName === 'string' && src.appName.trim()
        ? src.appName.trim().slice(0, 60)
        : fallback.appName,
    footerText:
      typeof src.footerText === 'string'
        ? src.footerText.trim().slice(0, 160)
        : fallback.footerText,
    defaultMode: src.defaultMode === 'prompt' ? 'prompt' : src.defaultMode === 'apk' ? 'apk' : fallback.defaultMode,
    apkTabLabel:
      typeof src.apkTabLabel === 'string' && src.apkTabLabel.trim()
        ? src.apkTabLabel.trim().slice(0, 24)
        : fallback.apkTabLabel,
    promptTabLabel:
      typeof src.promptTabLabel === 'string' && src.promptTabLabel.trim()
        ? src.promptTabLabel.trim().slice(0, 24)
        : fallback.promptTabLabel,
    themePreset:
      typeof src.themePreset === 'string' && VALID_THEME_PRESETS.has(src.themePreset)
        ? src.themePreset
        : fallback.themePreset,
    surfaceMode: src.surfaceMode === 'light' ? 'light' : src.surfaceMode === 'dark' ? 'dark' : fallback.surfaceMode,
    motionLevel:
      src.motionLevel === 'calm' || src.motionLevel === 'gentle' || src.motionLevel === 'lively'
        ? src.motionLevel
        : fallback.motionLevel,
    showSearch: typeof src.showSearch === 'boolean' ? src.showSearch : fallback.showSearch,
    showFilters: typeof src.showFilters === 'boolean' ? src.showFilters : fallback.showFilters,
    showStatsStrip: typeof src.showStatsStrip === 'boolean' ? src.showStatsStrip : fallback.showStatsStrip,
    allowPublicApkUpload:
      typeof src.allowPublicApkUpload === 'boolean'
        ? src.allowPublicApkUpload
        : fallback.allowPublicApkUpload,
    premiumWhatsappNumber:
      typeof src.premiumWhatsappNumber === 'string' && src.premiumWhatsappNumber.trim()
        ? src.premiumWhatsappNumber.trim().slice(0, 32)
        : fallback.premiumWhatsappNumber,
    premiumNoticeText:
      typeof src.premiumNoticeText === 'string' && src.premiumNoticeText.trim()
        ? src.premiumNoticeText.trim().slice(0, 240)
        : fallback.premiumNoticeText,
    announcementEnabled:
      typeof src.announcementEnabled === 'boolean'
        ? src.announcementEnabled
        : fallback.announcementEnabled,
    announcementText:
      typeof src.announcementText === 'string'
        ? src.announcementText.trim().slice(0, 280)
        : fallback.announcementText,
    announcementColor: src.announcementColor
      ? sanitizeColorTheme(src.announcementColor)
      : fallback.announcementColor,
    announcementLinkUrl: sanitizeOptionalHttpUrl(src.announcementLinkUrl, fallback.announcementLinkUrl),
    telegramUrl: sanitizeOptionalHttpUrl(src.telegramUrl, fallback.telegramUrl),
    youtubeUrl: sanitizeOptionalHttpUrl(src.youtubeUrl, fallback.youtubeUrl),
    facebookUrl: sanitizeOptionalHttpUrl(src.facebookUrl, fallback.facebookUrl),
    whatsappSupportEnabled:
      typeof src.whatsappSupportEnabled === 'boolean'
        ? src.whatsappSupportEnabled
        : fallback.whatsappSupportEnabled,
  };
}

export function sanitizeFolder(raw: Partial<FolderItem>): FolderItem | null {
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : '';
  if (!name) return null;
  return {
    id: sanitizeId(raw.id, 'folder'),
    name,
    scope: raw.scope === 'apk' ? 'apk' : 'prompt',
    colorTheme: sanitizeColorTheme(raw.colorTheme),
    description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 200) : '',
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
  };
}

export function sanitizeApk(raw: Partial<ApkItem>): ApkItem | null {
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : '';
  const summary = typeof raw.summary === 'string' ? raw.summary.trim().slice(0, 300) : '';
  if (!name || !summary) return null;

  const downloadUrl = typeof raw.downloadUrl === 'string' ? raw.downloadUrl.trim().slice(0, 500) : '';
  if (!isSafeDownloadUrl(downloadUrl)) return null;

  const cat =
    typeof raw.category === 'string' && VALID_APK_CATEGORIES.has(raw.category as Exclude<ApkCategory, 'All'>)
      ? (raw.category as Exclude<ApkCategory, 'All'>)
      : 'Utilities';

  const whatsInside = Array.isArray(raw.whatsInside)
    ? raw.whatsInside
        .map((line) => (typeof line === 'string' ? line.trim().slice(0, 160) : ''))
        .filter(Boolean)
        .slice(0, 12)
    : [];

  const pkg =
    typeof raw.packageName === 'string'
      ? raw.packageName.trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 120)
      : '';

  const tutorialRaw = typeof raw.tutorialUrl === 'string' ? raw.tutorialUrl.trim().slice(0, 500) : '';
  const tutorialUrl = tutorialRaw && isSafeExternalHttpUrl(tutorialRaw) ? tutorialRaw : '';

  return {
    id: sanitizeId(raw.id, 'apk'),
    name,
    packageName: pkg.length >= 3 ? pkg : 'app.zinxart.custom',
    version:
      typeof raw.version === 'string' && raw.version.trim()
        ? raw.version.trim().slice(0, 32)
        : '1.0.0',
    sizeMb: Math.max(0.01, Math.min(2048, Number(raw.sizeMb) || 1)),
    minAndroid:
      typeof raw.minAndroid === 'string' && raw.minAndroid.trim()
        ? raw.minAndroid.trim().slice(0, 40)
        : 'Android 10+',
    category: cat,
    folderId: typeof raw.folderId === 'string' ? raw.folderId.trim().slice(0, 128) : '',
    colorTheme: sanitizeColorTheme(raw.colorTheme),
    summary,
    changelog: typeof raw.changelog === 'string' ? raw.changelog.trim().slice(0, 1000) : '',
    whatsInside,
    screenshots: sanitizeScreenshots(raw.screenshots),
    guideText: typeof raw.guideText === 'string' ? raw.guideText.trim().slice(0, 1500) : '',
    tutorialUrl,
    downloadUrl,
    fileName:
      typeof raw.fileName === 'string' && raw.fileName.trim()
        ? raw.fileName.trim().slice(0, 160)
        : `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'package'}.apk`,
    downloadsCount: Math.max(0, Math.floor(Number(raw.downloadsCount) || 0)),
    likesCount: Math.max(0, Math.floor(Number(raw.likesCount) || 0)),
    isPublished: typeof raw.isPublished === 'boolean' ? raw.isPublished : true,
    isPremium: typeof raw.isPremium === 'boolean' ? raw.isPremium : false,
    isPinned: typeof raw.isPinned === 'boolean' ? raw.isPinned : false,
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
    createdAt:
      Number.isFinite(Number(raw.createdAt)) && Number(raw.createdAt) > 0
        ? Number(raw.createdAt)
        : Date.now(),
    updatedAtLabel:
      typeof raw.updatedAtLabel === 'string' && raw.updatedAtLabel.trim()
        ? raw.updatedAtLabel.trim().slice(0, 32)
        : 'Updated',
  };
}

export function sanitizePrompt(raw: Partial<PromptItem>): PromptItem | null {
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 100) : '';
  const summary = typeof raw.summary === 'string' ? raw.summary.trim().slice(0, 300) : '';
  const promptText = typeof raw.promptText === 'string' ? raw.promptText.trim().slice(0, 12000) : '';
  if (!title || !summary || !promptText) return null;

  const cat =
    typeof raw.category === 'string' && VALID_PROMPT_CATEGORIES.has(raw.category as Exclude<PromptCategory, 'All'>)
      ? (raw.category as Exclude<PromptCategory, 'All'>)
      : 'Coding';

  const tutorialRaw = typeof raw.tutorialUrl === 'string' ? raw.tutorialUrl.trim().slice(0, 500) : '';
  const tutorialUrl = tutorialRaw && isSafeExternalHttpUrl(tutorialRaw) ? tutorialRaw : '';

  return {
    id: sanitizeId(raw.id, 'prompt'),
    title,
    category: cat,
    folderId: typeof raw.folderId === 'string' ? raw.folderId.trim().slice(0, 128) : '',
    modelTarget:
      typeof raw.modelTarget === 'string' && raw.modelTarget.trim()
        ? raw.modelTarget.trim().slice(0, 40)
        : 'General LLM',
    colorTheme: sanitizeColorTheme(raw.colorTheme),
    summary,
    promptText,
    screenshots: sanitizeScreenshots(raw.screenshots),
    guideText: typeof raw.guideText === 'string' ? raw.guideText.trim().slice(0, 1500) : '',
    tutorialUrl,
    copiesCount: Math.max(0, Math.floor(Number(raw.copiesCount) || 0)),
    likesCount: Math.max(0, Math.floor(Number(raw.likesCount) || 0)),
    isPublished: typeof raw.isPublished === 'boolean' ? raw.isPublished : true,
    isPremium: typeof raw.isPremium === 'boolean' ? raw.isPremium : false,
    isPinned: typeof raw.isPinned === 'boolean' ? raw.isPinned : false,
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
    createdAt:
      Number.isFinite(Number(raw.createdAt)) && Number(raw.createdAt) > 0
        ? Number(raw.createdAt)
        : Date.now(),
    updatedAtLabel:
      typeof raw.updatedAtLabel === 'string' && raw.updatedAtLabel.trim()
        ? raw.updatedAtLabel.trim().slice(0, 32)
        : 'Updated',
  };
}

export function sanitizeUserRequest(raw: Partial<UserRequestItem>): UserRequestItem | null {
  const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 100) : '';
  const details = typeof raw.details === 'string' ? raw.details.trim().slice(0, 800) : '';
  if (!title || !details) return null;

  const kind: UserRequestItem['kind'] =
    raw.kind === 'apk' || raw.kind === 'prompt' || raw.kind === 'feedback' ? raw.kind : 'apk';

  return {
    id: sanitizeId(raw.id, 'req'),
    kind,
    title,
    details,
    contact: typeof raw.contact === 'string' ? raw.contact.trim().slice(0, 80) : '',
    status: raw.status === 'done' ? 'done' : 'pending',
    createdAt:
      typeof raw.createdAt === 'string' && raw.createdAt.trim()
        ? raw.createdAt.trim().slice(0, 40)
        : new Date().toISOString(),
  };
}

export class WorkspaceStore {
  private readonly filePath: string;
  private state: WorkspaceState;

  constructor(filePath: string = DEFAULT_WORKSPACE_FILE) {
    this.filePath = filePath;
    this.state = this.loadFromDisk();
  }

  private loadFromDisk(): WorkspaceState {
    try {
      if (!fs.existsSync(this.filePath)) {
        return {
          config: { ...DEFAULT_SITE_CONFIG },
          folders: [],
          apks: [],
          prompts: [],
          requests: [],
        };
      }
      const raw = fs.readFileSync(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as Partial<WorkspaceState>;
      const folders = Array.isArray(parsed.folders)
        ? parsed.folders.map((f) => sanitizeFolder(f)).filter((f): f is FolderItem => f !== null)
        : [];
      const apks = Array.isArray(parsed.apks)
        ? parsed.apks.map((a) => sanitizeApk(a)).filter((a): a is ApkItem => a !== null)
        : [];
      const prompts = Array.isArray(parsed.prompts)
        ? parsed.prompts.map((p) => sanitizePrompt(p)).filter((p): p is PromptItem => p !== null)
        : [];
      const requests = Array.isArray(parsed.requests)
        ? parsed.requests
            .map((r) => sanitizeUserRequest(r))
            .filter((r): r is UserRequestItem => r !== null)
        : [];

      return {
        config: sanitizeSiteConfig(parsed.config, DEFAULT_SITE_CONFIG),
        folders,
        apks,
        prompts,
        requests,
      };
    } catch {
      return {
        config: { ...DEFAULT_SITE_CONFIG },
        folders: [],
        apks: [],
        prompts: [],
        requests: [],
      };
    }
  }

  private saveToDisk(): void {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.state, null, 2), 'utf8');
  }

  getConfig(): SiteConfig {
    return this.state.config;
  }

  getPublicWorkspace(): WorkspaceState {
    return {
      config: this.state.config,
      folders: this.state.folders,
      apks: this.state.apks
        .filter((a) => a.isPublished)
        .map((a) => (a.isPremium ? { ...a, downloadUrl: '' } : a)),
      prompts: this.state.prompts
        .filter((p) => p.isPublished)
        .map((p) =>
          p.isPremium
            ? { ...p, promptText: 'Premium content locked. Contact on WhatsApp to unlock.' }
            : p
        ),
      requests: [],
    };
  }

  getAdminWorkspace(): WorkspaceState {
    return {
      config: this.state.config,
      folders: this.state.folders,
      apks: this.state.apks,
      prompts: this.state.prompts,
      requests: this.state.requests,
    };
  }

  updateConfig(next: Partial<SiteConfig>): SiteConfig {
    this.state.config = sanitizeSiteConfig(next, this.state.config);
    this.saveToDisk();
    return this.state.config;
  }

  upsertFolder(raw: Partial<FolderItem>): FolderItem | null {
    const clean = sanitizeFolder(raw);
    if (!clean) return null;
    const exists = this.state.folders.some((f) => f.id === clean.id);
    this.state.folders = exists
      ? this.state.folders.map((f) => (f.id === clean.id ? clean : f))
      : [...this.state.folders, clean];
    this.saveToDisk();
    return clean;
  }

  deleteFolder(id: string): boolean {
    const before = this.state.folders.length;
    this.state.folders = this.state.folders.filter((f) => f.id !== id);
    if (this.state.folders.length === before) return false;
    this.state.apks = this.state.apks.map((a) =>
      a.folderId === id ? { ...a, folderId: '' } : a
    );
    this.state.prompts = this.state.prompts.map((p) =>
      p.folderId === id ? { ...p, folderId: '' } : p
    );
    this.saveToDisk();
    return true;
  }

  upsertApk(raw: Partial<ApkItem>): ApkItem | null {
    const clean = sanitizeApk(raw);
    if (!clean) return null;
    const existing = this.state.apks.find((a) => a.id === clean.id);
    const merged: ApkItem = existing && !raw.createdAt ? { ...clean, createdAt: existing.createdAt } : clean;
    this.state.apks = existing
      ? this.state.apks.map((a) => (a.id === merged.id ? merged : a))
      : [merged, ...this.state.apks];
    this.saveToDisk();
    return merged;
  }

  deleteApk(id: string): ApkItem | null {
    const target = this.state.apks.find((a) => a.id === id) || null;
    if (!target) return null;
    this.state.apks = this.state.apks.filter((a) => a.id !== id);
    this.saveToDisk();
    return target;
  }

  incrementApkDownload(id: string): ApkItem | null {
    let updated: ApkItem | null = null;
    this.state.apks = this.state.apks.map((a) => {
      if (a.id !== id) return a;
      updated = { ...a, downloadsCount: a.downloadsCount + 1 };
      return updated;
    });
    if (updated) this.saveToDisk();
    return updated;
  }

  adjustApkLikes(id: string, delta: 1 | -1): ApkItem | null {
    let updated: ApkItem | null = null;
    this.state.apks = this.state.apks.map((a) => {
      if (a.id !== id) return a;
      updated = { ...a, likesCount: Math.max(0, a.likesCount + delta) };
      return updated;
    });
    if (updated) this.saveToDisk();
    return updated;
  }

  upsertPrompt(raw: Partial<PromptItem>): PromptItem | null {
    const clean = sanitizePrompt(raw);
    if (!clean) return null;
    const existing = this.state.prompts.find((p) => p.id === clean.id);
    const merged: PromptItem = existing && !raw.createdAt ? { ...clean, createdAt: existing.createdAt } : clean;
    this.state.prompts = existing
      ? this.state.prompts.map((p) => (p.id === merged.id ? merged : p))
      : [merged, ...this.state.prompts];
    this.saveToDisk();
    return merged;
  }

  incrementPromptCopy(id: string): PromptItem | null {
    let updated: PromptItem | null = null;
    this.state.prompts = this.state.prompts.map((p) => {
      if (p.id !== id) return p;
      updated = { ...p, copiesCount: p.copiesCount + 1 };
      return updated;
    });
    if (updated) this.saveToDisk();
    return updated;
  }

  adjustPromptLikes(id: string, delta: 1 | -1): PromptItem | null {
    let updated: PromptItem | null = null;
    this.state.prompts = this.state.prompts.map((p) => {
      if (p.id !== id) return p;
      updated = { ...p, likesCount: Math.max(0, p.likesCount + delta) };
      return updated;
    });
    if (updated) this.saveToDisk();
    return updated;
  }

  deletePrompt(id: string): PromptItem | null {
    const target = this.state.prompts.find((p) => p.id === id) || null;
    if (!target) return null;
    this.state.prompts = this.state.prompts.filter((p) => p.id !== id);
    this.saveToDisk();
    return target;
  }

  addRequest(raw: Partial<UserRequestItem>): UserRequestItem | null {
    const clean = sanitizeUserRequest({
      ...raw,
      id: `req-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    });
    if (!clean) return null;
    this.state.requests = [clean, ...this.state.requests].slice(0, 200);
    this.saveToDisk();
    return clean;
  }

  updateRequestStatus(id: string, status: 'pending' | 'done'): UserRequestItem | null {
    let updated: UserRequestItem | null = null;
    this.state.requests = this.state.requests.map((r) => {
      if (r.id !== id) return r;
      updated = { ...r, status };
      return updated;
    });
    if (updated) this.saveToDisk();
    return updated;
  }

  deleteRequest(id: string): boolean {
    const before = this.state.requests.length;
    this.state.requests = this.state.requests.filter((r) => r.id !== id);
    if (this.state.requests.length === before) return false;
    this.saveToDisk();
    return true;
  }

  getReferencedMediaUrls(): Set<string> {
    const refs = new Set<string>();
    for (const apk of this.state.apks) {
      for (const url of apk.screenshots || []) refs.add(url);
    }
    for (const prompt of this.state.prompts) {
      for (const url of prompt.screenshots || []) refs.add(url);
    }
    return refs;
  }

  clearTarget(
    target: 'apks' | 'prompts' | 'folders' | 'requests' | 'all'
  ): { deletedApks: ApkItem[]; deletedPrompts: PromptItem[] } {
    const deletedApks: ApkItem[] =
      target === 'apks' || target === 'all' ? [...this.state.apks] : [];
    const deletedPrompts: PromptItem[] =
      target === 'prompts' || target === 'all' ? [...this.state.prompts] : [];

    if (target === 'apks' || target === 'all') {
      this.state.apks = [];
    }
    if (target === 'prompts' || target === 'all') {
      this.state.prompts = [];
    }
    if (target === 'folders' || target === 'all') {
      this.state.folders = [];
      this.state.apks = this.state.apks.map((a) => ({ ...a, folderId: '' }));
      this.state.prompts = this.state.prompts.map((p) => ({ ...p, folderId: '' }));
    }
    if (target === 'requests' || target === 'all') {
      this.state.requests = [];
    }
    this.saveToDisk();
    return { deletedApks, deletedPrompts };
  }
}

export const workspaceStore = new WorkspaceStore();
