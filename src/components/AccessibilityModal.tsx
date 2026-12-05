import React, { useState } from "react";
import {
  AccessibilitySettings,
  DisabilityCategory,
  UserProfile,
  TintColorOverlay,
  FontChoice,
} from "../types";
import {
  speakText,
  triggerHaptic,
  playEarcon,
  describeCurrentScreen,
  triggerVisualAlert,
} from "../services/speechService";
import {
  X,
  Eye,
  Ear,
  BookOpen,
  Volume2,
  Sliders,
  Sparkles,
  Zap,
  RotateCcw,
  Check,
  Brain,
  Hand,
  Activity,
  Palette,
  Search,
  CheckCircle2,
  Vibrate,
  Type,
  Maximize2,
  Play,
  Layers,
  EyeOff,
  Camera,
  Bell,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { formatDisabilityLabelForLanguage } from "../i18n/translations";

interface AccessibilityModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: AccessibilitySettings;
  onUpdateSettings: (newSettings: Partial<AccessibilitySettings>) => void;
  userProfile: UserProfile;
  onUpdateProfile: (newProfile: Partial<UserProfile>) => void;
  currentMode: string;
  onOpenProfileSetup?: () => void;
}

type TabKey = "presets" | "modes" | "typography" | "visual" | "motor" | "audio";

const DISABILITY_CATEGORIES: {
  id: DisabilityCategory;
  label: string;
  labelHi: string;
  sub: string;
  subHi: string;
  icon: React.ElementType;
}[] = [
  {
    id: "visual",
    label: "Blind / Low Vision",
    labelHi: "दृष्टिबाधित / कम दृष्टि",
    sub: "Screen description, audio cues & high contrast",
    subHi: "स्क्रीन विवरण, ऑडियो संकेत और उच्च कॉन्ट्रास्ट",
    icon: Eye,
  },
  {
    id: "deaf",
    label: "Deaf / Hard of Hearing",
    labelHi: "बधिर / कम सुनने वाले",
    sub: "Live visual captions & flashing safety alerts",
    subHi: "लाइव दृश्य कैप्शन और फ़्लैश सुरक्षा चेतावनी",
    icon: Ear,
  },
  {
    id: "dyslexia",
    label: "Dyslexia / Reading",
    labelHi: "डिस्लेक्सिया / पठन सहायता",
    sub: "Weighted baseline fonts, color tints & chunking",
    subHi: "स्पष्ट अक्षर फ़ॉन्ट, पठन रंग फ़िल्टर और सहज पाठ",
    icon: BookOpen,
  },
  {
    id: "motor",
    label: "Motor / Mobility",
    labelHi: "मोटर / गतिशीलता",
    sub: "56px extra-large hit targets & tremor tolerance",
    subHi: "५६px बड़े स्पर्श बटन और कंपन-अनुकूल नियंत्रण",
    icon: Hand,
  },
  {
    id: "cognitive",
    label: "Cognitive / Focus",
    labelHi: "संज्ञानात्मक / फ़ोकस",
    sub: "Distraction-free focus mode & symbol supports",
    subHi: "ध्यान-केंद्रित सरल मोड और प्रतीक सहायता",
    icon: Brain,
  },
  {
    id: "speech",
    label: "Speech / Non-Verbal",
    labelHi: "वाक् / गैर-मौखिक",
    sub: "Symbol AAC board, sign translator & quick voice",
    subHi: "प्रतीक बोर्ड, संकेत अनुवादक और त्वरित आवाज़",
    icon: Activity,
  },
  {
    id: "general",
    label: "Standard / Universal",
    labelHi: "सामान्य / सार्वभौमिक",
    sub: "All accessible tools enabled simultaneously",
    subHi: "सभी सुगम्यता उपकरण एक साथ सक्रिय",
    icon: Sparkles,
  },
];

const TINT_COLORS: {
  id: TintColorOverlay;
  label: string;
  labelHi: string;
  desc: string;
  descHi: string;
  bgHex: string;
  borderClass: string;
}[] = [
  { id: "none", label: "No Overlay", labelHi: "कोई फ़िल्टर नहीं", desc: "Default canvas", descHi: "सामान्य पृष्ठ", bgHex: "#ffffff", borderClass: "border-slate-300" },
  { id: "yellow", label: "Soft Yellow", labelHi: "हल्का पीला", desc: "High contrast warmth", descHi: "उच्च कॉन्ट्रास्ट गर्माहट", bgHex: "#fef08a", borderClass: "border-yellow-300" },
  { id: "peach", label: "Peach", labelHi: "हल्का पीच", desc: "Reduces visual stress", descHi: "आँखों का तनाव घटाए", bgHex: "#ffedd5", borderClass: "border-orange-300" },
  { id: "mint", label: "Mint Green", labelHi: "मिंट हरा", desc: "Calming background", descHi: "शांत पृष्ठभूमि", bgHex: "#d1fae5", borderClass: "border-emerald-300" },
  { id: "blue", label: "Sky Blue", labelHi: "आसमानी नीला", desc: "Eases pattern glare", descHi: "चमक कम करे", bgHex: "#e0f2fe", borderClass: "border-sky-300" },
  { id: "rose", label: "Soft Rose", labelHi: "हल्का गुलाबी", desc: "Gentle for migraines", descHi: "सिरदर्द के लिए सौम्य", bgHex: "#ffe4e6", borderClass: "border-rose-300" },
];

const FONT_OPTIONS: {
  id: FontChoice;
  name: string;
  sub: string;
  subHi: string;
  sample: string;
  cssFamily: string;
}[] = [
  {
    id: "opendyslexic",
    name: "OpenDyslexic",
    sub: "Weighted bottoms prevent letter rotation",
    subHi: "भारित निचला हिस्सा अक्षर पलटने से रोकता है",
    sample: "Abc 123 b/d/p/q",
    cssFamily: "'OpenDyslexic', 'Comic Neue', sans-serif",
  },
  {
    id: "atkinson",
    name: "Atkinson Hyperlegible",
    sub: "Braille Institute low-vision design",
    subHi: "कम दृष्टि के लिए स्पष्ट अक्षर डिज़ाइन",
    sample: "Abc 123 0/O/I/l",
    cssFamily: "'Atkinson Hyperlegible', sans-serif",
  },
  {
    id: "lexend",
    name: "Lexend",
    sub: "Scientifically improves reading speed",
    subHi: "पढ़ने की गति और सहजता बढ़ाता है",
    sample: "Abc 123 Clean",
    cssFamily: "'Lexend', sans-serif",
  },
  {
    id: "comic-neue",
    name: "Comic Neue",
    sub: "Warm handwritten distinct characters",
    subHi: "स्पष्ट हस्तलिखित शैली के अक्षर",
    sample: "Abc 123 Friendly",
    cssFamily: "'Comic Neue', cursive, sans-serif",
  },
];

interface ToggleSwitchProps {
  checked: boolean;
  onToggle: () => void;
  ariaLabel: string;
  id?: string;
}

const ToggleSwitch: React.FC<ToggleSwitchProps> = ({ checked, onToggle, ariaLabel, id }) => (
  <button
    id={id}
    type="button"
    role="switch"
    aria-checked={checked}
    aria-label={ariaLabel}
    onClick={onToggle}
    className={`touch-target relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors cursor-pointer ${
      checked
        ? "border-[var(--accent)] bg-[var(--accent)]"
        : "border-[var(--border-strong)] bg-[var(--bg-subtle)]"
    }`}
  >
    <span
      className={`h-5 w-5 rounded-full transition-transform shadow-xs ${
        checked
          ? "translate-x-5 bg-[var(--accent-fg)]"
          : "translate-x-0 bg-[var(--text-secondary)]"
      }`}
    />
  </button>
);

export const AccessibilityModal: React.FC<AccessibilityModalProps> = ({
  isOpen,
  onClose,
  settings,
  onUpdateSettings,
  userProfile,
  onUpdateProfile,
  currentMode,
  onOpenProfileSetup,
}) => {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<TabKey>("presets");
  const [searchQuery, setSearchQuery] = useState("");

  if (!isOpen) return null;

  const currentDisabilities =
    userProfile.disabilities || [userProfile.disabilityCategory || "general"];

  const applyPresetProfile = (preset: "vision" | "deaf" | "dyslexia" | "motor" | "cognitive" | "default") => {
    triggerHaptic(40);
    playEarcon("success");

    if (preset === "vision") {
      onUpdateProfile({
        disabilityCategory: "visual",
        disabilities: ["visual"],
        disabilityLabel: formatDisabilityLabelForLanguage(["visual"], undefined, language),
      });
      onUpdateSettings({
        highContrast: true,
        textScale: 1.25,
        audioCueSounds: true,
        dyslexicFont: true,
        fontChoice: "atkinson",
        speechSpeed: 1.0,
      });
      speakText(
        language === "hi"
          ? "कम दृष्टि प्रोफ़ाइल लागू की गई। उच्च कॉन्ट्रास्ट और स्पष्ट फ़ॉन्ट सक्रिय हैं।"
          : "Low Vision profile applied. High contrast and Atkinson font enabled.",
        1.0
      );
    } else if (preset === "deaf") {
      onUpdateProfile({
        disabilityCategory: "deaf",
        disabilities: ["deaf"],
        disabilityLabel: formatDisabilityLabelForLanguage(["deaf"], undefined, language),
      });
      onUpdateSettings({
        visualVibrationAlerts: true,
        hapticFeedback: true,
        audioCueSounds: false,
      });
      triggerVisualAlert();
    } else if (preset === "dyslexia") {
      onUpdateProfile({
        disabilityCategory: "dyslexia",
        disabilities: ["dyslexia"],
        disabilityLabel: formatDisabilityLabelForLanguage(["dyslexia"], undefined, language),
      });
      onUpdateSettings({
        dyslexicFont: true,
        fontChoice: "opendyslexic",
        colorOverlay: "peach",
        lineSpacing: "relaxed",
        textScale: 1.1,
      });
    } else if (preset === "motor") {
      onUpdateProfile({
        disabilityCategory: "motor",
        disabilities: ["motor"],
        disabilityLabel: formatDisabilityLabelForLanguage(["motor"], undefined, language),
      });
      onUpdateSettings({
        motorLargeTargets: true,
        reduceMotion: true,
        gestureSensitivity: "high",
        hapticFeedback: true,
      });
    } else if (preset === "cognitive") {
      onUpdateProfile({
        disabilityCategory: "cognitive",
        disabilities: ["cognitive"],
        disabilityLabel: formatDisabilityLabelForLanguage(["cognitive"], undefined, language),
      });
      onUpdateSettings({
        focusMode: true,
        symbolMode: true,
        reduceMotion: true,
        colorOverlay: "mint",
      });
    } else {
      onUpdateProfile({
        disabilityCategory: "general",
        disabilities: ["general"],
        disabilityLabel: formatDisabilityLabelForLanguage(["general"], undefined, language),
      });
      onUpdateSettings({
        fontSize: "normal",
        textScale: 1.0,
        highContrast: false,
        darkMode: true,
        dyslexicFont: false,
        fontChoice: "lexend",
        speechSpeed: 1.0,
        hapticFeedback: true,
        symbolMode: true,
        audioCueSounds: true,
        lineSpacing: "normal",
        colorOverlay: "none",
        reduceMotion: false,
        focusMode: false,
        motorLargeTargets: false,
        visualVibrationAlerts: false,
      });
    }
  };

  const toggleCategory = (cat: DisabilityCategory) => {
    triggerHaptic(30);
    playEarcon("tap");

    let updated: DisabilityCategory[];
    if (cat === "general") {
      updated = ["general"];
    } else {
      const filtered = currentDisabilities.filter((c) => c !== "general");
      if (filtered.includes(cat)) {
        updated = filtered.filter((c) => c !== cat);
        if (updated.length === 0) updated = ["general"];
      } else {
        updated = [...filtered, cat];
        if (cat === "dyslexia") {
          onUpdateSettings({ dyslexicFont: true });
        }
      }
    }

    onUpdateProfile({
      disabilities: updated,
      disabilityCategory: updated[0],
      disabilityLabel: formatDisabilityLabelForLanguage(updated, undefined, language),
    });
  };

  const isSearching = searchQuery.trim().length > 0;
  const q = searchQuery.toLowerCase();

  return (
    <div
      id="accessibility-settings-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="a11y-settings-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19343A]/55 p-3 sm:p-5 backdrop-blur-md overflow-y-auto"
    >
      <div
        className={`relative w-full max-w-2xl rounded-2xl border bg-[var(--bg-canvas)] shadow-2xl transition-all my-auto max-h-[92dvh] flex flex-col overflow-hidden ${
          settings.highContrast
            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/35"
            : "border-[var(--border-strong)]"
        }`}
      >
        {/* Top Header Bar */}
        <div className="flex items-center justify-between gap-2 border-b border-[var(--border-subtle)] p-4 sm:p-5 bg-[var(--bg-card)]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs">
              <Sliders className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  {t.modals.settings.eyebrow}
                </span>
                <span className="text-[11px] font-semibold text-[var(--text-muted)] tabular-nums">
                  · {currentDisabilities.length} {t.modals.settings.activeSuffix}
                </span>
              </div>
              <h2
                id="a11y-settings-title"
                className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] leading-tight"
              >
                {t.modals.settings.title}
              </h2>
            </div>
          </div>

          <button
            id="close-a11y-modal-btn"
            onClick={() => {
              triggerHaptic(20);
              playEarcon("confirm");
              onClose();
            }}
            aria-label={t.common.close}
            className="touch-target flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Quick Search & Filter Bar */}
        <div className="px-4 sm:px-5 pt-3 pb-1 border-b border-[var(--border-subtle)] bg-[var(--bg-card)]">
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 h-4 w-4 text-[var(--text-muted)]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.modals.settings.searchPlaceholder}
              className="w-full pl-9 pr-8 py-2.5 rounded-xl text-xs font-medium bg-[var(--bg-input)] border border-[var(--border-subtle)] text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-border)]"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                aria-label={t.modals.settings.clearSearch}
                className="absolute right-3 text-[var(--text-muted)] hover:text-[var(--text-primary)]"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Navigation Tabs */}
          {!isSearching && (
            <div className="mt-3 flex gap-1.5 overflow-x-auto pb-2.5 scrollbar-none">
              {[
                { id: "presets" as const, label: t.modals.settings.tabs.presets, icon: Sparkles },
                { id: "modes" as const, label: t.modals.settings.tabs.modes, icon: Layers },
                { id: "typography" as const, label: t.modals.settings.tabs.typography, icon: Type },
                { id: "visual" as const, label: t.modals.settings.tabs.visual, icon: Palette },
                { id: "motor" as const, label: t.modals.settings.tabs.motor, icon: Hand },
                { id: "audio" as const, label: t.modals.settings.tabs.audio, icon: Volume2 },
              ].map((tab) => {
                const Icon = tab.icon;
                const isActive = activeTab === tab.id;
                return (
                  <button
                    key={tab.id}
                    onClick={() => {
                      triggerHaptic(15);
                      setActiveTab(tab.id);
                      playEarcon("tap");
                    }}
                    className={`touch-target flex shrink-0 items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-all whitespace-nowrap cursor-pointer ${
                      isActive
                        ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs"
                        : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    <span>{tab.label}</span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Scrollable Settings Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
          {/* SEARCH RESULTS VIEW */}
          {isSearching && (
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[var(--text-secondary)]">
                <span>
                  {t.modals.settings.searchResultsFor} &ldquo;{searchQuery}&rdquo;
                </span>
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-[var(--accent-text)] hover:underline font-bold cursor-pointer"
                >
                  {t.modals.settings.clearSearch}
                </button>
              </div>

              {("font dyslexia type open lexend atkinson comic फ़ॉन्ट डिस्लेक्सिया पठन अक्षर").includes(q) && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <BookOpen className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-primary)]">
                        {t.modals.settings.dyslexiaEngineTitle}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {t.modals.settings.dyslexiaEngineDesc}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.dyslexicFont}
                    onToggle={() => onUpdateSettings({ dyslexicFont: !settings.dyslexicFont })}
                    ariaLabel={t.modals.settings.dyslexiaEngineTitle}
                  />
                </div>
              )}

              {("contrast vision color wcag dark light कॉन्ट्रास्ट दृष्टि रंग डार्क लाइट").includes(q) && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Zap className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-primary)]">
                        {t.modals.settings.highContrastTitle}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {t.modals.settings.highContrastDesc}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.highContrast}
                    onToggle={() => onUpdateSettings({ highContrast: !settings.highContrast })}
                    ariaLabel={t.modals.settings.highContrastTitle}
                  />
                </div>
              )}

              {("speed speech voice audio tts rate गति आवाज़ ऑडियो").includes(q) && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2.5">
                  <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2 tabular-nums">
                    <Volume2 className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>
                      {t.modals.settings.speechSpeedTitle} ({settings.speechSpeed}x)
                    </span>
                  </h4>
                  <div className="flex flex-wrap gap-1.5">
                    {([0.75, 1.0, 1.25, 1.5, 2.0] as const).map((spd) => (
                      <button
                        key={spd}
                        onClick={() => {
                          onUpdateSettings({ speechSpeed: spd });
                          speakText(t.modals.settings.speedSetSpeak(spd), spd);
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-bold tabular-nums cursor-pointer transition-colors ${
                          settings.speechSpeed === spd
                            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                            : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                        }`}
                      >
                        {spd}x
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {("target motor tremor tap touch 56px आकार बड़े बटन स्पर्श मोटर").includes(q) && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <Hand className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-bold text-[var(--text-primary)]">
                        {t.modals.settings.motorTitle}
                      </h4>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {t.modals.settings.motorDesc}
                      </p>
                    </div>
                  </div>
                  <ToggleSwitch
                    checked={settings.motorLargeTargets}
                    onToggle={() => onUpdateSettings({ motorLargeTargets: !settings.motorLargeTargets })}
                    ariaLabel={t.modals.settings.motorTitle}
                  />
                </div>
              )}

              {("tint overlay color yellow peach mint blue rose फ़िल्टर रंग पीला हरा नीला").includes(q) && (
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2.5">
                  <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-2">
                    <Palette className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.tintFilterTitle}</span>
                  </h4>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-1.5">
                    {TINT_COLORS.map((tint) => (
                      <button
                        key={tint.id}
                        onClick={() => onUpdateSettings({ colorOverlay: tint.id })}
                        className={`p-2 rounded-xl border-2 text-center text-xs font-bold cursor-pointer ${
                          settings.colorOverlay === tint.id
                            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40"
                            : tint.borderClass
                        }`}
                        style={{ backgroundColor: tint.bgHex }}
                      >
                        <span className="text-[#0F1217] text-[11px] block truncate">
                          {language === "hi" ? tint.labelHi : tint.label}
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 1: 1-TAP PRESETS ================= */}
          {!isSearching && activeTab === "presets" && (
            <div className="space-y-4">
              <div className="rounded-xl bg-[var(--accent-surface)] p-3.5 border border-[var(--accent-border)]">
                <h3 className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent-text)] mb-1 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  <span>{t.modals.settings.presetsHeading}</span>
                </h3>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.modals.settings.presetsDesc}
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {[
                  {
                    id: "vision" as const,
                    title: language === "hi" ? "दृष्टिबाधित / कम दृष्टि" : "Blind / Low Vision",
                    desc:
                      language === "hi"
                        ? "उच्च कॉन्ट्रास्ट AAA, स्पष्ट फ़ॉन्ट, १२५% आकार और ऑडियो संचालन।"
                        : "High contrast AAA, Atkinson font, 125% scale & audio navigation.",
                    icon: Eye,
                  },
                  {
                    id: "deaf" as const,
                    title: language === "hi" ? "बधिर / कम सुनने वाले" : "Deaf / Hard of Hearing",
                    desc:
                      language === "hi"
                        ? "स्क्रीन फ़्लैश अलर्ट, कंपन पैटर्न और पूर्ण लाइव कैप्शन।"
                        : "Screen flash alerts, vibration patterns & full live captioning.",
                    icon: Ear,
                  },
                  {
                    id: "dyslexia" as const,
                    title: language === "hi" ? "डिस्लेक्सिया और पठन सहायता" : "Dyslexia & ADHD",
                    desc:
                      language === "hi"
                        ? "ओपन-डिस्लेक्सिक फ़ॉन्ट, पीच रंग फ़िल्टर और सहज पंक्ति दूरी।"
                        : "OpenDyslexic font, peach tint glare filter & relaxed line height.",
                    icon: BookOpen,
                  },
                  {
                    id: "motor" as const,
                    title: language === "hi" ? "मोटर और कंपन सहायता" : "Motor & Tremor",
                    desc:
                      language === "hi"
                        ? "५६px अति-विशाल बटन, कम एनीमेशन और उच्च स्पर्श संवेदनशीलता।"
                        : "56px extra-large hit targets, reduce motion & high touch sensitivity.",
                    icon: Hand,
                  },
                  {
                    id: "cognitive" as const,
                    title: language === "hi" ? "संज्ञानात्मक और फ़ोकस" : "Cognitive & Focus",
                    desc:
                      language === "hi"
                        ? "सरल फ़ोकस मोड, दृश्य प्रतीक और शांत मिंट पृष्ठभूमि।"
                        : "Distraction-free focus mode, visual symbols & calm mint tint.",
                    icon: Brain,
                  },
                  {
                    id: "default" as const,
                    title: language === "hi" ? "सामान्य सार्वभौमिक" : "Standard Universal",
                    desc:
                      language === "hi"
                        ? "मानक Lexend फ़ॉन्ट, डार्क डैशबोर्ड कॉन्ट्रास्ट और सामान्य अंतराल।"
                        : "Standard Lexend font, dark dashboard contrast & default spacing.",
                    icon: Sparkles,
                  },
                ].map((preset) => {
                  const Icon = preset.icon;
                  return (
                    <button
                      key={preset.id}
                      onClick={() => applyPresetProfile(preset.id)}
                      className="touch-target group flex items-start gap-3 p-3.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] hover:border-[var(--accent-border)] hover:bg-[var(--bg-subtle)] transition-all text-left cursor-pointer"
                    >
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--bg-subtle)] text-[var(--accent-text)] border border-[var(--border-subtle)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-fg)] transition-colors">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-[var(--text-primary)]">
                          {preset.title}
                        </h4>
                        <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                          {preset.desc}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= TAB 2: NEEDS & PROFILE MATRIX ================= */}
          {!isSearching && activeTab === "modes" && (
            <div className="space-y-3.5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  {t.modals.settings.selectAllApply}
                </span>
                <span className="text-xs font-bold text-[var(--accent-text)] tabular-nums">
                  {currentDisabilities.length} {t.modals.settings.activeSuffix}
                </span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {DISABILITY_CATEGORIES.map((cat) => {
                  const Icon = cat.icon;
                  const isSelected = currentDisabilities.includes(cat.id);
                  return (
                    <button
                      key={cat.id}
                      onClick={() => toggleCategory(cat.id)}
                      className={`touch-target flex items-center justify-between rounded-xl border p-3 text-left transition-all cursor-pointer ${
                        isSelected
                          ? "border-[var(--accent-border)] bg-[var(--accent-surface)]"
                          : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                            isSelected
                              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                              : "bg-[var(--bg-subtle)] text-[var(--accent-text)]"
                          }`}
                        >
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="min-w-0">
                          <h4 className="text-xs font-bold text-[var(--text-primary)] truncate">
                            {language === "hi" ? cat.labelHi : cat.label}
                          </h4>
                          <p className="text-[11px] font-medium text-[var(--text-secondary)] truncate">
                            {language === "hi" ? cat.subHi : cat.sub}
                          </p>
                        </div>
                      </div>

                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                            : "border-[var(--border-strong)] bg-transparent"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Focus Mode & Cognitive Simplification */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Brain className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.focusModeTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.focusModeDesc}
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.focusMode}
                  onToggle={() => {
                    triggerHaptic(20);
                    onUpdateSettings({ focusMode: !settings.focusMode });
                  }}
                  ariaLabel={t.modals.settings.focusModeTitle}
                />
              </div>

              {onOpenProfileSetup && (
                <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h4 className="text-xs font-bold text-[var(--text-primary)]">
                      {t.profileSetup.title}
                    </h4>
                    <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                      {userProfile.name
                        ? `${t.home.activeProfileLabel} ${userProfile.name}`
                        : t.profileSetup.basicSectionDesc}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      triggerHaptic(20);
                      onOpenProfileSetup();
                    }}
                    className="rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
                  >
                    {t.home.editProfileCta}
                  </button>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 3: TYPOGRAPHY & DYSLEXIA ================= */}
          {!isSearching && activeTab === "typography" && (
            <div className="space-y-4">
              {/* Dyslexia Mode Switch */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h4 className="text-sm font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                      <BookOpen className="h-4 w-4 text-[var(--accent-text)]" />
                      <span>{t.modals.settings.dyslexiaEngineTitle}</span>
                    </h4>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {t.modals.settings.dyslexiaEngineDesc}
                    </p>
                  </div>
                  <ToggleSwitch
                    checked={settings.dyslexicFont}
                    onToggle={() => {
                      triggerHaptic(20);
                      onUpdateSettings({ dyslexicFont: !settings.dyslexicFont });
                    }}
                    ariaLabel={t.modals.settings.dyslexiaEngineTitle}
                  />
                </div>

                {/* Font Family Selection Grid */}
                <div className="space-y-2 pt-3 border-t border-[var(--border-subtle)]">
                  <span className="text-xs font-bold text-[var(--text-secondary)] block">
                    {t.modals.settings.chooseTypeface}
                  </span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {FONT_OPTIONS.map((f) => {
                      const isChosen = (settings.fontChoice || "opendyslexic") === f.id;
                      return (
                        <button
                          key={f.id}
                          onClick={() => {
                            triggerHaptic(20);
                            onUpdateSettings({ fontChoice: f.id, dyslexicFont: true });
                          }}
                          className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                            isChosen
                              ? "border-[var(--accent-border)] bg-[var(--accent-surface)]"
                              : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--border-strong)]"
                          }`}
                        >
                          <div className="flex items-center justify-between">
                            <span
                              className="text-sm font-bold text-[var(--text-primary)]"
                              style={{ fontFamily: f.cssFamily }}
                            >
                              {f.name}
                            </span>
                            {isChosen && <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)]" />}
                          </div>
                          <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                            {language === "hi" ? f.subHi : f.sub}
                          </p>
                          <span
                            className="text-xs text-[var(--accent-text)] font-bold block mt-1"
                            style={{ fontFamily: f.cssFamily }}
                          >
                            {f.sample}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Live Interactive Typography Tester */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
                    {t.modals.settings.livePreview}
                  </span>
                  <span className="text-[11px] text-[var(--text-muted)]">
                    {t.modals.settings.realtimeRender}
                  </span>
                </div>
                <div className="p-3.5 rounded-xl bg-[var(--bg-subtle)] border border-[var(--border-subtle)]">
                  <p className="text-sm text-[var(--text-primary)] readable-content">
                    {t.modals.settings.previewSentence}
                  </p>
                  <p className="text-xs text-[var(--text-secondary)] mt-1 readable-content">
                    {t.modals.settings.previewNote}
                  </p>
                </div>
              </div>

              {/* Text Scaling Slider */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5 tabular-nums">
                    <Maximize2 className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>
                      {t.modals.settings.globalTextScale} {Math.round((settings.textScale || 1.0) * 100)}%
                    </span>
                  </h4>
                  <span className="text-xs font-bold text-[var(--accent-text)]">
                    {(settings.textScale || 1.0) <= 0.9
                      ? t.modals.settings.scaleCompact
                      : (settings.textScale || 1.0) >= 1.25
                      ? t.modals.settings.scaleExtraLarge
                      : t.modals.settings.scaleDefault}
                  </span>
                </div>
                <input
                  type="range"
                  min="0.85"
                  max="1.50"
                  step="0.05"
                  value={settings.textScale || 1.0}
                  onChange={(e) => {
                    onUpdateSettings({ textScale: parseFloat(e.target.value) });
                  }}
                  aria-label={t.modals.settings.globalTextScale}
                  className="w-full accent-[var(--accent)] cursor-pointer h-2 bg-[var(--bg-subtle)] rounded-lg"
                />
                <div className="flex justify-between text-[10px] font-semibold text-[var(--text-muted)] tabular-nums">
                  <span>{t.modals.settings.scaleMin}</span>
                  <span>{t.modals.settings.scaleMid}</span>
                  <span>{t.modals.settings.scaleMax}</span>
                </div>
              </div>

              {/* Line & Paragraph Spacing */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">
                    {t.modals.settings.lineHeightTitle}
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.lineHeightDesc}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "normal", label: language === "hi" ? "सामान्य" : "Normal" },
                      { id: "relaxed", label: language === "hi" ? "सहज" : "Relaxed" },
                      { id: "loose", label: language === "hi" ? "अधिक" : "Loose" },
                    ] as const
                  ).map((space) => (
                    <button
                      key={space.id}
                      onClick={() => {
                        triggerHaptic(20);
                        onUpdateSettings({ lineSpacing: space.id });
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        settings.lineSpacing === space.id
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {space.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 4: COLORS & VISION ================= */}
          {!isSearching && activeTab === "visual" && (
            <div className="space-y-4">
              {/* Dark / Light Mode Switch */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Palette className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.darkLightTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {settings.darkMode
                      ? t.modals.settings.darkActiveDesc
                      : t.modals.settings.lightActiveDesc}
                  </p>
                </div>
                <ToggleSwitch
                  id="modal-dark-mode-toggle"
                  checked={Boolean(settings.darkMode)}
                  onToggle={() => {
                    triggerHaptic(20);
                    playEarcon("tap");
                    onUpdateSettings({ darkMode: !settings.darkMode });
                  }}
                  ariaLabel={t.modals.settings.darkLightTitle}
                />
              </div>

              {/* High Contrast Mode (WCAG AAA) */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Zap className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.highContrastTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.highContrastDesc}
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.highContrast}
                  onToggle={() => {
                    triggerHaptic(20);
                    onUpdateSettings({ highContrast: !settings.highContrast });
                  }}
                  ariaLabel={t.modals.settings.highContrastTitle}
                />
              </div>

              {/* Dyslexia Tint Overlays */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Palette className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.tintFilterTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.tintFilterDesc}
                  </p>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {TINT_COLORS.map((tint) => {
                    const isSelected = settings.colorOverlay === tint.id;
                    return (
                      <button
                        key={tint.id}
                        onClick={() => {
                          triggerHaptic(20);
                          onUpdateSettings({ colorOverlay: tint.id });
                        }}
                        className={`touch-target flex items-center gap-2.5 p-2.5 rounded-xl border-2 transition-all cursor-pointer ${
                          isSelected
                            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40 font-bold"
                            : `${tint.borderClass}`
                        }`}
                        style={{ backgroundColor: tint.bgHex }}
                      >
                        <div
                          className={`flex h-4 w-4 shrink-0 rounded-full border border-black/25 ${
                            isSelected ? "bg-[#0F1217]" : "bg-transparent"
                          }`}
                        />
                        <div className="text-left min-w-0">
                          <span className="text-xs text-[#0F1217] font-bold block truncate">
                            {language === "hi" ? tint.labelHi : tint.label}
                          </span>
                          <span className="text-[10px] text-[#434B59] block truncate">
                            {language === "hi" ? tint.descHi : tint.desc}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 5: TOUCH & MOTOR ================= */}
          {!isSearching && activeTab === "motor" && (
            <div className="space-y-4">
              {/* 56px Extra Large Touch Targets */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Hand className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.motorTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.motorDesc}
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.motorLargeTargets}
                  onToggle={() => {
                    triggerHaptic(20);
                    onUpdateSettings({ motorLargeTargets: !settings.motorLargeTargets });
                  }}
                  ariaLabel={t.modals.settings.motorTitle}
                />
              </div>

              {/* Reduce Motion & Flashes */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <EyeOff className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.reduceMotionTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.reduceMotionDesc}
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.reduceMotion}
                  onToggle={() => {
                    triggerHaptic(20);
                    onUpdateSettings({ reduceMotion: !settings.reduceMotion });
                  }}
                  ariaLabel={t.modals.settings.reduceMotionTitle}
                />
              </div>

              {/* Gesture Camera Sensitivity */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Camera className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.gestureThresholdTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.gestureThresholdDesc}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  {(
                    [
                      { id: "high", label: language === "hi" ? "उच्च" : "High" },
                      { id: "medium", label: language === "hi" ? "मध्यम" : "Medium" },
                      { id: "low", label: language === "hi" ? "कम" : "Low" },
                    ] as const
                  ).map((sens) => (
                    <button
                      key={sens.id}
                      onClick={() => {
                        triggerHaptic(20);
                        onUpdateSettings({ gestureSensitivity: sens.id });
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                        settings.gestureSensitivity === sens.id
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {sens.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Haptic Feedback Vibration */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Vibrate className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.hapticTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.hapticDesc}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={() => triggerHaptic(50)}
                    className="px-2.5 py-1.5 text-xs font-bold rounded-lg border border-[var(--accent-border)] bg-[var(--accent-surface)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-normal text-center leading-tight cursor-pointer"
                  >
                    {t.modals.settings.testPulse}
                  </button>
                  <ToggleSwitch
                    checked={settings.hapticFeedback}
                    onToggle={() => {
                      triggerHaptic(20);
                      onUpdateSettings({ hapticFeedback: !settings.hapticFeedback });
                    }}
                    ariaLabel={t.modals.settings.hapticTitle}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ================= TAB 6: AUDIO & READER ================= */}
          {!isSearching && activeTab === "audio" && (
            <div className="space-y-4">
              {/* Describe My Screen */}
              <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-4 text-center space-y-2.5">
                <h4 className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent-text)]">
                  {t.modals.settings.describeHeading}
                </h4>
                <p className="text-xs text-[var(--text-secondary)]">
                  {t.modals.settings.describeDesc}
                </p>
                <button
                  onClick={() => {
                    triggerHaptic(40);
                    describeCurrentScreen(
                      currentMode,
                      userProfile.name,
                      settings.speechSpeed || 1.0,
                      language
                    );
                  }}
                  className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-2.5 px-5 text-xs font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-normal text-center leading-tight"
                >
                  <Volume2 className="h-4 w-4 shrink-0" />
                  <span>{t.modals.settings.readScreenAloud}</span>
                </button>
              </div>

              {/* Speech Speed Controls */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2.5">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-[var(--text-primary)] tabular-nums">
                    {t.modals.settings.speechSpeedTitle} ({settings.speechSpeed}x)
                  </h4>
                  <button
                    onClick={() => {
                      speakText(
                        t.modals.settings.testVoiceSample(settings.speechSpeed),
                        settings.speechSpeed
                      );
                    }}
                    className="inline-flex items-center gap-1 text-xs font-bold text-[var(--accent-text)] hover:underline cursor-pointer"
                  >
                    <Play className="h-3 w-3" />
                    <span>{t.modals.settings.playAudioTest}</span>
                  </button>
                </div>
                <div className="flex gap-1.5">
                  {([0.75, 1.0, 1.25, 1.5, 2.0] as const).map((speed) => (
                    <button
                      key={speed}
                      onClick={() => {
                        triggerHaptic(20);
                        onUpdateSettings({ speechSpeed: speed });
                        speakText(t.modals.settings.speedSetSpeak(speed), speed);
                      }}
                      className={`flex-1 py-2 rounded-lg text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                        settings.speechSpeed === speed
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                      }`}
                    >
                      {speed}x
                    </button>
                  ))}
                </div>
              </div>

              {/* Sound Cues / Earcons */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">
                    {t.modals.settings.earconsTitle}
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.earconsDesc}
                  </p>
                </div>
                <ToggleSwitch
                  checked={settings.audioCueSounds}
                  onToggle={() => {
                    triggerHaptic(20);
                    const next = !settings.audioCueSounds;
                    onUpdateSettings({ audioCueSounds: next });
                    if (next) playEarcon("success");
                  }}
                  ariaLabel={t.modals.settings.earconsTitle}
                />
              </div>

              {/* Visual Screen Flash for Deaf Alerts */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 flex items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)] flex items-center gap-1.5">
                    <Bell className="h-4 w-4 text-[var(--accent-text)]" />
                    <span>{t.modals.settings.visualFlashTitle}</span>
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                    {t.modals.settings.visualFlashDesc}
                  </p>
                </div>
                <button
                  onClick={() => {
                    triggerVisualAlert();
                  }}
                  className="px-3 py-1.5 rounded-lg border border-[var(--accent-border)] bg-[var(--accent-surface)] text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-normal text-center leading-tight cursor-pointer shrink-0"
                >
                  {t.modals.settings.testFlash}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Sticky Action Bar */}
        <div className="border-t border-[var(--border-subtle)] p-4 sm:p-5 bg-[var(--bg-card)] flex flex-wrap items-center justify-between gap-3">
          <button
            onClick={() => {
              triggerHaptic(30);
              applyPresetProfile("default");
            }}
            className="flex items-center gap-1.5 text-xs font-bold text-[var(--danger-text)] hover:underline cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" />
            <span>{t.modals.settings.resetDefaults}</span>
          </button>

          <button
            onClick={() => {
              triggerHaptic(30);
              playEarcon("confirm");
              onClose();
            }}
            className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] py-2.5 px-5 text-xs sm:text-sm font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-normal text-center leading-tight cursor-pointer"
          >
            <Check className="h-4 w-4 shrink-0" />
            <span>{t.modals.settings.doneSave}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
