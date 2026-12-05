import React, { useState, useEffect, useRef } from "react";
import { AccessibilitySettings, UserProfile, VoiceAIChatMessage } from "../types";
import {
  speakText,
  stopSpeaking,
  triggerHaptic,
  getSpeechRecognitionClass,
  requestMicrophoneStream,
  createAudioLevelMeter,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Send,
  Sparkles,
  Bot,
  User,
  RotateCcw,
  Radio,
  Stethoscope,
  Pill,
  Smile,
  AlertCircle,
} from "lucide-react";

interface VoiceAIChatModeProps {
  settings: AccessibilitySettings;
  userProfile: UserProfile;
  onInstantEmergencyPhrase: (phraseText: string) => void;
}

type AiVoiceState = "idle" | "listening" | "thinking" | "speaking";

const PRACTICE_ICONS = [Stethoscope, Pill, Bot, Smile];

export const VoiceAIChatMode: React.FC<VoiceAIChatModeProps> = ({
  settings,
  userProfile,
}) => {
  const { t, language, voiceConfig } = useLanguage();
  const displayName = userProfile.name || t.common.friend;

  const [messages, setMessages] = useState<VoiceAIChatMessage[]>(() => [
    {
      id: "welcome-1",
      sender: "ai",
      text: t.voiceChat.welcomeGreeting(displayName),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      suggestedReplies: [...t.voiceChat.welcomeSuggestions],
    },
  ]);
  const [inputText, setInputText] = useState("");
  const [aiState, setAiState] = useState<AiVoiceState>("idle");
  const [interimTranscript, setInterimTranscript] = useState("");
  const [handsFreeMode, setHandsFreeMode] = useState(false);
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [currentlySpeakingId, setCurrentlySpeakingId] = useState<string | null>(null);
  const [micError, setMicError] = useState<string | null>(null);
  const [liveAudioLevel, setLiveAudioLevel] = useState<number>(0);
  const [activeSuggestions, setActiveSuggestions] = useState<string[]>([
    ...t.voiceChat.initialSuggestions,
  ]);

  const speechTimeoutRef = useRef<any>(null);
  const recognitionRef = useRef<any>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);
  const cleanupAudioMeterRef = useRef<(() => void) | null>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isComponentMounted = useRef(true);
  const currentInterimRef = useRef<string>("");
  const isListeningRef = useRef<boolean>(false);

  useEffect(() => {
    isComponentMounted.current = true;
    return () => {
      isComponentMounted.current = false;
      stopSpeaking();
      stopListening();
    };
  }, []);

  // Reactively translate the initial welcome/reset greeting if user hasn't started a multi-turn chat yet
  useEffect(() => {
    setMessages((prev) => {
      const hasUserTurn = prev.some((m) => m.sender === "user");
      if (hasUserTurn) return prev;
      if (prev.length === 1 && prev[0].id === "welcome-1") {
        return [
          {
            ...prev[0],
            text: t.voiceChat.welcomeGreeting(displayName),
            suggestedReplies: [...t.voiceChat.welcomeSuggestions],
          },
        ];
      }
      if (prev.length === 1 && prev[0].id.startsWith("reset-")) {
        return [
          {
            ...prev[0],
            text: t.voiceChat.resetMessage(displayName),
            suggestedReplies: [...t.voiceChat.resetSuggestions],
          },
        ];
      }
      return prev;
    });
    setMessages((prev) => {
      const hasUserTurn = prev.some((m) => m.sender === "user");
      if (!hasUserTurn) {
        setActiveSuggestions([...t.voiceChat.initialSuggestions]);
      }
      return prev;
    });
  }, [language, displayName, t]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, interimTranscript, aiState]);

  const startListening = async () => {
    setMicError(null);
    setInterimTranscript("");
    currentInterimRef.current = "";
    stopSpeaking();
    setCurrentlySpeakingId(null);
    triggerHaptic(35);
    isListeningRef.current = true;

    if ("speechSynthesis" in window) {
      const u = new SpeechSynthesisUtterance("");
      u.volume = 0;
      window.speechSynthesis.speak(u);
    }

    try {
      const { stream } = await requestMicrophoneStream();
      if (stream && isComponentMounted.current) {
        mediaStreamRef.current = stream;
        if (cleanupAudioMeterRef.current) {
          cleanupAudioMeterRef.current();
        }
        cleanupAudioMeterRef.current = createAudioLevelMeter(stream, (level) => {
          if (isComponentMounted.current) {
            setLiveAudioLevel(level);
          }
        });
      }
    } catch {
      // Optional meter
    }

    const SpeechRecClass = getSpeechRecognitionClass();
    if (!SpeechRecClass) {
      setMicError(t.voiceChat.micNotSupported);
      setAiState("idle");
      isListeningRef.current = false;
      return;
    }

    try {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
      }

      const recognition = new SpeechRecClass();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = voiceConfig.speechCode;

      recognition.onstart = () => {
        if (!isComponentMounted.current) return;
        setAiState("listening");
      };

      recognition.onresult = (event: any) => {
        if (!isComponentMounted.current) return;
        let fullTranscript = "";

        for (let i = 0; i < event.results.length; i++) {
          fullTranscript += event.results[i][0].transcript + " ";
        }

        const combined = fullTranscript.trim();
        if (combined) {
          currentInterimRef.current = combined;
          setInterimTranscript(combined);

          if (speechTimeoutRef.current) {
            clearTimeout(speechTimeoutRef.current);
          }
          speechTimeoutRef.current = setTimeout(() => {
            if (currentInterimRef.current && isComponentMounted.current) {
              const textToSend = currentInterimRef.current.trim();
              currentInterimRef.current = "";
              stopListening();
              handleSendUserMessage(textToSend);
            }
          }, 1400);

          const last = event.results[event.results.length - 1];
          if (last?.isFinal && combined.length > 2) {
            if (speechTimeoutRef.current) {
              clearTimeout(speechTimeoutRef.current);
            }
            speechTimeoutRef.current = setTimeout(() => {
              if (currentInterimRef.current && isComponentMounted.current) {
                const textToSend = currentInterimRef.current.trim();
                currentInterimRef.current = "";
                stopListening();
                handleSendUserMessage(textToSend);
              }
            }, 1000);
          }
        }
      };

      recognition.onerror = (e: any) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          setMicError(t.voiceChat.micDenied);
          isListeningRef.current = false;
          setAiState("idle");
        } else if (e.error !== "no-speech" && e.error !== "aborted") {
          console.warn("Speech Recognition Error:", e.error);
        }
      };

      recognition.onend = () => {
        if (!isComponentMounted.current) return;
        if (isListeningRef.current) {
          if (currentInterimRef.current && currentInterimRef.current.trim()) {
            const textToSend = currentInterimRef.current.trim();
            currentInterimRef.current = "";
            stopListening();
            handleSendUserMessage(textToSend);
          } else {
            try {
              recognition.start();
            } catch {
              setAiState("idle");
              isListeningRef.current = false;
            }
          }
        } else {
          setAiState((prev) => (prev === "listening" ? "idle" : prev));
        }
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.warn("Failed to start speech recognition:", err);
      setMicError(t.voiceChat.micStartupFail);
      setAiState("idle");
      isListeningRef.current = false;
    }
  };

  const stopListening = () => {
    isListeningRef.current = false;
    if (speechTimeoutRef.current) {
      clearTimeout(speechTimeoutRef.current);
      speechTimeoutRef.current = null;
    }
    setAiState((prev) => (prev === "listening" ? "idle" : prev));
    setLiveAudioLevel(0);
    if (cleanupAudioMeterRef.current) {
      cleanupAudioMeterRef.current();
      cleanupAudioMeterRef.current = null;
    }
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {}
      recognitionRef.current = null;
    }
  };

  const toggleMic = () => {
    triggerHaptic(40);
    if (aiState === "listening") {
      stopListening();
    } else {
      startListening();
    }
  };

  const handleSendUserMessage = async (textToSend: string) => {
    if (!textToSend.trim()) return;

    triggerHaptic(30);
    stopSpeaking();
    stopListening();

    const userMsg: VoiceAIChatMessage = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: textToSend.trim(),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setInterimTranscript("");
    setAiState("thinking");

    try {
      const historyPayload = messages.slice(-6).map((m) => ({
        role: m.sender === "user" ? "user" : "assistant",
        content: m.text,
      }));

      const res = await fetch("/api/ai/voice-chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: textToSend.trim(),
          history: historyPayload,
          userProfile,
          settings,
          language,
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned ${res.status}`);
      }

      const data = await res.json();
      const aiReply = data.replyText || t.voiceChat.fallbackReply(displayName);
      const suggestions =
        Array.isArray(data.suggestedReplies) && data.suggestedReplies.length > 0
          ? data.suggestedReplies
          : [...t.voiceChat.defaultFollowups];

      const aiMsg: VoiceAIChatMessage = {
        id: `ai-${Date.now()}`,
        sender: "ai",
        text: aiReply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        suggestedReplies: suggestions,
      };

      setMessages((prev) => [...prev, aiMsg]);
      setActiveSuggestions(suggestions);

      if (voiceOutputEnabled) {
        setAiState("speaking");
        setCurrentlySpeakingId(aiMsg.id);

        speakText(aiReply, settings.speechSpeed, () => {
          if (!isComponentMounted.current) return;
          setAiState("idle");
          setCurrentlySpeakingId(null);

          if (handsFreeMode) {
            setTimeout(() => {
              if (isComponentMounted.current) {
                startListening();
              }
            }, 450);
          }
        });
      } else {
        setAiState("idle");
      }
    } catch (err: any) {
      console.warn("AI Chat generation using client fallback:", err);
      const fallbackReply = t.voiceChat.fallbackReply(displayName);
      const fallbackMsg: VoiceAIChatMessage = {
        id: `ai-fallback-${Date.now()}`,
        sender: "ai",
        text: fallbackReply,
        timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
        suggestedReplies: [...t.voiceChat.fallbackSuggestions],
      };
      setMessages((prev) => [...prev, fallbackMsg]);
      setActiveSuggestions(fallbackMsg.suggestedReplies || []);

      if (voiceOutputEnabled) {
        setAiState("speaking");
        setCurrentlySpeakingId(fallbackMsg.id);
        speakText(fallbackReply, settings.speechSpeed, () => {
          if (!isComponentMounted.current) return;
          setAiState("idle");
          setCurrentlySpeakingId(null);
          if (handsFreeMode) {
            setTimeout(() => {
              if (isComponentMounted.current) {
                startListening();
              }
            }, 450);
          }
        });
      } else {
        setAiState("idle");
      }
    }
  };

  const handleSpeakMessage = (msg: VoiceAIChatMessage) => {
    triggerHaptic(25);
    if (currentlySpeakingId === msg.id) {
      stopSpeaking();
      setCurrentlySpeakingId(null);
      setAiState("idle");
    } else {
      stopSpeaking();
      setCurrentlySpeakingId(msg.id);
      setAiState("speaking");
      speakText(msg.text, settings.speechSpeed, () => {
        setCurrentlySpeakingId(null);
        setAiState("idle");
      });
    }
  };

  const handleClearChat = () => {
    triggerHaptic(40);
    stopSpeaking();
    stopListening();
    const resetMsg: VoiceAIChatMessage = {
      id: `reset-${Date.now()}`,
      sender: "ai",
      text: t.voiceChat.resetMessage(displayName),
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      suggestedReplies: [...t.voiceChat.resetSuggestions],
    };
    setMessages([resetMsg]);
    setActiveSuggestions(resetMsg.suggestedReplies || []);
    setAiState("idle");
  };

  return (
    <div className="flex flex-col gap-4 py-1 pb-6 lg:pb-8">
      {/* Top Interactive Voice Orb & Status Banner */}
      <div className="relative overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          {/* Interactive AI Voice Avatar Orb */}
          <div className="flex items-center gap-3.5 sm:gap-4 min-w-0">
            <div className="relative flex items-center justify-center shrink-0">
              {aiState === "listening" && (
                <div className="absolute h-20 w-20 rounded-full bg-[var(--danger-surface)]" />
              )}
              {aiState === "speaking" && (
                <div className="absolute h-20 w-20 rounded-full bg-[var(--accent-surface)]" />
              )}
              {aiState === "thinking" && (
                <div className="absolute h-20 w-20 rounded-full border-2 border-dashed border-[var(--accent-border)] animate-spin motion-safe-only" />
              )}

              <button
                id="voice-ai-orb-button"
                aria-label={
                  aiState === "listening"
                    ? t.voiceChat.stopListeningTitle
                    : t.voiceChat.speakToAiTitle
                }
                aria-pressed={aiState === "listening"}
                onClick={toggleMic}
                title={
                  aiState === "listening"
                    ? t.voiceChat.stopListeningTitle
                    : t.voiceChat.speakToAiTitle
                }
                className={`relative flex h-16 w-16 items-center justify-center rounded-2xl transition-all active:scale-95 ${
                  aiState === "listening"
                    ? "bg-[var(--danger)] text-white ring-4 ring-[var(--danger-border)]"
                    : aiState === "speaking"
                    ? "bg-[var(--accent)] text-[var(--accent-fg)] ring-4 ring-[var(--accent-border)] shadow-sm"
                    : aiState === "thinking"
                    ? "bg-[var(--bg-subtle)] text-[var(--accent-text)] border border-[var(--accent-border)]"
                    : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-xs"
                }`}
              >
                {aiState === "listening" ? (
                  <Mic className="h-7 w-7" />
                ) : aiState === "speaking" ? (
                  <Volume2 className="h-7 w-7" />
                ) : aiState === "thinking" ? (
                  <Sparkles className="h-7 w-7 animate-spin motion-safe-only" />
                ) : (
                  <Bot className="h-7 w-7" />
                )}
              </button>
            </div>

            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center gap-1 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  <Sparkles className="h-3.5 w-3.5" />
                  {t.voiceChat.eyebrow}
                </span>
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  · {handsFreeMode ? t.voiceChat.handsFreeActive : t.voiceChat.pushToTalk}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] tracking-tight mt-0.5">
                {t.voiceChat.heading}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)]">
                {aiState === "listening" && t.voiceChat.stateListening}
                {aiState === "thinking" && t.voiceChat.stateThinking}
                {aiState === "speaking" && t.voiceChat.stateSpeaking}
                {aiState === "idle" && t.voiceChat.stateIdle}
              </p>
            </div>
          </div>

          {/* Quick Voice Controls */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-start sm:justify-end flex-wrap">
            <button
              id="toggle-hands-free-btn"
              aria-pressed={handsFreeMode}
              onClick={() => {
                triggerHaptic(20);
                setHandsFreeMode(!handsFreeMode);
              }}
              title={t.voiceChat.handsFreeTitle}
              className={`touch-target flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors active:scale-95 whitespace-normal text-center leading-tight ${
                handsFreeMode
                  ? "border-[var(--accent-border)] bg-[var(--accent)] text-[var(--accent-fg)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
              }`}
            >
              <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{handsFreeMode ? t.voiceChat.handsFreeOn : t.voiceChat.handsFreeOff}</span>
            </button>

            <button
              id="toggle-voice-output-btn"
              aria-pressed={voiceOutputEnabled}
              onClick={() => {
                triggerHaptic(20);
                const next = !voiceOutputEnabled;
                setVoiceOutputEnabled(next);
                if (!next) stopSpeaking();
              }}
              title={
                voiceOutputEnabled
                  ? t.voiceChat.voiceActiveTitle
                  : t.voiceChat.voiceMutedTitle
              }
              className="touch-target flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-normal text-center leading-tight"
            >
              {voiceOutputEnabled ? (
                <Volume2 className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" />
              ) : (
                <VolumeX className="h-3.5 w-3.5 shrink-0 text-[var(--text-muted)]" />
              )}
              <span>{voiceOutputEnabled ? t.voiceChat.voiceOn : t.voiceChat.muted}</span>
            </button>

            <button
              id="reset-voice-chat-btn"
              onClick={handleClearChat}
              title={t.voiceChat.clearConversation}
              aria-label={t.voiceChat.clearConversation}
              className="touch-target flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--danger-text)] hover:border-[var(--danger-border)]"
            >
              <RotateCcw className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Microphone Error Notice */}
        {micError && (
          <div
            role="alert"
            className="mt-3 flex flex-wrap sm:flex-nowrap items-start gap-2.5 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)] p-3 text-xs sm:text-sm font-semibold text-[var(--danger-text)]"
          >
            <AlertCircle className="h-5 w-5 shrink-0 mt-0.5" aria-hidden="true" />
            <div className="flex-1 min-w-0">
              <p className="font-bold">{micError}</p>
              <p className="text-[11px] font-medium text-[var(--text-secondary)] mt-0.5">
                {t.voiceChat.micTip}
              </p>
            </div>
            <button
              onClick={startListening}
              className="shrink-0 rounded-lg bg-[var(--danger)] px-3 py-2 text-xs font-bold text-white active:scale-95 whitespace-nowrap"
            >
              {t.voiceChat.tryAgain}
            </button>
          </div>
        )}

        {/* Live Audio Visualizer */}
        {aiState === "listening" && (
          <div className="mt-4 flex flex-col items-center justify-center gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)] p-3">
            <div className="flex items-center gap-1.5 h-6">
              <span
                className="w-1.5 rounded-full bg-[var(--danger)] transition-all duration-75"
                style={{ height: `${Math.max(6, (liveAudioLevel / 100) * 24)}px` }}
              />
              <span
                className="w-1.5 rounded-full bg-[var(--danger)] transition-all duration-75"
                style={{ height: `${Math.max(10, (liveAudioLevel / 100) * 32)}px` }}
              />
              <span
                className="w-1.5 rounded-full bg-[var(--danger)] transition-all duration-75"
                style={{ height: `${Math.max(14, (liveAudioLevel / 100) * 40)}px` }}
              />
              <span
                className="w-1.5 rounded-full bg-[var(--danger)] transition-all duration-75"
                style={{ height: `${Math.max(10, (liveAudioLevel / 100) * 30)}px` }}
              />
              <span
                className="w-1.5 rounded-full bg-[var(--danger)] transition-all duration-75"
                style={{ height: `${Math.max(6, (liveAudioLevel / 100) * 20)}px` }}
              />
              <span className="text-xs font-bold text-[var(--danger-text)] ml-2">
                {t.voiceChat.listeningMic} (
                {liveAudioLevel > 10 ? t.voiceChat.voiceDetected : t.voiceChat.speakNow})
              </span>
            </div>
          </div>
        )}

        {aiState === "speaking" && (
          <div className="mt-4 flex items-center justify-center gap-1.5 h-6 rounded-xl bg-[var(--accent-surface)] border border-[var(--accent-border)] py-4">
            <span className="h-3 w-1.5 rounded-full bg-[var(--accent)]" />
            <span className="h-5 w-1.5 rounded-full bg-[var(--accent)]" />
            <span className="h-4 w-1.5 rounded-full bg-[var(--accent)]" />
            <span className="h-6 w-1.5 rounded-full bg-[var(--accent)]" />
            <span className="h-3 w-1.5 rounded-full bg-[var(--accent)]" />
            <span className="text-xs font-bold text-[var(--accent-text)] ml-2">
              {t.voiceChat.speakingAloud}
            </span>
          </div>
        )}
      </div>

      {/* Practice Topic Presets */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] shrink-0">
          {t.voiceChat.topicsLabel}
        </span>
        {t.voiceChat.practicePrompts.map((item, idx) => {
          const Icon = PRACTICE_ICONS[idx % PRACTICE_ICONS.length];
          return (
            <button
              key={idx}
              onClick={() => handleSendUserMessage(item.prompt)}
              className="touch-target flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-surface)] active:scale-95 transition-colors whitespace-nowrap"
            >
              <Icon className="h-3.5 w-3.5 text-[var(--accent-text)]" />
              <span>{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Main Conversation Stream */}
      <div
        aria-live="polite"
        aria-relevant="additions text"
        className="flex flex-col gap-3.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 sm:p-6 min-h-[280px] sm:min-h-[380px] max-h-[52dvh] sm:max-h-[500px] overflow-y-auto"
      >
        {messages.map((msg) => {
          const isAi = msg.sender === "ai";
          const isSpeakingThis = currentlySpeakingId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isAi ? "items-start" : "items-end"} gap-1.5`}
            >
              <div className="flex items-center gap-2 text-[11px] font-semibold text-[var(--text-muted)] px-1 tabular-nums">
                {isAi ? (
                  <>
                    <Bot className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                    <span>{t.voiceChat.unisenseName}</span>
                  </>
                ) : (
                  <>
                    <span>{userProfile.name || t.common.user}</span>
                    <User className="h-3.5 w-3.5 text-[var(--accent-text)]" />
                  </>
                )}
                <span>· {msg.timestamp}</span>
              </div>

              <div
                className={`relative group max-w-[88%] sm:max-w-[78%] rounded-2xl p-4 sm:p-5 text-base sm:text-lg leading-relaxed transition-all ${
                  isAi
                    ? `bg-[var(--bg-subtle)] text-[var(--text-primary)] border border-[var(--border-subtle)] ${
                        isSpeakingThis ? "ring-2 ring-[var(--accent)]" : ""
                      }`
                    : "bg-[var(--accent)] text-[var(--accent-fg)] border border-transparent font-semibold"
                }`}
              >
                <p className="font-medium">{msg.text}</p>

                {isAi && (
                  <div className="mt-2.5 flex items-center justify-between border-t border-[var(--border-subtle)] pt-2 text-xs">
                    <button
                      onClick={() => handleSpeakMessage(msg)}
                      className="flex items-center gap-1.5 font-bold text-[var(--accent-text)] hover:underline"
                    >
                      {isSpeakingThis ? (
                        <>
                          <VolumeX className="h-3.5 w-3.5" />
                          <span>{t.voiceChat.stopAudio}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="h-3.5 w-3.5" />
                          <span>{t.voiceChat.hearAgain}</span>
                        </>
                      )}
                    </button>
                    {isSpeakingThis && (
                      <span className="text-[11px] font-bold text-[var(--accent-text)]">
                        {t.voiceChat.speakingBadge}
                      </span>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {interimTranscript && (
          <div className="flex flex-col items-end gap-1">
            <span className="text-[11px] font-bold text-[var(--danger-text)]">
              {t.voiceChat.youSpeakingNow}
            </span>
            <div className="max-w-[85%] rounded-2xl border border-dashed border-[var(--danger-border)] bg-[var(--danger-surface)] p-4 text-base font-semibold text-[var(--danger-text)]">
              &ldquo;{interimTranscript}&rdquo;
            </div>
          </div>
        )}

        {aiState === "thinking" && (
          <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] p-2">
            <Sparkles className="h-4 w-4 text-[var(--accent-text)] animate-spin motion-safe-only" />
            <span>{t.voiceChat.generatingResponse}</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Follow-up Quick Reply Chips */}
      {activeSuggestions.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {t.voiceChat.suggestedFollowups}
          </span>
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            {activeSuggestions.map((suggestion, sIdx) => (
              <button
                key={sIdx}
                onClick={() => handleSendUserMessage(suggestion)}
                className="touch-target flex shrink-0 items-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] px-3.5 py-2 text-xs sm:text-sm font-semibold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors active:scale-95 whitespace-nowrap"
              >
                <Sparkles className="h-3.5 w-3.5 shrink-0" />
                <span>&ldquo;{suggestion}&rdquo;</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Voice & Text Input Control Bar */}
      <div className="sticky bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] lg:bottom-4 z-20 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-2 sm:p-3 shadow-lg">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <button
            id="voice-chat-main-mic-btn"
            aria-pressed={aiState === "listening"}
            aria-label={
              aiState === "listening"
                ? t.voiceChat.stopListeningTitle
                : t.voiceChat.speakToAiTitle
            }
            onClick={toggleMic}
            className={`touch-target flex h-12 w-12 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-xl transition-all active:scale-95 ${
              aiState === "listening"
                ? "bg-[var(--danger)] text-white ring-4 ring-[var(--danger-border)]"
                : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
            }`}
            title={
              aiState === "listening"
                ? t.voiceChat.stopListeningTitle
                : t.voiceChat.speakToAiTitle
            }
          >
            {aiState === "listening" ? (
              <MicOff className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Mic className="h-6 w-6" aria-hidden="true" />
            )}
          </button>

          <label htmlFor="voice-ai-text-input" className="sr-only">
            {t.voiceChat.placeholderIdle}
          </label>
          <input
            id="voice-ai-text-input"
            type="text"
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && inputText.trim()) {
                handleSendUserMessage(inputText);
              }
            }}
            placeholder={
              aiState === "listening"
                ? t.voiceChat.placeholderListening
                : t.voiceChat.placeholderIdle
            }
            className="min-w-0 flex-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-input)] px-3 sm:px-4 py-3 text-sm sm:text-base font-medium text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent-border)] focus:outline-hidden"
          />

          <button
            id="voice-ai-send-btn"
            aria-label={t.voiceChat.sendMessage}
            disabled={!inputText.trim() && !interimTranscript.trim()}
            onClick={() => {
              if (inputText.trim()) {
                handleSendUserMessage(inputText);
              } else if (interimTranscript.trim()) {
                const text = interimTranscript.trim();
                currentInterimRef.current = "";
                setInterimTranscript("");
                stopListening();
                handleSendUserMessage(text);
              }
            }}
            className={`touch-target flex h-12 w-12 sm:h-13 sm:w-13 shrink-0 items-center justify-center rounded-xl transition-colors active:scale-95 ${
              inputText.trim() || interimTranscript.trim()
                ? "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
                : "bg-[var(--bg-subtle)] text-[var(--text-muted)] cursor-not-allowed"
            }`}
            title={t.voiceChat.sendMessage}
          >
            <Send className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
