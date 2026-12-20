import { ChangeEvent, FormEvent, useEffect, useState } from 'react';
import {
  Archive,
  Check,
  CheckCircle2,
  Clock,
  Cloud,
  Crown,
  Eye,
  EyeOff,
  Folder,
  History,
  ImagePlus,
  Inbox,
  LogIn,
  LogOut,
  Megaphone,
  MessageCircle,
  Package,
  Palette,
  Pin,
  PlayCircle,
  Plus,
  Save,
  Settings,
  Share2,
  ShieldCheck,
  Terminal,
  Trash2,
  X,
} from 'lucide-react';
import {
  APK_CATEGORIES,
  ApkCategory,
  ApkItem,
  ApkVersionEntry,
  FolderItem,
  HubMode,
  MotionLevel,
  PROMPT_CATEGORIES,
  PromptCategory,
  PromptItem,
  ROW_COLOR_MAP,
  ROW_COLOR_THEMES,
  RowColorTheme,
  SiteConfig,
  THEME_PRESETS,
  THEME_PRESET_MAP,
  ThemePreset,
  UploadQueueItem,
  UserRequestItem,
  isSafeMediaUrl,
} from '../utils/catalog';
import { ApkUploaderCard } from './ApkUploaderCard';
import { ZINXART_AVATAR_URL } from './TopBar';

export interface WorkspacePayload {
  config: SiteConfig;
  folders: FolderItem[];
  apks: ApkItem[];
  prompts: PromptItem[];
  requests?: UserRequestItem[];
}

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  isAuthenticated: boolean;
  authReady: boolean;
  signedInEmail: string | null;
  isWrongAccount: boolean;
  onSignInGoogle: () => Promise<void>;
  onSignOutAdmin: () => Promise<void>;
  getAuthToken: () => Promise<string | null>;
  config: SiteConfig;
  onSaveConfig: (next: SiteConfig) => Promise<void>;
  folders: FolderItem[];
  onSaveFolder: (folder: FolderItem, isNew: boolean) => Promise<void>;
  onDeleteFolder: (folder: FolderItem) => Promise<void>;
  apks: ApkItem[];
  onSaveApk: (apk: ApkItem, isNew: boolean) => Promise<void>;
  onDeleteApk: (apk: ApkItem) => Promise<void>;
  prompts: PromptItem[];
  onSavePrompt: (prompt: PromptItem, isNew: boolean) => Promise<void>;
  onDeletePrompt: (prompt: PromptItem) => Promise<void>;
  requests: UserRequestItem[];
  onUpdateRequestStatus: (id: string, status: 'pending' | 'done') => Promise<void>;
  onDeleteRequest: (id: string) => Promise<void>;
  onClearTarget: (target: 'apks' | 'prompts' | 'folders' | 'requests' | 'all') => Promise<void>;
  uploadQueue: UploadQueueItem[];
  onUploadFiles: (
    files: File[],
    meta: {
      category: Exclude<ApkCategory, 'All'>;
      folderId?: string;
      version: string;
      minAndroid: string;
      summary: string;
      whatsInsideText: string;
    }
  ) => void;
}

type AdminTab = 'site' | 'folders' | 'apks' | 'prompts' | 'requests';

const MOTION_OPTIONS: { value: MotionLevel; label: string }[] = [
  { value: 'calm', label: 'Calm (Minimal)' },
  { value: 'gentle', label: 'Gentle Float' },
  { value: 'lively', label: 'Lively Motion & Bounce' },
];

export function AdminPanel({
  isOpen,
  onClose,
  isAuthenticated,
  authReady,
  signedInEmail,
  isWrongAccount,
  onSignInGoogle,
  onSignOutAdmin,
  getAuthToken,
  config,
  onSaveConfig,
  folders,
  onSaveFolder,
  onDeleteFolder,
  apks,
  onSaveApk,
  onDeleteApk,
  prompts,
  onSavePrompt,
  onDeletePrompt,
  requests,
  onUpdateRequestStatus,
  onDeleteRequest,
  onClearTarget,
  uploadQueue,
  onUploadFiles,
}: AdminPanelProps) {
  const [activeTab, setActiveTab] = useState<AdminTab>('site');
  const [draftConfig, setDraftConfig] = useState<SiteConfig>(config);
  const [statusMessage, setStatusMessage] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string>('');
  const [isSaving, setIsSaving] = useState(false);

  const [authError, setAuthError] = useState('');
  const [isAuthenticating, setIsAuthenticating] = useState(false);
  const [confirmClearTarget, setConfirmClearTarget] = useState<'apks' | 'prompts' | 'folders' | 'requests' | 'all' | null>(null);

  // Folder Editor state
  const [editingFolderId, setEditingFolderId] = useState<string | null>(null);
  const [folderName, setFolderName] = useState('');
  const [folderScope, setFolderScope] = useState<HubMode>('prompt');
  const [folderColor, setFolderColor] = useState<RowColorTheme>('cobalt');
  const [folderDesc, setFolderDesc] = useState('');
  const [folderOrder, setFolderOrder] = useState('1');

  // APK Editor state
  const [editingApkId, setEditingApkId] = useState<string | null>(null);
  const [apkName, setApkName] = useState('');
  const [apkPkg, setApkPkg] = useState('app.zinxart.custom');
  const [apkVer, setApkVer] = useState('1.0.0');
  const [apkSize, setApkSize] = useState('12.5');
  const [apkAndroid, setApkAndroid] = useState('Android 10+');
  const [apkCat, setApkCat] = useState<Exclude<ApkCategory, 'All'>>('Utilities');
  const [apkFolderId, setApkFolderId] = useState('');
  const [apkColor, setApkColor] = useState<RowColorTheme>('cobalt');
  const [apkSummary, setApkSummary] = useState('');
  const [apkChangelog, setApkChangelog] = useState('');
  const [apkInsideText, setApkInsideText] = useState('');
  const [apkGuideText, setApkGuideText] = useState('');
  const [apkTutorialUrl, setApkTutorialUrl] = useState('');
  const [apkScreenshots, setApkScreenshots] = useState<string[]>([]);
  const [apkShotUrlInput, setApkShotUrlInput] = useState('');
  const [apkVersionHistory, setApkVersionHistory] = useState<ApkVersionEntry[]>([]);
  const [histVer, setHistVer] = useState('');
  const [histDate, setHistDate] = useState('');
  const [histSize, setHistSize] = useState('');
  const [histAndroid, setHistAndroid] = useState('');
  const [histUrl, setHistUrl] = useState('');
  const [histNotes, setHistNotes] = useState('');
  const [apkUrl, setApkUrl] = useState('');
  const [apkFileName, setApkFileName] = useState('');
  const [apkPublished, setApkPublished] = useState(true);
  const [apkIsPremium, setApkIsPremium] = useState(false);
  const [apkIsPinned, setApkIsPinned] = useState(false);
  const [apkOrder, setApkOrder] = useState('1');

  // Prompt Editor state
  const [editingPromptId, setEditingPromptId] = useState<string | null>(null);
  const [promptTitle, setPromptTitle] = useState('');
  const [promptCat, setPromptCat] = useState<Exclude<PromptCategory, 'All'>>('Coding');
  const [promptFolderId, setPromptFolderId] = useState('');
  const [promptModel, setPromptModel] = useState('General LLM');
  const [promptColor, setPromptColor] = useState<RowColorTheme>('emerald');
  const [promptSummary, setPromptSummary] = useState('');
  const [promptBody, setPromptBody] = useState('');
  const [promptGuideText, setPromptGuideText] = useState('');
  const [promptTutorialUrl, setPromptTutorialUrl] = useState('');
  const [promptScreenshots, setPromptScreenshots] = useState<string[]>([]);
  const [promptShotUrlInput, setPromptShotUrlInput] = useState('');
  const [promptPublished, setPromptPublished] = useState(true);
  const [promptIsPremium, setPromptIsPremium] = useState(false);
  const [promptIsPinned, setPromptIsPinned] = useState(false);
  const [promptOrder, setPromptOrder] = useState('1');
  const [isUploadingMedia, setIsUploadingMedia] = useState(false);

  useEffect(() => {
    setDraftConfig(config);
  }, [config]);

  useEffect(() => {
    if (!isOpen) return;
    setAuthError('');
    setConfirmClearTarget(null);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const showToast = (msg: string) => {
    setErrorMessage('');
    setStatusMessage(msg);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === msg ? '' : prev));
    }, 3000);
  };

  const formatAdminError = (err: unknown, fallback: string): string => {
    const raw = err instanceof Error ? err.message : String(err || '');
    if (!raw) return fallback;
    try {
      const parsed = JSON.parse(raw) as { error?: string; operationType?: string; path?: string };
      if (parsed && typeof parsed.error === 'string') {
        const cleanErr = parsed.error;
        if (cleanErr.toLowerCase().includes('permission')) {
          return `Permission denied (${parsed.path || 'Firestore'}). Make sure you are signed in with the Admin Google account.`;
        }
        return parsed.path ? `${cleanErr} (${parsed.path})` : cleanErr;
      }
    } catch {
      // Not JSON; return readable error string directly
    }
    return raw;
  };

  const showError = (msg: string) => {
    setStatusMessage('');
    setErrorMessage(msg);
  };

  const handleGoogleSignInClick = async () => {
    setIsAuthenticating(true);
    setAuthError('');
    try {
      await onSignInGoogle();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google Sign-In failed.');
    } finally {
      setIsAuthenticating(false);
    }
  };

  const resetFolderForm = () => {
    setEditingFolderId(null);
    setFolderName('');
    setFolderScope('prompt');
    setFolderColor('cobalt');
    setFolderDesc('');
    setFolderOrder(String(folders.length + 1));
  };

  const loadFolderIntoForm = (folder: FolderItem) => {
    setEditingFolderId(folder.id);
    setFolderName(folder.name);
    setFolderScope(folder.scope);
    setFolderColor(folder.colorTheme);
    setFolderDesc(folder.description);
    setFolderOrder(String(folder.sortOrder));
  };

  const resetApkForm = () => {
    setEditingApkId(null);
    setApkName('');
    setApkPkg('app.zinxart.custom');
    setApkVer('1.0.0');
    setApkSize('12.5');
    setApkAndroid('Android 10+');
    setApkCat('Utilities');
    setApkFolderId('');
    setApkColor('cobalt');
    setApkSummary('');
    setApkChangelog('');
    setApkInsideText('Verified Android APK package\nFast responsive UI');
    setApkGuideText('');
    setApkTutorialUrl('');
    setApkScreenshots([]);
    setApkShotUrlInput('');
    setApkVersionHistory([]);
    setHistVer('');
    setHistDate('');
    setHistSize('');
    setHistAndroid('');
    setHistUrl('');
    setHistNotes('');
    setApkUrl('');
    setApkFileName('');
    setApkPublished(true);
    setApkIsPremium(false);
    setApkIsPinned(false);
    setApkOrder(String(apks.length + 1));
  };

  const loadApkIntoForm = (apk: ApkItem) => {
    setEditingApkId(apk.id);
    setApkName(apk.name);
    setApkPkg(apk.packageName);
    setApkVer(apk.version);
    setApkSize(String(apk.sizeMb));
    setApkAndroid(apk.minAndroid);
    setApkCat(apk.category);
    setApkFolderId(apk.folderId || '');
    setApkColor(apk.colorTheme);
    setApkSummary(apk.summary);
    setApkChangelog(apk.changelog);
    setApkInsideText(apk.whatsInside.join('\n'));
    setApkGuideText(apk.guideText || '');
    setApkTutorialUrl(apk.tutorialUrl || '');
    setApkScreenshots(apk.screenshots || []);
    setApkShotUrlInput('');
    setApkVersionHistory(apk.versionHistory ? apk.versionHistory.map((v) => ({ ...v })) : []);
    setHistVer('');
    setHistDate('');
    setHistSize('');
    setHistAndroid('');
    setHistUrl('');
    setHistNotes('');
    setApkUrl(apk.downloadUrl);
    setApkFileName(apk.fileName);
    setApkPublished(apk.isPublished);
    setApkIsPremium(Boolean(apk.isPremium));
    setApkIsPinned(Boolean(apk.isPinned));
    setApkOrder(String(apk.sortOrder));
  };

  const handleArchiveCurrentVersion = () => {
    const cleanVer = apkVer.trim();
    if (!cleanVer) {
      showError('Enter the current version before archiving.');
      return;
    }
    if (apkVersionHistory.length >= 10) {
      showError('Maximum 10 older versions allowed in history.');
      return;
    }
    const todayLabel = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const snapshot: ApkVersionEntry = {
      version: cleanVer.slice(0, 32),
      dateLabel: todayLabel.slice(0, 32),
      sizeMb: Math.max(0, Number.parseFloat(apkSize) || 0),
      minAndroid: (apkAndroid.trim() || 'Android 10+').slice(0, 40),
      notes: apkChangelog.trim().slice(0, 600),
      downloadUrl: apkUrl.trim().slice(0, 500),
    };
    setApkVersionHistory((prev) => [snapshot, ...prev].slice(0, 10));
    setApkChangelog('');
    showToast(`Archived v${cleanVer} to Version History. Now enter the new version and What's New.`);
  };

  const handleAddVersionHistoryEntry = () => {
    const cleanVer = histVer.trim();
    if (!cleanVer) {
      showError('Older version number is required (e.g. 1.2.0).');
      return;
    }
    if (apkVersionHistory.length >= 10) {
      showError('Maximum 10 older versions allowed in history.');
      return;
    }
    const fallbackDate = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
    const entry: ApkVersionEntry = {
      version: cleanVer.slice(0, 32),
      dateLabel: (histDate.trim() || fallbackDate).slice(0, 32),
      sizeMb: Math.max(0, Number.parseFloat(histSize) || 0),
      minAndroid: (histAndroid.trim() || apkAndroid.trim() || 'Android 10+').slice(0, 40),
      notes: histNotes.trim().slice(0, 600),
      downloadUrl: histUrl.trim().slice(0, 500),
    };
    setApkVersionHistory((prev) => [entry, ...prev].slice(0, 10));
    setHistVer('');
    setHistDate('');
    setHistSize('');
    setHistAndroid('');
    setHistUrl('');
    setHistNotes('');
    showToast(`Added v${cleanVer} to Version History.`);
  };

  const resetPromptForm = () => {
    setEditingPromptId(null);
    setPromptTitle('');
    setPromptCat('Coding');
    setPromptFolderId('');
    setPromptModel('General LLM');
    setPromptColor('emerald');
    setPromptSummary('');
    setPromptBody('');
    setPromptGuideText('');
    setPromptTutorialUrl('');
    setPromptScreenshots([]);
    setPromptShotUrlInput('');
    setPromptPublished(true);
    setPromptIsPremium(false);
    setPromptIsPinned(false);
    setPromptOrder(String(prompts.length + 1));
  };

  const loadPromptIntoForm = (p: PromptItem) => {
    setEditingPromptId(p.id);
    setPromptTitle(p.title);
    setPromptCat(p.category);
    setPromptFolderId(p.folderId || '');
    setPromptModel(p.modelTarget);
    setPromptColor(p.colorTheme);
    setPromptSummary(p.summary);
    setPromptBody(p.promptText);
    setPromptGuideText(p.guideText || '');
    setPromptTutorialUrl(p.tutorialUrl || '');
    setPromptScreenshots(p.screenshots || []);
    setPromptShotUrlInput('');
    setPromptPublished(p.isPublished);
    setPromptIsPremium(Boolean(p.isPremium));
    setPromptIsPinned(Boolean(p.isPinned));
    setPromptOrder(String(p.sortOrder));
  };

  const handleUploadScreenshotFiles = async (
    e: ChangeEvent<HTMLInputElement>,
    target: 'apk' | 'prompt'
  ) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length || !isAuthenticated) return;

    const current = target === 'apk' ? apkScreenshots : promptScreenshots;
    const slotsLeft = 4 - current.length;
    if (slotsLeft <= 0) {
      showError('Maximum 4 screenshots allowed per item.');
      return;
    }

    setIsUploadingMedia(true);
    try {
      const token = await getAuthToken();
      if (!token) {
        throw new Error('Admin session expired. Please sign in again.');
      }
      const uploadedUrls: string[] = [];
      for (const file of files.slice(0, slotsLeft)) {
        const formData = new FormData();
        formData.append('image', file);
        const res = await fetch('/api/admin/media/upload', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData,
        });
        const contentType = res.headers.get('content-type') || '';
        const isJson = contentType.includes('application/json');
        const data = isJson ? ((await res.json()) as { url?: string; error?: string }) : {};
        if (!res.ok || !data.url) {
          if (res.status === 404 || res.status === 405 || !isJson) {
            throw new Error(
              'Direct image upload is unavailable on static hosting (Vercel). Paste an https:// image link (ImgBB, Postimages, GitHub) and click Add URL.'
            );
          }
          throw new Error(data.error || 'Screenshot upload failed.');
        }
        uploadedUrls.push(data.url);
      }

      if (target === 'apk') {
        setApkScreenshots((prev) => Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 4));
      } else {
        setPromptScreenshots((prev) => Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 4));
      }
      showToast('Screenshot uploaded.');
    } catch (err) {
      showError(formatAdminError(err, 'Screenshot upload failed.'));
    } finally {
      setIsUploadingMedia(false);
    }
  };

  const handleAddScreenshotUrl = (target: 'apk' | 'prompt') => {
    const raw = (target === 'apk' ? apkShotUrlInput : promptShotUrlInput).trim();
    if (!raw || !isSafeMediaUrl(raw)) {
      showError('Enter a valid https:// or /api/media/ image URL.');
      return;
    }
    const list = target === 'apk' ? apkScreenshots : promptScreenshots;
    if (list.length >= 4) {
      showError('Maximum 4 screenshots allowed per item.');
      return;
    }
    if (target === 'apk') {
      setApkScreenshots((prev) => Array.from(new Set([...prev, raw])).slice(0, 4));
      setApkShotUrlInput('');
    } else {
      setPromptScreenshots((prev) => Array.from(new Set([...prev, raw])).slice(0, 4));
      setPromptShotUrlInput('');
    }
  };

  const handleSaveSiteSettings = async (e: FormEvent) => {
    e.preventDefault();
    if (!draftConfig.appName.trim()) {
      showError('App Name cannot be empty.');
      return;
    }
    setIsSaving(true);
    try {
      await onSaveConfig({
        ...draftConfig,
        appName: draftConfig.appName.trim(),
        apkTabLabel: draftConfig.apkTabLabel.trim() || 'APK',
        promptTabLabel: draftConfig.promptTabLabel.trim() || 'Prompt',
        footerText: draftConfig.footerText.trim(),
      });
      showToast('Site configuration updated for all users.');
    } catch (err) {
      showError(formatAdminError(err, 'Failed to save configuration.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveFolderForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!folderName.trim()) {
      showError('Folder name is required.');
      return;
    }
    setIsSaving(true);
    try {
      const folder: FolderItem = {
        id: editingFolderId || `folder-${Date.now()}`,
        name: folderName.trim(),
        scope: folderScope,
        colorTheme: folderColor,
        description: folderDesc.trim(),
        sortOrder: Number.parseInt(folderOrder, 10) || 1,
      };
      await onSaveFolder(folder, !editingFolderId);
      resetFolderForm();
      showToast(editingFolderId ? 'Folder updated.' : 'Folder created.');
    } catch (err) {
      showError(formatAdminError(err, 'Failed to save folder.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveApkForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!apkName.trim() || !apkSummary.trim()) {
      showError('APK name and summary are required.');
      return;
    }
    setIsSaving(true);
    try {
      const existing = apks.find((item) => item.id === editingApkId);
      const parsedInside = apkInsideText
        .split('\n')
        .map((line) => line.trim())
        .filter(Boolean)
        .slice(0, 12);

      const item: ApkItem = {
        id: editingApkId || `apk-${Date.now()}`,
        name: apkName.trim(),
        packageName: apkPkg.trim().replace(/[^a-zA-Z0-9._-]/g, '') || 'app.zinxart.custom',
        version: apkVer.trim() || '1.0.0',
        sizeMb: Math.max(0.01, Number.parseFloat(apkSize) || 10),
        minAndroid: apkAndroid.trim() || 'Android 10+',
        category: apkCat,
        folderId: apkFolderId,
        colorTheme: apkColor,
        summary: apkSummary.trim(),
        changelog: apkChangelog.trim(),
        whatsInside: parsedInside,
        screenshots: apkScreenshots,
        versionHistory: apkVersionHistory,
        guideText: apkGuideText.trim(),
        tutorialUrl: apkTutorialUrl.trim(),
        downloadUrl: apkUrl.trim(),
        fileName: apkFileName.trim() || `${apkName.trim().toLowerCase().replace(/\s+/g, '-')}.apk`,
        downloadsCount: existing?.downloadsCount ?? 0,
        likesCount: existing?.likesCount ?? 0,
        isPublished: apkPublished,
        isPremium: apkIsPremium,
        isPinned: apkIsPinned,
        sortOrder: Number.parseInt(apkOrder, 10) || 1,
        createdAt: existing?.createdAt ?? Date.now(),
        updatedAtLabel: 'Updated',
      };

      await onSaveApk(item, !editingApkId);
      resetApkForm();
      showToast(editingApkId ? 'APK updated for all users.' : 'APK published.');
    } catch (err) {
      showError(formatAdminError(err, 'Failed to save APK.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleSavePromptForm = async (e: FormEvent) => {
    e.preventDefault();
    if (!promptTitle.trim() || !promptSummary.trim() || !promptBody.trim()) {
      showError('Prompt title, summary, and text/code are required.');
      return;
    }
    setIsSaving(true);
    try {
      const existing = prompts.find((item) => item.id === editingPromptId);
      const item: PromptItem = {
        id: editingPromptId || `prompt-${Date.now()}`,
        title: promptTitle.trim(),
        category: promptCat,
        folderId: promptFolderId,
        modelTarget: promptModel.trim() || 'General LLM',
        colorTheme: promptColor,
        summary: promptSummary.trim(),
        promptText: promptBody.trim(),
        screenshots: promptScreenshots,
        guideText: promptGuideText.trim(),
        tutorialUrl: promptTutorialUrl.trim(),
        copiesCount: existing?.copiesCount ?? 0,
        likesCount: existing?.likesCount ?? 0,
        isPublished: promptPublished,
        isPremium: promptIsPremium,
        isPinned: promptIsPinned,
        sortOrder: Number.parseInt(promptOrder, 10) || 1,
        createdAt: existing?.createdAt ?? Date.now(),
        updatedAtLabel: 'Updated',
      };

      await onSavePrompt(item, !editingPromptId);
      resetPromptForm();
      showToast(editingPromptId ? 'Prompt updated for all users.' : 'Prompt published.');
    } catch (err) {
      showError(formatAdminError(err, 'Failed to save prompt.'));
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmedClear = async (target: 'apks' | 'prompts' | 'folders' | 'requests' | 'all') => {
    setIsSaving(true);
    try {
      await onClearTarget(target);
      setConfirmClearTarget(null);
      if (target === 'apks' || target === 'all') resetApkForm();
      if (target === 'prompts' || target === 'all') resetPromptForm();
      if (target === 'folders' || target === 'all') resetFolderForm();
      showToast('Deleted selected items for all users.');
    } catch (err) {
      showError(formatAdminError(err, 'Failed to delete items.'));
    } finally {
      setIsSaving(false);
    }
  };

  const theme = THEME_PRESET_MAP[draftConfig.themePreset];
  const inputClass =
    'min-h-[40px] w-full rounded-xl border border-white/12 bg-[#0C0E13] px-3 text-xs text-white placeholder:text-zinc-500 focus:border-blue-500/70 focus:outline-none';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 sm:p-6"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-panel-title"
        className="line-enter card-3d-obsidian flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-white/12 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 px-6 py-4">
          <div className="flex items-center gap-3">
            <div className="zinxart-avatar-ring flex h-10 w-10 items-center justify-center overflow-hidden rounded-full bg-[#0A0812]">
              <img
                src={ZINXART_AVATAR_URL}
                alt="ZINXART emblem"
                referrerPolicy="no-referrer"
                className="h-full w-full scale-[1.03] object-cover"
              />
            </div>
            <div>
              <h2 id="admin-panel-title" className="text-shimmer-zinx font-display text-lg font-bold">
                {isAuthenticated ? 'ZINXART Admin Console' : 'ZINXART Admin Access'}
              </h2>
              <p className="text-shimmer-zinx-soft text-xs">
                {isAuthenticated
                  ? `Cloud Firestore Active · ${signedInEmail || 'Verified Admin'}`
                  : 'Sign in with your Google Admin account to save changes permanently in Cloud Firestore'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {isAuthenticated && (
              <button
                type="button"
                onClick={() => void onSignOutAdmin()}
                className="cursor-pointer tap-lively inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#171A22] px-3 py-1.5 text-xs font-semibold text-zinc-200 hover:bg-[#20242F] hover:text-white"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close Admin Panel"
              className="cursor-pointer tap-lively flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-white/10 bg-[#151820] text-zinc-400 hover:bg-[#1E222D] hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {!isAuthenticated ? (
          <div className="p-6 sm:p-10">
            <div className="mx-auto max-w-md space-y-5 rounded-2xl border border-white/10 bg-[#0B0D12] p-6">
              <div className="flex items-center gap-3">
                <div className="icon-3d-obsidian flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-violet-400">
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                </div>
                <div>
                  <h3 className="text-shimmer-zinx font-display text-base font-bold">
                    {!authReady
                      ? 'Checking cloud auth...'
                      : isWrongAccount
                        ? 'Admin Account Required'
                        : 'Google Admin Sign-In'}
                  </h3>
                  <p className="text-shimmer-zinx-soft text-xs">
                    All settings, APKs, Prompts, and Folders sync permanently to Firebase Firestore.
                  </p>
                </div>
              </div>

              {isWrongAccount && signedInEmail && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-950/40 px-3.5 py-3 text-xs text-amber-200 space-y-1">
                  <p className="font-semibold">Signed in as {signedInEmail}</p>
                  <p className="text-amber-300/90">
                    This Google account does not have Admin privileges. Please switch to the Admin Google account.
                  </p>
                </div>
              )}

              {authError && (
                <p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3 py-2 text-xs text-rose-300">
                  {authError}
                </p>
              )}

              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => void handleGoogleSignInClick()}
                  disabled={isAuthenticating || !authReady}
                  data-testid="admin-google-signin-btn"
                  className={`cursor-pointer tap-lively btn-3d inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white ${theme.primaryBg} ${theme.primaryHover} disabled:opacity-50`}
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span className="text-shimmer-zinx-on-btn">
                    {isAuthenticating
                      ? 'Signing in with Google...'
                      : isWrongAccount
                        ? 'Switch Google Account'
                        : 'Sign in with Google'}
                  </span>
                </button>

                {isWrongAccount && (
                  <button
                    type="button"
                    onClick={() => void onSignOutAdmin()}
                    className="cursor-pointer tap-lively inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl border border-white/12 bg-[#161922] px-4 py-2 text-xs font-semibold text-zinc-300 hover:bg-[#1E222E] hover:text-white"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Sign Out</span>
                  </button>
                )}
              </div>

              <div className="flex items-center gap-2 rounded-xl border border-emerald-500/20 bg-emerald-950/20 px-3 py-2 text-[11px] text-emerald-300">
                <Cloud className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Protected by Firebase Auth &amp; Cloud Firestore security rules</span>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 bg-[#0C0E13] px-6 py-2.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setActiveTab('site')}
                  className={`cursor-pointer tap-lively inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'site'
                      ? `${theme.primaryBg} text-white`
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Settings className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                  <span className={activeTab === 'site' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                    Site &amp; Colors
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('folders')}
                  className={`cursor-pointer tap-lively inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'folders'
                      ? `${theme.primaryBg} text-white`
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Folder className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                  <span className={activeTab === 'folders' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                    Folders ({folders.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('apks')}
                  className={`cursor-pointer tap-lively inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'apks'
                      ? `${theme.primaryBg} text-white`
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Package className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                  <span className={activeTab === 'apks' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                    Manage APKs ({apks.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('prompts')}
                  className={`cursor-pointer tap-lively inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'prompts'
                      ? `${theme.primaryBg} text-white`
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Terminal className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                  <span className={activeTab === 'prompts' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                    Manage Prompts ({prompts.length})
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('requests')}
                  data-testid="admin-tab-requests"
                  className={`cursor-pointer tap-lively inline-flex min-h-[36px] items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors ${
                    activeTab === 'requests'
                      ? `${theme.primaryBg} text-white`
                      : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                  }`}
                >
                  <Inbox className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                  <span className={activeTab === 'requests' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                    Requests ({requests.length})
                  </span>
                </button>
              </div>

              {statusMessage && (
                <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-400">
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                  <span className="text-shimmer-zinx">{statusMessage}</span>
                </span>
              )}
            </div>

            {errorMessage && (
              <div
                role="alert"
                className="flex items-start justify-between gap-3 border-b border-rose-500/35 bg-rose-950/60 px-6 py-2.5 text-xs font-medium text-rose-200"
              >
                <span className="break-words">{errorMessage}</span>
                <button
                  type="button"
                  onClick={() => setErrorMessage('')}
                  aria-label="Dismiss error"
                  className="cursor-pointer shrink-0 rounded-md p-0.5 text-rose-300 hover:bg-rose-900/60 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            <div className="flex-1 overflow-y-auto p-6">
              {activeTab === 'site' && (
                <div className="space-y-8">
                  <form onSubmit={handleSaveSiteSettings} className="space-y-6">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div>
                        <label htmlFor="cfg-appname" className="text-shimmer-zinx-soft block text-xs font-semibold">
                          App Brand Name
                        </label>
                        <input
                          id="cfg-appname"
                          type="text"
                          value={draftConfig.appName}
                          onChange={(e) => setDraftConfig({ ...draftConfig, appName: e.target.value })}
                          className={`${inputClass} mt-1.5`}
                        />
                      </div>

                      <div>
                        <label htmlFor="cfg-footer" className="text-shimmer-zinx-soft block text-xs font-semibold">
                          Footer Text
                        </label>
                        <input
                          id="cfg-footer"
                          type="text"
                          value={draftConfig.footerText}
                          onChange={(e) => setDraftConfig({ ...draftConfig, footerText: e.target.value })}
                          className={`${inputClass} mt-1.5`}
                        />
                      </div>

                      <div>
                        <label htmlFor="cfg-apk-label" className="text-shimmer-zinx-soft block text-xs font-semibold">
                          Top Tab 1 Label (APK)
                        </label>
                        <input
                          id="cfg-apk-label"
                          type="text"
                          value={draftConfig.apkTabLabel}
                          onChange={(e) => setDraftConfig({ ...draftConfig, apkTabLabel: e.target.value })}
                          className={`${inputClass} mt-1.5`}
                        />
                      </div>

                      <div>
                        <label htmlFor="cfg-prompt-label" className="text-shimmer-zinx-soft block text-xs font-semibold">
                          Top Tab 2 Label (Prompt)
                        </label>
                        <input
                          id="cfg-prompt-label"
                          type="text"
                          value={draftConfig.promptTabLabel}
                          onChange={(e) => setDraftConfig({ ...draftConfig, promptTabLabel: e.target.value })}
                          className={`${inputClass} mt-1.5`}
                        />
                      </div>

                      <div>
                        <label htmlFor="cfg-wa-number" className="text-shimmer-zinx-soft block text-xs font-semibold">
                          Premium WhatsApp Number
                        </label>
                        <input
                          id="cfg-wa-number"
                          type="text"
                          value={draftConfig.premiumWhatsappNumber}
                          onChange={(e) =>
                            setDraftConfig({ ...draftConfig, premiumWhatsappNumber: e.target.value })
                          }
                          className={`${inputClass} mt-1.5 font-mono`}
                        />
                      </div>

                      <div>
                        <label htmlFor="cfg-wa-notice" className="text-shimmer-zinx-soft block text-xs font-semibold">
                          Premium Bengali Message
                        </label>
                        <input
                          id="cfg-wa-notice"
                          type="text"
                          value={draftConfig.premiumNoticeText}
                          onChange={(e) =>
                            setDraftConfig({ ...draftConfig, premiumNoticeText: e.target.value })
                          }
                          className={`${inputClass} mt-1.5`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                      <div>
                        <span className="flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                          <Palette className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                          <span className="text-shimmer-zinx-soft">Accent Color Theme</span>
                        </span>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {THEME_PRESETS.map((preset: ThemePreset) => {
                            const pStyle = THEME_PRESET_MAP[preset];
                            return (
                              <button
                                key={preset}
                                type="button"
                                onClick={() => setDraftConfig({ ...draftConfig, themePreset: preset })}
                                className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold text-white transition-transform active:scale-95 ${
                                  pStyle.primaryBg
                                } ${
                                  draftConfig.themePreset === preset
                                    ? 'ring-2 ring-white ring-offset-2 ring-offset-[#101217]'
                                    : 'opacity-70 hover:opacity-100'
                                }`}
                              >
                                {pStyle.name}
                              </button>
                            );
                          })}
                        </div>
                      </div>

                      <div>
                        <label htmlFor="cfg-default-mode" className="block text-xs font-semibold text-zinc-200">
                          Default Landing Tab
                        </label>
                        <select
                          id="cfg-default-mode"
                          value={draftConfig.defaultMode}
                          onChange={(e) =>
                            setDraftConfig({ ...draftConfig, defaultMode: e.target.value as HubMode })
                          }
                          className={`${inputClass} mt-2`}
                        >
                          <option value="apk">APK Section First</option>
                          <option value="prompt">Prompt Section First</option>
                        </select>
                      </div>

                      <div>
                        <label htmlFor="cfg-motion" className="block text-xs font-semibold text-zinc-200">
                          Motion &amp; Liveliness
                        </label>
                        <select
                          id="cfg-motion"
                          value={draftConfig.motionLevel}
                          onChange={(e) =>
                            setDraftConfig({ ...draftConfig, motionLevel: e.target.value as MotionLevel })
                          }
                          className={`${inputClass} mt-2`}
                        >
                          {MOTION_OPTIONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0C0E13] p-3 text-xs font-medium text-zinc-200">
                        <span>Show Search Bar</span>
                        <input
                          type="checkbox"
                          checked={draftConfig.showSearch}
                          onChange={(e) => setDraftConfig({ ...draftConfig, showSearch: e.target.checked })}
                          className="h-4 w-4 accent-blue-500"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0C0E13] p-3 text-xs font-medium text-zinc-200">
                        <span>Show Category Filters</span>
                        <input
                          type="checkbox"
                          checked={draftConfig.showFilters}
                          onChange={(e) => setDraftConfig({ ...draftConfig, showFilters: e.target.checked })}
                          className="h-4 w-4 accent-blue-500"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0C0E13] p-3 text-xs font-medium text-zinc-200">
                        <span>Show Item Counts Strip</span>
                        <input
                          type="checkbox"
                          checked={draftConfig.showStatsStrip}
                          onChange={(e) => setDraftConfig({ ...draftConfig, showStatsStrip: e.target.checked })}
                          className="h-4 w-4 accent-blue-500"
                        />
                      </label>

                      <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#0C0E13] p-3 text-xs font-medium text-zinc-200">
                        <span>Allow Visitor APK Uploads</span>
                        <input
                          type="checkbox"
                          checked={draftConfig.allowPublicApkUpload}
                          onChange={(e) =>
                            setDraftConfig({ ...draftConfig, allowPublicApkUpload: e.target.checked })
                          }
                          className="h-4 w-4 accent-blue-500"
                        />
                      </label>
                    </div>

                    <div className="rounded-2xl border border-violet-500/25 bg-[#0C0E13] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
                          <Megaphone className="h-4 w-4 text-violet-300" aria-hidden="true" />
                          <span className="text-shimmer-zinx">Announcement / Notice Bar</span>
                        </span>
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-200">
                          <span>Show Marquee Notice</span>
                          <input
                            type="checkbox"
                            checked={draftConfig.announcementEnabled}
                            onChange={(e) =>
                              setDraftConfig({ ...draftConfig, announcementEnabled: e.target.checked })
                            }
                            className="h-4 w-4 accent-violet-500"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label htmlFor="cfg-notice-text" className="text-shimmer-zinx-soft block text-xs font-semibold">
                            Notice Message
                          </label>
                          <input
                            id="cfg-notice-text"
                            type="text"
                            value={draftConfig.announcementText}
                            onChange={(e) =>
                              setDraftConfig({ ...draftConfig, announcementText: e.target.value })
                            }
                            placeholder="Write announcement text..."
                            className={`${inputClass} mt-1.5`}
                          />
                        </div>

                        <div>
                          <label htmlFor="cfg-notice-color" className="text-shimmer-zinx-soft block text-xs font-semibold">
                            Notice Glow Color
                          </label>
                          <select
                            id="cfg-notice-color"
                            value={draftConfig.announcementColor}
                            onChange={(e) =>
                              setDraftConfig({
                                ...draftConfig,
                                announcementColor: e.target.value as RowColorTheme,
                              })
                            }
                            className={`${inputClass} mt-1.5`}
                          >
                            {ROW_COLOR_THEMES.map((colorKey) => (
                              <option key={colorKey} value={colorKey}>
                                {ROW_COLOR_MAP[colorKey].label}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>

                      <div>
                        <label htmlFor="cfg-notice-link" className="text-shimmer-zinx-soft block text-xs font-semibold">
                          Optional Click Link (https://...)
                        </label>
                        <input
                          id="cfg-notice-link"
                          type="text"
                          value={draftConfig.announcementLinkUrl}
                          onChange={(e) =>
                            setDraftConfig({ ...draftConfig, announcementLinkUrl: e.target.value })
                          }
                          placeholder="Leave empty for text-only announcement"
                          className={`${inputClass} mt-1.5 font-mono`}
                        />
                      </div>
                    </div>

                    <div className="rounded-2xl border border-emerald-500/25 bg-[#0C0E13] p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-2 text-xs font-semibold text-white">
                          <Share2 className="h-4 w-4 text-emerald-400" aria-hidden="true" />
                          <span className="text-shimmer-zinx">Social Links &amp; Floating WhatsApp Support</span>
                        </span>
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-emerald-300">
                          <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Floating WhatsApp Support</span>
                          <input
                            type="checkbox"
                            checked={draftConfig.whatsappSupportEnabled}
                            onChange={(e) =>
                              setDraftConfig({
                                ...draftConfig,
                                whatsappSupportEnabled: e.target.checked,
                              })
                            }
                            className="h-4 w-4 accent-emerald-500"
                          />
                        </label>
                      </div>

                      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                        <div>
                          <label htmlFor="cfg-telegram-url" className="text-shimmer-zinx-soft block text-xs font-semibold">
                            Telegram URL
                          </label>
                          <input
                            id="cfg-telegram-url"
                            type="text"
                            value={draftConfig.telegramUrl}
                            onChange={(e) =>
                              setDraftConfig({ ...draftConfig, telegramUrl: e.target.value })
                            }
                            placeholder="https://t.me/..."
                            className={`${inputClass} mt-1.5 font-mono`}
                          />
                        </div>

                        <div>
                          <label htmlFor="cfg-youtube-url" className="text-shimmer-zinx-soft block text-xs font-semibold">
                            YouTube URL
                          </label>
                          <input
                            id="cfg-youtube-url"
                            type="text"
                            value={draftConfig.youtubeUrl}
                            onChange={(e) =>
                              setDraftConfig({ ...draftConfig, youtubeUrl: e.target.value })
                            }
                            placeholder="https://youtube.com/..."
                            className={`${inputClass} mt-1.5 font-mono`}
                          />
                        </div>

                        <div>
                          <label htmlFor="cfg-facebook-url" className="text-shimmer-zinx-soft block text-xs font-semibold">
                            Facebook URL
                          </label>
                          <input
                            id="cfg-facebook-url"
                            type="text"
                            value={draftConfig.facebookUrl}
                            onChange={(e) =>
                              setDraftConfig({ ...draftConfig, facebookUrl: e.target.value })
                            }
                            placeholder="https://facebook.com/..."
                            className={`${inputClass} mt-1.5 font-mono`}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className={`cursor-pointer tap-lively btn-3d inline-flex min-h-[42px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold text-white ${theme.primaryBg} ${theme.primaryHover} disabled:opacity-50`}
                      >
                        <Save className="h-4 w-4" aria-hidden="true" />
                        <span className="text-shimmer-zinx-on-btn">{isSaving ? 'Saving...' : 'Save & Publish Site Settings'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="rounded-2xl border border-emerald-500/20 bg-[#0C0E13] p-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <Cloud className="h-4 w-4 text-emerald-400 shrink-0" aria-hidden="true" />
                      <div className="text-xs">
                        <p className="font-semibold text-emerald-300">Cloud Firestore Persistence Active</p>
                        <p className="text-zinc-400">
                          Tip: For APK files &amp; screenshots, external links (Google Drive, GitHub Releases, ImgBB) stay permanent across any host.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-rose-500/25 bg-rose-950/20 p-5">
                    <div>
                      <h3 className="font-display text-sm font-bold text-rose-300">Reset All Content</h3>
                      <p className="mt-0.5 text-xs text-zinc-400">
                        Remove all APKs, Prompts, and Folders across every user&apos;s view.
                      </p>
                    </div>
                    {confirmClearTarget === 'all' ? (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => void handleConfirmedClear('all')}
                          className="cursor-pointer rounded-xl bg-rose-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-rose-500"
                        >
                          Confirm Erase All
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmClearTarget(null)}
                          className="cursor-pointer rounded-xl border border-white/12 px-3 py-2 text-xs font-semibold text-zinc-300 hover:bg-white/10"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmClearTarget('all')}
                        className="cursor-pointer tap-lively inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/50 px-4 py-2 text-xs font-semibold text-rose-300 hover:bg-rose-900/60"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>Erase All Content</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'folders' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSaveFolderForm}
                    className="rounded-2xl border border-white/10 bg-[#0C0E13] p-5 space-y-4"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-shimmer-zinx font-display text-sm font-bold">
                        {editingFolderId ? 'Edit Folder' : 'Add New Folder'}
                      </h3>
                      <div className="flex items-center gap-2">
                        {folders.length > 0 && (
                          confirmClearTarget === 'folders' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleConfirmedClear('folders')}
                                className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                              >
                                Confirm Delete All
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmClearTarget(null)}
                                className="cursor-pointer rounded-lg px-2 py-1 text-xs text-zinc-400 hover:text-white"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmClearTarget('folders')}
                              className="cursor-pointer rounded-lg border border-rose-500/35 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-950/50"
                            >
                              Delete All Folders
                            </button>
                          )
                        )}
                        {editingFolderId && (
                          <button
                            type="button"
                            onClick={resetFolderForm}
                            className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-white"
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <input
                        type="text"
                        placeholder="Folder Name *"
                        aria-label="Folder Name"
                        value={folderName}
                        onChange={(e) => setFolderName(e.target.value)}
                        className={`sm:col-span-2 ${inputClass}`}
                      />
                      <select
                        aria-label="Folder Section"
                        value={folderScope}
                        onChange={(e) => setFolderScope(e.target.value as HubMode)}
                        className={inputClass}
                      >
                        <option value="prompt">Prompt Folder</option>
                        <option value="apk">APK Folder</option>
                      </select>
                      <select
                        aria-label="Folder Color"
                        value={folderColor}
                        onChange={(e) => setFolderColor(e.target.value as RowColorTheme)}
                        className={inputClass}
                      >
                        {ROW_COLOR_THEMES.map((colorKey) => (
                          <option key={colorKey} value={colorKey}>
                            Color: {ROW_COLOR_MAP[colorKey].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-4">
                      <input
                        type="text"
                        placeholder="Folder Description (optional)"
                        aria-label="Folder Description"
                        value={folderDesc}
                        onChange={(e) => setFolderDesc(e.target.value)}
                        className={`sm:col-span-3 ${inputClass}`}
                      />
                      <input
                        type="number"
                        placeholder="Sort Order"
                        aria-label="Folder Sort Order"
                        value={folderOrder}
                        onChange={(e) => setFolderOrder(e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="submit"
                        disabled={isSaving}
                        className={`cursor-pointer tap-lively btn-3d inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white ${theme.primaryBg} ${theme.primaryHover}`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span className="text-shimmer-zinx-on-btn">{editingFolderId ? 'Update Folder' : 'Create Folder'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {folders.length === 0 ? (
                      <p className="text-shimmer-zinx-soft py-6 text-center text-xs">
                        No folders created yet. Add one above to organize APKs or Prompts.
                      </p>
                    ) : (
                      folders
                        .slice()
                        .sort((a, b) => a.sortOrder - b.sortOrder)
                        .map((folder) => {
                          const rowColor = ROW_COLOR_MAP[folder.colorTheme];
                          const itemCount =
                            folder.scope === 'apk'
                              ? apks.filter((item) => item.folderId === folder.id).length
                              : prompts.filter((item) => item.folderId === folder.id).length;

                          return (
                            <div
                              key={folder.id}
                              style={{ boxShadow: `0 10px 24px -12px ${rowColor.glowRgba}` }}
                              className={`line-enter card-3d-obsidian flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${rowColor.obsidianBorder}`}
                            >
                              <div className="flex min-w-0 items-center gap-3">
                                <div className="icon-3d-obsidian flex h-9 w-9 shrink-0 items-center justify-center rounded-lg">
                                  <Folder className={`h-4 w-4 ${rowColor.obsidianIconText}`} aria-hidden="true" />
                                </div>
                                <div className="min-w-0">
                                  <p className="font-display text-sm font-bold truncate">
                                    <span className="text-shimmer-zinx">{folder.name}</span>{' '}
                                    <span className="text-shimmer-zinx-soft ml-1.5 font-mono text-[10px] font-semibold uppercase">
                                      {folder.scope}
                                    </span>
                                  </p>
                                  <p className="text-shimmer-zinx-soft text-xs truncate">
                                    {itemCount} items · #{folder.sortOrder}
                                    {folder.description ? ` · ${folder.description}` : ''}
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <button
                                  type="button"
                                  onClick={() => loadFolderIntoForm(folder)}
                                  className="cursor-pointer rounded-lg border border-white/12 bg-[#1A1D24] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#242834]"
                                >
                                  <span className="text-shimmer-zinx-soft">Edit</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void onDeleteFolder(folder)
                                      .then(() => showToast('Folder deleted.'))
                                      .catch((err) =>
                                        showError(err instanceof Error ? err.message : 'Delete failed.')
                                      )
                                  }
                                  aria-label={`Delete folder ${folder.name}`}
                                  className="cursor-pointer rounded-lg bg-rose-600 p-2 text-white hover:bg-rose-500"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'apks' && (
                <div className="space-y-6">
                  <ApkUploaderCard uploadQueue={uploadQueue} folders={folders} onUploadFiles={onUploadFiles} />

                  <form
                    onSubmit={handleSaveApkForm}
                    className="rounded-2xl border border-white/10 bg-[#0C0E13] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-shimmer-zinx font-display text-sm font-bold">
                        {editingApkId ? 'Edit APK Entry' : 'Add / Customize APK Entry'}
                      </h3>
                      <div className="flex items-center gap-2">
                        {apks.length > 0 && (
                          confirmClearTarget === 'apks' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleConfirmedClear('apks')}
                                className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                              >
                                Confirm Delete All
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmClearTarget(null)}
                                className="cursor-pointer rounded-lg px-2 py-1 text-xs text-zinc-400 hover:text-white"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmClearTarget('apks')}
                              className="cursor-pointer rounded-lg border border-rose-500/35 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-950/50"
                            >
                              Delete All APKs
                            </button>
                          )
                        )}
                        {editingApkId && (
                          <button
                            type="button"
                            onClick={resetApkForm}
                            className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-white"
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        placeholder="App Name *"
                        value={apkName}
                        onChange={(e) => setApkName(e.target.value)}
                        className={inputClass}
                      />
                      <input
                        type="text"
                        placeholder="Package ID (com.example.app)"
                        value={apkPkg}
                        onChange={(e) => setApkPkg(e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          placeholder="Version"
                          value={apkVer}
                          onChange={(e) => setApkVer(e.target.value)}
                          className={`${inputClass} font-mono`}
                        />
                        <input
                          type="number"
                          step="0.1"
                          placeholder="Size MB"
                          value={apkSize}
                          onChange={(e) => setApkSize(e.target.value)}
                          className={`${inputClass} font-mono`}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                      <select
                        value={apkCat}
                        onChange={(e) => setApkCat(e.target.value as Exclude<ApkCategory, 'All'>)}
                        className={inputClass}
                      >
                        {APK_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>

                      <select
                        aria-label="APK Folder"
                        value={apkFolderId}
                        onChange={(e) => setApkFolderId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Folder: None</option>
                        {folders
                          .filter((f) => f.scope === 'apk')
                          .sort((a, b) => a.sortOrder - b.sortOrder)
                          .map((f) => (
                            <option key={f.id} value={f.id}>
                              Folder: {f.name}
                            </option>
                          ))}
                      </select>

                      <select
                        value={apkColor}
                        onChange={(e) => setApkColor(e.target.value as RowColorTheme)}
                        className={inputClass}
                      >
                        {ROW_COLOR_THEMES.map((colorKey) => (
                          <option key={colorKey} value={colorKey}>
                            Color: {ROW_COLOR_MAP[colorKey].label}
                          </option>
                        ))}
                      </select>

                      <input
                        type="text"
                        placeholder="Min Android"
                        value={apkAndroid}
                        onChange={(e) => setApkAndroid(e.target.value)}
                        className={inputClass}
                      />

                      <input
                        type="number"
                        placeholder="Sort Order"
                        value={apkOrder}
                        onChange={(e) => setApkOrder(e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <input
                      type="text"
                      placeholder="Short App Summary *"
                      value={apkSummary}
                      onChange={(e) => setApkSummary(e.target.value)}
                      className={inputClass}
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <textarea
                        rows={3}
                        placeholder="What's Inside the App (one feature per line)"
                        value={apkInsideText}
                        onChange={(e) => setApkInsideText(e.target.value)}
                        className="w-full rounded-xl border border-white/12 bg-[#08090C] p-3 text-xs text-violet-100 placeholder:text-zinc-500 focus:border-blue-500/70 focus:outline-none"
                      />
                      <textarea
                        rows={3}
                        placeholder="Install / Usage Guide (step-by-step notes shown in Preview)"
                        aria-label="APK Install and Usage Guide"
                        value={apkGuideText}
                        onChange={(e) => setApkGuideText(e.target.value)}
                        className="w-full rounded-xl border border-white/12 bg-[#08090C] p-3 text-xs text-sky-100 placeholder:text-zinc-500 focus:border-sky-500/70 focus:outline-none"
                      />
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <input
                        type="text"
                        placeholder="Custom Download URL (auto-filled on file upload)"
                        value={apkUrl}
                        onChange={(e) => setApkUrl(e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                      <input
                        type="text"
                        placeholder="Video Tutorial URL (https://youtube.com/...)"
                        aria-label="APK Video Tutorial URL"
                        value={apkTutorialUrl}
                        onChange={(e) => setApkTutorialUrl(e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label
                          htmlFor="apk-whats-new-textarea"
                          className="text-xs font-semibold text-emerald-300"
                        >
                          What&apos;s New / Release Notes (one change per line)
                        </label>
                        {editingApkId && (
                          <button
                            type="button"
                            onClick={handleArchiveCurrentVersion}
                            data-testid="archive-current-version-btn"
                            className="cursor-pointer inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border border-amber-500/40 bg-amber-950/40 px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-amber-900/50"
                          >
                            <Archive className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Archive v{apkVer || 'current'} → History</span>
                          </button>
                        )}
                      </div>
                      <textarea
                        id="apk-whats-new-textarea"
                        rows={3}
                        placeholder={"Added dark mode widgets\nFixed login crash on Android 14\nFaster export speed"}
                        value={apkChangelog}
                        onChange={(e) => setApkChangelog(e.target.value)}
                        className="w-full rounded-xl border border-emerald-500/25 bg-[#08090C] p-3 text-xs text-emerald-100 placeholder:text-zinc-500 focus:border-emerald-500/70 focus:outline-none"
                      />
                    </div>

                    <div
                      data-testid="admin-version-history-section"
                      className="rounded-xl border border-white/10 bg-[#08090C] p-3.5 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                          <History className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                          <span>Version History ({apkVersionHistory.length}/10 older versions)</span>
                        </span>
                        <span className="text-[11px] text-zinc-400">
                          {apkIsPremium
                            ? 'Premium ON: older download links stay hidden from visitors'
                            : 'Shown inside Preview modal with direct download buttons'}
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                        <input
                          type="text"
                          placeholder="Version (e.g. 1.2.0)"
                          aria-label="Older version number"
                          value={histVer}
                          onChange={(e) => setHistVer(e.target.value)}
                          className={`${inputClass} font-mono`}
                        />
                        <input
                          type="text"
                          placeholder="Date (e.g. Dec 2026)"
                          aria-label="Older version date"
                          value={histDate}
                          onChange={(e) => setHistDate(e.target.value)}
                          className={inputClass}
                        />
                        <input
                          type="number"
                          step="0.1"
                          min="0"
                          placeholder="Size MB"
                          aria-label="Older version size in MB"
                          value={histSize}
                          onChange={(e) => setHistSize(e.target.value)}
                          className={`${inputClass} font-mono`}
                        />
                        <input
                          type="text"
                          placeholder="Android (e.g. 9+)"
                          aria-label="Older version minimum Android"
                          value={histAndroid}
                          onChange={(e) => setHistAndroid(e.target.value)}
                          className={inputClass}
                        />
                      </div>

                      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                        <input
                          type="text"
                          placeholder="Download URL for this older version (https://...)"
                          aria-label="Older version download URL"
                          value={histUrl}
                          onChange={(e) => setHistUrl(e.target.value)}
                          className={`${inputClass} font-mono`}
                        />
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            placeholder="Short changelog note"
                            aria-label="Older version notes"
                            value={histNotes}
                            onChange={(e) => setHistNotes(e.target.value)}
                            className={`${inputClass} flex-1`}
                          />
                          <button
                            type="button"
                            onClick={handleAddVersionHistoryEntry}
                            data-testid="add-version-history-btn"
                            className="cursor-pointer min-h-[40px] shrink-0 rounded-xl border border-amber-500/40 bg-amber-950/50 px-3 text-xs font-semibold text-amber-200 hover:bg-amber-900/60"
                          >
                            + Add
                          </button>
                        </div>
                      </div>

                      {apkVersionHistory.length > 0 && (
                        <div className="space-y-2 pt-1">
                          {apkVersionHistory.map((ver, idx) => (
                            <div
                              key={`hist-${ver.version}-${idx}`}
                              className="flex flex-wrap items-start justify-between gap-2 rounded-lg border border-white/10 bg-[#10131A] p-2.5 text-xs"
                            >
                              <div className="min-w-0 flex-1">
                                <p className="font-mono font-semibold text-amber-300">
                                  v{ver.version}
                                  {ver.dateLabel && (
                                    <span className="ml-2 font-sans font-normal text-zinc-400">
                                      {ver.dateLabel}
                                    </span>
                                  )}
                                  {ver.sizeMb > 0 && (
                                    <span className="ml-2 font-normal text-zinc-400">
                                      · {ver.sizeMb.toFixed(1)} MB
                                    </span>
                                  )}
                                  {ver.minAndroid && (
                                    <span className="ml-2 font-normal text-zinc-400">
                                      · {ver.minAndroid}
                                    </span>
                                  )}
                                </p>
                                {ver.notes && (
                                  <p className="mt-0.5 text-[11px] text-zinc-300 line-clamp-2">
                                    {ver.notes}
                                  </p>
                                )}
                                {ver.downloadUrl && (
                                  <p className="mt-0.5 truncate font-mono text-[10px] text-sky-300/80">
                                    {ver.downloadUrl}
                                  </p>
                                )}
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  setApkVersionHistory((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label={`Remove version ${ver.version}`}
                                className="cursor-pointer rounded-lg border border-rose-500/30 bg-rose-950/40 p-1.5 text-rose-300 hover:bg-rose-900/60"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#08090C] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                          <ImagePlus className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                          <span>Preview Screenshots ({apkScreenshots.length}/4)</span>
                        </span>
                        <label className="cursor-pointer inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-violet-500/40 bg-violet-950/50 px-3 py-1 text-xs font-semibold text-violet-200 hover:bg-violet-900/60">
                          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isUploadingMedia ? 'Uploading...' : 'Upload Images'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            multiple
                            disabled={isUploadingMedia || apkScreenshots.length >= 4}
                            onChange={(e) => void handleUploadScreenshotFiles(e, 'apk')}
                            data-testid="admin-apk-media-input"
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="Or paste screenshot image URL (https://...)"
                          value={apkShotUrlInput}
                          onChange={(e) => setApkShotUrlInput(e.target.value)}
                          className={`${inputClass} flex-1 font-mono`}
                        />
                        <button
                          type="button"
                          onClick={() => handleAddScreenshotUrl('apk')}
                          className="cursor-pointer min-h-[40px] rounded-xl border border-white/12 bg-[#171A22] px-3 text-xs font-semibold text-zinc-200 hover:bg-[#222734]"
                        >
                          Add URL
                        </button>
                      </div>

                      {apkScreenshots.length > 0 && (
                        <div className="flex flex-wrap gap-2.5">
                          {apkScreenshots.map((shotUrl, idx) => (
                            <div
                              key={`apk-shot-${idx}`}
                              className="group relative h-16 w-24 overflow-hidden rounded-lg border border-white/15 bg-[#101218]"
                            >
                              <img
                                src={shotUrl}
                                alt={`APK screenshot ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setApkScreenshots((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label={`Remove screenshot ${idx + 1}`}
                                className="cursor-pointer absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-500"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-200">
                          <input
                            type="checkbox"
                            checked={apkPublished}
                            onChange={(e) => setApkPublished(e.target.checked)}
                            className="h-4 w-4 accent-blue-500"
                          />
                          <span className="text-shimmer-zinx-soft">Published (Visible to Visitors)</span>
                        </label>

                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-violet-300">
                          <input
                            type="checkbox"
                            checked={apkIsPinned}
                            onChange={(e) => setApkIsPinned(e.target.checked)}
                            className="h-4 w-4 accent-violet-500"
                          />
                          <span className="text-shimmer-zinx">Pin to Top</span>
                        </label>

                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-amber-400">
                          <input
                            type="checkbox"
                            checked={apkIsPremium}
                            onChange={(e) => setApkIsPremium(e.target.checked)}
                            className="h-4 w-4 accent-amber-500"
                          />
                          <span className="text-shimmer-zinx">Premium (WhatsApp Lock)</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={isSaving}
                        className={`cursor-pointer tap-lively btn-3d inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white ${theme.primaryBg} ${theme.primaryHover}`}
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span className="text-shimmer-zinx-on-btn">{editingApkId ? 'Update APK' : 'Publish APK Entry'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {apks.length === 0 ? (
                      <p className="text-shimmer-zinx-soft py-6 text-center text-xs">
                        No APKs yet. Upload an .apk file above or create an entry.
                      </p>
                    ) : (
                      apks.map((apk) => {
                        const rowColor = ROW_COLOR_MAP[apk.colorTheme];
                        return (
                          <div
                            key={apk.id}
                            style={{ boxShadow: `0 10px 24px -12px ${rowColor.glowRgba}` }}
                            className={`line-enter card-3d-obsidian flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${rowColor.obsidianBorder}`}
                          >
                            <div className="min-w-0">
                              <p className="font-display text-sm font-bold truncate">
                                <span className={rowColor.obsidianIconText}>● </span>
                                <span className="text-shimmer-zinx">{apk.name}</span>{' '}
                                {apk.isPinned && (
                                  <span className="text-xs font-semibold text-violet-300">
                                    · Pinned{' '}
                                  </span>
                                )}
                                {apk.isPremium && (
                                  <span className="text-shimmer-zinx text-xs font-semibold">
                                    · Premium{' '}
                                  </span>
                                )}
                                <span className="text-shimmer-zinx-soft font-mono text-xs font-normal">
                                  v{apk.version} · #{apk.sortOrder}
                                </span>
                              </p>
                              <p className="text-shimmer-zinx-soft text-xs truncate">
                                {apk.downloadsCount ?? 0} downloads · {apk.likesCount ?? 0} likes · {apk.minAndroid} · {(apk.versionHistory || []).length > 0 ? `${(apk.versionHistory || []).length} old vers · ` : ''}{apk.whatsInside.length} inside · {(apk.screenshots || []).length} shots · {apk.isPublished ? 'Published' : 'Hidden Draft'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void onSaveApk({ ...apk, isPinned: !apk.isPinned }, false).catch(
                                    (err) => showError(formatAdminError(err, 'Failed to update APK.'))
                                  )
                                }
                                aria-label={apk.isPinned ? `Unpin ${apk.name}` : `Pin ${apk.name}`}
                                className={`cursor-pointer rounded-lg border p-2 text-xs ${
                                  apk.isPinned
                                    ? 'border-violet-500/45 bg-violet-950/50 text-violet-300'
                                    : 'border-white/12 bg-[#1A1D24] text-zinc-400 hover:text-violet-300'
                                }`}
                              >
                                <Pin className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void onSaveApk({ ...apk, isPremium: !apk.isPremium }, false).catch(
                                    (err) => showError(formatAdminError(err, 'Failed to update APK.'))
                                  )
                                }
                                aria-label={apk.isPremium ? `Remove Premium from ${apk.name}` : `Mark ${apk.name} Premium`}
                                className={`cursor-pointer rounded-lg border p-2 text-xs ${
                                  apk.isPremium
                                    ? 'border-amber-500/45 bg-amber-950/50 text-amber-400'
                                    : 'border-white/12 bg-[#1A1D24] text-zinc-400 hover:text-amber-300'
                                }`}
                              >
                                <Crown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void onSaveApk({ ...apk, isPublished: !apk.isPublished }, false).catch(
                                    (err) => showError(formatAdminError(err, 'Failed to update APK.'))
                                  )
                                }
                                aria-label={apk.isPublished ? `Hide ${apk.name}` : `Publish ${apk.name}`}
                                className="cursor-pointer rounded-lg border border-white/12 bg-[#1A1D24] p-2 text-xs text-white hover:bg-[#242834]"
                              >
                                {apk.isPublished ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => loadApkIntoForm(apk)}
                                className="cursor-pointer rounded-lg border border-white/12 bg-[#1A1D24] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#242834]"
                              >
                                <span className="text-shimmer-zinx-soft">Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void onDeleteApk(apk)
                                    .then(() => showToast('APK deleted.'))
                                    .catch((err) =>
                                      showError(err instanceof Error ? err.message : 'Delete failed.')
                                    )
                                }
                                aria-label={`Delete ${apk.name}`}
                                className="cursor-pointer rounded-lg bg-rose-600 p-2 text-white hover:bg-rose-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'prompts' && (
                <div className="space-y-6">
                  <form
                    onSubmit={handleSavePromptForm}
                    className="rounded-2xl border border-white/10 bg-[#0C0E13] p-5 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h3 className="text-shimmer-zinx font-display text-sm font-bold">
                        {editingPromptId ? 'Edit Prompt / Code Template' : 'Add Prompt / Code Template'}
                      </h3>
                      <div className="flex items-center gap-2">
                        {prompts.length > 0 && (
                          confirmClearTarget === 'prompts' ? (
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => void handleConfirmedClear('prompts')}
                                className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white"
                              >
                                Confirm Delete All
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmClearTarget(null)}
                                className="cursor-pointer rounded-lg px-2 py-1 text-xs text-zinc-400 hover:text-white"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmClearTarget('prompts')}
                              className="cursor-pointer rounded-lg border border-rose-500/35 px-2.5 py-1 text-xs font-semibold text-rose-300 hover:bg-rose-950/50"
                            >
                              Delete All Prompts
                            </button>
                          )
                        )}
                        {editingPromptId && (
                          <button
                            type="button"
                            onClick={resetPromptForm}
                            className="cursor-pointer rounded-lg px-2.5 py-1.5 text-xs font-medium text-zinc-400 hover:text-white"
                          >
                            Cancel Edit
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                      <input
                        type="text"
                        placeholder="Prompt Title *"
                        aria-label="Prompt Title"
                        value={promptTitle}
                        onChange={(e) => setPromptTitle(e.target.value)}
                        className={inputClass}
                      />
                      <select
                        aria-label="Prompt Category"
                        value={promptCat}
                        onChange={(e) => setPromptCat(e.target.value as Exclude<PromptCategory, 'All'>)}
                        className={inputClass}
                      >
                        {PROMPT_CATEGORIES.filter((c) => c !== 'All').map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <select
                        aria-label="Prompt Folder"
                        value={promptFolderId}
                        onChange={(e) => setPromptFolderId(e.target.value)}
                        className={inputClass}
                      >
                        <option value="">Folder: None</option>
                        {folders
                          .filter((f) => f.scope === 'prompt')
                          .sort((a, b) => a.sortOrder - b.sortOrder)
                          .map((f) => (
                            <option key={f.id} value={f.id}>
                              Folder: {f.name}
                            </option>
                          ))}
                      </select>
                      <select
                        aria-label="Prompt Color"
                        value={promptColor}
                        onChange={(e) => setPromptColor(e.target.value as RowColorTheme)}
                        className={inputClass}
                      >
                        {ROW_COLOR_THEMES.map((colorKey) => (
                          <option key={colorKey} value={colorKey}>
                            Color: {ROW_COLOR_MAP[colorKey].label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      <input
                        type="text"
                        placeholder="Target / Model"
                        aria-label="Prompt Model Target"
                        value={promptModel}
                        onChange={(e) => setPromptModel(e.target.value)}
                        className={inputClass}
                      />
                      <input
                        type="text"
                        placeholder="Short Summary *"
                        aria-label="Prompt Summary"
                        value={promptSummary}
                        onChange={(e) => setPromptSummary(e.target.value)}
                        className={inputClass}
                      />
                      <input
                        type="number"
                        placeholder="Sort Order"
                        aria-label="Prompt Sort Order"
                        value={promptOrder}
                        onChange={(e) => setPromptOrder(e.target.value)}
                        className={`${inputClass} font-mono`}
                      />
                    </div>

                    <textarea
                      rows={5}
                      placeholder="Full Prompt or Code Content *"
                      aria-label="Full Prompt or Code Text"
                      value={promptBody}
                      onChange={(e) => setPromptBody(e.target.value)}
                      className="w-full rounded-xl border border-white/12 bg-[#08090C] p-3 font-mono text-xs leading-relaxed text-violet-100 placeholder:text-zinc-500 focus:border-emerald-500/70 focus:outline-none"
                    />

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <textarea
                        rows={2}
                        placeholder="Usage Guide / Tips (shown when visitor taps Preview)"
                        aria-label="Prompt Usage Guide"
                        value={promptGuideText}
                        onChange={(e) => setPromptGuideText(e.target.value)}
                        className="w-full rounded-xl border border-white/12 bg-[#08090C] p-3 text-xs text-sky-100 placeholder:text-zinc-500 focus:border-sky-500/70 focus:outline-none"
                      />
                      <div className="flex flex-col justify-between gap-2">
                        <div className="relative">
                          <PlayCircle
                            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-sky-400"
                            aria-hidden="true"
                          />
                          <input
                            type="text"
                            placeholder="Video Tutorial URL (https://youtube.com/...)"
                            aria-label="Prompt Video Tutorial URL"
                            value={promptTutorialUrl}
                            onChange={(e) => setPromptTutorialUrl(e.target.value)}
                            className={`${inputClass} pl-8 font-mono`}
                          />
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-white/10 bg-[#08090C] p-3.5 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
                          <ImagePlus className="h-3.5 w-3.5 text-emerald-300" aria-hidden="true" />
                          <span>Preview Screenshots ({promptScreenshots.length}/4)</span>
                        </span>
                        <label className="cursor-pointer inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-emerald-500/40 bg-emerald-950/50 px-3 py-1 text-xs font-semibold text-emerald-200 hover:bg-emerald-900/60">
                          <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{isUploadingMedia ? 'Uploading...' : 'Upload Images'}</span>
                          <input
                            type="file"
                            accept="image/png,image/jpeg,image/webp,image/gif"
                            multiple
                            disabled={isUploadingMedia || promptScreenshots.length >= 4}
                            onChange={(e) => void handleUploadScreenshotFiles(e, 'prompt')}
                            data-testid="admin-prompt-media-input"
                            className="sr-only"
                          />
                        </label>
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          placeholder="Or paste screenshot image URL (https://...)"
                          value={promptShotUrlInput}
                          onChange={(e) => setPromptShotUrlInput(e.target.value)}
                          className={`${inputClass} flex-1 font-mono`}
                        />
                        <button
                          type="button"
                          onClick={() => handleAddScreenshotUrl('prompt')}
                          className="cursor-pointer min-h-[40px] rounded-xl border border-white/12 bg-[#171A22] px-3 text-xs font-semibold text-zinc-200 hover:bg-[#222734]"
                        >
                          Add URL
                        </button>
                      </div>

                      {promptScreenshots.length > 0 && (
                        <div className="flex flex-wrap gap-2.5">
                          {promptScreenshots.map((shotUrl, idx) => (
                            <div
                              key={`prompt-shot-${idx}`}
                              className="group relative h-16 w-24 overflow-hidden rounded-lg border border-white/15 bg-[#101218]"
                            >
                              <img
                                src={shotUrl}
                                alt={`Prompt screenshot ${idx + 1}`}
                                className="h-full w-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  setPromptScreenshots((prev) => prev.filter((_, i) => i !== idx))
                                }
                                aria-label={`Remove screenshot ${idx + 1}`}
                                className="cursor-pointer absolute right-1 top-1 flex h-5 w-5 items-center justify-center rounded-full bg-rose-600 text-white hover:bg-rose-500"
                              >
                                <X className="h-3 w-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-zinc-200">
                          <input
                            type="checkbox"
                            checked={promptPublished}
                            onChange={(e) => setPromptPublished(e.target.checked)}
                            className="h-4 w-4 accent-emerald-500"
                          />
                          <span className="text-shimmer-zinx-soft">Published (Visible to Visitors)</span>
                        </label>

                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-violet-300">
                          <input
                            type="checkbox"
                            checked={promptIsPinned}
                            onChange={(e) => setPromptIsPinned(e.target.checked)}
                            className="h-4 w-4 accent-violet-500"
                          />
                          <span className="text-shimmer-zinx">Pin to Top</span>
                        </label>

                        <label className="flex cursor-pointer items-center gap-2 text-xs font-semibold text-amber-400">
                          <input
                            type="checkbox"
                            checked={promptIsPremium}
                            onChange={(e) => setPromptIsPremium(e.target.checked)}
                            className="h-4 w-4 accent-amber-500"
                          />
                          <span className="text-shimmer-zinx">Premium (WhatsApp Lock)</span>
                        </label>
                      </div>

                      <button
                        type="submit"
                        disabled={isSaving}
                        className="cursor-pointer tap-lively btn-3d inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
                      >
                        <Plus className="h-4 w-4" aria-hidden="true" />
                        <span className="text-shimmer-zinx-on-btn">{editingPromptId ? 'Update Prompt' : 'Publish Prompt'}</span>
                      </button>
                    </div>
                  </form>

                  <div className="space-y-2.5">
                    {prompts.length === 0 ? (
                      <p className="text-shimmer-zinx-soft py-6 text-center text-xs">
                        No prompts published yet. Add a prompt or code snippet above.
                      </p>
                    ) : (
                      prompts.map((p) => {
                        const rowColor = ROW_COLOR_MAP[p.colorTheme];
                        return (
                          <div
                            key={p.id}
                            style={{ boxShadow: `0 10px 24px -12px ${rowColor.glowRgba}` }}
                            className={`line-enter card-3d-obsidian flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${rowColor.obsidianBorder}`}
                          >
                            <div className="min-w-0">
                              <p className="font-display text-sm font-bold truncate">
                                <span className={rowColor.obsidianIconText}>● </span>
                                <span className="text-shimmer-zinx">{p.title}</span>{' '}
                                {p.isPinned && (
                                  <span className="text-xs font-semibold text-violet-300">
                                    · Pinned{' '}
                                  </span>
                                )}
                                {p.isPremium && (
                                  <span className="text-shimmer-zinx text-xs font-semibold">
                                    · Premium{' '}
                                  </span>
                                )}
                                <span className="text-shimmer-zinx-soft font-mono text-xs font-normal">
                                  #{p.sortOrder}
                                </span>
                              </p>
                              <p className="text-shimmer-zinx-soft text-xs truncate">
                                {p.copiesCount ?? 0} copies · {p.likesCount ?? 0} likes · {p.category} · {p.modelTarget} · {(p.screenshots || []).length} shots · {p.isPublished ? 'Published' : 'Hidden Draft'}
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  void onSavePrompt({ ...p, isPinned: !p.isPinned }, false).catch(
                                    (err) => showError(formatAdminError(err, 'Failed to update prompt.'))
                                  )
                                }
                                aria-label={p.isPinned ? `Unpin ${p.title}` : `Pin ${p.title}`}
                                className={`cursor-pointer rounded-lg border p-2 text-xs ${
                                  p.isPinned
                                    ? 'border-violet-500/45 bg-violet-950/50 text-violet-300'
                                    : 'border-white/12 bg-[#1A1D24] text-zinc-400 hover:text-violet-300'
                                }`}
                              >
                                <Pin className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void onSavePrompt({ ...p, isPremium: !p.isPremium }, false).catch(
                                    (err) => showError(formatAdminError(err, 'Failed to update prompt.'))
                                  )
                                }
                                aria-label={p.isPremium ? `Remove Premium from ${p.title}` : `Mark ${p.title} Premium`}
                                className={`cursor-pointer rounded-lg border p-2 text-xs ${
                                  p.isPremium
                                    ? 'border-amber-500/45 bg-amber-950/50 text-amber-400'
                                    : 'border-white/12 bg-[#1A1D24] text-zinc-400 hover:text-amber-300'
                                }`}
                              >
                                <Crown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void onSavePrompt({ ...p, isPublished: !p.isPublished }, false).catch(
                                    (err) => showError(formatAdminError(err, 'Failed to update prompt.'))
                                  )
                                }
                                aria-label={p.isPublished ? `Hide ${p.title}` : `Publish ${p.title}`}
                                className="cursor-pointer rounded-lg border border-white/12 bg-[#1A1D24] p-2 text-xs text-white hover:bg-[#242834]"
                              >
                                {p.isPublished ? (
                                  <Eye className="h-3.5 w-3.5" />
                                ) : (
                                  <EyeOff className="h-3.5 w-3.5 text-amber-400" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => loadPromptIntoForm(p)}
                                className="cursor-pointer rounded-lg border border-white/12 bg-[#1A1D24] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#242834]"
                              >
                                <span className="text-shimmer-zinx-soft">Edit</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  void onDeletePrompt(p)
                                    .then(() => showToast('Prompt deleted.'))
                                    .catch((err) =>
                                      showError(err instanceof Error ? err.message : 'Delete failed.')
                                    )
                                }
                                aria-label={`Delete ${p.title}`}
                                className="cursor-pointer rounded-lg bg-rose-600 p-2 text-white hover:bg-rose-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
              {activeTab === 'requests' && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#0C0E13] p-4">
                    <div>
                      <h3 className="text-shimmer-zinx font-display text-sm font-bold">
                        Visitor Requests &amp; Feedback ({requests.length})
                      </h3>
                      <p className="text-shimmer-zinx-soft mt-0.5 text-xs">
                        Private inbox — only visible when Admin Panel is unlocked.
                      </p>
                    </div>
                    {requests.length > 0 && (
                      confirmClearTarget === 'requests' ? (
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => void handleConfirmedClear('requests')}
                            className="cursor-pointer rounded-lg bg-rose-600 px-2.5 py-1.5 text-xs font-semibold text-white"
                          >
                            Confirm Delete All
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmClearTarget(null)}
                            className="cursor-pointer rounded-lg px-2 py-1 text-xs text-zinc-400 hover:text-white"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmClearTarget('requests')}
                          className="cursor-pointer rounded-lg border border-rose-500/35 px-3 py-1.5 text-xs font-semibold text-rose-300 hover:bg-rose-950/50"
                        >
                          Delete All Requests
                        </button>
                      )
                    )}
                  </div>

                  {requests.length === 0 ? (
                    <p className="text-shimmer-zinx-soft py-10 text-center text-xs">
                      No requests or feedback submitted yet.
                    </p>
                  ) : (
                    <div className="space-y-2.5">
                      {requests.map((reqItem) => {
                        const isDone = reqItem.status === 'done';
                        const dateLabel = reqItem.createdAt
                          ? new Date(reqItem.createdAt).toLocaleString()
                          : '';
                        return (
                          <div
                            key={reqItem.id}
                            className={`line-enter card-3d-obsidian flex flex-col gap-3 rounded-xl border p-4 sm:flex-row sm:items-start sm:justify-between ${
                              isDone ? 'border-emerald-500/30 opacity-80' : 'border-violet-500/35'
                            }`}
                          >
                            <div className="min-w-0 space-y-1">
                              <div className="flex flex-wrap items-center gap-2 text-xs">
                                <span className="font-mono uppercase font-semibold text-violet-300">
                                  {reqItem.kind}
                                </span>
                                <span aria-hidden="true">·</span>
                                <span className={isDone ? 'text-emerald-400 font-semibold' : 'text-amber-400 font-semibold'}>
                                  {isDone ? 'Done' : 'Pending'}
                                </span>
                                {reqItem.contact && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-shimmer-zinx-soft font-mono">{reqItem.contact}</span>
                                  </>
                                )}
                                {dateLabel && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="text-zinc-500 text-[11px]">{dateLabel}</span>
                                  </>
                                )}
                              </div>
                              <p className="text-shimmer-zinx font-display text-sm font-bold">
                                {reqItem.title}
                              </p>
                              <p className="text-shimmer-zinx-soft text-xs leading-relaxed whitespace-pre-wrap">
                                {reqItem.details}
                              </p>
                            </div>

                            <div className="flex items-center gap-2 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  void onUpdateRequestStatus(
                                    reqItem.id,
                                    isDone ? 'pending' : 'done'
                                  )
                                    .then(() => showToast(isDone ? 'Marked Pending.' : 'Marked Done.'))
                                    .catch((err) =>
                                      showError(err instanceof Error ? err.message : 'Update failed.')
                                    )
                                }
                                className={`cursor-pointer inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold ${
                                  isDone
                                    ? 'border-emerald-500/40 bg-emerald-950/50 text-emerald-300'
                                    : 'border-white/12 bg-[#1A1D24] text-zinc-200 hover:bg-[#242834]'
                                }`}
                              >
                                {isDone ? (
                                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                ) : (
                                  <Clock className="h-3.5 w-3.5 text-amber-300" aria-hidden="true" />
                                )}
                                <span>{isDone ? 'Done' : 'Mark Done'}</span>
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  void onDeleteRequest(reqItem.id)
                                    .then(() => showToast('Request deleted.'))
                                    .catch((err) =>
                                      showError(err instanceof Error ? err.message : 'Delete failed.')
                                    )
                                }
                                aria-label={`Delete request ${reqItem.title}`}
                                className="cursor-pointer rounded-lg bg-rose-600 p-2 text-white hover:bg-rose-500"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
