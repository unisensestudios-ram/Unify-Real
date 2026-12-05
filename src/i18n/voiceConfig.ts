import { AppLanguage, VoiceConfig } from "../types";

export const APP_LANGUAGE_STORAGE_KEY = "unisense_app_language_v1";

export const VOICE_CONFIG: Record<AppLanguage, VoiceConfig> = {
  en: {
    language: "en",
    speechCode: "en-US",
    voiceId: "UgBBYS2sOqTuMpoF3BR0",
    label: "English",
    nativeLabel: "English",
    flag: "🇬🇧",
    displayOption: "🇬🇧 English",
  },
  hi: {
    language: "hi",
    speechCode: "hi-IN",
    voiceId: "ibbx9zDYGvLgtYzRbqqG",
    label: "Hindi",
    nativeLabel: "हिंदी",
    flag: "🇮🇳",
    displayOption: "🇮🇳 हिंदी (Hindi)",
  },
};

export function normalizeAppLanguage(lang?: string | null): AppLanguage {
  if (lang === "hi" || lang === "hi-IN") return "hi";
  return "en";
}

export function getVoiceConfig(lang?: AppLanguage | string | null): VoiceConfig {
  const normalized = normalizeAppLanguage(lang);
  return VOICE_CONFIG[normalized];
}

export function getStoredAppLanguage(): AppLanguage {
  if (typeof window === "undefined") return "en";
  try {
    const saved = window.localStorage.getItem(APP_LANGUAGE_STORAGE_KEY);
    return normalizeAppLanguage(saved);
  } catch {
    return "en";
  }
}

export function setStoredAppLanguage(lang: AppLanguage): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(APP_LANGUAGE_STORAGE_KEY, normalizeAppLanguage(lang));
  } catch {
    // Ignore storage errors in restricted contexts
  }
}
