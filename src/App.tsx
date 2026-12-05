import React, { useState, useEffect, useRef } from "react";
import { AppMode, AccessibilitySettings, UserProfile } from "./types";
import { Sidebar } from "./components/Sidebar";
import { Header } from "./components/Header";
import { HomeScreen } from "./components/HomeScreen";
import { AccessibilityTrackerMode } from "./components/AccessibilityTrackerMode";
import { SpeechToTextMode } from "./components/SpeechToTextMode";
import { IndianSignLanguageMode } from "./components/IndianSignLanguageMode";
import { EasyReaderMode } from "./components/EasyReaderMode";
import { VoiceAIChatMode } from "./components/VoiceAIChatMode";
import { SoundDetectorMode } from "./components/SoundDetectorMode";
import { GuideMode } from "./components/GuideMode";
import { AccessibilityModal } from "./components/AccessibilityModal";
import { EmergencyPhraseModal } from "./components/EmergencyPhraseModal";
import { SOSModal } from "./components/SOSModal";
import { TutorialModal } from "./components/TutorialModal";
import { UnisenseVoiceBar } from "./components/UnisenseVoiceBar";
import { BottomNavBar } from "./components/BottomNavBar";
import { OnboardingModal } from "./components/OnboardingModal";
import { ProfileSetupPage } from "./components/ProfileSetupPage";
import { InfoMode } from "./components/InfoMode";
import { LogoutConfirmModal } from "./components/LogoutConfirmModal";
import { LoginWelcomeScreen } from "./components/LoginWelcomeScreen";
import { useLanguage } from "./i18n/LanguageContext";
import {
  announceToScreenReader,
  isCurrentlySpeaking,
  stopSpeaking,
} from "./services/speechService";
import { AlertTriangle, ExternalLink } from "lucide-react";

type AuthStatus = "checking" | "authenticated" | "logged_out";

const STORAGE_KEY_PROFILE = "unity_user_profile_v2";
const LEGACY_STORAGE_KEY_PROFILE = "unify_user_profile_v2";
const STORAGE_KEY_SETTINGS = "unisense_user_settings_v4";
const LEGACY_STORAGE_KEY_SETTINGS_V3 = "unisense_user_settings_v3";
const LEGACY_STORAGE_KEY_SETTINGS_V2 = "unity_user_settings_v2";
const LEGACY_STORAGE_KEY_SETTINGS = "unify_user_settings_v2";

export default function App() {
  const { t, language } = useLanguage();
  const [currentMode, setCurrentMode] = useState<AppMode>("home");
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [isOnboardingOpen, setIsOnboardingOpen] = useState(false);
  const [isSOSOpen, setIsSOSOpen] = useState(false);
  const [isTutorialOpen, setIsTutorialOpen] = useState(false);
  const [emergencyPhrase, setEmergencyPhrase] = useState<string | null>(null);
  const [authStatus, setAuthStatus] = useState<AuthStatus>("checking");
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [justLoggedOut, setJustLoggedOut] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isQuotaExceeded, setIsQuotaExceeded] = useState(false);

  useEffect(() => {
    const handleQuotaExceeded = () => setIsQuotaExceeded(true);
    window.addEventListener("gmp-quota-exceeded", handleQuotaExceeded);
    return () => window.removeEventListener("gmp-quota-exceeded", handleQuotaExceeded);
  }, []);

  // Verify persisted server session on load to block unauthorized access after logout
  useEffect(() => {
    let active = true;
    fetch("/api/auth/session", { credentials: "same-origin" })
      .then((res) => (res.ok ? res.json() : { authenticated: false }))
      .then((data) => {
        if (!active) return;
        if (data?.authenticated && typeof data.sessionToken === "string") {
          setSessionToken(data.sessionToken);
          setAuthStatus("authenticated");
        } else {
          setSessionToken(null);
          setAuthStatus("logged_out");
        }
      })
      .catch(() => {
        if (!active) return;
        setSessionToken(null);
        setAuthStatus("logged_out");
      });

    return () => {
      active = false;
    };
  }, []);

  // User Profile state with local persistence
  const [userProfile, setUserProfile] = useState<UserProfile>(() => {
    try {
      const saved =
        localStorage.getItem(STORAGE_KEY_PROFILE) ||
        localStorage.getItem(LEGACY_STORAGE_KEY_PROFILE);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch (e) {
      console.warn("Could not load user profile from storage:", e);
    }
    return {
      name: "",
      disabilityCategory: "deaf",
      disabilities: ["deaf"],
      disabilityLabel: "Deaf / Hard of Hearing",
      onboardingCompleted: false,
      preferredInputMethod: "voice",
    };
  });

  const [settings, setSettings] = useState<AccessibilitySettings>(() => {
    const defaults: AccessibilitySettings = {
      fontSize: "normal",
      textScale: 1.0,
      highContrast: false,
      darkMode: false,
      dyslexicFont: false,
      speechSpeed: 1.0,
      hapticFeedback: true,
      symbolMode: true,
      audioCueSounds: false,
      lineSpacing: "normal",
      colorOverlay: "none",
      reduceMotion: false,
      focusMode: false,
      gestureSensitivity: "medium",
      motorLargeTargets: false,
      visualVibrationAlerts: false,
    };

    try {
      const savedV4 = localStorage.getItem(STORAGE_KEY_SETTINGS);
      if (savedV4) {
        return { ...defaults, ...JSON.parse(savedV4) };
      }
      const savedLegacy =
        localStorage.getItem(LEGACY_STORAGE_KEY_SETTINGS_V3) ||
        localStorage.getItem(LEGACY_STORAGE_KEY_SETTINGS_V2) ||
        localStorage.getItem(LEGACY_STORAGE_KEY_SETTINGS);
      if (savedLegacy) {
        const parsed = JSON.parse(savedLegacy);
        // Preserve all user accessibility settings while initializing the calm Soft Mint + Muted Teal default theme
        return { ...defaults, ...parsed, darkMode: false };
      }
    } catch {}
    return defaults;
  });

  // Home landing page loads by default; users click BUILD PROFILE or Profile nav to open Profile Setup

  // Apply high-contrast theme, dark/light mode, dyslexic font, motor mode & reduce motion classes
  useEffect(() => {
    const root = document.documentElement;
    const body = document.body;

    const isDark = Boolean(settings.darkMode);
    if (isDark) {
      root.classList.add("dark");
      body.classList.add("dark");
    } else {
      root.classList.remove("dark");
      body.classList.remove("dark");
    }

    if (settings.highContrast) {
      root.classList.add("high-contrast-mode");
      body.classList.add("high-contrast-mode");
    } else {
      root.classList.remove("high-contrast-mode");
      body.classList.remove("high-contrast-mode");
    }

    const isDyslexicActive =
      settings.dyslexicFont ||
      userProfile.disabilityCategory === "dyslexia" ||
      userProfile.disabilities?.includes("dyslexia");

    const fontClasses = ["font-opendyslexic", "font-atkinson", "font-lexend", "font-comic-neue", "dyslexic-mode"];
    root.classList.remove(...fontClasses);
    body.classList.remove(...fontClasses);

    if (isDyslexicActive) {
      root.classList.add("dyslexic-mode");
      body.classList.add("dyslexic-mode");

      const fontChoice = settings.fontChoice || "opendyslexic";
      let chosenFontClass = "font-opendyslexic";
      let chosenFontFamily = "'OpenDyslexic', 'Open-Dyslexic', 'Comic Neue', 'Atkinson Hyperlegible', sans-serif";

      if (fontChoice === "opendyslexic") {
        chosenFontClass = "font-opendyslexic";
        chosenFontFamily = "'OpenDyslexic', 'Open-Dyslexic', 'Comic Neue', 'Atkinson Hyperlegible', sans-serif";
      } else if (fontChoice === "atkinson") {
        chosenFontClass = "font-atkinson";
        chosenFontFamily = "'Atkinson Hyperlegible', 'Lexend', sans-serif";
      } else if (fontChoice === "lexend") {
        chosenFontClass = "font-lexend";
        chosenFontFamily = "'Lexend', sans-serif";
      } else if (fontChoice === "comic-neue") {
        chosenFontClass = "font-comic-neue";
        chosenFontFamily = "'Comic Neue', cursive, sans-serif";
      }

      root.classList.add(chosenFontClass);
      body.classList.add(chosenFontClass);
      root.style.setProperty("--app-font-family", chosenFontFamily);
      root.style.setProperty("--app-dyslexia-font", chosenFontFamily);
      body.style.fontFamily = chosenFontFamily;
    } else {
      const defaultFamily = "'Plus Jakarta Sans', 'Lexend', sans-serif";
      root.style.setProperty("--app-font-family", defaultFamily);
      body.style.fontFamily = defaultFamily;
    }

    if (settings.motorLargeTargets || userProfile.disabilities?.includes("motor")) {
      root.classList.add("motor-mode");
    } else {
      root.classList.remove("motor-mode");
    }

    if (settings.reduceMotion) {
      root.classList.add("reduce-motion");
    } else {
      root.classList.remove("reduce-motion");
    }

    root.classList.remove("line-spacing-relaxed", "line-spacing-loose");
    if (settings.lineSpacing === "relaxed") {
      root.classList.add("line-spacing-relaxed");
    } else if (settings.lineSpacing === "loose") {
      root.classList.add("line-spacing-loose");
    }

    // Scale root rem font size so Tailwind typography scales for Low Vision users
    const safeScale = Math.min(1.5, Math.max(0.85, settings.textScale || 1.0));
    root.style.fontSize = `${Math.round(16 * safeScale)}px`;

    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {}
  }, [settings, userProfile]);

  const hasMountedModeRef = useRef(false);
  useEffect(() => {
    if (!hasMountedModeRef.current) {
      hasMountedModeRef.current = true;
      return;
    }
    const modeTitleMap: Record<AppMode, string> = {
      home: t.nav.contexts.homeTitle,
      "profile-setup": t.nav.contexts.profileSetupTitle,
      "accessibility-tracker": t.nav.contexts.trackerTitle,
      "voice-ai": t.nav.contexts.voiceAiTitle,
      "speech-to-text": t.nav.contexts.speechTitle,
      "sign-language": t.nav.contexts.signTitle,
      "easy-reader": t.nav.contexts.readerTitle,
      "sound-detector": t.nav.contexts.soundTitle,
      guide: t.nav.contexts.guideTitle,
      info: t.nav.contexts.infoTitle,
    };
    const title = modeTitleMap[currentMode] || t.nav.contexts.homeTitle;
    announceToScreenReader(title, "polite");
  }, [currentMode, t]);

  useEffect(() => {
    const handleGlobalKeyDown = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      if (isLogoutModalOpen) {
        if (!isLoggingOut) setIsLogoutModalOpen(false);
        return;
      }
      if (emergencyPhrase) {
        setEmergencyPhrase(null);
        return;
      }
      if (isTutorialOpen) {
        stopSpeaking();
        setIsTutorialOpen(false);
        return;
      }
      if (isSettingsOpen) {
        setIsSettingsOpen(false);
        return;
      }
      if (isMobileSidebarOpen) {
        setIsMobileSidebarOpen(false);
        return;
      }
      if (!isSOSOpen && !isOnboardingOpen && isCurrentlySpeaking()) {
        stopSpeaking();
        announceToScreenReader(
          language === "hi" ? "बोलना बंद किया गया।" : "Speech stopped.",
          "polite"
        );
      }
    };
    window.addEventListener("keydown", handleGlobalKeyDown);
    return () => window.removeEventListener("keydown", handleGlobalKeyDown);
  }, [
    isLogoutModalOpen,
    isLoggingOut,
    emergencyPhrase,
    isTutorialOpen,
    isSettingsOpen,
    isMobileSidebarOpen,
    isSOSOpen,
    isOnboardingOpen,
    language,
  ]);

  const updateSettings = (newSettings: Partial<AccessibilitySettings>) => {
    setSettings((prev) => {
      const updated = { ...prev, ...newSettings };
      try {
        localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const updateUserProfile = (partialProfile: Partial<UserProfile>) => {
    setUserProfile((prev) => {
      const updated = { ...prev, ...partialProfile };
      try {
        localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  const handleProfileSave = (
    profile: UserProfile,
    recommendedSettings?: Partial<AccessibilitySettings>
  ) => {
    setUserProfile(profile);
    try {
      localStorage.setItem(STORAGE_KEY_PROFILE, JSON.stringify(profile));
    } catch {}

    if (recommendedSettings) {
      updateSettings(recommendedSettings);
    }
  };

  const handleOnboardingComplete = (
    profile: UserProfile,
    recommendedSettings?: Partial<AccessibilitySettings>
  ) => {
    handleProfileSave(profile, recommendedSettings);

    if (profile.disabilities?.includes("visual") || profile.disabilityCategory === "visual") {
      setCurrentMode("voice-ai");
    } else if (profile.disabilities?.includes("deaf") || profile.disabilityCategory === "deaf") {
      setCurrentMode("speech-to-text");
    } else if (profile.disabilities?.includes("dyslexia") || profile.disabilityCategory === "dyslexia") {
      setCurrentMode("easy-reader");
    } else {
      setCurrentMode("home");
    }

    setIsOnboardingOpen(false);
  };

  const handleSelectMode = (mode: AppMode) => {
    if (authStatus !== "authenticated") {
      setCurrentMode("home");
      return;
    }
    setCurrentMode(mode);
  };

  const handleSignIn = async (displayName: string) => {
    const cleanName = displayName.trim();
    const res = await fetch("/api/auth/login", {
      method: "POST",
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-Requested-With": "XMLHttpRequest",
      },
      body: JSON.stringify({ displayName: cleanName }),
    });
    if (!res.ok) {
      throw new Error("Sign in failed");
    }
    const data = await res.json();
    if (cleanName && cleanName !== userProfile.name) {
      updateUserProfile({ name: cleanName });
    }
    setSessionToken(typeof data.sessionToken === "string" ? data.sessionToken : null);
    setJustLoggedOut(false);
    setCurrentMode("home");
    setAuthStatus("authenticated");
    announceToScreenReader(
      language === "hi"
        ? "यूनिफ़ाई में आपका पुनः स्वागत है।"
        : "Welcome back to UNIFY.",
      "polite"
    );
  };

  const handleConfirmLogout = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);
    try {
      stopSpeaking();
      await fetch("/api/auth/logout", {
        method: "POST",
        credentials: "same-origin",
        headers: {
          "X-Requested-With": "XMLHttpRequest",
          ...(sessionToken ? { Authorization: `Bearer ${sessionToken}` } : {}),
        },
      });
    } catch (err) {
      console.warn("Logout request notice:", err);
    } finally {
      setSessionToken(null);
      setIsLogoutModalOpen(false);
      setIsSettingsOpen(false);
      setIsTutorialOpen(false);
      setIsSOSOpen(false);
      setIsOnboardingOpen(false);
      setIsMobileSidebarOpen(false);
      setEmergencyPhrase(null);
      setCurrentMode("home");
      setJustLoggedOut(true);
      setAuthStatus("logged_out");
      setIsLoggingOut(false);
      announceToScreenReader(t.auth.loggedOutToast, "polite");
    }
  };

  const isDyslexic =
    settings.dyslexicFont ||
    userProfile.disabilityCategory === "dyslexia" ||
    userProfile.disabilities?.includes("dyslexia");

  const getOverlayClass = () => {
    if (!settings.colorOverlay || settings.colorOverlay === "none") return "";
    return `tint-overlay-${settings.colorOverlay}`;
  };

  if (authStatus === "checking") {
    return (
      <div
        id="app-auth-loading"
        className="min-h-screen bg-[var(--bg-canvas)] text-[var(--text-primary)] flex items-center justify-center p-6"
      >
        <div
          role="status"
          aria-live="polite"
          className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-6 py-4 text-sm font-semibold text-[var(--text-secondary)] shadow-xs"
        >
          {language === "hi" ? "लोड हो रहा है..." : "Loading UNIFY..."}
        </div>
      </div>
    );
  }

  if (authStatus !== "authenticated") {
    return (
      <div
        id="app-root-container"
        className={`min-h-screen overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200 relative ${
          isDyslexic ? "dyslexic-mode font-dyslexic" : ""
        }`}
      >
        {settings.colorOverlay && settings.colorOverlay !== "none" && (
          <div
            id="dyslexia-tint-overlay"
            aria-hidden="true"
            className={`fixed inset-0 z-40 pointer-events-none ${getOverlayClass()}`}
          />
        )}
        <div
          id="a11y-live-announcer"
          aria-live="polite"
          aria-atomic="true"
          className="sr-only"
        />
        <div
          id="a11y-assertive-announcer"
          aria-live="assertive"
          aria-atomic="true"
          className="sr-only"
        />
        <LoginWelcomeScreen
          userProfile={userProfile}
          settings={settings}
          onUpdateSettings={updateSettings}
          onSignIn={handleSignIn}
          loggedOutNotice={justLoggedOut}
        />
      </div>
    );
  }

  return (
    <div
      id="app-root-container"
      className={`min-h-screen overflow-x-clip bg-[var(--bg-canvas)] text-[var(--text-primary)] transition-colors duration-200 relative ${
        isDyslexic ? "dyslexic-mode font-dyslexic" : ""
      }`}
    >
      {/* Skip to Main Content Link for Keyboard & Screen Reader Users */}
      <a
        href="#main-content"
        onClick={(e) => {
          e.preventDefault();
          const mainEl = document.getElementById("main-content");
          if (mainEl) {
            mainEl.focus();
            mainEl.scrollIntoView({ behavior: "smooth", block: "start" });
          }
        }}
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:rounded-xl focus:bg-[var(--accent)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-bold focus:text-[var(--accent-fg)] focus:shadow-lg"
      >
        {t.nav.header.skipToMain}
      </a>
      {/* Dyslexia Tinted Reading Overlay */}
      {settings.colorOverlay && settings.colorOverlay !== "none" && (
        <div
          id="dyslexia-tint-overlay"
          aria-hidden="true"
          className={`fixed inset-0 z-40 pointer-events-none ${getOverlayClass()}`}
        />
      )}

      {/* Screen Reader ARIA Live Regions */}
      <div
        id="a11y-live-announcer"
        aria-live="polite"
        aria-atomic="true"
        className="sr-only"
      />
      <div
        id="a11y-assertive-announcer"
        aria-live="assertive"
        aria-atomic="true"
        className="sr-only"
      />

      {/* Fixed Desktop Sidebar & Mobile Drawer */}
      <Sidebar
        currentMode={currentMode}
        onSelectMode={handleSelectMode}
        onOpenProfile={() => handleSelectMode("profile-setup")}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onOpenTutorial={() => setIsTutorialOpen(true)}
        onTriggerEmergency={() => setIsSOSOpen(true)}
        onRequestLogout={() => setIsLogoutModalOpen(true)}
        userProfile={userProfile}
        settings={settings}
        onUpdateSettings={updateSettings}
        isMobileOpen={isMobileSidebarOpen}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
      />

      {/* Main Shell Offset for Sidebar on Desktop */}
      <div className="flex min-h-screen flex-col lg:pl-64 min-w-0">
        <Header
          currentMode={currentMode}
          onNavigateHome={() => handleSelectMode("home")}
          onOpenMobileMenu={() => setIsMobileSidebarOpen(true)}
          settings={settings}
          onUpdateSettings={updateSettings}
          onOpenSettingsModal={() => setIsSettingsOpen(true)}
          onOpenProfileModal={() => handleSelectMode("profile-setup")}
          onRequestLogout={() => setIsLogoutModalOpen(true)}
          onTriggerEmergency={() => setIsSOSOpen(true)}
          userProfile={userProfile}
        />

        {isQuotaExceeded && (
          <div
            role="alert"
            className="sticky top-0 z-50 border-b border-amber-300 bg-amber-50 px-4 py-2.5 text-xs sm:text-sm text-amber-950 dark:border-amber-700/60 dark:bg-amber-950/90 dark:text-amber-100"
          >
            <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 flex-wrap">
              <div className="flex items-center gap-2 min-w-0">
                <AlertTriangle className="h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
                <span>
                  <strong className="font-bold">{t.common.quotaBannerLead}</strong>{" "}
                  {t.common.quotaBannerBody}
                </span>
              </div>
              <a
                href="https://developers.google.com/maps/ai/ai-studio?utm_campaign=gmp_mcp_codeassist_v1_aistudio#quota_exceeded_errors"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-bold underline underline-offset-2 hover:opacity-80 shrink-0"
              >
                <span>{t.common.quotaBannerLink}</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </div>
        )}

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto w-full max-w-6xl 2xl:max-w-7xl min-w-0 flex-1 px-3 pt-4 pb-[calc(5.75rem+env(safe-area-inset-bottom,0px))] sm:px-5 lg:px-6 md:pt-6 lg:pb-12 focus:outline-none"
        >
          {currentMode === "home" && (
            <HomeScreen
              onSelectMode={handleSelectMode}
              settings={settings}
              userProfile={userProfile}
              onOpenOnboarding={() => handleSelectMode("profile-setup")}
              onOpenTutorial={() => setIsTutorialOpen(true)}
              onTriggerEmergency={() => setIsSOSOpen(true)}
              onInstantEmergencyPhrase={(phrase) => setEmergencyPhrase(phrase)}
            />
          )}

          {currentMode === "profile-setup" && (
            <ProfileSetupPage
              userProfile={userProfile}
              settings={settings}
              onSaveProfile={handleProfileSave}
              onSelectMode={handleSelectMode}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onRequestLogout={() => setIsLogoutModalOpen(true)}
            />
          )}

          {currentMode === "accessibility-tracker" && (
            <AccessibilityTrackerMode
              settings={settings}
              userProfile={userProfile}
            />
          )}

          {currentMode === "voice-ai" && (
            <VoiceAIChatMode
              settings={settings}
              userProfile={userProfile}
              onInstantEmergencyPhrase={(phrase) => setEmergencyPhrase(phrase)}
            />
          )}

          {currentMode === "speech-to-text" && (
            <SpeechToTextMode settings={settings} />
          )}

          {currentMode === "sign-language" && (
            <IndianSignLanguageMode settings={settings} />
          )}

          {currentMode === "easy-reader" && (
            <EasyReaderMode settings={settings} />
          )}

          {currentMode === "sound-detector" && (
            <SoundDetectorMode settings={settings} />
          )}

          {currentMode === "guide" && (
            <GuideMode
              settings={settings}
              userProfile={userProfile}
              onSelectMode={handleSelectMode}
              onUpdateSettings={updateSettings}
              onOpenTutorial={() => setIsTutorialOpen(true)}
            />
          )}

          {currentMode === "info" && (
            <InfoMode
              settings={settings}
              onSelectMode={handleSelectMode}
            />
          )}

          {/* Persistent Unisense Voice Assistant Strip */}
          <div className="mt-6">
            <UnisenseVoiceBar
              currentMode={currentMode}
              onSelectMode={handleSelectMode}
              settings={settings}
              onUpdateSettings={updateSettings}
              userProfile={userProfile}
              onTriggerSOS={() => setIsSOSOpen(true)}
              onOpenSettings={() => setIsSettingsOpen(true)}
              onOpenTutorial={() => setIsTutorialOpen(true)}
              isMicLockedGlobally={isOnboardingOpen}
            />
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <BottomNavBar
        currentMode={currentMode}
        onSelectMode={handleSelectMode}
        settings={settings}
        onOpenSettings={() => setIsSettingsOpen(true)}
        onTriggerEmergency={() => setIsSOSOpen(true)}
      />

      {/* Adaptive Onboarding Modal */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        onComplete={handleOnboardingComplete}
        settings={settings}
        onUpdateSettings={updateSettings}
      />

      {/* Interactive UNISENSE Walkthrough Tutorial Modal */}
      <TutorialModal
        isOpen={isTutorialOpen}
        onClose={() => setIsTutorialOpen(false)}
        userProfile={userProfile}
        settings={settings}
      />

      {/* Accessibility Preferences Modal */}
      <AccessibilityModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        settings={settings}
        onUpdateSettings={updateSettings}
        userProfile={userProfile}
        onUpdateProfile={updateUserProfile}
        currentMode={currentMode}
        onOpenProfileSetup={() => {
          setIsSettingsOpen(false);
          setCurrentMode("profile-setup");
        }}
      />

      {/* 112 Emergency SOS Modal */}
      <SOSModal
        isOpen={isSOSOpen}
        onClose={() => setIsSOSOpen(false)}
        userProfile={userProfile}
        settings={settings}
      />

      {/* Large Emergency Phrase Display Overlay */}
      <EmergencyPhraseModal
        phraseText={emergencyPhrase}
        onClose={() => setEmergencyPhrase(null)}
        settings={settings}
      />

      {/* Log Out Confirmation Dialog */}
      <LogoutConfirmModal
        isOpen={isLogoutModalOpen}
        isSubmitting={isLoggingOut}
        onCancel={() => setIsLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
      />
    </div>
  );
}
