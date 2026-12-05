import React, { useState, useEffect, useRef } from "react";
import { UserProfile, AccessibilitySettings } from "../types";
import {
  startEmergencySiren,
  stopEmergencySiren,
  playCountdownBeep,
  playCancelSound,
  speakText,
  stopSpeaking,
  triggerHaptic,
  announceToScreenReader,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import { formatDisabilityLabelForLanguage } from "../i18n/translations";
import {
  PhoneCall,
  X,
  ShieldAlert,
  MapPin,
  Send,
  Copy,
  Check,
  Radio,
  User,
  RotateCcw,
  CheckCircle2,
} from "lucide-react";

interface SOSModalProps {
  isOpen: boolean;
  onClose: () => void;
  userProfile: UserProfile;
  settings: AccessibilitySettings;
}

export const SOSModal: React.FC<SOSModalProps> = ({
  isOpen,
  onClose,
  userProfile,
}) => {
  const { language, t } = useLanguage();
  const [countdown, setCountdown] = useState(5);
  const [callInitiated, setCallInitiated] = useState(false);
  const localizedDisabilityLabel = formatDisabilityLabelForLanguage(
    userProfile.disabilities,
    userProfile.disabilityLabel,
    language
  );
  const [gpsLocation, setGpsLocation] = useState<{
    lat: number | null;
    lng: number | null;
    accuracy?: number;
    error?: string;
  }>({ lat: null, lng: null });
  const [copiedCoords, setCopiedCoords] = useState(false);

  const countdownTimerRef = useRef<any>(null);
  const isCancelledRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOpen) return;

    if ("geolocation" in navigator) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setGpsLocation({
            lat: pos.coords.latitude,
            lng: pos.coords.longitude,
            accuracy: Math.round(pos.coords.accuracy),
          });
        },
        () => {
          setGpsLocation({
            lat: null,
            lng: null,
            error:
              language === "hi"
                ? "स्थान की अनुमति नहीं मिली या उपलब्ध नहीं है"
                : "Location permission denied or unavailable",
          });
        },
        { enableHighAccuracy: true, timeout: 8000 }
      );
    }
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) {
      stopEmergencySiren();
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
      return;
    }

    setCountdown(5);
    setCallInitiated(false);
    isCancelledRef.current = false;

    startEmergencySiren();
    triggerHaptic([100, 50, 100, 50, 200]);
    announceToScreenReader(
      language === "hi"
        ? "अभी ११२ पर कॉल किया जा रहा है। ५ सेकंड की गिनती शुरू हुई। यदि गलती से दब गया हो तो रद्द करें दबाएँ।"
        : "Calling 112 NOW. 5 second countdown started. Tap cancel if pressed by mistake."
    );

    let timeLeft = 5;

    countdownTimerRef.current = setInterval(() => {
      if (isCancelledRef.current) return;
      timeLeft -= 1;
      setCountdown(timeLeft);
      playCountdownBeep(timeLeft);
      triggerHaptic(60);

      if (timeLeft <= 0) {
        clearInterval(countdownTimerRef.current);
        triggerSimulatedEmergencyCall();
      }
    }, 1000);

    return () => {
      stopEmergencySiren();
      if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    };
  }, [isOpen]);

  const triggerSimulatedEmergencyCall = () => {
    stopEmergencySiren();
    setCallInitiated(true);
    triggerHaptic([200, 100, 200, 100, 400]);

    speakText(
      t.modals.sos.speakConnected(userProfile.name || t.common.friend, localizedDisabilityLabel),
      1.1
    );
    announceToScreenReader(
      language === "hi"
        ? "११२ पर कॉल की गई। आपातकालीन डेमो सेवा जुड़ गई है।"
        : "Called 112. Emergency demonstration dispatch connected."
    );
  };

  const handleCancel = () => {
    isCancelledRef.current = true;
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    stopEmergencySiren();
    stopSpeaking();
    playCancelSound();
    triggerHaptic(30);
    announceToScreenReader(
      language === "hi" ? "आपातकालीन सहायता रद्द कर दी गई।" : "Emergency SOS cancelled."
    );
    onClose();
  };

  const handleImmediateCall = () => {
    if (countdownTimerRef.current) clearInterval(countdownTimerRef.current);
    triggerSimulatedEmergencyCall();
  };

  const handleRestartTest = () => {
    setCountdown(5);
    setCallInitiated(false);
    isCancelledRef.current = false;
    startEmergencySiren();
    triggerHaptic([100, 50, 100, 50, 200]);

    let timeLeft = 5;
    countdownTimerRef.current = setInterval(() => {
      if (isCancelledRef.current) return;
      timeLeft -= 1;
      setCountdown(timeLeft);
      playCountdownBeep(timeLeft);
      triggerHaptic(60);

      if (timeLeft <= 0) {
        clearInterval(countdownTimerRef.current);
        triggerSimulatedEmergencyCall();
      }
    }, 1000);
  };

  const handleCopyGPS = () => {
    const locText = gpsLocation.lat && gpsLocation.lng
      ? language === "hi"
        ? `आपातकालीन जीपीएस स्थान: https://maps.google.com/?q=${gpsLocation.lat},${gpsLocation.lng} (सटीकता: ~${gpsLocation.accuracy || 10} मी.) - उपयोगकर्ता: ${userProfile.name || t.common.friend}, ${localizedDisabilityLabel}`
        : `Emergency GPS Coordinates: https://maps.google.com/?q=${gpsLocation.lat},${gpsLocation.lng} (Accuracy: ~${gpsLocation.accuracy || 10}m) - User: ${userProfile.name || "Caller"}, ${localizedDisabilityLabel}`
      : language === "hi"
      ? `${userProfile.name || t.common.friend} की ओर से आपातकालीन चेतावनी। तुरंत सहायता आवश्यक है।`
      : `Emergency Alert from ${userProfile.name || "Citizen"}. Immediate assistance required.`;

    navigator.clipboard.writeText(locText);
    setCopiedCoords(true);
    triggerHaptic(30);
    setTimeout(() => setCopiedCoords(false), 2500);
  };

  const handleSendEmergencySMS = () => {
    const coordsStr = gpsLocation.lat && gpsLocation.lng
      ? `${language === "hi" ? "मेरा जीपीएस" : "My GPS"}: https://maps.google.com/?q=${gpsLocation.lat},${gpsLocation.lng}`
      : language === "hi"
      ? "स्थान उपलब्ध नहीं है"
      : "Location not available";

    const message =
      language === "hi"
        ? `आपातकालीन चेतावनी (सिमुलेटेड): मुझे तुरंत मदद चाहिए! नाम: ${userProfile.name || t.common.friend}, आवश्यकता: ${localizedDisabilityLabel}। ${coordsStr}`
        : `EMERGENCY ALERT (SIMULATED): I need urgent help! Name: ${userProfile.name || "Anonymous"}, Need: ${localizedDisabilityLabel}. ${coordsStr}`;
    const smsUrl = `sms:112?body=${encodeURIComponent(message)}`;
    window.location.href = smsUrl;
  };

  if (!isOpen) return null;

  return (
    <div
      id="sos-emergency-modal"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#19343A]/60 p-3 sm:p-5 backdrop-blur-md overflow-y-auto"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="sos-modal-title"
      aria-describedby="sos-modal-desc"
    >
      <div className="relative w-full max-w-xl max-h-[92dvh] overflow-y-auto rounded-2xl border-2 border-[var(--danger)] bg-[var(--bg-canvas)] shadow-2xl my-auto">
        {/* Top Alert Banner */}
        <div className="bg-[var(--danger)] px-5 py-3.5 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-white" />
            <span id="sos-modal-title" className="text-base sm:text-lg font-extrabold tracking-wider uppercase">
              {!callInitiated ? t.modals.sos.callingNow : t.modals.sos.called112}
            </span>
          </div>
          <button
            id="close-sos-header-btn"
            onClick={handleCancel}
            aria-label={t.common.close}
            className="touch-target flex h-9 w-9 items-center justify-center rounded-xl text-white/90 hover:bg-black/25 hover:text-white transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Main Body */}
        <div className="p-5 sm:p-7">
          {!callInitiated ? (
            <div className="flex flex-col items-center text-center">
              {/* Countdown Ring */}
              <div className="relative my-3 flex h-36 w-36 sm:h-44 sm:w-44 items-center justify-center">
                <div className="motion-safe-only absolute inset-0 animate-ping rounded-full bg-[var(--danger)]/20 duration-1000" />
                <div className="relative flex h-28 w-28 sm:h-36 sm:w-36 flex-col items-center justify-center rounded-full bg-[var(--danger)] text-white shadow-xl">
                  <span className="text-4xl sm:text-5xl font-extrabold tracking-tighter tabular-nums">
                    {countdown}s
                  </span>
                  <span className="text-[11px] font-extrabold uppercase tracking-widest text-white/90">
                    {t.modals.sos.sirenActive}
                  </span>
                </div>
              </div>

              <h2 className="text-2xl sm:text-3xl font-extrabold text-[var(--danger-text)] tracking-tight mt-2">
                {t.modals.sos.callingNow}
              </h2>
              <p id="sos-modal-desc" className="text-sm sm:text-base font-medium text-[var(--text-secondary)] mt-1.5 max-w-md">
                {t.modals.sos.descPrefix} <strong className="text-[var(--text-primary)]">{t.modals.sos.descSeconds}</strong> {t.modals.sos.descSuffix}
              </p>

              {/* Destination Helpline */}
              <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)] px-4 py-1.5 text-xs font-bold text-[var(--danger-text)]">
                <Radio className="h-3.5 w-3.5" />
                <span>{t.modals.sos.targetHelpline}</span>
              </div>

              {/* Action Buttons */}
              <div className="mt-6 flex flex-col sm:flex-row w-full gap-3">
                <button
                  id="cancel-sos-btn"
                  onClick={handleCancel}
                  className="touch-target flex-1 flex items-center justify-center gap-2 rounded-xl border-2 border-[var(--border-strong)] bg-[var(--bg-card)] py-3.5 px-5 text-sm sm:text-base font-extrabold text-[var(--text-primary)] hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer whitespace-normal text-center leading-snug"
                >
                  <X className="h-5 w-5 shrink-0 text-[var(--danger-text)]" />
                  <span>{t.modals.sos.cancelBtn}</span>
                </button>

                <button
                  id="call-immediately-sos-btn"
                  onClick={handleImmediateCall}
                  className="touch-target flex-1 flex items-center justify-center gap-2 rounded-xl bg-[var(--danger)] py-3.5 px-5 text-sm sm:text-base font-extrabold text-white hover:bg-[var(--danger-hover)] transition-colors cursor-pointer whitespace-normal text-center leading-snug"
                >
                  <PhoneCall className="h-5 w-5 shrink-0" />
                  <span>{t.modals.sos.skipCallBtn}</span>
                </button>
              </div>
            </div>
          ) : (
            <div className="flex flex-col gap-4">
              {/* Call Status Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[var(--accent-surface)] p-4 border border-[var(--accent-border)]">
                <div className="flex items-center gap-3">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
                    <CheckCircle2 className="h-7 w-7" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="rounded-lg bg-[var(--bg-card)] border border-[var(--accent-border)] px-2.5 py-0.5 text-[11px] font-bold text-[var(--accent-text)]">
                        {t.modals.sos.simConnected}
                      </span>
                      <span className="text-[11px] font-semibold text-[var(--text-secondary)]">
                        {t.modals.sos.notRealCall}
                      </span>
                    </div>
                    <h3 className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)] mt-0.5">
                      {t.modals.sos.called112}
                    </h3>
                  </div>
                </div>

                <button
                  id="restart-sos-test-btn"
                  onClick={handleRestartTest}
                  title={t.modals.sos.testAgain}
                  className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-[var(--bg-card)] border border-[var(--border-subtle)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)] cursor-pointer whitespace-normal text-center leading-snug"
                >
                  <RotateCcw className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" />
                  <span>{t.modals.sos.testAgain}</span>
                </button>
              </div>

              {/* Caller Medical ID & Accessibility Summary */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" /> {t.modals.sos.infoTransmitted}
                  </span>
                  <span className="text-xs font-bold text-[var(--accent-text)]">
                    {t.modals.sos.simDispatch}
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                  <div className="bg-[var(--bg-subtle)] p-2.5 rounded-xl border border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)] block text-[10px] font-semibold">
                      {t.modals.sos.nameLabel}
                    </span>
                    <strong className="text-sm text-[var(--text-primary)]">
                      {userProfile.name || t.common.friend}
                    </strong>
                  </div>
                  <div className="bg-[var(--bg-subtle)] p-2.5 rounded-xl border border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)] block text-[10px] font-semibold">
                      {t.modals.sos.emergencyNeedLabel}
                    </span>
                    <strong className="text-sm text-[var(--danger-text)]">
                      {localizedDisabilityLabel}
                    </strong>
                  </div>
                  <div className="col-span-2 sm:col-span-1 bg-[var(--bg-subtle)] p-2.5 rounded-xl border border-[var(--border-subtle)]">
                    <span className="text-[var(--text-muted)] block text-[10px] font-semibold">
                      {t.modals.sos.helplineLabel}
                    </span>
                    <strong className="text-sm text-[var(--accent-text)]">
                      {t.modals.sos.helplineValue}
                    </strong>
                  </div>
                </div>
              </div>

              {/* Live GPS Coordinates & Location Sharing */}
              <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4">
                <div className="flex items-center justify-between mb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)] flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-[var(--danger-text)]" /> {t.modals.sos.gpsCoords}
                  </span>
                  {gpsLocation.lat && (
                    <span className="text-[11px] font-bold text-[var(--accent-text)] tabular-nums">
                      {t.modals.sos.gpsAcquired} (~{gpsLocation.accuracy}m)
                    </span>
                  )}
                </div>

                {gpsLocation.lat && gpsLocation.lng ? (
                  <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 bg-[var(--bg-subtle)] p-3 rounded-xl border border-[var(--border-subtle)]">
                    <div>
                      <div className="text-xs font-mono font-bold text-[var(--text-primary)] tabular-nums">
                        Lat: {gpsLocation.lat.toFixed(6)}, Lng: {gpsLocation.lng.toFixed(6)}
                      </div>
                      <div className="text-[11px] text-[var(--text-secondary)]">
                        {t.modals.sos.shareCoords}
                      </div>
                    </div>
                    <div className="flex flex-wrap sm:flex-nowrap items-center gap-2 w-full sm:w-auto">
                      <button
                        onClick={handleCopyGPS}
                        className="touch-target flex-1 sm:flex-initial flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-2 text-xs font-bold text-[var(--text-primary)] hover:border-[var(--accent-border)] cursor-pointer whitespace-normal text-center leading-snug"
                      >
                        {copiedCoords ? <Check className="h-3.5 w-3.5 shrink-0 text-[var(--accent-text)]" /> : <Copy className="h-3.5 w-3.5 shrink-0" />}
                        <span>{copiedCoords ? t.common.copied : t.modals.sos.copyGps}</span>
                      </button>
                      <button
                        onClick={handleSendEmergencySMS}
                        className="touch-target flex-1 sm:flex-initial flex items-center justify-center gap-1.5 rounded-xl bg-[var(--danger)] px-3 py-2 text-xs font-bold text-white hover:bg-[var(--danger-hover)] cursor-pointer whitespace-normal text-center leading-snug"
                      >
                        <Send className="h-3.5 w-3.5 shrink-0" />
                        <span>{t.modals.sos.sendSms}</span>
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="text-xs font-medium text-[var(--danger-text)] p-3 bg-[var(--danger-surface)] border border-[var(--danger-border)] rounded-xl">
                    {gpsLocation.error || t.modals.sos.acquiringGps}
                  </div>
                )}
              </div>

              {/* Dismiss Button */}
              <button
                id="dismiss-sos-btn"
                onClick={() => {
                  stopSpeaking();
                  onClose();
                }}
                className="touch-target w-full rounded-xl bg-[var(--accent)] py-3.5 px-4 text-sm sm:text-base font-extrabold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors cursor-pointer whitespace-normal text-center leading-snug"
              >
                {t.modals.sos.dismissBtn}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
