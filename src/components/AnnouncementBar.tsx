import { ExternalLink, Megaphone, X } from 'lucide-react';
import { ROW_COLOR_MAP, SiteConfig, isSafeDownloadUrl } from '../utils/catalog';
import { UiStrings } from '../utils/i18n';

interface AnnouncementBarProps {
  config: SiteConfig;
  strings: UiStrings;
  dismissed: boolean;
  onDismiss: () => void;
}

export function AnnouncementBar({
  config,
  strings,
  dismissed,
  onDismiss,
}: AnnouncementBarProps) {
  const message = config.announcementText.trim();
  if (dismissed || !config.announcementEnabled || !message) {
    return null;
  }

  const colorStyle = ROW_COLOR_MAP[config.announcementColor] || ROW_COLOR_MAP.violet;
  const safeHref =
    config.announcementLinkUrl && isSafeDownloadUrl(config.announcementLinkUrl)
      ? config.announcementLinkUrl
      : '';

  return (
    <div
      role="region"
      aria-label={strings.announcementBadge}
      data-testid="announcement-bar"
      className="mx-auto max-w-6xl px-4 pt-3 sm:px-6"
    >
      <div
        style={{ boxShadow: `0 8px 24px -10px ${colorStyle.glowRgba}` }}
        className={`card-3d-obsidian announcement-marquee flex items-center gap-3 overflow-hidden rounded-xl border px-3 py-2 ${colorStyle.obsidianBorder}`}
      >
        <span className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold">
          <Megaphone className={`ambient-sway h-3.5 w-3.5 ${colorStyle.obsidianIconText}`} aria-hidden="true" />
          <span className="text-shimmer-zinx">{strings.announcementBadge}</span>
        </span>

        <div className="relative flex-1 overflow-hidden">
          <div className="announcement-track items-center gap-10 whitespace-nowrap text-xs font-medium">
            {safeHref ? (
              <a
                href={safeHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 hover:underline"
              >
                <span className="text-shimmer-zinx">{message}</span>
                <ExternalLink className="h-3 w-3 shrink-0 text-violet-300" aria-hidden="true" />
              </a>
            ) : (
              <span className="text-shimmer-zinx">{message}</span>
            )}
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
            <span aria-hidden="true" className="text-shimmer-zinx-soft">
              {message}
            </span>
            <span aria-hidden="true" className="text-zinc-600">
              ·
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onDismiss}
          aria-label={strings.dismissNotice}
          className="cursor-pointer tap-lively flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/[0.08] hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
