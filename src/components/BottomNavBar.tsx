import React from "react";
import { AppMode, AccessibilitySettings } from "../types";
import { triggerHaptic } from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import {
  LayoutDashboard,
  MapPin,
  Bot,
  Mic,
  BookOpen,
  ShieldAlert,
} from "lucide-react";

interface BottomNavBarProps {
  currentMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  settings: AccessibilitySettings;
  onOpenSettings: () => void;
  onTriggerEmergency: () => void;
}

export const BottomNavBar: React.FC<BottomNavBarProps> = ({
  currentMode,
  onSelectMode,
  onTriggerEmergency,
}) => {
  const { t } = useLanguage();

  const navItems = [
    {
      id: "home" as AppMode,
      label: t.nav.bottom.home,
      icon: LayoutDashboard,
    },
    {
      id: "accessibility-tracker" as AppMode,
      label: t.nav.bottom.tracker,
      icon: MapPin,
    },
    {
      id: "voice-ai" as AppMode,
      label: t.nav.bottom.voiceAi,
      icon: Bot,
    },
    {
      id: "speech-to-text" as AppMode,
      label: t.nav.bottom.captions,
      icon: Mic,
    },
    {
      id: "easy-reader" as AppMode,
      label: t.nav.bottom.reader,
      icon: BookOpen,
    },
  ];

  const handleNavClick = (mode: AppMode) => {
    if (mode !== currentMode) {
      triggerHaptic(20);
      onSelectMode(mode);
    }
  };

  return (
    <nav
      id="android-bottom-navigation-bar"
      aria-label={t.nav.groups.home}
      className="fixed bottom-0 left-0 right-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-sidebar)]/95 backdrop-blur-xl lg:hidden"
      style={{
        paddingBottom: "max(6px, env(safe-area-inset-bottom, 6px))",
      }}
    >
      <div className="mx-auto grid max-w-2xl grid-cols-6 items-center gap-0.5 sm:gap-1.5 px-1 sm:px-3 pt-1.5">
        {navItems.map((item) => {
          const isActive = currentMode === item.id;
          const Icon = item.icon;

          return (
            <button
              key={item.id}
              id={`android-nav-${item.id}`}
              type="button"
              onClick={() => handleNavClick(item.id)}
              aria-current={isActive ? "page" : undefined}
              className="group relative flex min-h-[48px] min-w-0 flex-col items-center justify-center rounded-xl py-1 px-0.5 select-none transition-transform active:scale-95"
            >
              <div
                className={`flex h-7 w-9 min-[375px]:w-11 sm:w-12 items-center justify-center rounded-xl transition-all ${
                  isActive
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs"
                    : "text-[var(--text-secondary)] group-hover:bg-[var(--bg-subtle)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              </div>

              <span
                className={`mt-1 max-w-full truncate px-0.5 text-[10px] min-[375px]:text-[11px] leading-tight tracking-tight transition-colors ${
                  isActive
                    ? "text-[var(--accent-text)] font-bold"
                    : "text-[var(--text-muted)] font-medium"
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}

        <button
          id="android-nav-emergency"
          type="button"
          onClick={() => {
            triggerHaptic(50);
            onTriggerEmergency();
          }}
          title={t.common.sosFull}
          aria-label={t.common.sosFull}
          className="group relative flex min-h-[48px] min-w-0 flex-col items-center justify-center border-l border-[var(--border-subtle)] py-1 px-0.5 select-none transition-transform active:scale-95"
        >
          <div className="flex h-7 w-9 min-[375px]:w-11 sm:w-12 items-center justify-center rounded-xl bg-[var(--danger-surface)] text-[var(--danger-text)] border border-[var(--danger-border)] hover:bg-[var(--danger)] hover:text-white transition-colors">
            <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
          </div>
          <span className="mt-1 max-w-full truncate px-0.5 text-[10px] min-[375px]:text-[11px] leading-tight font-bold uppercase text-[var(--danger-text)]">
            {t.nav.bottom.sos}
          </span>
        </button>
      </div>
    </nav>
  );
};
