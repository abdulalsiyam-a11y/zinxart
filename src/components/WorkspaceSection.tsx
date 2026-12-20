import { CSSProperties, PointerEvent, useState } from 'react';
import {
  ArrowUpDown,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Code2,
  Copy,
  Crown,
  Download,
  Eye,
  Folder,
  Heart,
  History,
  Image as ImageIcon,
  MessageCircle,
  MessageSquarePlus,
  Package,
  Pin,
  Search,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import {
  APK_CATEGORIES,
  ApkCategory,
  ApkItem,
  FolderItem,
  HubMode,
  PROMPT_CATEGORIES,
  PromptCategory,
  PromptItem,
  ROW_COLOR_MAP,
  SiteConfig,
  SortOption,
  THEME_PRESET_MAP,
  UploadQueueItem,
  formatApkMeta,
  formatPromptLength,
} from '../utils/catalog';
import { UiStrings } from '../utils/i18n';
import { ApkUploaderCard } from './ApkUploaderCard';
import { ZINXART_AVATAR_URL } from './TopBar';

interface WorkspaceSectionProps {
  config: SiteConfig;
  strings: UiStrings;
  activeMode: HubMode;
  showUploaderPanel: boolean;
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
  searchQuery: string;
  onSearchChange: (value: string) => void;
  sortBy: SortOption;
  onSortChange: (value: SortOption) => void;
  apkCategory: ApkCategory;
  onApkCategoryChange: (cat: ApkCategory) => void;
  promptCategory: PromptCategory;
  onPromptCategoryChange: (cat: PromptCategory) => void;
  folders: FolderItem[];
  selectedFolderId: string;
  onSelectFolder: (folderId: string) => void;
  allApksForMode: ApkItem[];
  allPromptsForMode: PromptItem[];
  filteredApks: ApkItem[];
  filteredPrompts: PromptItem[];
  totalApkCount: number;
  totalPromptCount: number;
  copiedPromptId: string | null;
  copiedApkId: string | null;
  likedIds: Record<string, boolean>;
  onCopyPrompt: (prompt: PromptItem) => void;
  onDownloadPrompt: (prompt: PromptItem) => void;
  onCopyApkLink: (apk: ApkItem) => void;
  onInspectApk: (apk: ApkItem) => void;
  onDownloadApk: (apk: ApkItem) => void;
  onInspectPrompt: (prompt: PromptItem) => void;
  onToggleLike: (kind: 'apk' | 'prompt', id: string) => void;
  onOpenPremium: (target: { id: string; kind: 'apk' | 'prompt'; title: string; category: string }) => void;
  onClearFilters: () => void;
  onOpenRequest: () => void;
  onOpenAdmin: () => void;
}

function handleCardPointerMove(event: PointerEvent<HTMLElement>) {
  if (event.pointerType === 'touch') return;
  const el = event.currentTarget;
  const rect = el.getBoundingClientRect();
  if (rect.width === 0 || rect.height === 0) return;

  const px = (event.clientX - rect.left) / rect.width;
  const py = (event.clientY - rect.top) / rect.height;
  const rotateY = (px - 0.5) * 4.5;
  const rotateX = (0.5 - py) * 4.5;

  el.style.setProperty('--rx', `${rotateX.toFixed(2)}deg`);
  el.style.setProperty('--ry', `${rotateY.toFixed(2)}deg`);
  el.style.setProperty('--gx', `${(px * 100).toFixed(1)}%`);
  el.style.setProperty('--gy', `${(py * 100).toFixed(1)}%`);
}

function handleCardPointerLeave(event: PointerEvent<HTMLElement>) {
  const el = event.currentTarget;
  el.style.setProperty('--rx', '0deg');
  el.style.setProperty('--ry', '0deg');
  el.style.setProperty('--gx', '82%');
  el.style.setProperty('--gy', '18%');
}

export function WorkspaceSection({
  config,
  strings,
  activeMode,
  showUploaderPanel,
  uploadQueue,
  onUploadFiles,
  searchQuery,
  onSearchChange,
  sortBy,
  onSortChange,
  apkCategory,
  onApkCategoryChange,
  promptCategory,
  onPromptCategoryChange,
  folders,
  selectedFolderId,
  onSelectFolder,
  allApksForMode,
  allPromptsForMode,
  filteredApks,
  filteredPrompts,
  totalApkCount,
  totalPromptCount,
  copiedPromptId,
  copiedApkId,
  likedIds,
  onCopyPrompt,
  onDownloadPrompt,
  onCopyApkLink,
  onInspectApk,
  onDownloadApk,
  onInspectPrompt,
  onToggleLike,
  onOpenPremium,
  onClearFilters,
  onOpenRequest,
  onOpenAdmin,
}: WorkspaceSectionProps) {
  const [expandedApkIds, setExpandedApkIds] = useState<Record<string, boolean>>({});
  const isApk = activeMode === 'apk';
  const resultCount = isApk ? filteredApks.length : filteredPrompts.length;
  const theme = THEME_PRESET_MAP[config.themePreset];
  const modeFolders = folders
    .filter((f) => f.scope === activeMode)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const folderNameMap = new Map(folders.map((f) => [f.id, f.name]));

  const toggleExpandApk = (id: string) => {
    setExpandedApkIds((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  return (
    <section
      id="workspace"
      aria-labelledby="workspace-heading"
      className="mx-auto max-w-6xl px-4 pt-5 pb-10 sm:px-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1
            id="workspace-heading"
            className="text-lively-float text-shimmer-zinx font-display text-2xl font-bold tracking-tight sm:text-3xl"
          >
            {isApk
              ? `${config.apkTabLabel} ${strings.apkPackagesTitle}`
              : `${config.promptTabLabel} ${strings.promptLibraryTitle}`}
          </h1>
          {config.showStatsStrip && (
            <p className="text-shimmer-zinx-soft mt-1 text-xs font-medium tabular-nums">
              {totalApkCount} {strings.apksLabel} <span aria-hidden="true">·</span> {totalPromptCount}{' '}
              {strings.promptsLabel} <span aria-hidden="true">·</span> {strings.showingLabel} {resultCount}{' '}
              {resultCount === 1 ? strings.itemSingular : strings.itemPlural}
            </p>
          )}
        </div>

        {config.showSearch && (
          <div className="relative w-full sm:w-72">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-400"
              aria-hidden="true"
            />
            <label htmlFor="workspace-search" className="sr-only">
              {isApk ? strings.searchApkPlaceholder : strings.searchPromptPlaceholder}
            </label>
            <input
              id="workspace-search"
              type="search"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={isApk ? strings.searchApkPlaceholder : strings.searchPromptPlaceholder}
              className={`min-h-[44px] w-full rounded-xl border border-white/12 bg-[#121418] pl-9 pr-9 text-sm text-white placeholder:text-zinc-500 focus:outline-none transition-colors ${
                isApk ? 'focus:border-blue-500/70' : 'focus:border-emerald-500/70'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                aria-label={strings.clearFilters}
                className="cursor-pointer absolute right-2 top-1/2 flex h-7 w-7 -translate-y-1/2 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </div>
        )}
      </div>

      {isApk && (config.allowPublicApkUpload || showUploaderPanel) && (
        <div className="mt-5">
          <ApkUploaderCard
            uploadQueue={uploadQueue}
            folders={folders}
            strings={strings}
            onUploadFiles={onUploadFiles}
            compact
          />
        </div>
      )}

      {modeFolders.length > 0 && (
        <div
          data-testid="folder-filter-bar"
          aria-label={isApk ? 'Filter APKs by folder' : 'Filter prompts by folder'}
          className="mt-5 flex flex-wrap items-center gap-2"
        >
          <button
            type="button"
            onClick={() => onSelectFolder('all')}
            aria-pressed={selectedFolderId === 'all'}
            className={`cursor-pointer tap-lively inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
              selectedFolderId === 'all'
                ? isApk
                  ? `btn-3d border-blue-500/50 ${theme.primaryBg} text-white`
                  : 'btn-3d border-emerald-500/50 bg-emerald-600 text-white'
                : 'border-white/10 bg-[#121418] text-zinc-300 hover:bg-[#1A1D24] hover:text-white'
            }`}
          >
            <Folder className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
            <span className={selectedFolderId === 'all' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
              {strings.allFolders}
            </span>
            <span className={`font-mono text-[11px] ${selectedFolderId === 'all' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}`}>
              {isApk ? totalApkCount : totalPromptCount}
            </span>
          </button>

          {modeFolders.map((folder) => {
            const folderColor = ROW_COLOR_MAP[folder.colorTheme];
            const itemCount = isApk
              ? allApksForMode.filter((a) => (a.folderId || '') === folder.id).length
              : allPromptsForMode.filter((p) => (p.folderId || '') === folder.id).length;
            const isSelected = selectedFolderId === folder.id;

            return (
              <button
                key={folder.id}
                type="button"
                onClick={() => onSelectFolder(folder.id)}
                aria-pressed={isSelected}
                className={`cursor-pointer tap-lively inline-flex min-h-[38px] items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                  isSelected
                    ? `btn-3d ${folderColor.buttonBg} border-white/20`
                    : `border-white/10 bg-[#121418] text-zinc-300 hover:bg-[#1A1D24] hover:text-white`
                }`}
              >
                <Folder
                  className={`h-3.5 w-3.5 ${isSelected ? 'text-white' : folderColor.obsidianIconText}`}
                  aria-hidden="true"
                />
                <span className={isSelected ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                  {folder.name}
                </span>
                <span className={`font-mono text-[11px] ${isSelected ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}`}>
                  {itemCount}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {config.showFilters && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <div
            role="group"
            aria-label={isApk ? 'Filter APK by category' : 'Filter prompts by category'}
            className="surface-3d-tray-obsidian inline-flex flex-wrap items-center gap-1 rounded-xl border border-white/10 p-1"
          >
            {isApk
              ? APK_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => onApkCategoryChange(category)}
                    aria-pressed={apkCategory === category}
                    className={`cursor-pointer tap-lively min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      apkCategory === category
                        ? `btn-3d ${theme.primaryBg} text-white`
                        : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className={apkCategory === category ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                      {category}
                    </span>
                  </button>
                ))
              : PROMPT_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    type="button"
                    onClick={() => onPromptCategoryChange(category)}
                    aria-pressed={promptCategory === category}
                    className={`cursor-pointer tap-lively min-h-[36px] rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      promptCategory === category
                        ? 'btn-3d bg-emerald-600 text-white'
                        : 'text-zinc-400 hover:bg-white/[0.06] hover:text-white'
                    }`}
                  >
                    <span className={promptCategory === category ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                      {category}
                    </span>
                  </button>
                ))}
          </div>

          <div className="surface-3d-tray-obsidian inline-flex items-center gap-2 rounded-xl border border-white/10 px-3 py-1">
            <ArrowUpDown className="h-3.5 w-3.5 text-violet-300 shrink-0" aria-hidden="true" />
            <label htmlFor="workspace-sort-select" className="sr-only">
              {strings.sortLabel}
            </label>
            <select
              id="workspace-sort-select"
              data-testid="workspace-sort-select"
              value={sortBy}
              onChange={(e) => onSortChange(e.target.value as SortOption)}
              className="cursor-pointer min-h-[34px] bg-transparent text-xs font-semibold text-zinc-200 focus:outline-none"
            >
              <option value="featured" className="bg-[#121418] text-white">
                {strings.sortFeatured}
              </option>
              <option value="popular" className="bg-[#121418] text-white">
                {strings.sortPopular}
              </option>
              <option value="liked" className="bg-[#121418] text-white">
                {strings.sortLiked}
              </option>
              <option value="newest" className="bg-[#121418] text-white">
                {strings.sortNewest}
              </option>
            </select>
          </div>
        </div>
      )}

      {resultCount === 0 ? (
        <div className="card-3d-obsidian mt-6 flex flex-col items-center justify-center rounded-2xl border border-white/10 px-6 py-14 text-center text-white">
          <div className="ambient-float zinxart-avatar-ring mb-4 flex h-16 w-16 items-center justify-center overflow-hidden rounded-full bg-[#0A0812]">
            <img
              src={ZINXART_AVATAR_URL}
              alt={`${config.appName} emblem`}
              referrerPolicy="no-referrer"
              className="h-full w-full scale-[1.03] object-cover"
            />
          </div>
          <p className="text-shimmer-zinx font-display text-lg font-bold">
            {totalApkCount === 0 && isApk
              ? strings.noApkTitle
              : totalPromptCount === 0 && !isApk
                ? strings.noPromptTitle
                : isApk
                  ? strings.noMatchingApkTitle
                  : strings.noMatchingPromptTitle}
          </p>
          <p className="text-shimmer-zinx-soft mt-1.5 max-w-md text-sm leading-relaxed">
            {(isApk && totalApkCount === 0) || (!isApk && totalPromptCount === 0)
              ? isApk
                ? strings.noApkDesc
                : strings.noPromptDesc
              : strings.noMatchDesc}
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            {(searchQuery || selectedFolderId !== 'all' || (isApk ? apkCategory !== 'All' : promptCategory !== 'All')) && (
              <button
                type="button"
                onClick={onClearFilters}
                className="cursor-pointer tap-lively min-h-[42px] rounded-xl border border-white/12 bg-[#171920] px-4 py-2 text-xs font-semibold text-zinc-100 hover:bg-[#222530]"
              >
                <span className="text-shimmer-zinx-soft">{strings.clearFilters}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onOpenRequest}
              className="cursor-pointer tap-lively inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-violet-500/35 bg-[#161822] px-4 py-2 text-xs font-semibold text-white hover:bg-[#1E2230]"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span className="text-shimmer-zinx">{strings.requestPromptOrApk}</span>
            </button>
          </div>
        </div>
      ) : isApk ? (
        <div data-testid="apk-list" className="mt-6 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {filteredApks.map((apk, index) => {
            const rowColor = ROW_COLOR_MAP[apk.colorTheme];
            const isExpanded = Boolean(expandedApkIds[apk.id]);
            const isLinkCopied = copiedApkId === apk.id;
            const isLiked = Boolean(likedIds[`apk:${apk.id}`]);
            const visibleInside = isExpanded ? apk.whatsInside : apk.whatsInside.slice(0, 2);
            const folderLabel = apk.folderId ? folderNameMap.get(apk.folderId) : undefined;
            const screenshots = apk.screenshots || [];
            const hasGuide = Boolean(apk.guideText || apk.tutorialUrl);
            const historyCount = apk.versionHistory?.length ?? 0;
            const firstChangelogLine = apk.changelog
              ? apk.changelog
                  .split(/\r?\n/)
                  .map((l) => l.replace(/^[-•*]\s*/, '').trim())
                  .find(Boolean) || ''
              : '';

            return (
              <article
                key={apk.id}
                onPointerMove={handleCardPointerMove}
                onPointerLeave={handleCardPointerLeave}
                style={
                  {
                    animationDelay: `${Math.min(index * 45, 240)}ms`,
                    '--glow-color': apk.isPremium ? 'rgba(245, 158, 11, 0.30)' : rowColor.glowRgba,
                  } as CSSProperties
                }
                className={`mobile-card-opt line-enter card-3d card-3d-obsidian ambient-card-breathe rounded-2xl border p-5 ${
                  apk.isPremium ? 'border-amber-500/35' : ''
                }`}
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3.5 min-w-0">
                    <div
                      aria-hidden="true"
                      style={{ animationDelay: `${(index % 4) * 0.35}s` }}
                      className={`ambient-float icon-3d-obsidian flex h-12 w-12 shrink-0 items-center justify-center rounded-xl ${
                        apk.isPremium ? 'text-amber-400 border-amber-500/35' : rowColor.obsidianIconText
                      }`}
                    >
                      {apk.isPremium ? (
                        <Crown className="crown-lively h-5 w-5" />
                      ) : (
                        <Package className="h-5 w-5" />
                      )}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-zinc-400">
                        {apk.isPinned && (
                          <span className="inline-flex items-center gap-1 font-semibold text-violet-300">
                            <Pin className="h-3 w-3 text-violet-400" aria-hidden="true" />
                            <span>{strings.pinnedBadge}</span>
                            <span aria-hidden="true" className="text-zinc-500">·</span>
                          </span>
                        )}
                        <span className="text-shimmer-zinx font-semibold">
                          {apk.isPremium ? strings.premiumBadge : apk.category}
                        </span>
                        {apk.isPremium && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-shimmer-zinx-soft">{apk.category}</span>
                          </>
                        )}
                        {folderLabel && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-zinc-300">
                              <Folder className="h-3 w-3 text-violet-300" aria-hidden="true" />
                              <span className="text-shimmer-zinx-soft">{folderLabel}</span>
                            </span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="text-shimmer-zinx-soft">
                          {apk.updatedAtLabel || 'Latest'}
                          {!apk.isPublished && ` · ${strings.draftBadge}`}
                        </span>
                      </div>
                      <h2 className="text-shimmer-zinx mt-1.5 font-display text-lg font-bold truncate">
                        {apk.name}
                      </h2>
                      <p className="text-shimmer-zinx-soft mt-1 text-sm leading-relaxed">
                        {apk.summary}
                      </p>
                    </div>
                  </div>

                  <span className="text-shimmer-zinx-soft self-start font-mono text-xs font-medium shrink-0 tabular-nums">
                    {formatApkMeta(apk)}
                  </span>
                </div>

                {screenshots.length > 0 && (
                  <button
                    type="button"
                    onClick={() => onInspectApk(apk)}
                    aria-label={`${strings.preview} ${apk.name}`}
                    className="group mt-4 flex w-full cursor-pointer items-center gap-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#07080B] p-1.5 text-left transition-colors hover:border-violet-400/40"
                  >
                    {screenshots.slice(0, 3).map((shotUrl, sIdx) => (
                      <div
                        key={`${apk.id}-thumb-${sIdx}`}
                        className="relative h-16 flex-1 overflow-hidden rounded-lg bg-[#0D1017]"
                      >
                        <img
                          src={shotUrl}
                          alt={`${apk.name} preview ${sIdx + 1}`}
                          loading="lazy"
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                    ))}
                    <div className="flex shrink-0 flex-col items-center justify-center px-2.5 text-[11px] font-semibold text-violet-300">
                      <ImageIcon className="mb-0.5 h-3.5 w-3.5" aria-hidden="true" />
                      <span className="font-mono tabular-nums">{screenshots.length}</span>
                    </div>
                  </button>
                )}

                {apk.whatsInside.length > 0 && (
                  <div className="mt-4 rounded-xl border border-white/[0.08] bg-[#07080B] p-3.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-shimmer-zinx text-xs font-semibold">
                        {strings.whatsInside} ({apk.whatsInside.length})
                      </span>
                      {apk.whatsInside.length > 2 && (
                        <button
                          type="button"
                          onClick={() => toggleExpandApk(apk.id)}
                          aria-expanded={isExpanded}
                          className={`cursor-pointer inline-flex items-center gap-1 text-xs font-semibold ${rowColor.obsidianIconText} hover:underline`}
                        >
                          <span className="text-shimmer-zinx">
                            {isExpanded ? strings.showLess : strings.showAll}
                          </span>
                          {isExpanded ? (
                            <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                          )}
                        </button>
                      )}
                    </div>
                    <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                      {visibleInside.map((feature, idx) => (
                        <li
                          key={`${apk.id}-inline-${idx}`}
                          className="flex items-start gap-2 text-xs text-zinc-300"
                        >
                          <CheckCircle2
                            className={`mt-0.5 h-3.5 w-3.5 shrink-0 ${
                              apk.isPremium ? 'text-amber-400' : rowColor.obsidianIconText
                            }`}
                            aria-hidden="true"
                          />
                          <span className="text-shimmer-zinx-soft">{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {firstChangelogLine && (
                  <button
                    type="button"
                    onClick={() => onInspectApk(apk)}
                    className="mt-3 flex w-full cursor-pointer items-center gap-2 rounded-xl border border-emerald-500/20 bg-[#07100D] px-3 py-2 text-left text-xs text-zinc-200 transition-colors hover:border-emerald-400/45"
                  >
                    <Sparkles className="h-3.5 w-3.5 shrink-0 text-emerald-400" aria-hidden="true" />
                    <span className="shrink-0 font-semibold text-emerald-300">
                      {strings.whatsNewHeading}:
                    </span>
                    <span className="min-w-0 flex-1 truncate text-zinc-300">
                      {firstChangelogLine}
                    </span>
                  </button>
                )}

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-3.5">
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span className="text-shimmer-zinx-soft font-mono truncate max-w-[170px]">
                      {apk.packageName}
                    </span>
                    <span
                      data-testid={`apk-downloads-${apk.id}`}
                      className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-shimmer-zinx-soft"
                    >
                      <Download className="h-3 w-3 text-violet-300" aria-hidden="true" />
                      <span>
                        {apk.downloadsCount ?? 0} {strings.downloadsUnit}
                      </span>
                    </span>
                    {hasGuide && (
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
                        <BookOpen className="h-3 w-3" aria-hidden="true" />
                        <span>{strings.videoAvailableHint}</span>
                      </span>
                    )}
                    {historyCount > 0 && (
                      <button
                        type="button"
                        onClick={() => onInspectApk(apk)}
                        className="cursor-pointer inline-flex items-center gap-1 text-[11px] font-semibold text-amber-300 hover:underline"
                      >
                        <History className="h-3 w-3" aria-hidden="true" />
                        <span>
                          {historyCount} {strings.pastVersionsUnit}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onToggleLike('apk', apk.id)}
                      aria-pressed={isLiked}
                      aria-label={`${strings.likeLabel} ${apk.name}`}
                      data-testid={`like-apk-${apk.id}`}
                      className={`cursor-pointer tap-lively inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isLiked
                          ? 'border-rose-500/45 bg-rose-950/40 text-rose-300'
                          : 'border-white/10 bg-[#12141A] text-zinc-300 hover:border-rose-500/35 hover:text-rose-200'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${isLiked ? 'fill-rose-400 text-rose-400' : 'text-rose-300'}`}
                        aria-hidden="true"
                      />
                      <span className="font-mono tabular-nums">{apk.likesCount ?? 0}</span>
                    </button>
                  </div>

                  {apk.isPremium ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectApk(apk)}
                        data-testid={`preview-apk-${apk.id}`}
                        className="cursor-pointer tap-lively inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#1B1F27] px-3.5 py-2 text-xs font-semibold text-zinc-100 hover:bg-[#242936] whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                        <span className="text-shimmer-zinx-soft">{strings.appDetails}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenPremium({ id: apk.id, kind: 'apk', title: apk.name, category: apk.category })
                        }
                        className="cursor-pointer tap-lively btn-lively-breathe btn-3d inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-amber-400/50 bg-[#14110A] px-4 py-2 text-xs font-bold text-amber-400 hover:border-amber-300/80 hover:bg-[#1C170D] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
                        <span className="text-shimmer-zinx">{strings.premiumWhatsappApk}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onInspectApk(apk)}
                        data-testid={`preview-apk-${apk.id}`}
                        className="cursor-pointer tap-lively inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#1B1F27] px-3.5 py-2 text-xs font-semibold text-zinc-100 hover:bg-[#242936] whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                        <span className="text-shimmer-zinx-soft">{strings.appDetails}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCopyApkLink(apk)}
                        aria-label={isLinkCopied ? `${strings.copied} ${apk.name}` : `${strings.copyLink} ${apk.name}`}
                        className={`cursor-pointer tap-lively inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                          isLinkCopied
                            ? 'btn-3d border-emerald-500 bg-emerald-600 text-white'
                            : 'border-white/12 bg-[#1B1F27] text-zinc-100 hover:bg-[#242936]'
                        }`}
                      >
                        {isLinkCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5" aria-hidden="true" />
                            <span className="text-shimmer-zinx-on-btn">{strings.copied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                            <span className="text-shimmer-zinx-soft">{strings.copyLink}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownloadApk(apk)}
                        className={`cursor-pointer tap-lively btn-lively-breathe btn-3d inline-flex min-h-[40px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold ${rowColor.buttonBg} ${rowColor.buttonHover} whitespace-nowrap`}
                      >
                        <Download className="h-3.5 w-3.5" aria-hidden="true" />
                        <span className="text-shimmer-zinx-on-btn">{strings.download}</span>
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div data-testid="prompt-grid" className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredPrompts.map((prompt, index) => {
            const isCopied = copiedPromptId === prompt.id;
            const isLiked = Boolean(likedIds[`prompt:${prompt.id}`]);
            const rowColor = ROW_COLOR_MAP[prompt.colorTheme];
            const folderLabel = prompt.folderId ? folderNameMap.get(prompt.folderId) : undefined;
            const screenshots = prompt.screenshots || [];
            const hasGuide = Boolean(prompt.guideText || prompt.tutorialUrl);

            return (
              <article
                key={prompt.id}
                onPointerMove={handleCardPointerMove}
                onPointerLeave={handleCardPointerLeave}
                style={
                  {
                    animationDelay: `${Math.min(index * 45, 240)}ms`,
                    '--glow-color': prompt.isPremium ? 'rgba(245, 158, 11, 0.30)' : rowColor.glowRgba,
                  } as CSSProperties
                }
                className={`mobile-card-opt line-enter card-3d card-3d-obsidian ambient-card-breathe flex flex-col justify-between rounded-2xl border p-5 ${
                  prompt.isPremium ? 'border-amber-500/35' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div
                      aria-hidden="true"
                      style={{ animationDelay: `${(index % 4) * 0.35}s` }}
                      className={`ambient-float icon-3d-obsidian flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        prompt.isPremium ? 'text-amber-400 border-amber-500/35' : rowColor.obsidianIconText
                      }`}
                    >
                      {prompt.isPremium ? (
                        <Crown className="crown-lively h-5 w-5" />
                      ) : (
                        <Terminal className="h-5 w-5" />
                      )}
                    </div>

                    <div className="flex flex-wrap items-center justify-end gap-2 text-xs">
                      {prompt.isPinned && (
                        <span className="inline-flex items-center gap-1 font-semibold text-violet-300">
                          <Pin className="h-3 w-3 text-violet-400" aria-hidden="true" />
                          <span>{strings.pinnedBadge}</span>
                        </span>
                      )}
                      {!prompt.isPublished && (
                        <span className="text-shimmer-zinx font-semibold">{strings.draftBadge} ·</span>
                      )}
                      {prompt.isPremium ? (
                        <span className="inline-flex items-center gap-1 font-semibold text-amber-400">
                          <Crown className="crown-lively h-3.5 w-3.5" aria-hidden="true" />
                          <span className="text-shimmer-zinx">{strings.premiumBadge}</span>
                        </span>
                      ) : (
                        <span className="text-shimmer-zinx-soft font-semibold">
                          {prompt.modelTarget}
                        </span>
                      )}
                    </div>
                  </div>

                  <h2 className="text-shimmer-zinx mt-4 font-display text-lg font-bold truncate">
                    {prompt.title}
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-1.5 text-xs text-zinc-400">
                    <span className="inline-flex items-center gap-1 text-zinc-300">
                      <Code2 className="h-3 w-3 text-violet-300" aria-hidden="true" />
                      <span className="text-shimmer-zinx-soft">{prompt.category}</span>
                    </span>
                    {folderLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1 text-zinc-300">
                          <Folder className="h-3 w-3 text-violet-300" aria-hidden="true" />
                          <span className="text-shimmer-zinx-soft">{folderLabel}</span>
                        </span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="text-shimmer-zinx-soft font-mono text-[11px] tabular-nums">
                      {prompt.isPremium ? prompt.modelTarget : formatPromptLength(prompt.promptText)}
                    </span>
                  </div>

                  <p className="text-shimmer-zinx-soft mt-2.5 text-sm leading-relaxed line-clamp-2">
                    {prompt.summary}
                  </p>

                  {screenshots.length > 0 && (
                    <button
                      type="button"
                      onClick={() => onInspectPrompt(prompt)}
                      aria-label={`${strings.preview} ${prompt.title}`}
                      className="group mt-3 flex w-full cursor-pointer items-center gap-2 overflow-hidden rounded-xl border border-white/[0.08] bg-[#07080B] p-1.5 transition-colors hover:border-emerald-400/40"
                    >
                      {screenshots.slice(0, 2).map((shotUrl, sIdx) => (
                        <div
                          key={`${prompt.id}-thumb-${sIdx}`}
                          className="h-14 flex-1 overflow-hidden rounded-lg bg-[#0D1017]"
                        >
                          <img
                            src={shotUrl}
                            alt={`${prompt.title} preview ${sIdx + 1}`}
                            loading="lazy"
                            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                          />
                        </div>
                      ))}
                      <div className="flex shrink-0 flex-col items-center justify-center px-2 text-[11px] font-semibold text-emerald-300">
                        <ImageIcon className="mb-0.5 h-3.5 w-3.5" aria-hidden="true" />
                        <span className="font-mono tabular-nums">{screenshots.length}</span>
                      </div>
                    </button>
                  )}
                </div>

                <div>
                  <div className="mt-4 flex items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2.5">
                      <span
                        data-testid={`prompt-copies-${prompt.id}`}
                        className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums text-shimmer-zinx-soft"
                      >
                        <Copy className="h-3 w-3 text-emerald-400" aria-hidden="true" />
                        <span>
                          {prompt.copiesCount ?? 0} {strings.copiesUnit}
                        </span>
                      </span>
                      {hasGuide && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-sky-300">
                          <BookOpen className="h-3 w-3" aria-hidden="true" />
                          <span>{strings.videoAvailableHint}</span>
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => onToggleLike('prompt', prompt.id)}
                      aria-pressed={isLiked}
                      aria-label={`${strings.likeLabel} ${prompt.title}`}
                      data-testid={`like-prompt-${prompt.id}`}
                      className={`cursor-pointer tap-lively inline-flex min-h-[30px] items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
                        isLiked
                          ? 'border-rose-500/45 bg-rose-950/40 text-rose-300'
                          : 'border-white/10 bg-[#12141A] text-zinc-300 hover:border-rose-500/35 hover:text-rose-200'
                      }`}
                    >
                      <Heart
                        className={`h-3.5 w-3.5 ${isLiked ? 'fill-rose-400 text-rose-400' : 'text-rose-300'}`}
                        aria-hidden="true"
                      />
                      <span className="font-mono tabular-nums">{prompt.likesCount ?? 0}</span>
                    </button>
                  </div>

                  {prompt.isPremium ? (
                    <div className="mt-3 flex items-center gap-2 border-t border-white/[0.08] pt-3.5">
                      <button
                        type="button"
                        onClick={() => onInspectPrompt(prompt)}
                        data-testid={`preview-prompt-${prompt.id}`}
                        className="cursor-pointer tap-lively inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#171920] px-3 py-2 text-xs font-semibold text-zinc-100 hover:bg-[#222530] whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
                        <span className="text-shimmer-zinx-soft">{strings.preview}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          onOpenPremium({ id: prompt.id, kind: 'prompt', title: prompt.title, category: prompt.category })
                        }
                        className="cursor-pointer tap-lively btn-lively-breathe btn-3d flex min-h-[40px] flex-1 items-center justify-center gap-2 rounded-xl border border-amber-400/50 bg-[#14110A] px-3 py-2 text-xs font-bold text-amber-400 hover:border-amber-300/80 hover:bg-[#1C170D] whitespace-nowrap"
                      >
                        <MessageCircle className="h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                        <span className="text-shimmer-zinx">{strings.premiumWhatsappPrompt}</span>
                      </button>
                    </div>
                  ) : (
                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-white/[0.08] pt-3.5">
                      <button
                        type="button"
                        onClick={() => onInspectPrompt(prompt)}
                        data-testid={`preview-prompt-${prompt.id}`}
                        className="cursor-pointer tap-lively inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#171920] px-2.5 py-2 text-xs font-semibold text-zinc-100 hover:bg-[#222530] whitespace-nowrap"
                      >
                        <Eye className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
                        <span className="text-shimmer-zinx-soft">{strings.preview}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onDownloadPrompt(prompt)}
                        aria-label={`${strings.download} ${prompt.title}`}
                        className="cursor-pointer tap-lively inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-[#171920] px-2.5 py-2 text-xs font-semibold text-zinc-100 hover:bg-[#222530] whitespace-nowrap"
                      >
                        <Download className="h-3.5 w-3.5 shrink-0 text-violet-300" aria-hidden="true" />
                        <span className="text-shimmer-zinx-soft">{strings.download}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onCopyPrompt(prompt)}
                        aria-label={isCopied ? `${strings.copied} ${prompt.title}` : `${strings.copy} ${prompt.title}`}
                        className={`cursor-pointer tap-lively btn-lively-breathe btn-3d inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl px-2.5 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap ${
                          isCopied ? 'bg-emerald-500' : 'bg-emerald-600 hover:bg-emerald-500'
                        }`}
                      >
                        {isCopied ? (
                          <>
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="text-shimmer-zinx-on-btn">{strings.copied}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span className="text-shimmer-zinx-on-btn">{strings.copy}</span>
                          </>
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
