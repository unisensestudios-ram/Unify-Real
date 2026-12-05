import React from "react";
import { X, Volume2, Copy, Check } from "lucide-react";
import { speakText, triggerHaptic } from "../services/speechService";
import { AccessibilitySettings } from "../types";
import { useLanguage } from "../i18n/LanguageContext";

interface EmergencyPhraseModalProps {
  phraseText: string | null;
  onClose: () => void;
  settings: AccessibilitySettings;
}

export const EmergencyPhraseModal: React.FC<EmergencyPhraseModalProps> = ({
  phraseText,
  onClose,
  settings,
}) => {
  const { t } = useLanguage();
  const [copied, setCopied] = React.useState(false);

  if (!phraseText) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(phraseText);
    setCopied(true);
    triggerHaptic(30);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleSpeak = () => {
    triggerHaptic(40);
    speakText(phraseText, settings.speechSpeed);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.modals.emergencyPhrase.badge}
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19343A]/55 p-3 sm:p-4 backdrop-blur-sm overflow-y-auto"
    >
      <div className="relative w-full max-w-lg max-h-[92dvh] overflow-y-auto my-auto rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-4 sm:p-6 shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-4">
          <span className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-surface)] px-3 py-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
            {t.modals.emergencyPhrase.badge}
          </span>
          <button
            onClick={onClose}
            aria-label={t.common.close}
            className="touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* High-Contrast Text for Counter Staff to Read */}
        <div className="my-5 sm:my-6 rounded-xl bg-[var(--bg-subtle)] p-4 sm:p-6 border border-[var(--border-subtle)]">
          <p className="text-2xl sm:text-4xl font-extrabold text-[var(--text-primary)] leading-tight text-center break-words">
            &ldquo;{phraseText}&rdquo;
          </p>
        </div>

        {/* Action Bar */}
        <div className="flex flex-wrap gap-3">
          <button
            onClick={handleSpeak}
            className="touch-target flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 px-5 text-sm sm:text-base font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-normal text-center leading-tight"
          >
            <Volume2 className="h-5 w-5 shrink-0" />
            <span>{t.modals.emergencyPhrase.speakAgain}</span>
          </button>

          <button
            onClick={handleCopy}
            className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] py-3.5 px-5 text-sm font-bold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer whitespace-normal text-center leading-tight"
          >
            {copied ? <Check className="h-5 w-5 shrink-0 text-[var(--accent-text)]" /> : <Copy className="h-5 w-5 shrink-0" />}
            <span>{copied ? t.common.copied : t.common.copy}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
