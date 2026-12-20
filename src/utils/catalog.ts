export type HubMode = 'apk' | 'prompt';

export type ApkCategory = 'All' | 'Utilities' | 'Media' | 'Productivity' | 'Tools' | 'Games';
export type PromptCategory = 'All' | 'Writing' | 'Coding' | 'Design' | 'Marketing';
export type RowColorTheme = 'cobalt' | 'emerald' | 'violet' | 'amber' | 'rose' | 'teal';
export type ThemePreset = 'cobalt' | 'emerald' | 'violet' | 'amber' | 'rose';
export type SurfaceMode = 'light' | 'dark';
export type MotionLevel = 'calm' | 'gentle' | 'lively';
export type SortOption = 'featured' | 'newest' | 'popular' | 'liked';

export type LanguageCode = 'en' | 'bn';

export interface SiteConfig {
  appName: string;
  footerText: string;
  defaultMode: HubMode;
  apkTabLabel: string;
  promptTabLabel: string;
  themePreset: ThemePreset;
  surfaceMode: SurfaceMode;
  motionLevel: MotionLevel;
  showSearch: boolean;
  showFilters: boolean;
  showStatsStrip: boolean;
  allowPublicApkUpload: boolean;
  premiumWhatsappNumber: string;
  premiumNoticeText: string;
  announcementEnabled: boolean;
  announcementText: string;
  announcementColor: RowColorTheme;
  announcementLinkUrl: string;
  telegramUrl: string;
  youtubeUrl: string;
  facebookUrl: string;
  whatsappSupportEnabled: boolean;
}

export interface FolderItem {
  id: string;
  name: string;
  scope: HubMode;
  colorTheme: RowColorTheme;
  description: string;
  sortOrder: number;
}

export interface ApkVersionEntry {
  version: string;
  dateLabel: string;
  sizeMb: number;
  minAndroid: string;
  notes: string;
  downloadUrl: string;
}

export interface ApkItem {
  id: string;
  name: string;
  packageName: string;
  version: string;
  sizeMb: number;
  minAndroid: string;
  category: Exclude<ApkCategory, 'All'>;
  folderId?: string;
  colorTheme: RowColorTheme;
  summary: string;
  changelog: string;
  whatsInside: string[];
  screenshots?: string[];
  versionHistory?: ApkVersionEntry[];
  guideText?: string;
  tutorialUrl?: string;
  downloadUrl: string;
  fileName: string;
  downloadsCount: number;
  likesCount: number;
  isPublished: boolean;
  isPremium?: boolean;
  isPinned?: boolean;
  sortOrder: number;
  createdAt?: number;
  updatedAtLabel?: string;
}

export interface PromptItem {
  id: string;
  title: string;
  category: Exclude<PromptCategory, 'All'>;
  folderId?: string;
  modelTarget: string;
  colorTheme: RowColorTheme;
  summary: string;
  promptText: string;
  screenshots?: string[];
  guideText?: string;
  tutorialUrl?: string;
  copiesCount: number;
  likesCount: number;
  isPublished: boolean;
  isPremium?: boolean;
  isPinned?: boolean;
  sortOrder: number;
  createdAt?: number;
  updatedAtLabel?: string;
}

export interface UserRequestItem {
  id: string;
  kind: 'apk' | 'prompt' | 'feedback';
  title: string;
  details: string;
  contact: string;
  status: 'pending' | 'done';
  createdAt: string;
}

export interface UploadQueueItem {
  localId: string;
  fileName: string;
  appName: string;
  sizeMb: number;
  progress: number;
  status: 'uploading' | 'done' | 'error';
  colorTheme: RowColorTheme;
  errorMessage?: string;
}

export const APK_CATEGORIES: ApkCategory[] = ['All', 'Utilities', 'Media', 'Productivity', 'Tools', 'Games'];
export const PROMPT_CATEGORIES: PromptCategory[] = ['All', 'Writing', 'Coding', 'Design', 'Marketing'];
export const ROW_COLOR_THEMES: RowColorTheme[] = ['cobalt', 'emerald', 'violet', 'amber', 'rose', 'teal'];
export const THEME_PRESETS: ThemePreset[] = ['cobalt', 'emerald', 'violet', 'amber', 'rose'];

export const DEFAULT_SITE_CONFIG: SiteConfig = {
  appName: 'ZINXART',
  footerText: 'ZINXART · APK & Prompt Workspace',
  defaultMode: 'apk',
  apkTabLabel: 'APK',
  promptTabLabel: 'Prompt',
  themePreset: 'violet',
  surfaceMode: 'dark',
  motionLevel: 'lively',
  showSearch: true,
  showFilters: true,
  showStatsStrip: true,
  allowPublicApkUpload: true,
  premiumWhatsappNumber: '01318456746',
  premiumNoticeText: 'এই প্রিমিয়াম প্রম্পট ও এপিকে নিতে চাইলে এই নাম্বারে মেসেজ দিন',
  announcementEnabled: true,
  announcementText: 'ZINXART-এ স্বাগতম — নতুন APK ও প্রিমিয়াম Prompt নিয়মিত আপডেট হচ্ছে!',
  announcementColor: 'violet',
  announcementLinkUrl: '',
  telegramUrl: '',
  youtubeUrl: '',
  facebookUrl: '',
  whatsappSupportEnabled: true,
};

export interface RowColorStyle {
  label: string;
  cardBg: string;
  cardBorder: string;
  iconBg: string;
  iconText: string;
  buttonBg: string;
  buttonHover: string;
  progressBar: string;
  accentDot: string;
  glowRgba: string;
  obsidianIconText: string;
  obsidianBadge: string;
  obsidianBorder: string;
}

export const ROW_COLOR_MAP: Record<RowColorTheme, RowColorStyle> = {
  cobalt: {
    label: 'Cobalt Blue',
    cardBg: 'bg-blue-50/75 dark:bg-blue-950/35',
    cardBorder: 'border-blue-200/85 dark:border-blue-800/55',
    iconBg: 'bg-gradient-to-br from-blue-500 to-blue-700 text-white',
    iconText: 'text-blue-700 dark:text-blue-300',
    buttonBg: 'bg-blue-600 text-white',
    buttonHover: 'hover:bg-blue-500',
    progressBar: 'bg-blue-500',
    accentDot: 'bg-blue-500',
    glowRgba: 'rgba(59, 130, 246, 0.24)',
    obsidianIconText: 'text-sky-400',
    obsidianBadge: 'border-sky-500/35 bg-sky-950/75 text-sky-300',
    obsidianBorder: 'border-sky-500/20',
  },
  emerald: {
    label: 'Emerald Green',
    cardBg: 'bg-emerald-50/75 dark:bg-emerald-950/35',
    cardBorder: 'border-emerald-200/85 dark:border-emerald-800/55',
    iconBg: 'bg-gradient-to-br from-emerald-500 to-emerald-700 text-white',
    iconText: 'text-emerald-700 dark:text-emerald-300',
    buttonBg: 'bg-emerald-600 text-white',
    buttonHover: 'hover:bg-emerald-500',
    progressBar: 'bg-emerald-500',
    accentDot: 'bg-emerald-500',
    glowRgba: 'rgba(16, 185, 129, 0.25)',
    obsidianIconText: 'text-emerald-400',
    obsidianBadge: 'border-emerald-500/35 bg-emerald-950/80 text-emerald-300',
    obsidianBorder: 'border-emerald-500/20',
  },
  violet: {
    label: 'Royal Violet',
    cardBg: 'bg-violet-50/75 dark:bg-violet-950/35',
    cardBorder: 'border-violet-200/85 dark:border-violet-800/55',
    iconBg: 'bg-gradient-to-br from-violet-500 to-violet-700 text-white',
    iconText: 'text-violet-700 dark:text-violet-300',
    buttonBg: 'bg-violet-600 text-white',
    buttonHover: 'hover:bg-violet-500',
    progressBar: 'bg-violet-500',
    accentDot: 'bg-violet-500',
    glowRgba: 'rgba(139, 92, 246, 0.25)',
    obsidianIconText: 'text-violet-400',
    obsidianBadge: 'border-violet-500/35 bg-violet-950/80 text-violet-300',
    obsidianBorder: 'border-violet-500/20',
  },
  amber: {
    label: 'Warm Amber',
    cardBg: 'bg-amber-50/75 dark:bg-amber-950/35',
    cardBorder: 'border-amber-200/85 dark:border-amber-800/55',
    iconBg: 'bg-gradient-to-br from-amber-500 to-amber-700 text-white',
    iconText: 'text-amber-700 dark:text-amber-300',
    buttonBg: 'bg-amber-600 text-white',
    buttonHover: 'hover:bg-amber-500',
    progressBar: 'bg-amber-500',
    accentDot: 'bg-amber-500',
    glowRgba: 'rgba(245, 158, 11, 0.24)',
    obsidianIconText: 'text-amber-400',
    obsidianBadge: 'border-amber-500/35 bg-amber-950/80 text-amber-300',
    obsidianBorder: 'border-amber-500/20',
  },
  rose: {
    label: 'Coral Rose',
    cardBg: 'bg-rose-50/75 dark:bg-rose-950/35',
    cardBorder: 'border-rose-200/85 dark:border-rose-800/55',
    iconBg: 'bg-gradient-to-br from-rose-500 to-rose-700 text-white',
    iconText: 'text-rose-700 dark:text-rose-300',
    buttonBg: 'bg-rose-600 text-white',
    buttonHover: 'hover:bg-rose-500',
    progressBar: 'bg-rose-500',
    accentDot: 'bg-rose-500',
    glowRgba: 'rgba(244, 63, 94, 0.24)',
    obsidianIconText: 'text-rose-400',
    obsidianBadge: 'border-rose-500/35 bg-rose-950/80 text-rose-300',
    obsidianBorder: 'border-rose-500/20',
  },
  teal: {
    label: 'Ocean Teal',
    cardBg: 'bg-teal-50/75 dark:bg-teal-950/35',
    cardBorder: 'border-teal-200/85 dark:border-teal-800/55',
    iconBg: 'bg-gradient-to-br from-teal-500 to-teal-700 text-white',
    iconText: 'text-teal-700 dark:text-teal-300',
    buttonBg: 'bg-teal-600 text-white',
    buttonHover: 'hover:bg-teal-500',
    progressBar: 'bg-teal-500',
    accentDot: 'bg-teal-500',
    glowRgba: 'rgba(20, 184, 166, 0.24)',
    obsidianIconText: 'text-teal-400',
    obsidianBadge: 'border-teal-500/35 bg-teal-950/80 text-teal-300',
    obsidianBorder: 'border-teal-500/20',
  },
};

export interface ThemePresetStyle {
  name: string;
  primaryBg: string;
  primaryHover: string;
  primaryText: string;
  softBg: string;
  ringColor: string;
}

export const THEME_PRESET_MAP: Record<ThemePreset, ThemePresetStyle> = {
  cobalt: {
    name: 'Cobalt',
    primaryBg: 'bg-blue-600',
    primaryHover: 'hover:bg-blue-700',
    primaryText: 'text-blue-600 dark:text-blue-400',
    softBg: 'bg-blue-50 dark:bg-blue-950/40',
    ringColor: 'focus:border-blue-600',
  },
  emerald: {
    name: 'Emerald',
    primaryBg: 'bg-emerald-600',
    primaryHover: 'hover:bg-emerald-700',
    primaryText: 'text-emerald-600 dark:text-emerald-400',
    softBg: 'bg-emerald-50 dark:bg-emerald-950/40',
    ringColor: 'focus:border-emerald-600',
  },
  violet: {
    name: 'Violet',
    primaryBg: 'bg-violet-600',
    primaryHover: 'hover:bg-violet-700',
    primaryText: 'text-violet-600 dark:text-violet-400',
    softBg: 'bg-violet-50 dark:bg-violet-950/40',
    ringColor: 'focus:border-violet-600',
  },
  amber: {
    name: 'Amber',
    primaryBg: 'bg-amber-600',
    primaryHover: 'hover:bg-amber-700',
    primaryText: 'text-amber-600 dark:text-amber-400',
    softBg: 'bg-amber-50 dark:bg-amber-950/40',
    ringColor: 'focus:border-amber-600',
  },
  rose: {
    name: 'Rose',
    primaryBg: 'bg-rose-600',
    primaryHover: 'hover:bg-rose-700',
    primaryText: 'text-rose-600 dark:text-rose-400',
    softBg: 'bg-rose-50 dark:bg-rose-950/40',
    ringColor: 'focus:border-rose-600',
  },
};

export const INITIAL_FOLDERS: FolderItem[] = [];

export const INITIAL_APK_ITEMS: ApkItem[] = [];

export const INITIAL_PROMPT_ITEMS: PromptItem[] = [];

export function filterApkItems(
  items: ApkItem[],
  query: string,
  category: ApkCategory,
  includeUnpublished = false,
  folderId = 'all',
  sortBy: SortOption = 'featured'
): ApkItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  return items
    .filter((item) => {
      if (!includeUnpublished && !item.isPublished) return false;
      if (folderId && folderId !== 'all' && (item.folderId || '') !== folderId) return false;
      const matchesCategory = category === 'All' || item.category === category;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        item.name.toLowerCase().includes(normalizedQuery) ||
        item.summary.toLowerCase().includes(normalizedQuery) ||
        item.packageName.toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery) ||
        (item.guideText || '').toLowerCase().includes(normalizedQuery) ||
        item.whatsInside.some((entry) => entry.toLowerCase().includes(normalizedQuery))
      );
    })
    .sort((a, b) => {
      if (sortBy === 'popular') {
        const diff = (b.downloadsCount ?? 0) - (a.downloadsCount ?? 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'liked') {
        const diff = (b.likesCount ?? 0) - (a.likesCount ?? 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'newest') {
        const diff = (b.createdAt ?? 0) - (a.createdAt ?? 0);
        if (diff !== 0) return diff;
      } else {
        const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
        if (pinDiff !== 0) return pinDiff;
      }
      return a.sortOrder - b.sortOrder;
    });
}

export function filterPromptItems(
  items: PromptItem[],
  query: string,
  category: PromptCategory,
  includeUnpublished = false,
  folderId = 'all',
  sortBy: SortOption = 'featured'
): PromptItem[] {
  const normalizedQuery = query.trim().toLowerCase();
  return items
    .filter((item) => {
      if (!includeUnpublished && !item.isPublished) return false;
      if (folderId && folderId !== 'all' && (item.folderId || '') !== folderId) return false;
      const matchesCategory = category === 'All' || item.category === category;
      if (!matchesCategory) return false;
      if (!normalizedQuery) return true;
      return (
        item.title.toLowerCase().includes(normalizedQuery) ||
        item.summary.toLowerCase().includes(normalizedQuery) ||
        item.promptText.toLowerCase().includes(normalizedQuery) ||
        (item.guideText || '').toLowerCase().includes(normalizedQuery) ||
        item.category.toLowerCase().includes(normalizedQuery)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'popular') {
        const diff = (b.copiesCount ?? 0) - (a.copiesCount ?? 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'liked') {
        const diff = (b.likesCount ?? 0) - (a.likesCount ?? 0);
        if (diff !== 0) return diff;
      } else if (sortBy === 'newest') {
        const diff = (b.createdAt ?? 0) - (a.createdAt ?? 0);
        if (diff !== 0) return diff;
      } else {
        const pinDiff = Number(Boolean(b.isPinned)) - Number(Boolean(a.isPinned));
        if (pinDiff !== 0) return pinDiff;
      }
      return a.sortOrder - b.sortOrder;
    });
}

export function buildPromptDownloadFile(prompt: Pick<PromptItem, 'title' | 'promptText'>): {
  filename: string;
  content: string;
} {
  const slug = prompt.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return {
    filename: `${slug || 'prompt'}.txt`,
    content: prompt.promptText,
  };
}

export function pickColorForIndex(index: number): RowColorTheme {
  return ROW_COLOR_THEMES[Math.abs(index) % ROW_COLOR_THEMES.length];
}

export function deriveAppNameFromApkFile(fileName: string): string {
  const base = fileName.replace(/\.apk$/i, '').replace(/[_-]+/g, ' ').trim();
  if (!base) return 'Android App';
  return base
    .split(/\s+/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
    .slice(0, 60);
}

export function formatApkMeta(item: Pick<ApkItem, 'version' | 'sizeMb' | 'minAndroid'>): string {
  return `v${item.version} · ${item.sizeMb.toFixed(1)} MB · ${item.minAndroid}`;
}

export function formatPromptLength(promptText: string): string {
  const trimmed = promptText.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  return `${words} words · ${trimmed.length} chars`;
}

export function parseInitialMode(search: string, hash: string, fallback: HubMode = 'apk'): HubMode {
  const params = new URLSearchParams(search);
  const modeParam = params.get('mode')?.toLowerCase();
  if (modeParam === 'prompt') return 'prompt';
  if (modeParam === 'apk') return 'apk';
  if (hash.toLowerCase().includes('prompt')) return 'prompt';
  return fallback;
}

export function isSafeDownloadUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/api/apks/download/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeExternalHttpUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeMediaUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/api/media/') || trimmed.startsWith('/assets/')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function formatWhatsappDigits(rawPhone: string): string {
  const digits = rawPhone.replace(/\D/g, '');
  if (!digits) return '8801318456746';
  if (digits.length === 11 && digits.startsWith('01')) {
    return `88${digits}`;
  }
  if (digits.length === 10 && digits.startsWith('1')) {
    return `880${digits}`;
  }
  return digits;
}

export function buildWhatsappOrderUrl(
  rawPhone: string,
  itemTitle?: string,
  brandName = 'ZINXART'
): string {
  const intlDigits = formatWhatsappDigits(rawPhone);
  const text = itemTitle
    ? `Hello ${brandName}, I want to get this Premium item: "${itemTitle}".`
    : `Hello ${brandName}, I want to get Premium APK & Prompt access.`;
  return `https://wa.me/${intlDigits}?text=${encodeURIComponent(text)}`;
}
