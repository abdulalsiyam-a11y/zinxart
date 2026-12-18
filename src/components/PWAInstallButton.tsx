import { useEffect, useState } from 'react';
import { Download, PlusSquare, Share, Smartphone, Wifi, WifiOff, X } from 'lucide-react';
import { useOnlineStatus } from '../hooks/useOnlineStatus';
import { usePWAInstall } from '../hooks/usePWAInstall';
import { UiStrings } from '../utils/i18n';

interface PWAInstallButtonProps {
  strings: UiStrings;
}

export function PWAInstallButton({ strings }: PWAInstallButtonProps) {
  const { canInstall, showIOSGuide, setShowIOSGuide, promptInstall } = usePWAInstall();

  if (!canInstall) return null;

  return (
    <>
      <button
        type="button"
        onClick={() => void promptInstall()}
        data-testid="pwa-install-btn"
        className="cursor-pointer tap-lively inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-emerald-500/40 bg-[#101816] px-3 py-2 text-xs font-semibold text-emerald-300 hover:border-emerald-400/70 hover:bg-[#14221D] whitespace-nowrap shrink-0"
      >
        <Download className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
        <span className="text-shimmer-zinx">{strings.installAppBtn}</span>
      </button>

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="ios-install-title"
            className="line-enter card-3d-obsidian w-full max-w-sm rounded-2xl border border-white/15 p-5 text-white shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="icon-3d-obsidian flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-emerald-400">
                  <Smartphone className="h-5 w-5" aria-hidden="true" />
                </div>
                <h3 id="ios-install-title" className="text-shimmer-zinx font-display text-base font-bold">
                  {strings.iosInstallTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label={strings.closeBtn}
                className="cursor-pointer flex h-9 w-9 items-center justify-center rounded-lg text-zinc-400 hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <ol className="mt-4 space-y-3 text-xs text-zinc-300">
              <li className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#0B0D12] p-3">
                <Share className="mt-0.5 h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
                <span className="text-shimmer-zinx-soft">{strings.iosInstallStep1}</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#0B0D12] p-3">
                <PlusSquare className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
                <span className="text-shimmer-zinx-soft">{strings.iosInstallStep2}</span>
              </li>
              <li className="flex items-start gap-2.5 rounded-xl border border-white/[0.08] bg-[#0B0D12] p-3">
                <Smartphone className="mt-0.5 h-4 w-4 shrink-0 text-violet-400" aria-hidden="true" />
                <span className="text-shimmer-zinx-soft">{strings.iosInstallStep3}</span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="cursor-pointer tap-lively btn-3d mt-5 min-h-[42px] w-full rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-500"
            >
              <span className="text-shimmer-zinx-on-btn">{strings.closeBtn}</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}

export function OfflineIndicator({ strings }: { strings: UiStrings }) {
  const isOnline = useOnlineStatus();
  const [showBackOnline, setShowBackOnline] = useState(false);
  const [wasOffline, setWasOffline] = useState(false);

  useEffect(() => {
    if (!isOnline) {
      setWasOffline(true);
      setShowBackOnline(false);
      return;
    }
    if (wasOffline) {
      setShowBackOnline(true);
      const timer = window.setTimeout(() => setShowBackOnline(false), 3000);
      return () => window.clearTimeout(timer);
    }
  }, [isOnline, wasOffline]);

  if (isOnline && !showBackOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className={`line-enter fixed bottom-5 left-4 z-40 inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-semibold shadow-xl backdrop-blur-md ${
        isOnline
          ? 'border-emerald-500/45 bg-emerald-950/90 text-emerald-200'
          : 'border-amber-500/45 bg-amber-950/90 text-amber-200'
      }`}
    >
      {isOnline ? (
        <Wifi className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
      ) : (
        <WifiOff className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
      )}
      <span>{isOnline ? strings.onlineMessage : strings.offlineMessage}</span>
    </div>
  );
}
