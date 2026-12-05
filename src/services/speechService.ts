// Text-to-Speech, Audio Earcons & Speech Accessibility Utilities
import { AppLanguage } from "../types";
import { getStoredAppLanguage, getVoiceConfig, normalizeAppLanguage } from "../i18n/voiceConfig";

let currentSpeechLanguage: AppLanguage = getStoredAppLanguage();

export function setSpeechLanguage(lang: AppLanguage | string): void {
  currentSpeechLanguage = normalizeAppLanguage(lang);
}

export function getSpeechLanguage(): AppLanguage {
  return currentSpeechLanguage;
}

export function getActiveVoiceId(lang?: AppLanguage | string): string {
  return getVoiceConfig(lang ?? currentSpeechLanguage).voiceId;
}

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!audioContext) {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioCtx) {
      audioContext = new AudioCtx();
    }
  }
  if (audioContext && audioContext.state === "suspended") {
    audioContext.resume().catch(() => {});
  }
  return audioContext;
}

let activeSirenOsc: OscillatorNode | null = null;
let activeSirenGain: GainNode | null = null;
let sirenIntervalTimer: any = null;

// Start pulsating 5-second acoustic SOS siren with alternating dual-tones
export function startEmergencySiren(): void {
  try {
    stopEmergencySiren();
    const ctx = getAudioContext();
    if (!ctx) return;

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.22, ctx.currentTime);
    gain.connect(ctx.destination);
    activeSirenGain = gain;

    const osc = ctx.createOscillator();
    osc.type = "sawtooth";
    osc.frequency.setValueAtTime(750, ctx.currentTime);
    osc.connect(gain);
    osc.start();
    activeSirenOsc = osc;

    let toggle = false;
    sirenIntervalTimer = setInterval(() => {
      if (!activeSirenOsc || !ctx) return;
      toggle = !toggle;
      const now = ctx.currentTime;
      activeSirenOsc.frequency.cancelScheduledValues(now);
      activeSirenOsc.frequency.linearRampToValueAtTime(toggle ? 1150 : 720, now + 0.22);
    }, 280);
  } catch (err) {
    console.warn("Emergency siren audio initialization failed:", err);
  }
}

// Stop emergency siren cleanly
export function stopEmergencySiren(): void {
  try {
    if (sirenIntervalTimer) {
      clearInterval(sirenIntervalTimer);
      sirenIntervalTimer = null;
    }
    if (activeSirenOsc) {
      activeSirenOsc.stop();
      activeSirenOsc.disconnect();
      activeSirenOsc = null;
    }
    if (activeSirenGain) {
      activeSirenGain.disconnect();
      activeSirenGain = null;
    }
  } catch (err) {
    // Ignore cleanup error
  }
}

// Play countdown tick beep during 5-second countdown
export function playCountdownBeep(secondsRemaining: number): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    const freq = secondsRemaining <= 1 ? 1200 : 880 + (5 - secondsRemaining) * 60;
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq, now);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);
    osc.start(now);
    osc.stop(now + 0.12);
  } catch {}
}

// Play sound when SOS countdown is cancelled by mistake
export function playCancelSound(): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;
    osc.type = "sine";
    osc.frequency.setValueAtTime(600, now);
    osc.frequency.exponentialRampToValueAtTime(300, now + 0.25);
    gain.gain.setValueAtTime(0.15, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
    osc.start(now);
    osc.stop(now + 0.25);
  } catch {}
}

// Play pleasant accessibility earcon sound cues (for Blind / Low Vision navigation feedback)
export function playEarcon(type: "tap" | "success" | "confirm" | "alert" | "scan" | "navigate" | "wake"): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);

    const now = ctx.currentTime;

    if (type === "wake") {
      // Friendly two-tone upward chime for "Hey Unisense" wake word
      osc.type = "triangle";
      osc.frequency.setValueAtTime(587.33, now); // D5
      osc.frequency.setValueAtTime(880.0, now + 0.1); // A5
      gain.gain.setValueAtTime(0.16, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
      osc.start(now);
      osc.stop(now + 0.28);
    } else if (type === "tap") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(440, now);
      osc.frequency.exponentialRampToValueAtTime(580, now + 0.05);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
      osc.start(now);
      osc.stop(now + 0.05);
    } else if (type === "navigate") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(360, now);
      osc.frequency.exponentialRampToValueAtTime(520, now + 0.08);
      gain.gain.setValueAtTime(0.1, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);
      osc.start(now);
      osc.stop(now + 0.08);
    } else if (type === "success" || type === "confirm") {
      osc.type = "triangle";
      osc.frequency.setValueAtTime(523.25, now); // C5
      osc.frequency.setValueAtTime(659.25, now + 0.08); // E5
      osc.frequency.setValueAtTime(783.99, now + 0.16); // G5
      gain.gain.setValueAtTime(0.15, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.25);
      osc.start(now);
      osc.stop(now + 0.25);
    } else if (type === "scan") {
      osc.type = "sine";
      osc.frequency.setValueAtTime(320, now);
      osc.frequency.exponentialRampToValueAtTime(640, now + 0.1);
      gain.gain.setValueAtTime(0.08, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
      osc.start(now);
      osc.stop(now + 0.1);
    } else if (type === "alert") {
      osc.type = "sawtooth";
      osc.frequency.setValueAtTime(880, now);
      osc.frequency.setValueAtTime(660, now + 0.1);
      gain.gain.setValueAtTime(0.18, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);
      osc.start(now);
      osc.stop(now + 0.22);
    }
  } catch (e) {
    // Graceful silent audio fallback
  }
}

// Announce to Screen Readers via ARIA Live
export function announceToScreenReader(
  message: string,
  priority: "polite" | "assertive" = "polite"
): void {
  if (typeof document === "undefined" || !message) return;
  const targetId =
    priority === "assertive" ? "a11y-assertive-announcer" : "a11y-live-announcer";
  let liveRegion = document.getElementById(targetId);
  if (!liveRegion) {
    liveRegion = document.createElement("div");
    liveRegion.id = targetId;
    liveRegion.setAttribute("aria-live", priority);
    liveRegion.setAttribute("aria-atomic", "true");
    liveRegion.className = "sr-only";
    document.body.appendChild(liveRegion);
  }
  liveRegion.textContent = "";
  setTimeout(() => {
    if (liveRegion) liveRegion.textContent = message;
  }, 50);
}

// Trigger Visual Screen Flash & Haptic vibration for Deaf / Hard of Hearing alerts
export function triggerVisualAlert(durationMs: number = 800): void {
  triggerHaptic([60, 40, 60]);
  if (typeof document !== "undefined") {
    const root = document.getElementById("root") || document.body;
    root.classList.remove("visual-alert-active");
    // Force reflow
    void root.offsetWidth;
    root.classList.add("visual-alert-active");
    setTimeout(() => {
      root.classList.remove("visual-alert-active");
    }, durationMs);
  }
}

// "Describe My Screen" voice command for Blind / Low Vision Mode
export function describeCurrentScreen(
  currentMode: string,
  userProfileName?: string,
  speechSpeed: number = 1.0,
  languageOverride?: AppLanguage,
  onEnd?: () => void
): void {
  const lang = normalizeAppLanguage(languageOverride || currentSpeechLanguage);
  if (isCurrentlySpeaking()) {
    stopSpeaking();
    announceToScreenReader(
      lang === "hi" ? "स्क्रीन विवरण बोलना रोका गया।" : "Screen description stopped.",
      "polite"
    );
    if (onEnd) onEnd();
    return;
  }
  let summary = "";

  if (lang === "hi") {
    const name = userProfileName || "मित्र";
    switch (currentMode) {
      case "home":
        summary = `आप यूनिफ़ाई के होम पेज पर हैं, ${name}। अपनी सुगम्यता प्रोफ़ाइल बनाने के लिए "प्रोफ़ाइल बनाएँ" चुनें, या वॉइस एआई, बोलचाल और अनुवाद, भारतीय सांकेतिक भाषा, ईज़ी रीडर, ध्वनि रक्षक और सुगम्यता ट्रैकर में से किसी भी उपकरण का उपयोग करें। बिना हाथ लगाए चलाने के लिए कभी भी "हे यूनिसेंस" कहें।`;
        break;
      case "profile-setup":
        summary = `आप यूनिफ़ाई प्रोफ़ाइल सेटअप पेज पर हैं, ${name}। यहाँ आप अपनी बुनियादी जानकारी, सुगम्यता प्राथमिकताएँ और अनुभव सेटिंग्स चुनकर सहेज सकते हैं।`;
        break;
      case "accessibility-tracker":
        summary = `आप यूनिफ़ाई के सुगम्यता ट्रैकर में हैं, ${name}। गूगल मैप्स और प्लेसेस पर नज़दीकी प्रमुख स्थल, दर्शनीय स्थान, सुगम शौचालय, पार्किंग, रेस्तरां, अस्पताल, सार्वजनिक स्थान और परिवहन खोजने के लिए वर्तमान जीपीएस उपयोग करें या शहर लिखें। किसी भी स्थान को चुनकर विवरण देखें या मार्ग पाएँ।`;
        break;
      case "voice-ai":
        summary = `आप यूनिसेंस वॉइस साथी मोड में हैं। आप खुलकर बोल सकते हैं या माइक्रोफ़ोन बटन दबाकर यूनिसेंस से हिंदी में बातचीत कर सकते हैं। बातचीत का इतिहास और सुझाए गए उत्तर नीचे दिख रहे हैं।`;
        break;
      case "speech-to-text":
        summary = `आप लाइव बोलचाल और कैप्शन अनुवाद मोड में हैं। बोली गई बात बड़े और स्पष्ट कैप्शन में १५ से अधिक भाषाओं में दिखती और अनुवादित होती है। आप फ़ॉन्ट आकार बदल सकते हैं, पाठ कॉपी कर सकते हैं या काउंटर दृश्य घुमा सकते हैं।`;
        break;
      case "sign-language":
        summary = `आप भारतीय सांकेतिक भाषा (आईएसएल) मोड में हैं। यहाँ चार अनुभाग हैं: कैमरा संकेत पहचान, आईएसएल लर्निंग लाइब्रेरी, पाठ से संकेत खोज और त्वरित संवाद। इसमें आईएसएलआरटीसी के सत्यापित वीडियो संदर्भ शामिल हैं।`;
        break;
      case "easy-reader":
        summary = `आप डिस्लेक्सिया ईज़ी रीडर मोड में हैं। किसी भी कठिन पाठ को चिपकाएँ या दस्तावेज़ की फ़ोटो लें, ताकि वह ३ से ५ शब्दों के आसान हिस्सों, प्रतीकों और बोलकर सुनने के विकल्प के साथ दिखे।`;
        break;
      case "sound-detector":
        summary = `आप ध्वनि और फ़्लैश रक्षक मोड में हैं। यह डेसीबल मीटर अलार्म, दरवाज़े की दस्तक और तेज़ आवाज़ पहचानकर स्क्रीन फ़्लैश और कंपन चेतावनी देता है।`;
        break;
      case "guide":
        summary = `आप सुगम्यता मार्गदर्शिका में हैं। यहाँ दृष्टिबाधित, बधिर, डिस्लेक्सिया, वाक् और मोटर आवश्यकताओं के लिए सुझाव, १-टैप प्रीसेट और आवाज़ कमांड सूची देख या सुन सकते हैं।`;
        break;
      case "info":
        summary = `आप यूनिफ़ाई के जानकारी (INFO) और दिव्यांगता जागरूकता केंद्र में हैं, ${name}। यहाँ विश्व स्वास्थ्य संगठन के वैश्विक आंकड़े, भारतीय जनगणना २०११ के चार्ट और आंकड़े, दिव्यांगता के प्रकार, दैनिक चुनौतियाँ, सामाजिक प्रभाव, यूनिफ़ाई कैसे मदद करता है और सत्यापित संदर्भ लिंक दिए गए हैं।`;
        break;
      default:
        summary = `आप यूनिफ़ाई सुगम्यता ऐप में हैं। सुगम्यता ट्रैकर, वॉइस एआई, कैप्शन, ईज़ी रीडर और मार्गदर्शिका खोलने के लिए "हे यूनिसेंस" कहें या नीचे के बटन उपयोग करें।`;
        break;
    }
  } else {
    const name = userProfileName || "Friend";
    switch (currentMode) {
      case "home":
        summary = `Welcome to UNIFY, ${name}. You are on the Home page. Select Build Profile to personalize your accessibility preferences, or explore Voice AI, Speech and Translation, Indian Sign Language, Easy Reader, Sound Guard, and Accessibility Tracker. Say "Hey Unisense" anytime for hands-free navigation.`;
        break;
      case "profile-setup":
        summary = `You are on the UNIFY Profile Setup page, ${name}. Enter your basic information, choose your accessibility preferences, customize your reading and display settings, and tap Save Profile when ready.`;
        break;
      case "accessibility-tracker":
        summary = `You are in the Accessibility Tracker in UNIFY, ${name}. Use your current GPS location or search an address to explore nearby landmarks, points of interest, accessible washrooms, parking, dining, hospitals, public places, and transport on Google Maps. Select any location to inspect details or compute directions.`;
        break;
      case "voice-ai":
        summary = `You are in UNISENSE Voice Companion mode. You can talk freely or hold the microphone button to converse hands-free with UNISENSE. Conversation history and suggested quick replies are displayed below.`;
        break;
      case "speech-to-text":
        summary = `You are in Live Speech to Text Captions mode. Incoming speech is transcribed into large, scrolling captions on screen across 15 or more languages. You can adjust caption size, copy the transcript, or flip the card for counter conversations.`;
        break;
      case "sign-language":
        summary = `You are in the Indian Sign Language module. It features four sections: Sign-to-Text camera recognition, the ISLRTC-verified ISL Learning Library, Text-to-Sign lookup with ISL grammar notes, and Quick Communication phrases.`;
        break;
      case "easy-reader":
        summary = `You are in Dyslexia Easy Reader mode. Paste any complex text or upload a document to view it in 3-to-5 word chunks with symbol anchors, high-contrast spacing, and one-tap read-aloud support.`;
        break;
      case "sound-detector":
        summary = `You are in Sound and Flash Guard mode. The ambient decibel monitor watches for alarms, door knocks, and loud alerts and flashes your screen with haptic vibration.`;
        break;
      case "guide":
        summary = `You are in the Accessibility Guide. Explore detailed scenarios for Blind, Deaf, Dyslexia, Speech, and Motor disabilities, or tap Read Aloud to listen to the entire guide.`;
        break;
      case "info":
        summary = `You are in the UNIFY INFO and Disability Awareness Centre, ${name}. Explore World Health Organization global disability data, interactive Census of India 2011 charts, types of disabilities, everyday challenges, social impact, how UNIFY helps, and verified reference links.`;
        break;
      default:
        summary = `You are in UNIFY accessibility application. Say "Hey Unisense" or use the bottom navigation to explore Accessibility Tracker, Voice AI, Captions, Easy Reader, and the Guide.`;
        break;
    }
  }

  announceToScreenReader(summary);
  speakText(summary, speechSpeed, onEnd, undefined, getVoiceConfig(lang).speechCode);
}

let activeUtterance: SpeechSynthesisUtterance | null = null;
let activeAudioElement: HTMLAudioElement | null = null;
let ttsAbortController: AbortController | null = null;
let ttsRequestSeq = 0;
let speakingState = false;
const speakingListeners = new Set<(speaking: boolean) => void>();

function notifySpeakingState(next: boolean): void {
  if (speakingState === next) return;
  speakingState = next;
  speakingListeners.forEach((listener) => {
    try {
      listener(next);
    } catch {}
  });
}

export function isCurrentlySpeaking(): boolean {
  if (speakingState) return true;
  if (typeof window !== "undefined" && "speechSynthesis" in window && window.speechSynthesis.speaking) {
    return true;
  }
  return Boolean(activeAudioElement && !activeAudioElement.paused);
}

export function subscribeSpeechState(listener: (speaking: boolean) => void): () => void {
  speakingListeners.add(listener);
  listener(speakingState);
  return () => {
    speakingListeners.delete(listener);
  };
}

// Queue for chunked text reading
let speechQueue: { text: string; rate: number; lang: string; onBoundary?: (charIndex: number) => void; }[] = [];
let isQueueProcessing = false;

function isAppVoiceLocale(langCode?: string): boolean {
  if (!langCode) return true;
  const lower = langCode.toLowerCase();
  return (
    lower === "en" ||
    lower === "en-us" ||
    lower === "en-gb" ||
    lower === "hi" ||
    lower === "hi-in"
  );
}

function speakWithWebSpeech(
  text: string,
  rate: number,
  speechLang: string,
  onEnd?: () => void,
  onBoundary?: (charIndex: number) => void
): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) {
    if (onEnd) onEnd();
    return false;
  }

  try {
    const synth = window.speechSynthesis;
    try {
      synth.cancel();
    } catch {}

    speechQueue = [];
    isQueueProcessing = false;

    const chunks = text.match(/[^.!?।]+[.!?।]+|[^.!?।]+$/g) || [text];

    for (const chunk of chunks) {
      if (chunk.trim()) {
        speechQueue.push({ text: chunk.trim(), rate, lang: speechLang, onBoundary });
      }
    }

    if (speechQueue.length > 0) {
      processSpeechQueue(synth, onEnd);
    } else if (onEnd) {
      onEnd();
    }

    return true;
  } catch (err) {
    console.error("Speech synthesis invocation failed:", err);
    activeUtterance = null;
    if (onEnd) onEnd();
    return false;
  }
}

export function speakText(
  text: string,
  rate: number = 1.0,
  onEnd?: () => void,
  onBoundary?: (charIndex: number) => void,
  lang?: string
): boolean {
  if (typeof window === "undefined") {
    if (onEnd) onEnd();
    return false;
  }

  if (!text || !text.trim()) {
    if (onEnd) onEnd();
    return false;
  }

  stopSpeaking();
  const seq = ++ttsRequestSeq;
  notifySpeakingState(true);

  const wrappedOnEnd = () => {
    if (seq === ttsRequestSeq) {
      notifySpeakingState(false);
    }
    if (onEnd) onEnd();
  };

  // Third-party translation languages (e.g. es-ES, ja-JP, fr-FR) use direct Web Speech locale
  if (lang && !isAppVoiceLocale(lang)) {
    return speakWithWebSpeech(text, rate, lang, wrappedOnEnd, onBoundary);
  }

  const targetAppLang: AppLanguage = lang
    ? normalizeAppLanguage(lang)
    : currentSpeechLanguage;
  const voiceCfg = getVoiceConfig(targetAppLang);
  const clampedRate = Math.max(0.5, Math.min(2.0, rate || 1.0));

  const controller = new AbortController();
  ttsAbortController = controller;

  fetch("/api/tts", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      text,
      language: voiceCfg.language,
      voiceId: voiceCfg.voiceId,
      speed: clampedRate,
    }),
    signal: controller.signal,
  })
    .then(async (res) => {
      if (seq !== ttsRequestSeq) return;
      if (!res.ok) {
        throw new Error(`TTS HTTP ${res.status}`);
      }
      return res.json();
    })
    .then((data) => {
      if (!data || seq !== ttsRequestSeq) return;

      if (data.audioBase64 && data.mimeType) {
        const audio = new Audio(`data:${data.mimeType};base64,${data.audioBase64}`);
        activeAudioElement = audio;
        // ElevenLabs applies speed natively; adjust playbackRate for Gemini WAV or when requested
        if (data.provider !== "elevenlabs") {
          audio.playbackRate = clampedRate;
        }

        let settled = false;
        const finishAudio = () => {
          if (settled) return;
          settled = true;
          if (activeAudioElement === audio) {
            activeAudioElement = null;
          }
          if (seq === ttsRequestSeq) {
            wrappedOnEnd();
          }
        };

        audio.onended = finishAudio;
        audio.onerror = () => {
          if (settled) return;
          settled = true;
          if (activeAudioElement === audio) {
            activeAudioElement = null;
          }
          if (seq === ttsRequestSeq) {
            speakWithWebSpeech(text, clampedRate, voiceCfg.speechCode, wrappedOnEnd, onBoundary);
          }
        };

        audio.play().catch(() => {
          if (settled) return;
          settled = true;
          if (activeAudioElement === audio) {
            activeAudioElement = null;
          }
          if (seq === ttsRequestSeq) {
            speakWithWebSpeech(text, clampedRate, voiceCfg.speechCode, wrappedOnEnd, onBoundary);
          }
        });
        return;
      }

      speakWithWebSpeech(text, clampedRate, voiceCfg.speechCode, wrappedOnEnd, onBoundary);
    })
    .catch((err) => {
      if (err?.name === "AbortError" || seq !== ttsRequestSeq) return;
      speakWithWebSpeech(text, clampedRate, voiceCfg.speechCode, wrappedOnEnd, onBoundary);
    });

  return true;
}

function processSpeechQueue(synth: SpeechSynthesis, finalOnEnd?: () => void) {
  if (speechQueue.length === 0) {
    isQueueProcessing = false;
    activeUtterance = null;
    notifySpeakingState(false);
    if (finalOnEnd) finalOnEnd();
    return;
  }

  isQueueProcessing = true;
  const current = speechQueue.shift();
  if (!current) {
    processSpeechQueue(synth, finalOnEnd);
    return;
  }

  try {
    if (synth.paused) {
      try { synth.resume(); } catch {}
    }

    const utterance = new SpeechSynthesisUtterance(current.text);
    activeUtterance = utterance; // Prevent garbage collection in Chromium
    utterance.rate = Math.max(0.5, Math.min(2.0, current.rate || 1.0));
    utterance.pitch = 1.0;
    utterance.lang = current.lang || getVoiceConfig(currentSpeechLanguage).speechCode;

    // Select suitable voice strictly matching target language
    const voices = synth.getVoices();
    if (voices && voices.length > 0) {
      const langPrefix = utterance.lang.slice(0, 2).toLowerCase();
      const exactMatch = voices.find((v) => v.lang.toLowerCase() === utterance.lang.toLowerCase());
      const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(langPrefix));
      const namedHindiMatch =
        langPrefix === "hi"
          ? voices.find((v) => /hindi|हिन्दी|हिंदी/i.test(v.name))
          : undefined;
      const fallbackDefault =
        langPrefix === "en" ? voices.find((v) => v.default) || voices[0] : undefined;

      const match = exactMatch || prefixMatch || namedHindiMatch || fallbackDefault;
      if (match) {
        utterance.voice = match;
      }
    }

    let hasEnded = false;
    const finishChunk = () => {
      if (!hasEnded) {
        hasEnded = true;
        processSpeechQueue(synth, finalOnEnd);
      }
    };

    if (current.onBoundary) {
      utterance.onboundary = (e) => {
        if (e.charIndex !== undefined && current.onBoundary) {
          current.onBoundary(e.charIndex);
        }
      };
    }

    utterance.onend = () => {
      finishChunk();
    };

    utterance.onerror = (e) => {
      console.warn("TTS playback error or interrupted:", e);
      // Skip error chunk and continue
      finishChunk();
    };

    synth.speak(utterance);
    if (synth.paused) {
      synth.resume();
    }

    // Safety timeout in case onend never fires on some mobile browsers
    const estimatedDurationMs = Math.max(2500, (current.text.length / 12) * 1000 * (1 / (current.rate || 1.0)) + 3000);
    setTimeout(() => {
      if (!hasEnded && (!synth.speaking || !synth.pending)) {
        finishChunk();
      }
    }, estimatedDurationMs);

  } catch (err) {
    console.error("Speech synthesis chunk failed:", err);
    processSpeechQueue(synth, finalOnEnd);
  }
}

export function stopSpeaking(): void {
  ttsRequestSeq++;
  notifySpeakingState(false);
  if (ttsAbortController) {
    try {
      ttsAbortController.abort();
    } catch {}
    ttsAbortController = null;
  }
  if (activeAudioElement) {
    try {
      activeAudioElement.pause();
      activeAudioElement.src = "";
    } catch {}
    activeAudioElement = null;
  }
  activeUtterance = null;
  speechQueue = [];
  isQueueProcessing = false;
  if (typeof window !== "undefined" && "speechSynthesis" in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

export function triggerHaptic(pattern: number | number[] = 40): void {
  if (typeof window !== "undefined" && "navigator" in window && "vibrate" in navigator) {
    try {
      navigator.vibrate(pattern);
    } catch {
      // Ignore vibration error
    }
  }
}

// Check if Speech Recognition API is supported
export function getSpeechRecognitionClass(): any {
  if (typeof window === "undefined") return null;
  return (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition || null;
}

// Request explicit microphone permissions with graceful error handling
export async function requestMicrophoneStream(): Promise<{ stream: MediaStream | null; error: string | null }> {
  const isHi = currentSpeechLanguage === "hi";
  if (typeof navigator === "undefined" || !navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    return {
      stream: null,
      error: isHi
        ? "इस ब्राउज़र या वातावरण में माइक्रोफ़ोन की सुविधा उपलब्ध नहीं है।"
        : "Microphone access is not supported on this browser or environment.",
    };
  }

  try {
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: true,
        noiseSuppression: true,
        autoGainControl: true,
      },
    });
    return { stream, error: null };
  } catch (err: any) {
    console.warn("Microphone access request error:", err);
    let message = isHi
      ? "माइक्रोफ़ोन अनुमति अस्वीकार की गई। कृपया ब्राउज़र सेटिंग्स में माइक्रोफ़ोन की अनुमति दें।"
      : "Microphone access was denied. Please allow microphone permissions in your browser settings.";
    if (err?.name === "NotFoundError" || err?.name === "DevicesNotFoundError") {
      message = isHi
        ? "आपके डिवाइस पर कोई माइक्रोफ़ोन हार्डवेयर नहीं मिला।"
        : "No microphone hardware found on your device.";
    } else if (err?.name === "NotAllowedError" || err?.name === "PermissionDeniedError") {
      message = isHi
        ? "माइक्रोफ़ोन अनुमति अवरुद्ध है। कृपया एड्रेस बार में ताला/कैमरा चिह्न दबाकर अनुमति दें।"
        : "Microphone permission is blocked. Please tap the lock/camera icon in your address bar to allow microphone access.";
    } else if (err?.name === "NotReadableError" || err?.name === "TrackStartError") {
      message = isHi
        ? "माइक्रोफ़ोन वर्तमान में किसी अन्य ऐप या टैब द्वारा उपयोग किया जा रहा है।"
        : "Microphone is currently in use by another application or tab.";
    }
    return { stream: null, error: message };
  }
}

// Create a real-time Audio Level Meter (0 to 100) using Web Audio Analyser
export function createAudioLevelMeter(
  stream: MediaStream,
  onLevelChange: (level: number) => void
): () => void {
  let isRunning = true;
  let animId: number | null = null;
  let sourceNode: MediaStreamAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;

  try {
    const ctx = getAudioContext();
    if (!ctx) return () => {};

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.5;

    sourceNode = ctx.createMediaStreamSource(stream);
    sourceNode.connect(analyser);

    const bufferLength = analyser.frequencyBinCount;
    const dataArray = new Uint8Array(bufferLength);

    const checkAudioLevel = () => {
      if (!isRunning || !analyser) return;
      analyser.getByteFrequencyData(dataArray);

      let sum = 0;
      for (let i = 0; i < bufferLength; i++) {
        sum += dataArray[i];
      }
      const average = sum / bufferLength;
      // Scale from 0-255 to a friendly 0-100 meter with noise gate
      const normalizedLevel = Math.min(100, Math.max(0, Math.round((average / 128) * 100)));
      onLevelChange(normalizedLevel);

      animId = requestAnimationFrame(checkAudioLevel);
    };

    animId = requestAnimationFrame(checkAudioLevel);
  } catch (err) {
    console.warn("Audio level meter initialization failed:", err);
  }

  return () => {
    isRunning = false;
    if (animId) cancelAnimationFrame(animId);
    if (sourceNode) {
      try {
        sourceNode.disconnect();
      } catch {}
    }
    if (analyser) {
      try {
        analyser.disconnect();
      } catch {}
    }
  };
}

