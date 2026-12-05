import React, { useState, useEffect, useRef, useCallback } from "react";
import { AppMode, AccessibilitySettings, UserProfile } from "../types";
import {
  speakText,
  stopSpeaking,
  playEarcon,
  triggerHaptic,
  describeCurrentScreen,
  announceToScreenReader,
  getSpeechRecognitionClass,
  requestMicrophoneStream,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import {
  Mic,
  MicOff,
  Sparkles,
  Bot,
  Radio,
  Maximize2,
  Minimize2,
} from "lucide-react";

interface UnisenseVoiceBarProps {
  currentMode: AppMode;
  onSelectMode: (mode: AppMode) => void;
  settings: AccessibilitySettings;
  onUpdateSettings: (newSettings: Partial<AccessibilitySettings>) => void;
  userProfile: UserProfile;
  onTriggerSOS: () => void;
  onOpenSettings: () => void;
  onOpenTutorial: () => void;
  isMicLockedGlobally?: boolean;
}

type UnisenseState = "idle" | "listening_wake" | "listening_command" | "processing" | "speaking";

export const UnisenseVoiceBar: React.FC<UnisenseVoiceBarProps> = ({
  currentMode,
  onSelectMode,
  settings,
  onUpdateSettings,
  userProfile,
  onTriggerSOS,
  onOpenSettings,
  onOpenTutorial,
  isMicLockedGlobally = false,
}) => {
  const { t, language, voiceConfig } = useLanguage();
  const [isWakeWordActive, setIsWakeWordActive] = useState<boolean>(true);
  const [unisenseState, setUnisenseState] = useState<UnisenseState>("idle");
  const [transcript, setTranscript] = useState<string>("");
  const [lastAIResponse, setLastAIResponse] = useState<string | null>(null);
  const [isExpanded, setIsExpanded] = useState<boolean>(false);
  const [isSupported, setIsSupported] = useState<boolean>(true);

  const recognitionRef = useRef<any>(null);
  const commandTimeoutRef = useRef<any>(null);
  const isListeningRef = useRef<boolean>(false);
  const isComponentMounted = useRef<boolean>(true);
  const stateRef = useRef<UnisenseState>("idle");

  stateRef.current = unisenseState;

  const userName = userProfile.name || t.common.friend;

  // Process and execute recognized voice command
  const handleExecuteVoiceCommand = useCallback(
    async (commandText: string) => {
      const lower = commandText.toLowerCase().trim();
      setUnisenseState("processing");
      triggerHaptic(30);

      // 1. Navigation Commands
      if (
        /(accessibility tracker|tracker|nearby washrooms|nearby bathroom|nearby restroom|find washrooms|find restrooms|accessible places|nearby places|accessible parking|accessible hospital|शौचालय|ट्रैकर|सुगम्यता ट्रैकर|नज़दीकी स्थान|पास के स्थान|पार्किंग|अस्पताल)/i.test(
          lower
        )
      ) {
        const msg =
          language === "hi"
            ? `${userName}, आपके आस-पास सुगम स्थान खोजने के लिए सुगम्यता ट्रैकर खोला जा रहा है।`
            : `Opening Accessibility Tracker to find accessible places near you, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("accessibility-tracker");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        (/(voice ai|talk with ai|voice companion|chat)/i.test(lower) &&
          /(navigate|open|go to|take me|switch)/i.test(lower)) ||
        /(वॉइस एआई|वॉइस साथी|एआई से बात|चैट खोल)/i.test(lower)
      ) {
        const msg =
          language === "hi"
            ? `${userName}, वॉइस एआई साथी खोला जा रहा है।`
            : `Navigating to Voice AI tab, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("voice-ai");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        (/(easy reader|reader|dyslexia reader|chunk)/i.test(lower) &&
          /(navigate|open|go to|take me|switch|show)/i.test(lower)) ||
        /(ईज़ी रीडर|आसान पठन|रीडर खोल)/i.test(lower)
      ) {
        const msg =
          language === "hi"
            ? `${userName}, ईज़ी रीडर मोड खोला जा रहा है।`
            : `Opening Easy Reader mode, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("easy-reader");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        (/(indian sign language|sign language|isl|sign studio)/i.test(lower) &&
          /(navigate|open|go to|take me|switch|show|launch|start)/i.test(lower)) ||
        /(सांकेतिक भाषा|भारतीय सांकेतिक भाषा|साइन लैंग्वेज)/i.test(lower)
      ) {
        const msg =
          language === "hi"
            ? `${userName}, भारतीय सांकेतिक भाषा (ISL) स्टूडियो खोला जा रहा है।`
            : `Opening Indian Sign Language Studio, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("sign-language");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        (/(speech to text|caption|live captions|transcribe)/i.test(lower) &&
          /(navigate|open|go to|take me|switch)/i.test(lower)) ||
        /(कैप्शन|बोलचाल और अनुवाद|अनुवाद खोल)/i.test(lower)
      ) {
        const msg =
          language === "hi"
            ? `${userName}, लाइव बोलचाल और अनुवाद कैप्शन खोला जा रहा है।`
            : `Opening Live Speech to Text captions, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("speech-to-text");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        (/(sound detector|sound guard|flash guard|detect sound)/i.test(lower) &&
          /(navigate|open|go to|take me|switch)/i.test(lower)) ||
        /(ध्वनि रक्षक|ध्वनि संसूचक|साउंड गार्ड)/i.test(lower)
      ) {
        const msg =
          language === "hi"
            ? `${userName}, ध्वनि और फ़्लैश रक्षक खोला जा रहा है।`
            : `Opening Sound and Flash Guard, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("sound-detector");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        (/(guide|help guide|disability guide|instructions)/i.test(lower) &&
          /(navigate|open|go to|take me|switch|show)/i.test(lower)) ||
        /(मार्गदर्शिका|सुगम्यता गाइड|मदद गाइड)/i.test(lower)
      ) {
        const msg =
          language === "hi"
            ? `${userName}, सुगम्यता मार्गदर्शिका खोली जा रही है।`
            : `Opening Accessibility Guide, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("guide");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        /(open info|go to info|info tab|disability awareness|census data|research section|जानकारी खोल|दिव्यांगता जानकारी|शोध अनुभाग)/i.test(
          lower
        )
      ) {
        const msg =
          language === "hi"
            ? `${userName}, दिव्यांगता जागरूकता और शोध के लिए जानकारी (INFO) अनुभाग खोला जा रहा है।`
            : `Opening INFO Disability Awareness and Research section, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("info");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        (/(home|dashboard|main screen)/i.test(lower) &&
          /(navigate|open|go to|take me|switch)/i.test(lower)) ||
        /(होम|डैशबोर्ड|मुख्य स्क्रीन)/i.test(lower)
      ) {
        const msg =
          language === "hi"
            ? `${userName}, मुख्य होम पेज पर वापस जा रहे हैं।`
            : `Returning to Home page, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("home");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        /(build profile|profile setup|open profile|edit profile|प्रोफ़ाइल बनाएँ|प्रोफ़ाइल खोल)/i.test(
          lower
        )
      ) {
        const msg =
          language === "hi"
            ? `${userName}, प्रोफ़ाइल सेटअप पेज खोला जा रहा है।`
            : `Opening Profile Setup page, ${userName}.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onSelectMode("profile-setup");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      // 2. Accessibility & Settings Commands
      if (
        /(turn on dark mode|enable dark mode|switch to dark mode|dark theme|dark mode on|डार्क मोड चालू|डार्क थीम)/i.test(
          lower
        )
      ) {
        onUpdateSettings({ darkMode: true, highContrast: false });
        const msg = language === "hi" ? "डार्क मोड चालू कर दिया गया है।" : "Dark mode has been turned on.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        /(turn off dark mode|turn on light mode|enable light mode|light theme|light mode on|लाइट मोड चालू|डार्क मोड बंद)/i.test(
          lower
        )
      ) {
        onUpdateSettings({ darkMode: false });
        const msg = language === "hi" ? "लाइट मोड चालू कर दिया गया है।" : "Light mode has been turned on.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        (/(turn on dyslexic font|enable dyslexic font|dyslexia font on|dyslexic font on|dyslexic font)/i.test(
          lower
        ) &&
          !/(off|disable)/i.test(lower)) ||
        /(डिस्लेक्सिक फ़ॉन्ट चालू|डिस्लेक्सिया फ़ॉन्ट चालू)/i.test(lower)
      ) {
        onUpdateSettings({ dyslexicFont: true });
        const msg =
          language === "hi"
            ? "डिस्लेक्सिया-अनुकूल फ़ॉन्ट चालू कर दिया गया है।"
            : "Dyslexia-friendly font has been enabled.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        /(turn off dyslexic font|disable dyslexic font|standard font|डिस्लेक्सिक फ़ॉन्ट बंद|सामान्य फ़ॉन्ट)/i.test(
          lower
        )
      ) {
        onUpdateSettings({ dyslexicFont: false });
        const msg =
          language === "hi" ? "सामान्य फ़ॉन्ट वापस लागू कर दिया गया है।" : "Standard font has been restored.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (/(turn on high contrast|enable high contrast|high contrast on|उच्च कॉन्ट्रास्ट चालू|हाई कॉन्ट्रास्ट चालू)/i.test(lower)) {
        onUpdateSettings({ highContrast: true, darkMode: true });
        const msg =
          language === "hi"
            ? "उच्च कॉन्ट्रास्ट मोड चालू कर दिया गया है।"
            : "High contrast mode has been enabled.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (/(turn off high contrast|disable high contrast|उच्च कॉन्ट्रास्ट बंद|हाई कॉन्ट्रास्ट बंद)/i.test(lower)) {
        onUpdateSettings({ highContrast: false });
        const msg =
          language === "hi" ? "उच्च कॉन्ट्रास्ट मोड बंद कर दिया गया है।" : "High contrast mode disabled.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        /(increase text size|larger text|make text bigger|bigger text|zoom in|टेक्स्ट बड़ा|आकार बढ़ा)/i.test(
          lower
        )
      ) {
        const currentScale = settings.textScale || 1.0;
        const newScale = Math.min(1.5, Math.round((currentScale + 0.15) * 100) / 100);
        onUpdateSettings({ textScale: newScale });
        const pct = Math.round(newScale * 100);
        const msg =
          language === "hi"
            ? `पाठ का आकार बढ़ाकर ${pct} प्रतिशत कर दिया गया है।`
            : `Text size increased to ${pct} percent.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        /(decrease text size|smaller text|make text smaller|zoom out|टेक्स्ट छोटा|आकार घटा)/i.test(
          lower
        )
      ) {
        const currentScale = settings.textScale || 1.0;
        const newScale = Math.max(0.85, Math.round((currentScale - 0.15) * 100) / 100);
        onUpdateSettings({ textScale: newScale });
        const pct = Math.round(newScale * 100);
        const msg =
          language === "hi"
            ? `पाठ का आकार घटाकर ${pct} प्रतिशत कर दिया गया है।`
            : `Text size decreased to ${pct} percent.`;
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (/(turn on focus mode|enable focus mode|focus mode on|फ़ोकस मोड चालू)/i.test(lower)) {
        onUpdateSettings({ focusMode: true });
        const msg =
          language === "hi"
            ? "फ़ोकस मोड अब सक्रिय है। अनावश्यक पैनल छिपा दिए गए हैं।"
            : "Focus mode is now active. All distractions hidden.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (/(turn off focus mode|disable focus mode|फ़ोकस मोड बंद)/i.test(lower)) {
        onUpdateSettings({ focusMode: false });
        const msg =
          language === "hi" ? "फ़ोकस मोड बंद कर दिया गया है।" : "Focus mode has been disabled.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        /(describe my screen|what is on screen|describe screen|read screen|स्क्रीन का विवरण|स्क्रीन पढ़ो|स्क्रीन बताओ)/i.test(
          lower
        )
      ) {
        setUnisenseState("speaking");
        describeCurrentScreen(
          currentMode,
          userName,
          settings.speechSpeed || 1.0,
          language,
          () => setUnisenseState("idle")
        );
        return;
      }

      if (
        /(call sos|trigger sos|call 112|emergency|call ambulance|call police|११२|आपातकाल|पुलिस|एम्बुलेंस)/i.test(
          lower
        )
      ) {
        const msg =
          language === "hi"
            ? "चेतावनी सायरन के साथ ११२ आपातकालीन सहायता शुरू की जा रही है।"
            : "Triggering 112 Emergency SOS service with warning siren.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        speakText(msg, 1.1, () => {
          onTriggerSOS();
          setUnisenseState("idle");
        });
        return;
      }

      if (/(open settings|accessibility settings|preferences|सेटिंग्स खोल)/i.test(lower)) {
        const msg =
          language === "hi" ? "सुगम्यता सेटिंग्स खोली जा रही हैं।" : "Opening Accessibility Settings.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onOpenSettings();
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      if (
        /(start tutorial|show tutorial|walkthrough|how do i use this|ट्यूटोरियल|परिचय दिखाओ)/i.test(
          lower
        )
      ) {
        const msg =
          language === "hi"
            ? "यूनिफ़ाई परिचय ट्यूटोरियल खोला जा रहा है।"
            : "Opening UNIFY Walkthrough Tutorial.";
        setLastAIResponse(msg);
        setUnisenseState("speaking");
        onOpenTutorial();
        speakText(msg, settings.speechSpeed, () => setUnisenseState("idle"));
        return;
      }

      // 3. General Conversational / Smart Q&A with UNISENSE
      try {
        const res = await fetch("/api/ai/voice-chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            message: commandText,
            userProfile,
            settings,
            language,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          const reply =
            data.replyText ||
            (language === "hi"
              ? "मैं यूनिसेंस हूँ, आपका आवाज़ सहायक। आप मुझसे टैब खोलने, पास के सुगम स्थान खोजने या सेटिंग्स बदलने को कह सकते हैं।"
              : "I'm UNISENSE, your voice assistant in UNIFY. You can ask me to navigate tabs, find nearby accessible places, or change accessibility settings.");
          setLastAIResponse(reply);
          setUnisenseState("speaking");
          speakText(reply, settings.speechSpeed, () => setUnisenseState("idle"));
          return;
        }
      } catch (err) {
        console.warn("AI Voice endpoint fallback:", err);
      }

      const fallbackMsg =
        language === "hi"
          ? `मैंने सुना: "${commandText}"। आप कह सकते हैं "वॉइस एआई खोलें", "डार्क मोड चालू करें", "ईज़ी रीडर खोलें", या "११२ आपातकाल कॉल करें"।`
          : `I heard: "${commandText}". You can say "Navigate to Voice AI", "Turn on dark mode", "Open easy reader", or "Call 112".`;
      setLastAIResponse(fallbackMsg);
      setUnisenseState("speaking");
      speakText(fallbackMsg, settings.speechSpeed, () => setUnisenseState("idle"));
    },
    [
      userName,
      language,
      settings.speechSpeed,
      settings.textScale,
      currentMode,
      onSelectMode,
      onUpdateSettings,
      onTriggerSOS,
      onOpenSettings,
      onOpenTutorial,
      userProfile,
      settings,
    ]
  );

  // Trigger command listening mode after wake word is detected
  const triggerWakeWordResponse = useCallback(() => {
    playEarcon("wake");
    triggerHaptic([60, 40, 80]);
    setUnisenseState("speaking");

    const greeting = language === "hi" ? `नमस्ते ${userName}!` : `Hey ${userName}!`;
    setLastAIResponse(greeting);
    announceToScreenReader(
      language === "hi"
        ? "यूनिसेंस सुन रहा है। अपना आदेश बोलें।"
        : "UNISENSE is listening. Say your command."
    );

    speakText(greeting, settings.speechSpeed || 1.0, () => {
      setUnisenseState("listening_command");
      setTranscript("");
      isListeningRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {
          // May already be active
        }
      }

      if (commandTimeoutRef.current) clearTimeout(commandTimeoutRef.current);
      commandTimeoutRef.current = setTimeout(() => {
        if (stateRef.current === "listening_command") {
          setUnisenseState(isWakeWordActive ? "listening_wake" : "idle");
        }
      }, 8000);
    });
  }, [userName, language, settings.speechSpeed, isWakeWordActive]);

  // Check if current screen or modal needs exclusive microphone access
  const isAudioExclusiveMode =
    currentMode === "voice-ai" ||
    currentMode === "speech-to-text" ||
    currentMode === "sound-detector" ||
    isMicLockedGlobally;

  // Speech Recognition Loop for Wake Word & Global Voice Commands
  useEffect(() => {
    isComponentMounted.current = true;
    const SpeechRec = getSpeechRecognitionClass();

    if (!SpeechRec) {
      setIsSupported(false);
      return;
    }

    if (isAudioExclusiveMode) {
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {}
        recognitionRef.current = null;
      }
      isListeningRef.current = false;
      if (unisenseState !== "idle" && unisenseState !== "speaking") {
        setUnisenseState("idle");
      }
      return;
    }

    try {
      const recognition = new SpeechRec();
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = voiceConfig.speechCode;

      recognition.onresult = (event: any) => {
        let currentTranscript = "";
        for (let i = event.resultIndex; i < event.results.length; i++) {
          const item = event.results[i];
          const text = item[0].transcript;
          if (item.isFinal) {
            currentTranscript += text + " ";
          } else {
            currentTranscript += text;
          }
        }

        const raw = currentTranscript.trim();
        setTranscript(raw);

        const lower = raw.toLowerCase();
        const WAKE_WORD_PATTERN =
          /(hey unisense|unisense|ok unisense|hi unisense|hello unisense|hey uni|hey you unisense|हे यूनिसेंस|यूनिसेंस|सुनो यूनिसेंस)/i;
        const containsWakeWord = WAKE_WORD_PATTERN.test(lower);

        if (stateRef.current === "listening_wake" || stateRef.current === "idle") {
          if (containsWakeWord) {
            const commandAfter = lower
              .replace(
                /(hey unisense|unisense|ok unisense|hi unisense|hello unisense|hey uni|hey you unisense|हे यूनिसेंस|यूनिसेंस|सुनो यूनिसेंस)/gi,
                ""
              )
              .trim();
            if (commandAfter.length > 3) {
              playEarcon("confirm");
              handleExecuteVoiceCommand(commandAfter);
            } else {
              triggerWakeWordResponse();
            }
          }
        } else if (stateRef.current === "listening_command") {
          const isFinal = event.results[event.results.length - 1]?.isFinal;
          if (isFinal && raw.length > 1) {
            if (commandTimeoutRef.current) clearTimeout(commandTimeoutRef.current);
            const cleanedCommand =
              raw
                .replace(
                  /(hey unisense|unisense|ok unisense|hi unisense|hello unisense|hey uni|hey you unisense|हे यूनिसेंस|यूनिसेंस|सुनो यूनिसेंस)/gi,
                  ""
                )
                .trim() || raw;
            handleExecuteVoiceCommand(cleanedCommand);
          }
        }
      };

      recognition.onerror = (e: any) => {
        if (e.error === "not-allowed" || e.error === "service-not-allowed") {
          isListeningRef.current = false;
          setUnisenseState("idle");
        } else if (e.error !== "no-speech" && e.error !== "aborted") {
          console.warn("Unisense Voice recognition notice:", e.error);
        }
      };

      recognition.onend = () => {
        if (!isComponentMounted.current || !isListeningRef.current || isAudioExclusiveMode) {
          return;
        }
        setTimeout(() => {
          if (
            isComponentMounted.current &&
            isListeningRef.current &&
            !isAudioExclusiveMode &&
            recognitionRef.current
          ) {
            try {
              recognitionRef.current.start();
            } catch (err: any) {
              if (err?.name !== "InvalidStateError") {
                console.warn("Unisense restart:", err);
              }
            }
          }
        }, 150);
      };

      recognitionRef.current = recognition;

      if (isWakeWordActive && !isAudioExclusiveMode) {
        try {
          recognition.start();
          isListeningRef.current = true;
          setUnisenseState("listening_wake");
        } catch {}
      }
    } catch (e) {
      console.warn("Voice assistant initialization notice:", e);
    }

    return () => {
      isComponentMounted.current = false;
      isListeningRef.current = false;
      if (commandTimeoutRef.current) clearTimeout(commandTimeoutRef.current);
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    };
  }, [
    isWakeWordActive,
    isAudioExclusiveMode,
    voiceConfig.speechCode,
    triggerWakeWordResponse,
    handleExecuteVoiceCommand,
  ]);

  const toggleWakeWordListening = async () => {
    triggerHaptic(25);
    playEarcon("tap");

    if (isWakeWordActive) {
      setIsWakeWordActive(false);
      isListeningRef.current = false;
      setUnisenseState("idle");
      if (recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch {}
      }
    } else {
      const { error } = await requestMicrophoneStream();
      if (error) {
        setLastAIResponse(error);
        announceToScreenReader(error);
        return;
      }
      setIsWakeWordActive(true);
      isListeningRef.current = true;
      setUnisenseState("listening_wake");
      if (recognitionRef.current) {
        try {
          recognitionRef.current.start();
        } catch {}
      }
    }
  };

  const handleManualMicTap = async () => {
    triggerHaptic(40);
    if (unisenseState === "listening_command") {
      setUnisenseState("idle");
      stopSpeaking();
    } else {
      setIsWakeWordActive(true);
      isListeningRef.current = true;
      const { error } = await requestMicrophoneStream();
      if (error) {
        setLastAIResponse(error);
        announceToScreenReader(error);
      }
      triggerWakeWordResponse();
    }
  };

  return (
    <div
      id="unisense-voice-assistant-bar"
      className="mb-2 overflow-hidden rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-3.5 sm:p-4 transition-colors"
    >
      <div className="flex flex-col gap-2.5">
        {/* Main Unisense Voice Status Row */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3 min-w-0 flex-1">
            <button
              id="unisense-avatar-btn"
              onClick={handleManualMicTap}
              title={t.voiceBar.tapSpeakTitle}
              className="group relative flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)] shadow-xs active:scale-95 transition-transform shrink-0"
            >
              <Bot className="h-5 w-5" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  {t.voiceBar.title}
                </span>
                <span className="text-xs font-medium text-[var(--text-secondary)]">
                  ·{" "}
                  {!isSupported
                    ? t.voiceBar.keyboardReady
                    : unisenseState === "listening_command"
                    ? t.voiceBar.listeningCommand
                    : unisenseState === "speaking"
                    ? t.voiceBar.speaking
                    : isWakeWordActive
                    ? t.voiceBar.wakePrompt
                    : t.voiceBar.wakePaused}
                </span>
              </div>
              <p className="text-xs text-[var(--text-secondary)] mt-0.5 leading-relaxed">
                {unisenseState === "listening_command"
                  ? `${t.voiceBar.listeningDescPrefix} ${userName}${t.voiceBar.listeningDescSuffix}`
                  : isWakeWordActive
                  ? t.voiceBar.wakeReadyDesc
                  : t.voiceBar.wakePausedDesc}
              </p>
            </div>
          </div>

          {/* Quick Voice Controls */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-between sm:justify-end shrink-0">
            <button
              id="unisense-manual-speak-btn"
              onClick={handleManualMicTap}
              aria-label={
                unisenseState === "listening_command"
                  ? t.voiceBar.listeningBtn
                  : t.voiceBar.tapToSpeak
              }
              className={`touch-target flex flex-1 sm:flex-initial items-center justify-center gap-1.5 rounded-xl px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors whitespace-normal text-center leading-tight ${
                unisenseState === "listening_command"
                  ? "bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)]"
                  : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] active:scale-95"
              }`}
            >
              <Mic className="h-4 w-4 shrink-0" />
              <span>
                {unisenseState === "listening_command"
                  ? t.voiceBar.listeningBtn
                  : t.voiceBar.tapToSpeak}
              </span>
            </button>

            <button
              id="unisense-toggle-wakeword-btn"
              type="button"
              aria-pressed={isWakeWordActive}
              onClick={toggleWakeWordListening}
              title={isWakeWordActive ? t.voiceBar.wakeWordOn : t.voiceBar.wakeWordOff}
              className={`touch-target flex h-11 sm:h-10 items-center justify-center gap-1.5 px-3 rounded-xl border text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                isWakeWordActive
                  ? "border-[var(--accent-border)] bg-[var(--accent-surface)] text-[var(--accent-text)]"
                  : "border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)]"
              }`}
            >
              {isWakeWordActive ? (
                <Radio className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <MicOff className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              )}
              <span className="hidden sm:inline">
                {isWakeWordActive ? t.voiceBar.wakeWordOn : t.voiceBar.wakeWordOff}
              </span>
            </button>

            <button
              id="unisense-expand-commands-btn"
              type="button"
              aria-expanded={isExpanded}
              onClick={() => setIsExpanded(!isExpanded)}
              title={t.voiceBar.showShortcutsTitle}
              aria-label={t.voiceBar.toggleShortcutsLabel}
              className="touch-target flex h-11 w-11 sm:h-10 sm:w-10 items-center justify-center rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:border-[var(--accent-border)] active:scale-95 shrink-0"
            >
              {isExpanded ? (
                <Minimize2 className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Maximize2 className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        {/* Live Audio Transcript & AI Response Bubble */}
        {(transcript || lastAIResponse || unisenseState === "listening_command") && (
          <div
            role="status"
            aria-live="polite"
            className="mt-1 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3"
          >
            {transcript && (
              <div className="flex items-start gap-2 mb-1.5">
                <span className="text-[11px] font-bold uppercase text-[var(--accent-text)] shrink-0 mt-0.5">
                  {t.voiceBar.youLabel}
                </span>
                <p className="text-xs font-medium text-[var(--text-primary)]">
                  &ldquo;{transcript}&rdquo;
                </p>
              </div>
            )}

            {lastAIResponse && (
              <div
                className={`flex items-start gap-2 ${
                  transcript ? "pt-1.5 border-t border-[var(--border-subtle)]" : ""
                }`}
              >
                <span className="text-[11px] font-bold uppercase text-[var(--accent-text)] shrink-0 mt-0.5 flex items-center gap-1">
                  <Bot className="h-3.5 w-3.5" /> {t.voiceBar.aiLabel}
                </span>
                <p className="text-xs font-semibold text-[var(--text-primary)]">
                  {lastAIResponse}
                </p>
              </div>
            )}
          </div>
        )}

        {/* Expandable Quick Command Voice Shortcuts */}
        {isExpanded && (
          <div className="mt-1 pt-2.5 border-t border-[var(--border-subtle)]">
            <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-2">
              {t.voiceBar.shortcutsTitle}
            </span>
            <div className="flex flex-wrap gap-2">
              {t.voiceBar.shortcuts.map((item, idx) => (
                <button
                  key={idx}
                  onClick={() => handleExecuteVoiceCommand(item.cmd)}
                  className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] hover:bg-[var(--accent-surface)] hover:text-[var(--accent-text)] active:scale-95 transition-colors"
                >
                  <Sparkles className="h-3 w-3 text-[var(--accent-text)]" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
