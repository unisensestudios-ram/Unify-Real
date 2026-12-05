import React, { useState, useRef, useEffect, useCallback, useMemo } from "react";
import { AccessibilitySettings, PhraseItem, SignDetectionResult } from "../types";
import { OFFICIAL_PHRASEBOOK } from "../data/phrasebook";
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
  Camera,
  CameraOff,
  Video,
  Scan,
  Volume2,
  Copy,
  Check,
  Trash2,
  Search,
  Sparkles,
  AlertCircle,
  Hand,
} from "lucide-react";

interface SignLanguagePanelProps {
  settings: AccessibilitySettings;
}

interface RecognizedSignEntry {
  id: string;
  phraseText: string;
  detectedGesture?: string;
  summary?: string;
  confidence: number;
  timestamp: string;
}

type CategoryFilter = "all" | PhraseItem["category"];

export const SignLanguagePanel: React.FC<SignLanguagePanelProps> = ({ settings }) => {
  const { language, t } = useLanguage();
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [isRecordingClip, setIsRecordingClip] = useState(false);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [latestResult, setLatestResult] = useState<SignDetectionResult | null>(null);
  const [history, setHistory] = useState<RecognizedSignEntry[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<CategoryFilter>("all");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const pollTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const inFlightRef = useRef<boolean>(false);
  const lastMatchedRef = useRef<{ phraseId: string; time: number }>({ phraseId: "", time: 0 });
  const isMountedRef = useRef<boolean>(true);

  const stopCamera = useCallback(() => {
    if (pollTimerRef.current) {
      clearInterval(pollTimerRef.current);
      pollTimerRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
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

  const handleMatchedDetection = useCallback(
    (result: SignDetectionResult) => {
      if (!result.matched || !result.phraseText) return;
      const now = Date.now();
      const key = result.phraseId || result.phraseText;
      const isDuplicateBurst =
        lastMatchedRef.current.phraseId === key && now - lastMatchedRef.current.time < 4000;
      if (isDuplicateBurst) return;

      lastMatchedRef.current = { phraseId: key, time: now };
      playEarcon("confirm");
      triggerVisualAlert(600);
      announceToScreenReader(result.phraseText, "polite");

      if (autoSpeak) {
        speakText(result.phraseText, settings.speechSpeed || 1.0);
      }

      const newEntry: RecognizedSignEntry = {
        id: `sign-${now}`,
        phraseText: result.phraseText,
        detectedGesture: result.detectedGesture,
        summary: result.summary,
        confidence: result.confidence,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      };
      setHistory((prev) => [newEntry, ...prev.slice(0, 14)]);
    },
    [autoSpeak, settings.speechSpeed]
  );

  const runLiveFrameAnalysis = useCallback(async () => {
    if (inFlightRef.current || isRecordingClip || !streamRef.current) return;
    const frame = captureFrameBase64();
    if (!frame) return;

    inFlightRef.current = true;
    setIsAnalyzing(true);
    try {
      const result = await analyzeSignLiveFrame(frame, undefined, settings.gestureSensitivity);
      if (!isMountedRef.current) return;
      setApiError(null);
      setLatestResult(result);
      if (result.matched) {
        handleMatchedDetection(result);
      }
    } catch (err: any) {
      if (!isMountedRef.current) return;
      const msg =
        err?.message ||
        (language === "hi"
          ? "सांकेतिक विश्लेषण सेवा उपलब्ध नहीं है।"
          : "Sign recognition service is unavailable.");
      setApiError(msg);
      announceToScreenReader(msg, "assertive");
      // Stop automatic polling when upstream AI is unavailable to avoid repeated failing calls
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
  }, [
    captureFrameBase64,
    handleMatchedDetection,
    isRecordingClip,
    language,
    settings.gestureSensitivity,
  ]);

  const startCamera = async () => {
    setCameraError(null);
    setApiError(null);
    setLatestResult(null);
    triggerHaptic(35);

    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      !navigator.mediaDevices.getUserMedia
    ) {
      const msg = t.speechToText.sign.cameraDenied;
      setCameraError(msg);
      announceToScreenReader(msg, "assertive");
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
      announceToScreenReader(t.speechToText.sign.liveReady, "polite");

      if (pollTimerRef.current) {
        clearInterval(pollTimerRef.current);
      }
      pollTimerRef.current = setInterval(() => {
        runLiveFrameAnalysis();
      }, 2400);
    } catch (err) {
      console.warn("Sign camera access failed:", err);
      setCameraError(t.speechToText.sign.cameraDenied);
      announceToScreenReader(t.speechToText.sign.cameraDenied, "assertive");
      setIsCameraActive(false);
    }
  };

  // Bind MediaStream once the <video> element mounts
  useEffect(() => {
    if (isCameraActive && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      videoRef.current.play().catch(() => {});
    }
  }, [isCameraActive]);

  const handleRecordMotionClip = async () => {
    if (!isCameraActive || isRecordingClip) return;
    triggerHaptic(40);
    setApiError(null);
    setIsRecordingClip(true);
    setIsAnalyzing(true);

    const capturedFrames: string[] = [];
    for (let i = 0; i < 5; i++) {
      if (!isMountedRef.current || !streamRef.current) break;
      const frame = captureFrameBase64();
      if (frame) capturedFrames.push(frame);
      if (i < 4) {
        await new Promise((resolve) => setTimeout(resolve, 480));
      }
    }

    if (!isMountedRef.current) return;
    setIsRecordingClip(false);

    if (capturedFrames.length === 0) {
      setIsAnalyzing(false);
      return;
    }

    try {
      const result = await analyzeRecordedSignVideo(
        capturedFrames,
        undefined,
        settings.gestureSensitivity
      );
      if (!isMountedRef.current) return;
      setLatestResult(result);
      if (result.matched) {
        handleMatchedDetection(result);
      } else {
        announceToScreenReader(
          result.summary || t.speechToText.sign.noMatchYet,
          "polite"
        );
      }
    } catch (err: any) {
      if (!isMountedRef.current) return;
      const msg =
        err?.message ||
        (language === "hi"
          ? "वीडियो संकेत विश्लेषण सेवा उपलब्ध नहीं है।"
          : "Video sign recognition service is unavailable.");
      setApiError(msg);
      announceToScreenReader(msg, "assertive");
    } finally {
      if (isMountedRef.current) {
        setIsAnalyzing(false);
      }
    }
  };

  const handleSpeakPhrase = (phrase: PhraseItem) => {
    triggerHaptic(35);
    playEarcon("tap");
    const spoken = language === "hi" && phrase.textHi ? phrase.textHi : phrase.text;
    speakText(spoken, settings.speechSpeed || 1.0);
  };

  const handleCopyText = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    triggerHaptic(25);
    setTimeout(() => setCopiedId(null), 1800);
  };

  const filteredPhrases = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return OFFICIAL_PHRASEBOOK.filter((item) => {
      if (activeCategory !== "all" && item.category !== activeCategory) return false;
      if (!q) return true;
      return (
        item.text.toLowerCase().includes(q) ||
        (item.textHi && item.textHi.toLowerCase().includes(q)) ||
        item.gesture.toLowerCase().includes(q) ||
        (item.gestureHi && item.gestureHi.toLowerCase().includes(q))
      );
    });
  }, [activeCategory, searchQuery]);

  const sensitivityLabel =
    settings.gestureSensitivity === "high"
      ? language === "hi"
        ? "उच्च"
        : "High"
      : settings.gestureSensitivity === "low"
      ? language === "hi"
        ? "कम"
        : "Low"
      : language === "hi"
      ? "मध्यम"
      : "Medium";

  const categories: { id: CategoryFilter; label: string }[] = [
    { id: "all", label: t.speechToText.sign.categories.all },
    { id: "everyday", label: t.speechToText.sign.categories.everyday },
    { id: "medical", label: t.speechToText.sign.categories.medical },
    { id: "pharmacy", label: t.speechToText.sign.categories.pharmacy },
    { id: "shopping", label: t.speechToText.sign.categories.shopping },
    { id: "bank", label: t.speechToText.sign.categories.bank },
    { id: "emergency", label: t.speechToText.sign.categories.emergency },
  ];

  return (
    <div className="flex flex-col gap-5">
      {/* Sign Camera & Controls Card */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
              <Hand className="h-6 w-6" aria-hidden="true" />
            </div>
            <div className="min-w-0">
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {t.speechToText.sign.title}
              </h3>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {t.speechToText.sign.subtitle}
              </p>
            </div>
          </div>

          <span className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-secondary)]">
            {t.speechToText.sign.sensitivityLabel}{" "}
            <strong className="text-[var(--accent-text)]">{sensitivityLabel}</strong>
          </span>
        </div>

        {/* Camera Stage */}
        <div className={`relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] min-h-[240px] sm:min-h-[300px] flex flex-col items-center justify-center ${isCameraActive ? "bg-[#19343A]" : "bg-[var(--bg-subtle)]"}`}>
          <canvas ref={canvasRef} className="hidden" aria-hidden="true" />

          {isCameraActive ? (
            <>
              <video
                ref={videoRef}
                playsInline
                muted
                autoPlay
                aria-label={t.speechToText.sign.title}
                className="w-full max-h-[360px] object-cover -scale-x-100"
              />
              <div className="absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2 pointer-events-none">
                <span className="inline-flex items-center gap-2 rounded-lg bg-[#19343A]/90 border border-[var(--accent-soft)] px-3 py-1.5 text-xs font-bold text-white">
                  <span className="h-2 w-2 rounded-full bg-[#4ADE80]" aria-hidden="true" />
                  <span>
                    {isRecordingClip
                      ? t.speechToText.sign.recordingClip
                      : isAnalyzing
                      ? t.speechToText.sign.analyzing
                      : t.speechToText.sign.liveReady}
                  </span>
                </span>
              </div>
            </>
          ) : (
            <div className="p-6 text-center max-w-md flex flex-col items-center gap-2.5">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--border-strong)] bg-[var(--bg-card)] text-[var(--accent-text)] shadow-xs">
                <Camera className="h-7 w-7" aria-hidden="true" />
              </div>
              <h4 className="text-base font-bold text-[var(--text-primary)]">
                {t.speechToText.sign.cameraOffTitle}
              </h4>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {t.speechToText.sign.cameraOffHint}
              </p>
            </div>
          )}
        </div>

        {/* Camera Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            id="sign-camera-toggle-btn"
            type="button"
            onClick={isCameraActive ? stopCamera : startCamera}
            aria-pressed={isCameraActive}
            className={`touch-target flex flex-1 sm:flex-initial items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-colors active:scale-98 ${
              isCameraActive
                ? "bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)]"
                : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            }`}
          >
            {isCameraActive ? (
              <>
                <CameraOff className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.speechToText.sign.stopCamera}</span>
              </>
            ) : (
              <>
                <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.speechToText.sign.startCamera}</span>
              </>
            )}
          </button>

          {isCameraActive && (
            <>
              <button
                id="sign-scan-frame-btn"
                type="button"
                disabled={isAnalyzing || isRecordingClip}
                onClick={() => {
                  triggerHaptic(25);
                  runLiveFrameAnalysis();
                }}
                className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-4 py-3 text-xs sm:text-sm font-bold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] disabled:opacity-50 transition-colors"
              >
                <Scan className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{t.speechToText.sign.scanFrame}</span>
              </button>

              <button
                id="sign-record-clip-btn"
                type="button"
                disabled={isRecordingClip}
                onClick={handleRecordMotionClip}
                className="touch-target flex items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-3 text-xs sm:text-sm font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)] disabled:opacity-50 transition-colors"
              >
                <Video className="h-4 w-4 shrink-0 text-[var(--accent-text)]" aria-hidden="true" />
                <span>
                  {isRecordingClip
                    ? t.speechToText.sign.recordingClip
                    : t.speechToText.sign.recordClip}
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
            <span>{t.speechToText.sign.autoSpeak}</span>
          </label>
        </div>

        {/* Camera / API Error Notice */}
        {(cameraError || apiError) && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-surface)] p-3.5 text-xs sm:text-sm font-semibold text-[var(--warning-text)]"
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <span>{cameraError || apiError}</span>
          </div>
        )}

        {/* Latest Detection Output */}
        {latestResult && (
          <div
            role="status"
            aria-live="polite"
            className={`rounded-xl border p-4 flex flex-col gap-2 ${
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
                    <span>
                      {t.speechToText.sign.confidenceLabel}:{" "}
                      {Math.round((latestResult.confidence || 0) * 100)}%
                    </span>
                  </div>
                  <p className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] mt-1">
                    {latestResult.phraseText}
                  </p>
                  {(latestResult.detectedGesture || latestResult.summary) && (
                    <p className="text-xs sm:text-sm text-[var(--text-secondary)] mt-1">
                      {latestResult.summary || latestResult.detectedGesture}
                    </p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => speakText(latestResult.phraseText!, settings.speechSpeed || 1.0)}
                  className="touch-target flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2.5 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                >
                  <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{t.speechToText.speak}</span>
                </button>
              </div>
            ) : (
              <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
                {latestResult.summary ||
                  latestResult.detectedGesture ||
                  t.speechToText.sign.noMatchYet}
              </p>
            )}
          </div>
        )}
      </div>

      {/* Recognized Signs History */}
      {history.length > 0 && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col gap-3">
          <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
            <h4 className="text-sm font-bold text-[var(--text-primary)]">
              {t.speechToText.sign.recentHeading}
            </h4>
            <button
              type="button"
              onClick={() => setHistory([])}
              className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.speechToText.sign.clearLog}</span>
            </button>
          </div>

          <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
            {history.map((entry) => (
              <div
                key={entry.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                    {entry.phraseText}
                  </p>
                  <p className="text-xs text-[var(--text-muted)] tabular-nums">
                    {Math.round(entry.confidence * 100)}% · {entry.timestamp}
                    {entry.detectedGesture ? ` · ${entry.detectedGesture}` : ""}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => speakText(entry.phraseText, settings.speechSpeed || 1.0)}
                    aria-label={`${t.speechToText.speak}: ${entry.phraseText}`}
                    className="touch-target flex items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-[var(--accent-fg)]"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.speechToText.speak}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => handleCopyText(entry.phraseText, entry.id)}
                    aria-label={`${t.common.copy}: ${entry.phraseText}`}
                    className="touch-target flex items-center justify-center rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1.5 text-xs font-bold text-[var(--text-primary)]"
                  >
                    {copiedId === entry.id ? (
                      <Check className="h-3.5 w-3.5 text-[var(--accent-text)]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Bilingual Sign Phrasebook & Gesture Guide */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 flex flex-col gap-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h4 className="text-base font-bold text-[var(--text-primary)]">
            {t.speechToText.sign.phrasebookHeading}
          </h4>

          <div className="relative flex items-center w-full sm:w-72">
            <label htmlFor="sign-phrasebook-search" className="sr-only">
              {t.speechToText.sign.searchSignsPlaceholder}
            </label>
            <Search
              className="absolute left-3 h-4 w-4 text-[var(--text-muted)]"
              aria-hidden="true"
            />
            <input
              id="sign-phrasebook-search"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.speechToText.sign.searchSignsPlaceholder}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] pl-9 pr-3 py-2 text-xs sm:text-sm font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-none"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div
          role="group"
          aria-label={t.speechToText.sign.phrasebookHeading}
          className="flex flex-wrap gap-1.5"
        >
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              aria-pressed={activeCategory === cat.id}
              onClick={() => {
                triggerHaptic(15);
                setActiveCategory(cat.id);
              }}
              className={`rounded-xl px-3 py-1.5 text-xs font-bold transition-colors ${
                activeCategory === cat.id
                  ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Phrase Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {filteredPhrases.map((phrase) => {
            const label = language === "hi" && phrase.textHi ? phrase.textHi : phrase.text;
            const gestureDesc =
              language === "hi" && phrase.gestureHi ? phrase.gestureHi : phrase.gesture;
            const tipDesc = language === "hi" && phrase.tipsHi ? phrase.tipsHi : phrase.tips;

            return (
              <div
                key={phrase.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4"
              >
                <div className="flex items-start gap-3">
                  {phrase.icon && (
                    <span
                      aria-hidden="true"
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xl"
                    >
                      {phrase.icon}
                    </span>
                  )}
                  <div className="min-w-0 flex-1">
                    <h5 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                      {label}
                    </h5>
                    <p className="text-xs text-[var(--text-secondary)] mt-1 leading-relaxed">
                      {gestureDesc}
                    </p>
                    {tipDesc && (
                      <p className="text-[11px] font-semibold text-[var(--accent-text)] mt-1">
                        {tipDesc}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 border-t border-[var(--border-subtle)] pt-2.5">
                  <button
                    type="button"
                    onClick={() => handleSpeakPhrase(phrase)}
                    className="touch-target flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
                  >
                    <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.speechToText.sign.speakPhrase}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
