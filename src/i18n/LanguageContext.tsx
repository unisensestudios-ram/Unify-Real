import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from "react";
import { AppLanguage, VoiceConfig } from "../types";
import {
  getStoredAppLanguage,
  setStoredAppLanguage,
  getVoiceConfig,
  normalizeAppLanguage,
} from "./voiceConfig";
import { TRANSLATIONS } from "./translations";
import { setSpeechLanguage } from "../services/speechService";

interface LanguageContextValue {
  language: AppLanguage;
  setLanguage: (lang: AppLanguage) => void;
  voiceConfig: VoiceConfig;
  t: (typeof TRANSLATIONS)[AppLanguage];
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [language, setLanguageState] = useState<AppLanguage>(() => {
    const initial = getStoredAppLanguage();
    setSpeechLanguage(initial);
    return initial;
  });

  useEffect(() => {
    setSpeechLanguage(language);
    setStoredAppLanguage(language);
    if (typeof document !== "undefined") {
      document.documentElement.lang = language === "hi" ? "hi" : "en";
    }
  }, [language]);

  const setLanguage = useCallback((next: AppLanguage) => {
    const normalized = normalizeAppLanguage(next);
    setSpeechLanguage(normalized);
    setStoredAppLanguage(normalized);
    setLanguageState(normalized);
  }, []);

  const voiceConfig = useMemo(() => getVoiceConfig(language), [language]);
  const t = useMemo(() => TRANSLATIONS[language], [language]);

  const value = useMemo<LanguageContextValue>(
    () => ({
      language,
      setLanguage,
      voiceConfig,
      t,
    }),
    [language, setLanguage, voiceConfig, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
};

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    throw new Error("useLanguage must be used within a LanguageProvider");
  }
  return ctx;
}
