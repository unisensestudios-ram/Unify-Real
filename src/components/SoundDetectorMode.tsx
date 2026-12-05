import React, { useState, useRef, useEffect } from "react";
import { AccessibilitySettings } from "../types";
import { triggerHaptic, triggerVisualAlert, playEarcon } from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import {
  ShieldAlert,
  Play,
  Square,
  Sparkles,
  Activity,
  Trash2,
} from "lucide-react";

interface SoundDetectorModeProps {
  settings: AccessibilitySettings;
}

interface SoundAlertEvent {
  id: string;
  type: "siren" | "alarm" | "knock" | "loud" | "speech";
  title: string;
  decibels: number;
  timestamp: string;
  urgency: "critical" | "warning" | "info";
  icon: string;
}

export const SoundDetectorMode: React.FC<SoundDetectorModeProps> = () => {
  const { language, t } = useLanguage();
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [currentDecibels, setCurrentDecibels] = useState<number>(32);
  const [peakDecibels, setPeakDecibels] = useState<number>(45);
  const [sensitivityThreshold, setSensitivityThreshold] = useState<number>(65);
  const [activeAlert, setActiveAlert] = useState<SoundAlertEvent | null>(null);
  const [alertHistory, setAlertHistory] = useState<SoundAlertEvent[]>(() => [
    {
      id: "init-1",
      type: "knock",
      title:
        language === "hi"
          ? "दरवाज़े पर दस्तक / थपथपाहट पहचानी गई"
          : "Door Knock / Tap Detected",
      decibels: 68,
      timestamp: new Date(Date.now() - 120000).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
      urgency: "info",
      icon: "🚪",
    },
  ]);
  const [hasMicError, setHasMicError] = useState(false);

  useEffect(() => {
    setAlertHistory((prev) =>
      prev.map((item) =>
        item.id === "init-1"
          ? {
              ...item,
              title:
                language === "hi"
                  ? "दरवाज़े पर दस्तक / थपथपाहट पहचानी गई"
                  : "Door Knock / Tap Detected",
            }
          : item
      )
    );
  }, [language]);

  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const lastAlertTimeRef = useRef<number>(0);

  const startMonitoring = async () => {
    setHasMicError(false);
    triggerHaptic(40);
    playEarcon("tap");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
      const audioCtx = new AudioContextClass();
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 512;
      analyser.smoothingTimeConstant = 0.6;

      const source = audioCtx.createMediaStreamSource(stream);
      source.connect(analyser);

      audioContextRef.current = audioCtx;
      analyserRef.current = analyser;
      streamRef.current = stream;
      setIsMonitoring(true);

      const bufferLength = analyser.frequencyBinCount;
      const dataArray = new Uint8Array(bufferLength);

      const processAudio = () => {
        if (!analyserRef.current) return;
        analyserRef.current.getByteFrequencyData(dataArray);

        let sum = 0;
        for (let i = 0; i < bufferLength; i++) {
          sum += dataArray[i];
        }
        const avg = sum / bufferLength;

        const estimatedDb = Math.round(30 + (avg / 255) * 70);
        setCurrentDecibels(estimatedDb);
        setPeakDecibels((prev) => Math.max(prev, estimatedDb));

        const now = Date.now();
        if (estimatedDb >= sensitivityThreshold && now - lastAlertTimeRef.current > 3000) {
          lastAlertTimeRef.current = now;
          let alertType: SoundAlertEvent["type"] = "loud";
          let alertTitle =
            language === "hi" ? "तेज़ ध्वनि पहचानी गई" : "Loud Sound Detected";
          let icon = "🔊";
          let urgency: SoundAlertEvent["urgency"] = "warning";

          if (estimatedDb > 80) {
            alertType = "alarm";
            alertTitle =
              language === "hi"
                ? "आपातकालीन अलार्म / अत्यधिक तेज़ ध्वनि!"
                : "Emergency Alarm / High Peak Sound!";
            icon = "🚨";
            urgency = "critical";
          } else if (estimatedDb > 70) {
            alertType = "knock";
            alertTitle =
              language === "hi"
                ? "दरवाज़े की दस्तक / तेज़ खटखटाहट"
                : "Door Knock / Nearby Bang";
            icon = "🚪";
            urgency = "warning";
          }

          const newEvent: SoundAlertEvent = {
            id: `alert-${Date.now()}`,
            type: alertType,
            title: alertTitle,
            decibels: estimatedDb,
            timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
            urgency,
            icon,
          };

          setActiveAlert(newEvent);
          setAlertHistory((prev) => [newEvent, ...prev.slice(0, 15)]);

          triggerHaptic(100);
          triggerVisualAlert();

          setTimeout(() => {
            setActiveAlert(null);
          }, 3500);
        }

        animationFrameRef.current = requestAnimationFrame(processAudio);
      };

      processAudio();
    } catch (err: any) {
      console.warn("Sound monitoring error:", err);
      setHasMicError(true);
      setIsMonitoring(false);
    }
  };

  const stopMonitoring = () => {
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      try {
        audioContextRef.current.close();
      } catch {}
      audioContextRef.current = null;
    }
    setIsMonitoring(false);
    setCurrentDecibels(30);
  };

  useEffect(() => {
    return () => {
      stopMonitoring();
    };
  }, []);

  const triggerDemoAlert = (
    type: SoundAlertEvent["type"],
    title: string,
    db: number,
    icon: string,
    urgency: SoundAlertEvent["urgency"]
  ) => {
    triggerHaptic(80);
    triggerVisualAlert();
    playEarcon("tap");

    const newEvent: SoundAlertEvent = {
      id: `alert-demo-${Date.now()}`,
      type,
      title,
      decibels: db,
      timestamp: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      urgency,
      icon,
    };

    setActiveAlert(newEvent);
    setAlertHistory((prev) => [newEvent, ...prev.slice(0, 15)]);

    setTimeout(() => {
      setActiveAlert(null);
    }, 4000);
  };

  return (
    <div className="flex flex-col gap-5 pb-16">
      {/* Top Banner */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 transition-colors">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
              <ShieldAlert className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  {t.soundDetector.eyebrow}
                </span>
                <span
                  className={`text-xs font-bold ${
                    isMonitoring ? "text-[var(--accent-text)]" : "text-[var(--text-muted)]"
                  }`}
                >
                  · {isMonitoring ? t.soundDetector.active : t.soundDetector.standby}
                </span>
              </div>
              <h2 className="text-xl font-bold text-[var(--text-primary)] mt-0.5">
                {t.soundDetector.title}
              </h2>
            </div>
          </div>

          <button
            aria-pressed={isMonitoring}
            onClick={isMonitoring ? stopMonitoring : startMonitoring}
            className={`touch-target flex w-full sm:w-auto items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-bold transition-colors active:scale-98 whitespace-normal text-center leading-tight ${
              isMonitoring
                ? "border border-[var(--danger-border)] bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)]"
                : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] shadow-xs"
            }`}
          >
            {isMonitoring ? (
              <>
                <Square className="h-4 w-4 shrink-0 fill-current" />
                <span>{t.soundDetector.stopMonitor}</span>
              </>
            ) : (
              <>
                <Play className="h-4 w-4 shrink-0 fill-current" />
                <span>{t.soundDetector.startGuard}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Active Critical Sound Alert Banner */}
      {activeAlert && (
        <div
          role="alert"
          aria-live="assertive"
          className={`rounded-2xl border-2 p-5 flex flex-wrap items-center justify-between gap-3 transition-colors ${
            activeAlert.urgency === "critical"
              ? "border-[var(--danger)] bg-[var(--danger-surface)] text-[var(--danger-text)]"
              : "border-[var(--warning-border)] bg-[var(--warning-surface)] text-[var(--warning-text)]"
          }`}
        >
          <div className="flex items-center gap-4">
            <span className="text-4xl">{activeAlert.icon}</span>
            <div>
              <span className="text-xs font-bold uppercase tracking-wider tabular-nums">
                {activeAlert.urgency === "critical"
                  ? t.soundDetector.criticalAlert
                  : t.soundDetector.soundEvent}{" "}
                ({activeAlert.decibels} dB)
              </span>
              <h3 className="text-xl font-bold text-[var(--text-primary)]">{activeAlert.title}</h3>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {t.soundDetector.detectedAt} {activeAlert.timestamp}
              </p>
            </div>
          </div>

          <span className="rounded-xl border border-current px-3 py-1.5 text-xs font-bold">
            {t.soundDetector.visualFlashTriggered}
          </span>
        </div>
      )}

      {/* Decibel Meter & Live Audio Level Stage */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-4 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <Activity className="h-5 w-5 shrink-0 text-[var(--accent-text)]" />
            <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
              {t.soundDetector.meterTitle}
            </h3>
          </div>
          <span className="text-xs font-bold text-[var(--text-secondary)] tabular-nums">
            {t.soundDetector.peakLabel} {peakDecibels} dB
          </span>
        </div>

        {/* Large Decibel Readout */}
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="text-5xl sm:text-6xl font-bold text-[var(--text-primary)] tracking-tight tabular-nums">
            {currentDecibels}
          </span>
          <span className="text-lg font-bold text-[var(--accent-text)]">{t.soundDetector.dbUnit}</span>
          <span className="ml-auto text-xs font-semibold text-[var(--text-secondary)]">
            {t.soundDetector.statusLabel}{" "}
            <strong className="text-[var(--text-primary)]">
              {currentDecibels < 45
                ? t.soundDetector.statusQuiet
                : currentDecibels < 70
                ? t.soundDetector.statusNormal
                : currentDecibels < 85
                ? t.soundDetector.statusLoud
                : t.soundDetector.statusAlarm}
            </strong>
          </span>
        </div>

        {/* Visual Level Bar */}
        <div
          role="progressbar"
          aria-label={t.soundDetector.meterTitle}
          aria-valuenow={currentDecibels}
          aria-valuemin={20}
          aria-valuemax={100}
          aria-valuetext={`${currentDecibels} dB`}
          className="relative w-full h-5 rounded-full bg-[var(--bg-subtle)] border border-[var(--border-subtle)] overflow-hidden flex items-center p-0.5"
        >
          <div
            className={`h-full rounded-full transition-all duration-100 ${
              currentDecibels > 80
                ? "bg-[var(--danger)]"
                : currentDecibels > 65
                ? "bg-amber-400"
                : "bg-[var(--accent)]"
            }`}
            style={{
              width: `${Math.min(100, Math.max(5, ((currentDecibels - 20) / 80) * 100))}%`,
            }}
          />

          <div
            aria-hidden="true"
            className="absolute top-0 bottom-0 w-1 bg-[var(--danger)] z-10"
            style={{
              left: `${Math.min(100, Math.max(5, ((sensitivityThreshold - 20) / 80) * 100))}%`,
            }}
            title={
              language === "hi"
                ? `चेतावनी सीमा (${sensitivityThreshold} dB)`
                : `Alert Trigger Line (${sensitivityThreshold} dB)`
            }
          />
        </div>

        {/* Sensitivity Trigger Slider */}
        <div className="rounded-xl bg-[var(--bg-subtle)] p-4 border border-[var(--border-subtle)] flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="sound-threshold-slider"
              className="text-xs font-semibold text-[var(--text-primary)]"
            >
              {t.soundDetector.thresholdLabel}{" "}
              <strong className="text-[var(--accent-text)] tabular-nums">
                {sensitivityThreshold} dB
              </strong>
            </label>
            <span className="text-[11px] text-[var(--text-secondary)]">
              {sensitivityThreshold <= 60
                ? t.soundDetector.sensHigh
                : t.soundDetector.sensStandard}
            </span>
          </div>
          <input
            id="sound-threshold-slider"
            type="range"
            min="45"
            max="90"
            step="5"
            value={sensitivityThreshold}
            aria-valuetext={`${sensitivityThreshold} dB`}
            onChange={(e) => setSensitivityThreshold(parseInt(e.target.value))}
            className="w-full accent-[var(--accent)] cursor-pointer"
          />
          <div className="flex flex-wrap sm:flex-nowrap justify-between gap-x-3 gap-y-1 text-[11px] font-medium text-[var(--text-muted)] tabular-nums">
            <span>{t.soundDetector.scaleWhisper}</span>
            <span>{t.soundDetector.scaleKnock}</span>
            <span>{t.soundDetector.scaleAlarm}</span>
          </div>
        </div>
      </div>

      {hasMicError && (
        <div
          role="alert"
          className="rounded-xl border border-[var(--warning-border)] bg-[var(--warning-surface)] p-4 text-xs font-semibold text-[var(--warning-text)]"
        >
          {t.soundDetector.micDenied}
        </div>
      )}

      {/* Simulated Sound Scenarios */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col gap-3">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-[var(--accent-text)]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-secondary)]">
            {t.soundDetector.simulateHeading}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            onClick={() =>
              triggerDemoAlert("alarm", t.soundDetector.demos.fireAlert, 92, "🚨", "critical")
            }
            className="touch-target flex items-center gap-3 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)] p-3.5 text-left transition-colors hover:border-[var(--danger)] active:scale-98"
          >
            <span className="text-2xl">🚨</span>
            <div>
              <h4 className="text-xs font-bold text-[var(--danger-text)]">
                {t.soundDetector.demos.fireTitle}
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {t.soundDetector.demos.fireMeta}
              </p>
            </div>
          </button>

          <button
            onClick={() =>
              triggerDemoAlert("knock", t.soundDetector.demos.knockAlert, 72, "🚪", "warning")
            }
            className="touch-target flex items-center gap-3 rounded-xl border border-[var(--warning-border)] bg-[var(--warning-surface)] p-3.5 text-left transition-colors hover:border-[var(--accent-border)] active:scale-98"
          >
            <span className="text-2xl">🚪</span>
            <div>
              <h4 className="text-xs font-bold text-[var(--warning-text)]">
                {t.soundDetector.demos.knockTitle}
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {t.soundDetector.demos.knockMeta}
              </p>
            </div>
          </button>

          <button
            onClick={() =>
              triggerDemoAlert("siren", t.soundDetector.demos.sirenAlert, 88, "🚑", "critical")
            }
            className="touch-target flex items-center gap-3 rounded-xl border border-[var(--danger-border)] bg-[var(--danger-surface)] p-3.5 text-left transition-colors hover:border-[var(--danger)] active:scale-98"
          >
            <span className="text-2xl">🚑</span>
            <div>
              <h4 className="text-xs font-bold text-[var(--danger-text)]">
                {t.soundDetector.demos.sirenTitle}
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {t.soundDetector.demos.sirenMeta}
              </p>
            </div>
          </button>

          <button
            onClick={() =>
              triggerDemoAlert("loud", t.soundDetector.demos.dogAlert, 76, "🐕", "warning")
            }
            className="touch-target flex items-center gap-3 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-3.5 text-left transition-colors hover:border-[var(--accent)] active:scale-98"
          >
            <span className="text-2xl">🐕</span>
            <div>
              <h4 className="text-xs font-bold text-[var(--accent-text)]">
                {t.soundDetector.demos.dogTitle}
              </h4>
              <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
                {t.soundDetector.demos.dogMeta}
              </p>
            </div>
          </button>
        </div>
      </div>

      {/* Sound Alert Event Log */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 flex flex-col gap-3">
        <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
          <h3 className="text-sm font-bold text-[var(--text-primary)]">
            {t.soundDetector.historyHeading}
          </h3>
          {alertHistory.length > 0 && (
            <button
              onClick={() => {
                triggerHaptic(20);
                setAlertHistory([]);
              }}
              className="flex items-center gap-1 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--text-primary)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{t.soundDetector.clearLog}</span>
            </button>
          )}
        </div>

        <div className="flex flex-col gap-2 max-h-60 overflow-y-auto">
          {alertHistory.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)] py-3 text-center">
              {t.soundDetector.emptyHistory}
            </p>
          ) : (
            alertHistory.map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-subtle)] p-3 border border-[var(--border-subtle)]"
              >
                <div className="flex items-center gap-3">
                  <span className="text-xl">{item.icon}</span>
                  <div>
                    <h4 className="text-xs font-bold text-[var(--text-primary)]">{item.title}</h4>
                    <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                      {item.decibels} dB · {item.timestamp}
                    </p>
                  </div>
                </div>

                <span
                  className={`text-xs font-bold uppercase ${
                    item.urgency === "critical"
                      ? "text-[var(--danger-text)]"
                      : item.urgency === "warning"
                      ? "text-[var(--warning-text)]"
                      : "text-[var(--accent-text)]"
                  }`}
                >
                  {t.soundDetector.urgencyLabels[item.urgency]}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
};
