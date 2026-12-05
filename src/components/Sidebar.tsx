import React, { useEffect, useRef, useState } from "react";
import { AppMode, AccessibilitySettings, UserProfile } from "../types";
import { triggerHaptic, playEarcon } from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import { formatDisabilityLabelForLanguage } from "../i18n/translations";
import {
  LayoutDashboard,
  Bot,
  Mic,
  Hand,
  BookOpen,
  ShieldAlert,
  MapPin,
  Compass,
  Info,
  User,
  Settings,
  X,
  HelpCircle,
  Sun,
  Moon,
  Type,
  Contrast,
  LogOut,
  ChevronUp,
} from "lucide-react";

interface SidebarProps {
  currentMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  onOpenProfile: () => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
  onTriggerEmergency: () => void;
  onRequestLogout: () => void;
  userProfile: UserProfile;
  settings?: AccessibilitySettings;
  onUpdateSettings?: (newSettings: Partial<AccessibilitySettings>) => void;
  isMobileOpen: boolean;
  onCloseMobile: () => void;
}

interface NavGroup {
  label: string;
  items: Array<{
    id: string;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    mode?: AppMode;
    action?: () => void;
    isActive?: boolean;
  }>;
}

export const Sidebar: React.FC<SidebarProps> = ({
  currentMode,
  onSelectMode,
  onOpenProfile,
  onOpenSettings,
  onOpenTutorial,
  onTriggerEmergency,
  onRequestLogout,
  userProfile,
  settings,
  onUpdateSettings,
  isMobileOpen,
  onCloseMobile,
}) => {
  const { language, t } = useLanguage();
  const drawerCloseBtnRef = useRef<HTMLButtonElement | null>(null);
  const wasMobileOpenRef = useRef(false);
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  useEffect(() => {
    if (isMobileOpen) {
      wasMobileOpenRef.current = true;
      requestAnimationFrame(() => {
        drawerCloseBtnRef.current?.focus();
      });
    } else if (wasMobileOpenRef.current) {
      wasMobileOpenRef.current = false;
      document.getElementById("mobile-sidebar-toggle-btn")?.focus();
    }
  }, [isMobileOpen]);

  const handleModeNav = (mode: AppMode) => {
    triggerHaptic(20);
    playEarcon("navigate");
    onSelectMode(mode);
    onCloseMobile();
  };

  const navGroups: NavGroup[] = [
    {
      label: t.nav.groups.home,
      items: [
        {
          id: "nav-home",
          label: t.nav.items.dashboard,
          icon: LayoutDashboard,
          mode: "home",
          isActive: currentMode === "home",
        },
      ],
    },
    {
      label: t.nav.groups.communication,
      items: [
        {
          id: "nav-voice-ai",
          label: t.nav.items.voiceAi,
          icon: Bot,
          mode: "voice-ai",
          isActive: currentMode === "voice-ai",
        },
        {
          id: "nav-speech-to-text",
          label: t.nav.items.speechToText,
          icon: Mic,
          mode: "speech-to-text",
          isActive: currentMode === "speech-to-text",
        },
        {
          id: "nav-sign-language",
          label: t.nav.items.signLanguage,
          icon: Hand,
          mode: "sign-language",
          isActive: currentMode === "sign-language",
        },
        {
          id: "nav-easy-reader",
          label: t.nav.items.easyReader,
          icon: BookOpen,
          mode: "easy-reader",
          isActive: currentMode === "easy-reader",
        },
        {
          id: "nav-sound-detector",
          label: t.nav.items.soundDetector,
          icon: ShieldAlert,
          mode: "sound-detector",
          isActive: currentMode === "sound-detector",
        },
      ],
    },
    {
      label: t.nav.groups.accessibility,
      items: [
        {
          id: "nav-accessibility-tracker",
          label: t.nav.items.accessibilityTracker,
          icon: MapPin,
          mode: "accessibility-tracker",
          isActive: currentMode === "accessibility-tracker",
        },
        {
          id: "nav-guide",
          label: t.nav.items.guide,
          icon: Compass,
          mode: "guide",
          isActive: currentMode === "guide",
        },
        {
          id: "nav-info",
          label: t.nav.items.info,
          icon: Info,
          mode: "info",
          isActive: currentMode === "info",
        },
      ],
    },
    {
      label: t.nav.groups.account,
      items: [
        {
          id: "nav-profile",
          label: t.nav.items.profile,
          icon: User,
          mode: "profile-setup",
          isActive: currentMode === "profile-setup",
        },
        {
          id: "nav-settings",
          label: t.nav.items.settings,
          icon: Settings,
          action: () => {
            triggerHaptic(15);
            onOpenSettings();
            onCloseMobile();
          },
        },
        {
          id: "nav-tutorial",
          label: t.nav.items.tutorial,
          icon: HelpCircle,
          action: () => {
            triggerHaptic(15);
            onOpenTutorial();
            onCloseMobile();
          },
        },
      ],
    },
  ];

  const displayName = userProfile.name || t.common.friend;
  const formattedDisability = formatDisabilityLabelForLanguage(
    userProfile.disabilities,
    userProfile.disabilityLabel,
    language
  );

  const renderSidebarInner = (isDrawer: boolean) => (
    <div className="flex h-full flex-col bg-[var(--bg-sidebar)] text-[var(--text-primary)]">
      {/* Brand Lockup */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-[var(--border-subtle)] px-5">
        <button
          type="button"
          onClick={() => handleModeNav("home")}
          className="flex items-center gap-3 text-left focus-visible:outline-none"
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs">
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
          <span className="text-lg font-bold tracking-tight text-[var(--text-primary)] whitespace-nowrap">
            {t.common.brandName}
          </span>
        </button>

        {isDrawer && (
          <button
            ref={drawerCloseBtnRef}
            type="button"
            onClick={onCloseMobile}
            aria-label={t.nav.header.closeMenu}
            className="touch-target flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Grouped Navigation */}
      <nav
        aria-label={t.nav.contexts.homeSection}
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {navGroups.map((group) => (
          <div key={group.label}>
            <div className="px-3 mb-2 text-[11px] font-semibold tracking-wider text-[var(--text-muted)] uppercase">
              {group.label}
            </div>
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = item.icon;
                const active = Boolean(item.isActive);
                return (
                  <li key={item.id}>
                    <button
                      id={isDrawer ? `drawer-${item.id}` : `sidebar-${item.id}`}
                      type="button"
                      onClick={() => {
                        if (item.mode) {
                          handleModeNav(item.mode);
                        } else if (item.action) {
                          item.action();
                        }
                      }}
                      aria-current={active ? "page" : undefined}
                      className={`touch-target group relative flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                        active
                          ? "bg-[var(--bg-card)] text-[var(--text-primary)] font-semibold border border-[var(--border-strong)] shadow-xs"
                          : "text-[var(--text-secondary)] border border-transparent hover:bg-[var(--bg-card)]/80 hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {active && (
                        <span
                          aria-hidden="true"
                          className="h-4 w-1 rounded-full bg-[var(--accent)] shrink-0"
                        />
                      )}
                      <Icon
                        className={`h-4 w-4 shrink-0 transition-colors ${
                          active
                            ? "text-[var(--accent-text)]"
                            : "text-[var(--text-muted)] group-hover:text-[var(--text-primary)]"
                        }`}
                      />
                      <span className="truncate">{item.label}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {/* Bottom Quick Accessibility Toggles (Drawer) + Profile & Emergency SOS Footer */}
      <div className="shrink-0 border-t border-[var(--border-subtle)] p-3 space-y-2.5">
        {isDrawer && settings && onUpdateSettings && (
          <div className="grid grid-cols-5 gap-1.5 pb-1">
            <button
              type="button"
              onClick={() => {
                const next = Math.max(0.85, Number(((settings.textScale || 1.0) - 0.1).toFixed(2)));
                triggerHaptic(15);
                playEarcon("tap");
                onUpdateSettings({ textScale: next });
              }}
              aria-label={language === "hi" ? "अक्षर छोटे करें" : "Decrease text size"}
              className="min-h-[42px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold text-[var(--text-secondary)]"
            >
              A-
            </button>

            <button
              type="button"
              onClick={() => {
                const next = Math.min(1.5, Number(((settings.textScale || 1.0) + 0.1).toFixed(2)));
                triggerHaptic(15);
                playEarcon("tap");
                onUpdateSettings({ textScale: next });
              }}
              aria-label={language === "hi" ? "अक्षर बड़े करें" : "Increase text size"}
              className="min-h-[42px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xs font-bold text-[var(--accent-text)]"
            >
              A+
            </button>

            <button
              type="button"
              aria-pressed={settings.dyslexicFont}
              onClick={() => {
                triggerHaptic(15);
                playEarcon("tap");
                onUpdateSettings({ dyslexicFont: !settings.dyslexicFont });
              }}
              className={`min-h-[42px] flex items-center justify-center gap-1 rounded-xl border text-xs font-semibold transition-colors ${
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
              onClick={() => {
                triggerHaptic(15);
                playEarcon("tap");
                onUpdateSettings({ darkMode: !settings.darkMode });
              }}
              aria-label={settings.darkMode ? t.nav.header.lightMode : t.nav.header.darkMode}
              className="min-h-[42px] flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)]"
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
              onClick={() => {
                triggerHaptic(15);
                playEarcon("tap");
                onUpdateSettings({ highContrast: !settings.highContrast });
              }}
              aria-label={t.nav.header.highContrastTitle}
              className={`min-h-[42px] flex items-center justify-center rounded-xl border transition-colors ${
                settings.highContrast
                  ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)]"
                  : "bg-[var(--bg-card)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
              }`}
            >
              <Contrast className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="relative">
          {isProfileMenuOpen && (
            <div
              role="menu"
              aria-label={t.common.profile}
              className="mb-2 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-card)] p-1.5 shadow-lg space-y-1"
            >
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  triggerHaptic(15);
                  setIsProfileMenuOpen(false);
                  onOpenProfile();
                  onCloseMobile();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                <User className="h-4 w-4 text-[var(--accent-text)] shrink-0" aria-hidden="true" />
                <span>{t.nav.header.editProfileTitle}</span>
              </button>

              <button
                id={isDrawer ? "drawer-logout-btn" : "sidebar-logout-btn"}
                type="button"
                role="menuitem"
                onClick={() => {
                  triggerHaptic(25);
                  setIsProfileMenuOpen(false);
                  onCloseMobile();
                  onRequestLogout();
                }}
                className="flex w-full items-center gap-2.5 rounded-lg border border-[var(--danger-border)] bg-[var(--danger-surface)]/70 px-3 py-2 text-xs font-bold text-[var(--danger-text)] hover:bg-[var(--danger-surface)] transition-colors cursor-pointer"
              >
                <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.nav.items.logout}</span>
              </button>
            </div>
          )}

          <button
            id={isDrawer ? "drawer-profile-menu-btn" : "sidebar-profile-menu-btn"}
            type="button"
            aria-expanded={isProfileMenuOpen}
            aria-haspopup="menu"
            onClick={() => {
              triggerHaptic(15);
              setIsProfileMenuOpen((prev) => !prev);
            }}
            className="flex w-full items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2.5 text-left hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[var(--accent-surface)] text-[var(--accent-text)] font-bold text-sm">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-xs font-semibold text-[var(--text-primary)] truncate">
                {displayName}
              </div>
              <div className="text-[11px] text-[var(--text-muted)] truncate">
                {formattedDisability}
              </div>
            </div>
            <ChevronUp
              className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform ${
                isProfileMenuOpen ? "rotate-180" : ""
              }`}
              aria-hidden="true"
            />
          </button>
        </div>

        <button
          id={isDrawer ? "drawer-sos-btn" : "sidebar-sos-btn"}
          type="button"
          onClick={() => {
            triggerHaptic(60);
            onCloseMobile();
            onTriggerEmergency();
          }}
          className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--danger)] px-3.5 py-2.5 text-xs font-bold text-white hover:bg-[var(--danger-hover)] transition-colors cursor-pointer"
        >
          <ShieldAlert className="h-4 w-4 shrink-0" />
          <span>{t.common.sosFull}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Fixed Desktop Left Sidebar */}
      <aside
        aria-label={t.nav.contexts.homeSection}
        className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:flex lg:w-64 lg:flex-col border-r border-[var(--border-subtle)]"
      >
        {renderSidebarInner(false)}
      </aside>

      {/* Mobile / Tablet Slide-Over Drawer */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-50 flex lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label={t.nav.header.openMenu}
        >
          <div
            className="fixed inset-0 bg-[#19343A]/45 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 w-72 max-w-[85vw] h-full border-r border-[var(--border-subtle)] shadow-2xl">
            {renderSidebarInner(true)}
          </div>
        </div>
      )}
    </>
  );
};
