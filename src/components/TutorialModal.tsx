import React, { useState } from "react";
import { UserProfile, AccessibilitySettings } from "../types";
import {
  speakText,
  stopSpeaking,
  playEarcon,
  triggerHaptic,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import {
  X,
  ArrowRight,
  ArrowLeft,
  Check,
  Bot,
  Sparkles,
  Volume2,
  Mic,
  BookOpen,
  ShieldAlert,
  CheckCircle2,
  MapPin,
} from "lucide-react";

interface TutorialModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  settings: AccessibilitySettings;
}

const TUTORIAL_SLIDES = [
  {
    id: "welcome",
    badge: "Welcome to UNIFY",
    title: "Your Universal Accessibility Workspace",
    subtitle: "Built for Blind, Deaf, Dyslexic, Speech, and Motor-diverse communicators.",
    icon: Sparkles,
    isDanger: false,
    content: `Welcome to UNIFY! UNIFY brings together voice, accessible nearby facility discovery, live captions, dyslexia-friendly chunking, and safety tools into one seamless app that works right on your device without needing any account.`,
    highlights: [
      "No account needed · Preferences saved locally on your device",
      "Adaptive layouts for high contrast, dyslexic fonts, and motor touch",
      "Instant offline phrasebooks and counter communication cards",
    ],
  },
  {
    id: "accessibility_tracker",
    badge: "Accessibility Tracker",
    title: "Discover Accessible Places & Washrooms Nearby",
    subtitle: "Find step-free entrances, accessible parking, hospitals, restaurants, and washrooms.",
    icon: MapPin,
    isDanger: false,
    content: `Open Accessibility Tracker to find verified nearby washrooms, accessible parking, restaurants, hospitals, public places, and transit stops. Inspect the 8-point washroom accessibility checklist, get Walk/Transit/Drive routes, or submit community updates.`,
    highlights: [
      "Filter by Accessible Washrooms, Parking, Restaurants, Hospitals, Public Places & Transport",
      "Honest 8-point accessibility status with community update & moderation support",
      "Interactive map + accessible list view with Read Aloud and turn-by-turn routes",
    ],
  },
  {
    id: "unisense",
    badge: 'Meet "UNISENSE" AI',
    title: 'Hands-Free Control: Say "HEY UNISENSE"',
    subtitle: "The smart voice assistant that navigates and controls the app for you.",
    icon: Bot,
    isDanger: false,
    content: `Whenever you say "Hey Unisense", the assistant acknowledges you and listens to your command. You can ask UNISENSE to find nearby washrooms, navigate tabs, toggle dark mode, turn on dyslexic fonts, increase text size, or practice conversations.`,
    highlights: [
      'Say "Find nearby washrooms" or "Navigate me to Voice AI"',
      'Say "Turn on dark mode" or "Enable dyslexic font"',
      'Say "Describe my screen" to hear everything read aloud',
    ],
  },
  {
    id: "captions_sound",
    badge: "Captions & Safety",
    title: "Live Speech to Text & Sound Guard",
    subtitle: "Continuous live transcriptions and visual noise alerts for Deaf safety.",
    icon: Mic,
    isDanger: false,
    content: `Transcribe spoken conversations with large scrolling captions and live translation in 15+ languages. The Sound Guard listens for fire alarms, doorbells, and sirens, flashing your screen and vibrating to alert you immediately.`,
    highlights: [
      "Large, high-contrast captions with custom text scaling",
      "15+ world languages with pronunciation guides",
      "Sound & Flash Guard detects alarms, sirens, and knocks",
    ],
  },
  {
    id: "easy_reader",
    badge: "Easy Reader",
    title: "Dyslexia Phrase Chunking & OCR Scanner",
    subtitle: "Break complex documents and medicine labels into bite-sized 3-5 word chunks.",
    icon: BookOpen,
    isDanger: false,
    content: `Paste dense text or photograph prescriptions, bills, and notices. UNIFY parses sentences into 3 to 5 word chunks with symbol anchors, OpenDyslexic typography, and colored tint overlays to eliminate reading fatigue.`,
    highlights: [
      "3-5 word natural phrase chunking with visual fixation anchors",
      "OpenDyslexic, Atkinson Hyperlegible, and Lexend fonts",
      "6 glare-reducing color tints (Yellow, Peach, Mint, Rose)",
    ],
  },
  {
    id: "sos_112",
    badge: "Emergency Guard",
    title: "112 SOS with 5-Second Warning Siren",
    subtitle: "Accidental-press protected emergency calling to National Emergency Services.",
    icon: ShieldAlert,
    isDanger: true,
    content: `Tapping the SOS button or saying "Call SOS" sounds an acoustic siren for 5 seconds. This provides ample time to tap Cancel if pressed by mistake. When completed, it dials 112 with your GPS coordinates ready for dispatch.`,
    highlights: [
      "5-second acoustic siren countdown with 1-tap mistake cancellation",
      "Direct connection to 112 National Emergency Helpline",
      "GPS satellite coordinates and medical ID card ready to share",
    ],
  },
];

const TUTORIAL_SLIDES_HI = [
  {
    id: "welcome",
    badge: "UNIFY में स्वागत है",
    title: "आपका सार्वभौमिक सुगम्यता कार्यक्षेत्र",
    subtitle: "दृष्टिबाधित, बधिर, डिस्लेक्सिया, वाक् और मोटर आवश्यकताओं के लिए निर्मित।",
    icon: Sparkles,
    isDanger: false,
    content: `यूनिफ़ाई में आपका स्वागत है! यूनिफ़ाई आवाज़, नज़दीकी सुगम स्थान खोज, लाइव कैप्शन, डिस्लेक्सिया-अनुकूल ईज़ी रीडर और सुरक्षा उपकरणों को एक सरल ऐप में एक साथ लाता है, जो बिना किसी खाते के सीधे आपके डिवाइस पर काम करता है।`,
    highlights: [
      "किसी खाते की आवश्यकता नहीं · आपकी प्राथमिकताएँ डिवाइस पर सुरक्षित रहती हैं",
      "उच्च कॉन्ट्रास्ट, डिस्लेक्सिक फ़ॉन्ट और बड़े स्पर्श बटनों के लिए अनुकूलित",
      "तुरंत ऑफ़लाइन वाक्य और काउंटर संवाद कार्ड",
    ],
  },
  {
    id: "accessibility_tracker",
    badge: "सुगम्यता ट्रैकर",
    title: "अपने आस-पास सुगम स्थान और शौचालय खोजें",
    subtitle: "सीढ़ी-रहित प्रवेश, सुगम पार्किंग, अस्पताल, रेस्तरां और शौचालय खोजें।",
    icon: MapPin,
    isDanger: false,
    content: `अपने आस-पास सत्यापित शौचालय, सुगम पार्किंग, रेस्तरां, अस्पताल, सार्वजनिक स्थान और परिवहन स्टॉप खोजने के लिए सुगम्यता ट्रैकर खोलें। ८-बिंदु शौचालय जाँच सूची देखें, पैदल या वाहन मार्ग पाएँ, या सामुदायिक अपडेट जोड़ें।`,
    highlights: [
      "सुगम शौचालय, पार्किंग, रेस्तरां, अस्पताल, सार्वजनिक स्थान और परिवहन के अनुसार फ़िल्टर करें",
      "समुदाय रिपोर्ट और समीक्षा के साथ स्पष्ट ८-बिंदु सुगम्यता स्थिति",
      "बोलकर सुनने की सुविधा और चरण-दर-चरण मार्गों के साथ मानचित्र व सूची दृश्य",
    ],
  },
  {
    id: "unisense",
    badge: 'मिलिए "यूनिसेंस" एआई से',
    title: 'हैंड्स-फ़्री नियंत्रण: कहें "हे यूनिसेंस"',
    subtitle: "स्मार्ट वॉइस सहायक जो आपके लिए ऐप चलाता और नेविगेट करता है।",
    icon: Bot,
    isDanger: false,
    content: `जब भी आप "हे यूनिसेंस" कहते हैं, तो सहायक आपकी बात सुनता है। आप यूनिसेंस से नज़दीकी शौचालय खोजने, टैब बदलने, डार्क मोड चालू करने, डिस्लेक्सिक फ़ॉन्ट लगाने, अक्षर बड़े करने या बातचीत का अभ्यास करने के लिए कह सकते हैं।`,
    highlights: [
      'कहें "पास के शौचालय खोजें" या "वॉइस एआई खोलें"',
      'कहें "डार्क मोड चालू करें" या "डिस्लेक्सिक फ़ॉन्ट चालू करें"',
      'सब कुछ बोलकर सुनने के लिए कहें "मेरी स्क्रीन का विवरण दें"',
    ],
  },
  {
    id: "captions_sound",
    badge: "कैप्शन और सुरक्षा",
    title: "लाइव बोलचाल से पाठ और ध्वनि रक्षक",
    subtitle: "लगातार लाइव ट्रांसक्रिप्शन और बधिर सुरक्षा के लिए दृश्य ध्वनि चेतावनी।",
    icon: Mic,
    isDanger: false,
    content: `१५ से अधिक भाषाओं में बड़े स्क्रॉलिंग कैप्शन और लाइव अनुवाद के साथ बातचीत देखें। ध्वनि रक्षक आग अलार्म, दरवाज़े की घंटी और सायरन को सुनता है और स्क्रीन फ़्लैश व कंपन से तुरंत सतर्क करता है।`,
    highlights: [
      "पसंदीदा अक्षर आकार के साथ बड़े, उच्च-कॉन्ट्रास्ट कैप्शन",
      "उच्चारण सहायता के साथ १५+ विश्व भाषाएँ",
      "ध्वनि और फ़्लैश रक्षक अलार्म, सायरन और दस्तक पहचानता है",
    ],
  },
  {
    id: "easy_reader",
    badge: "ईज़ी रीडर",
    title: "डिस्लेक्सिया पठन सहायक और दस्तावेज़ स्कैनर",
    subtitle: "जटिल दस्तावेज़ों और दवा पर्चियों को ३–५ शब्दों के सरल हिस्सों में बाँटें।",
    icon: BookOpen,
    isDanger: false,
    content: `कठिन पाठ चिपकाएँ या दवा की पर्ची, बिल और सूचना की फ़ोटो लें। यूनिफ़ाई वाक्यों को प्रतीकों, ओपनडिस्लेक्सिक फ़ॉन्ट और आँखों को आराम देने वाले रंग फ़िल्टर के साथ ३ से ५ शब्दों के हिस्सों में बाँटता है।`,
    highlights: [
      "प्रतीक सहायता के साथ ३–५ शब्दों के सहज वाक्य हिस्से",
      "ओपनडिस्लेक्सिक, एटकिंसन हाइपरलेजिबल और लेक्सेंड फ़ॉन्ट",
      "चमक कम करने वाले ६ हल्के रंग फ़िल्टर",
    ],
  },
  {
    id: "sos_112",
    badge: "आपातकालीन सुरक्षा",
    title: "५-सेकंड चेतावनी सायरन के साथ ११२ सहायता",
    subtitle: "गलती से दबने से सुरक्षित राष्ट्रीय आपातकालीन सेवा कॉलिंग।",
    icon: ShieldAlert,
    isDanger: true,
    content: `एसओएस बटन दबाने या "११२ कॉल करें" कहने पर ५ सेकंड तक चेतावनी सायरन बजता है। गलती से दबने पर रद्द करें बटन तुरंत कॉल रोक देता है। पूरा होने पर यह आपके जीपीएस निर्देशांक के साथ ११२ पर जुड़ता है।`,
    highlights: [
      "१-टैप रद्द करने की सुविधा के साथ ५-सेकंड सायरन उलटी गिनती",
      "११२ राष्ट्रीय आपातकालीन हेल्पलाइन से सीधा संपर्क",
      "साझा करने के लिए तैयार जीपीएस निर्देशांक और प्रोफ़ाइल विवरण",
    ],
  },
];

export const TutorialModal: React.FC<TutorialModalProps> = ({
  isOpen,
  onClose,
  settings,
}) => {
  const { language, t } = useLanguage();
  const [currentSlideIndex, setCurrentSlideIndex] = useState<number>(0);
  const [isReading, setIsReading] = useState<boolean>(false);

  if (!isOpen) return null;

  const slides = language === "hi" ? TUTORIAL_SLIDES_HI : TUTORIAL_SLIDES;
  const currentSlide = slides[currentSlideIndex];
  const Icon = currentSlide.icon;
  const isLast = currentSlideIndex === slides.length - 1;

  const handleNext = () => {
    stopSpeaking();
    setIsReading(false);
    triggerHaptic(20);
    playEarcon("navigate");

    if (isLast) {
      try {
        localStorage.setItem("unisense_tutorial_completed_v1", "true");
        localStorage.setItem("unity_tutorial_completed_v1", "true");
      } catch {}
      onClose();
    } else {
      setCurrentSlideIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    stopSpeaking();
    setIsReading(false);
    triggerHaptic(20);
    playEarcon("navigate");
    if (currentSlideIndex > 0) {
      setCurrentSlideIndex((prev) => prev - 1);
    }
  };

  const handleReadSlideAloud = () => {
    triggerHaptic(30);
    if (isReading) {
      stopSpeaking();
      setIsReading(false);
    } else {
      setIsReading(true);
      const highlightsHeading = language === "hi" ? "मुख्य विशेषताएँ" : "Highlights";
      const textToRead = `${currentSlide.title}. ${currentSlide.subtitle}. ${currentSlide.content} ${highlightsHeading}: ${currentSlide.highlights.join(". ")}`;
      speakText(textToRead, settings.speechSpeed || 1.0, () => setIsReading(false));
    }
  };

  return (
    <div
      id="unisense-tutorial-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19343A]/55 p-3 sm:p-5 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tutorial-slide-title"
    >
      <div className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-canvas)] shadow-2xl flex flex-col max-h-[92dvh]">
        {/* Top Progress & Header Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] px-4 sm:px-5 py-3.5 bg-[var(--bg-card)]">
          <div className="flex items-center gap-2.5 flex-wrap min-w-0">
            <span className="rounded-lg border border-[var(--accent-border)] bg-[var(--accent-surface)] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {currentSlide.badge}
            </span>
            <span className="text-xs font-semibold text-[var(--text-muted)] tabular-nums">
              {t.modals.tutorial.stepLabel} {currentSlideIndex + 1} {t.modals.tutorial.ofLabel}{" "}
              {slides.length}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              id="tutorial-read-aloud-btn"
              onClick={handleReadSlideAloud}
              title={isReading ? t.modals.tutorial.reading : t.modals.tutorial.readAloud}
              className={`touch-target flex items-center justify-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors whitespace-normal text-center leading-tight cursor-pointer ${
                isReading
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
              }`}
            >
              <Volume2 className="h-3.5 w-3.5 shrink-0" />
              <span>{isReading ? t.modals.tutorial.reading : t.modals.tutorial.readAloud}</span>
            </button>

            <button
              onClick={() => {
                stopSpeaking();
                try {
                  localStorage.setItem("unisense_tutorial_completed_v1", "true");
                  localStorage.setItem("unity_tutorial_completed_v1", "true");
                } catch {}
                onClose();
              }}
              aria-label={t.common.close}
              className="touch-target flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Progress Bar Indicator */}
        <div className="h-1 w-full bg-[var(--bg-subtle)]">
          <div
            className="h-full bg-[var(--accent)] transition-all duration-300"
            style={{
              width: `${((currentSlideIndex + 1) / slides.length) * 100}%`,
            }}
          />
        </div>

        {/* Slide Content Scrollable Area */}
        <div className="overflow-y-auto p-5 sm:p-7 flex-1">
          <div className="flex items-start gap-4">
            <div
              className={`flex h-14 w-14 sm:h-16 sm:w-16 shrink-0 items-center justify-center rounded-2xl ${
                currentSlide.isDanger
                  ? "bg-[var(--danger)] text-white"
                  : "bg-[var(--accent)] text-[var(--accent-fg)]"
              }`}
            >
              <Icon className="h-7 w-7 sm:h-8 sm:w-8" />
            </div>

            <div>
              <h2
                id="tutorial-slide-title"
                className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] leading-tight"
              >
                {currentSlide.title}
              </h2>
              <p className="text-xs sm:text-sm font-semibold text-[var(--accent-text)] mt-1">
                {currentSlide.subtitle}
              </p>
            </div>
          </div>

          <div className="mt-5 rounded-xl bg-[var(--bg-card)] p-4 sm:p-5 border border-[var(--border-subtle)]">
            <p className="text-sm sm:text-base leading-relaxed text-[var(--text-primary)]">
              {currentSlide.content}
            </p>

            <div className="mt-4 pt-3.5 border-t border-[var(--border-subtle)] flex flex-col gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t.modals.tutorial.highlightsLabel}
              </span>
              {currentSlide.highlights.map((h, i) => (
                <div key={i} className="flex items-start gap-2 text-xs sm:text-sm text-[var(--text-secondary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                  <span>{h}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Bottom Navigation Controls */}
        <div className="flex flex-wrap items-center justify-between border-t border-[var(--border-subtle)] p-4 sm:p-5 bg-[var(--bg-card)] gap-2.5 sm:gap-3">
          <button
            id="tutorial-prev-btn"
            onClick={handlePrev}
            disabled={currentSlideIndex === 0}
            className={`touch-target flex items-center justify-center gap-1.5 rounded-xl border px-3.5 sm:px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors whitespace-normal text-center leading-tight ${
              currentSlideIndex === 0
                ? "opacity-35 cursor-not-allowed border-[var(--border-subtle)] text-[var(--text-muted)]"
                : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--border-strong)] cursor-pointer"
            }`}
          >
            <ArrowLeft className="h-4 w-4 shrink-0" />
            <span>{t.common.previous}</span>
          </button>

          <div className="flex items-center gap-1.5">
            {slides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setCurrentSlideIndex(idx)}
                aria-label={`${t.modals.tutorial.stepLabel} ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  currentSlideIndex === idx
                    ? "w-7 bg-[var(--accent)]"
                    : "w-2 bg-[var(--border-strong)]"
                }`}
              />
            ))}
          </div>

          <button
            id="tutorial-next-btn"
            onClick={handleNext}
            className="touch-target flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-4 sm:px-5 py-2.5 text-xs sm:text-sm font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-normal text-center leading-tight cursor-pointer"
          >
            <span>{isLast ? t.modals.tutorial.getStarted : t.common.next}</span>
            {isLast ? <Check className="h-4 w-4 shrink-0" /> : <ArrowRight className="h-4 w-4 shrink-0" />}
          </button>
        </div>
      </div>
    </div>
  );
};
