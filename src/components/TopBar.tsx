import { useState } from 'react';
import { MessageSquarePlus, ShieldCheck, Upload } from 'lucide-react';
import { HubMode, SiteConfig, THEME_PRESET_MAP } from '../utils/catalog';
import { UiStrings } from '../utils/i18n';

export const ZINXART_AVATAR_URL = '/assets/zinxart-avatar.png';

interface TopBarProps {
  config: SiteConfig;
  strings: UiStrings;
  activeMode: HubMode;
  isAdminOpen: boolean;
  isAdminSignedIn: boolean;
  onSelectMode: (mode: HubMode) => void;
  onOpenUploader: () => void;
  onOpenRequest: () => void;
  onOpenAdmin: () => void;
}

export function TopBar({
  config,
  strings,
  activeMode,
  isAdminOpen,
  isAdminSignedIn,
  onSelectMode,
  onOpenUploader,
  onOpenRequest,
  onOpenAdmin,
}: TopBarProps) {
  const theme = THEME_PRESET_MAP[config.themePreset];
  const [avatarFailed, setAvatarFailed] = useState(false);

  return (
    <header className="border-b border-white/[0.08] bg-[#060709] transition-colors">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-8 px-4 py-3 sm:px-6">
        <button
          type="button"
          onClick={() => onSelectMode(config.defaultMode)}
          className="cursor-pointer flex items-center gap-3 font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-violet-500"
        >
          <span className="ambient-sway zinxart-avatar-ring relative inline-flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#0A0812]">
            {!avatarFailed ? (
              <img
                src={ZINXART_AVATAR_URL}
                alt={`${config.appName} brand mark`}
                referrerPolicy="no-referrer"
                onError={() => setAvatarFailed(true)}
                className="h-full w-full scale-[1.03] object-cover"
              />
            ) : (
              <span className="text-xs font-bold text-violet-300">
                {config.appName.slice(0, 1).toUpperCase()}
              </span>
            )}
          </span>
          <span className="text-shimmer-zinx tracking-wide">{config.appName}</span>
        </button>

        <nav
          aria-label="Top navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-zinc-400"
        >
          <button
            type="button"
            onClick={() => onSelectMode('apk')}
            className={`cursor-pointer tap-lively whitespace-nowrap shrink-0 py-1 transition-colors ${
              activeMode === 'apk' && !isAdminOpen
                ? 'font-semibold text-white underline decoration-violet-400/80 underline-offset-4'
                : 'hover:text-white'
            }`}
          >
            <span className={activeMode === 'apk' && !isAdminOpen ? 'text-shimmer-zinx' : 'text-shimmer-zinx-soft'}>
              {config.apkTabLabel}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onSelectMode('prompt')}
            className={`cursor-pointer tap-lively whitespace-nowrap shrink-0 py-1 transition-colors ${
              activeMode === 'prompt' && !isAdminOpen
                ? 'font-semibold text-white underline decoration-emerald-400/80 underline-offset-4'
                : 'hover:text-white'
            }`}
          >
            <span className={activeMode === 'prompt' && !isAdminOpen ? 'text-shimmer-zinx' : 'text-shimmer-zinx-soft'}>
              {config.promptTabLabel}
            </span>
          </button>
          {isAdminSignedIn && (
            <button
              type="button"
              onClick={onOpenUploader}
              className="cursor-pointer tap-lively inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 transition-colors hover:text-white"
            >
              <Upload className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span className="text-shimmer-zinx-soft">{strings.uploadApkNav}</span>
            </button>
          )}
          <button
            type="button"
            onClick={onOpenRequest}
            className="cursor-pointer tap-lively inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 py-1 transition-colors hover:text-white"
          >
            <MessageSquarePlus className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
            <span className="text-shimmer-zinx-soft">{strings.requestNav}</span>
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={onOpenAdmin}
            className={`cursor-pointer tap-lively btn-lively-breathe btn-3d inline-flex min-h-[40px] items-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 ${theme.primaryBg} ${theme.primaryHover}`}
          >
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
            <span className="text-shimmer-zinx-on-btn">
              {isAdminSignedIn ? strings.adminPanelBtn : strings.adminBtn}
            </span>
          </button>
        </div>
      </div>
    </header>
  );
}
