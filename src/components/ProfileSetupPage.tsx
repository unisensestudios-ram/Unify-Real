import React, { useState, useRef, useEffect } from "react";
import {
  AccessibilitySettings,
  AppMode,
  DisabilityCategory,
  FontChoice,
  PlaybackSpeed,
  TintColorOverlay,
  UserProfile,
} from "../types";
import {
  speakText,
  triggerHaptic,
  playEarcon,
  announceToScreenReader,
  getSpeechRecognitionClass,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import { formatDisabilityLabelForLanguage } from "../i18n/translations";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  BookOpen,
  Brain,
  Check,
  CheckCircle2,
  Compass,
  Contrast,
  Ear,
  Eye,
  Hand,
  LogOut,
  MessageSquare,
  MessageSquareOff,
  Mic,
  Moon,
  Palette,
  ShieldAlert,
  Sliders,
  Sparkles,
  Type,
  User,
  Volume2,
} from "lucide-react";

interface ProfileSetupPageProps {
  userProfile: UserProfile;
  settings: AccessibilitySettings;
  onSaveProfile: (
    profile: UserProfile,
    updatedSettings: Partial<AccessibilitySettings>
  ) => void;
  onSelectMode: (mode: AppMode) => void;
  onOpenSettings: () => void;
  onRequestLogout?: () => void;
}

const DISABILITY_OPTIONS: {
  id: DisabilityCategory;
  label: string;
  labelHi: string;
  desc: string;
  descHi: string;
  icon: React.ElementType;
}[] = [
  {
    id: "visual",
    label: "Blind / Low Vision",
    labelHi: "दृष्टिबाधित / कम दृष्टि",
    desc: "Larger text, high contrast & audio guidance",
    descHi: "बड़ा पाठ, उच्च कॉन्ट्रास्ट और ऑडियो सहायता",
    icon: Eye,
  },
  {
    id: "deaf",
    label: "Deaf / Hard of Hearing",
    labelHi: "बधिर / कम सुनने वाले",
    desc: "Live captions, ISL tools & visual alerts",
    descHi: "लाइव कैप्शन, ISL और दृश्य चेतावनी",
    icon: Ear,
  },
  {
    id: "dyslexia",
    label: "Dyslexia / Reading",
    labelHi: "डिस्लेक्सिया / पठन सहायता",
    desc: "Weighted dyslexia fonts, tint filter & chunking",
    descHi: "स्पष्ट फ़ॉन्ट, रंग फ़िल्टर और आसान पठन",
    icon: BookOpen,
  },
  {
    id: "motor",
    label: "Motor / Mobility",
    labelHi: "मोटर / गतिशीलता",
    desc: "56px+ larger tap targets & calmer motion",
    descHi: "५६px+ बड़े स्पर्श बटन और सहज नियंत्रण",
    icon: Hand,
  },
  {
    id: "cognitive",
    label: "Cognitive / Focus",
    labelHi: "संज्ञानात्मक / फ़ोकस",
    desc: "Distraction-free focus mode & visual symbols",
    descHi: "सरल फ़ोकस मोड और दृश्य प्रतीक",
    icon: Brain,
  },
  {
    id: "speech",
    label: "Speech / Non-Verbal",
    labelHi: "वाक् / गैर-मौखिक",
    desc: "Sign phrases, quick cards & voice output",
    descHi: "सांकेतिक वाक्य, त्वरित कार्ड और आवाज़",
    icon: MessageSquareOff,
  },
  {
    id: "general",
    label: "Standard / Universal",
    labelHi: "सामान्य / सार्वभौमिक",
    desc: "Balanced experience across all UNIFY tools",
    descHi: "सभी UNIFY उपकरणों का संतुलित अनुभव",
    icon: Sparkles,
  },
];

const TINT_OPTIONS: {
  id: TintColorOverlay;
  label: string;
  labelHi: string;
  swatch: string;
}[] = [
  { id: "none", label: "None", labelHi: "कोई नहीं", swatch: "#FFFFFF" },
  { id: "yellow", label: "Yellow", labelHi: "हल्का पीला", swatch: "#FEF08A" },
  { id: "peach", label: "Peach", labelHi: "हल्का पीच", swatch: "#FFEDD5" },
  { id: "mint", label: "Mint", labelHi: "मिंट", swatch: "#D1FAE5" },
  { id: "blue", label: "Sky Blue", labelHi: "नीला", swatch: "#E0F2FE" },
  { id: "rose", label: "Rose", labelHi: "गुलाबी", swatch: "#FFE4E6" },
];

const FONT_CHOICES: { id: FontChoice; label: string }[] = [
  { id: "opendyslexic", label: "OpenDyslexic" },
  { id: "atkinson", label: "Atkinson Hyperlegible" },
  { id: "lexend", label: "Lexend" },
  { id: "comic-neue", label: "Comic Neue" },
];

export const ProfileSetupPage: React.FC<ProfileSetupPageProps> = ({
  userProfile,
  settings,
  onSaveProfile,
  onSelectMode,
  onOpenSettings,
  onRequestLogout,
}) => {
  const { language, t, voiceConfig } = useLanguage();

  const [name, setName] = useState(userProfile.name || "");
  const [age, setAge] = useState(userProfile.age || "");
  const [gender, setGender] = useState(userProfile.gender || "");
  const [selectedDisabilities, setSelectedDisabilities] = useState<DisabilityCategory[]>(
    userProfile.disabilities?.length
      ? userProfile.disabilities
      : [userProfile.disabilityCategory || "general"]
  );
  const [preferredMethod, setPreferredMethod] = useState<"voice" | "symbol" | "text">(
    userProfile.preferredInputMethod || "voice"
  );

  // Experience customization draft synced with current global settings
  const [draftSettings, setDraftSettings] = useState<Partial<AccessibilitySettings>>({
    textScale: settings.textScale ?? 1.0,
    dyslexicFont: settings.dyslexicFont ?? false,
    fontChoice: settings.fontChoice ?? "opendyslexic",
    colorOverlay: settings.colorOverlay ?? "none",
    highContrast: settings.highContrast ?? false,
    darkMode: settings.darkMode ?? false,
    motorLargeTargets: settings.motorLargeTargets ?? false,
    focusMode: settings.focusMode ?? false,
    visualVibrationAlerts: settings.visualVibrationAlerts ?? false,
    speechSpeed: settings.speechSpeed ?? 1.0,
  });

  const [savedNotice, setSavedNotice] = useState(false);
  const [isListeningVoice, setIsListeningVoice] = useState(false);
  const [voiceHeardText, setVoiceHeardText] = useState("");
  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, []);

  const toggleDisability = (id: DisabilityCategory) => {
    triggerHaptic(20);
    playEarcon("tap");
    setSavedNotice(false);

    let next: DisabilityCategory[];
    if (id === "general") {
      next = ["general"];
    } else {
      const withoutGeneral = selectedDisabilities.filter((item) => item !== "general");
      if (withoutGeneral.includes(id)) {
        next = withoutGeneral.filter((item) => item !== id);
        if (next.length === 0) next = ["general"];
      } else {
        next = [...withoutGeneral, id];
      }
    }
    setSelectedDisabilities(next);

    // Apply helpful non-destructive defaults when toggling a specific need
    setDraftSettings((prev) => ({
      ...prev,
      dyslexicFont: next.includes("dyslexia") ? true : prev.dyslexicFont,
      colorOverlay: next.includes("dyslexia") && prev.colorOverlay === "none" ? "peach" : prev.colorOverlay,
      highContrast: next.includes("visual") ? true : prev.highContrast,
      textScale: next.includes("visual") && (prev.textScale || 1.0) < 1.2 ? 1.2 : prev.textScale,
      motorLargeTargets: next.includes("motor") ? true : prev.motorLargeTargets,
      focusMode: next.includes("cognitive") ? true : prev.focusMode,
      visualVibrationAlerts: next.includes("deaf") ? true : prev.visualVibrationAlerts,
    }));
  };

  const handleVoiceFill = () => {
    const SpeechRec = getSpeechRecognitionClass();
    if (!SpeechRec) {
      announceToScreenReader(
        language === "hi"
          ? "इस ब्राउज़र में वॉइस इनपुट उपलब्ध नहीं है।"
          : "Voice input is not supported in this browser."
      );
      return;
    }

    if (isListeningVoice) {
      try {
        recognitionRef.current?.stop();
      } catch {}
      setIsListeningVoice(false);
      return;
    }

    try {
      const rec = new SpeechRec();
      rec.lang = voiceConfig.speechCode;
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      recognitionRef.current = rec;

      setIsListeningVoice(true);
      setVoiceHeardText("");
      triggerHaptic(30);

      rec.onresult = (event: any) => {
        const transcript = event.results?.[0]?.[0]?.transcript || "";
        setVoiceHeardText(transcript);
        const lower = transcript.toLowerCase();

        // Parse name ("my name is ...", "I am ...", "मेरा नाम ...")
        const enName = transcript.match(/(?:my name is|i am|call me)\s+([a-zA-Z\s]{2,28})/i);
        const hiName = transcript.match(/(?:मेरा नाम|मैं)\s+([^\s,।]{2,24})/i);
        if (enName?.[1]) {
          setName(enName[1].trim());
        } else if (hiName?.[1]) {
          setName(hiName[1].trim());
        }

        // Parse age
        const ageMatch = transcript.match(/(\d{1,3})\s*(?:years|yrs|year old|साल|वर्ष)?/i);
        if (ageMatch?.[1]) {
          setAge(ageMatch[1]);
        }

        // Parse gender
        if (/\b(female|woman|she|girl|महिला|लड़की)\b/i.test(lower)) {
          setGender(language === "hi" ? "महिला" : "Female (She/Her)");
        } else if (/\b(male|man|he|boy|पुरुष|लड़का)\b/i.test(lower)) {
          setGender(language === "hi" ? "पुरुष" : "Male (He/Him)");
        }

        // Parse needs
        const detectedNeeds: DisabilityCategory[] = [];
        if (/blind|vision|low vision|sight|दृष्टि/i.test(lower)) detectedNeeds.push("visual");
        if (/deaf|hearing|hard of hearing|बधिर|सुनने/i.test(lower)) detectedNeeds.push("deaf");
        if (/dyslexia|reading|डिस्लेक्सिया/i.test(lower)) detectedNeeds.push("dyslexia");
        if (/motor|mobility|tremor|मोटर/i.test(lower)) detectedNeeds.push("motor");
        if (/focus|cognitive|adhd|फ़ोकस/i.test(lower)) detectedNeeds.push("cognitive");
        if (/speech|non-verbal|वाक्/i.test(lower)) detectedNeeds.push("speech");
        if (detectedNeeds.length > 0) {
          setSelectedDisabilities(detectedNeeds);
        }
      };

      rec.onend = () => setIsListeningVoice(false);
      rec.onerror = () => setIsListeningVoice(false);
      rec.start();
    } catch {
      setIsListeningVoice(false);
    }
  };

  const buildUpdatedProfile = (): UserProfile => {
    const primary = selectedDisabilities[0] || "general";
    return {
      ...userProfile,
      name: name.trim(),
      age: age.trim() || undefined,
      gender: gender.trim() || undefined,
      disabilityCategory: primary,
      disabilities: selectedDisabilities,
      disabilityLabel: formatDisabilityLabelForLanguage(
        selectedDisabilities,
        undefined,
        language
      ),
      preferredInputMethod: preferredMethod,
      needsVoiceAssistance: selectedDisabilities.includes("visual"),
      audioFeedbackEnabled: selectedDisabilities.includes("visual"),
      visualVibrationAlerts:
        Boolean(draftSettings.visualVibrationAlerts) ||
        selectedDisabilities.includes("deaf"),
      focusModeEnabled: Boolean(draftSettings.focusMode),
      onboardingCompleted: true,
    };
  };

  const handleSave = (navigateToExplore = false) => {
    triggerHaptic(40);
    playEarcon("success");

    const updatedProfile = buildUpdatedProfile();
    onSaveProfile(updatedProfile, draftSettings);
    setSavedNotice(true);
    announceToScreenReader(t.profileSetup.savedBanner, "polite");
    speakText(t.profileSetup.savedBanner, draftSettings.speechSpeed || 1.0);

    if (navigateToExplore) {
      if (selectedDisabilities.includes("visual")) {
        onSelectMode("voice-ai");
      } else if (selectedDisabilities.includes("deaf")) {
        onSelectMode("speech-to-text");
      } else if (selectedDisabilities.includes("dyslexia")) {
        onSelectMode("easy-reader");
      } else {
        onSelectMode("home");
      }
    }
  };

  const ageChips =
    language === "hi"
      ? ["किशोर", "२०–३५", "३६–५५", "वरिष्ठ (५५+)"]
      : ["Teens", "20s–30s", "40s–50s", "Senior (60+)"];

  const genderChips =
    language === "hi"
      ? ["पुरुष", "महिला", "गैर-द्विआधारी", "बताना नहीं चाहते"]
      : ["Male (He/Him)", "Female (She/Her)", "Non-Binary (They/Them)", "Prefer not to say"];

  return (
    <div className="flex flex-col gap-6 pb-8">
      {/* Top Header Card */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <User className="h-4 w-4" aria-hidden="true" />
              <span>{t.profileSetup.eyebrow}</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {t.profileSetup.title}
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {t.profileSetup.subtitle}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleVoiceFill}
              aria-pressed={isListeningVoice}
              className={`touch-target inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-bold transition-all cursor-pointer ${
                isListeningVoice
                  ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border-[var(--accent-border)] bg-[var(--accent-surface)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
              }`}
            >
              <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{isListeningVoice ? t.profileSetup.listeningNow : t.profileSetup.speakFillBtn}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                triggerHaptic(15);
                onSelectMode("home");
              }}
              className="touch-target inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.profileSetup.backToHome}</span>
            </button>
          </div>
        </div>

        {voiceHeardText && (
          <div className="mt-4 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-4 py-2.5 text-xs sm:text-sm text-[var(--text-primary)]">
            <strong className="text-[var(--accent-text)]">{t.profileSetup.heardLabel} </strong>
            <span>“{voiceHeardText}”</span>
          </div>
        )}

        {savedNotice && (
          <div
            role="status"
            className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[var(--success-border)] bg-[var(--success-surface)] px-4 py-3 text-sm text-[var(--success-text)]"
          >
            <div className="flex items-center gap-2 font-semibold">
              <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
              <span>{t.profileSetup.savedBanner}</span>
            </div>
            <button
              type="button"
              onClick={() => onSelectMode("home")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3.5 py-1.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer"
            >
              <span>{t.profileSetup.backToHome}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        )}
      </section>

      {/* Section 1: Basic Information */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 space-y-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            {t.profileSetup.basicSectionTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {t.profileSetup.basicSectionDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {/* Name */}
          <div className="md:col-span-2">
            <label
              htmlFor="profile-name-input"
              className="block text-xs sm:text-sm font-bold text-[var(--text-primary)] mb-1.5"
            >
              {t.profileSetup.nameLabel}
            </label>
            <input
              id="profile-name-input"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSavedNotice(false);
              }}
              placeholder={t.profileSetup.namePlaceholder}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-3 text-sm sm:text-base font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {/* Age */}
          <div className="space-y-2">
            <label
              htmlFor="profile-age-input"
              className="block text-xs sm:text-sm font-bold text-[var(--text-primary)]"
            >
              {t.profileSetup.ageLabel}
            </label>
            <input
              id="profile-age-input"
              type="text"
              value={age}
              onChange={(e) => {
                setAge(e.target.value);
                setSavedNotice(false);
              }}
              placeholder={t.profileSetup.agePlaceholder}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {ageChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    setAge(chip);
                    setSavedNotice(false);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    age === chip
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>

          {/* Gender / Pronouns */}
          <div className="space-y-2">
            <label
              htmlFor="profile-gender-input"
              className="block text-xs sm:text-sm font-bold text-[var(--text-primary)]"
            >
              {t.profileSetup.genderLabel}
            </label>
            <input
              id="profile-gender-input"
              type="text"
              value={gender}
              onChange={(e) => {
                setGender(e.target.value);
                setSavedNotice(false);
              }}
              placeholder={t.profileSetup.genderPlaceholder}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-2.5 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:outline-none"
            />
            <div className="flex flex-wrap gap-1.5">
              {genderChips.map((chip) => (
                <button
                  key={chip}
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    setGender(chip);
                    setSavedNotice(false);
                  }}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
                    gender === chip
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {chip}
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Section 2: Accessibility Preferences */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 space-y-5">
        <div>
          <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
            {t.profileSetup.needsSectionTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
            {t.profileSetup.needsSectionDesc}
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {DISABILITY_OPTIONS.map((opt) => {
            const Icon = opt.icon;
            const isSelected = selectedDisabilities.includes(opt.id);
            return (
              <button
                key={opt.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => toggleDisability(opt.id)}
                className={`touch-target flex items-start justify-between gap-3 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? "border-[var(--accent)] bg-[var(--accent-surface)] shadow-xs"
                    : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)] hover:bg-[var(--bg-subtle)]/40"
                }`}
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      isSelected
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "bg-[var(--bg-subtle)] text-[var(--accent-text)]"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      {language === "hi" ? opt.labelHi : opt.label}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-snug">
                      {language === "hi" ? opt.descHi : opt.desc}
                    </p>
                  </div>
                </div>
                <span
                  aria-hidden="true"
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border mt-0.5 ${
                    isSelected
                      ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border-[var(--border-strong)] bg-transparent"
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </span>
              </button>
            );
          })}
        </div>

        {/* Preferred Input Method */}
        <div className="pt-2 space-y-2.5">
          <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
            {t.profileSetup.inputMethodLabel}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {(
              [
                {
                  id: "voice" as const,
                  icon: Bot,
                  title: t.profileSetup.inputMethods.voice.title,
                  desc: t.profileSetup.inputMethods.voice.desc,
                },
                {
                  id: "symbol" as const,
                  icon: Hand,
                  title: t.profileSetup.inputMethods.symbol.title,
                  desc: t.profileSetup.inputMethods.symbol.desc,
                },
                {
                  id: "text" as const,
                  icon: MessageSquare,
                  title: t.profileSetup.inputMethods.text.title,
                  desc: t.profileSetup.inputMethods.text.desc,
                },
              ] as const
            ).map((method) => {
              const Icon = method.icon;
              const active = preferredMethod === method.id;
              return (
                <button
                  key={method.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => {
                    triggerHaptic(15);
                    setPreferredMethod(method.id);
                    setSavedNotice(false);
                  }}
                  className={`touch-target flex items-center gap-3 rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                    active
                      ? "border-[var(--accent)] bg-[var(--accent-surface)]"
                      : "border-[var(--border-subtle)] bg-[var(--bg-subtle)]/40 hover:border-[var(--border-strong)]"
                  }`}
                >
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      active
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "bg-[var(--bg-card)] text-[var(--accent-text)] border border-[var(--border-subtle)]"
                    }`}
                  >
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-bold text-[var(--text-primary)]">
                      {method.title}
                    </div>
                    <div className="text-xs text-[var(--text-secondary)]">
                      {method.desc}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 3: Customize Experience */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg sm:text-xl font-bold text-[var(--text-primary)]">
              {t.profileSetup.customizeSectionTitle}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
              {t.profileSetup.customizeSectionDesc}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-bold text-[var(--accent-text)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
          >
            <Sliders className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{t.profileSetup.openSettingsMore}</span>
          </button>
        </div>

        {/* Text Scale & Speech Speed */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              <span className="flex items-center gap-2">
                <Type className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                {t.profileSetup.textScaleLabel}
              </span>
              <span className="tabular-nums text-[var(--accent-text)]">
                {Math.round((draftSettings.textScale || 1.0) * 100)}%
              </span>
            </div>
            <input
              type="range"
              min="0.85"
              max="1.5"
              step="0.05"
              value={draftSettings.textScale || 1.0}
              aria-label={t.profileSetup.textScaleLabel}
              onChange={(e) => {
                setDraftSettings((prev) => ({
                  ...prev,
                  textScale: parseFloat(e.target.value),
                }));
                setSavedNotice(false);
              }}
              className="w-full accent-[var(--accent)] cursor-pointer"
            />
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 space-y-2.5">
            <div className="flex items-center justify-between text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              <span className="flex items-center gap-2">
                <Volume2 className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
                {t.profileSetup.speechSpeedLabel}
              </span>
              <span className="tabular-nums text-[var(--accent-text)]">
                {draftSettings.speechSpeed || 1.0}x
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {([0.75, 1.0, 1.25, 1.5, 2.0] as PlaybackSpeed[]).map((spd) => (
                <button
                  key={spd}
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    setDraftSettings((prev) => ({ ...prev, speechSpeed: spd }));
                    setSavedNotice(false);
                  }}
                  className={`flex-1 min-w-[48px] rounded-lg px-2.5 py-1.5 text-xs font-bold tabular-nums transition-colors cursor-pointer ${
                    (draftSettings.speechSpeed || 1.0) === spd
                      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {spd}x
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Boolean Accessibility Toggles */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            {
              key: "dyslexicFont" as const,
              icon: BookOpen,
              title: t.profileSetup.dyslexiaToggleLabel,
              desc: t.profileSetup.dyslexiaToggleDesc,
              value: Boolean(draftSettings.dyslexicFont),
            },
            {
              key: "highContrast" as const,
              icon: Contrast,
              title: t.profileSetup.highContrastLabel,
              desc: t.profileSetup.highContrastDesc,
              value: Boolean(draftSettings.highContrast),
            },
            {
              key: "darkMode" as const,
              icon: Moon,
              title: t.profileSetup.darkModeLabel,
              desc: t.profileSetup.darkModeDesc,
              value: Boolean(draftSettings.darkMode),
            },
            {
              key: "motorLargeTargets" as const,
              icon: Hand,
              title: t.profileSetup.motorTargetsLabel,
              desc: t.profileSetup.motorTargetsDesc,
              value: Boolean(draftSettings.motorLargeTargets),
            },
            {
              key: "focusMode" as const,
              icon: Brain,
              title: t.profileSetup.focusModeLabel,
              desc: t.profileSetup.focusModeDesc,
              value: Boolean(draftSettings.focusMode),
            },
            {
              key: "visualVibrationAlerts" as const,
              icon: ShieldAlert,
              title: t.profileSetup.visualAlertsLabel,
              desc: t.profileSetup.visualAlertsDesc,
              value: Boolean(draftSettings.visualVibrationAlerts),
            },
          ].map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.key}
                className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <Icon
                    className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5"
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {item.title}
                    </div>
                    <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                      {item.desc}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={item.value}
                  aria-label={item.title}
                  onClick={() => {
                    triggerHaptic(20);
                    setDraftSettings((prev) => ({
                      ...prev,
                      [item.key]: !prev[item.key],
                    }));
                    setSavedNotice(false);
                  }}
                  className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors cursor-pointer ${
                    item.value
                      ? "border-[var(--accent)] bg-[var(--accent)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full transition-transform ${
                      item.value
                        ? "translate-x-5 bg-[var(--accent-fg)]"
                        : "translate-x-0 bg-[var(--text-secondary)]"
                    }`}
                  />
                </button>
              </div>
            );
          })}
        </div>

        {/* Font Choice & Reading Tint Overlay */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 space-y-2.5">
            <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              {t.profileSetup.fontFamilyLabel}
            </div>
            <div className="grid grid-cols-2 gap-2">
              {FONT_CHOICES.map((fc) => {
                const active = (draftSettings.fontChoice || "opendyslexic") === fc.id;
                return (
                  <button
                    key={fc.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic(15);
                      setDraftSettings((prev) => ({
                        ...prev,
                        fontChoice: fc.id,
                        dyslexicFont: true,
                      }));
                      setSavedNotice(false);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs font-bold transition-colors cursor-pointer ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                    }`}
                  >
                    {fc.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 space-y-2.5">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-[var(--text-primary)]">
              <Palette className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
              <span>{t.profileSetup.colorOverlayLabel}</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {TINT_OPTIONS.map((tint) => {
                const active = (draftSettings.colorOverlay || "none") === tint.id;
                return (
                  <button
                    key={tint.id}
                    type="button"
                    onClick={() => {
                      triggerHaptic(15);
                      setDraftSettings((prev) => ({ ...prev, colorOverlay: tint.id }));
                      setSavedNotice(false);
                    }}
                    className={`flex items-center gap-2 rounded-xl border px-2.5 py-2 text-xs font-semibold transition-all cursor-pointer ${
                      active
                        ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/30 bg-[var(--bg-card)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: tint.swatch }}
                    />
                    <span className="truncate text-[var(--text-primary)]">
                      {language === "hi" ? tint.labelHi : tint.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Save Actions */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectMode("guide")}
            className="inline-flex items-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors cursor-pointer"
          >
            <Compass className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{t.nav.items.guide}</span>
          </button>

          {onRequestLogout && (
            <button
              id="profile-page-logout-btn"
              type="button"
              onClick={() => {
                triggerHaptic(25);
                onRequestLogout();
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)]/75 px-4 py-2.5 text-xs sm:text-sm font-bold text-[var(--danger-text)] hover:bg-[var(--danger-surface)] transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{t.nav.items.logout}</span>
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 ml-auto">
          <button
            id="profile-save-btn"
            type="button"
            onClick={() => handleSave(false)}
            className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-5 py-3 text-sm font-bold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors cursor-pointer"
          >
            <Check className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.profileSetup.saveBtn}</span>
          </button>

          <button
            id="profile-save-explore-btn"
            type="button"
            onClick={() => handleSave(true)}
            className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-all hover:-translate-y-0.5 shadow-sm cursor-pointer"
          >
            <span>{t.profileSetup.saveAndExploreBtn}</span>
            <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
          </button>
        </div>
      </section>
    </div>
  );
};
