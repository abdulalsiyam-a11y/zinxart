import { CSSProperties, ChangeEvent, DragEvent, useRef, useState } from 'react';
import { CheckCircle2, FileUp, Loader2, Plus, SlidersHorizontal, XCircle } from 'lucide-react';
import {
  APK_CATEGORIES,
  ApkCategory,
  FolderItem,
  ROW_COLOR_MAP,
  RowColorTheme,
  UploadQueueItem,
} from '../utils/catalog';
import { UiStrings, getUiStrings } from '../utils/i18n';

interface ApkUploaderCardProps {
  uploadQueue: UploadQueueItem[];
  folders?: FolderItem[];
  strings?: UiStrings;
  onUploadFiles: (
    files: File[],
    meta: {
      category: Exclude<ApkCategory, 'All'>;
      folderId?: string;
      version: string;
      minAndroid: string;
      summary: string;
      whatsInsideText: string;
      preferredColor?: RowColorTheme;
    }
  ) => void;
  compact?: boolean;
}

export function ApkUploaderCard({
  uploadQueue,
  folders = [],
  strings: providedStrings,
  onUploadFiles,
  compact = false,
}: ApkUploaderCardProps) {
  const strings = providedStrings || getUiStrings('en');
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [category, setCategory] = useState<Exclude<ApkCategory, 'All'>>('Utilities');
  const [folderId, setFolderId] = useState('');
  const [version, setVersion] = useState('1.0.0');
  const [minAndroid, setMinAndroid] = useState('Android 10+');
  const [summary, setSummary] = useState('');
  const [whatsInsideText, setWhatsInsideText] = useState(
    'Verified Android APK package\nOffline-friendly experience\nClean lightweight interface'
  );
  const [validationError, setValidationError] = useState('');

  const apkFolders = folders.filter((f) => f.scope === 'apk');

  const handleSelectedFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    const files = Array.from(fileList);
    const validApks = files.filter((f) => f.name.toLowerCase().endsWith('.apk'));

    if (validApks.length === 0) {
      setValidationError('Please select valid .apk files.');
      return;
    }

    setValidationError('');
    onUploadFiles(validApks, {
      category,
      folderId,
      version: version.trim() || '1.0.0',
      minAndroid: minAndroid.trim() || 'Android 10+',
      summary: summary.trim(),
      whatsInsideText,
    });
    if (inputRef.current) inputRef.current.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleSelectedFiles(e.dataTransfer.files);
  };

  return (
    <div
      style={{ '--glow-color': 'rgba(139, 92, 246, 0.24)' } as CSSProperties}
      className={`card-3d card-3d-obsidian rounded-2xl border p-5 transition-colors ${
        isDragging ? 'border-violet-500/70' : 'border-white/10'
      }`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <div
            aria-hidden="true"
            className="ambient-sway icon-3d-obsidian flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-violet-400"
          >
            <FileUp className="h-5 w-5" />
          </div>
          <div>
            <h3 className="text-shimmer-zinx font-display text-base font-bold">
              {compact ? strings.uploadTitleCompact : strings.uploadTitleFull}
            </h3>
            <p className="text-shimmer-zinx-soft mt-0.5 text-xs">
              {strings.uploadDescPrefix} <span className="font-mono">.apk</span> {strings.uploadDescSuffix}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setShowOptions((prev) => !prev)}
            className="cursor-pointer tap-lively inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#171920] px-3.5 py-2 text-xs font-semibold text-zinc-100 hover:bg-[#222530] whitespace-nowrap"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-violet-400" aria-hidden="true" />
            <span className="text-shimmer-zinx-soft">
              {showOptions ? strings.hideDetailsForm : strings.setAppDetails}
            </span>
          </button>

          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            className="cursor-pointer tap-lively btn-3d inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-violet-600 px-4 py-2 text-xs font-semibold text-white hover:bg-violet-500 whitespace-nowrap"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span className="text-shimmer-zinx-on-btn">{strings.chooseApkFiles}</span>
          </button>

          <input
            ref={inputRef}
            type="file"
            accept=".apk"
            multiple
            aria-label={strings.chooseApkFiles}
            onChange={(e: ChangeEvent<HTMLInputElement>) => handleSelectedFiles(e.target.files)}
            className="hidden"
          />
        </div>
      </div>

      {showOptions && (
        <div className="line-enter mt-4 grid grid-cols-1 gap-3 border-t border-white/[0.08] pt-4 sm:grid-cols-4">
          <div>
            <label htmlFor="upload-apk-cat" className="text-shimmer-zinx-soft block text-xs font-medium">
              {strings.categoryLabel}
            </label>
            <select
              id="upload-apk-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value as Exclude<ApkCategory, 'All'>)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-white/12 bg-[#090B0F] px-3 text-xs text-violet-100"
            >
              {APK_CATEGORIES.filter((c) => c !== 'All').map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="upload-apk-folder" className="text-shimmer-zinx-soft block text-xs font-medium">
              {strings.folderLabel}
            </label>
            <select
              id="upload-apk-folder"
              value={folderId}
              onChange={(e) => setFolderId(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-white/12 bg-[#090B0F] px-3 text-xs text-violet-100"
            >
              <option value="">{strings.noFolder}</option>
              {apkFolders.map((folder) => (
                <option key={folder.id} value={folder.id}>
                  {folder.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="upload-apk-ver" className="text-shimmer-zinx-soft block text-xs font-medium">
              {strings.versionLabel}
            </label>
            <input
              id="upload-apk-ver"
              type="text"
              value={version}
              onChange={(e) => setVersion(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-white/12 bg-[#090B0F] px-3 font-mono text-xs text-violet-100"
            />
          </div>

          <div>
            <label htmlFor="upload-apk-android" className="text-shimmer-zinx-soft block text-xs font-medium">
              {strings.minAndroidLabel}
            </label>
            <input
              id="upload-apk-android"
              type="text"
              value={minAndroid}
              onChange={(e) => setMinAndroid(e.target.value)}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-white/12 bg-[#090B0F] px-3 text-xs text-violet-100"
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="upload-apk-summary" className="text-shimmer-zinx-soft block text-xs font-medium">
              {strings.summaryOptionalLabel}
            </label>
            <input
              id="upload-apk-summary"
              type="text"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder={strings.summaryPlaceholder}
              className="mt-1 min-h-[40px] w-full rounded-xl border border-white/12 bg-[#090B0F] px-3 text-xs text-violet-100 placeholder:text-zinc-500"
            />
          </div>

          <div className="sm:col-span-4">
            <label htmlFor="upload-apk-inside" className="text-shimmer-zinx-soft block text-xs font-medium">
              {strings.whatsInsideLabel}
            </label>
            <textarea
              id="upload-apk-inside"
              rows={3}
              value={whatsInsideText}
              onChange={(e) => setWhatsInsideText(e.target.value)}
              className="mt-1 w-full rounded-xl border border-white/12 bg-[#090B0F] p-3 text-xs text-violet-100"
            />
          </div>
        </div>
      )}

      {validationError && (
        <p role="alert" className="mt-3 text-xs font-medium text-rose-400">
          {validationError}
        </p>
      )}

      {uploadQueue.length > 0 && (
        <div
          data-testid="apk-upload-queue"
          className="mt-4 space-y-2.5 border-t border-white/[0.08] pt-4"
        >
          {uploadQueue.map((item, idx) => {
            const color = ROW_COLOR_MAP[item.colorTheme];
            return (
              <div
                key={item.localId}
                style={{
                  animationDelay: `${Math.min(idx * 55, 220)}ms`,
                  boxShadow: `0 10px 26px -10px ${color.glowRgba}`,
                }}
                className={`line-enter card-3d-obsidian rounded-xl border bg-[#090B0F] p-3.5 transition-all ${color.obsidianBorder}`}
              >
                <div className="flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {item.status === 'uploading' && (
                      <Loader2 className={`h-4 w-4 shrink-0 animate-spin ${color.obsidianIconText}`} aria-hidden="true" />
                    )}
                    {item.status === 'done' && (
                      <CheckCircle2 className={`h-4 w-4 shrink-0 ${color.obsidianIconText}`} aria-hidden="true" />
                    )}
                    {item.status === 'error' && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
                    )}
                    <span className="text-shimmer-zinx font-display font-semibold truncate">
                      {item.appName}
                    </span>
                    <span className="text-shimmer-zinx-soft font-mono shrink-0">
                      ({item.sizeMb.toFixed(2)} MB)
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 font-mono font-semibold shrink-0">
                    <span className={`h-2 w-2 rounded-full ${item.status === 'error' ? 'bg-rose-500' : color.accentDot}`} />
                    <span className="text-shimmer-zinx">
                      {item.status === 'error'
                        ? strings.failedLabel
                        : item.status === 'done'
                          ? strings.uploadedSynced
                          : `${item.progress}%`}
                    </span>
                  </span>
                </div>

                <div className="mt-2.5 h-2 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <div
                    className={`upload-bar-shimmer h-full rounded-full transition-all duration-200 ${
                      item.status === 'error' ? 'bg-rose-500' : color.progressBar
                    }`}
                    style={{ width: `${item.progress}%` }}
                  />
                </div>
                {item.errorMessage && (
                  <p className="mt-1.5 text-xs text-rose-400">{item.errorMessage}</p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
