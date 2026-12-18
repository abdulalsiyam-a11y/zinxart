import { MessageCircle } from 'lucide-react';
import { SiteConfig, buildWhatsappOrderUrl } from '../utils/catalog';
import { UiStrings } from '../utils/i18n';

interface FloatingSupportButtonProps {
  config: SiteConfig;
  strings: UiStrings;
}

export function FloatingSupportButton({ config, strings }: FloatingSupportButtonProps) {
  if (!config.whatsappSupportEnabled || !config.premiumWhatsappNumber.trim()) {
    return null;
  }

  const href = buildWhatsappOrderUrl(config.premiumWhatsappNumber, undefined, config.appName);

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={`${strings.whatsappSupportLabel}: ${config.premiumWhatsappNumber}`}
      data-testid="floating-whatsapp-support"
      className="tap-lively btn-lively-breathe fixed right-4 bottom-4 z-40 inline-flex h-12 w-12 items-center justify-center gap-2 rounded-full border border-emerald-400/50 bg-[#0D1914]/95 text-xs font-bold text-emerald-300 shadow-[0_14px_34px_-10px_rgba(16,185,129,0.55)] backdrop-blur-md transition-colors hover:border-emerald-300/80 hover:bg-[#13261E] sm:right-6 sm:bottom-6 sm:h-auto sm:w-auto sm:min-h-[46px] sm:rounded-2xl sm:px-4 sm:py-2.5"
    >
      <MessageCircle className="h-5 w-5 shrink-0 text-emerald-400 sm:h-4 sm:w-4" aria-hidden="true" />
      <span className="hidden text-shimmer-zinx whitespace-nowrap sm:inline">{strings.whatsappSupportLabel}</span>
    </a>
  );
}
