import { useEffect, useState } from 'react';
import { Check, Copy, Crown, ExternalLink, MessageCircle, X } from 'lucide-react';
import { SiteConfig, buildWhatsappOrderUrl } from '../utils/catalog';
import { UiStrings } from '../utils/i18n';

export interface PremiumTarget {
  id: string;
  kind: 'apk' | 'prompt';
  title: string;
  category: string;
}

interface PremiumModalProps {
  target: PremiumTarget | null;
  config: SiteConfig;
  strings: UiStrings;
  onWhatsappClick?: (target: PremiumTarget) => void;
  onClose: () => void;
}

export function PremiumModal({
  target,
  config,
  strings,
  onWhatsappClick,
  onClose,
}: PremiumModalProps) {
  const [copiedNum, setCopiedNum] = useState(false);

  useEffect(() => {
    if (!target) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [target, onClose]);

  if (!target) return null;

  const phone = config.premiumWhatsappNumber || '01318456746';
  const whatsappUrl = buildWhatsappOrderUrl(phone, target.title, config.appName);

  const handleCopyPhone = async () => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(phone);
      }
    } catch {
      // Ignore clipboard failure
    }
    setCopiedNum(true);
    window.setTimeout(() => setCopiedNum(false), 2000);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="premium-modal-title"
        data-testid="premium-modal"
        className="line-enter card-3d-obsidian w-full max-w-md rounded-2xl border border-amber-500/35 p-6 text-white shadow-[0_24px_60px_-12px_rgba(245,158,11,0.28)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="icon-3d-obsidian flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-amber-500/40 text-amber-400">
              <Crown className="crown-lively h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <p className="text-shimmer-zinx-soft text-xs font-semibold">
                {strings.premiumBadge} {target.kind === 'apk' ? 'APK' : 'Prompt'} · {target.category}
              </p>
              <h3
                id="premium-modal-title"
                className="text-lively-float text-shimmer-zinx mt-0.5 font-display text-lg font-bold"
              >
                {target.title}
              </h3>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label={strings.closeBtn}
            className="cursor-pointer tap-lively flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-white/10 bg-[#171920] text-zinc-400 hover:bg-[#222530] hover:text-white"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 rounded-2xl border border-amber-500/25 bg-[#0A0B0E] p-4 space-y-3">
          <p className="text-shimmer-zinx text-base font-semibold leading-relaxed">
            {config.premiumNoticeText || 'এই প্রিমিয়াম প্রম্পট ও এপিকে নিতে চাইলে এই নাম্বারে মেসেজ দিন'}
          </p>
          <p className="text-shimmer-zinx-soft text-xs">{strings.whatsappSubtitle}</p>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => onWhatsappClick?.(target)}
            data-testid="premium-whatsapp-link"
            className="tap-lively btn-lively-breathe btn-3d mt-2 flex min-h-[52px] w-full items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-emerald-600 to-emerald-500 px-4 py-3 text-white hover:from-emerald-500 hover:to-emerald-400"
          >
            <span className="flex items-center gap-3">
              <MessageCircle className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-left">
                <span className="text-shimmer-zinx-on-btn block text-[11px] font-medium">
                  {strings.whatsappDirectTitle}
                </span>
                <span className="text-shimmer-zinx-on-btn font-mono text-base font-bold tracking-wide tabular-nums">
                  {phone}
                </span>
              </span>
            </span>
            <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
          </a>
        </div>

        <div className="mt-5 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleCopyPhone}
            className="cursor-pointer tap-lively inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-white/12 bg-[#171920] px-3.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-[#222530]"
          >
            {copiedNum ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                <span className="text-shimmer-zinx">
                  {strings.copiedNumberBtn} {phone}
                </span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5 text-violet-300" aria-hidden="true" />
                <span className="text-shimmer-zinx-soft">
                  {strings.copyNumberBtn} {phone}
                </span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onClose}
            className="cursor-pointer tap-lively min-h-[40px] rounded-xl border border-white/12 bg-[#171920] px-4 py-2 text-xs font-semibold text-zinc-200 hover:bg-[#222530]"
          >
            <span className="text-shimmer-zinx-soft">{strings.closeBtn}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
