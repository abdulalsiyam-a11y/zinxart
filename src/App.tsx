import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged, signInWithPopup, signOut } from 'firebase/auth';
import { CheckCircle2, ExternalLink, Send, Share2, Youtube } from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AnnouncementBar } from './components/AnnouncementBar';
import { DetailModal } from './components/DetailModal';
import { FloatingSupportButton } from './components/FloatingSupportButton';
import { OfflineIndicator } from './components/PWAInstallButton';
import { PremiumModal, PremiumTarget } from './components/PremiumModal';
import { RequestModal } from './components/RequestModal';
import { TopBar } from './components/TopBar';
import { TopModeSwitcher } from './components/TopModeSwitcher';
import { WorkspaceSection } from './components/WorkspaceSection';
import { auth, formatFirebaseAuthError, googleProvider } from './firebase';
import {
  adjustApkLikesInFirestore,
  adjustPromptLikesInFirestore,
  checkIsFirebaseAdmin,
  clearFirestoreTarget,
  createRequestInFirestore,
  deleteApkFromFirestore,
  deleteFolderFromFirestore,
  deletePromptFromFirestore,
  deleteRequestFromFirestore,
  incrementApkDownloadInFirestore,
  incrementPromptCopyInFirestore,
  saveApkToFirestore,
  saveFolderToFirestore,
  savePromptToFirestore,
  saveSiteConfigToFirestore,
  subscribeApks,
  subscribeFolders,
  subscribePrompts,
  subscribeRequests,
  subscribeSiteConfig,
  updateRequestStatusInFirestore,
} from './services/firestoreWorkspace';
import {
  ApkCategory,
  ApkItem,
  DEFAULT_SITE_CONFIG,
  FolderItem,
  HubMode,
  LanguageCode,
  PromptCategory,
  PromptItem,
  SiteConfig,
  SortOption,
  UploadQueueItem,
  UserRequestItem,
  buildPromptDownloadFile,
  deriveAppNameFromApkFile,
  filterApkItems,
  filterPromptItems,
  isSafeExternalHttpUrl,
  parseInitialMode,
  pickColorForIndex,
} from './utils/catalog';
import { getUiStrings } from './utils/i18n';

const LEGACY_KEYS = [
  'vaultstudio_config_v2',
  'vaultstudio_folders_v2',
  'vaultstudio_apks_v2',
  'vaultstudio_prompts_v2',
];

const LANG_STORAGE_KEY = 'zinxart_lang_v1';
const LIKES_STORAGE_KEY = 'zinxart_likes_v1';

function readInitialLanguage(): LanguageCode {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'bn' || saved === 'en') return saved;
  } catch {
    // Ignore storage errors
  }
  return 'en';
}

function readInitialLikes(): Record<string, boolean> {
  try {
    const raw = window.localStorage.getItem(LIKES_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as unknown;
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, boolean>;
      }
    }
  } catch {
    // Ignore storage errors
  }
  return {};
}

export default function App() {
  const [config, setConfig] = useState<SiteConfig>(DEFAULT_SITE_CONFIG);
  const [folders, setFolders] = useState<FolderItem[]>([]);
  const [apks, setApks] = useState<ApkItem[]>([]);
  const [prompts, setPrompts] = useState<PromptItem[]>([]);
  const [requests, setRequests] = useState<UserRequestItem[]>([]);

  const [lang, setLang] = useState<LanguageCode>(() => readInitialLanguage());
  const strings = useMemo(() => getUiStrings(lang), [lang]);
  const [likedIds, setLikedIds] = useState<Record<string, boolean>>(() => readInitialLikes());

  const [activeMode, setActiveMode] = useState<HubMode>(() =>
    parseInitialMode(window.location.search, window.location.hash, DEFAULT_SITE_CONFIG.defaultMode)
  );

  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState(false);
  const [isWrongAdminAccount, setIsWrongAdminAccount] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('featured');
  const [apkCategory, setApkCategory] = useState<ApkCategory>('All');
  const [promptCategory, setPromptCategory] = useState<PromptCategory>('All');
  const [selectedApkFolderId, setSelectedApkFolderId] = useState<string>('all');
  const [selectedPromptFolderId, setSelectedPromptFolderId] = useState<string>('all');

  const [showUploaderPanel, setShowUploaderPanel] = useState(false);
  const [uploadQueue, setUploadQueue] = useState<UploadQueueItem[]>([]);
  const [selectedApk, setSelectedApk] = useState<ApkItem | null>(null);
  const [selectedPrompt, setSelectedPrompt] = useState<PromptItem | null>(null);
  const [premiumTarget, setPremiumTarget] = useState<PremiumTarget | null>(null);
  const [isRequestOpen, setIsRequestOpen] = useState(false);
  const [dismissedNoticeText, setDismissedNoticeText] = useState<string | null>(null);
  const [isAdminOpen, setIsAdminOpen] = useState(false);
  const [copiedPromptId, setCopiedPromptId] = useState<string | null>(null);
  const [copiedApkId, setCopiedApkId] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string>('');
  const initialModeAppliedRef = useRef(false);

  const notify = (msg: string) => {
    setToastMessage(msg);
    window.setTimeout(() => {
      setToastMessage((cur) => (cur === msg ? '' : cur));
    }, 3000);
  };

  const handleChangeLang = (nextLang: LanguageCode) => {
    setLang(nextLang);
    try {
      window.localStorage.setItem(LANG_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage errors
    }
  };

  // Clear old local demo keys once
  useEffect(() => {
    try {
      for (const key of LEGACY_KEYS) {
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage errors
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', config.surfaceMode === 'dark');
  }, [config.surfaceMode]);

  // Firebase Auth Readiness Gate
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setIsAdminAuthenticated(false);
        setIsWrongAdminAccount(false);
        setAuthReady(true);
        return;
      }
      try {
        const isAdmin = await checkIsFirebaseAdmin(user);
        setIsAdminAuthenticated(isAdmin);
        setIsWrongAdminAccount(!isAdmin);
      } catch {
        setIsAdminAuthenticated(false);
        setIsWrongAdminAccount(true);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  // Real-time Cloud Firestore subscriptions (gated on authReady)
  useEffect(() => {
    if (!authReady) return;

    const unsubConfig = subscribeSiteConfig((nextCfg) => {
      setConfig(nextCfg);
      if (!initialModeAppliedRef.current) {
        initialModeAppliedRef.current = true;
        setActiveMode(parseInitialMode(window.location.search, window.location.hash, nextCfg.defaultMode));
      }
    });

    const unsubFolders = subscribeFolders(setFolders);
    const unsubApks = subscribeApks(isAdminAuthenticated, setApks);
    const unsubPrompts = subscribePrompts(isAdminAuthenticated, setPrompts);
    const unsubRequests = subscribeRequests(isAdminAuthenticated, setRequests);

    return () => {
      unsubConfig();
      unsubFolders();
      unsubApks();
      unsubPrompts();
      unsubRequests();
    };
  }, [authReady, isAdminAuthenticated]);

  const getAuthToken = useCallback(async (): Promise<string | null> => {
    const current = auth.currentUser;
    if (!current) return null;
    try {
      return await current.getIdToken();
    } catch {
      return null;
    }
  }, []);

  const requireVerifiedUid = (): string => {
    const uid = auth.currentUser?.uid;
    if (!uid || !isAdminAuthenticated) {
      throw new Error('Admin Google Sign-In is required.');
    }
    return uid;
  };

  const visibleApks = useMemo(
    () => apks.filter((item) => isAdminAuthenticated || item.isPublished),
    [apks, isAdminAuthenticated]
  );

  const visiblePrompts = useMemo(
    () => prompts.filter((item) => isAdminAuthenticated || item.isPublished),
    [prompts, isAdminAuthenticated]
  );

  const filteredApks = useMemo(
    () =>
      filterApkItems(
        apks,
        searchQuery,
        apkCategory,
        isAdminAuthenticated,
        selectedApkFolderId,
        sortBy
      ),
    [apks, searchQuery, apkCategory, isAdminAuthenticated, selectedApkFolderId, sortBy]
  );

  const filteredPrompts = useMemo(
    () =>
      filterPromptItems(
        prompts,
        searchQuery,
        promptCategory,
        isAdminAuthenticated,
        selectedPromptFolderId,
        sortBy
      ),
    [prompts, searchQuery, promptCategory, isAdminAuthenticated, selectedPromptFolderId, sortBy]
  );

  const handleSignInGoogle = async () => {
    let result;
    try {
      result = await signInWithPopup(auth, googleProvider);
    } catch (error) {
      throw new Error(formatFirebaseAuthError(error));
    }
    const isAdmin = await checkIsFirebaseAdmin(result.user);
    setFirebaseUser(result.user);
    setIsAdminAuthenticated(isAdmin);
    setIsWrongAdminAccount(!isAdmin);
    if (!isAdmin) {
      throw new Error('This Google account does not have Admin access.');
    }
    notify('Signed in as Admin');
  };

  const handleSignOutAdmin = async () => {
    await signOut(auth);
    setFirebaseUser(null);
    setIsAdminAuthenticated(false);
    setIsWrongAdminAccount(false);
    setRequests([]);
  };

  const cleanupUploadedAssets = async (apkOrPrompt: { downloadUrl?: string; screenshots?: string[] }) => {
    const token = await getAuthToken();
    if (!token) return;
    if (apkOrPrompt.downloadUrl && apkOrPrompt.downloadUrl.startsWith('/api/apks/download/')) {
      const key = encodeURIComponent(apkOrPrompt.downloadUrl.slice('/api/apks/download/'.length));
      void fetch(`/api/apks/file/${key}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      }).catch(() => {});
    }
    for (const url of apkOrPrompt.screenshots || []) {
      if (url.startsWith('/api/media/')) {
        const key = encodeURIComponent(url.slice('/api/media/'.length));
        void fetch(`/api/admin/media/${key}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        }).catch(() => {});
      }
    }
  };

  const handleSaveConfig = async (next: SiteConfig) => {
    const uid = requireVerifiedUid();
    const saved = await saveSiteConfigToFirestore(next, uid);
    setConfig(saved);
  };

  const handleSaveFolder = async (folder: FolderItem, isNew = false) => {
    const uid = requireVerifiedUid();
    const saved = await saveFolderToFirestore(folder, uid, isNew);
    setFolders((prev) =>
      prev.some((f) => f.id === saved.id) ? prev.map((f) => (f.id === saved.id ? saved : f)) : [...prev, saved]
    );
  };

  const handleDeleteFolder = async (folder: FolderItem) => {
    requireVerifiedUid();
    await deleteFolderFromFirestore(folder.id);
    setFolders((prev) => prev.filter((f) => f.id !== folder.id));
    setApks((prev) => prev.map((a) => (a.folderId === folder.id ? { ...a, folderId: '' } : a)));
    setPrompts((prev) => prev.map((p) => (p.folderId === folder.id ? { ...p, folderId: '' } : p)));
    if (selectedApkFolderId === folder.id) setSelectedApkFolderId('all');
    if (selectedPromptFolderId === folder.id) setSelectedPromptFolderId('all');
  };

  const handleSaveApk = async (item: ApkItem, isNew = false) => {
    const uid = requireVerifiedUid();
    const saved = await saveApkToFirestore(item, uid, isNew);
    setApks((prev) =>
      prev.some((a) => a.id === saved.id) ? prev.map((a) => (a.id === saved.id ? saved : a)) : [saved, ...prev]
    );
  };

  const handleDeleteApk = async (item: ApkItem) => {
    requireVerifiedUid();
    await deleteApkFromFirestore(item.id);
    void cleanupUploadedAssets(item);
    setApks((prev) => prev.filter((a) => a.id !== item.id));
    if (selectedApk?.id === item.id) setSelectedApk(null);
  };

  const handleSavePrompt = async (item: PromptItem, isNew = false) => {
    const uid = requireVerifiedUid();
    const saved = await savePromptToFirestore(item, uid, isNew);
    setPrompts((prev) =>
      prev.some((p) => p.id === saved.id) ? prev.map((p) => (p.id === saved.id ? saved : p)) : [saved, ...prev]
    );
  };

  const handleDeletePrompt = async (item: PromptItem) => {
    requireVerifiedUid();
    await deletePromptFromFirestore(item.id);
    void cleanupUploadedAssets(item);
    setPrompts((prev) => prev.filter((p) => p.id !== item.id));
    if (selectedPrompt?.id === item.id) setSelectedPrompt(null);
  };

  const handleUpdateRequestStatus = async (id: string, status: 'pending' | 'done') => {
    requireVerifiedUid();
    await updateRequestStatusInFirestore(id, status);
    setRequests((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
  };

  const handleDeleteRequest = async (id: string) => {
    requireVerifiedUid();
    await deleteRequestFromFirestore(id);
    setRequests((prev) => prev.filter((item) => item.id !== id));
  };

  const handleClearTarget = async (target: 'apks' | 'prompts' | 'folders' | 'requests' | 'all') => {
    requireVerifiedUid();
    await clearFirestoreTarget(target);
    if (target === 'apks' || target === 'all') {
      apks.forEach((a) => void cleanupUploadedAssets(a));
      setApks([]);
      setSelectedApk(null);
    }
    if (target === 'prompts' || target === 'all') {
      prompts.forEach((p) => void cleanupUploadedAssets(p));
      setPrompts([]);
      setSelectedPrompt(null);
    }
    if (target === 'folders' || target === 'all') {
      setFolders([]);
      setSelectedApkFolderId('all');
      setSelectedPromptFolderId('all');
    }
    if (target === 'requests' || target === 'all') {
      setRequests([]);
    }
  };

  const handleSubmitRequest = async (payload: {
    kind: 'apk' | 'prompt' | 'feedback';
    title: string;
    details: string;
    contact: string;
  }) => {
    if (!auth.currentUser?.emailVerified) {
      try {
        await signInWithPopup(auth, googleProvider);
      } catch (error) {
        throw new Error(formatFirebaseAuthError(error));
      }
    }
    await createRequestInFirestore(payload);
    notify(strings.requestSuccessTitle);
  };

  const handleToggleLike = (kind: 'apk' | 'prompt', id: string) => {
    const key = `${kind}:${id}`;
    const alreadyLiked = Boolean(likedIds[key]);
    const delta = alreadyLiked ? -1 : 1;

    const nextLikesMap = { ...likedIds };
    if (alreadyLiked) {
      delete nextLikesMap[key];
    } else {
      nextLikesMap[key] = true;
    }
    setLikedIds(nextLikesMap);
    try {
      window.localStorage.setItem(LIKES_STORAGE_KEY, JSON.stringify(nextLikesMap));
    } catch {
      // Ignore storage errors
    }

    if (kind === 'apk') {
      setApks((prev) =>
        prev.map((a) => (a.id === id ? { ...a, likesCount: Math.max(0, (a.likesCount ?? 0) + delta) } : a))
      );
      setSelectedApk((prev) =>
        prev && prev.id === id
          ? { ...prev, likesCount: Math.max(0, (prev.likesCount ?? 0) + delta) }
          : prev
      );
      void adjustApkLikesInFirestore(id, delta).catch(() => {});
    } else {
      setPrompts((prev) =>
        prev.map((p) => (p.id === id ? { ...p, likesCount: Math.max(0, (p.likesCount ?? 0) + delta) } : p))
      );
      setSelectedPrompt((prev) =>
        prev && prev.id === id
          ? { ...prev, likesCount: Math.max(0, (prev.likesCount ?? 0) + delta) }
          : prev
      );
      void adjustPromptLikesInFirestore(id, delta).catch(() => {});
    }
  };

  const handleUploadFiles = async (
    files: File[],
    meta: {
      category: Exclude<ApkCategory, 'All'>;
      folderId?: string;
      version: string;
      minAndroid: string;
      summary: string;
      whatsInsideText: string;
    }
  ) => {
    const startIndex = apks.length;
    const token = await getAuthToken();

    files.forEach((file, offset) => {
      const localId = `upload-${Date.now()}-${offset}`;
      const appName = deriveAppNameFromApkFile(file.name);
      const colorTheme = pickColorForIndex(startIndex + offset);
      const initialSizeMb = Math.max(0.01, Number((file.size / (1024 * 1024)).toFixed(2)));

      setUploadQueue((prev) => [
        {
          localId,
          fileName: file.name,
          appName,
          sizeMb: initialSizeMb,
          progress: 5,
          status: 'uploading',
          colorTheme,
        },
        ...prev,
      ]);

      const xhr = new XMLHttpRequest();
      xhr.open('POST', '/api/apks/upload', true);
      if (token) {
        xhr.setRequestHeader('Authorization', `Bearer ${token}`);
      }

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable) return;
        const pct = Math.min(99, Math.max(10, Math.round((event.loaded / event.total) * 100)));
        setUploadQueue((prev) =>
          prev.map((row) => (row.localId === localId ? { ...row, progress: pct } : row))
        );
      };

      xhr.onload = async () => {
        if (xhr.status >= 200 && xhr.status < 300) {
          try {
            const parsed = JSON.parse(xhr.responseText) as {
              sizeMb: number;
              downloadUrl: string;
              inspection?: { isValidZipArchive?: boolean; whatsInsideSummary?: string[] };
            };

            const uid = auth.currentUser?.uid;
            if (uid && isAdminAuthenticated) {
              const customInside = meta.whatsInsideText
                .split('\n')
                .map((l) => l.trim())
                .filter(Boolean);
              const inspectedItems =
                parsed.inspection?.isValidZipArchive && parsed.inspection.whatsInsideSummary?.length
                  ? parsed.inspection.whatsInsideSummary
                  : [];
              const combinedInside = Array.from(new Set([...inspectedItems, ...customInside])).slice(0, 12);
              const slug = appName.toLowerCase().replace(/[^a-z0-9]+/g, '');

              const saved = await saveApkToFirestore(
                {
                  id: `apk-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
                  name: appName,
                  packageName: `app.zinxart.${slug || 'build'}`,
                  version: meta.version || '1.0.0',
                  sizeMb: parsed.sizeMb || initialSizeMb,
                  minAndroid: meta.minAndroid || 'Android 10+',
                  category: meta.category,
                  folderId: meta.folderId || '',
                  colorTheme,
                  summary:
                    meta.summary.trim() || `Uploaded Android build (${file.name}) ready to install.`,
                  changelog: `Uploaded ${file.name} (${parsed.sizeMb || initialSizeMb} MB).`,
                  whatsInside:
                    combinedInside.length > 0
                      ? combinedInside
                      : ['Direct APK package download', 'Verified file size & build details'],
                  screenshots: [],
                  guideText: '',
                  tutorialUrl: '',
                  downloadUrl: parsed.downloadUrl,
                  fileName: file.name,
                  downloadsCount: 0,
                  likesCount: 0,
                  isPublished: true,
                  isPremium: false,
                  isPinned: false,
                  sortOrder: startIndex + offset + 1,
                  createdAt: Date.now(),
                  updatedAtLabel: 'Just now',
                },
                uid,
                true
              );

              setApks((prev) =>
                prev.some((a) => a.id === saved.id) ? prev : [saved, ...prev]
              );
            }

            setUploadQueue((prev) =>
              prev.map((row) =>
                row.localId === localId ? { ...row, progress: 100, status: 'done' } : row
              )
            );
            notify(`${appName} — ${strings.uploadedSynced}`);
          } catch (err) {
            setUploadQueue((prev) =>
              prev.map((row) =>
                row.localId === localId
                  ? {
                      ...row,
                      status: 'error',
                      errorMessage: err instanceof Error ? err.message : 'Failed to save to Firestore.',
                    }
                  : row
              )
            );
          }
        } else {
          let errMsg =
            xhr.status === 404 || xhr.status === 405
              ? 'Direct .apk file upload is unavailable on static hosting (Vercel). Upload your .apk to Google Drive, MediaFire, or GitHub Releases, then add it using Custom Download URL below.'
              : `Upload failed (HTTP ${xhr.status}).`;
          try {
            const errJson = JSON.parse(xhr.responseText);
            if (errJson.error) errMsg = errJson.error;
          } catch {
            // Keep clear fallback message for non-JSON responses
          }
          setUploadQueue((prev) =>
            prev.map((row) =>
              row.localId === localId ? { ...row, status: 'error', errorMessage: errMsg } : row
            )
          );
        }
      };

      xhr.onerror = () => {
        setUploadQueue((prev) =>
          prev.map((row) =>
            row.localId === localId
              ? { ...row, status: 'error', errorMessage: 'Network error during upload.' }
              : row
          )
        );
      };

      const formData = new FormData();
      formData.append('saveToWorkspace', 'false');
      formData.append('category', meta.category);
      formData.append('folderId', meta.folderId || '');
      formData.append('version', meta.version);
      formData.append('minAndroid', meta.minAndroid);
      formData.append('summary', meta.summary);
      formData.append('whatsInsideText', meta.whatsInsideText);
      formData.append('file', file);
      xhr.send(formData);
    });
  };

  const bumpApkDownloadCount = (apkId: string) => {
    setApks((prev) =>
      prev.map((a) => (a.id === apkId ? { ...a, downloadsCount: (a.downloadsCount ?? 0) + 1 } : a))
    );
    setSelectedApk((prev) =>
      prev && prev.id === apkId ? { ...prev, downloadsCount: (prev.downloadsCount ?? 0) + 1 } : prev
    );
    void incrementApkDownloadInFirestore(apkId).catch(() => {});
  };

  const bumpPromptCopyCount = (promptId: string) => {
    setPrompts((prev) =>
      prev.map((p) => (p.id === promptId ? { ...p, copiesCount: (p.copiesCount ?? 0) + 1 } : p))
    );
    setSelectedPrompt((prev) =>
      prev && prev.id === promptId ? { ...prev, copiesCount: (prev.copiesCount ?? 0) + 1 } : prev
    );
    void incrementPromptCopyInFirestore(promptId).catch(() => {});
  };

  const handlePremiumWhatsappClick = (target: PremiumTarget) => {
    if (!target.id) return;
    if (target.kind === 'apk') {
      bumpApkDownloadCount(target.id);
    } else {
      bumpPromptCopyCount(target.id);
    }
  };

  const handleDownloadApk = (apk: ApkItem, override?: { url: string; version: string }) => {
    if (apk.isPremium) {
      setPremiumTarget({ id: apk.id, kind: 'apk', title: apk.name, category: apk.category });
      return;
    }
    const targetUrl = override?.url || apk.downloadUrl;
    if (targetUrl) {
      const safeSlug = apk.name.toLowerCase().replace(/\s+/g, '-');
      const fallbackName = override?.version
        ? `${safeSlug}-v${override.version}.apk`
        : apk.fileName || `${safeSlug}.apk`;
      const anchor = document.createElement('a');
      anchor.href = targetUrl;
      anchor.download = fallbackName;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);

      bumpApkDownloadCount(apk.id);
      notify(`${strings.download}: ${apk.name}${override?.version ? ` v${override.version}` : ''}`);
      return;
    }

    setSelectedApk(apk);
  };

  const handleCopyPrompt = async (prompt: PromptItem) => {
    if (prompt.isPremium) {
      setPremiumTarget({ id: prompt.id, kind: 'prompt', title: prompt.title, category: prompt.category });
      return;
    }
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(prompt.promptText);
      }
    } catch {
      // Clipboard API fallback
    }
    setCopiedPromptId(prompt.id);
    bumpPromptCopyCount(prompt.id);
    window.setTimeout(() => {
      setCopiedPromptId((cur) => (cur === prompt.id ? null : cur));
    }, 2000);
  };

  const handleDownloadPrompt = (prompt: PromptItem) => {
    if (prompt.isPremium) {
      setPremiumTarget({ id: prompt.id, kind: 'prompt', title: prompt.title, category: prompt.category });
      return;
    }
    const { filename, content } = buildPromptDownloadFile(prompt);
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = filename;
    document.body.appendChild(anchor);
    anchor.click();
    document.body.removeChild(anchor);
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);

    bumpPromptCopyCount(prompt.id);
    notify(`${strings.download}: ${filename}`);
  };

  const handleCopyApkLink = async (apk: ApkItem) => {
    if (apk.isPremium) {
      setPremiumTarget({ id: apk.id, kind: 'apk', title: apk.name, category: apk.category });
      return;
    }
    const shareTarget = apk.downloadUrl
      ? `${window.location.origin}${apk.downloadUrl.startsWith('/') ? apk.downloadUrl : `/${apk.downloadUrl}`}`
      : `${window.location.origin}/?mode=apk#${apk.id}`;
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(shareTarget);
      }
    } catch {
      // Clipboard API fallback
    }
    setCopiedApkId(apk.id);
    notify(`${strings.copied}: ${apk.name}`);
    window.setTimeout(() => {
      setCopiedApkId((cur) => (cur === apk.id ? null : cur));
    }, 2000);
  };

  const motionClass =
    config.motionLevel === 'lively'
      ? 'motion-lively'
      : config.motionLevel === 'gentle'
        ? 'motion-gentle'
        : '';

  const isPromptMode = activeMode === 'prompt' && !isAdminOpen;
  const noticeDismissed = dismissedNoticeText !== null && dismissedNoticeText === config.announcementText.trim();

  return (
    <div
      className={`relative min-h-screen overflow-x-clip bg-[#050507] text-white transition-colors duration-300 ${motionClass}`}
    >
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 overflow-hidden">
        <div
          className={`h-[30rem] w-full transition-opacity duration-500 ${
            isPromptMode
              ? 'bg-[radial-gradient(ellipse_at_top,rgba(16,185,129,0.11)_0%,transparent_65%)]'
              : 'bg-[radial-gradient(ellipse_at_top,rgba(124,58,237,0.13)_0%,transparent_65%)]'
          }`}
        />
      </div>

      <div className="relative z-10">
        <TopBar
          config={config}
          strings={strings}
          activeMode={activeMode}
          isAdminOpen={isAdminOpen}
          isAdminSignedIn={isAdminAuthenticated}
          onSelectMode={(mode) => {
            setActiveMode(mode);
            setSearchQuery('');
          }}
          onOpenUploader={() => {
            setActiveMode('apk');
            setShowUploaderPanel(true);
          }}
          onOpenRequest={() => setIsRequestOpen(true)}
          onOpenAdmin={() => setIsAdminOpen(true)}
        />

        {toastMessage && (
          <div
            role="status"
            className="line-enter fixed right-4 top-16 z-50 inline-flex items-center gap-2 rounded-xl border border-violet-500/40 bg-[#101218] px-4 py-2.5 text-xs font-semibold text-white shadow-[0_12px_30px_-8px_rgba(139,92,246,0.45)]"
          >
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            <span className="text-shimmer-zinx">{toastMessage}</span>
          </div>
        )}

        <main className="pb-12">
          <AnnouncementBar
            config={config}
            strings={strings}
            dismissed={noticeDismissed}
            onDismiss={() => setDismissedNoticeText(config.announcementText.trim())}
          />

          <TopModeSwitcher
            config={config}
            strings={strings}
            lang={lang}
            activeMode={activeMode}
            apkCount={visibleApks.length}
            promptCount={visiblePrompts.length}
            onSelectMode={(mode) => {
              setActiveMode(mode);
              setSearchQuery('');
            }}
            onChangeLang={handleChangeLang}
            onOpenRequest={() => setIsRequestOpen(true)}
          />

          <WorkspaceSection
            config={config}
            strings={strings}
            activeMode={activeMode}
            showUploaderPanel={showUploaderPanel}
            uploadQueue={uploadQueue}
            onUploadFiles={handleUploadFiles}
            searchQuery={searchQuery}
            onSearchChange={setSearchQuery}
            sortBy={sortBy}
            onSortChange={setSortBy}
            apkCategory={apkCategory}
            onApkCategoryChange={setApkCategory}
            promptCategory={promptCategory}
            onPromptCategoryChange={setPromptCategory}
            folders={folders}
            selectedFolderId={activeMode === 'apk' ? selectedApkFolderId : selectedPromptFolderId}
            onSelectFolder={(folderId) => {
              if (activeMode === 'apk') {
                setSelectedApkFolderId(folderId);
              } else {
                setSelectedPromptFolderId(folderId);
              }
            }}
            allApksForMode={visibleApks}
            allPromptsForMode={visiblePrompts}
            filteredApks={filteredApks}
            filteredPrompts={filteredPrompts}
            totalApkCount={visibleApks.length}
            totalPromptCount={visiblePrompts.length}
            copiedPromptId={copiedPromptId}
            copiedApkId={copiedApkId}
            likedIds={likedIds}
            onCopyPrompt={handleCopyPrompt}
            onDownloadPrompt={handleDownloadPrompt}
            onCopyApkLink={handleCopyApkLink}
            onInspectApk={(apk) => setSelectedApk(apk)}
            onDownloadApk={handleDownloadApk}
            onInspectPrompt={(p) => setSelectedPrompt(p)}
            onToggleLike={handleToggleLike}
            onOpenPremium={setPremiumTarget}
            onClearFilters={() => {
              setSearchQuery('');
              setSortBy('featured');
              setApkCategory('All');
              setPromptCategory('All');
              setSelectedApkFolderId('all');
              setSelectedPromptFolderId('all');
            }}
            onOpenRequest={() => setIsRequestOpen(true)}
            onOpenAdmin={() => setIsAdminOpen(true)}
          />
        </main>

        <footer className="border-t border-white/[0.07] py-6 pb-20 transition-colors sm:pb-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 text-xs text-zinc-500 sm:px-6">
            <span className="text-shimmer-zinx font-display font-semibold">{config.appName}</span>

            <div className="flex flex-wrap items-center gap-3">
              {isSafeExternalHttpUrl(config.telegramUrl) && (
                <a
                  href={config.telegramUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-telegram"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-950/35 px-3 py-1 text-xs font-semibold text-sky-300 hover:border-sky-400/60 hover:text-sky-200"
                >
                  <Send className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Telegram</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              )}
              {isSafeExternalHttpUrl(config.youtubeUrl) && (
                <a
                  href={config.youtubeUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-youtube"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-rose-500/30 bg-rose-950/35 px-3 py-1 text-xs font-semibold text-rose-300 hover:border-rose-400/60 hover:text-rose-200"
                >
                  <Youtube className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>YouTube</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              )}
              {isSafeExternalHttpUrl(config.facebookUrl) && (
                <a
                  href={config.facebookUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  data-testid="footer-social-facebook"
                  className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-blue-500/30 bg-blue-950/35 px-3 py-1 text-xs font-semibold text-blue-300 hover:border-blue-400/60 hover:text-blue-200"
                >
                  <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Facebook</span>
                  <ExternalLink className="h-3 w-3 opacity-70" aria-hidden="true" />
                </a>
              )}
              <span className="text-shimmer-zinx-soft">{config.footerText}</span>
            </div>
          </div>
        </footer>
      </div>

      <FloatingSupportButton config={config} strings={strings} />
      <OfflineIndicator strings={strings} />

      <PremiumModal
        target={premiumTarget}
        config={config}
        strings={strings}
        onWhatsappClick={handlePremiumWhatsappClick}
        onClose={() => setPremiumTarget(null)}
      />

      <RequestModal
        isOpen={isRequestOpen}
        strings={strings}
        onSubmit={handleSubmitRequest}
        onClose={() => setIsRequestOpen(false)}
      />

      <DetailModal
        apk={selectedApk}
        prompt={selectedPrompt}
        strings={strings}
        isCopied={Boolean(selectedPrompt && copiedPromptId === selectedPrompt.id)}
        onCopyPrompt={handleCopyPrompt}
        onDownloadPrompt={handleDownloadPrompt}
        onDownloadApk={handleDownloadApk}
        onOpenPremium={setPremiumTarget}
        onClose={() => {
          setSelectedApk(null);
          setSelectedPrompt(null);
        }}
      />

      <AdminPanel
        isOpen={isAdminOpen}
        onClose={() => setIsAdminOpen(false)}
        isAuthenticated={isAdminAuthenticated}
        authReady={authReady}
        signedInEmail={firebaseUser?.email ?? null}
        isWrongAccount={isWrongAdminAccount}
        onSignInGoogle={handleSignInGoogle}
        onSignOutAdmin={handleSignOutAdmin}
        getAuthToken={getAuthToken}
        config={config}
        onSaveConfig={handleSaveConfig}
        folders={folders}
        onSaveFolder={handleSaveFolder}
        onDeleteFolder={handleDeleteFolder}
        apks={apks}
        onSaveApk={handleSaveApk}
        onDeleteApk={handleDeleteApk}
        prompts={prompts}
        onSavePrompt={handleSavePrompt}
        onDeletePrompt={handleDeletePrompt}
        requests={requests}
        onUpdateRequestStatus={handleUpdateRequestStatus}
        onDeleteRequest={handleDeleteRequest}
        onClearTarget={handleClearTarget}
        uploadQueue={uploadQueue}
        onUploadFiles={(files, meta) => void handleUploadFiles(files, meta)}
      />
    </div>
  );
}
