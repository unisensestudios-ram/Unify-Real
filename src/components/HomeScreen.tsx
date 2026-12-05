import React, { useState, useEffect } from "react";
import { AppMode, AccessibilitySettings, UserProfile } from "../types";
import {
  speakText,
  triggerHaptic,
  playEarcon,
  describeCurrentScreen,
  subscribeSpeechState,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import { formatDisabilityLabelForLanguage } from "../i18n/translations";
import {
  ArrowRight,
  BookOpen,
  Bot,
  Compass,
  Hand,
  MapPin,
  Mic,
  RotateCcw,
  ShieldAlert,
  Sparkles,
  UserCheck,
  Volume2,
  Waves,
} from "lucide-react";

interface HomeScreenProps {
  onSelectMode: (mode: AppMode) => void;
  settings: AccessibilitySettings;
  userProfile: UserProfile;
  onOpenOnboarding: () => void;
  onOpenTutorial: () => void;
  onTriggerEmergency: () => void;
  onInstantEmergencyPhrase: (phraseText: string) => void;
}

export const HomeScreen: React.FC<HomeScreenProps> = ({
  onSelectMode,
  settings,
  userProfile,
  onOpenOnboarding,
  onOpenTutorial,
  onTriggerEmergency,
  onInstantEmergencyPhrase,
}) => {
  const { t, language } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);

  useEffect(() => {
    return subscribeSpeechState(setIsSpeaking);
  }, []);

  const handleModeClick = (mode: AppMode) => {
    triggerHaptic(35);
    playEarcon("navigate");
    onSelectMode(mode);
  };

  const handleBuildProfileClick = () => {
    triggerHaptic(35);
    playEarcon("navigate");
    onOpenOnboarding();
  };

  const handleQuickSay = (text: string) => {
    triggerHaptic(60);
    playEarcon("confirm");
    speakText(text, settings.speechSpeed);
    onInstantEmergencyPhrase(text);
  };

  const handleReadAloudHome = () => {
    triggerHaptic(30);
    describeCurrentScreen(
      "home",
      userProfile.name,
      settings.speechSpeed || 1.0,
      language
    );
  };

  const localizedDisabilityLabel = formatDisabilityLabelForLanguage(
    userProfile.disabilities,
    userProfile.disabilityLabel,
    language
  );

  const isFocusMode = settings.focusMode;

  return (
    <div className="flex flex-col gap-6 sm:gap-8 py-1 pb-10">
      {/* 1. HERO SECTION */}
      <section
        aria-labelledby="unisense-hero-heading"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 sm:p-8 lg:p-10 shadow-xs transition-colors"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero Copy & Primary CTA */}
          <div className="lg:col-span-7 space-y-5 min-w-0">
            <h1
              id="unisense-hero-heading"
              className="text-3xl sm:text-4xl lg:text-5xl font-extrabold tracking-tight text-[var(--text-primary)] leading-[1.12]"
            >
              {t.home.heroHeading}
            </h1>

            <p className="text-lg sm:text-xl font-bold text-[var(--accent-text)] leading-snug">
              {t.home.heroSubheading}
            </p>

            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed max-w-2xl">
              {t.home.heroDescription}
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                id="hero-build-profile-btn"
                type="button"
                onClick={handleBuildProfileClick}
                className="touch-target inline-flex items-center justify-center gap-2.5 rounded-xl bg-[var(--accent)] px-6 py-3.5 text-sm sm:text-base font-extrabold tracking-wide text-[var(--accent-fg)] shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:bg-[var(--accent-hover)] hover:shadow-md active:translate-y-0 cursor-pointer"
              >
                <span>{t.home.buildProfileCta}</span>
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              </button>

              <a
                href="#more-tools-heading"
                className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-subtle)] px-5 py-3.5 text-sm font-bold text-[var(--text-primary)] transition-colors hover:border-[var(--accent)] hover:bg-[var(--accent-surface)]"
              >
                <span>{t.home.exploreToolsCta}</span>
              </a>
            </div>

            {/* Quiet Accessibility Helper Actions */}
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs font-semibold text-[var(--text-secondary)]">
              <button
                id="home-read-aloud-btn"
                type="button"
                aria-pressed={isSpeaking}
                onClick={handleReadAloudHome}
                title={
                  isSpeaking
                    ? t.nav.header.stopSpeaking
                    : t.home.describeScreenTitle
                }
                className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 transition-colors cursor-pointer ${
                  isSpeaking
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "hover:bg-[var(--bg-subtle)] text-[var(--accent-text)]"
                }`}
              >
                <Volume2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>
                  {isSpeaking
                    ? t.nav.header.stopSpeaking
                    : t.home.describeScreenBtn}
                </span>
              </button>

              <span aria-hidden="true" className="text-[var(--border-strong)]">
                ·
              </span>

              <button
                id="home-tutorial-btn"
                type="button"
                onClick={() => {
                  triggerHaptic(20);
                  onOpenTutorial();
                }}
                title={t.home.tutorialTitle}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] transition-colors cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{t.home.tutorialBtn}</span>
              </button>

              {userProfile.onboardingCompleted && userProfile.name && (
                <>
                  <span
                    aria-hidden="true"
                    className="text-[var(--border-strong)]"
                  >
                    ·
                  </span>
                  <button
                    type="button"
                    onClick={handleBuildProfileClick}
                    className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[var(--accent-text)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  >
                    <UserCheck className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>
                      {userProfile.name} ({t.home.editProfileCta})
                    </span>
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Right Hero Platform Preview Card (Calm, Clean Soft Mint Card) */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 sm:p-6 space-y-4">
              <div className="flex items-center justify-between gap-3 pb-3 border-b border-[var(--border-subtle)]">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
                    <Sparkles className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                      {t.common.brandName}
                    </div>
                    <div className="text-sm font-bold text-[var(--text-primary)] truncate">
                      {userProfile.onboardingCompleted && userProfile.name
                        ? `${t.home.welcomeBack} ${userProfile.name}`
                        : t.common.tagline}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2.5">
                {[
                  {
                    icon: Bot,
                    label: t.home.features.voiceAiTitle,
                    mode: "voice-ai" as AppMode,
                  },
                  {
                    icon: Mic,
                    label: t.home.features.speechTitle,
                    mode: "speech-to-text" as AppMode,
                  },
                  {
                    icon: Hand,
                    label: t.home.features.signTitle,
                    mode: "sign-language" as AppMode,
                  },
                  {
                    icon: BookOpen,
                    label: t.home.features.readerTitle,
                    mode: "easy-reader" as AppMode,
                  },
                  {
                    icon: Waves,
                    label: t.home.features.soundTitle,
                    mode: "sound-detector" as AppMode,
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.mode}
                      type="button"
                      onClick={() => handleModeClick(item.mode)}
                      className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-2.5 text-left transition-all hover:border-[var(--accent-border)] hover:translate-x-0.5 cursor-pointer group"
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          className="h-4 w-4 shrink-0 text-[var(--accent-text)]"
                          aria-hidden="true"
                        />
                        <span className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] truncate">
                          {item.label}
                        </span>
                      </span>
                      <ArrowRight
                        className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent-text)] transition-colors"
                        aria-hidden="true"
                      />
                    </button>
                  );
                })}
              </div>

              <div className="pt-1 text-xs text-[var(--text-secondary)]">
                {t.home.activeProfileLabel}{" "}
                <strong className="text-[var(--text-primary)]">
                  {localizedDisabilityLabel || t.common.standard}
                </strong>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* HOW IT WORKS SECTION */}
      <section
        aria-labelledby="how-it-works-heading"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 lg:p-8 space-y-5 shadow-xs"
      >
        <h2
          id="how-it-works-heading"
          className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]"
        >
          {t.home.howItWorksHeading}
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {t.home.howItWorksSteps.map((item, idx) => {
            const stepAction =
              idx === 0
                ? handleBuildProfileClick
                : idx === 1
                ? () => handleModeClick("voice-ai")
                : () => handleModeClick("guide");

            return (
              <button
                key={item.step}
                type="button"
                onClick={stepAction}
                className="flex flex-col justify-between text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-5 transition-all hover:border-[var(--accent-border)] hover:-translate-y-0.5 cursor-pointer group"
              >
                <div className="space-y-3">
                  <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-xs font-extrabold text-[var(--accent-fg)] tabular-nums">
                    {item.step}
                  </span>
                  <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {item.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* DISABILITY AWARENESS AT A GLANCE SECTION */}
      <section
        id="disability-awareness-glance"
        aria-labelledby="awareness-glance-heading"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 lg:p-8 space-y-5 shadow-xs"
      >
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <h2
              id="awareness-glance-heading"
              className="text-xl sm:text-2xl font-extrabold tracking-tight text-[var(--text-primary)]"
            >
              {t.home.awareness.title}
            </h2>
            <p className="text-base sm:text-lg font-extrabold text-[var(--accent-text)]">
              {t.home.awareness.prominentStat}{" "}
              <span className="text-xs font-semibold text-[var(--text-muted)]">
                ({t.home.awareness.prominentSource})
              </span>
            </p>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
              {t.home.awareness.intro}
            </p>
          </div>

          <button
            id="home-awareness-explore-more-btn"
            type="button"
            onClick={() => handleModeClick("info")}
            className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-xs sm:text-sm font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-all hover:-translate-y-0.5 shadow-xs shrink-0 cursor-pointer"
          >
            <span>{t.home.awareness.exploreMoreBtn}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          {t.home.awareness.cards.map((card) => (
            <div
              key={card.label}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-1"
            >
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {card.label}
              </div>
              <div className="text-lg sm:text-xl font-extrabold text-[var(--accent-text)] tabular-nums">
                {card.value}
              </div>
              <p className="text-xs text-[var(--text-secondary)] leading-snug">
                {card.detail}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Essential Companion Tools & 112 Safety Bar (Preserved cleanly without clutter) */}
      {!isFocusMode && (
        <section
          aria-labelledby="more-tools-heading"
          className="space-y-4"
        >
          <h2
            id="more-tools-heading"
            className="text-base sm:text-lg font-bold text-[var(--text-primary)]"
          >
            {t.home.moreToolsHeading}
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              id="mode-accessibility-tracker-card"
              type="button"
              onClick={() => handleModeClick("accessibility-tracker")}
              className="flex items-start gap-3.5 text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 hover:border-[var(--accent-border)] transition-colors cursor-pointer group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-surface)] text-[var(--accent-text)]">
                <MapPin className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  {t.home.trackerTitle}
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {t.home.trackerDesc}
                </p>
              </div>
            </button>

            <button
              id="mode-guide-card-btn"
              type="button"
              onClick={() => handleModeClick("guide")}
              className="flex items-start gap-3.5 text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 hover:border-[var(--accent-border)] transition-colors cursor-pointer group"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-surface)] text-[var(--accent-text)]">
                <Compass className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--text-primary)]">
                  {t.home.guideTitle}
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {t.home.guideDesc}
                </p>
              </div>
            </button>

            <button
              id="home-sos-action-btn"
              type="button"
              onClick={() => {
                triggerHaptic(60);
                onTriggerEmergency();
              }}
              className="flex items-start gap-3.5 text-left rounded-2xl border border-[var(--danger-border)] bg-[var(--danger-surface)] p-4 sm:p-5 hover:border-[var(--danger)] transition-colors cursor-pointer"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--danger)] text-white">
                <ShieldAlert className="h-5 w-5" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="text-sm font-bold text-[var(--danger-text)]">
                  {t.home.sosTitle}
                </div>
                <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                  {t.home.sosDesc}
                </p>
              </div>
            </button>
          </div>
        </section>
      )}

      {/* Quick Counter & Assistance Cards */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6 transition-colors">
        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
          {t.home.quickHeading}
        </h3>
        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 mb-4">
          {t.home.quickDesc}
        </p>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <button
            id="quick-deaf-btn"
            type="button"
            onClick={() => handleQuickSay(t.home.quickDeafSpeak)}
            className="touch-target flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-center transition-colors hover:border-[var(--accent-border)] active:scale-97 cursor-pointer"
          >
            <span className="text-2xl mb-1" aria-hidden="true">
              🧏
            </span>
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {t.home.quickDeafLabel}
            </span>
          </button>

          <button
            id="quick-help-btn"
            type="button"
            onClick={() => handleQuickSay(t.home.quickHelpSpeak)}
            className="touch-target flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-center transition-colors hover:border-[var(--accent-border)] active:scale-97 cursor-pointer"
          >
            <span className="text-2xl mb-1" aria-hidden="true">
              🆘
            </span>
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {t.home.quickHelpLabel}
            </span>
          </button>

          <button
            id="quick-pain-btn"
            type="button"
            onClick={() => handleQuickSay(t.home.quickPainSpeak)}
            className="touch-target flex flex-col items-center justify-center rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)] p-3.5 text-center text-[var(--danger-text)] transition-colors hover:border-[var(--danger)] active:scale-97 cursor-pointer"
          >
            <span className="text-2xl mb-1" aria-hidden="true">
              🩹
            </span>
            <span className="text-xs font-bold">{t.home.quickPainLabel}</span>
          </button>

          <button
            id="quick-write-btn"
            type="button"
            onClick={() => handleQuickSay(t.home.quickWriteSpeak)}
            className="touch-target flex flex-col items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-center transition-colors hover:border-[var(--accent-border)] active:scale-97 cursor-pointer"
          >
            <span className="text-2xl mb-1" aria-hidden="true">
              ✍️
            </span>
            <span className="text-xs font-bold text-[var(--text-primary)]">
              {t.home.quickWriteLabel}
            </span>
          </button>
        </div>
      </section>

      {/* Clean Minimal Footer */}
      <footer className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-secondary)]">
        <span className="font-bold text-[var(--text-primary)]">
          {t.home.footerBrand}
        </span>
        <span>
          {t.home.activeProfileLabel}{" "}
          <strong className="text-[var(--accent-text)]">
            {userProfile.name || t.common.active}
          </strong>{" "}
          ({localizedDisabilityLabel || t.common.standard})
        </span>
      </footer>
    </div>
  );
};
