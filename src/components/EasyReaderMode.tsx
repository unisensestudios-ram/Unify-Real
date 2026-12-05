import React, { useState, useRef, useEffect } from "react";
import { AccessibilitySettings, EasyReaderResult, DyslexiaChunk, PlaybackSpeed } from "../types";
import { chunkTextForDyslexia, ocrAndChunkImageForDyslexia } from "../services/geminiService";
import { speakText, stopSpeaking, triggerHaptic } from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import { TRANSLATIONS } from "../i18n/translations";
import {
  BookOpen,
  Camera,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Volume2,
  Smile,
  RefreshCw,
} from "lucide-react";

interface EasyReaderModeProps {
  settings: AccessibilitySettings;
}

export const EasyReaderMode: React.FC<EasyReaderModeProps> = ({ settings }) => {
  const { t, language } = useLanguage();
  const [inputText, setInputText] = useState<string>(t.easyReader.samples[0].text);
  const [isProcessing, setIsProcessing] = useState(false);
  const [readerResult, setReaderResult] = useState<EasyReaderResult | null>(null);
  const [symbolMode, setSymbolMode] = useState<boolean>(true);
  const [playbackSpeed, setPlaybackSpeed] = useState<PlaybackSpeed>(settings.speechSpeed || 1.0);
  const [activeChunkIndex, setActiveChunkIndex] = useState<number | null>(null);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const chunkRefs = useRef<(HTMLDivElement | null)[]>([]);
  const lastLanguageRef = useRef(language);

  const formatGivenText = async (textToFormat: string) => {
    if (!textToFormat.trim()) {
      setErrorMsg(t.easyReader.emptyError);
      return;
    }

    try {
      setErrorMsg(null);
      setIsProcessing(true);
      stopAudio();
      triggerHaptic(40);

      const result = await chunkTextForDyslexia(textToFormat);
      setReaderResult(result);
      setActiveChunkIndex(null);
    } catch (err: any) {
      console.error("Text chunking failed:", err);
      setErrorMsg(t.easyReader.chunkError);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleFormatText = async () => {
    await formatGivenText(inputText);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async () => {
      const base64 = reader.result as string;
      setImagePreview(base64);
      processImageOCR(base64);
    };
    reader.readAsDataURL(file);
  };

  const processImageOCR = async (base64Data: string) => {
    try {
      setErrorMsg(null);
      setIsProcessing(true);
      stopAudio();
      triggerHaptic(50);

      const result = await ocrAndChunkImageForDyslexia(base64Data);
      setReaderResult(result);
      if (result.extractedFullText) {
        setInputText(result.extractedFullText);
      }
      setActiveChunkIndex(null);
    } catch (err: any) {
      console.error("Image OCR failed:", err);
      setErrorMsg(t.easyReader.ocrError);
    } finally {
      setIsProcessing(false);
    }
  };

  const playAllChunks = (startIndex: number = 0) => {
    if (!readerResult || readerResult.chunks.length === 0) return;

    setIsPlayingAudio(true);
    triggerHaptic(30);

    let currentIndex = startIndex;

    const playNext = () => {
      if (currentIndex >= readerResult.chunks.length) {
        setIsPlayingAudio(false);
        setActiveChunkIndex(null);
        return;
      }

      setActiveChunkIndex(currentIndex);

      if (chunkRefs.current[currentIndex]) {
        chunkRefs.current[currentIndex]?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      }

      const chunk = readerResult.chunks[currentIndex];
      speakText(chunk.text, playbackSpeed, () => {
        currentIndex += 1;
        playNext();
      });
    };

    playNext();
  };

  const pauseAudio = () => {
    stopSpeaking();
    setIsPlayingAudio(false);
  };

  const stopAudio = () => {
    stopSpeaking();
    setIsPlayingAudio(false);
    setActiveChunkIndex(null);
  };

  const handleReadChunkSolo = (chunk: DyslexiaChunk, index: number) => {
    triggerHaptic(20);
    setActiveChunkIndex(index);
    speakText(chunk.text, playbackSpeed, () => {
      // Completed solo chunk read
    });
  };

  useEffect(() => {
    if (!readerResult) {
      handleFormatText();
    }
    return () => {
      stopSpeaking();
    };
  }, []);

  useEffect(() => {
    if (lastLanguageRef.current === language) return;
    const prevLang = lastLanguageRef.current;
    lastLanguageRef.current = language;

    const prevSamples = TRANSLATIONS[prevLang].easyReader.samples;
    const matchedIdx = prevSamples.findIndex((s) => s.text.trim() === inputText.trim());
    if (matchedIdx !== -1) {
      const nextText = t.easyReader.samples[matchedIdx].text;
      setInputText(nextText);
      formatGivenText(nextText);
    }
  }, [language, inputText, t]);

  return (
    <div className="flex flex-col gap-5 pb-12">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleImageUpload}
        className="hidden"
      />

      {/* Mode Header */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
              <BookOpen className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-[var(--text-primary)]">
                {t.easyReader.title}
              </h3>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {t.easyReader.subtitle}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Input Section */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          <label
            htmlFor="easy-reader-textarea"
            className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]"
          >
            {t.easyReader.inputLabel}
          </label>

          <button
            id="reader-camera-btn"
            onClick={() => fileInputRef.current?.click()}
            className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-3.5 py-2 text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] active:scale-97 transition-colors whitespace-normal text-center leading-tight"
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.easyReader.photoBtn}</span>
          </button>
        </div>

        <textarea
          id="easy-reader-textarea"
          value={inputText}
          onChange={(e) => setInputText(e.target.value)}
          rows={3}
          placeholder={t.easyReader.placeholder}
          className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] p-4 text-base font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-hidden"
        />

        {imagePreview && (
          <div className="mt-3 flex items-center gap-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-2.5">
            <img
              src={imagePreview}
              alt={t.easyReader.imageCaptured}
              className="h-12 w-12 rounded-lg object-cover border border-[var(--border-subtle)]"
            />
            <span className="text-xs font-medium text-[var(--text-secondary)] flex-1">
              {t.easyReader.imageCaptured}
            </span>
            <button
              type="button"
              onClick={() => setImagePreview(null)}
              className="text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)] px-2 py-1"
            >
              {t.common.clear}
            </button>
          </div>
        )}

        {/* Quick Sample Text Buttons */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold text-[var(--text-muted)] mr-1">
            {t.easyReader.samplePresetsLabel}
          </span>
          {t.easyReader.samples.map((sample, idx) => (
            <button
              key={idx}
              onClick={() => {
                setInputText(sample.text);
                setImagePreview(null);
                formatGivenText(sample.text);
              }}
              className="touch-target rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] transition-colors"
            >
              <span>{sample.icon}</span> {sample.title}
            </button>
          ))}
        </div>

        {/* Primary Format Action Button */}
        <button
          id="format-easy-reader-btn"
          disabled={isProcessing}
          onClick={handleFormatText}
          className={`touch-target mt-5 flex w-full items-center justify-center gap-2 rounded-xl py-4 px-6 text-base font-bold transition-colors active:scale-98 ${
            isProcessing
              ? "bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-not-allowed"
              : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
          }`}
        >
          {isProcessing ? (
            <>
              <RefreshCw className="h-5 w-5 animate-spin motion-safe-only" />
              <span>{t.easyReader.analyzing}</span>
            </>
          ) : (
            <>
              <Sparkles className="h-5 w-5" />
              <span>{t.easyReader.formatBtn}</span>
            </>
          )}
        </button>
      </div>

      {/* Error Message */}
      {errorMsg && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)] p-4 text-xs font-semibold text-[var(--danger-text)]"
        >
          {errorMsg}
        </div>
      )}

      {/* Easy Reader Formatted Output View */}
      {readerResult && readerResult.chunks && readerResult.chunks.length > 0 && (
        <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--bg-card)] p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2.5 sm:gap-3 border-b border-[var(--border-subtle)] pb-4">
            <div className="flex items-center gap-2">
              <button
                id="read-aloud-toggle-btn"
                aria-pressed={isPlayingAudio}
                onClick={() => {
                  if (isPlayingAudio) {
                    pauseAudio();
                  } else {
                    playAllChunks(activeChunkIndex !== null ? activeChunkIndex : 0);
                  }
                }}
                className={`touch-target flex items-center justify-center gap-2 rounded-xl px-4 sm:px-5 py-2.5 text-sm font-bold transition-colors active:scale-97 whitespace-normal text-center leading-tight ${
                  isPlayingAudio
                    ? "bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)]"
                    : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                }`}
              >
                {isPlayingAudio ? (
                  <>
                    <Pause className="h-4 w-4 shrink-0 fill-current" />
                    <span>{t.easyReader.pause}</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 shrink-0 fill-current" />
                    <span>{t.easyReader.readAloud}</span>
                  </>
                )}
              </button>

              <button
                onClick={stopAudio}
                title={t.easyReader.resetTopTitle}
                aria-label={t.easyReader.resetTopTitle}
                className="touch-target flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
              >
                <RotateCcw className="h-4 w-4" />
              </button>
            </div>

            {/* Speed Selector */}
            <div className="flex flex-wrap items-center gap-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
              <span className="text-[11px] font-bold text-[var(--text-muted)] px-2">
                {t.easyReader.speedLabel}
              </span>
              {[
                { speed: 0.75 as PlaybackSpeed, label: "0.75x" },
                { speed: 1.0 as PlaybackSpeed, label: "1.0x" },
                { speed: 1.25 as PlaybackSpeed, label: "1.25x" },
              ].map((item) => (
                <button
                  key={item.speed}
                  aria-pressed={playbackSpeed === item.speed}
                  onClick={() => {
                    setPlaybackSpeed(item.speed);
                    triggerHaptic(20);
                  }}
                  className={`rounded-lg px-2.5 py-1 text-xs font-bold transition-colors tabular-nums ${
                    playbackSpeed === item.speed
                      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>

            {/* Symbol Mode Toggle */}
            <button
              id="toggle-symbol-mode-btn"
              aria-pressed={symbolMode}
              onClick={() => {
                setSymbolMode(!symbolMode);
                triggerHaptic(30);
              }}
              className={`touch-target flex items-center justify-center gap-2 rounded-xl border px-3.5 sm:px-4 py-2 text-xs font-bold transition-colors whitespace-normal text-center leading-tight ${
                symbolMode
                  ? "border-[var(--accent-border)] bg-[var(--accent-surface)] text-[var(--accent-text)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              <Smile className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{symbolMode ? t.easyReader.symbolModeOn : t.easyReader.symbolModeOff}</span>
            </button>
          </div>

          {/* Formatted Phrase Chunks Display */}
          <div className="mt-5 flex flex-col gap-3.5">
            {readerResult.chunks.map((chunk, idx) => {
              const isActive = activeChunkIndex === idx;

              return (
                <div
                  key={chunk.id || idx}
                  ref={(el) => {
                    chunkRefs.current[idx] = el;
                  }}
                  role="button"
                  tabIndex={0}
                  aria-current={isActive ? "true" : undefined}
                  aria-label={`${t.easyReader.readPhraseTitle}: ${chunk.text}`}
                  onClick={() => handleReadChunkSolo(chunk, idx)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      handleReadChunkSolo(chunk, idx);
                    }
                  }}
                  className={`group relative flex items-center justify-between gap-4 rounded-xl p-4 sm:p-5 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent)] ${
                    isActive
                      ? "border-2 border-[var(--accent)] bg-[var(--accent-surface)]"
                      : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] hover:border-[var(--accent-border)]"
                  }`}
                >
                  <div className="flex items-center gap-3 sm:gap-4 flex-1 min-w-0">
                    {symbolMode && chunk.symbol && (
                      <span className="flex h-11 w-11 sm:h-12 sm:w-12 shrink-0 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] text-xl sm:text-2xl">
                        {chunk.symbol}
                      </span>
                    )}

                    <div className="flex-1 min-w-0">
                      <p
                        className={`dyslexia-reading-chunk text-lg sm:text-2xl font-bold tracking-wide leading-relaxed break-words ${
                          isActive ? "text-[var(--text-primary)]" : "text-[var(--text-primary)]"
                        }`}
                        style={{
                          letterSpacing: "0.04em",
                          lineHeight: 1.6,
                        }}
                      >
                        {chunk.text}
                      </p>
                    </div>
                  </div>

                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleReadChunkSolo(chunk, idx);
                    }}
                    title={t.easyReader.readPhraseTitle}
                    aria-label={t.easyReader.readPhraseTitle}
                    className={`touch-target flex h-10 w-10 shrink-0 items-center justify-center rounded-xl transition-colors ${
                      isActive
                        ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                        : "border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                    }`}
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
