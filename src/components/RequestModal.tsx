import { FormEvent, useEffect, useState } from 'react';
import { CheckCircle2, MessageSquarePlus, Send, X } from 'lucide-react';
import { UiStrings } from '../utils/i18n';

interface RequestModalProps {
  isOpen: boolean;
  strings: UiStrings;
  onSubmit: (payload: {
    kind: 'apk' | 'prompt' | 'feedback';
    title: string;
    details: string;
    contact: string;
  }) => Promise<void>;
  onClose: () => void;
}

export function RequestModal({ isOpen, strings, onSubmit, onClose }: RequestModalProps) {
  const [kind, setKind] = useState<'apk' | 'prompt' | 'feedback'>('apk');
  const [title, setTitle] = useState('');
  const [details, setDetails] = useState('');
  const [contact, setContact] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const onEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onEsc);
    return () => window.removeEventListener('keydown', onEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!title.trim() || !details.trim()) {
      setErrorMsg(strings.requestErrorRequired);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        kind,
        title: title.trim(),
        details: details.trim(),
        contact: contact.trim(),
      });
      setTitle('');
      setDetails('');
      setContact('');
      setSubmitted(true);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Request failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="request-modal-title"
        data-testid="request-modal"
        className="line-enter card-3d-obsidian w-full max-w-lg rounded-2xl border border-violet-500/30 p-6 text-white shadow-[0_24px_60px_-12px_rgba(139,92,246,0.32)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="icon-3d-obsidian flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-violet-400">
              <MessageSquarePlus className="ambient-float h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h3 id="request-modal-title" className="text-shimmer-zinx font-display text-lg font-bold">
                {strings.requestModalTitle}
              </h3>
              <p className="text-shimmer-zinx-soft mt-0.5 text-xs">{strings.requestModalSubtitle}</p>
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

        {submitted ? (
          <div className="mt-6 rounded-2xl border border-emerald-500/30 bg-[#0A0C0E] p-6 text-center space-y-3">
            <CheckCircle2 className="ambient-float mx-auto h-10 w-10 text-emerald-400" aria-hidden="true" />
            <h4 className="text-shimmer-zinx font-display text-base font-bold">
              {strings.requestSuccessTitle}
            </h4>
            <p className="text-shimmer-zinx-soft text-xs">{strings.requestSuccessDesc}</p>
            <div className="mt-4 flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSubmitted(false)}
                className="cursor-pointer tap-lively min-h-[40px] rounded-xl border border-white/12 bg-[#171920] px-4 py-2 text-xs font-semibold hover:bg-[#222530]"
              >
                <span className="text-shimmer-zinx-soft">{strings.sendAnotherRequest}</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer tap-lively btn-3d min-h-[40px] rounded-xl bg-violet-600 px-5 py-2 text-xs font-semibold hover:bg-violet-500"
              >
                <span className="text-shimmer-zinx-on-btn">{strings.closeBtn}</span>
              </button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <span className="text-shimmer-zinx-soft block text-xs font-semibold">
                {strings.requestTypeLabel}
              </span>
              <div className="mt-1.5 grid grid-cols-3 gap-2">
                {(['apk', 'prompt', 'feedback'] as const).map((option) => {
                  const label =
                    option === 'apk'
                      ? strings.requestTypeApk
                      : option === 'prompt'
                        ? strings.requestTypePrompt
                        : strings.requestTypeFeedback;
                  const active = kind === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => setKind(option)}
                      aria-pressed={active}
                      className={`cursor-pointer tap-lively min-h-[38px] rounded-xl border px-2.5 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                        active
                          ? 'btn-3d border-violet-500/60 bg-violet-600 text-white'
                          : 'border-white/10 bg-[#0C0E13] text-zinc-300 hover:bg-[#171A22]'
                      }`}
                    >
                      <span className={active ? 'text-shimmer-zinx-on-btn' : 'text-shimmer-zinx-soft'}>
                        {label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label htmlFor="req-title" className="text-shimmer-zinx-soft block text-xs font-semibold">
                {strings.requestTitleLabel}
              </label>
              <input
                id="req-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder={strings.requestTitlePlaceholder}
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-white/12 bg-[#090B0F] px-3.5 text-xs text-violet-100 placeholder:text-zinc-500 focus:border-violet-500/70 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="req-details" className="text-shimmer-zinx-soft block text-xs font-semibold">
                {strings.requestDetailsLabel}
              </label>
              <textarea
                id="req-details"
                rows={3}
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                placeholder={strings.requestDetailsPlaceholder}
                className="mt-1.5 w-full rounded-xl border border-white/12 bg-[#090B0F] p-3 text-xs text-violet-100 placeholder:text-zinc-500 focus:border-violet-500/70 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="req-contact" className="text-shimmer-zinx-soft block text-xs font-semibold">
                {strings.requestContactLabel}
              </label>
              <input
                id="req-contact"
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={strings.requestContactPlaceholder}
                className="mt-1.5 min-h-[40px] w-full rounded-xl border border-white/12 bg-[#090B0F] px-3.5 text-xs text-violet-100 placeholder:text-zinc-500 focus:border-violet-500/70 focus:outline-none"
              />
            </div>

            {errorMsg && (
              <p role="alert" className="rounded-xl border border-rose-500/35 bg-rose-950/50 px-3 py-2 text-xs text-rose-300">
                {errorMsg}
              </p>
            )}

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="cursor-pointer tap-lively min-h-[42px] rounded-xl border border-white/12 bg-[#171920] px-4 py-2 text-xs font-semibold hover:bg-[#222530]"
              >
                <span className="text-shimmer-zinx-soft">{strings.closeBtn}</span>
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="cursor-pointer tap-lively btn-lively-breathe btn-3d inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-violet-600 px-5 py-2 text-xs font-semibold text-white hover:bg-violet-500 disabled:opacity-50"
              >
                <Send className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="text-shimmer-zinx-on-btn">
                  {submitting ? strings.submittingRequest : strings.submitRequestBtn}
                </span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
