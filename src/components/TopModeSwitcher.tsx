import { Languages, MessageSquarePlus, Package, Terminal } from 'lucide-react';
import { HubMode, LanguageCode, SiteConfig, THEME_PRESET_MAP } from '../utils/catalog';
import { UiStrings } from '../utils/i18n';
import { PWAInstallButton } from './PWAInstallButton';

interface TopModeSwitcherProps {
  config: SiteConfig;
  strings: UiStrings;
  lang: LanguageCode;
  activeMode: HubMode;
  apkCount: number;
  promptCount: number;
  onSelectMode: (mode: HubMode) => void;
  onChangeLang: (lang: LanguageCode) => void;
  onOpenRequest: () => void;
}

export function TopModeSwitcher({
  config,
  strings,
  lang,
  activeMode,
  apkCount,
  promptCount,
  onSelectMode,
  onChangeLang,
  onOpenRequest,
}: TopModeSwitcherProps) {
  const theme = THEME_PRESET_MAP[config.themePreset];

  return (
    <div className="mx-auto max-w-6xl px-4 pt-4 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <nav
          aria-label="Workspace mode switcher"
          data-testid="top-mode-switcher"
          className="surface-3d-tray-obsidian grid w-full grid-cols-2 gap-2 rounded-2xl border border-white/10 p-1.5 transition-all duration-300 sm:inline-grid sm:w-auto sm:min-w-[390px]"
        >
          <button
            type="button"
            onClick={() => onSelectMode('apk')}
            aria-pressed={activeMode === 'apk'}
            className={`cursor-pointer tap-lively inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-500 ${
              activeMode === 'apk'
                ? `btn-3d ${theme.primaryBg} text-white`
                : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <Package
              className={`h-4 w-4 ${activeMode === 'apk' ? 'ambient-float' : 'text-violet-300'}`}
              aria-hidden="true"
            />
            <span className={activeMode === 'apk' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
              {config.apkTabLabel}
            </span>
            <span
              className={`font-mono text-xs tabular-nums ${
                activeMode === 'apk' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'
              }`}
            >
              {apkCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectMode('prompt')}
            aria-pressed={activeMode === 'prompt'}
            className={`cursor-pointer tap-lively inline-flex min-h-[44px] items-center justify-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-500 ${
              activeMode === 'prompt'
                ? 'btn-3d bg-emerald-600 text-white hover:bg-emerald-500'
                : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
            }`}
          >
            <Terminal
              className={`h-4 w-4 ${activeMode === 'prompt' ? 'ambient-float' : 'text-emerald-300'}`}
              aria-hidden="true"
            />
            <span className={activeMode === 'prompt' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
              {config.promptTabLabel}
            </span>
            <span
              className={`font-mono text-xs tabular-nums ${
                activeMode === 'prompt' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'
              }`}
            >
              {promptCount}
            </span>
          </button>
        </nav>

        <div className="flex w-full flex-wrap items-center justify-between gap-2 sm:w-auto sm:justify-end">
          <div className="flex items-center gap-2">
            <PWAInstallButton strings={strings} />

            <button
              type="button"
              onClick={onOpenRequest}
              data-testid="open-request-btn"
              className="cursor-pointer tap-lively inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-violet-500/35 bg-[#12141B] px-3.5 py-2 text-xs font-semibold text-white hover:border-violet-400/60 hover:bg-[#191C26] whitespace-nowrap shrink-0"
            >
              <MessageSquarePlus className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
              <span className="text-shimmer-zinx">{strings.requestShortBtn}</span>
            </button>
          </div>

          <div
            role="group"
            aria-label="Language switch"
            data-testid="language-switcher"
            className="surface-3d-tray-obsidian inline-flex items-center gap-1 rounded-xl border border-white/10 p-1 shrink-0"
          >
            <Languages className="ml-1.5 h-3.5 w-3.5 text-violet-300 shrink-0" aria-hidden="true" />
            <button
              type="button"
              onClick={() => onChangeLang('en')}
              aria-pressed={lang === 'en'}
              data-testid="lang-en-btn"
              className={`cursor-pointer tap-lively min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                lang === 'en'
                  ? `btn-3d ${theme.primaryBg} text-white`
                  : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span className={lang === 'en' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>EN</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeLang('bn')}
              aria-pressed={lang === 'bn'}
              data-testid="lang-bn-btn"
              className={`cursor-pointer tap-lively min-h-[34px] rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors whitespace-nowrap ${
                lang === 'bn'
                  ? `btn-3d ${theme.primaryBg} text-white`
                  : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
              }`}
            >
              <span className={lang === 'bn' ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>বাংলা</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
