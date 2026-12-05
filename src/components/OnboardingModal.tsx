import React, { useState, useEffect, useRef } from "react";
import { UserProfile, DisabilityCategory, AccessibilitySettings, TintColorOverlay } from "../types";
import {
  speakText,
  stopSpeaking,
  triggerHaptic,
  playEarcon,
  announceToScreenReader,
  getSpeechRecognitionClass,
  requestMicrophoneStream,
} from "../services/speechService";
import {
  Mic,
  Volume2,
  VolumeX,
  Sparkles,
  ArrowRight,
  ArrowLeft,
  Check,
  Ear,
  Eye,
  BookOpen,
  MessageSquareOff,
  User,
  Heart,
  CheckCircle2,
  Brain,
  Hand,
  Sliders,
  Calendar,
  Users,
  Keyboard,
} from "lucide-react";
import { useLanguage } from "../i18n/LanguageContext";
import { formatDisabilityLabelForLanguage } from "../i18n/translations";

interface OnboardingModalProps {
  isOpen: boolean;
  onComplete: (profile: UserProfile, updatedSettings?: Partial<AccessibilitySettings>) => void;
  settings?: AccessibilitySettings;
  onUpdateSettings?: (newSettings: Partial<AccessibilitySettings>) => void;
}

interface DisabilityOptionItem {
  category: DisabilityCategory;
  label: string;
  labelHi: string;
  sublabel: string;
  sublabelHi: string;
  badge: string;
  badgeHi: string;
  icon: React.ElementType;
  keywords: string[];
  recommendedSettings: Partial<AccessibilitySettings>;
}

const DISABILITY_OPTIONS: DisabilityOptionItem[] = [
  {
    category: "visual",
    label: "Blind / Low Vision",
    labelHi: "दृष्टिबाधित / कम दृष्टि",
    sublabel: "Screen-reader optimized, voice-first navigation, audio earcons & 'Describe My Screen'",
    sublabelHi: "स्क्रीन रीडर अनुकूल, आवाज़-प्रधान संचालन, ध्वनि संकेत और 'मेरी स्क्रीन का विवरण'",
    badge: "Voice-First",
    badgeHi: "आवाज़-प्रधान",
    icon: Eye,
    keywords: [
      "blind", "vision", "visually impaired", "low vision", "sight", "cant see", "cannot see", "screen reader", "talkback", "voiceover",
      "अंधा", "दृष्टि", "कम दिखाई", "नहीं दिखता", "आँख", "दृष्टिबाधित", "कम दृष्टि", "स्क्रीन रीडर",
    ],
    recommendedSettings: {
      highContrast: true,
      fontSize: "extra-large",
      textScale: 1.25,
      speechSpeed: 1.0,
      hapticFeedback: true,
      audioCueSounds: true,
    },
  },
  {
    category: "deaf",
    label: "Deaf / Hard of Hearing",
    labelHi: "बधिर / कम सुनने वाले",
    sublabel: "Live scrolling captions by default, visual screen flash & haptic vibration alerts",
    sublabelHi: "डिफ़ॉल्ट रूप से लाइव कैप्शन, स्क्रीन फ़्लैश और स्पर्श कंपन चेतावनी",
    badge: "Captions & Flash",
    badgeHi: "कैप्शन व फ़्लैश",
    icon: Ear,
    keywords: [
      "deaf", "hearing", "hard of hearing", "cant hear", "cannot hear", "hoh", "sign language", "asl", "deafness", "cochlear",
      "बधिर", "कम सुनाई", "सुन नहीं", "सुनाई नहीं", "सुनने में", "सांकेतिक", "कान",
    ],
    recommendedSettings: {
      highContrast: false,
      fontSize: "large",
      hapticFeedback: true,
      symbolMode: true,
      visualVibrationAlerts: true,
    },
  },
  {
    category: "dyslexia",
    label: "Dyslexic / Reading Difficulty",
    labelHi: "डिस्लेक्सिया / पढ़ने में कठिनाई",
    sublabel: "App-wide dyslexia-friendly Atkinson/Lexend font, tinted overlays & 3-5 word chunking",
    sublabelHi: "पूरे ऐप में डिस्लेक्सिया-अनुकूल फ़ॉन्ट, पठन रंग फ़िल्टर और ३-५ शब्दों का पठन",
    badge: "Dyslexia Font",
    badgeHi: "पठन सहायता",
    icon: BookOpen,
    keywords: [
      "dyslexia", "dyslexic", "reading", "words", "comprehension", "letters", "prescriptions", "font", "adhd",
      "डिस्लेक्सिया", "पढ़ने", "पठन", "अक्षर", "शब्द",
    ],
    recommendedSettings: {
      fontSize: "large",
      textScale: 1.1,
      dyslexicFont: true,
      symbolMode: true,
      speechSpeed: 0.75,
      hapticFeedback: true,
      lineSpacing: "relaxed",
      colorOverlay: "yellow",
    },
  },
  {
    category: "motor",
    label: "Motor / Mobility Impairment",
    labelHi: "मोटर / गतिशीलता आवश्यकता",
    sublabel: "Extra-large 56px+ tap targets, generous spacing & single-tap alternatives for all gestures",
    sublabelHi: "अति-विशाल ५६px+ बटन, पर्याप्त दूरी और हर कार्य के लिए आसान एक-टैप विकल्प",
    badge: "56px Targets",
    badgeHi: "बड़े बटन",
    icon: Hand,
    keywords: [
      "motor", "mobility", "shaky", "tremor", "hands", "dexterity", "paralysis", "single tap", "targets", "switch",
      "मोटर", "कंपन", "गतिशीलता", "हाथ", "स्पर्श",
    ],
    recommendedSettings: {
      motorLargeTargets: true,
      fontSize: "large",
      textScale: 1.15,
      hapticFeedback: true,
      reduceMotion: true,
    },
  },
  {
    category: "cognitive",
    label: "Cognitive / Learning Needs",
    labelHi: "संज्ञानात्मक / सीखने की आवश्यकता",
    sublabel: "Focus Mode (hides extraneous UI), simplified step-by-step flows & predictable layouts",
    sublabelHi: "फ़ोकस मोड (अनावश्यक दृश्य छिपाता है), सरल चरण और स्पष्ट लेआउट",
    badge: "Focus Mode",
    badgeHi: "फ़ोकस मोड",
    icon: Brain,
    keywords: [
      "cognitive", "learning", "adhd", "memory", "focus", "simple", "autism", "neurodivergent", "clean",
      "फ़ोकस", "संज्ञानात्मक", "याददाश्त", "सरल", "ध्यान", "सीखने",
    ],
    recommendedSettings: {
      focusMode: true,
      fontSize: "large",
      symbolMode: true,
      hapticFeedback: true,
      lineSpacing: "relaxed",
    },
  },
  {
    category: "speech",
    label: "Speech / Non-Verbal Need",
    labelHi: "वाक् / बोलने में कठिनाई",
    sublabel: "Instant AAC counter tap-to-speak statements, camera sign language & live phrasebook",
    sublabelHi: "तुरंत टैप-करके-बोलने वाले वाक्य, कैमरा संकेत अनुवाद और दैनिक वाक्यांश सूची",
    badge: "Tap-to-Speak",
    badgeHi: "टैप से बोलें",
    icon: MessageSquareOff,
    keywords: [
      "speech", "mute", "non verbal", "non-verbal", "cant speak", "cannot speak", "cant talk", "cannot talk", "voice", "stutter", "aphasia",
      "बोलने", "गैर-मौखिक", "मूक", "आवाज़ नहीं", "बोल नहीं", "वाक्",
    ],
    recommendedSettings: {
      fontSize: "large",
      hapticFeedback: true,
      symbolMode: true,
    },
  },
  {
    category: "general",
    label: "None / Prefer Not to Say",
    labelHi: "कोई नहीं / सामान्य अनुभव",
    sublabel: "Full standard accessible experience with all tools and custom settings unlocked",
    sublabelHi: "सभी उपकरणों और अनुकूलन सेटिंग्स के साथ पूर्ण सुगम अनुभव",
    badge: "Standard",
    badgeHi: "सामान्य",
    icon: Heart,
    keywords: [
      "none", "general", "everyday", "elderly", "senior", "all", "all features", "standard", "normal", "pass", "skip",
      "सामान्य", "कुछ नहीं", "कोई नहीं", "छोड़ें", "वरिष्ठ",
    ],
    recommendedSettings: {
      fontSize: "normal",
      textScale: 1.0,
      hapticFeedback: true,
      symbolMode: true,
    },
  },
];

const AGE_CHIPS_EN = ["14", "13-19", "20s", "30s", "40s", "50+", "Skip"];
const AGE_CHIPS_HI = ["14", "13-19", "20-30", "30-40", "40-50", "50+", "छोड़ें"];
const GENDER_CHIPS_EN = [
  "Male (He/Him)",
  "Female (She/Her)",
  "Non-Binary (They/Them)",
  "Prefer not to say",
];
const GENDER_CHIPS_HI = [
  "पुरुष",
  "महिला",
  "गैर-बाइनरी",
  "बताना नहीं चाहते",
];

function wordToNumber(str: string): number | null {
  const map: Record<string, number> = {
    zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
    ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
    seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
    sixty: 60, seventy: 70, eighty: 80, ninety: 90,
  };
  const lower = str.toLowerCase().trim();
  if (!isNaN(Number(lower))) return Number(lower);

  if (map[lower] !== undefined) return map[lower];

  const parts = lower.split(/[\s-]+/);
  if (parts.length === 2 && map[parts[0]] !== undefined && map[parts[1]] !== undefined) {
    return map[parts[0]] + map[parts[1]];
  }
  return null;
}

export const OnboardingModal: React.FC<OnboardingModalProps> = ({
  isOpen,
  onComplete,
  settings,
  onUpdateSettings,
}) => {
  const { language, t, voiceConfig } = useLanguage();
  const ageChips = language === "hi" ? AGE_CHIPS_HI : AGE_CHIPS_EN;
  const genderChips = language === "hi" ? GENDER_CHIPS_HI : GENDER_CHIPS_EN;

  const [step, setStep] = useState<1 | 2 | 3 | 4>(1);
  const [selectedCategories, setSelectedCategories] = useState<DisabilityCategory[]>(["general"]);
  const [preferredInput, setPreferredInput] = useState<"voice" | "symbol" | "text">("voice");
  const [userName, setUserName] = useState<string>("");
  const [userAge, setUserAge] = useState<string>("14");
  const [userGender, setUserGender] = useState<string>(
    language === "hi" ? "पुरुष" : "Male (He/Him)"
  );

  const [onboardingContrast, setOnboardingContrast] = useState<boolean>(false);
  const [onboardingDyslexicFont, setOnboardingDyslexicFont] = useState<boolean>(false);
  const [onboardingOverlay, setOnboardingOverlay] = useState<TintColorOverlay>("none");

  const [isListening, setIsListening] = useState<boolean>(false);
  const [listeningTarget, setListeningTarget] = useState<"all" | "name" | "age" | "gender" | "category" | null>(null);
  const [spokenTranscript, setSpokenTranscript] = useState<string>("");
  const [speechGuidanceEnabled, setSpeechGuidanceEnabled] = useState<boolean>(true);
  const [voiceToast, setVoiceToast] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);
  const silenceTimeoutRef = useRef<any>(null);

  const stepRef = useRef(step);
  stepRef.current = step;
  const listeningTargetRef = useRef(listeningTarget);
  listeningTargetRef.current = listeningTarget;
  const userNameRef = useRef(userName);
  userNameRef.current = userName;
  const userAgeRef = useRef(userAge);
  userAgeRef.current = userAge;
  const userGenderRef = useRef(userGender);
  userGenderRef.current = userGender;

  // Synchronize category selections cleanly without stripping the user's dark theme
  useEffect(() => {
    if (selectedCategories.includes("dyslexia")) {
      setOnboardingDyslexicFont(true);
      setOnboardingOverlay("yellow");
    } else {
      setOnboardingDyslexicFont(false);
      setOnboardingOverlay("none");
    }

    if (selectedCategories.includes("visual")) {
      setOnboardingContrast(true);
      onUpdateSettings?.({ highContrast: true });
    } else {
      setOnboardingContrast(false);
      if (settings?.highContrast) {
        onUpdateSettings?.({ highContrast: false });
      }
    }
  }, [selectedCategories]);

  useEffect(() => {
    if (voiceToast) {
      const t = setTimeout(() => setVoiceToast(null), 4000);
      return () => clearTimeout(t);
    }
  }, [voiceToast]);

  useEffect(() => {
    if (!isOpen) return;

    if (speechGuidanceEnabled) {
      speakText(
        language === "hi"
          ? "यूनिफ़ाई में आपका स्वागत है। चरण १: अपनी सुगम्यता आवश्यकताएँ चुनें। आप बोलकर या टैप करके चुन सकते हैं।"
          : "Welcome to UNIFY. Step 1: Select your accessibility needs. You can speak or tap your choices.",
        1.0
      );
    }

    return () => {
      stopSpeaking();
      stopListeningVoice();
    };
  }, [isOpen, language]);

  const stopListeningVoice = () => {
    if (silenceTimeoutRef.current) {
      clearTimeout(silenceTimeoutRef.current);
      silenceTimeoutRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {}
      recognitionRef.current = null;
    }
    setIsListening(false);
    setListeningTarget(null);
    listeningTargetRef.current = null;
  };

  const startListeningVoice = async (target: "all" | "name" | "age" | "gender" | "category") => {
    stopSpeaking();
    triggerHaptic(35);
    setSpokenTranscript("");
    setListeningTarget(target);
    listeningTargetRef.current = target;

    const SpeechRecClass = getSpeechRecognitionClass();
    if (!SpeechRecClass) {
      setVoiceToast(
        language === "hi"
          ? "इस ब्राउज़र में आवाज़ पहचान समर्थित नहीं है।"
          : "Speech recognition is not supported in this browser."
      );
      return;
    }

    const { stream, error } = await requestMicrophoneStream();
    if (error && !stream) {
      setVoiceToast(
        language === "hi"
          ? "माइक्रोफ़ोन अनुमति आवश्यक है: कृपया अपने ब्राउज़र में माइक्रोफ़ोन की अनुमति दें।"
          : "Microphone access needed: Please allow microphone permission in your browser."
      );
      announceToScreenReader(
        language === "hi"
          ? "माइक्रोफ़ोन अनुमति का अनुरोध किया गया।"
          : "Microphone permission requested."
      );
    }

    stopListeningVoice();
    setListeningTarget(target);
    listeningTargetRef.current = target;

    try {
      const recognition = new SpeechRecClass();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = voiceConfig.speechCode;

      recognition.onstart = () => {
        setIsListening(true);
        playEarcon("scan");
      };

      recognition.onresult = (event: any) => {
        let fullTranscript = "";
        for (let i = 0; i < event.results.length; i++) {
          fullTranscript += event.results[i][0].transcript + " ";
        }
        const cleaned = fullTranscript.trim();
        setSpokenTranscript(cleaned);

        if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
        silenceTimeoutRef.current = setTimeout(() => {
          if (cleaned) {
            handleSpeechResult(cleaned, stepRef.current, listeningTargetRef.current);
            stopListeningVoice();
          }
        }, 1300);

        const last = event.results[event.results.length - 1];
        if (last?.isFinal && cleaned.length > 1) {
          if (silenceTimeoutRef.current) clearTimeout(silenceTimeoutRef.current);
          handleSpeechResult(cleaned, stepRef.current, listeningTargetRef.current);
          stopListeningVoice();
        }
      };

      recognition.onerror = (e: any) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          setVoiceToast(
            language === "hi"
              ? "माइक्रोफ़ोन अवरुद्ध है: कृपया ताला चिह्न दबाकर माइक्रोफ़ोन अनुमति दें।"
              : "Microphone blocked: Please click the lock icon and allow microphone."
          );
        } else if (e.error !== "no-speech" && e.error !== "aborted") {
          console.warn("Onboarding voice error:", e.error);
        }
        setIsListening(false);
        setListeningTarget(null);
        listeningTargetRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        setListeningTarget(null);
        listeningTargetRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err) {
      console.warn("Failed to start speech recognition:", err);
      setIsListening(false);
      setListeningTarget(null);
      listeningTargetRef.current = null;
    }
  };

  const toggleCategory = (category: DisabilityCategory) => {
    triggerHaptic(35);
    playEarcon("tap");

    if (category === "general") {
      setSelectedCategories(["general"]);
      announceToScreenReader(
        language === "hi"
          ? "सामान्य अनुभव चुना गया।"
          : "Selected None / Standard experience."
      );
      return;
    }

    setSelectedCategories((prev) => {
      const filtered = prev.filter((c) => c !== "general");
      if (filtered.includes(category)) {
        const next = filtered.filter((c) => c !== category);
        return next.length > 0 ? next : ["general"];
      } else {
        return [...filtered, category];
      }
    });
  };

  const handleSpeechResult = (
    text: string,
    currentStep = stepRef.current,
    currentTarget = listeningTargetRef.current
  ) => {
    const raw = text.trim();
    if (!raw) return;
    const lower = raw.toLowerCase();
    triggerHaptic(40);
    playEarcon("success");

    if (currentStep === 1 || currentTarget === "category") {
      const matchedList: DisabilityCategory[] = [];
      DISABILITY_OPTIONS.forEach((opt) => {
        if (opt.keywords.some((kw) => lower.includes(kw))) {
          matchedList.push(opt.category);
        }
      });

      if (matchedList.length > 0) {
        setSelectedCategories(matchedList);
        const labelStr = formatDisabilityLabelForLanguage(matchedList, undefined, language);
        setVoiceToast(language === "hi" ? `चयनित: ${labelStr}` : `Selected: ${labelStr}`);
        announceToScreenReader(language === "hi" ? `चयनित: ${labelStr}` : `Selected: ${labelStr}`);
      } else {
        setVoiceToast(`${t.modals.onboarding.heard} "${raw}"`);
      }
      return;
    }

    if (currentStep === 3) {
      if (currentTarget === "name") {
        let extracted = raw
          .replace(/^(my name is|i am|i'm|this is|call me|name is|it is|it's|मेरा नाम|मैं|नाम)\s+/i, "")
          .replace(/\s+है$/i, "")
          .replace(/[.,!।]/g, "")
          .trim();
        if (extracted) {
          extracted = extracted
            .split(" ")
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
            .join(" ");
          setUserName(extracted);
          setVoiceToast(
            language === "hi" ? `नाम सहेजा गया: "${extracted}"` : `Name Captured: "${extracted}"`
          );
          announceToScreenReader(
            language === "hi" ? `नाम दर्ज हुआ: ${extracted}` : `Captured Name: ${extracted}`
          );
        }
      } else if (currentTarget === "age") {
        const numMatch = raw.match(/\b(\d{1,3})\b/);
        if (numMatch) {
          setUserAge(numMatch[1]);
          setVoiceToast(
            language === "hi" ? `आयु सहेजी गई: ${numMatch[1]}` : `Age Captured: ${numMatch[1]}`
          );
        } else {
          const parsed = wordToNumber(
            raw.replace(/(years|old|age|i am|i'm|उम्र|आयु|साल|वर्ष)/gi, "").trim()
          );
          if (parsed) {
            setUserAge(String(parsed));
            setVoiceToast(
              language === "hi" ? `आयु सहेजी गई: ${parsed}` : `Age Captured: ${parsed}`
            );
          } else if (lower.includes("teen") || lower.includes("किशोर")) {
            setUserAge("13-19");
            setVoiceToast(language === "hi" ? "आयु: १३-१९ वर्ष" : "Age Captured: Teens");
          } else if (lower.includes("20") || lower.includes("बीस")) {
            setUserAge(language === "hi" ? "20-30" : "20s");
            setVoiceToast(language === "hi" ? "आयु: २०-३०" : "Age Captured: 20s");
          } else if (lower.includes("30") || lower.includes("तीस")) {
            setUserAge(language === "hi" ? "30-40" : "30s");
            setVoiceToast(language === "hi" ? "आयु: ३०-४०" : "Age Captured: 30s");
          } else if (lower.includes("40") || lower.includes("चालीस")) {
            setUserAge(language === "hi" ? "40-50" : "40s");
            setVoiceToast(language === "hi" ? "आयु: ४०-५०" : "Age Captured: 40s");
          } else if (lower.includes("50") || lower.includes("पचास")) {
            setUserAge("50+");
            setVoiceToast(language === "hi" ? "आयु: ५०+" : "Age Captured: 50+");
          } else {
            setUserAge(raw);
            setVoiceToast(
              language === "hi" ? `आयु सहेजी गई: "${raw}"` : `Age Captured: "${raw}"`
            );
          }
        }
      } else if (currentTarget === "gender") {
        if (
          lower.includes("female") ||
          lower.includes("woman") ||
          lower.includes("girl") ||
          lower.includes("she") ||
          lower.includes("महिला") ||
          lower.includes("स्त्री") ||
          lower.includes("लड़की") ||
          lower.includes("औरत")
        ) {
          const val = language === "hi" ? "महिला" : "Female (She/Her)";
          setUserGender(val);
          setVoiceToast(`${t.modals.onboarding.genderLabel}: ${val}`);
        } else if (
          lower.includes("male") ||
          lower.includes("man") ||
          lower.includes("boy") ||
          lower.includes("he") ||
          lower.includes("पुरुष") ||
          lower.includes("लड़का") ||
          lower.includes("आदमी")
        ) {
          const val = language === "hi" ? "पुरुष" : "Male (He/Him)";
          setUserGender(val);
          setVoiceToast(`${t.modals.onboarding.genderLabel}: ${val}`);
        } else if (
          lower.includes("non binary") ||
          lower.includes("non-binary") ||
          lower.includes("they") ||
          lower.includes("गैर-बाइनरी") ||
          lower.includes("अन्य")
        ) {
          const val = language === "hi" ? "गैर-बाइनरी" : "Non-Binary (They/Them)";
          setUserGender(val);
          setVoiceToast(`${t.modals.onboarding.genderLabel}: ${val}`);
        } else if (
          lower.includes("prefer not") ||
          lower.includes("skip") ||
          lower.includes("नहीं बताना") ||
          lower.includes("छोड़ें")
        ) {
          const val = language === "hi" ? "बताना नहीं चाहते" : "Prefer not to say";
          setUserGender(val);
          setVoiceToast(`${t.modals.onboarding.genderLabel}: ${val}`);
        } else {
          setUserGender(raw);
          setVoiceToast(`${t.modals.onboarding.genderLabel}: "${raw}"`);
        }
      } else {
        let parsedName = userNameRef.current || "";
        let parsedAge = userAgeRef.current || "14";
        let parsedGender = userGenderRef.current || (language === "hi" ? "पुरुष" : "Male (He/Him)");

        const ageMatch = raw.match(/(?:i am|i'm|age|aged|उम्र|आयु)?\s*(\d{1,3})\s*(?:years old|yrs old|years|साल|वर्ष)?/i);
        if (ageMatch && ageMatch[1]) {
          parsedAge = ageMatch[1];
        }

        if (
          lower.includes("female") ||
          lower.includes("woman") ||
          lower.includes("she/her") ||
          lower.includes("she her") ||
          lower.includes("महिला") ||
          lower.includes("स्त्री")
        ) {
          parsedGender = language === "hi" ? "महिला" : "Female (She/Her)";
        } else if (
          lower.includes("male") ||
          lower.includes("man") ||
          lower.includes("he/him") ||
          lower.includes("he him") ||
          lower.includes("पुरुष")
        ) {
          parsedGender = language === "hi" ? "पुरुष" : "Male (He/Him)";
        } else if (
          lower.includes("non binary") ||
          lower.includes("non-binary") ||
          lower.includes("they/them") ||
          lower.includes("they them") ||
          lower.includes("गैर-बाइनरी")
        ) {
          parsedGender = language === "hi" ? "गैर-बाइनरी" : "Non-Binary (They/Them)";
        }

        let nameCandidate = raw
          .replace(/(i am|i'm|my name is|call me|name is|मेरा नाम|मैं|नाम)\s+/gi, "")
          .replace(/\s+है/gi, "")
          .replace(/(and\s+|और\s+)?(i am|i'm|age|aged|उम्र|आयु)?\s*\d{1,3}\s*(years old|yrs old|years|साल|वर्ष)?/gi, "")
          .replace(/(and\s+|और\s+)?(female|male|non-binary|non binary|woman|man|she\/her|he\/him|they\/them|महिला|पुरुष|गैर-बाइनरी)/gi, "")
          .replace(/[.,!।]/g, "")
          .trim();

        if (nameCandidate && nameCandidate.length > 1) {
          const formatted = nameCandidate
            .split(" ")
            .slice(0, 3)
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
            .join(" ");
          parsedName = formatted;
        }

        if (parsedName) setUserName(parsedName);
        setUserAge(parsedAge);
        setUserGender(parsedGender);
        setVoiceToast(
          language === "hi"
            ? `प्रोफ़ाइल: ${parsedName || "नाम"} · ${t.common.ageLabel} ${parsedAge} · ${parsedGender}`
            : `Profile: ${parsedName || "Name"} · Age ${parsedAge} · ${parsedGender}`
        );
        announceToScreenReader(
          language === "hi"
            ? `प्रोफ़ाइल अपडेट हुई: नाम ${parsedName}, आयु ${parsedAge}, लिंग ${parsedGender}।`
            : `Updated profile with name ${parsedName}, age ${parsedAge}, and gender ${parsedGender}.`
        );
      }
    }
  };

  const handleNextStep = () => {
    triggerHaptic(40);
    playEarcon("confirm");
    stopSpeaking();

    if (step === 1) {
      setStep(2);
      if (speechGuidanceEnabled) {
        speakText(
          language === "hi"
            ? "चरण २: अपना पसंदीदा संवाद तरीका चुनें। आवाज़, प्रतीक या लेखन।"
            : "Step 2: Choose your preferred input method. Voice, Symbols, or Text.",
          1.0
        );
      }
    } else if (step === 2) {
      setStep(3);
      if (speechGuidanceEnabled) {
        speakText(
          language === "hi"
            ? "चरण ३: अपना नाम, आयु और लिंग बताएँ। आप टाइप कर सकते हैं या माइक बटन दबाकर बोल सकते हैं।"
            : "Step 3: Tell us your name, age, and gender. You can type or tap any mic button to speak.",
          1.0
        );
      }
    } else if (step === 3) {
      const finalName = userName.trim() || t.common.friend;
      setUserName(finalName);
      setStep(4);
      if (speechGuidanceEnabled) {
        speakText(
          language === "hi"
            ? `स्वागत है, ${finalName}! अपनी व्यक्तिगत सुगम्यता सुविधाओं की समीक्षा करें और UNIFY शुरू करें पर टैप करें।`
            : `Welcome, ${finalName}! Review your customized adaptations and tap Launch UNIFY.`,
          1.0
        );
      }
    }
  };

  const handleFinishOnboarding = () => {
    triggerHaptic(60);
    playEarcon("success");
    stopSpeaking();

    const combinedSettings: Partial<AccessibilitySettings> = {};

    selectedCategories.forEach((cat) => {
      const opt = DISABILITY_OPTIONS.find((o) => o.category === cat);
      if (opt?.recommendedSettings) {
        Object.assign(combinedSettings, opt.recommendedSettings);
      }
    });

    if (onboardingContrast) combinedSettings.highContrast = true;
    if (onboardingDyslexicFont) combinedSettings.dyslexicFont = true;
    if (onboardingOverlay !== "none") combinedSettings.colorOverlay = onboardingOverlay;

    const primaryCategory = selectedCategories[0] || "general";
    const labels = formatDisabilityLabelForLanguage(selectedCategories, undefined, language);

    const finalProfile: UserProfile = {
      name: userName.trim() || t.common.friend,
      disabilityCategory: primaryCategory,
      disabilities: selectedCategories,
      disabilityLabel: labels || t.common.personalizedWorkspace,
      onboardingCompleted: true,
      age: userAge.trim() || undefined,
      ageGroup: userAge.trim() || undefined,
      gender: userGender.trim() || undefined,
      pronouns: userGender.trim() || undefined,
      preferredInputMethod: preferredInput,
      needsVoiceAssistance: selectedCategories.includes("visual"),
      audioFeedbackEnabled: selectedCategories.includes("visual"),
      visualVibrationAlerts: selectedCategories.includes("deaf"),
      focusModeEnabled: selectedCategories.includes("cognitive"),
    };

    onComplete(finalProfile, combinedSettings);
  };

  if (!isOpen) return null;

  return (
    <div
      id="onboarding-modal-overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="onboarding-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19343A]/55 p-3 sm:p-5 backdrop-blur-md overflow-y-auto"
    >
      <div
        className={`relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-2xl border bg-[var(--bg-canvas)] p-4 sm:p-7 shadow-2xl transition-all my-auto ${
          onboardingContrast || settings?.highContrast
            ? "border-[var(--accent)] ring-2 ring-[var(--accent)]/40"
            : "border-[var(--border-strong)]"
        }`}
      >
        {/* Progress Bar & Header */}
        <div className="border-b border-[var(--border-subtle)] pb-4">
          <div className="flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] font-extrabold text-sm tabular-nums">
                {step}/4
              </div>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--accent-text)] block tabular-nums">
                  {t.modals.onboarding.stepOf} {step} {t.modals.onboarding.of4}
                </span>
                <h2
                  id="onboarding-title"
                  className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] leading-tight"
                >
                  {step === 1 && t.modals.onboarding.step1Title}
                  {step === 2 && t.modals.onboarding.step2Title}
                  {step === 3 && t.modals.onboarding.step3Title}
                  {step === 4 && t.modals.onboarding.step4Title}
                </h2>
              </div>
            </div>

            {/* Voice Guidance Toggle */}
            <button
              onClick={() => {
                triggerHaptic(20);
                const next = !speechGuidanceEnabled;
                setSpeechGuidanceEnabled(next);
                if (!next) stopSpeaking();
              }}
              title={speechGuidanceEnabled ? t.modals.onboarding.voiceOn : t.modals.onboarding.muted}
              aria-label={speechGuidanceEnabled ? t.modals.onboarding.muted : t.modals.onboarding.voiceOn}
              className="touch-target flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--border-strong)] transition-colors whitespace-normal text-center leading-tight cursor-pointer"
            >
              {speechGuidanceEnabled ? (
                <Volume2 className="h-4 w-4 text-[var(--accent-text)]" />
              ) : (
                <VolumeX className="h-4 w-4 text-[var(--text-muted)]" />
              )}
              <span className="hidden sm:inline">
                {speechGuidanceEnabled ? t.modals.onboarding.voiceOn : t.modals.onboarding.muted}
              </span>
            </button>
          </div>

          {/* Progress track */}
          <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--bg-subtle)]">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-300 rounded-full"
              style={{ width: `${(step / 4) * 100}%` }}
            />
          </div>
        </div>

        {/* Global Voice Toast Notification */}
        {voiceToast && (
          <div className="mt-3 flex items-center justify-between rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-3 py-2 text-xs font-bold text-[var(--accent-text)]">
            <span>{voiceToast}</span>
            <Check className="h-4 w-4 shrink-0" />
          </div>
        )}

        {/* ================= STEP 1: MULTI-SELECT ACCESSIBILITY NEEDS ================= */}
        {step === 1 && (
          <div className="mt-4 flex flex-col gap-3.5">
            <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
              {t.modals.onboarding.step1Desc}
            </p>

            {/* Voice Mic Input */}
            <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-3">
              <div className="flex items-center justify-between gap-3">
                <div className="text-left flex-1">
                  <p className="text-xs sm:text-sm font-bold text-[var(--accent-text)]">
                    {t.modals.onboarding.voiceSelection}
                  </p>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {t.modals.onboarding.voiceSelectionHint}
                  </p>
                </div>

                <button
                  id="onboarding-stt-mic-btn"
                  onClick={() => {
                    if (isListening && listeningTarget === "category") stopListeningVoice();
                    else startListeningVoice("category");
                  }}
                  aria-label={t.modals.onboarding.voiceSelection}
                  className={`touch-target flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl transition-all cursor-pointer ${
                    isListening && listeningTarget === "category"
                      ? "bg-[var(--danger)] text-white motion-safe-only animate-pulse ring-4 ring-[var(--danger)]/35"
                      : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                  }`}
                >
                  <Mic className="h-5 w-5" />
                </button>
              </div>

              {spokenTranscript && listeningTarget === "category" && (
                <div className="mt-2 rounded-lg bg-[var(--bg-card)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] border border-[var(--border-subtle)] text-left">
                  {t.modals.onboarding.heard}{" "}
                  <span className="text-[var(--accent-text)]">&ldquo;{spokenTranscript}&rdquo;</span>
                </div>
              )}
            </div>

            {/* Options List */}
            <div className="space-y-2 max-h-[36dvh] overflow-y-auto pr-1">
              {DISABILITY_OPTIONS.map((opt) => {
                const Icon = opt.icon;
                const isSelected = selectedCategories.includes(opt.category);
                return (
                  <button
                    key={opt.category}
                    id={`disability-opt-${opt.category}`}
                    onClick={() => toggleCategory(opt.category)}
                    aria-pressed={isSelected}
                    className={`touch-target flex w-full items-center justify-between gap-3 rounded-xl border p-3 text-left transition-all cursor-pointer ${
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
                        <div className="flex items-center gap-2 flex-wrap">
                          <h3 className="text-sm font-bold text-[var(--text-primary)]">
                            {language === "hi" ? opt.labelHi : opt.label}
                          </h3>
                          <span className="text-[11px] font-semibold text-[var(--accent-text)]">
                            · {language === "hi" ? opt.badgeHi : opt.badge}
                          </span>
                        </div>
                        <p className="text-[11px] font-medium text-[var(--text-secondary)] line-clamp-1 mt-0.5">
                          {language === "hi" ? opt.sublabelHi : opt.sublabel}
                        </p>
                      </div>
                    </div>

                    <div className="shrink-0 pl-2">
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-md border transition-colors ${
                          isSelected
                            ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                            : "border-[var(--border-strong)] bg-transparent"
                        }`}
                      >
                        {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Step 1 Next Button */}
            <button
              id="onboarding-step1-next-btn"
              onClick={handleNextStep}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 px-5 text-sm sm:text-base font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-normal text-center leading-tight"
            >
              <span className="tabular-nums">
                {t.modals.onboarding.nextInteractionPrefix}
                {selectedCategories.length} {t.modals.onboarding.nextInteractionSuffix}
              </span>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </button>
          </div>
        )}

        {/* ================= STEP 2: PREFERRED INPUT METHOD ================= */}
        {step === 2 && (
          <div className="mt-4 flex flex-col gap-4">
            <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
              {t.modals.onboarding.step2Desc}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: "voice" as const,
                  title: language === "hi" ? "आवाज़-प्रधान" : "Voice-First",
                  desc:
                    language === "hi"
                      ? "बिना हाथ लगाए आवाज़ कमांड और ऑडियो विवरण"
                      : "Hands-free speech commands & audio narration",
                  icon: Mic,
                },
                {
                  id: "symbol" as const,
                  title: language === "hi" ? "प्रतीक और संकेत" : "Symbols & Signs",
                  desc:
                    language === "hi"
                      ? "एक-टैप दृश्य कार्ड और कैमरा संकेत अनुवादक"
                      : "One-tap visual cards & camera sign translator",
                  icon: Hand,
                },
                {
                  id: "text" as const,
                  title: language === "hi" ? "लेखन और टाइपिंग" : "Text & Typing",
                  desc:
                    language === "hi"
                      ? "स्पष्ट टाइपिंग और लाइव लेखन कैप्शन"
                      : "High-contrast typing & live text transcripts",
                  icon: Keyboard,
                },
              ].map((method) => {
                const MethodIcon = method.icon;
                const isActive = preferredInput === method.id;
                return (
                  <button
                    key={method.id}
                    onClick={() => {
                      triggerHaptic(25);
                      setPreferredInput(method.id);
                      playEarcon("tap");
                    }}
                    className={`touch-target flex flex-col items-start justify-between rounded-xl border p-4 text-left transition-all cursor-pointer ${
                      isActive
                        ? "border-[var(--accent-border)] bg-[var(--accent-surface)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--border-strong)]"
                    }`}
                  >
                    <div>
                      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--bg-subtle)] text-[var(--accent-text)] mb-2.5">
                        <MethodIcon className="h-4 w-4" />
                      </div>
                      <h3 className="text-sm font-bold text-[var(--text-primary)]">
                        {method.title}
                      </h3>
                      <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-1">
                        {method.desc}
                      </p>
                    </div>
                    <div className="mt-3 flex w-full justify-end">
                      <div
                        className={`flex h-5 w-5 items-center justify-center rounded-full border ${
                          isActive
                            ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                            : "border-[var(--border-strong)]"
                        }`}
                      >
                        {isActive && <Check className="h-3 w-3 stroke-[3]" />}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
              <div className="flex items-center gap-2.5">
                <Sliders className="h-5 w-5 text-[var(--accent-text)] shrink-0" />
                <div>
                  <h4 className="text-xs font-bold text-[var(--text-primary)]">
                    {t.modals.onboarding.accessibleAllModes}
                  </h4>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)]">
                    {t.modals.onboarding.accessibleAllModesDesc}
                  </p>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  triggerHaptic(20);
                  setStep(1);
                }}
                className="touch-target flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                <span>{t.common.back}</span>
              </button>

              <button
                id="onboarding-step2-next-btn"
                onClick={handleNextStep}
                className="touch-target flex flex-1 items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 px-5 text-sm sm:text-base font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-normal text-center leading-tight"
              >
                <span>{t.modals.onboarding.nextProfileInfo}</span>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 3: PROFILE CREATION ================= */}
        {step === 3 && (
          <div className="mt-4 flex flex-col gap-3.5">
            {/* Smart Speak-All Voice Card */}
            <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-3.5 text-left">
              <div className="flex items-center justify-between gap-2">
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="flex h-6 w-6 items-center justify-center rounded-lg bg-[var(--accent)] text-[var(--accent-fg)]">
                      <Mic className="h-3.5 w-3.5" />
                    </span>
                    <h3 className="text-xs sm:text-sm font-bold text-[var(--text-primary)]">
                      {t.modals.onboarding.speakFillProfile}
                    </h3>
                  </div>
                  <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-1">
                    {t.modals.onboarding.speakFillExample}
                  </p>
                </div>

                <button
                  id="profile-master-mic-btn"
                  onClick={() => {
                    if (isListening && listeningTarget === "all") stopListeningVoice();
                    else startListeningVoice("all");
                  }}
                  aria-label={t.modals.onboarding.speakFillProfile}
                  className={`touch-target flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl transition-all cursor-pointer ${
                    isListening && listeningTarget === "all"
                      ? "bg-[var(--danger)] text-white motion-safe-only animate-pulse ring-4 ring-[var(--danger)]/35"
                      : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                  }`}
                >
                  <Mic className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
              </div>

              {isListening && listeningTarget === "all" && (
                <div className="mt-2.5 flex items-center gap-2 rounded-lg bg-[var(--bg-card)] p-2 text-xs font-bold text-[var(--danger-text)] border border-[var(--danger-border)]">
                  <span className="inline-block h-2 w-2 rounded-full bg-[var(--danger)] motion-safe-only animate-ping" />
                  <span>{t.modals.onboarding.listeningProfile}</span>
                </div>
              )}
            </div>

            {/* Field 1: Name Input */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="onboarding-name-input"
                  className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5"
                >
                  <User className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  <span>{t.modals.onboarding.nameLabel}</span>
                </label>
                <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                  {t.modals.onboarding.required}
                </span>
              </div>

              <div className="relative flex items-center gap-2">
                <input
                  id="onboarding-name-input"
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && userName.trim()) {
                      handleNextStep();
                    }
                  }}
                  placeholder={t.modals.onboarding.namePlaceholder}
                  className="touch-target w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
                />

                <button
                  id="name-field-mic-btn"
                  onClick={() => {
                    if (isListening && listeningTarget === "name") stopListeningVoice();
                    else startListeningVoice("name");
                  }}
                  title={t.modals.onboarding.nameLabel}
                  aria-label={t.modals.onboarding.nameLabel}
                  className={`touch-target flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    isListening && listeningTarget === "name"
                      ? "bg-[var(--danger)] text-white border-[var(--danger)] motion-safe-only animate-pulse"
                      : "bg-[var(--accent-surface)] text-[var(--accent-text)] border-[var(--accent-border)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
              </div>

              {isListening && listeningTarget === "name" && (
                <p className="text-[11px] font-bold text-[var(--danger-text)] mt-1.5">
                  {t.modals.onboarding.listeningName}
                </p>
              )}
            </div>

            {/* Field 2: Age Input */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="onboarding-age-input"
                  className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5"
                >
                  <Calendar className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  <span>{t.modals.onboarding.ageLabel}</span>
                </label>
                <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                  {t.modals.onboarding.speakOrTap}
                </span>
              </div>

              <div className="relative flex items-center gap-2">
                <input
                  id="onboarding-age-input"
                  type="text"
                  value={userAge}
                  onChange={(e) => setUserAge(e.target.value)}
                  placeholder={t.modals.onboarding.agePlaceholder}
                  className="touch-target w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
                />

                <button
                  id="age-field-mic-btn"
                  onClick={() => {
                    if (isListening && listeningTarget === "age") stopListeningVoice();
                    else startListeningVoice("age");
                  }}
                  title={t.modals.onboarding.ageLabel}
                  aria-label={t.modals.onboarding.ageLabel}
                  className={`touch-target flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    isListening && listeningTarget === "age"
                      ? "bg-[var(--danger)] text-white border-[var(--danger)] motion-safe-only animate-pulse"
                      : "bg-[var(--accent-surface)] text-[var(--accent-text)] border-[var(--accent-border)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Age Chips */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {ageChips.map((chip) => (
                  <button
                    key={chip}
                    onClick={() => {
                      triggerHaptic(15);
                      setUserAge(chip);
                      playEarcon("tap");
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                      userAge === chip
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Field 3: Gender / Pronouns Input */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5">
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="onboarding-gender-input"
                  className="text-xs font-bold uppercase tracking-wider text-[var(--text-primary)] flex items-center gap-1.5"
                >
                  <Users className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  <span>{t.modals.onboarding.genderLabel}</span>
                </label>
                <span className="text-[10px] font-semibold text-[var(--text-muted)]">
                  {t.modals.onboarding.speakOrTap}
                </span>
              </div>

              <div className="relative flex items-center gap-2">
                <input
                  id="onboarding-gender-input"
                  type="text"
                  value={userGender}
                  onChange={(e) => setUserGender(e.target.value)}
                  placeholder={t.modals.onboarding.genderPlaceholder}
                  className="touch-target w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3.5 py-2.5 text-sm font-semibold text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
                />

                <button
                  id="gender-field-mic-btn"
                  onClick={() => {
                    if (isListening && listeningTarget === "gender") stopListeningVoice();
                    else startListeningVoice("gender");
                  }}
                  title={t.modals.onboarding.genderLabel}
                  aria-label={t.modals.onboarding.genderLabel}
                  className={`touch-target flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                    isListening && listeningTarget === "gender"
                      ? "bg-[var(--danger)] text-white border-[var(--danger)] motion-safe-only animate-pulse"
                      : "bg-[var(--accent-surface)] text-[var(--accent-text)] border-[var(--accent-border)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
                  }`}
                >
                  <Mic className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Gender Chips */}
              <div className="flex flex-wrap gap-1.5 mt-2">
                {genderChips.map((chip) => (
                  <button
                    key={chip}
                    onClick={() => {
                      triggerHaptic(15);
                      setUserGender(chip);
                      playEarcon("tap");
                    }}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-bold transition-colors cursor-pointer ${
                      userGender === chip
                        ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>

            {/* Step 3 Navigation */}
            <div className="flex items-center gap-2 pt-2">
              <button
                onClick={() => {
                  triggerHaptic(20);
                  setStep(2);
                }}
                className="touch-target flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-3 text-xs font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4 mr-1" />
                <span>{t.common.back}</span>
              </button>

              <button
                id="onboarding-step3-next-btn"
                disabled={!userName.trim()}
                onClick={handleNextStep}
                className={`touch-target flex flex-1 items-center justify-center gap-2 rounded-xl py-3.5 px-5 text-sm sm:text-base font-extrabold transition-colors whitespace-normal text-center leading-tight ${
                  userName.trim()
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] cursor-pointer"
                    : "bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-not-allowed border border-[var(--border-subtle)]"
                }`}
              >
                <span>{t.modals.onboarding.confirmReview}</span>
                <ArrowRight className="h-5 w-5 shrink-0" />
              </button>
            </div>
          </div>
        )}

        {/* ================= STEP 4: ADAPTIVE WORKSPACE SUMMARY ================= */}
        {step === 4 && (
          <div className="mt-4 flex flex-col gap-3.5">
            <div className="rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-4 text-center">
              <div className="mx-auto flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] mb-2">
                <Sparkles className="h-5 w-5" />
              </div>
              <h3 className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)]">
                {t.modals.onboarding.welcomeUser} {userName || t.common.friend}
              </h3>
              {(userAge || userGender) && (
                <p className="text-xs font-semibold text-[var(--accent-text)] mt-1 tabular-nums">
                  {[userAge ? `${t.common.ageLabel}: ${userAge}` : "", userGender].filter(Boolean).join(" · ")}
                </p>
              )}
              <p className="text-xs font-medium text-[var(--text-secondary)] mt-1.5">
                {t.modals.onboarding.personalizedFor}{" "}
                <strong className="text-[var(--accent-text)]">
                  {formatDisabilityLabelForLanguage(selectedCategories, undefined, language)}
                </strong>
              </p>
            </div>

            {/* List of active adaptations */}
            <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 space-y-2">
              <h4 className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t.modals.onboarding.activeAccommodations}
              </h4>

              {selectedCategories.includes("visual") && (
                <div className="flex items-start gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                  <span>
                    {language === "hi"
                      ? 'आवाज़-प्रधान संचालन और "मेरी स्क्रीन का विवरण" ऑडियो कमांड'
                      : 'Voice-first navigation & "Describe My Screen" audio commands'}
                  </span>
                </div>
              )}

              {selectedCategories.includes("deaf") && (
                <div className="flex items-start gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                  <span>
                    {language === "hi"
                      ? "लाइव स्क्रॉलिंग कैप्शन और स्क्रीन फ़्लैश सूचनाएँ"
                      : "Live scrolling captions & visual screen flash notifications"}
                  </span>
                </div>
              )}

              {selectedCategories.includes("dyslexia") && (
                <div className="flex items-start gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                  <span>
                    {language === "hi"
                      ? "पूरे ऐप में डिस्लेक्सिया-अनुकूल फ़ॉन्ट और पठन रंग फ़िल्टर"
                      : "App-wide Atkinson/Lexend dyslexia font & reading tint overlays"}
                  </span>
                </div>
              )}

              {selectedCategories.includes("motor") && (
                <div className="flex items-start gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                  <span>
                    {language === "hi"
                      ? "अति-विशाल ५६px स्पर्श बटन और आसान एक-टैप विकल्प"
                      : "Extra-large 56px touch targets & single-tap gesture alternatives"}
                  </span>
                </div>
              )}

              {selectedCategories.includes("cognitive") && (
                <div className="flex items-start gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                  <span>
                    {language === "hi"
                      ? "गैर-जरूरी तत्व छिपाने के लिए फ़ोकस मोड सक्रिय"
                      : "Focus Mode activated to hide non-essential elements"}
                  </span>
                </div>
              )}

              {selectedCategories.includes("general") && (
                <div className="flex items-start gap-2 text-xs font-semibold text-[var(--text-primary)]">
                  <CheckCircle2 className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                  <span>
                    {language === "hi"
                      ? "पूर्ण सुगम्यता उपकरण (ट्रैकर, कैप्शन, एआई आवाज़, रीडर)"
                      : "Full-featured accessibility tools (Tracker, Captions, AI Voice, Reader)"}
                  </span>
                </div>
              )}
            </div>

            {/* Quick Dyslexia Overlay & Contrast Toggles */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  {t.modals.onboarding.highContrast}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={onboardingContrast}
                  aria-label={t.modals.onboarding.highContrast}
                  onClick={() => {
                    triggerHaptic(20);
                    setOnboardingContrast(!onboardingContrast);
                  }}
                  className={`touch-target relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors cursor-pointer ${
                    onboardingContrast
                      ? "border-[var(--accent)] bg-[var(--accent)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full transition-transform ${
                      onboardingContrast
                        ? "translate-x-5 bg-[var(--accent-fg)]"
                        : "translate-x-0 bg-[var(--text-secondary)]"
                    }`}
                  />
                </button>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3">
                <span className="text-xs font-bold text-[var(--text-primary)]">
                  {t.modals.onboarding.dyslexiaFont}
                </span>
                <button
                  type="button"
                  role="switch"
                  aria-checked={onboardingDyslexicFont}
                  aria-label={t.modals.onboarding.dyslexiaFont}
                  onClick={() => {
                    triggerHaptic(20);
                    setOnboardingDyslexicFont(!onboardingDyslexicFont);
                  }}
                  className={`touch-target relative inline-flex h-7 w-12 shrink-0 items-center rounded-full border p-0.5 transition-colors cursor-pointer ${
                    onboardingDyslexicFont
                      ? "border-[var(--accent)] bg-[var(--accent)]"
                      : "border-[var(--border-strong)] bg-[var(--bg-subtle)]"
                  }`}
                >
                  <span
                    className={`h-5 w-5 rounded-full transition-transform ${
                      onboardingDyslexicFont
                        ? "translate-x-5 bg-[var(--accent-fg)]"
                        : "translate-x-0 bg-[var(--text-secondary)]"
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Launch App Button */}
            <button
              id="onboarding-enter-app-btn"
              onClick={handleFinishOnboarding}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3.5 px-5 text-base font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-normal text-center leading-tight"
            >
              <span>{t.modals.onboarding.launchBtn}</span>
              <ArrowRight className="h-5 w-5 shrink-0" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
