import React, { useState, useEffect, useRef } from "react";
import { AccessibilitySettings } from "../types";
import {
  speakText,
  triggerHaptic,
  getSpeechRecognitionClass,
  requestMicrophoneStream,
  createAudioLevelMeter,
  announceToScreenReader,
} from "../services/speechService";
import { translateText, transcribeAudioChunk } from "../services/geminiService";
import { SUPPORTED_LANGUAGES, getOfflineTranslation, LanguageOption } from "../data/languages";
import { useLanguage } from "../i18n/LanguageContext";
import { SignLanguagePanel } from "./SignLanguagePanel";
import {
  Mic,
  Square,
  Volume2,
  Copy,
  Trash2,
  Check,
  Sparkles,
  ArrowRightLeft,
  Globe,
  RotateCw,
  Hand,
} from "lucide-react";

interface SpeechToTextModeProps {
  settings: AccessibilitySettings;
}

interface TranscriptEntry {
  id: string;
  text: string;
  translatedText?: string;
  pronunciationGuide?: string;
  isInterim: boolean;
  timestamp: string;
  sourceLang: string;
  targetLang: string;
  isTranslating?: boolean;
}

function pickSupportedAudioMimeType(): string {
  if (typeof MediaRecorder === "undefined" || typeof MediaRecorder.isTypeSupported !== "function") {
    return "";
  }
  const candidates = [
    "audio/webm;codecs=opus",
    "audio/webm",
    "audio/mp4",
    "audio/ogg;codecs=opus",
    "audio/ogg",
  ];
  for (const type of candidates) {
    if (MediaRecorder.isTypeSupported(type)) {
      return type;
    }
  }
  return "";
}

function blobToBase64(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const result = typeof reader.result === "string" ? reader.result : "";
      const commaIdx = result.indexOf(",");
      resolve(commaIdx >= 0 ? result.slice(commaIdx + 1) : result);
    };
    reader.onerror = () => reject(reader.error || new Error("Failed to read audio chunk"));
    reader.readAsDataURL(blob);
  });
}

export const SpeechToTextMode: React.FC<SpeechToTextModeProps> = ({ settings }) => {
  const { language, t } = useLanguage();
  const [activeTab, setActiveTab] = useState<"captions" | "sign">("captions");
  const [isListening, setIsListening] = useState(false);
  const [sourceLang, setSourceLang] = useState<LanguageOption>(SUPPORTED_LANGUAGES[0]);
  const [targetLang, setTargetLang] = useState<LanguageOption>(SUPPORTED_LANGUAGES[1]);
  const [autoTranslate, setAutoTranslate] = useState(true);
  const [dualScreenMode, setDualScreenMode] = useState(false);
  const [speakingEntryId, setSpeakingEntryId] = useState<string | null>(null);

  const [transcripts, setTranscripts] = useState<TranscriptEntry[]>(() => [
    {
      id: "init-1",
      text: t.speechToText.initText,
      translatedText: t.speechToText.initTranslated,
      pronunciationGuide: "",
      isInterim: false,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      sourceLang: "en",
      targetLang: "es",
    },
  ]);

  useEffect(() => {
    setTranscripts((prev) =>
      prev.length === 1 && prev[0].id === "init-1"
        ? [
            {
              ...prev[0],
              text: t.speechToText.initText,
              translatedText: t.speechToText.initTranslated,
            },
          ]
        : prev
    );
  }, [language, t]);
  const [interimText, setInterimText] = useState<string>("");
  const [captionFontSize, setCaptionFontSize] = useState<"lg" | "xl" | "2xl">("xl");
  const [copiedToast, setCopiedToast] = useState(false);
  const [copiedPronounceId, setCopiedPronounceId] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [audioLevel, setAudioLevel] = useState<number>(0);

  const isMountedRef = useRef<boolean>(true);
  const isListeningIntentRef = useRef<boolean>(false);
  const listenSessionIdRef = useRef<number>(0);
  const recognitionRef = useRef<any>(null);
  const restartTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const watchdogIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const cleanupAudioMeterRef = useRef<(() => void) | null>(null);
  const audioLevelRef = useRef<number>(0);
  const vadCleanupRef = useRef<(() => void) | null>(null);
  const preferAudioFallbackRef = useRef<boolean>(false);
  const transcriptionQueueRef = useRef<Promise<void>>(Promise.resolve());
  const pendingTranscriptionsRef = useRef<number>(0);
  const lastCommittedRef = useRef<{ text: string; time: number }>({ text: "", time: 0 });

  const sourceLangRef = useRef<LanguageOption>(sourceLang);
  const targetLangRef = useRef<LanguageOption>(targetLang);
  const autoTranslateRef = useRef<boolean>(autoTranslate);
  const interimTextRef = useRef<string>("");
  const languageRef = useRef(language);

  sourceLangRef.current = sourceLang;
  targetLangRef.current = targetLang;
  autoTranslateRef.current = autoTranslate;
  languageRef.current = language;

  useEffect(() => {
    if (scrollContainerRef.current) {
      scrollContainerRef.current.scrollTop = scrollContainerRef.current.scrollHeight;
    }
  }, [transcripts, interimText]);

  const translateTranscript = async (
    entry: TranscriptEntry,
    src: LanguageOption,
    tgt: LanguageOption,
    forceTranslate: boolean = false
  ) => {
    if ((!autoTranslateRef.current && !forceTranslate) || src.code === tgt.code || !entry.text.trim()) {
      return;
    }

    const offlineMatch = getOfflineTranslation(entry.text, tgt.code);
    if (offlineMatch) {
      if (!isMountedRef.current) return;
      setTranscripts((prev) =>
        prev.map((item) =>
          item.id === entry.id
            ? {
                ...item,
                sourceLang: src.code,
                targetLang: tgt.code,
                translatedText: offlineMatch.text,
                pronunciationGuide: offlineMatch.pronunciation || "",
                isTranslating: false,
              }
            : item
        )
      );
      return;
    }

    if (isMountedRef.current) {
      setTranscripts((prev) =>
        prev.map((item) =>
          item.id === entry.id
            ? { ...item, sourceLang: src.code, targetLang: tgt.code, isTranslating: true }
            : item
        )
      );
    }

    try {
      const result = await translateText(entry.text, src.code, tgt.code);
      if (!isMountedRef.current) return;
      setTranscripts((prev) =>
        prev.map((item) =>
          item.id === entry.id
            ? {
                ...item,
                sourceLang: src.code,
                targetLang: tgt.code,
                translatedText: result.translatedText,
                pronunciationGuide: result.pronunciationGuide || "",
                isTranslating: false,
              }
            : item
        )
      );
    } catch {
      if (!isMountedRef.current) return;
      setTranscripts((prev) =>
        prev.map((item) => (item.id === entry.id ? { ...item, isTranslating: false } : item))
      );
    }
  };

  const commitFinalTranscript = (rawText: string) => {
    const clean = rawText.trim();
    if (!clean || !isMountedRef.current) return;

    const now = Date.now();
    if (
      lastCommittedRef.current.text === clean &&
      now - lastCommittedRef.current.time < 1500
    ) {
      return;
    }
    lastCommittedRef.current = { text: clean, time: now };

    const src = sourceLangRef.current;
    const tgt = targetLangRef.current;

    const newEntry: TranscriptEntry = {
      id: `t-${now}-${Math.random().toString(36).slice(2, 7)}`,
      text: clean,
      isInterim: false,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      sourceLang: src.code,
      targetLang: tgt.code,
    };

    setTranscripts((prev) => [...prev, newEntry]);
    interimTextRef.current = "";
    setInterimText("");
    translateTranscript(newEntry, src, tgt);
  };

  const teardownActiveEngines = () => {
    if (restartTimeoutRef.current) {
      clearTimeout(restartTimeoutRef.current);
      restartTimeoutRef.current = null;
    }
    if (watchdogIntervalRef.current) {
      clearInterval(watchdogIntervalRef.current);
      watchdogIntervalRef.current = null;
    }
    if (vadCleanupRef.current) {
      try {
        vadCleanupRef.current();
      } catch {}
      vadCleanupRef.current = null;
    }
    if (recognitionRef.current) {
      const rec = recognitionRef.current;
      recognitionRef.current = null;
      try {
        rec.onstart = null;
        rec.onresult = null;
        rec.onerror = null;
        rec.onend = null;
        rec.abort();
      } catch {}
    }
  };

  const startContinuousAudioRecorder = (sessionId: number, stream: MediaStream) => {
    if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
      return;
    }

    if (typeof MediaRecorder === "undefined") {
      setMicError(
        languageRef.current === "hi"
          ? "इस ब्राउज़र में लाइव ऑडियो रिकॉर्डिंग समर्थित नहीं है। आप नीचे त्वरित उदाहरणों का उपयोग कर सकते हैं।"
          : "Live audio capture is not supported in this browser. You can use the quick presets below to test translations."
      );
      stopListening();
      return;
    }

    teardownActiveEngines();

    const mimeType = pickSupportedAudioMimeType();
    let activeRecorder: MediaRecorder | null = null;
    let activeChunks: Blob[] = [];
    let recorderStartedAt = Date.now();
    let speechDetected = false;
    let firstSpeechAt = 0;
    let lastSpeechAt = 0;
    let peakLevel = 0;
    let ambientFloor = Math.min(6, audioLevelRef.current || 2);
    let stopped = false;

    const transcribeBlob = (blob: Blob) => {
      if (blob.size < 1200) return;
      const srcSnapshot = sourceLangRef.current;
      pendingTranscriptionsRef.current += 1;
      if (isMountedRef.current && isListeningIntentRef.current) {
        setInterimText(
          languageRef.current === "hi"
            ? `${srcSnapshot.nativeName} में बोले गए शब्दों का प्रतिलेखन हो रहा है...`
            : `Transcribing ${srcSnapshot.name} speech...`
        );
      }

      transcriptionQueueRef.current = transcriptionQueueRef.current
        .then(async () => {
          if (!isMountedRef.current) return;
          try {
            const base64 = await blobToBase64(blob);
            if (!base64 || !isMountedRef.current) return;
            const res = await transcribeAudioChunk(
              base64,
              blob.type || mimeType || "audio/webm",
              srcSnapshot.code,
              srcSnapshot.name
            );
            if (isMountedRef.current) {
              setMicError((prev) => (prev && prev.includes("busy") || prev && prev.includes("व्यस्त") ? null : prev));
              if (res.text && res.text.trim()) {
                commitFinalTranscript(res.text);
              }
            }
          } catch (err: any) {
            console.warn("Audio transcription segment notice:", err?.message || err);
            if (isMountedRef.current && isListeningIntentRef.current && sessionId === listenSessionIdRef.current) {
              setMicError(
                languageRef.current === "hi"
                  ? "ऑडियो प्रतिलेखन सेवा अस्थायी रूप से व्यस्त है। माइक सुनना जारी है।"
                  : "Speech transcription service is temporarily busy. Microphone is still listening."
              );
            }
          } finally {
            pendingTranscriptionsRef.current = Math.max(0, pendingTranscriptionsRef.current - 1);
            if (
              pendingTranscriptionsRef.current === 0 &&
              !speechDetected &&
              isMountedRef.current
            ) {
              interimTextRef.current = "";
              setInterimText("");
            }
          }
        });
    };

    const spawnRecorder = () => {
      if (
        stopped ||
        !isMountedRef.current ||
        !isListeningIntentRef.current ||
        sessionId !== listenSessionIdRef.current
      ) {
        return;
      }

      const liveAudioTracks = stream.getAudioTracks().filter((tr) => tr.readyState === "live");
      if (liveAudioTracks.length === 0) {
        setMicError(
          languageRef.current === "hi"
            ? "माइक्रोफ़ोन कनेक्शन टूट गया। कृपया पुनः 'सुनना शुरू करें' दबाएँ।"
            : "Microphone stream ended. Please tap Start Listening again."
        );
        stopListening();
        return;
      }

      try {
        const options = mimeType ? { mimeType } : undefined;
        const recorder = options ? new MediaRecorder(stream, options) : new MediaRecorder(stream);
        const chunks: Blob[] = [];
        let shouldTranscribeThisSegment = false;

        activeRecorder = recorder;
        activeChunks = chunks;
        recorderStartedAt = Date.now();
        speechDetected = false;
        firstSpeechAt = 0;
        lastSpeechAt = 0;
        peakLevel = 0;

        recorder.ondataavailable = (ev: BlobEvent) => {
          if (ev.data && ev.data.size > 0) {
            chunks.push(ev.data);
          }
        };

        recorder.onstop = () => {
          const captured = chunks.slice();
          const finalType = recorder.mimeType || mimeType || "audio/webm";
          const hadSpeech = shouldTranscribeThisSegment || (speechDetected && peakLevel >= 4);

          if (
            !stopped &&
            isMountedRef.current &&
            isListeningIntentRef.current &&
            sessionId === listenSessionIdRef.current
          ) {
            spawnRecorder();
          }

          if (hadSpeech && captured.length > 0) {
            const blob = new Blob(captured, { type: finalType });
            transcribeBlob(blob);
          }
        };

        recorder.onerror = () => {
          if (!stopped && isListeningIntentRef.current && sessionId === listenSessionIdRef.current) {
            setTimeout(spawnRecorder, 180);
          }
        };

        (recorder as any).__markTranscribe = (val: boolean) => {
          shouldTranscribeThisSegment = val;
        };

        recorder.start(250);
      } catch (err) {
        console.warn("MediaRecorder segment start error:", err);
        if (isMountedRef.current) {
          setMicError(
            languageRef.current === "hi"
              ? "माइक्रोफ़ोन ऑडियो कैप्चर शुरू नहीं हो सका।"
              : "Could not start microphone audio capture."
          );
        }
        stopListening();
      }
    };

    const stopCurrentSegment = (shouldTranscribe: boolean) => {
      if (!activeRecorder) return;
      const rec = activeRecorder as any;
      activeRecorder = null;
      try {
        rec.__markTranscribe?.(shouldTranscribe);
        if (rec.state !== "inactive") {
          rec.stop();
        }
      } catch {
        if (!stopped) spawnRecorder();
      }
    };

    spawnRecorder();

    const vadTimer = setInterval(() => {
      if (
        stopped ||
        !isMountedRef.current ||
        !isListeningIntentRef.current ||
        sessionId !== listenSessionIdRef.current
      ) {
        clearInterval(vadTimer);
        return;
      }

      const now = Date.now();
      const level = audioLevelRef.current;

      if (!speechDetected) {
        ambientFloor = ambientFloor * 0.92 + Math.min(level, 10) * 0.08;
      }
      const speechThreshold = Math.max(4, Math.min(14, Math.round(ambientFloor + 3)));

      if (level >= speechThreshold) {
        if (!speechDetected) {
          speechDetected = true;
          firstSpeechAt = now;
          if (isMountedRef.current && pendingTranscriptionsRef.current === 0) {
            setInterimText(
              languageRef.current === "hi"
                ? `सुन रहा है... (${sourceLangRef.current.nativeName})`
                : `Listening... speaking detected (${sourceLangRef.current.name})`
            );
          }
        }
        lastSpeechAt = now;
        if (level > peakLevel) peakLevel = level;
      }

      if (!speechDetected) {
        // Recycle silent buffer every 3.5 seconds so speech always starts near a fresh header
        if (now - recorderStartedAt >= 3500) {
          stopCurrentSegment(false);
        }
      } else {
        const silenceSinceSpeechMs = now - lastSpeechAt;
        const speechDurationMs = now - firstSpeechAt;

        // Finalize when speaker pauses (~1.1s) or reaches 10s rolling continuous monologue
        if (silenceSinceSpeechMs >= 1100 || speechDurationMs >= 10000) {
          const validSpeech = speechDurationMs >= 280 && peakLevel >= speechThreshold;
          stopCurrentSegment(validSpeech);
        }
      }
    }, 100);

    vadCleanupRef.current = () => {
      stopped = true;
      clearInterval(vadTimer);
      if (activeRecorder) {
        const rec = activeRecorder as any;
        activeRecorder = null;
        try {
          const hadSpeech = speechDetected && Date.now() - firstSpeechAt >= 300 && activeChunks.length > 0;
          rec.__markTranscribe?.(hadSpeech);
          if (rec.state !== "inactive") {
            rec.stop();
          }
        } catch {}
      }
    };
  };

  const startWebSpeechLoop = (sessionId: number, stream: MediaStream) => {
    const SpeechRecClass = getSpeechRecognitionClass();
    if (!SpeechRecClass) {
      startContinuousAudioRecorder(sessionId, stream);
      return;
    }

    teardownActiveEngines();

    let hasReceivedAnyResult = false;
    let rapidEmptyEnds = 0;
    let speechEnergyMs = 0;
    let announcedOnce = false;

    const engageAudioFallback = () => {
      if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
        return;
      }
      preferAudioFallbackRef.current = true;
      startContinuousAudioRecorder(sessionId, stream);
    };

    const startInstance = () => {
      if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
        return;
      }

      try {
        const recognition = new SpeechRecClass();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = sourceLangRef.current.speechCode;

        const instanceStartedAt = Date.now();
        let instanceGotResult = false;
        let lastFinalText = "";
        let lastFinalAt = 0;

        recognition.onstart = () => {
          if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
            return;
          }
          if (!announcedOnce) {
            announcedOnce = true;
            announceToScreenReader(
              `${t.speechToText.listeningLivePrefix} ${
                languageRef.current === "hi" ? sourceLangRef.current.nativeName : sourceLangRef.current.name
              }`,
              "polite"
            );
          }
        };

        recognition.onresult = (event: any) => {
          if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
            return;
          }
          hasReceivedAnyResult = true;
          instanceGotResult = true;
          rapidEmptyEnds = 0;
          speechEnergyMs = 0;

          let currentInterim = "";
          for (let i = event.resultIndex; i < event.results.length; i++) {
            const result = event.results[i];
            const transcript = String(result?.[0]?.transcript || "");
            if (result.isFinal) {
              const trimmed = transcript.trim();
              const now = Date.now();
              if (trimmed && (trimmed !== lastFinalText || now - lastFinalAt > 1500)) {
                lastFinalText = trimmed;
                lastFinalAt = now;
                commitFinalTranscript(trimmed);
              }
            } else {
              currentInterim += transcript;
            }
          }

          const cleanInterim = currentInterim.trim();
          interimTextRef.current = cleanInterim;
          setInterimText(cleanInterim);
        };

        recognition.onerror = (event: any) => {
          if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
            return;
          }
          const errType = event?.error;
          console.warn("Speech recognition notice:", errType);

          if (
            errType === "network" ||
            errType === "service-not-allowed" ||
            errType === "audio-capture" ||
            errType === "language-not-supported" ||
            errType === "not-allowed"
          ) {
            // Mic stream via getUserMedia already succeeded — switch seamlessly to continuous audio AI transcription
            engageAudioFallback();
          }
          // For "no-speech" or transient "aborted", remain listening and let onend restart
        };

        recognition.onend = () => {
          if (recognitionRef.current === recognition) {
            recognitionRef.current = null;
          }
          if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
            return;
          }

          // Commit any pending interim words so continuous speech isn't lost on browser session resets
          if (interimTextRef.current.trim()) {
            commitFinalTranscript(interimTextRef.current);
          }

          if (!instanceGotResult && Date.now() - instanceStartedAt < 450) {
            rapidEmptyEnds += 1;
          } else {
            rapidEmptyEnds = 0;
          }

          if (rapidEmptyEnds >= 3) {
            engageAudioFallback();
            return;
          }

          if (restartTimeoutRef.current) {
            clearTimeout(restartTimeoutRef.current);
          }
          restartTimeoutRef.current = setTimeout(() => {
            startInstance();
          }, 120);
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err) {
        console.warn("Speech recognition startup fallback:", err);
        engageAudioFallback();
      }
    };

    // Watchdog: if mic detects clear speech energy for ~3.5s but Web Speech fires 0 results, engage Audio AI fallback
    watchdogIntervalRef.current = setInterval(() => {
      if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
        if (watchdogIntervalRef.current) {
          clearInterval(watchdogIntervalRef.current);
          watchdogIntervalRef.current = null;
        }
        return;
      }

      if (hasReceivedAnyResult) {
        if (watchdogIntervalRef.current) {
          clearInterval(watchdogIntervalRef.current);
          watchdogIntervalRef.current = null;
        }
        return;
      }

      if (audioLevelRef.current >= 5) {
        speechEnergyMs += 250;
        if (speechEnergyMs >= 3500) {
          engageAudioFallback();
        }
      }
    }, 250);

    startInstance();
  };

  const startListening = async () => {
    setMicError(null);
    triggerHaptic(50);

    teardownActiveEngines();
    if (cleanupAudioMeterRef.current) {
      cleanupAudioMeterRef.current();
      cleanupAudioMeterRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    const sessionId = ++listenSessionIdRef.current;
    isListeningIntentRef.current = true;
    setIsListening(true);

    const { stream, error } = await requestMicrophoneStream();
    if (!isMountedRef.current || !isListeningIntentRef.current || sessionId !== listenSessionIdRef.current) {
      if (stream) {
        stream.getTracks().forEach((track) => track.stop());
      }
      return;
    }

    if (error || !stream) {
      setMicError(
        error ||
          (languageRef.current === "hi"
            ? "माइक्रोफ़ोन उपलब्ध नहीं है।"
            : "Microphone access is unavailable.")
      );
      isListeningIntentRef.current = false;
      setIsListening(false);
      return;
    }

    mediaStreamRef.current = stream;

    cleanupAudioMeterRef.current = createAudioLevelMeter(stream, (level) => {
      audioLevelRef.current = level;
      if (isMountedRef.current) {
        setAudioLevel(level);
      }
    });

    const SpeechRecClass = getSpeechRecognitionClass();
    if (SpeechRecClass && !preferAudioFallbackRef.current) {
      startWebSpeechLoop(sessionId, stream);
    } else {
      startContinuousAudioRecorder(sessionId, stream);
    }
  };

  const stopListening = () => {
    isListeningIntentRef.current = false;
    listenSessionIdRef.current += 1;

    if (interimTextRef.current.trim() && isMountedRef.current) {
      commitFinalTranscript(interimTextRef.current);
    }

    teardownActiveEngines();

    if (cleanupAudioMeterRef.current) {
      cleanupAudioMeterRef.current();
      cleanupAudioMeterRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    audioLevelRef.current = 0;
    interimTextRef.current = "";
    if (isMountedRef.current) {
      setAudioLevel(0);
      setInterimText("");
      setIsListening(false);
    }
  };

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      isListeningIntentRef.current = false;
      listenSessionIdRef.current += 1;
      teardownActiveEngines();
      if (cleanupAudioMeterRef.current) {
        cleanupAudioMeterRef.current();
        cleanupAudioMeterRef.current = null;
      }
      if (mediaStreamRef.current) {
        mediaStreamRef.current.getTracks().forEach((track) => track.stop());
        mediaStreamRef.current = null;
      }
    };
  }, []);

  const swapLanguages = () => {
    triggerHaptic(30);
    const prevSrc = sourceLangRef.current;
    const prevTgt = targetLangRef.current;
    sourceLangRef.current = prevTgt;
    targetLangRef.current = prevSrc;
    setSourceLang(prevTgt);
    setTargetLang(prevSrc);

    if (isListeningIntentRef.current) {
      stopListening();
      setTimeout(() => {
        if (isMountedRef.current) {
          startListening();
        }
      }, 200);
    }
  };

  const handleCopyAll = () => {
    const fullText = transcripts
      .map((item) => {
        const itemTgt =
          SUPPORTED_LANGUAGES.find((l) => l.code === item.targetLang) || targetLangRef.current;
        return item.translatedText
          ? `${item.text}\n↳ [${itemTgt.name}]: ${item.translatedText}`
          : item.text;
      })
      .join("\n\n");
    navigator.clipboard.writeText(fullText);
    setCopiedToast(true);
    triggerHaptic(30);
    setTimeout(() => setCopiedToast(false), 2000);
  };

  const handleClear = () => {
    setTranscripts([]);
    interimTextRef.current = "";
    setInterimText("");
    triggerHaptic(30);
  };

  const handleSpeakTranslation = (entry: TranscriptEntry, slow = false) => {
    const entrySrc = SUPPORTED_LANGUAGES.find((l) => l.code === entry.sourceLang) || sourceLang;
    const entryTgt = SUPPORTED_LANGUAGES.find((l) => l.code === entry.targetLang) || targetLang;
    const textToSpeak = entry.translatedText || entry.text;
    const speechCode = entry.translatedText ? entryTgt.speechCode : entrySrc.speechCode;
    setSpeakingEntryId(entry.id);
    const speed = slow ? 0.75 : settings.speechSpeed || 1.0;
    speakText(textToSpeak, speed, () => setSpeakingEntryId(null), undefined, speechCode);
  };

  const handleCopyPronunciation = (guide: string, id: string) => {
    navigator.clipboard.writeText(guide);
    setCopiedPronounceId(id);
    triggerHaptic(30);
    setTimeout(() => setCopiedPronounceId(null), 2000);
  };

  const addDemoPhrase = (text: string) => {
    triggerHaptic(40);
    const src = sourceLangRef.current;
    const tgt = targetLangRef.current;
    const newEntry: TranscriptEntry = {
      id: `t-demo-${Date.now()}`,
      text,
      isInterim: false,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      sourceLang: src.code,
      targetLang: tgt.code,
    };
    setTranscripts((prev) => [...prev, newEntry]);
    translateTranscript(newEntry, src, tgt);
  };

  return (
    <div className="flex flex-col gap-5 pb-12">
      {/* Mode Switcher: Live Captions vs Sign Language Camera & Phrasebook */}
      <div
        role="tablist"
        aria-label={t.nav.contexts.speechTitle}
        className="grid grid-cols-2 gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1.5"
      >
        <button
          id="stt-tab-captions"
          type="button"
          role="tab"
          aria-selected={activeTab === "captions"}
          onClick={() => {
            triggerHaptic(20);
            setActiveTab("captions");
          }}
          className={`touch-target flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
            activeTab === "captions"
              ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          }`}
        >
          <Mic className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.speechToText.tabs.captions}</span>
        </button>

        <button
          id="stt-tab-sign"
          type="button"
          role="tab"
          aria-selected={activeTab === "sign"}
          onClick={() => {
            triggerHaptic(20);
            if (isListening) stopListening();
            setActiveTab("sign");
          }}
          className={`touch-target flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold transition-colors ${
            activeTab === "sign"
              ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-subtle)]"
          }`}
        >
          <Hand className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">{t.speechToText.tabs.signLanguage}</span>
        </button>
      </div>

      {activeTab === "sign" ? (
        <SignLanguagePanel settings={settings} />
      ) : (
        <>
      {/* Top Banner & Language Selection */}
      <div className="flex flex-col gap-4 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-5 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
              <Globe className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {t.speechToText.title}
              </h3>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {t.speechToText.subtitle}
              </p>
            </div>
          </div>

          {/* Caption Size Selector */}
          <div className="flex items-center gap-1 rounded-xl bg-[var(--bg-subtle)] p-1 border border-[var(--border-subtle)]">
            {(["lg", "xl", "2xl"] as const).map((sz) => (
              <button
                key={sz}
                type="button"
                aria-pressed={captionFontSize === sz}
                onClick={() => setCaptionFontSize(sz)}
                className={`rounded-lg px-2.5 py-1 text-xs font-bold uppercase transition-colors ${
                  captionFontSize === sz
                    ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                }`}
              >
                {sz === "lg" ? "L" : sz === "xl" ? "XL" : "2XL"}
              </button>
            ))}
          </div>
        </div>

        {/* Language Selection & Direction Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 items-center gap-2.5 rounded-xl bg-[var(--bg-subtle)] p-3 border border-[var(--border-subtle)]">
          <div className="sm:col-span-5 flex flex-col gap-1">
            <label
              htmlFor="stt-source-lang"
              className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]"
            >
              {t.speechToText.spokenMic}
            </label>
            <select
              id="stt-source-lang"
              aria-label={t.speechToText.spokenMic}
              value={sourceLang.code}
              onChange={(e) => {
                const selected = SUPPORTED_LANGUAGES.find((l) => l.code === e.target.value);
                if (selected) {
                  sourceLangRef.current = selected;
                  setSourceLang(selected);
                  if (isListeningIntentRef.current) {
                    stopListening();
                    setTimeout(() => {
                      if (isMountedRef.current) {
                        startListening();
                      }
                    }, 200);
                  }
                }
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5 text-sm font-semibold text-[var(--text-primary)] focus:border-[var(--accent-border)] focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-2 flex justify-center py-1 sm:py-0">
            <button
              type="button"
              onClick={swapLanguages}
              title={t.speechToText.swapTitle}
              aria-label={t.speechToText.swapTitle}
              className="touch-target flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] text-[var(--accent-text)] transition-transform hover:scale-105 active:scale-95"
            >
              <ArrowRightLeft className="h-5 w-5" aria-hidden="true" />
            </button>
          </div>

          <div className="sm:col-span-5 flex flex-col gap-1">
            <label
              htmlFor="stt-target-lang"
              className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]"
            >
              {t.speechToText.translatedTarget}
            </label>
            <select
              id="stt-target-lang"
              aria-label={t.speechToText.translatedTarget}
              value={targetLang.code}
              onChange={(e) => {
                const selected = SUPPORTED_LANGUAGES.find((l) => l.code === e.target.value);
                if (selected) {
                  targetLangRef.current = selected;
                  setTargetLang(selected);
                  transcripts.forEach((tr) => {
                    const entrySrc =
                      SUPPORTED_LANGUAGES.find((l) => l.code === tr.sourceLang) || sourceLangRef.current;
                    translateTranscript(tr, entrySrc, selected);
                  });
                }
              }}
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2.5 text-sm font-semibold text-[var(--text-primary)] focus:border-[var(--accent-border)] focus:outline-none"
            >
              {SUPPORTED_LANGUAGES.map((lang) => (
                <option key={lang.code} value={lang.code}>
                  {lang.flag} {lang.name} ({lang.nativeName})
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Feature Switches */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-[var(--border-subtle)]">
          <label className="flex items-center gap-2 cursor-pointer text-xs font-semibold text-[var(--text-secondary)]">
            <input
              type="checkbox"
              checked={autoTranslate}
              onChange={(e) => {
                const checked = e.target.checked;
                autoTranslateRef.current = checked;
                setAutoTranslate(checked);
                if (checked) {
                  transcripts.forEach((tr) => {
                    if (!tr.translatedText || tr.targetLang !== targetLangRef.current.code) {
                      const entrySrc =
                        SUPPORTED_LANGUAGES.find((l) => l.code === tr.sourceLang) || sourceLangRef.current;
                      translateTranscript(tr, entrySrc, targetLangRef.current, true);
                    }
                  });
                }
              }}
              className="h-4 w-4 rounded accent-[var(--accent)]"
            />
            <span>{t.speechToText.autoTranslate}</span>
          </label>

          <button
            type="button"
            aria-pressed={dualScreenMode}
            onClick={() => {
              triggerHaptic(30);
              setDualScreenMode(!dualScreenMode);
            }}
            className={`touch-target flex items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-bold transition-colors whitespace-normal text-center leading-tight ${
              dualScreenMode
                ? "bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs"
                : "bg-[var(--bg-subtle)] border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)]"
            }`}
          >
            <RotateCw className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>{dualScreenMode ? t.speechToText.counterActive : t.speechToText.counterInactive}</span>
          </button>
        </div>
      </div>

      {/* Dual Counter Flip Screen Top Half */}
      {dualScreenMode && (
        <div className="rotate-180 rounded-2xl border-2 border-[var(--accent)] bg-[var(--bg-card)] p-4 sm:p-6 text-[var(--text-primary)] shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 mb-3">
            <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              {t.speechToText.counterHeader} ({targetLang.flag}{" "}
              {language === "hi" ? targetLang.nativeName : targetLang.name})
            </span>
            <span className="text-xs text-[var(--text-secondary)]">{t.speechToText.counterFlippedHint}</span>
          </div>
          <div className="max-h-[190px] overflow-y-auto flex flex-col gap-2">
            {transcripts.length > 0 ? (
              <>
                <p className="text-xl sm:text-3xl font-extrabold text-[var(--text-primary)] leading-relaxed break-words">
                  {transcripts[transcripts.length - 1].translatedText ||
                    transcripts[transcripts.length - 1].text}
                </p>
                {transcripts[transcripts.length - 1].pronunciationGuide && (
                  <div className="rounded-xl bg-[var(--bg-subtle)] p-3 border border-[var(--border-subtle)] text-xs sm:text-sm font-semibold text-[var(--text-primary)] flex flex-wrap items-center gap-2">
                    <span className="text-[var(--accent-text)] font-bold shrink-0">
                      {t.speechToText.pronunciationLabel}
                    </span>
                    <span className="font-mono break-words">{transcripts[transcripts.length - 1].pronunciationGuide}</span>
                  </div>
                )}
              </>
            ) : (
              <p className="text-base text-[var(--text-muted)]">{t.speechToText.waitingForSpeech}</p>
            )}
          </div>
        </div>
      )}

      {/* Main Scrolling Captions Stage */}
      <div className="relative flex flex-col rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 sm:p-6 min-h-[300px] sm:min-h-[380px] max-h-[56dvh] sm:max-h-[520px] text-[var(--text-primary)] shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-subtle)] pb-3 sm:pb-4">
          <div className="flex items-center gap-2.5">
            <span
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-xs font-bold border ${
                isListening
                  ? "bg-[var(--accent)] text-[var(--accent-fg)] border-[var(--accent)] shadow-xs"
                  : "bg-[var(--bg-subtle)] text-[var(--text-secondary)] border-[var(--border-subtle)]"
              }`}
            >
              <span className={`h-2 w-2 rounded-full ${isListening ? "bg-white" : "bg-[var(--text-muted)]"}`} />
              {isListening
                ? `${t.speechToText.listeningIn} ${
                    language === "hi" ? sourceLang.nativeName : sourceLang.name.toUpperCase()
                  }...`
                : t.speechToText.standby}
            </span>

            {isListening && (
              <div className="flex items-center gap-1 h-4" aria-hidden="true">
                <span
                  className="w-1 bg-[var(--accent)] rounded-full transition-all duration-75"
                  style={{ height: `${Math.max(6, (audioLevel / 100) * 18)}px` }}
                />
                <span
                  className="w-1 bg-[var(--accent-soft)] rounded-full transition-all duration-75"
                  style={{ height: `${Math.max(10, (audioLevel / 100) * 22)}px` }}
                />
                <span
                  className="w-1 bg-[var(--accent)] rounded-full transition-all duration-75"
                  style={{ height: `${Math.max(8, (audioLevel / 100) * 16)}px` }}
                />
              </div>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyAll}
              title={t.speechToText.copyAll}
              className="touch-target flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 sm:px-3.5 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
            >
              {copiedToast ? <Check className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" /> : <Copy className="h-4 w-4" aria-hidden="true" />}
              <span>{copiedToast ? t.common.copied : t.speechToText.copyAll}</span>
            </button>

            <button
              onClick={handleClear}
              title={t.common.clear}
              aria-label={t.common.clear}
              className="touch-target flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)] transition-colors"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Scrolling Captions Content */}
        <div
          ref={scrollContainerRef}
          aria-live="polite"
          className="flex-1 overflow-y-auto py-4 sm:py-5 pr-1 flex flex-col gap-3.5 sm:gap-4"
        >
          {transcripts.map((entry) => {
            const entrySrc =
              SUPPORTED_LANGUAGES.find((l) => l.code === entry.sourceLang) || sourceLang;
            const entryTgt =
              SUPPORTED_LANGUAGES.find((l) => l.code === entry.targetLang) || targetLang;
            return (
            <div
              key={entry.id}
              className="rounded-xl bg-[var(--bg-subtle)]/55 p-3.5 sm:p-5 border border-[var(--border-subtle)] flex flex-col gap-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)] tabular-nums">
                <span className="flex flex-wrap items-center gap-1.5">
                  <span>
                    {entrySrc.flag} {t.speechToText.originalLabel}
                  </span>
                  {entry.translatedText && (
                    <>
                      <span>→</span>
                      <span className="text-[var(--accent-text)]">
                        {entryTgt.flag} {language === "hi" ? entryTgt.nativeName : entryTgt.name}
                      </span>
                    </>
                  )}
                </span>
                <span>{entry.timestamp}</span>
              </div>

              <p
                className={`font-semibold tracking-wide text-[var(--text-primary)] leading-relaxed break-words ${
                  captionFontSize === "lg"
                    ? "text-base sm:text-lg"
                    : captionFontSize === "xl"
                    ? "text-lg sm:text-xl"
                    : "text-xl sm:text-2xl"
                }`}
              >
                {entry.text}
              </p>

              {autoTranslate && (
                <div className="rounded-xl bg-[var(--bg-card)] p-3.5 sm:p-4 border border-[var(--border-strong)] flex flex-col gap-3">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)] flex items-center gap-1">
                      <Sparkles className="h-3.5 w-3.5 shrink-0" />
                      {entryTgt.flag} {language === "hi" ? entryTgt.nativeName : entryTgt.name}{" "}
                      {t.speechToText.translationLabel}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        onClick={() => handleSpeakTranslation(entry, true)}
                        title={t.speechToText.speakSlowTitle}
                        className="flex min-h-[36px] items-center gap-1 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-2.5 py-1 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] tabular-nums transition-colors"
                      >
                        <Volume2 className="h-3 w-3 text-[var(--accent-text)]" />
                        <span>0.75x</span>
                      </button>
                      <button
                        onClick={() => handleSpeakTranslation(entry, false)}
                        title={t.speechToText.speakTitle}
                        className="flex min-h-[36px] items-center gap-1 rounded-lg bg-[var(--accent)] px-3 py-1 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>
                          {speakingEntryId === entry.id ? t.speechToText.speaking : t.speechToText.speak}
                        </span>
                      </button>
                    </div>
                  </div>

                  {entry.isTranslating ? (
                    <div className="flex items-center gap-2 text-sm text-[var(--accent-text)] py-2">
                      <Sparkles className="h-4 w-4 animate-spin motion-safe-only" />
                      <span>
                        {t.speechToText.translatingInto}{" "}
                        {language === "hi" ? targetLang.nativeName : targetLang.name}...
                      </span>
                    </div>
                  ) : (
                    <p
                      className={`font-bold tracking-wide text-[var(--text-primary)] leading-relaxed break-words ${
                        captionFontSize === "lg"
                          ? "text-lg sm:text-xl"
                          : captionFontSize === "xl"
                          ? "text-xl sm:text-3xl"
                          : "text-2xl sm:text-4xl"
                      }`}
                    >
                      {entry.translatedText || entry.text}
                    </p>
                  )}

                  {entry.pronunciationGuide && (
                    <div className="mt-1 rounded-xl bg-[var(--bg-subtle)]/75 p-3 sm:p-3.5 border border-[var(--border-subtle)] flex flex-col gap-1.5">
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-wider text-[var(--text-secondary)]">
                        <span className="flex items-center gap-1.5 text-[var(--accent-text)]">
                          <span>🗣️</span>
                          <span>
                            {targetLang.code === "ja"
                              ? language === "hi"
                                ? "जापानी रोमाजी और पठन"
                                : "Japanese Romaji & Reading"
                              : targetLang.code === "zh"
                              ? language === "hi"
                                ? "चीनी पिनयिन और पठन"
                                : "Chinese Pinyin & Reading"
                              : targetLang.code === "ko"
                              ? language === "hi"
                                ? "कोरियाई रोमन उच्चारण"
                                : "Korean Romanization"
                              : targetLang.code === "hi"
                              ? language === "hi"
                                ? "हिंदी रोमन उच्चारण"
                                : "Hindi Romanization"
                              : language === "hi"
                              ? `${targetLang.nativeName} उच्चारण मार्गदर्शिका`
                              : `${targetLang.name} Pronunciation Guide`}
                          </span>
                        </span>
                        <button
                          onClick={() => handleCopyPronunciation(entry.pronunciationGuide!, entry.id)}
                          className="flex items-center gap-1 text-[10px] font-bold text-[var(--text-secondary)] hover:text-[var(--text-primary)] px-2 py-1 rounded-md bg-[var(--bg-card)] border border-[var(--border-subtle)]"
                        >
                          {copiedPronounceId === entry.id ? (
                            <>
                              <Check className="h-3 w-3 text-[var(--accent-text)]" />
                              <span className="text-[var(--accent-text)]">{t.common.copied}</span>
                            </>
                          ) : (
                            <>
                              <Copy className="h-3 w-3" />
                              <span>{t.speechToText.copyGuide}</span>
                            </>
                          )}
                        </button>
                      </div>
                      <p className="text-sm sm:text-base font-bold text-[var(--text-primary)] tracking-wide leading-relaxed font-mono break-words">
                        {entry.pronunciationGuide}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </div>
            );
          })}

          {interimText && (
            <div className="rounded-xl bg-[var(--accent-surface)] p-4 sm:p-5 border border-[var(--accent-border)]">
              <div className="text-xs font-bold text-[var(--accent-text)] mb-1">
                {t.speechToText.listeningLivePrefix} {sourceLang.flag}{" "}
                {language === "hi" ? sourceLang.nativeName : sourceLang.name}...
              </div>
              <p
                className={`font-bold tracking-wide text-[var(--text-primary)] leading-relaxed italic break-words ${
                  captionFontSize === "lg"
                    ? "text-lg sm:text-xl"
                    : captionFontSize === "xl"
                    ? "text-xl sm:text-3xl"
                    : "text-2xl sm:text-4xl"
                }`}
              >
                {interimText}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Primary Listen / Stop Button */}
      <button
        id="toggle-listen-btn"
        onClick={isListening ? stopListening : startListening}
        className={`touch-target flex w-full items-center justify-center gap-3 rounded-xl py-4 px-6 text-base sm:text-lg font-bold transition-colors active:scale-98 ${
          isListening
            ? "border border-[var(--danger-border)] bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)]"
            : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
        }`}
      >
        {isListening ? (
          <>
            <Square className="h-5 w-5 fill-current" />
            <span>{t.speechToText.stopListening}</span>
          </>
        ) : (
          <>
            <Mic className="h-5 w-5" />
            <span>
              {t.speechToText.startListening} ({sourceLang.flag}{" "}
              {language === "hi" ? sourceLang.nativeName : sourceLang.name})
            </span>
          </>
        )}
      </button>

      {micError && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--warning-border)] bg-[var(--warning-surface)] p-4 text-xs font-semibold text-[var(--warning-text)]"
        >
          {micError}
        </div>
      )}

      {/* Demo Preset Scenarios Bar */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5">
        <div className="flex items-center gap-2 mb-3">
          <Sparkles className="h-4 w-4 text-[var(--accent-text)]" aria-hidden="true" />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.speechToText.quickPresetsTitle}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {t.speechToText.presets.map((preset, idx) => (
            <button
              key={idx}
              onClick={() => addDemoPhrase(preset.full)}
              className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 text-left transition-colors hover:border-[var(--accent-border)] active:scale-98"
            >
              <span className="text-xs font-bold text-[var(--accent-text)]">{preset.title}</span>
              <p className="text-sm font-medium text-[var(--text-primary)] mt-1">
                {preset.preview}
              </p>
            </button>
          ))}
        </div>
      </div>
        </>
      )}
    </div>
  );
};
