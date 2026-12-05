import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { AccessibilitySettings, SignDetectionResult } from "../types";
import {
  ISL_CATEGORIES,
  ISL_LEARNING_LIBRARY,
  ISL_QUICK_PHRASES,
  ISL_CAMERA_STARTER_VOCAB_IDS,
  ISLRTC_OFFICIAL_LINKS,
  ISLCategoryId,
  ISLSignEntry,
  ISLQuickPhraseItem,
  searchISLLibraryByText,
  ISLTextSearchResult,
} from "../data/islData";
import { analyzeSignLiveFrame, analyzeRecordedSignVideo } from "../services/geminiService";
import {
  speakText,
  stopSpeaking,
  triggerHaptic,
  triggerVisualAlert,
  playEarcon,
  announceToScreenReader,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import {
  Hand,
  Camera,
  CameraOff,
  Video,
  Scan,
  Volume2,
  Search,
  RotateCcw,
  ExternalLink,
  AlertCircle,
  BookOpen,
  MessageSquare,
  Languages,
  Sparkles,
  CheckCircle2,
  Info,
  RefreshCw,
  Trash2,
} from "lucide-react";

interface IndianSignLanguageModeProps {
  settings: AccessibilitySettings;
}

type ISLSectionTab = "sign-to-text" | "library" | "text-to-sign" | "quick-comm";

interface RecognizedEntry {
  id: string;
  phraseText: string;
  confidence: number;
  detectedGesture?: string;
  timestamp: string;
}

interface ISLEmbeddedVideoProps {
  youtubeId: string;
  title: string;
  replayLabel: string;
  loadingLabel: string;
  externalLabel: string;
  attributionText: string;
}

const ISLEmbeddedVideo: React.FC<ISLEmbeddedVideoProps> = ({
  youtubeId,
  title,
  replayLabel,
  loadingLabel,
  externalLabel,
  attributionText,
}) => {
  const [replayNonce, setReplayNonce] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setIsLoaded(false);
    setReplayNonce(0);
  }, [youtubeId]);

  const autoplayParam = replayNonce > 0 ? "&autoplay=1" : "";
  const embedSrc = `https://www.youtube-nocookie.com/embed/${youtubeId}?rel=0&modestbranding=1${autoplayParam}`;
  const watchUrl = `https://www.youtube.com/watch?v=${youtubeId}`;

  return (
    <div className="flex flex-col gap-2.5">
      <div className="relative w-full aspect-video overflow-hidden rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)]">
        {!isLoaded && (
          <div
            role="status"
            aria-live="polite"
            className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-secondary)] px-4 text-center"
          >
            <RefreshCw className="h-5 w-5 animate-spin text-[var(--accent-text)] motion-safe-only" aria-hidden="true" />
            <span>{loadingLabel}</span>
          </div>
        )}
        <iframe
          key={`${youtubeId}-${replayNonce}`}
          src={embedSrc}
          title={title}
          onLoad={() => setIsLoaded(true)}
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          className="h-full w-full border-0"
        />
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[11px] font-medium text-[var(--text-muted)]">
          {attributionText}
        </p>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              triggerHaptic(20);
              setIsLoaded(false);
              setReplayNonce((n) => n + 1);
            }}
            className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-3.5 py-2 text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-nowrap"
          >
            <RotateCcw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{replayLabel}</span>
          </button>

          <a
            href={watchUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors whitespace-nowrap"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{externalLabel}</span>
          </a>
        </div>
      </div>
    </div>
  );
};

export const IndianSignLanguageMode: React.FC<IndianSignLanguageModeProps> = ({ settings }) => {
  const { language } = useLanguage();
  const isHi = language === "hi";

  const copy = useMemo(
    () => ({
      eyebrow: isHi ? "भारतीय सांकेतिक भाषा (ISL)" : "Indian Sign Language (ISL)",
      title: isHi ? "भारतीय सांकेतिक भाषा केंद्र" : "Indian Sign Language Studio",
      subtitle: isHi
        ? "कैमरा संकेत पहचान, आईएसएलआरटीसी सत्यापित लर्निंग लाइब्रेरी, पाठ से संकेत खोज और त्वरित संवाद।"
        : "Camera sign recognition, ISLRTC-verified learning library, text-to-sign lookup, and quick everyday communication.",
      tabs: {
        signToText: isHi ? "संकेत से पाठ" : "Sign-to-Text",
        library: isHi ? "लर्निंग लाइब्रेरी" : "Learning Library",
        textToSign: isHi ? "पाठ से संकेत" : "Text-to-Sign",
        quickComm: isHi ? "त्वरित संवाद" : "Quick Phrases",
      },
      video: {
        replay: isHi ? "पुनः चलाएँ" : "Replay",
        loading: isHi ? "आईएसएलआरटीसी वीडियो लोड हो रहा है..." : "Loading ISLRTC demonstration video...",
        external: isHi ? "YouTube पर खोलें" : "Open on YouTube",
        attribution: isHi
          ? "स्रोत: भारतीय सांकेतिक भाषा अनुसंधान एवं प्रशिक्षण केंद्र (ISLRTC)"
          : "Source: Indian Sign Language Research and Training Centre (ISLRTC)",
      },
      camera: {
        title: isHi ? "कैमरा संकेत पहचान (सीमित प्रारंभिक शब्दावली)" : "Sign-to-Text Camera Recognition",
        scopeNote: isHi
          ? "महत्वपूर्ण: यह मॉड्यूल केवल नीचे सूचीबद्ध सीमित प्रारंभिक आईएसएल शब्दावली को पहचानने का प्रयास करता है। यह पूर्ण आईएसएल वार्तालाप अनुवादक नहीं है।"
          : "Scope notice: This recognizes only the limited starter ISL vocabulary listed below—it does not translate full ISL conversations.",
        start: isHi ? "कैमरा शुरू करें" : "Start Camera",
        stop: isHi ? "कैमरा बंद करें" : "Stop Camera",
        retry: isHi ? "पुनः प्रयास करें" : "Retry",
        scanFrame: isHi ? "अभी जाँचें" : "Scan Frame",
        recordMotion: isHi ? "गति संकेत रिकॉर्ड करें (2.5s)" : "Record Motion (2.5s)",
        recording: isHi ? "रिकॉर्ड हो रहा है..." : "Recording...",
        analyzing: isHi ? "आईएसएल संकेत जाँचा जा रहा है..." : "Analyzing ISL sign...",
        liveReady: isHi ? "कैमरा सक्रिय · प्रारंभिक शब्दावली" : "Camera Active · Starter ISL Mode",
        cameraOffTitle: isHi ? "कैमरा बंद है" : "Camera preview is off",
        cameraOffHint: isHi
          ? "अनुमति देने और लाइव आईएसएल संकेत पहचान शुरू करने के लिए 'कैमरा शुरू करें' चुनें।"
          : "Select Start Camera to grant camera permission and recognize supported starter ISL signs.",
        permissionDenied: isHi
          ? "कैमरा अनुमति अस्वीकृत हुई या इस डिवाइस पर कैमरा उपलब्ध नहीं है। ब्राउज़र की कैमरा अनुमति जाँचें और पुनः प्रयास करें।"
          : "Camera permission was denied or no camera hardware was found. Check browser permissions and tap Retry.",
        browserUnsupported: isHi
          ? "यह ब्राउज़र कैमरा एक्सेस का समर्थन नहीं करता है।"
          : "Camera capture is not supported in this browser.",
        autoSpeak: isHi ? "पहचाना गया शब्द बोलें" : "Speak recognized sign",
        confidence: isHi ? "विश्वास स्तर" : "Confidence",
        unsupportedMsg: isHi
          ? "कोई समर्थित प्रारंभिक आईएसएल संकेत स्पष्ट रूप से नहीं पहचाना गया। कृपया फिर से प्रयास करें या नीचे समर्थित शब्दावली देखें।"
          : "No supported starter ISL sign was clearly matched. Please retry or check the supported vocabulary below.",
        vocabHeading: isHi ? "समर्थित प्रारंभिक आईएसएल शब्दावली" : "Supported Starter ISL Vocabulary",
        recentHeading: isHi ? "पहचाने गए संकेत" : "Recognized Signs",
        clearLog: isHi ? "साफ़ करें" : "Clear",
        speak: isHi ? "बोलें" : "Speak",
      },
      library: {
        title: isHi ? "आईएसएल लर्निंग लाइब्रेरी" : "ISL Learning Library",
        subtitle: isHi
          ? "वर्णमाला, संख्याएँ, अभिवादन, परिवार, भावनाएँ, प्रश्न और आपातकाल के लिए सत्यापित आईएसएलआरटीसी वीडियो।"
          : "Verified ISLRTC demonstrations organized across 9 essential categories.",
        searchPlaceholder: isHi
          ? "अंग्रेज़ी या हिंदी में संकेत खोजें..."
          : "Search ISL signs in English or Hindi...",
        allCategories: isHi ? "सभी श्रेणियाँ" : "All Categories",
        empty: isHi
          ? "आपकी खोज से मेल खाने वाला कोई आईएसएल संकेत नहीं मिला।"
          : "No ISL signs matched your current search and category filter.",
        resetFilter: isHi ? "फ़िल्टर रीसेट करें" : "Reset Filters",
        englishMeaning: isHi ? "अंग्रेज़ी अर्थ" : "English Meaning",
        hindiMeaning: isHi ? "हिंदी अर्थ" : "Hindi Meaning",
        explanation: isHi ? "व्याख्या और उपयोग" : "Explanation & ISL Notes",
        relatedSigns: isHi ? "संबंधित संकेत" : "Related Signs",
        watchDemo: isHi ? "वीडियो देखें" : "Watch Demo",
      },
      textToSign: {
        title: isHi ? "पाठ से आईएसएल संकेत खोजें" : "Text-to-Sign Reference Lookup",
        grammarBanner: isHi
          ? "व्याकरण सूचना: भारतीय सांकेतिक भाषा (ISL) का अपना स्वतंत्र व्याकरण और शब्द क्रम होता है। यह टूल सत्यापित आईएसएलआरटीसी संकेतों की खोज करता है। जब पूरा वाक्य सत्यापित न हो, तो परिणाम केवल व्यक्तिगत शब्द संदर्भ के रूप में दिखाए जाते हैं — सही आईएसएल वाक्य के रूप में नहीं।"
          : "ISL Grammar Notice: Indian Sign Language has its own distinct grammar and word order. Full phrase matches appear only when a verified ISLRTC phrase demonstration exists; otherwise, results are clearly labeled as individual word sign references rather than a complete ISL sentence.",
        inputLabel: isHi ? "अंग्रेज़ी या हिंदी पाठ लिखें" : "Enter English or Hindi text",
        placeholder: isHi
          ? "जैसे: Thank you, What is your name, शौचालय कहाँ है, मदद..."
          : "e.g., Thank you, What is your name, where is washroom, नमस्ते...",
        submitBtn: isHi ? "संकेत खोजें" : "Translate / Find Signs",
        examplesLabel: isHi ? "उदाहरण आज़माएँ:" : "Try examples:",
        examples: [
          "Thank you",
          "What is your name?",
          "Where is the washroom?",
          "नमस्ते",
          "मुझे मदद चाहिए",
        ],
        verifiedPhraseHeading: isHi
          ? "सत्यापित वाक्यांश प्रदर्शन"
          : "Verified Phrase Demonstration",
        individualHeading: isHi
          ? "व्यक्तिगत संकेत संदर्भ (शब्द-आधारित खोज — पूर्ण आईएसएल वाक्य व्याकरण नहीं)"
          : "Individual Sign References (Word Lookup — Not a Validated ISL Sentence)",
        unsupportedHeading: isHi ? "असमर्थित शब्द / वाक्यांश" : "Unsupported Words / Phrases",
        unsupportedBody: isHi
          ? "निम्नलिखित शब्दों के लिए हमारी स्थानीय सत्यापित सूची में कोई सीधा प्रदर्शन उपलब्ध नहीं है। अधिक शब्दों के लिए आधिकारिक आईएसएलआरटीसी शब्दकोश देखें:"
          : "No verified demonstration is available in our local library for these terms. Check the official ISLRTC Dictionary for additional terms:",
        emptyPrompt: isHi
          ? "सत्यापित आईएसएलआरटीसी संकेत खोजने के लिए ऊपर अंग्रेज़ी या हिंदी पाठ लिखें।"
          : "Enter English or Hindi text above to look up verified ISLRTC demonstrations.",
        noMatchAtAll: isHi
          ? "इस पाठ के लिए कोई सत्यापित आईएसएल संकेत नहीं मिला। कृपया सरल शब्द आज़माएँ या आधिकारिक आईएसएलआरटीसी शब्दकोश देखें।"
          : "No verified ISL sign matched your text. Try simpler keywords or search the official ISLRTC Dictionary.",
      },
      quickComm: {
        title: isHi ? "त्वरित संवाद वाक्यांश" : "Quick Everyday Communication",
        subtitle: isHi
          ? "दैनिक आवश्यकताओं और सहायता के लिए त्वरित वाक्यांश। बोलकर सुनने या सत्यापित आईएसएल वीडियो देखने के लिए टैप करें।"
          : "Fast access to 12 essential everyday phrases with speech output and verified ISLRTC sign demonstrations.",
        searchPlaceholder: isHi ? "त्वरित वाक्यांश खोजें..." : "Search quick phrases...",
        exactBadge: isHi ? "सत्यापित वाक्यांश" : "Verified Sign",
        componentBadge: isHi ? "आईएसएल शब्द संदर्भ" : "ISLRTC Component Ref",
        companionBtn: isHi ? "संबंधित संकेत देखें" : "View Companion Sign",
        empty: isHi ? "कोई मेल खाने वाला वाक्यांश नहीं मिला।" : "No matching quick phrases found.",
      },
      footer: {
        heading: isHi
          ? "आधिकारिक भारतीय सांकेतिक भाषा संसाधन एवं आभार"
          : "Official ISL Resources & Attribution",
        desc: isHi
          ? "प्रदर्शित सभी भारतीय सांकेतिक भाषा वीडियो और शैक्षिक मॉड्यूल भारतीय सांकेतिक भाषा अनुसंधान एवं प्रशिक्षण केंद्र (ISLRTC), दिव्यांगजन सशक्तिकरण विभाग, भारत सरकार के आधिकारिक सार्वजनिक संसाधनों से जुड़े हैं।"
          : "All ISL sign demonstrations and learning modules link to or embed official public educational videos published by the Indian Sign Language Research and Training Centre (ISLRTC), DEPwD, Government of India.",
        website: isHi ? "ISLRTC आधिकारिक वेबसाइट" : "ISLRTC Official Website",
        dictionary: isHi ? "ISLRTC शब्दकोश पोर्टल" : "Official ISL Dictionary",
        youtube: isHi ? "ISLRTC YouTube चैनल" : "ISLRTC YouTube",
      },
    }),
    [isHi]
  );

  const [activeTab, setActiveTab] = useState<ISLSectionTab>("library");

  // --- Section A: Sign-to-Text Camera State ---
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [modelError, setModelError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [latestResult, setLatestResult] = useState<SignDetectionResult | null>(null);
  const [recognizedHistory, setRecognizedHistory] = useState<RecognizedEntry[]>([]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inFlightRef = useRef<boolean>(false);
  const lastMatchRef = useRef<{ key: string; time: number }>({ key: "", time: 0 });
  const isMountedRef = useRef<boolean>(true);

  // --- Section B: Learning Library State ---
  const [libraryQuery, setLibraryQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<"all" | ISLCategoryId>("all");
  const [activeSign, setActiveSign] = useState<ISLSignEntry>(ISL_LEARNING_LIBRARY[0]);

  // --- Section C: Text-to-Sign State ---
  const [textQuery, setTextQuery] = useState("");
  const [textSearchResult, setTextSearchResult] = useState<ISLTextSearchResult | null>(null);
  const [selectedTextSignId, setSelectedTextSignId] = useState<string | null>(null);

  // --- Section D: Quick Communication State ---
  const [quickQuery, setQuickQuery] = useState("");
  const [activeQuickPhrase, setActiveQuickPhrase] = useState<ISLQuickPhraseItem>(
    ISL_QUICK_PHRASES[0]
  );

  const stopCamera = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((tr) => tr.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    inFlightRef.current = false;
    setIsCameraActive(false);
    setIsRecordingClip(false);
    setIsAnalyzing(false);
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopCamera();
      stopSpeaking();
    };
  }, [stopCamera]);

  useEffect(() => {
    if (activeTab !== "sign-to-text" && isCameraActive) {
      stopCamera();
    }
  }, [activeTab, isCameraActive, stopCamera]);

  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [isCameraActive]);

  const captureFrameBase64 = useCallback((): string | null => {
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas || video.readyState < 2 || !video.videoWidth || !video.videoHeight) {
      return null;
    }
    const targetWidth = Math.min(640, video.videoWidth);
    const scale = targetWidth / video.videoWidth;
    canvas.width = targetWidth;
    canvas.height = Math.round(video.videoHeight * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    return canvas.toDataURL("image/jpeg", 0.78);
  }, []);

  const recordMatch = useCallback(
    (result: SignDetectionResult) => {
      if (!result.matched || !result.phraseText) return;
      const now = Date.now();
      const key = result.phraseId || result.phraseText;
      if (lastMatchRef.current.key === key && now - lastMatchRef.current.time < 4000) {
        return;
      }
      lastMatchRef.current = { key, time: now };
      playEarcon("confirm");
      triggerVisualAlert(600);
      announceToScreenReader(result.phraseText, "polite");
      if (autoSpeak) {
        speakText(result.phraseText, settings.speechSpeed || 1.0);
      }
      setRecognizedHistory((prev) => [
        {
          id: `isl-rec-${now}`,
          phraseText: result.phraseText!,
          confidence: result.confidence || 0,
          detectedGesture: result.detectedGesture,
          timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        },
        ...prev.slice(0, 11),
      ]);
    },
    [autoSpeak, settings.speechSpeed]
  );

  const runLiveAnalysis = useCallback(async () => {
    if (inFlightRef.current || isRecordingClip || !streamRef.current) return;
    const frame = captureFrameBase64();
    if (!frame) return;

    inFlightRef.current = true;
    setIsAnalyzing(true);
    try {
      const res = await analyzeSignLiveFrame(frame, undefined, settings.gestureSensitivity);
      if (!isMountedRef.current) return;
      setModelError(null);
      setLatestResult(res);
      if (res.matched) {
        recordMatch(res);
      }
    } catch (err: any) {
      if (!isMountedRef.current) return;
      const msg =
        err?.message ||
        (isHi
          ? "लाइव आईएसएल पहचान मॉडल उपलब्ध नहीं है।"
          : "Live ISL recognition model is currently unavailable.");
      setModelError(msg);
      announceToScreenReader(msg, "assertive");
      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
        pollTimerRef.current = null;
      }
    } finally {
      inFlightRef.current = false;
      if (isMountedRef.current) {
        setIsAnalyzing(false);
      }
    }
  }, [captureFrameBase64, isHi, isRecordingClip, recordMatch, settings.gestureSensitivity]);

  const startCamera = async () => {
    setCameraError(null);
    setModelError(null);
    setLatestResult(null);
    triggerHaptic(35);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      setCameraError(copy.camera.browserUnsupported);
      announceToScreenReader(copy.camera.browserUnsupported, "assertive");
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: "user",
          width: { ideal: 640 },
          height: { ideal: 480 },
        },
        audio: false,
      });

      if (!isMountedRef.current) {
        stream.getTracks().forEach((tr) => tr.stop());
        return;
      }

      streamRef.current = stream;
      setIsCameraActive(true);
      announceToScreenReader(copy.camera.liveReady, "polite");

      if (pollTimerRef.current) clearInterval(pollTimerRef.current);
      pollTimerRef.current = setInterval(() => {
        runLiveAnalysis();
      }, 2600);
    } catch {
      setCameraError(copy.camera.permissionDenied);
      announceToScreenReader(copy.camera.permissionDenied, "assertive");
      setIsCameraActive(false);
    }
  };

  const handleRecordMotion = async () => {
    if (!isCameraActive || isRecordingClip) return;
    triggerHaptic(35);
    setModelError(null);
    setIsRecordingClip(true);
    setIsAnalyzing(true);

    const frames: string[] = [];
    for (let i = 0; i < 5; i++) {
      if (!isMountedRef.current || !streamRef.current) break;
      const frame = captureFrameBase64();
      if (frame) frames.push(frame);
      if (i < 4) await new Promise((resolve) => setTimeout(resolve, 480));
    }

    if (!isMountedRef.current) return;
    setIsRecordingClip(false);

    if (frames.length === 0) {
      setIsAnalyzing(false);
      return;
    }

    try {
      const res = await analyzeRecordedSignVideo(frames, undefined, settings.gestureSensitivity);
      if (!isMountedRef.current) return;
      setLatestResult(res);
      if (res.matched) {
        recordMatch(res);
      } else {
        announceToScreenReader(res.summary || copy.camera.unsupportedMsg, "polite");
      }
    } catch (err: any) {
      if (!isMountedRef.current) return;
      const msg =
        err?.message ||
        (isHi
          ? "वीडियो आईएसएल विश्लेषण सेवा उपलब्ध नहीं है।"
          : "Video ISL recognition service is unavailable.");
      setModelError(msg);
      announceToScreenReader(msg, "assertive");
    } finally {
      if (isMountedRef.current) {
        setIsAnalyzing(false);
      }
    }
  };

  const starterVocabSigns = useMemo(
    () =>
      ISL_CAMERA_STARTER_VOCAB_IDS.map((id) =>
        ISL_LEARNING_LIBRARY.find((entry) => entry.id === id)
      ).filter((item): item is ISLSignEntry => Boolean(item)),
    []
  );

  // Filtered Library Signs
  const filteredLibrarySigns = useMemo(() => {
    const q = libraryQuery.trim().toLowerCase();
    return ISL_LEARNING_LIBRARY.filter((item) => {
      if (selectedCategory !== "all" && item.category !== selectedCategory) return false;
      if (!q) return true;
      return (
        item.nameEn.toLowerCase().includes(q) ||
        item.nameHi.toLowerCase().includes(q) ||
        item.meaningEn.toLowerCase().includes(q) ||
        item.meaningHi.toLowerCase().includes(q) ||
        item.keywords.some((k) => k.toLowerCase().includes(q))
      );
    });
  }, [libraryQuery, selectedCategory]);

  const handleOpenSignInLibrary = (signId: string) => {
    const found = ISL_LEARNING_LIBRARY.find((s) => s.id === signId);
    if (found) {
      setActiveSign(found);
      setSelectedCategory("all");
      setActiveTab("library");
      triggerHaptic(20);
      announceToScreenReader(isHi ? found.nameHi : found.nameEn, "polite");
    }
  };

  const handleRunTextSearch = (queryOverride?: string) => {
    const target = typeof queryOverride === "string" ? queryOverride : textQuery;
    if (typeof queryOverride === "string") {
      setTextQuery(queryOverride);
    }
    triggerHaptic(25);
    const result = searchISLLibraryByText(target);
    setTextSearchResult(result);
    const firstMatch = result.exactPhraseMatches[0] || result.individualSignMatches[0] || null;
    setSelectedTextSignId(firstMatch ? firstMatch.id : null);
  };

  const filteredQuickPhrases = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return ISL_QUICK_PHRASES;
    return ISL_QUICK_PHRASES.filter(
      (p) => p.textEn.toLowerCase().includes(q) || p.textHi.toLowerCase().includes(q)
    );
  }, [quickQuery]);

  const selectedTextSign = useMemo(() => {
    if (!selectedTextSignId) return null;
    return ISL_LEARNING_LIBRARY.find((s) => s.id === selectedTextSignId) || null;
  }, [selectedTextSignId]);

  const sectionTabs: Array<{
    id: ISLSectionTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "sign-to-text", label: copy.tabs.signToText, icon: Camera },
    { id: "library", label: copy.tabs.library, icon: BookOpen },
    { id: "text-to-sign", label: copy.tabs.textToSign, icon: Languages },
    { id: "quick-comm", label: copy.tabs.quickComm, icon: MessageSquare },
  ];

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Header Banner */}
      <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6">
        <div className="flex items-start gap-3.5 sm:gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs">
            <Hand className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {copy.eyebrow}
            </p>
            <h2 className="text-lg sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
              {copy.title}
            </h2>
            <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1 leading-relaxed">
              {copy.subtitle}
            </p>
          </div>
        </div>

        {/* 4 Functional ISL Section Tabs */}
        <div
          role="tablist"
          aria-label={copy.title}
          className="mt-5 grid grid-cols-2 md:grid-cols-4 gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1.5"
        >
          {sectionTabs.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                id={`isl-tab-${tab.id}`}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  triggerHaptic(20);
                  setActiveTab(tab.id);
                }}
                className={`touch-target flex items-center justify-center gap-2 rounded-lg px-3 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
                  active
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-card)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* ======================================================
          SECTION A: SIGN-TO-TEXT — CAMERA RECOGNITION
          ====================================================== */}
      {activeTab === "sign-to-text" && (
        <section
          role="tabpanel"
          aria-labelledby="isl-tab-sign-to-text"
          className="flex flex-col gap-5"
        >
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {copy.camera.title}
              </h3>
              <div className="flex items-start gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-3 text-xs sm:text-sm text-[var(--text-primary)]">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-text)]" aria-hidden="true" />
                <span>{copy.camera.scopeNote}</span>
              </div>
            </div>

            {/* Live Camera Preview Container */}
            <div className={`relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] min-h-[240px] sm:min-h-[320px] flex flex-col items-center justify-center ${isCameraActive ? "bg-[#19343A]" : "bg-[var(--bg-subtle)]"}`}>
              <canvas ref={canvasRef} className="hidden" aria-hidden="true" />
              {isCameraActive ? (
                <>
                  <video
                    ref={videoRef}
                    playsInline
                    muted
                    autoPlay
                    aria-label={copy.camera.title}
                    className="w-full max-h-[380px] object-cover -scale-x-100"
                  />
                  <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                    <span className="inline-flex items-center gap-2 rounded-lg bg-[#19343A]/90 border border-[var(--accent-soft)] px-3 py-1.5 text-xs font-bold text-white">
                      <span>
                        {isRecordingClip
                          ? copy.camera.recording
                          : isAnalyzing
                          ? copy.camera.analyzing
                          : copy.camera.liveReady}
                      </span>
                    </span>
                  </div>
                </>
              ) : (
                <div className="p-6 text-center max-w-md flex flex-col items-center gap-2.5">
                  <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--accent-text)] shadow-xs">
                    <Camera className="h-7 w-7" aria-hidden="true" />
                  </div>
                  <h4 className="text-base font-bold text-[var(--text-primary)]">{copy.camera.cameraOffTitle}</h4>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {copy.camera.cameraOffHint}
                  </p>
                </div>
              )}
            </div>

            {/* Camera Controls */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                id="isl-camera-toggle-btn"
                type="button"
                aria-pressed={isCameraActive}
                onClick={isCameraActive ? stopCamera : startCamera}
                className={`touch-target flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-colors ${
                  isCameraActive
                    ? "bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)]"
                    : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                }`}
              >
                {isCameraActive ? (
                  <>
                    <CameraOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.camera.stop}</span>
                  </>
                ) : (
                  <>
                    <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.camera.start}</span>
                  </>
                )}
              </button>

              {isCameraActive && (
                <>
                  <button
                    type="button"
                    disabled={isAnalyzing || isRecordingClip}
                    onClick={() => {
                      triggerHaptic(20);
                      runLiveAnalysis();
                    }}
                    className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-4 py-3 text-xs sm:text-sm font-bold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-50 transition-colors"
                  >
                    <Scan className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.camera.scanFrame}</span>
                  </button>

                  <button
                    type="button"
                    disabled={isRecordingClip}
                    onClick={handleRecordMotion}
                    className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)] disabled:opacity-50 transition-colors"
                  >
                    <Video className="h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                    <span>
                      {isRecordingClip ? copy.camera.recording : copy.camera.recordMotion}
                    </span>
                  </button>
                </>
              )}

              <label className="ml-auto flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--text-secondary)]">
                <input
                  type="checkbox"
                  checked={autoSpeak}
                  onChange={(e) => setAutoSpeak(e.target.checked)}
                  className="h-4 w-4 rounded accent-[var(--accent)]"
                />
                <span>{copy.camera.autoSpeak}</span>
              </label>
            </div>

            {/* Camera Hardware / Permission or Model Availability Errors */}
            {(cameraError || modelError) && (
              <div
                role="alert"
                className="flex flex-wrap items-start justify-between gap-3 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-surface)] p-4 text-xs sm:text-sm font-semibold text-[var(--warning-text)]"
              >
                <div className="flex items-start gap-2.5 flex-1 min-w-0">
                  <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
                  <span>{cameraError || modelError}</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (cameraError) {
                      startCamera();
                    } else if (isCameraActive) {
                      runLiveAnalysis();
                    } else {
                      startCamera();
                    }
                  }}
                  className="touch-target shrink-0 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  {copy.camera.retry}
                </button>
              </div>
            )}

            {/* Latest Recognition Result */}
            {latestResult && (
              <div
                role="status"
                aria-live="polite"
                className={`rounded-xl border p-4 ${
                  latestResult.matched
                    ? "border-[var(--accent-border)] bg-[var(--accent-surface)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-subtle)]"
                }`}
              >
                {latestResult.matched && latestResult.phraseText ? (
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="tabular-nums">
                          {copy.camera.confidence}: {Math.round((latestResult.confidence || 0) * 100)}%
                        </span>
                      </div>
                      <p className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-1">
                        {latestResult.phraseText}
                      </p>
                      {(latestResult.summary || latestResult.detectedGesture) && (
                        <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                          {latestResult.summary || latestResult.detectedGesture}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(latestResult.phraseText!, settings.speechSpeed || 1.0)
                      }
                      className="touch-target flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--accent-fg)]"
                    >
                      <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{copy.camera.speak}</span>
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                      {latestResult.summary || copy.camera.unsupportedMsg}
                    </p>
                    <button
                      type="button"
                      onClick={runLiveAnalysis}
                      className="touch-target rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                    >
                      {copy.camera.retry}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Supported Starter ISL Vocabulary */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6 flex flex-col gap-3">
            <h4 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
              {copy.camera.vocabHeading} ({starterVocabSigns.length})
            </h4>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {starterVocabSigns.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleOpenSignInLibrary(item.id)}
                  className="touch-target flex items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-left hover:border-[var(--accent-border)] transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-bold text-[var(--text-primary)] truncate">
                      {isHi ? item.nameHi : item.nameEn}
                    </div>
                    <div className="text-[11px] text-[var(--text-muted)] truncate">
                      {isHi ? item.nameEn : item.nameHi}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[var(--accent-text)] shrink-0">
                    {copy.library.watchDemo}
                  </span>
                </button>
              ))}
            </div>
          </div>

          {/* Recent Recognized History */}
          {recognizedHistory.length > 0 && (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                <h4 className="text-sm font-bold text-[var(--text-primary)]">
                  {copy.camera.recentHeading}
                </h4>
                <button
                  type="button"
                  onClick={() => setRecognizedHistory([])}
                  className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.camera.clearLog}</span>
                </button>
              </div>
              <div className="flex flex-col gap-2">
                {recognizedHistory.map((entry) => (
                  <div
                    key={entry.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[var(--text-primary)]">
                        {entry.phraseText}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] tabular-nums">
                        {Math.round(entry.confidence * 100)}% · {entry.timestamp}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakText(entry.phraseText, settings.speechSpeed || 1.0)}
                      className="touch-target flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-fg)]"
                    >
                      <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>{copy.camera.speak}</span>
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* ======================================================
          SECTION B: ISL LEARNING LIBRARY (9 CATEGORIES)
          ====================================================== */}
      {activeTab === "library" && (
        <section
          role="tabpanel"
          aria-labelledby="isl-tab-library"
          className="flex flex-col gap-5"
        >
          {/* Search & 9-Category Filter Card */}
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col gap-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                  {copy.library.title}
                </h3>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                  {copy.library.subtitle}
                </p>
              </div>

              <div className="relative flex items-center w-full sm:w-72">
                <label htmlFor="isl-library-search" className="sr-only">
                  {copy.library.searchPlaceholder}
                </label>
                <Search className="absolute left-3 h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
                <input
                  id="isl-library-search"
                  type="text"
                  value={libraryQuery}
                  onChange={(e) => setLibraryQuery(e.target.value)}
                  placeholder={copy.library.searchPlaceholder}
                  className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] pl-9 pr-3 py-2.5 text-xs sm:text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
                />
              </div>
            </div>

            <div
              role="group"
              aria-label={copy.library.title}
              className="flex flex-wrap gap-1.5"
            >
              <button
                type="button"
                aria-pressed={selectedCategory === "all"}
                onClick={() => setSelectedCategory("all")}
                className={`touch-target rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                  selectedCategory === "all"
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {copy.library.allCategories}
              </button>
              {ISL_CATEGORIES.map((cat) => (
                <button
                  key={cat.id}
                  type="button"
                  aria-pressed={selectedCategory === cat.id}
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`touch-target rounded-xl px-3 py-2 text-xs font-bold transition-colors ${
                    selectedCategory === cat.id
                      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {isHi ? cat.labelHi : cat.labelEn}
                </button>
              ))}
            </div>
          </div>

          {/* Active Sign Detail + Video Player */}
          {activeSign && (
            <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--bg-card)] p-4 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
                    {(() => {
                      const cat = ISL_CATEGORIES.find((c) => c.id === activeSign.category);
                      return cat ? (isHi ? cat.labelHi : cat.labelEn) : activeSign.category;
                    })()}
                  </span>
                  <h4 className="text-lg sm:text-xl font-bold text-[var(--text-primary)] mt-0.5">
                    {isHi ? activeSign.nameHi : activeSign.nameEn}
                  </h4>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    speakText(
                      isHi ? activeSign.meaningHi : activeSign.meaningEn,
                      settings.speechSpeed || 1.0
                    )
                  }
                  className="touch-target flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{copy.camera.speak}</span>
                </button>
              </div>

              <ISLEmbeddedVideo
                youtubeId={activeSign.youtubeId}
                title={activeSign.youtubeTitle}
                replayLabel={copy.video.replay}
                loadingLabel={copy.video.loading}
                externalLabel={copy.video.external}
                attributionText={copy.video.attribution}
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs sm:text-sm">
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {copy.library.englishMeaning}
                  </div>
                  <p className="font-semibold text-[var(--text-primary)] mt-1">
                    {activeSign.meaningEn}
                  </p>
                </div>
                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
                  <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                    {copy.library.hindiMeaning}
                  </div>
                  <p className="font-semibold text-[var(--text-primary)] mt-1">
                    {activeSign.meaningHi}
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5 text-xs sm:text-sm">
                <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {copy.library.explanation}
                </div>
                <p className="text-[var(--text-primary)] mt-1 leading-relaxed">
                  {isHi ? activeSign.explanationHi : activeSign.explanationEn}
                </p>
              </div>

              {activeSign.relatedIds && activeSign.relatedIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-bold text-[var(--text-muted)]">
                    {copy.library.relatedSigns}:
                  </span>
                  {activeSign.relatedIds.map((relId) => {
                    const rel = ISL_LEARNING_LIBRARY.find((s) => s.id === relId);
                    if (!rel) return null;
                    return (
                      <button
                        key={rel.id}
                        type="button"
                        onClick={() => {
                          setActiveSign(rel);
                          triggerHaptic(15);
                        }}
                        className="touch-target rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-3 py-1.5 text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors"
                      >
                        {isHi ? rel.nameHi : rel.nameEn}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Filtered Signs List */}
          {filteredLibrarySigns.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center flex flex-col items-center gap-3">
              <p className="text-sm text-[var(--text-secondary)]">{copy.library.empty}</p>
              <button
                type="button"
                onClick={() => {
                  setLibraryQuery("");
                  setSelectedCategory("all");
                }}
                className="touch-target rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)]"
              >
                {copy.library.resetFilter}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredLibrarySigns.map((sign) => {
                const isSelected = activeSign?.id === sign.id;
                const cat = ISL_CATEGORIES.find((c) => c.id === sign.category);
                return (
                  <button
                    key={sign.id}
                    type="button"
                    aria-pressed={isSelected}
                    onClick={() => {
                      triggerHaptic(20);
                      setActiveSign(sign);
                    }}
                    className={`touch-target flex flex-col justify-between gap-2.5 rounded-xl border p-4 text-left transition-colors ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent-surface)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent-border)]"
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        {cat ? (isHi ? cat.labelHi : cat.labelEn) : sign.category}
                      </div>
                      <h5 className="text-sm sm:text-base font-bold text-[var(--text-primary)] mt-0.5">
                        {isHi ? sign.nameHi : sign.nameEn}
                      </h5>
                      <p className="text-xs text-[var(--text-secondary)] mt-1 line-clamp-2">
                        {isHi ? sign.meaningHi : sign.meaningEn}
                      </p>
                    </div>
                    <div className="flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-xs font-bold text-[var(--accent-text)]">
                      <span>{isHi ? sign.nameEn : sign.nameHi}</span>
                      <span>{copy.library.watchDemo} →</span>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* ======================================================
          SECTION C: TEXT-TO-SIGN LOOKUP
          ====================================================== */}
      {activeTab === "text-to-sign" && (
        <section
          role="tabpanel"
          aria-labelledby="isl-tab-text-to-sign"
          className="flex flex-col gap-5"
        >
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6 flex flex-col gap-4">
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              {copy.textToSign.title}
            </h3>

            {/* Honest ISL Grammar Notice */}
            <div className="flex items-start gap-2.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-3.5 text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
              <Info className="h-4 w-4 shrink-0 mt-0.5 text-[var(--accent-text)]" aria-hidden="true" />
              <span>{copy.textToSign.grammarBanner}</span>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleRunTextSearch();
              }}
              className="flex flex-col sm:flex-row gap-2.5"
            >
              <label htmlFor="isl-text-to-sign-input" className="sr-only">
                {copy.textToSign.inputLabel}
              </label>
              <input
                id="isl-text-to-sign-input"
                type="text"
                value={textQuery}
                onChange={(e) => setTextQuery(e.target.value)}
                placeholder={copy.textToSign.placeholder}
                className="flex-1 min-w-0 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-4 py-3 text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
              />
              <button
                id="isl-text-to-sign-btn"
                type="submit"
                className="touch-target flex items-center justify-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-3 text-sm font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-nowrap shrink-0"
              >
                <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{copy.textToSign.submitBtn}</span>
              </button>
            </form>

            {/* Quick Example Prompts */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold text-[var(--text-muted)]">
                {copy.textToSign.examplesLabel}
              </span>
              {copy.textToSign.examples.map((ex) => (
                <button
                  key={ex}
                  type="button"
                  onClick={() => handleRunTextSearch(ex)}
                  className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
                >
                  {ex}
                </button>
              ))}
            </div>
          </div>

          {!textSearchResult ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center text-sm text-[var(--text-secondary)]">
              {copy.textToSign.emptyPrompt}
            </div>
          ) : (
            <div className="flex flex-col gap-5">
              {/* Verified Phrase Matches */}
              {textSearchResult.exactPhraseMatches.length > 0 && (
                <div className="rounded-2xl border border-[var(--success-border)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--success-text)]">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.textToSign.verifiedPhraseHeading}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {textSearchResult.exactPhraseMatches.map((sign) => (
                      <button
                        key={sign.id}
                        type="button"
                        aria-pressed={selectedTextSignId === sign.id}
                        onClick={() => setSelectedTextSignId(sign.id)}
                        className={`touch-target rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                          selectedTextSignId === sign.id
                            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                            : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)]"
                        }`}
                      >
                        {isHi ? sign.nameHi : sign.nameEn}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Individual Sign References */}
              {textSearchResult.individualSignMatches.length > 0 && (
                <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                    <Info className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.textToSign.individualHeading}</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {textSearchResult.individualSignMatches.map((sign) => (
                      <button
                        key={sign.id}
                        type="button"
                        aria-pressed={selectedTextSignId === sign.id}
                        onClick={() => setSelectedTextSignId(sign.id)}
                        className={`touch-target rounded-xl px-4 py-2 text-xs sm:text-sm font-bold transition-colors ${
                          selectedTextSignId === sign.id
                            ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                            : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                        }`}
                      >
                        {isHi ? sign.nameHi : sign.nameEn}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Active Sign Video Demonstration for Text-to-Sign */}
              {selectedTextSign && (
                <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--bg-card)] p-4 sm:p-6 flex flex-col gap-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h4 className="text-lg font-bold text-[var(--text-primary)]">
                        {isHi ? selectedTextSign.nameHi : selectedTextSign.nameEn}
                      </h4>
                      <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                        {isHi ? selectedTextSign.meaningHi : selectedTextSign.meaningEn}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        speakText(
                          isHi ? selectedTextSign.meaningHi : selectedTextSign.meaningEn,
                          settings.speechSpeed || 1.0
                        )
                      }
                      className="touch-target flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-[var(--accent-fg)]"
                    >
                      <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{copy.camera.speak}</span>
                    </button>
                  </div>

                  <ISLEmbeddedVideo
                    youtubeId={selectedTextSign.youtubeId}
                    title={selectedTextSign.youtubeTitle}
                    replayLabel={copy.video.replay}
                    loadingLabel={copy.video.loading}
                    externalLabel={copy.video.external}
                    attributionText={copy.video.attribution}
                  />

                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5">
                    {isHi ? selectedTextSign.explanationHi : selectedTextSign.explanationEn}
                  </p>
                </div>
              )}

              {/* Unsupported Words / Phrases Notice */}
              {(textSearchResult.unmatchedTokens.length > 0 ||
                (textSearchResult.exactPhraseMatches.length === 0 &&
                  textSearchResult.individualSignMatches.length === 0)) && (
                <div
                  role="status"
                  className="rounded-2xl border border-[var(--warning-border)] bg-[var(--warning-surface)] p-4 sm:p-5 flex flex-col gap-2.5 text-xs sm:text-sm"
                >
                  <div className="flex items-center gap-2 font-bold text-[var(--warning-text)]">
                    <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.textToSign.unsupportedHeading}</span>
                  </div>
                  {textSearchResult.unmatchedTokens.length > 0 ? (
                    <>
                      <p className="text-[var(--text-primary)]">{copy.textToSign.unsupportedBody}</p>
                      <div className="flex flex-wrap gap-2">
                        {textSearchResult.unmatchedTokens.map((tok, i) => (
                          <span
                            key={`${tok}-${i}`}
                            className="rounded-lg border border-[var(--warning-border)] bg-[var(--bg-card)] px-2.5 py-1 text-xs font-bold text-[var(--warning-text)]"
                          >
                            {tok}
                          </span>
                        ))}
                      </div>
                    </>
                  ) : (
                    <p className="text-[var(--text-primary)]">{copy.textToSign.noMatchAtAll}</p>
                  )}
                  <div>
                    <a
                      href={ISLRTC_OFFICIAL_LINKS.dictionaryPortal}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-text)] hover:underline"
                    >
                      <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{copy.footer.dictionary}</span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* ======================================================
          SECTION D: QUICK COMMUNICATION (12 ESSENTIAL PHRASES)
          ====================================================== */}
      {activeTab === "quick-comm" && (
        <section
          role="tabpanel"
          aria-labelledby="isl-tab-quick-comm"
          className="flex flex-col gap-5"
        >
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {copy.quickComm.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                {copy.quickComm.subtitle}
              </p>
            </div>

            <div className="relative flex items-center w-full sm:w-64">
              <label htmlFor="isl-quick-search" className="sr-only">
                {copy.quickComm.searchPlaceholder}
              </label>
              <Search className="absolute left-3 h-4 w-4 text-[var(--text-muted)]" aria-hidden="true" />
              <input
                id="isl-quick-search"
                type="text"
                value={quickQuery}
                onChange={(e) => setQuickQuery(e.target.value)}
                placeholder={copy.quickComm.searchPlaceholder}
                className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] pl-9 pr-3 py-2.5 text-xs sm:text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
              />
            </div>
          </div>

          {/* Active Quick Phrase Player */}
          {activeQuickPhrase && (
            <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--bg-card)] p-4 sm:p-6 flex flex-col gap-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
                    {activeQuickPhrase.matchType === "exact"
                      ? copy.quickComm.exactBadge
                      : copy.quickComm.componentBadge}
                  </span>
                  <h4 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                    {isHi ? activeQuickPhrase.textHi : activeQuickPhrase.textEn}
                  </h4>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)]">
                    {isHi ? activeQuickPhrase.textEn : activeQuickPhrase.textHi}
                  </p>
                  {(activeQuickPhrase.componentNoteEn || activeQuickPhrase.componentNoteHi) && (
                    <p className="text-xs text-[var(--text-muted)] mt-1.5">
                      {isHi
                        ? activeQuickPhrase.componentNoteHi
                        : activeQuickPhrase.componentNoteEn}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      speakText(
                        isHi ? activeQuickPhrase.textHi : activeQuickPhrase.textEn,
                        settings.speechSpeed || 1.0
                      )
                    }
                    className="touch-target flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--accent-fg)]"
                  >
                    <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.camera.speak}</span>
                  </button>
                  {activeQuickPhrase.companionSignId && (
                    <button
                      type="button"
                      onClick={() => handleOpenSignInLibrary(activeQuickPhrase.companionSignId!)}
                      className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                    >
                      {copy.quickComm.companionBtn}
                    </button>
                  )}
                </div>
              </div>

              <ISLEmbeddedVideo
                youtubeId={activeQuickPhrase.youtubeId}
                title={activeQuickPhrase.youtubeTitle}
                replayLabel={copy.video.replay}
                loadingLabel={copy.video.loading}
                externalLabel={copy.video.external}
                attributionText={copy.video.attribution}
              />
            </div>
          )}

          {/* 12 Quick Phrase Grid */}
          {filteredQuickPhrases.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-6 text-center text-sm text-[var(--text-secondary)]">
              {copy.quickComm.empty}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {filteredQuickPhrases.map((phrase) => {
                const isSelected = activeQuickPhrase?.id === phrase.id;
                return (
                  <div
                    key={phrase.id}
                    className={`flex flex-col justify-between gap-3 rounded-xl border p-4 transition-colors ${
                      isSelected
                        ? "border-[var(--accent)] bg-[var(--accent-surface)]"
                        : "border-[var(--border-subtle)] bg-[var(--bg-card)] hover:border-[var(--accent-border)]"
                    }`}
                  >
                    <div>
                      <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
                        {phrase.matchType === "exact"
                          ? copy.quickComm.exactBadge
                          : copy.quickComm.componentBadge}
                      </div>
                      <h5 className="text-base font-bold text-[var(--text-primary)] mt-1">
                        {isHi ? phrase.textHi : phrase.textEn}
                      </h5>
                      <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                        {isHi ? phrase.textEn : phrase.textHi}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-[var(--border-subtle)] pt-3">
                      <button
                        type="button"
                        onClick={() => {
                          triggerHaptic(20);
                          setActiveQuickPhrase(phrase);
                        }}
                        className="touch-target flex-1 rounded-xl bg-[var(--accent)] px-3 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] text-center"
                      >
                        {copy.library.watchDemo}
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          speakText(
                            isHi ? phrase.textHi : phrase.textEn,
                            settings.speechSpeed || 1.0
                          )
                        }
                        aria-label={`${copy.camera.speak}: ${isHi ? phrase.textHi : phrase.textEn}`}
                        className="touch-target flex items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                      >
                        <Volume2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Official ISLRTC Acknowledgement & Links */}
      <footer className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col gap-3">
        <div>
          <h4 className="text-sm font-bold text-[var(--text-primary)]">{copy.footer.heading}</h4>
          <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
            {copy.footer.desc}
          </p>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <a
            href={ISLRTC_OFFICIAL_LINKS.website}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{copy.footer.website}</span>
          </a>
          <a
            href={ISLRTC_OFFICIAL_LINKS.dictionaryPortal}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{copy.footer.dictionary}</span>
          </a>
          <a
            href={ISLRTC_OFFICIAL_LINKS.youtubeChannel}
            target="_blank"
            rel="noopener noreferrer"
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)]"
          >
            <ExternalLink className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
            <span>{copy.footer.youtube}</span>
          </a>
        </div>
      </footer>
    </div>
  );
};
