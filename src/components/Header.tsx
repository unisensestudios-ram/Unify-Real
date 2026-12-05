import React, { useState, useEffect, useRef } from "react";
import { AppLanguage, AppMode, AccessibilitySettings, UserProfile } from "../types";
import {
  triggerHaptic,
  describeCurrentScreen,
  playEarcon,
  subscribeSpeechState,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import { VOICE_CONFIG } from "../i18n/voiceConfig";
import {
  ArrowLeft,
  Menu,
  Settings,
  Sun,
  Moon,
  ShieldAlert,
  Volume2,
  Type,
  Contrast,
  ChevronDown,
  LogOut,
  User,
} from "lucide-react";

interface HeaderProps {
  currentMode: AppMode;
  onNavigateHome: () => void;
  onOpenMobileMenu: () => void;
  settings: AccessibilitySettings;
  onUpdateSettings: (newSettings: Partial<AccessibilitySettings>) => void;
  onOpenSettingsModal: () => void;
  onOpenProfileModal: () => void;
  onRequestLogout: () => void;
  onTriggerEmergency?: () => void;
  userProfile?: UserProfile;
}

export const Header: React.FC<HeaderProps> = ({
  currentMode,
  onNavigateHome,
  onOpenMobileMenu,
  settings,
  onUpdateSettings,
  onOpenSettingsModal,
  onOpenProfileModal,
  onRequestLogout,
  onTriggerEmergency,
  userProfile,
}) => {
  const { language, setLanguage, t } = useLanguage();
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isProfileDropdownOpen, setIsProfileDropdownOpen] = useState(false);
  const profileMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const handleOutsideClick = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setIsProfileDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutsideClick);
    return () => document.removeEventListener("mousedown", handleOutsideClick);
  }, []);

  useEffect(() => {
    return subscribeSpeechState(setIsSpeaking);
  }, []);

  const displayName = userProfile?.name || t.common.friend;
  const compactLanguageLabel = language === "hi" ? "🇮🇳 हिं" : "🇬🇧 EN";

  const currentScale = Math.min(1.5, Math.max(0.85, settings.textScale || 1.0));
  const adjustTextScale = (delta: number) => {
    const next = Math.min(1.5, Math.max(0.85, Number((currentScale + delta).toFixed(2))));
    triggerHaptic(15);
    playEarcon("tap");
    onUpdateSettings({ textScale: next });
  };

  return (
    <header className="sticky top-0 z-30 h-16 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md px-2 sm:px-5 lg:px-6">
      <div className="mx-auto flex h-full max-w-6xl 2xl:max-w-7xl items-center justify-between gap-1.5 sm:gap-3 min-w-0">
        {/* Left: Mobile Drawer Trigger + Visible UNISENSE Branding + Context */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 min-w-0 flex-1">
          <button
            id="mobile-sidebar-toggle-btn"
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onOpenMobileMenu();
            }}
            aria-label={t.nav.header.openMenu}
            className="flex lg:hidden min-h-[44px] w-10 sm:w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-subtle)] transition-colors"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>

          {/* Visible Mobile/Tablet UNISENSE Brand Lockup (Sidebar owns brand on lg+) */}
          <button
            id="header-brand-home-btn"
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onNavigateHome();
            }}
            aria-label={`${t.common.brandName} — ${t.nav.header.backToDashboard}`}
            className="flex lg:hidden min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg pr-1 text-left focus-visible:outline-none"
          >
            <span className="flex h-7 w-7 sm:h-8 sm:w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs">
              <svg
                width="16"
                height="16"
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
            </span>
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
              {t.common.brandName}
            </span>
          </button>

          {currentMode !== "home" && (
            <button
              id="nav-back-button"
              type="button"
              onClick={() => {
                triggerHaptic(20);
                onNavigateHome();
              }}
              aria-label={t.nav.header.backToDashboard}
              title={t.nav.header.backToDashboard}
              className="hidden sm:flex min-h-[44px] h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-subtle)] transition-colors"
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        {/* Right: Unclipped Language Selector + Progressive Global Controls + Compact SOS */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          {/* Language Selector (Compact crisp badge on <640px, full option label on >=640px) */}
          <div className="relative flex items-center shrink-0">
            <label htmlFor="global-language-selector" className="sr-only">
              {t.common.selectLanguage}
            </label>
            <div
              aria-hidden="true"
              className="flex sm:hidden min-h-[44px] items-center justify-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2 text-xs font-bold text-[var(--text-primary)] whitespace-nowrap pointer-events-none"
            >
              <span>{compactLanguageLabel}</span>
              <ChevronDown className="h-3 w-3 text-[var(--text-muted)]" />
            </div>
            <select
              id="global-language-selector"
              value={language}
              onChange={(e) => {
                triggerHaptic(15);
                playEarcon("tap");
                setLanguage(e.target.value as AppLanguage);
              }}
              aria-label={t.common.selectLanguage}
              title={t.common.selectLanguage}
              className="absolute inset-0 h-full w-full opacity-0 sm:static sm:opacity-100 sm:h-10 sm:w-auto rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] sm:px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] focus:outline-none focus:border-[var(--accent-border)] transition-colors cursor-pointer shrink-0"
            >
              <option value="en">{VOICE_CONFIG.en.displayOption}</option>
              <option value="hi">{VOICE_CONFIG.hi.displayOption}</option>
            </select>
          </div>

          {/* Describe My Screen Audio Trigger */}
          <button
            id="describe-screen-header-btn"
            type="button"
            aria-pressed={isSpeaking}
            onClick={() => {
              triggerHaptic(30);
              describeCurrentScreen(
                currentMode,
                userProfile?.name,
                settings.speechSpeed || 1.0,
                language
              );
            }}
            title={isSpeaking ? t.nav.header.stopSpeaking : t.nav.header.describeScreen}
            aria-label={isSpeaking ? t.nav.header.stopSpeaking : t.nav.header.describeScreen}
            className={`flex min-h-[44px] w-10 sm:h-10 sm:w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              isSpeaking
                ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--accent-text)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-subtle)]"
            }`}
          >
            <Volume2 className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Text Size Controls (A- / A+) for Low Vision & Reading Comfort */}
          <div
            className="hidden lg:flex h-10 items-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-0.5 shrink-0"
            role="group"
            aria-label={language === "hi" ? "पाठ आकार नियंत्रण" : "Text size controls"}
          >
            <button
              id="header-text-smaller-btn"
              type="button"
              onClick={() => adjustTextScale(-0.1)}
              disabled={currentScale <= 0.85}
              aria-label={language === "hi" ? "अक्षर छोटे करें" : "Decrease text size"}
              title={language === "hi" ? "अक्षर छोटे करें" : "Decrease text size"}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-[var(--text-secondary)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-40 transition-colors"
            >
              A-
            </button>
            <button
              id="header-text-larger-btn"
              type="button"
              onClick={() => adjustTextScale(0.1)}
              disabled={currentScale >= 1.5}
              aria-label={language === "hi" ? "अक्षर बड़े करें" : "Increase text size"}
              title={language === "hi" ? "अक्षर बड़े करें" : "Increase text size"}
              className="flex h-8 w-8 items-center justify-center rounded-lg text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--bg-subtle)] hover:text-[var(--text-primary)] disabled:opacity-40 transition-colors"
            >
              A+
            </button>
          </div>

          {/* Quick Dyslexia Font Toggle (Tablet/Desktop header; also inside Mobile Drawer) */}
          <button
            id="toggle-dyslexic-font-btn"
            type="button"
            aria-pressed={settings.dyslexicFont}
            onClick={() => {
              triggerHaptic(15);
              playEarcon("tap");
              onUpdateSettings({ dyslexicFont: !settings.dyslexicFont });
            }}
            aria-label={`${t.nav.header.dyslexicToggleTitle}: ${
              settings.dyslexicFont ? t.nav.header.dyslexicFontActive : t.nav.header.dyslexicFontOff
            }`}
            title={`${t.nav.header.dyslexicToggleTitle} (${
              settings.dyslexicFont ? t.common.active : t.nav.header.off
            })`}
            className={`hidden md:flex h-10 px-2.5 items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              settings.dyslexicFont
                ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)] shadow-xs"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)]"
            }`}
          >
            <Type className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Aa</span>
          </button>

          {/* Dark / Light Mode Toggle (Tablet/Desktop header; also inside Mobile Drawer) */}
          <button
            id="toggle-dark-mode-btn"
            type="button"
            aria-pressed={settings.darkMode}
            onClick={() => {
              triggerHaptic(15);
              playEarcon("tap");
              onUpdateSettings({ darkMode: !settings.darkMode });
            }}
            aria-label={`${t.nav.header.switchTo} ${
              settings.darkMode ? t.nav.header.lightMode : t.nav.header.darkMode
            }`}
            title={`${t.nav.header.switchTo} ${
              settings.darkMode ? t.nav.header.lightMode : t.nav.header.darkMode
            }`}
            className="hidden md:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
          >
            {settings.darkMode ? (
              <Sun className="h-4 w-4 text-amber-400" aria-hidden="true" />
            ) : (
              <Moon className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            )}
          </button>

          {/* High Contrast AAA Toggle (Desktop header; also inside Mobile Drawer & Settings) */}
          <button
            id="toggle-high-contrast-btn"
            type="button"
            aria-pressed={settings.highContrast}
            onClick={() => {
              triggerHaptic(20);
              playEarcon("tap");
              onUpdateSettings({ highContrast: !settings.highContrast });
            }}
            aria-label={`${t.nav.header.highContrastTitle}: ${
              settings.highContrast ? t.nav.header.on : t.nav.header.off
            }`}
            title={t.nav.header.highContrastTitle}
            className={`hidden lg:flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors ${
              settings.highContrast
                ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)]"
            }`}
          >
            <Contrast className="h-4 w-4" aria-hidden="true" />
          </button>

          {/* Settings Modal Button (Tablet+ header; also in Mobile Drawer) */}
          <button
            id="open-settings-modal-btn"
            type="button"
            onClick={() => {
              triggerHaptic(15);
              onOpenSettingsModal();
            }}
            aria-label={t.nav.header.openSettingsLabel}
            className="hidden sm:flex h-10 w-10 lg:w-auto lg:px-3 items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap shrink-0"
          >
            <Settings className="h-4 w-4 text-[var(--text-secondary)]" aria-hidden="true" />
            <span className="hidden lg:inline">{t.common.settings}</span>
          </button>

          {/* User Profile Menu Button & Dropdown (Desktop) */}
          <div ref={profileMenuRef} className="relative hidden xl:block shrink-0">
            <button
              id="header-profile-btn"
              type="button"
              aria-expanded={isProfileDropdownOpen}
              aria-haspopup="menu"
              onClick={() => {
                triggerHaptic(15);
                setIsProfileDropdownOpen((prev) => !prev);
              }}
              aria-label={t.nav.header.editProfileLabel}
              title={t.nav.header.editProfileTitle}
              className="flex h-10 items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent-surface)] text-[var(--accent-text)] font-bold text-[11px]">
                {displayName.charAt(0).toUpperCase()}
              </span>
              <span className="max-w-[96px] truncate">{displayName}</span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-[var(--text-muted)] transition-transform ${
                  isProfileDropdownOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            {isProfileDropdownOpen && (
              <div
                role="menu"
                aria-label={t.common.profile}
                className="absolute right-0 mt-2 w-52 rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-1.5 shadow-xl z-50 space-y-1"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    triggerHaptic(15);
                    setIsProfileDropdownOpen(false);
                    onOpenProfileModal();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                >
                  <User className="h-4 w-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                  <span>{t.nav.header.editProfileTitle}</span>
                </button>

                <button
                  id="header-logout-btn"
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    triggerHaptic(25);
                    setIsProfileDropdownOpen(false);
                    onRequestLogout();
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)]/70 px-3 py-2 text-xs font-bold text-[var(--danger-text)] hover:bg-[var(--danger-surface)] transition-colors cursor-pointer"
                >
                  <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.nav.items.logout}</span>
                </button>
              </div>
            )}
          </div>

          {/* Compact Instant Emergency SOS Button */}
          {onTriggerEmergency && (
            <button
              id="header-emergency-btn"
              type="button"
              onClick={() => {
                triggerHaptic(60);
                onTriggerEmergency();
              }}
              aria-label={t.common.sosFull}
              title={t.common.sosFull}
              className="flex min-h-[44px] sm:h-10 items-center gap-1 sm:gap-1.5 rounded-xl bg-[var(--danger)] px-2 min-[360px]:px-2.5 sm:px-3 text-[11px] sm:text-xs font-bold text-white hover:bg-[var(--danger-hover)] transition-colors cursor-pointer whitespace-nowrap shrink-0 shadow-xs"
            >
              <ShieldAlert className="h-3.5 w-3.5 sm:h-4 sm:w-4 shrink-0" aria-hidden="true" />
              <span>{t.common.sosShort}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
};

