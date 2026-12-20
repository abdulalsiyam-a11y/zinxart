import { useEffect, useState } from 'react';
import {
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Crown,
  Download,
  ExternalLink,
  Heart,
  History,
  Image as ImageIcon,
  Lock,
  Maximize2,
  MessageCircle,
  Package,
  Pin,
  PlayCircle,
  Smartphone,
  Sparkles,
  Terminal,
  X,
} from 'lucide-react';
import {
  ApkItem,
  PromptItem,
  ROW_COLOR_MAP,
  formatApkMeta,
  formatPromptLength,
  isSafeExternalHttpUrl,
} from '../utils/catalog';
import { UiStrings } from '../utils/i18n';

interface DetailModalProps {
  apk: ApkItem | null;
  prompt: PromptItem | null;
  strings: UiStrings;
  isCopied: boolean;
  onCopyPrompt: (prompt: PromptItem) => void;
  onDownloadPrompt: (prompt: PromptItem) => void;
  onDownloadApk: (apk: ApkItem, override?: { url: string; version: string }) => void;
  onOpenPremium: (target: { id: string; kind: 'apk' | 'prompt'; title: string; category: string }) => void;
  onClose: () => void;
}

function ScreenshotGallery({
  screenshots,
  title,
  strings,
}: {
  screenshots: string[];
  title: string;
  strings: UiStrings;
}) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomed, setZoomed] = useState(false);

  useEffect(() => {
    setActiveIndex(0);
    setZoomed(false);
  }, [title, screenshots.length]);

  useEffect(() => {
    if (!zoomed) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        setZoomed(false);
      } else if (e.key === 'ArrowRight' && screenshots.length > 1) {
        setActiveIndex((prev) => (prev + 1) % screenshots.length);
      } else if (e.key === 'ArrowLeft' && screenshots.length > 1) {
        setActiveIndex((prev) => (prev - 1 + screenshots.length) % screenshots.length);
      }
    };
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  }, [zoomed, screenshots.length]);

  if (screenshots.length === 0) return null;

  const safeIndex = Math.min(activeIndex, screenshots.length - 1);
  const currentUrl = screenshots[safeIndex];

  return (
    <div data-testid="detail-screenshot-gallery" className="space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-zinc-200">
          <ImageIcon className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
          <span className="text-shimmer-zinx">{strings.screenshotsHeading}</span>
        </span>
        <span className="font-mono text-[11px] tabular-nums text-shimmer-zinx-soft">
          {safeIndex + 1} / {screenshots.length}
        </span>
      </div>

      <div className="relative overflow-hidden rounded-xl border border-white/10 bg-[#06070A]">
        <img
          src={currentUrl}
          alt={`${title} screenshot ${safeIndex + 1}`}
          onClick={() => setZoomed(true)}
          className="h-56 w-full cursor-zoom-in object-contain sm:h-64"
        />

        <button
          type="button"
          onClick={() => setZoomed(true)}
          aria-label={strings.zoomImageBtn}
          className="cursor-pointer absolute right-2.5 top-2.5 inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-white/15 bg-black/80 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-black/95"
        >
          <Maximize2 className="h-3 w-3 text-violet-300" aria-hidden="true" />
          <span>{strings.zoomImageBtn}</span>
        </button>

        {screenshots.length > 1 && (
          <>
            <button
              type="button"
              onClick={() =>
                setActiveIndex((prev) => (prev - 1 + screenshots.length) % screenshots.length)
              }
              aria-label="Previous screenshot"
              className="cursor-pointer absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/80 text-white hover:bg-black/95"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setActiveIndex((prev) => (prev + 1) % screenshots.length)}
              aria-label="Next screenshot"
              className="cursor-pointer absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/80 text-white hover:bg-black/95"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </>
        )}
      </div>

      {screenshots.length > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {screenshots.map((url, idx) => (
            <button
              key={`${url}-${idx}`}
              type="button"
              onClick={() => setActiveIndex(idx)}
              aria-label={`View screenshot ${idx + 1}`}
              aria-pressed={idx === safeIndex}
              className={`cursor-pointer h-14 w-20 shrink-0 overflow-hidden rounded-lg border transition-all ${
                idx === safeIndex
                  ? 'border-violet-400 ring-2 ring-violet-500/40'
                  : 'border-white/10 opacity-70 hover:opacity-100'
              }`}
            >
              <img
                src={url}
                alt={`${title} thumbnail ${idx + 1}`}
                className="h-full w-full object-cover"
              />
            </button>
          ))}
        </div>
      )}

      {zoomed && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/95 p-4"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label={strings.closeBtn}
            className="cursor-pointer fixed right-4 top-4 flex h-11 w-11 items-center justify-center rounded-full border border-white/20 bg-black/80 text-white hover:bg-white/15"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          <img
            src={currentUrl}
            alt={`${title} full view ${safeIndex + 1}`}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[90vh] max-w-[94vw] rounded-xl object-contain shadow-2xl"
          />
        </div>
      )}
    </div>
  );
}

function GuideAndTutorialBlock({
  guideText,
  tutorialUrl,
  strings,
}: {
  guideText?: string;
  tutorialUrl?: string;
  strings: UiStrings;
}) {
  const hasGuide = Boolean(guideText && guideText.trim());
  const safeTutorial = tutorialUrl && isSafeExternalHttpUrl(tutorialUrl) ? tutorialUrl : '';
  if (!hasGuide && !safeTutorial) return null;

  return (
    <div
      data-testid="detail-guide-section"
      className="rounded-xl border border-sky-500/25 bg-[#080C14] p-4 space-y-3 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-sky-300">
          <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="text-shimmer-zinx">{strings.guideHeading}</span>
        </h4>

        {safeTutorial && (
          <a
            href={safeTutorial}
            target="_blank"
            rel="noopener noreferrer"
            data-testid="detail-tutorial-link"
            className="tap-lively inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-sky-400/40 bg-sky-950/60 px-3 py-1.5 text-xs font-semibold text-sky-200 hover:border-sky-300/70 hover:bg-sky-900/70 whitespace-nowrap"
          >
            <PlayCircle className="h-3.5 w-3.5 text-sky-300" aria-hidden="true" />
            <span>{strings.tutorialBtn}</span>
            <ExternalLink className="h-3 w-3 opacity-80" aria-hidden="true" />
          </a>
        )}
      </div>

      {hasGuide && (
        <p className="text-shimmer-zinx-soft text-xs leading-relaxed whitespace-pre-wrap">
          {guideText}
        </p>
      )}
    </div>
  );
}

export function DetailModal({
  apk,
  prompt,
  strings,
  isCopied,
  onCopyPrompt,
  onDownloadPrompt,
  onDownloadApk,
  onOpenPremium,
  onClose,
}: DetailModalProps) {
  const isOpen = Boolean(apk || prompt);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const apkColor = apk ? ROW_COLOR_MAP[apk.colorTheme] : null;
  const promptColor = prompt ? ROW_COLOR_MAP[prompt.colorTheme] : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="detail-modal-title"
        className="line-enter card-3d-obsidian max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-white/12 p-6 text-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {apk && apkColor && (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className={`ambient-float icon-3d-obsidian flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    apk.isPremium ? 'border-amber-500/35 text-amber-400' : apkColor.obsidianIconText
                  }`}
                >
                  {apk.isPremium ? <Crown className="h-5 w-5" /> : <Package className="h-5 w-5" />}
                </div>
                <div>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-shimmer-zinx-soft">
                    {apk.isPinned && (
                      <span className="inline-flex items-center gap-1 text-violet-300">
                        <Pin className="h-3 w-3" aria-hidden="true" />
                        {strings.pinnedBadge} ·
                      </span>
                    )}
                    {apk.isPremium && (
                      <span className="text-amber-400">{strings.premiumBadge} ·</span>
                    )}
                    <span>{apk.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{apk.updatedAtLabel || 'Latest Build'}</span>
                  </p>
                  <h3
                    id="detail-modal-title"
                    className="text-shimmer-zinx mt-0.5 font-display text-xl font-bold"
                  >
                    {apk.name}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={strings.closeBtn}
                className="cursor-pointer flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-zinc-400 hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <ScreenshotGallery
                screenshots={apk.screenshots || []}
                title={apk.name}
                strings={strings}
              />

              <p className="text-shimmer-zinx-soft text-sm leading-relaxed">{apk.summary}</p>

              <div className="rounded-xl border border-white/[0.08] bg-[#08090C] p-4 space-y-2 text-xs shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]">
                <div className="flex items-center justify-between gap-4">
                  <span className="text-shimmer-zinx-soft">{strings.packageIdLabel}</span>
                  <span className="text-shimmer-zinx font-mono font-medium">{apk.packageName}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-shimmer-zinx-soft">{strings.specsLabel}</span>
                  <span className="text-shimmer-zinx font-mono font-medium">{formatApkMeta(apk)}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="inline-flex items-center gap-1.5 text-shimmer-zinx-soft">
                    <Smartphone className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    <span>{strings.androidRequirementLabel}</span>
                  </span>
                  <span className="font-mono font-semibold text-emerald-300">{apk.minAndroid}</span>
                </div>
                <div className="flex items-center justify-between gap-4">
                  <span className="text-shimmer-zinx-soft">{strings.apkFileLabel}</span>
                  <span className="text-shimmer-zinx font-mono font-medium truncate max-w-[240px]">
                    {apk.fileName || `${apk.name.toLowerCase().replace(/\s+/g, '-')}.apk`}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-4 border-t border-white/[0.06] pt-2">
                  <span className="inline-flex items-center gap-1.5 font-mono text-shimmer-zinx-soft tabular-nums">
                    <Download className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                    {apk.downloadsCount ?? 0} {strings.downloadsUnit}
                  </span>
                  <span className="inline-flex items-center gap-1.5 font-mono text-shimmer-zinx-soft tabular-nums">
                    <Heart className="h-3.5 w-3.5 text-rose-400" aria-hidden="true" />
                    {apk.likesCount ?? 0} {strings.likeLabel}
                  </span>
                </div>
              </div>

              <div>
                <h4 className="text-shimmer-zinx font-display text-sm font-bold">
                  {strings.whatsInsideModalHeading}
                </h4>
                {apk.whatsInside.length > 0 ? (
                  <ul className="mt-2.5 space-y-2">
                    {apk.whatsInside.map((item, idx) => (
                      <li
                        key={`${apk.id}-inside-${idx}`}
                        className="flex items-start gap-2.5 text-sm text-zinc-300"
                      >
                        <CheckCircle2
                          className={`mt-0.5 h-4 w-4 shrink-0 ${
                            apk.isPremium ? 'text-amber-400' : apkColor.obsidianIconText
                          }`}
                          aria-hidden="true"
                        />
                        <span className="text-shimmer-zinx-soft">{item}</span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="text-shimmer-zinx-soft mt-2 text-xs">{strings.noFeaturesYet}</p>
                )}
              </div>

              <GuideAndTutorialBlock
                guideText={apk.guideText}
                tutorialUrl={apk.tutorialUrl}
                strings={strings}
              />

              {apk.changelog && (() => {
                const lines = apk.changelog
                  .split(/\r?\n/)
                  .map((l) => l.replace(/^[-•*]\s*/, '').trim())
                  .filter(Boolean);
                return (
                  <div
                    data-testid="detail-whats-new-section"
                    className="rounded-xl border border-emerald-500/25 bg-[#07100D] p-4 space-y-2.5 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-emerald-300">
                        <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{strings.whatsNewHeading}</span>
                      </h4>
                      <span className="font-mono text-[11px] font-semibold text-emerald-300/90">
                        v{apk.version} · {strings.latestBadge}
                      </span>
                    </div>
                    {lines.length > 1 ? (
                      <ul className="space-y-1.5">
                        {lines.map((line, idx) => (
                          <li key={`${apk.id}-wn-${idx}`} className="flex items-start gap-2 text-xs leading-relaxed text-zinc-200">
                            <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" aria-hidden="true" />
                            <span>{line}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-xs leading-relaxed text-zinc-200 whitespace-pre-wrap">
                        {apk.changelog}
                      </p>
                    )}
                  </div>
                );
              })()}

              {apk.versionHistory && apk.versionHistory.length > 0 && (
                <div
                  data-testid="detail-version-history-section"
                  className="rounded-xl border border-white/10 bg-[#08090C] p-4 space-y-3 shadow-[inset_0_2px_8px_rgba(0,0,0,0.65)]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h4 className="inline-flex items-center gap-1.5 font-display text-sm font-bold text-amber-300">
                      <History className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{strings.versionHistoryHeading}</span>
                    </h4>
                    <span className="font-mono text-[11px] text-zinc-400 tabular-nums">
                      {apk.versionHistory.length}
                    </span>
                  </div>

                  <div className="relative space-y-2.5 border-l border-white/12 pl-3.5">
                    {apk.versionHistory.map((ver, idx) => (
                      <div
                        key={`${apk.id}-hist-${ver.version}-${idx}`}
                        className="relative rounded-lg border border-white/[0.08] bg-[#101319] p-3"
                      >
                        <span
                          aria-hidden="true"
                          className="absolute -left-[19px] top-4 h-2.5 w-2.5 rounded-full border-2 border-[#08090C] bg-amber-400/90"
                        />
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-mono font-bold text-white">v{ver.version}</span>
                              {ver.dateLabel && (
                                <span className="text-[11px] text-zinc-400">{ver.dateLabel}</span>
                              )}
                              {ver.sizeMb > 0 && (
                                <span className="font-mono text-[11px] text-zinc-400">
                                  · {ver.sizeMb.toFixed(1)} MB
                                </span>
                              )}
                              {ver.minAndroid && (
                                <span className="font-mono text-[11px] text-emerald-300/90">
                                  · {ver.minAndroid}
                                </span>
                              )}
                            </div>
                            {ver.notes && (
                              <p className="text-xs leading-relaxed text-zinc-300 whitespace-pre-wrap">
                                {ver.notes}
                              </p>
                            )}
                          </div>

                          {apk.isPremium ? (
                            <button
                              type="button"
                              onClick={() => {
                                onClose();
                                onOpenPremium({
                                  id: apk.id,
                                  kind: 'apk',
                                  title: `${apk.name} v${ver.version}`,
                                  category: apk.category,
                                });
                              }}
                              className="cursor-pointer inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-amber-500/40 bg-[#14110A] px-2.5 py-1 text-[11px] font-semibold text-amber-300 hover:bg-[#1E180C]"
                            >
                              <Lock className="h-3 w-3" aria-hidden="true" />
                              <span>{strings.premiumBadge}</span>
                            </button>
                          ) : ver.downloadUrl ? (
                            <button
                              type="button"
                              onClick={() =>
                                onDownloadApk(apk, { url: ver.downloadUrl, version: ver.version })
                              }
                              className="cursor-pointer inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-white/15 bg-[#191D26] px-3 py-1 text-[11px] font-semibold text-zinc-100 hover:border-amber-400/50 hover:bg-[#232938]"
                            >
                              <Download className="h-3 w-3 text-amber-300" aria-hidden="true" />
                              <span>{strings.downloadOldVersion}</span>
                            </button>
                          ) : null}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {apk.isPremium && (
                <div className="flex items-center gap-2.5 rounded-xl border border-amber-500/35 bg-[#14110A] p-3.5 text-xs text-amber-200">
                  <Lock className="h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>{strings.premiumLockedPreviewNote}</span>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-3 border-t border-white/[0.08] pt-4">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer min-h-[44px] rounded-xl border border-white/12 bg-[#1A1D24] px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-[#232732]"
              >
                <span className="text-shimmer-zinx-soft">{strings.closeBtn}</span>
              </button>
              {apk.isPremium ? (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenPremium({ id: apk.id, kind: 'apk', title: apk.name, category: apk.category });
                  }}
                  className="cursor-pointer tap-lively btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400/50 bg-[#14110A] px-5 py-2 text-xs font-bold text-amber-400 hover:border-amber-300/80 hover:bg-[#1C170D]"
                >
                  <MessageCircle className="h-4 w-4" aria-hidden="true" />
                  <span className="text-shimmer-zinx">{strings.premiumWhatsappApk}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => onDownloadApk(apk)}
                  className={`cursor-pointer tap-lively btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-xl px-5 py-2 text-xs font-semibold ${apkColor.buttonBg} ${apkColor.buttonHover}`}
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  <span className="text-shimmer-zinx-on-btn">{strings.download}</span>
                </button>
              )}
            </div>
          </>
        )}

        {prompt && promptColor && (
          <>
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-start gap-3">
                <div
                  aria-hidden="true"
                  className={`ambient-float icon-3d-obsidian flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                    prompt.isPremium ? 'border-amber-500/35 text-amber-400' : promptColor.obsidianIconText
                  }`}
                >
                  {prompt.isPremium ? <Crown className="h-5 w-5" /> : <Terminal className="h-5 w-5" />}
                </div>
                <div>
                  <p className="flex flex-wrap items-center gap-1.5 text-xs font-semibold text-shimmer-zinx-soft">
                    {prompt.isPinned && (
                      <span className="inline-flex items-center gap-1 text-violet-300">
                        <Pin className="h-3 w-3" aria-hidden="true" />
                        {strings.pinnedBadge} ·
                      </span>
                    )}
                    {prompt.isPremium && (
                      <span className="text-amber-400">{strings.premiumBadge} ·</span>
                    )}
                    <span>{prompt.category}</span>
                    <span aria-hidden="true">·</span>
                    <span>{prompt.modelTarget}</span>
                  </p>
                  <h3
                    id="detail-modal-title"
                    className="text-shimmer-zinx mt-0.5 font-display text-xl font-bold"
                  >
                    {prompt.title}
                  </h3>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={strings.closeBtn}
                className="cursor-pointer flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl text-zinc-400 hover:bg-white/[0.08] hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-5 space-y-4">
              <ScreenshotGallery
                screenshots={prompt.screenshots || []}
                title={prompt.title}
                strings={strings}
              />

              <p className="text-shimmer-zinx-soft text-sm leading-relaxed">{prompt.summary}</p>

              <GuideAndTutorialBlock
                guideText={prompt.guideText}
                tutorialUrl={prompt.tutorialUrl}
                strings={strings}
              />

              {prompt.isPremium ? (
                <div
                  data-testid="prompt-preview-locked"
                  className="flex items-start gap-3 rounded-xl border border-amber-500/35 bg-[#14110A] p-4 text-xs text-amber-200"
                >
                  <Lock className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" aria-hidden="true" />
                  <span>{strings.premiumLockedPreviewNote}</span>
                </div>
              ) : (
                <div
                  data-testid="prompt-preview-body"
                  className="rounded-xl border border-white/[0.08] bg-[#08090C] p-4 shadow-[inset_0_2px_10px_rgba(0,0,0,0.65)]"
                >
                  <p className="text-shimmer-zinx-soft font-mono text-xs leading-relaxed whitespace-pre-wrap">
                    {prompt.promptText}
                  </p>
                </div>
              )}
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-between gap-3 border-t border-white/[0.08] pt-4">
              <div className="flex flex-wrap items-center gap-3 font-mono text-xs text-shimmer-zinx-soft tabular-nums">
                {!prompt.isPremium && (
                  <>
                    <span>{formatPromptLength(prompt.promptText)}</span>
                    <span aria-hidden="true">·</span>
                  </>
                )}
                <span>
                  {prompt.copiesCount ?? 0} {strings.copiesUnit}
                </span>
                <span aria-hidden="true">·</span>
                <span className="inline-flex items-center gap-1">
                  <Heart className="h-3 w-3 text-rose-400" aria-hidden="true" />
                  {prompt.likesCount ?? 0}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="cursor-pointer min-h-[44px] rounded-xl border border-white/12 bg-[#1A1D24] px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-[#222630]"
                >
                  <span className="text-shimmer-zinx-soft">{strings.closeBtn}</span>
                </button>
                {prompt.isPremium ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenPremium({ id: prompt.id, kind: 'prompt', title: prompt.title, category: prompt.category });
                    }}
                    className="cursor-pointer tap-lively btn-3d inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-amber-400/50 bg-[#14110A] px-5 py-2 text-xs font-bold text-amber-400 hover:border-amber-300/80 hover:bg-[#1C170D]"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    <span className="text-shimmer-zinx">{strings.premiumWhatsappPrompt}</span>
                  </button>
                ) : (
                  <>
                    <button
                      type="button"
                      onClick={() => onDownloadPrompt(prompt)}
                      className="cursor-pointer tap-lively inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#1A1D24] px-4 py-2 text-xs font-semibold text-zinc-100 hover:bg-[#242936]"
                    >
                      <Download className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                      <span className="text-shimmer-zinx-soft">{strings.download}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onCopyPrompt(prompt)}
                      className={`cursor-pointer tap-lively btn-3d inline-flex min-h-[44px] items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors ${
                        isCopied ? 'bg-emerald-500' : 'bg-emerald-600 hover:bg-emerald-500'
                      }`}
                    >
                      {isCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="text-shimmer-zinx-on-btn">{strings.copied}</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                          <span className="text-shimmer-zinx-on-btn">{strings.copyPrompt}</span>
                        </>
                      )}
                    </button>
                  </>
                )}
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
