import { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, db, handleFirestoreError } from '../firebase';
import {
  APK_CATEGORIES,
  ApkCategory,
  ApkItem,
  ApkVersionEntry,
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
} from '../utils/catalog';

const BOOTSTRAPPED_ADMIN_EMAIL = 'abdulalsiyam@gmail.com';
const PREMIUM_PROMPT_MASK = 'Premium content locked. Contact on WhatsApp to unlock.';

const VALID_APK_CATEGORIES = new Set<Exclude<ApkCategory, 'All'>>(
  APK_CATEGORIES.filter((c): c is Exclude<ApkCategory, 'All'> => c !== 'All')
);
const VALID_PROMPT_CATEGORIES = new Set<Exclude<PromptCategory, 'All'>>(
  PROMPT_CATEGORIES.filter((c): c is Exclude<PromptCategory, 'All'> => c !== 'All')
);
const VALID_ROW_COLORS = new Set<RowColorTheme>(ROW_COLOR_THEMES);
const VALID_THEME_PRESETS = new Set(THEME_PRESETS);

function sanitizeFirestoreId(raw: string | undefined | null, prefix: string): string {
  if (typeof raw === 'string') {
    const cleaned = raw.trim().replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 96);
    if (cleaned.length >= 1) return cleaned;
  }
  return `${prefix}-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
}

function sanitizeColorTheme(raw: unknown, fallback: RowColorTheme = 'cobalt'): RowColorTheme {
  if (typeof raw === 'string' && VALID_ROW_COLORS.has(raw as RowColorTheme)) {
    return raw as RowColorTheme;
  }
  return fallback;
}

function sanitizeOptionalHttpUrl(raw: unknown, maxLen = 320): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  return isSafeExternalHttpUrl(trimmed) ? trimmed.slice(0, maxLen) : '';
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

function sanitizeVersionHistory(raw: unknown, maskDownloadUrls = false): ApkVersionEntry[] {
  if (!Array.isArray(raw)) return [];
  const result: ApkVersionEntry[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== 'object') continue;
    const obj = entry as Record<string, unknown>;
    const version = typeof obj.version === 'string' ? obj.version.trim().slice(0, 32) : '';
    if (!version) continue;
    let rawUrl = typeof obj.downloadUrl === 'string' ? obj.downloadUrl.trim().slice(0, 500) : '';
    if (rawUrl && !rawUrl.startsWith('/') && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawUrl)) {
      rawUrl = `https://${rawUrl}`;
    }
    const safeUrl = !maskDownloadUrls && isSafeDownloadUrl(rawUrl) ? rawUrl : '';
    const sizeNum = Number(obj.sizeMb);
    const sizeMb = Number.isFinite(sizeNum) ? Math.max(0, Math.min(2048, sizeNum)) : 0;
    result.push({
      version,
      dateLabel: typeof obj.dateLabel === 'string' ? obj.dateLabel.trim().slice(0, 32) : '',
      sizeMb,
      minAndroid: typeof obj.minAndroid === 'string' ? obj.minAndroid.trim().slice(0, 40) : '',
      notes: typeof obj.notes === 'string' ? obj.notes.trim().slice(0, 600) : '',
      downloadUrl: safeUrl,
    });
    if (result.length >= 10) break;
  }
  return result;
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as { toMillis: () => number }).toMillis === 'function') {
    return (val as { toMillis: () => number }).toMillis();
  }
  return Date.now();
}

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) return val.toDate().toISOString();
  if (typeof val === 'string' && val.trim()) return val;
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  return new Date().toISOString();
}

export function normalizeSiteConfig(raw: Record<string, unknown> | undefined): SiteConfig {
  const src = raw || {};
  return {
    appName:
      typeof src.appName === 'string' && src.appName.trim()
        ? src.appName.trim().slice(0, 60)
        : DEFAULT_SITE_CONFIG.appName,
    footerText:
      typeof src.footerText === 'string'
        ? src.footerText.trim().slice(0, 160)
        : DEFAULT_SITE_CONFIG.footerText,
    defaultMode:
      src.defaultMode === 'prompt' ? 'prompt' : src.defaultMode === 'apk' ? 'apk' : DEFAULT_SITE_CONFIG.defaultMode,
    apkTabLabel:
      typeof src.apkTabLabel === 'string' && src.apkTabLabel.trim()
        ? src.apkTabLabel.trim().slice(0, 24)
        : DEFAULT_SITE_CONFIG.apkTabLabel,
    promptTabLabel:
      typeof src.promptTabLabel === 'string' && src.promptTabLabel.trim()
        ? src.promptTabLabel.trim().slice(0, 24)
        : DEFAULT_SITE_CONFIG.promptTabLabel,
    themePreset:
      typeof src.themePreset === 'string' && VALID_THEME_PRESETS.has(src.themePreset as SiteConfig['themePreset'])
        ? (src.themePreset as SiteConfig['themePreset'])
        : DEFAULT_SITE_CONFIG.themePreset,
    surfaceMode:
      src.surfaceMode === 'light' ? 'light' : src.surfaceMode === 'dark' ? 'dark' : DEFAULT_SITE_CONFIG.surfaceMode,
    motionLevel:
      src.motionLevel === 'calm' || src.motionLevel === 'gentle' || src.motionLevel === 'lively'
        ? src.motionLevel
        : DEFAULT_SITE_CONFIG.motionLevel,
    showSearch: typeof src.showSearch === 'boolean' ? src.showSearch : DEFAULT_SITE_CONFIG.showSearch,
    showFilters: typeof src.showFilters === 'boolean' ? src.showFilters : DEFAULT_SITE_CONFIG.showFilters,
    showStatsStrip:
      typeof src.showStatsStrip === 'boolean' ? src.showStatsStrip : DEFAULT_SITE_CONFIG.showStatsStrip,
    allowPublicApkUpload:
      typeof src.allowPublicApkUpload === 'boolean'
        ? src.allowPublicApkUpload
        : DEFAULT_SITE_CONFIG.allowPublicApkUpload,
    premiumWhatsappNumber:
      typeof src.premiumWhatsappNumber === 'string' && src.premiumWhatsappNumber.trim()
        ? src.premiumWhatsappNumber.trim().slice(0, 32)
        : DEFAULT_SITE_CONFIG.premiumWhatsappNumber,
    premiumNoticeText:
      typeof src.premiumNoticeText === 'string' && src.premiumNoticeText.trim()
        ? src.premiumNoticeText.trim().slice(0, 240)
        : DEFAULT_SITE_CONFIG.premiumNoticeText,
    announcementEnabled:
      typeof src.announcementEnabled === 'boolean'
        ? src.announcementEnabled
        : DEFAULT_SITE_CONFIG.announcementEnabled,
    announcementText:
      typeof src.announcementText === 'string'
        ? src.announcementText.trim().slice(0, 280)
        : DEFAULT_SITE_CONFIG.announcementText,
    announcementColor: src.announcementColor
      ? sanitizeColorTheme(src.announcementColor, DEFAULT_SITE_CONFIG.announcementColor)
      : DEFAULT_SITE_CONFIG.announcementColor,
    announcementLinkUrl: sanitizeOptionalHttpUrl(src.announcementLinkUrl, 320),
    telegramUrl: sanitizeOptionalHttpUrl(src.telegramUrl, 320),
    youtubeUrl: sanitizeOptionalHttpUrl(src.youtubeUrl, 320),
    facebookUrl: sanitizeOptionalHttpUrl(src.facebookUrl, 320),
    whatsappSupportEnabled:
      typeof src.whatsappSupportEnabled === 'boolean'
        ? src.whatsappSupportEnabled
        : DEFAULT_SITE_CONFIG.whatsappSupportEnabled,
  };
}

function docToFolder(id: string, raw: Record<string, unknown>): FolderItem {
  return {
    id,
    name: typeof raw.name === 'string' ? raw.name.trim().slice(0, 60) : 'Folder',
    scope: raw.scope === 'apk' ? 'apk' : 'prompt',
    colorTheme: sanitizeColorTheme(raw.colorTheme),
    description: typeof raw.description === 'string' ? raw.description.trim().slice(0, 200) : '',
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
  };
}

function docToApk(id: string, raw: Record<string, unknown>): ApkItem {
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

  return {
    id,
    name: typeof raw.name === 'string' ? raw.name.trim().slice(0, 80) : 'Untitled APK',
    packageName:
      typeof raw.packageName === 'string' && raw.packageName.trim().length >= 3
        ? raw.packageName.trim().slice(0, 120)
        : 'app.zinxart.custom',
    version: typeof raw.version === 'string' && raw.version.trim() ? raw.version.trim().slice(0, 32) : '1.0.0',
    sizeMb: Math.max(0.01, Math.min(2048, Number(raw.sizeMb) || 1)),
    minAndroid:
      typeof raw.minAndroid === 'string' && raw.minAndroid.trim()
        ? raw.minAndroid.trim().slice(0, 40)
        : 'Android 10+',
    category: cat,
    folderId: typeof raw.folderId === 'string' ? raw.folderId.trim().slice(0, 128) : '',
    colorTheme: sanitizeColorTheme(raw.colorTheme),
    summary: typeof raw.summary === 'string' ? raw.summary.trim().slice(0, 300) : '',
    changelog: typeof raw.changelog === 'string' ? raw.changelog.trim().slice(0, 1000) : '',
    whatsInside,
    screenshots: sanitizeScreenshots(raw.screenshots),
    versionHistory: sanitizeVersionHistory(raw.versionHistory, Boolean(raw.isPremium)),
    guideText: typeof raw.guideText === 'string' ? raw.guideText.trim().slice(0, 1500) : '',
    tutorialUrl: sanitizeOptionalHttpUrl(raw.tutorialUrl, 500),
    downloadUrl: typeof raw.downloadUrl === 'string' ? raw.downloadUrl.trim().slice(0, 500) : '',
    fileName: typeof raw.fileName === 'string' ? raw.fileName.trim().slice(0, 160) : '',
    downloadsCount: Math.max(0, Math.floor(Number(raw.downloadsCount) || 0)),
    likesCount: Math.max(0, Math.floor(Number(raw.likesCount) || 0)),
    isPublished: typeof raw.isPublished === 'boolean' ? raw.isPublished : true,
    isPremium: typeof raw.isPremium === 'boolean' ? raw.isPremium : false,
    isPinned: typeof raw.isPinned === 'boolean' ? raw.isPinned : false,
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
    createdAt: timestampToMs(raw.createdAt),
    updatedAtLabel:
      typeof raw.updatedAtLabel === 'string' && raw.updatedAtLabel.trim()
        ? raw.updatedAtLabel.trim().slice(0, 32)
        : 'Updated',
  };
}

function docToPrompt(id: string, raw: Record<string, unknown>): PromptItem {
  const cat =
    typeof raw.category === 'string' && VALID_PROMPT_CATEGORIES.has(raw.category as Exclude<PromptCategory, 'All'>)
      ? (raw.category as Exclude<PromptCategory, 'All'>)
      : 'Coding';

  return {
    id,
    title: typeof raw.title === 'string' ? raw.title.trim().slice(0, 100) : 'Untitled Prompt',
    category: cat,
    folderId: typeof raw.folderId === 'string' ? raw.folderId.trim().slice(0, 128) : '',
    modelTarget:
      typeof raw.modelTarget === 'string' && raw.modelTarget.trim()
        ? raw.modelTarget.trim().slice(0, 40)
        : 'General LLM',
    colorTheme: sanitizeColorTheme(raw.colorTheme, 'emerald'),
    summary: typeof raw.summary === 'string' ? raw.summary.trim().slice(0, 300) : '',
    promptText: typeof raw.promptText === 'string' ? raw.promptText.trim().slice(0, 12000) : PREMIUM_PROMPT_MASK,
    screenshots: sanitizeScreenshots(raw.screenshots),
    guideText: typeof raw.guideText === 'string' ? raw.guideText.trim().slice(0, 1500) : '',
    tutorialUrl: sanitizeOptionalHttpUrl(raw.tutorialUrl, 500),
    copiesCount: Math.max(0, Math.floor(Number(raw.copiesCount) || 0)),
    likesCount: Math.max(0, Math.floor(Number(raw.likesCount) || 0)),
    isPublished: typeof raw.isPublished === 'boolean' ? raw.isPublished : true,
    isPremium: typeof raw.isPremium === 'boolean' ? raw.isPremium : false,
    isPinned: typeof raw.isPinned === 'boolean' ? raw.isPinned : false,
    sortOrder: Number.isFinite(Number(raw.sortOrder)) ? Number(raw.sortOrder) : 1,
    createdAt: timestampToMs(raw.createdAt),
    updatedAtLabel:
      typeof raw.updatedAtLabel === 'string' && raw.updatedAtLabel.trim()
        ? raw.updatedAtLabel.trim().slice(0, 32)
        : 'Updated',
  };
}

function docToRequest(id: string, raw: Record<string, unknown>): UserRequestItem {
  const kind: UserRequestItem['kind'] =
    raw.kind === 'apk' || raw.kind === 'prompt' || raw.kind === 'feedback' ? raw.kind : 'apk';
  return {
    id,
    kind,
    title: typeof raw.title === 'string' ? raw.title.trim().slice(0, 100) : '',
    details: typeof raw.details === 'string' ? raw.details.trim().slice(0, 800) : '',
    contact: typeof raw.contact === 'string' ? raw.contact.trim().slice(0, 80) : '',
    status: raw.status === 'done' ? 'done' : 'pending',
    createdAt: timestampToIso(raw.createdAt),
  };
}

export async function checkIsFirebaseAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (user.email?.toLowerCase() === BOOTSTRAPPED_ADMIN_EMAIL) {
    return true;
  }
  const path = `admins/${user.uid}`;
  try {
    const snap = await getDoc(doc(db, 'admins', user.uid));
    return snap.exists();
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      return false;
    }
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export function subscribeSiteConfig(
  onData: (config: SiteConfig) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'siteConfig/main';
  return onSnapshot(
    doc(db, 'siteConfig', 'main'),
    (snap) => {
      if (!snap.exists()) {
        onData({ ...DEFAULT_SITE_CONFIG });
        return;
      }
      onData(normalizeSiteConfig(snap.data() as Record<string, unknown>));
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.GET, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeFolders(
  onData: (folders: FolderItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'folders';
  const q = query(collection(db, path), where('scope', 'in', ['apk', 'prompt']), limit(150));
  return onSnapshot(
    q,
    (snap) => {
      const list = snap.docs
        .map((d) => docToFolder(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => a.sortOrder - b.sortOrder);
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export function subscribeApks(
  isAdmin: boolean,
  onData: (apks: ApkItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'apks';
  const q = isAdmin
    ? query(collection(db, path), limit(200))
    : query(collection(db, path), where('isPublished', '==', true), limit(200));

  let publicApks: ApkItem[] = [];
  let secretsMap = new Map<string, string>();

  const emitMerged = () => {
    const merged = publicApks.map((apk) => {
      if (!apk.isPremium) return apk;
      const secretUrl = secretsMap.get(apk.id);
      return secretUrl !== undefined ? { ...apk, downloadUrl: secretUrl } : apk;
    });
    onData(merged);
  };

  const unsubApks = onSnapshot(
    q,
    (snap) => {
      publicApks = snap.docs
        .map((d) => docToApk(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      emitMerged();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  let unsubSecrets: (() => void) | null = null;
  if (isAdmin) {
    unsubSecrets = onSnapshot(
      query(collection(db, 'apkSecrets'), limit(200)),
      (snap) => {
        const nextMap = new Map<string, string>();
        snap.docs.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          if (typeof data.downloadUrl === 'string') {
            nextMap.set(d.id, data.downloadUrl);
          }
        });
        secretsMap = nextMap;
        emitMerged();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'apkSecrets');
        } catch (wrapped) {
          onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  }

  return () => {
    unsubApks();
    unsubSecrets?.();
  };
}

export function subscribePrompts(
  isAdmin: boolean,
  onData: (prompts: PromptItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'prompts';
  const q = isAdmin
    ? query(collection(db, path), limit(200))
    : query(collection(db, path), where('isPublished', '==', true), limit(200));

  let publicPrompts: PromptItem[] = [];
  let secretsMap = new Map<string, string>();

  const emitMerged = () => {
    const merged = publicPrompts.map((prompt) => {
      if (!prompt.isPremium) return prompt;
      const secretText = secretsMap.get(prompt.id);
      return secretText !== undefined ? { ...prompt, promptText: secretText } : prompt;
    });
    onData(merged);
  };

  const unsubPrompts = onSnapshot(
    q,
    (snap) => {
      publicPrompts = snap.docs
        .map((d) => docToPrompt(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
      emitMerged();
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );

  let unsubSecrets: (() => void) | null = null;
  if (isAdmin) {
    unsubSecrets = onSnapshot(
      query(collection(db, 'promptSecrets'), limit(200)),
      (snap) => {
        const nextMap = new Map<string, string>();
        snap.docs.forEach((d) => {
          const data = d.data() as Record<string, unknown>;
          if (typeof data.promptText === 'string') {
            nextMap.set(d.id, data.promptText);
          }
        });
        secretsMap = nextMap;
        emitMerged();
      },
      (err) => {
        try {
          handleFirestoreError(err, OperationType.LIST, 'promptSecrets');
        } catch (wrapped) {
          onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
        }
      }
    );
  }

  return () => {
    unsubPrompts();
    unsubSecrets?.();
  };
}

export function subscribeRequests(
  isAdmin: boolean,
  onData: (requests: UserRequestItem[]) => void,
  onError?: (err: Error) => void
): () => void {
  if (!isAdmin) {
    onData([]);
    return () => {};
  }
  const path = 'requests';
  return onSnapshot(
    query(collection(db, path), limit(200)),
    (snap) => {
      const list = snap.docs
        .map((d) => docToRequest(d.id, d.data() as Record<string, unknown>))
        .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      onData(list);
    },
    (err) => {
      try {
        handleFirestoreError(err, OperationType.LIST, path);
      } catch (wrapped) {
        onError?.(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

export async function saveSiteConfigToFirestore(next: SiteConfig, uid: string): Promise<SiteConfig> {
  const clean = normalizeSiteConfig(next as unknown as Record<string, unknown>);
  const path = 'siteConfig/main';
  const ref = doc(db, 'siteConfig', 'main');
  const payload = {
    ...clean,
    updatedAt: serverTimestamp(),
    updatedBy: uid,
  };
  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await updateDoc(ref, payload);
    } else {
      await setDoc(ref, payload);
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function saveFolderToFirestore(
  folder: FolderItem,
  uid: string,
  isNew?: boolean
): Promise<FolderItem> {
  const id = sanitizeFirestoreId(folder.id, 'folder');
  const name = folder.name.trim().slice(0, 60);
  if (!name) throw new Error('Folder name is required.');

  const clean: FolderItem = {
    id,
    name,
    scope: folder.scope === 'apk' ? 'apk' : 'prompt',
    colorTheme: sanitizeColorTheme(folder.colorTheme),
    description: (folder.description || '').trim().slice(0, 200),
    sortOrder: Number.isFinite(Number(folder.sortOrder)) ? Number(folder.sortOrder) : 1,
  };

  const path = `folders/${id}`;
  const ref = doc(db, 'folders', id);
  const createPayload = {
    name: clean.name,
    scope: clean.scope,
    colorTheme: clean.colorTheme,
    description: clean.description,
    sortOrder: clean.sortOrder,
    ownerId: uid,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  const updatePayload = {
    name: clean.name,
    scope: clean.scope,
    colorTheme: clean.colorTheme,
    description: clean.description,
    sortOrder: clean.sortOrder,
    updatedAt: serverTimestamp(),
  };

  try {
    if (isNew === true) {
      await setDoc(ref, createPayload);
    } else if (isNew === false) {
      await updateDoc(ref, updatePayload);
    } else {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, updatePayload);
      } else {
        await setDoc(ref, createPayload);
      }
    }
    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteFolderFromFirestore(folderId: string): Promise<void> {
  const id = sanitizeFirestoreId(folderId, 'folder');
  const path = `folders/${id}`;
  try {
    const batch = writeBatch(db);
    batch.delete(doc(db, 'folders', id));

    const apkSnap = await getDocs(query(collection(db, 'apks'), where('folderId', '==', id), limit(200)));
    apkSnap.docs.forEach((d) => {
      batch.update(d.ref, { folderId: '', updatedAt: serverTimestamp() });
    });

    const promptSnap = await getDocs(query(collection(db, 'prompts'), where('folderId', '==', id), limit(200)));
    promptSnap.docs.forEach((d) => {
      batch.update(d.ref, { folderId: '', updatedAt: serverTimestamp() });
    });

    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function saveApkToFirestore(
  item: ApkItem,
  uid: string,
  isNew?: boolean
): Promise<ApkItem> {
  const id = sanitizeFirestoreId(item.id, 'apk');
  const name = item.name.trim().slice(0, 80);
  const summary = item.summary.trim().slice(0, 300);
  let rawUrl = (item.downloadUrl || '').trim().slice(0, 500);
  if (rawUrl && !rawUrl.startsWith('/') && !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(rawUrl)) {
    rawUrl = `https://${rawUrl}`;
  }
  if (!name || !summary) throw new Error('APK name and summary are required.');
  if (!isSafeDownloadUrl(rawUrl)) throw new Error('Download URL must start with https://, http://, or /api/apks/download/.');

  const pkg = (item.packageName || '').trim().replace(/[^a-zA-Z0-9._-]/g, '').slice(0, 120);
  const cat = VALID_APK_CATEGORIES.has(item.category) ? item.category : 'Utilities';
  const whatsInside = (item.whatsInside || [])
    .map((line) => line.trim().slice(0, 160))
    .filter(Boolean)
    .slice(0, 12);
  const screenshots = sanitizeScreenshots(item.screenshots);
  const tutorialUrl = sanitizeOptionalHttpUrl(item.tutorialUrl, 500);
  const isPremium = Boolean(item.isPremium);
  const versionHistory = sanitizeVersionHistory(item.versionHistory, false);
  const publicVersionHistory = sanitizeVersionHistory(item.versionHistory, isPremium);

  const clean: ApkItem = {
    id,
    name,
    packageName: pkg.length >= 3 ? pkg : 'app.zinxart.custom',
    version: item.version.trim().slice(0, 32) || '1.0.0',
    sizeMb: Math.max(0.01, Math.min(2048, Number(item.sizeMb) || 1)),
    minAndroid: item.minAndroid.trim().slice(0, 40) || 'Android 10+',
    category: cat,
    folderId: (item.folderId || '').trim().slice(0, 128),
    colorTheme: sanitizeColorTheme(item.colorTheme),
    summary,
    changelog: (item.changelog || '').trim().slice(0, 1000),
    whatsInside,
    screenshots,
    versionHistory,
    guideText: (item.guideText || '').trim().slice(0, 1500),
    tutorialUrl,
    downloadUrl: rawUrl,
    fileName:
      (item.fileName || '').trim().slice(0, 160) ||
      `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'package'}.apk`,
    downloadsCount: Math.max(0, Math.floor(Number(item.downloadsCount) || 0)),
    likesCount: Math.max(0, Math.floor(Number(item.likesCount) || 0)),
    isPublished: typeof item.isPublished === 'boolean' ? item.isPublished : true,
    isPremium,
    isPinned: Boolean(item.isPinned),
    sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : 1,
    createdAt: item.createdAt || Date.now(),
    updatedAtLabel: (item.updatedAtLabel || 'Updated').trim().slice(0, 32),
  };

  const publicFields = {
    name: clean.name,
    packageName: clean.packageName,
    version: clean.version,
    sizeMb: clean.sizeMb,
    minAndroid: clean.minAndroid,
    category: clean.category,
    folderId: clean.folderId,
    colorTheme: clean.colorTheme,
    summary: clean.summary,
    changelog: clean.changelog,
    whatsInside: clean.whatsInside,
    screenshots: clean.screenshots,
    versionHistory: publicVersionHistory,
    guideText: clean.guideText,
    tutorialUrl: clean.tutorialUrl,
    downloadUrl: isPremium ? '' : clean.downloadUrl,
    fileName: clean.fileName,
    downloadsCount: clean.downloadsCount,
    likesCount: clean.likesCount,
    isPublished: clean.isPublished,
    isPremium: clean.isPremium,
    isPinned: clean.isPinned,
    sortOrder: clean.sortOrder,
    updatedAtLabel: clean.updatedAtLabel,
    updatedAt: serverTimestamp(),
  };

  const path = `apks/${id}`;
  const ref = doc(db, 'apks', id);
  const secretRef = doc(db, 'apkSecrets', id);

  try {
    if (isNew === true) {
      await setDoc(ref, {
        ...publicFields,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    } else if (isNew === false) {
      await updateDoc(ref, publicFields);
    } else {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, publicFields);
      } else {
        await setDoc(ref, {
          ...publicFields,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
    }

    if (isPremium) {
      if (isNew === true) {
        await setDoc(secretRef, {
          downloadUrl: clean.downloadUrl,
          ownerId: uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        const secretSnap = await getDoc(secretRef);
        if (secretSnap.exists()) {
          await updateDoc(secretRef, {
            downloadUrl: clean.downloadUrl,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(secretRef, {
            downloadUrl: clean.downloadUrl,
            ownerId: uid,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } else if (isNew !== true) {
      const secretSnap = await getDoc(secretRef);
      if (secretSnap.exists()) {
        await deleteDoc(secretRef);
      }
    }

    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteApkFromFirestore(apkId: string): Promise<void> {
  const id = sanitizeFirestoreId(apkId, 'apk');
  const path = `apks/${id}`;
  try {
    await deleteDoc(doc(db, 'apks', id));
    const secretSnap = await getDoc(doc(db, 'apkSecrets', id));
    if (secretSnap.exists()) {
      await deleteDoc(doc(db, 'apkSecrets', id));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function savePromptToFirestore(
  item: PromptItem,
  uid: string,
  isNew?: boolean
): Promise<PromptItem> {
  const id = sanitizeFirestoreId(item.id, 'prompt');
  const title = item.title.trim().slice(0, 100);
  const summary = item.summary.trim().slice(0, 300);
  const rawBody = item.promptText.trim().slice(0, 12000);
  if (!title || !summary || !rawBody) {
    throw new Error('Prompt title, summary, and text are required.');
  }

  const cat = VALID_PROMPT_CATEGORIES.has(item.category) ? item.category : 'Coding';
  const screenshots = sanitizeScreenshots(item.screenshots);
  const tutorialUrl = sanitizeOptionalHttpUrl(item.tutorialUrl, 500);
  const isPremium = Boolean(item.isPremium);

  const clean: PromptItem = {
    id,
    title,
    category: cat,
    folderId: (item.folderId || '').trim().slice(0, 128),
    modelTarget: item.modelTarget.trim().slice(0, 40) || 'General LLM',
    colorTheme: sanitizeColorTheme(item.colorTheme, 'emerald'),
    summary,
    promptText: rawBody,
    screenshots,
    guideText: (item.guideText || '').trim().slice(0, 1500),
    tutorialUrl,
    copiesCount: Math.max(0, Math.floor(Number(item.copiesCount) || 0)),
    likesCount: Math.max(0, Math.floor(Number(item.likesCount) || 0)),
    isPublished: typeof item.isPublished === 'boolean' ? item.isPublished : true,
    isPremium,
    isPinned: Boolean(item.isPinned),
    sortOrder: Number.isFinite(Number(item.sortOrder)) ? Number(item.sortOrder) : 1,
    createdAt: item.createdAt || Date.now(),
    updatedAtLabel: (item.updatedAtLabel || 'Updated').trim().slice(0, 32),
  };

  const publicFields = {
    title: clean.title,
    category: clean.category,
    folderId: clean.folderId,
    modelTarget: clean.modelTarget,
    colorTheme: clean.colorTheme,
    summary: clean.summary,
    promptText: isPremium ? PREMIUM_PROMPT_MASK : clean.promptText,
    screenshots: clean.screenshots,
    guideText: clean.guideText,
    tutorialUrl: clean.tutorialUrl,
    copiesCount: clean.copiesCount,
    likesCount: clean.likesCount,
    isPublished: clean.isPublished,
    isPremium: clean.isPremium,
    isPinned: clean.isPinned,
    sortOrder: clean.sortOrder,
    updatedAtLabel: clean.updatedAtLabel,
    updatedAt: serverTimestamp(),
  };

  const path = `prompts/${id}`;
  const ref = doc(db, 'prompts', id);
  const secretRef = doc(db, 'promptSecrets', id);

  try {
    if (isNew === true) {
      await setDoc(ref, {
        ...publicFields,
        ownerId: uid,
        createdAt: serverTimestamp(),
      });
    } else if (isNew === false) {
      await updateDoc(ref, publicFields);
    } else {
      const existingSnap = await getDoc(ref);
      if (existingSnap.exists()) {
        await updateDoc(ref, publicFields);
      } else {
        await setDoc(ref, {
          ...publicFields,
          ownerId: uid,
          createdAt: serverTimestamp(),
        });
      }
    }

    if (isPremium) {
      if (isNew === true) {
        await setDoc(secretRef, {
          promptText: clean.promptText,
          ownerId: uid,
          updatedAt: serverTimestamp(),
        });
      } else {
        const secretSnap = await getDoc(secretRef);
        if (secretSnap.exists()) {
          await updateDoc(secretRef, {
            promptText: clean.promptText,
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(secretRef, {
            promptText: clean.promptText,
            ownerId: uid,
            updatedAt: serverTimestamp(),
          });
        }
      }
    } else if (isNew !== true) {
      const secretSnap = await getDoc(secretRef);
      if (secretSnap.exists()) {
        await deleteDoc(secretRef);
      }
    }

    return clean;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deletePromptFromFirestore(promptId: string): Promise<void> {
  const id = sanitizeFirestoreId(promptId, 'prompt');
  const path = `prompts/${id}`;
  try {
    await deleteDoc(doc(db, 'prompts', id));
    const secretSnap = await getDoc(doc(db, 'promptSecrets', id));
    if (secretSnap.exists()) {
      await deleteDoc(doc(db, 'promptSecrets', id));
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createRequestInFirestore(payload: {
  kind: 'apk' | 'prompt' | 'feedback';
  title: string;
  details: string;
  contact: string;
}): Promise<string> {
  const id = sanitizeFirestoreId(`req-${Date.now()}-${Math.floor(Math.random() * 1000)}`, 'req');
  const path = `requests/${id}`;
  try {
    await setDoc(doc(db, 'requests', id), {
      kind: payload.kind,
      title: payload.title.trim().slice(0, 100),
      details: payload.details.trim().slice(0, 800),
      contact: payload.contact.trim().slice(0, 80),
      status: 'pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateRequestStatusInFirestore(
  requestId: string,
  status: 'pending' | 'done'
): Promise<void> {
  const id = sanitizeFirestoreId(requestId, 'req');
  const path = `requests/${id}`;
  try {
    await updateDoc(doc(db, 'requests', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteRequestFromFirestore(requestId: string): Promise<void> {
  const id = sanitizeFirestoreId(requestId, 'req');
  const path = `requests/${id}`;
  try {
    await deleteDoc(doc(db, 'requests', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function clearFirestoreTarget(
  target: 'apks' | 'prompts' | 'folders' | 'requests' | 'all'
): Promise<void> {
  const deleteAllInCollection = async (colName: string) => {
    const snap = await getDocs(query(collection(db, colName), limit(200)));
    if (snap.empty) return;
    const batch = writeBatch(db);
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
  };

  try {
    if (target === 'apks' || target === 'all') {
      await deleteAllInCollection('apks');
      await deleteAllInCollection('apkSecrets');
    }
    if (target === 'prompts' || target === 'all') {
      await deleteAllInCollection('prompts');
      await deleteAllInCollection('promptSecrets');
    }
    if (target === 'folders' || target === 'all') {
      await deleteAllInCollection('folders');
      if (target === 'folders') {
        const apksSnap = await getDocs(query(collection(db, 'apks'), limit(200)));
        if (!apksSnap.empty) {
          const b1 = writeBatch(db);
          apksSnap.docs.forEach((d) => {
            if ((d.data() as Record<string, unknown>).folderId) {
              b1.update(d.ref, { folderId: '', updatedAt: serverTimestamp() });
            }
          });
          await b1.commit();
        }
        const promptsSnap = await getDocs(query(collection(db, 'prompts'), limit(200)));
        if (!promptsSnap.empty) {
          const b2 = writeBatch(db);
          promptsSnap.docs.forEach((d) => {
            if ((d.data() as Record<string, unknown>).folderId) {
              b2.update(d.ref, { folderId: '', updatedAt: serverTimestamp() });
            }
          });
          await b2.commit();
        }
      }
    }
    if (target === 'requests' || target === 'all') {
      await deleteAllInCollection('requests');
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, target);
  }
}

export async function incrementApkDownloadInFirestore(apkId: string): Promise<void> {
  const id = sanitizeFirestoreId(apkId, 'apk');
  const path = `apks/${id}`;
  try {
    await updateDoc(doc(db, 'apks', id), {
      downloadsCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adjustApkLikesInFirestore(apkId: string, delta: 1 | -1): Promise<void> {
  const id = sanitizeFirestoreId(apkId, 'apk');
  const path = `apks/${id}`;
  try {
    await updateDoc(doc(db, 'apks', id), {
      likesCount: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function incrementPromptCopyInFirestore(promptId: string): Promise<void> {
  const id = sanitizeFirestoreId(promptId, 'prompt');
  const path = `prompts/${id}`;
  try {
    await updateDoc(doc(db, 'prompts', id), {
      copiesCount: increment(1),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adjustPromptLikesInFirestore(promptId: string, delta: 1 | -1): Promise<void> {
  const id = sanitizeFirestoreId(promptId, 'prompt');
  const path = `prompts/${id}`;
  try {
    await updateDoc(doc(db, 'prompts', id), {
      likesCount: increment(delta),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

