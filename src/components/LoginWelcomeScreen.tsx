import React, { useState } from "react";
import { AccessibilitySettings, AppLanguage, UserProfile } from "../types";
import { useLanguage } from "../i18n/LanguageContext";
import { VOICE_CONFIG } from "../i18n/voiceConfig";
import { formatDisabilityLabelForLanguage } from "../i18n/translations";
import { triggerHaptic, playEarcon } from "../services/speechService";
import {
  ArrowRight,
  CheckCircle2,
  Contrast,
  Lock,
  Moon,
  Sparkles,
  Sun,
  Type,
  UserCheck,
} from "lucide-react";

interface LoginWelcomeScreenProps {
  userProfile: UserProfile;
  settings: AccessibilitySettings;
  onUpdateSettings: (partial: Partial<AccessibilitySettings>) => void;
  onSignIn: (displayName: string) => Promise<void>;
  loggedOutNotice?: boolean;
}

export const LoginWelcomeScreen: React.FC<LoginWelcomeScreenProps> = ({
  userProfile,
  settings,
  onUpdateSettings,
  onSignIn,
  loggedOutNotice = false,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const [nameInput, setNameInput] = useState(userProfile.name || "");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const hasSavedProfile = Boolean(
    userProfile.onboardingCompleted || userProfile.name?.trim()
  );
  const localizedDisability = formatDisabilityLabelForLanguage(
    userProfile.disabilities,
    userProfile.disabilityLabel,
    language
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    triggerHaptic(30);
    playEarcon("success");
    try {
      await onSignIn(nameInput.trim() || userProfile.name || "");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex flex-col justify-between p-4 sm:p-6">
      {/* Top Accessibility & Language Bar */}
      <header className="mx-auto w-full max-w-4xl flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs">
            <svg
              width="20"
              height="20"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="m7 15 5 5 5-5" />
              <path d="m7 9 5-5 5 5" />
            </svg>
          </div>
          <span className="text-lg font-extrabold tracking-tight text-[var(--text-primary)]">
            {t.common.brandName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <select
            aria-label={t.common.selectLanguage}
            value={language}
            onChange={(e) => {
              triggerHaptic(15);
              setLanguage(e.target.value as AppLanguage);
            }}
            className="h-10 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-semibold text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-border)] cursor-pointer"
          >
            <option value="en">{VOICE_CONFIG.en.displayOption}</option>
            <option value="hi">{VOICE_CONFIG.hi.displayOption}</option>
          </select>

          <button
            type="button"
            aria-pressed={settings.dyslexicFont}
            onClick={() => onUpdateSettings({ dyslexicFont: !settings.dyslexicFont })}
            title={t.nav.header.dyslexicToggleTitle}
            className={`flex h-10 items-center gap-1 rounded-xl border px-2.5 text-xs font-semibold cursor-pointer ${
              settings.dyslexicFont
                ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
            }`}
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aa</span>
          </button>

          <button
            type="button"
            aria-pressed={settings.darkMode}
            onClick={() => onUpdateSettings({ darkMode: !settings.darkMode })}
            aria-label={settings.darkMode ? t.nav.header.lightMode : t.nav.header.darkMode}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] cursor-pointer"
          >
            {settings.darkMode ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            aria-pressed={settings.highContrast}
            onClick={() => onUpdateSettings({ highContrast: !settings.highContrast })}
            aria-label={t.nav.header.highContrastTitle}
            className={`flex h-10 w-10 items-center justify-center rounded-xl border cursor-pointer ${
              settings.highContrast
                ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
            }`}
          >
            <Contrast className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Main Welcome / Sign In Card */}
      <main className="mx-auto w-full max-w-xl my-auto py-8">
        <div className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-9 shadow-sm space-y-6">
          {loggedOutNotice && (
            <div
              role="status"
              className="flex items-center gap-2.5 rounded-xl border border-[var(--success-border)] bg-[var(--success-surface)] px-4 py-3 text-xs sm:text-sm font-semibold text-[var(--success-text)]"
            >
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
              <span>{t.auth.loggedOutToast}</span>
            </div>
          )}

          <div className="space-y-2">
            <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <Sparkles className="h-4 w-4" aria-hidden="true" />
              <span>{t.auth.welcomeEyebrow}</span>
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {hasSavedProfile && userProfile.name
                ? `${t.auth.welcomeBackHeading} ${userProfile.name}`
                : t.auth.welcomeHeading}
            </h1>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {t.auth.welcomeSubheading}
            </p>
          </div>

          {hasSavedProfile && (
            <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-4 flex items-start gap-3">
              <UserCheck className="h-5 w-5 shrink-0 text-[var(--accent-text)] mt-0.5" aria-hidden="true" />
              <div className="text-xs sm:text-sm">
                <div className="font-bold text-[var(--text-primary)]">
                  {t.auth.savedProfileBadge}
                </div>
                <div className="text-[var(--text-secondary)] mt-0.5">
                  {localizedDisability}
                </div>
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="login-display-name"
                className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] mb-1.5"
              >
                {t.auth.displayNameLabel}
              </label>
              <input
                id="login-display-name"
                type="text"
                value={nameInput}
                onChange={(e) => setNameInput(e.target.value)}
                placeholder={t.auth.displayNamePlaceholder}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-3 text-sm sm:text-base font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
              />
            </div>

            <button
              id="welcome-sign-in-btn"
              type="submit"
              disabled={isSubmitting}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3.5 text-sm sm:text-base font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-all hover:-translate-y-0.5 shadow-sm cursor-pointer disabled:opacity-60"
            >
              <span>{isSubmitting ? t.auth.signingInBtn : t.auth.signInBtn}</span>
              <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
            </button>
          </form>

          <div className="flex items-center gap-2 text-xs text-[var(--text-muted)] pt-1">
            <Lock className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{t.auth.protectedNotice}</span>
          </div>
        </div>
      </main>

      <footer className="mx-auto w-full max-w-4xl text-center text-xs text-[var(--text-secondary)]">
        {t.home.footerBrand}
      </footer>
    </div>
  );
};
