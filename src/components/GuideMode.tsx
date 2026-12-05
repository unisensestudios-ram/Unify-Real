import React, { useState, useEffect } from "react";
import { AppMode, AccessibilitySettings, UserProfile, DisabilityCategory } from "../types";
import {
  speakText,
  stopSpeaking,
  playEarcon,
  triggerHaptic,
  announceToScreenReader,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import {
  Compass,
  BookOpen,
  Bot,
  Volume2,
  Sparkles,
  ShieldAlert,
  Mic,
  Eye,
  Ear,
  Brain,
  Hand,
  Activity,
  CheckCircle2,
  ArrowRight,
  RotateCcw,
  Play,
  Pause,
  Zap,
  MapPin,
} from "lucide-react";

interface GuideModeProps {
  settings: AccessibilitySettings;
  userProfile: UserProfile;
  onSelectMode: (mode: AppMode) => void;
  onUpdateSettings: (newSettings: Partial<AccessibilitySettings>) => void;
  onOpenTutorial: () => void;
}

type GuideSubTab = "disabilities" | "tools" | "voice_commands";

export const GuideMode: React.FC<GuideModeProps> = ({
  settings,
  onSelectMode,
  onUpdateSettings,
  onOpenTutorial,
}) => {
  const { language, t } = useLanguage();
  const [activeSubTab, setActiveSubTab] = useState<GuideSubTab>("disabilities");
  const [readingSectionId, setReadingSectionId] = useState<string | null>(null);
  const [isReadingEntireGuide, setIsReadingEntireGuide] = useState<boolean>(false);
  const readingSpeed = settings.speechSpeed || 1.0;

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const handleReadSection = (sectionId: string, title: string, content: string) => {
    triggerHaptic(25);
    if (readingSectionId === sectionId) {
      stopSpeaking();
      setReadingSectionId(null);
      return;
    }

    stopSpeaking();
    setReadingSectionId(sectionId);
    announceToScreenReader(
      language === "hi" ? `पढ़ा जा रहा है: ${title}` : `Reading ${title}`
    );

    const textToRead = `${title}. ${content}`;
    speakText(textToRead, readingSpeed, () => {
      setReadingSectionId(null);
    });
  };

  const handleReadEntireGuide = () => {
    triggerHaptic(40);
    if (isReadingEntireGuide) {
      stopSpeaking();
      setIsReadingEntireGuide(false);
      setReadingSectionId(null);
      return;
    }

    stopSpeaking();
    setIsReadingEntireGuide(true);
    announceToScreenReader(
      language === "hi"
        ? "यूनिसेंस के साथ पूरी सुगम्यता मार्गदर्शिका पढ़ी जा रही है"
        : "Reading entire accessibility guide with UNISENSE"
    );

    const fullGuideText =
      language === "hi"
        ? `यूनिफ़ाई सुगम्यता मार्गदर्शिका में आपका स्वागत है।
        यूनिफ़ाई आपकी आवश्यकताओं के अनुरूप विशेष संवाद और नेविगेशन उपकरण प्रदान करता है:
        सुगम्यता ट्रैकर के लिए: नज़दीकी सुगम शौचालय, पार्किंग, रेस्तरां, अस्पताल, सार्वजनिक स्थान और परिवहन खोजें, साथ ही पैदल व वाहन मार्ग और ८-बिंदु शौचालय जाँच सूची देखें।
        दृष्टिबाधित और कम दृष्टि वाले उपयोगकर्ताओं के लिए: पूरी तरह बिना हाथ लगाए नियंत्रण के लिए 'हे यूनिसेंस' कहें, स्क्रीन विवरण सुनने के लिए स्क्रीन विवरण दबाएँ और हाई कॉन्ट्रास्ट डार्क मोड उपयोग करें।
        बधिर और कम सुनने वाले उपयोगकर्ताओं के लिए: बड़े लाइव कैप्शन के लिए बोलचाल और अनुवाद खोलें और अलार्म व दस्तक की स्क्रीन फ़्लैश चेतावनी के लिए ध्वनि रक्षक का उपयोग करें।
        डिस्लेक्सिया और पठन सहायता के लिए: ईज़ी रीडर से पाठ को ३ से ५ शब्दों के सरल हिस्सों में बाँटें और आरामदायक फ़ॉन्ट व रंग फ़िल्टर चुनें।
        मोटर और गतिशीलता सहायता के लिए: बड़े ५६ पिक्सल स्पर्श बटन और वॉइस कमांड आसान संचालन सुनिश्चित करते हैं।
        आपातकालीन ११२ सहायता के लिए: एसओएस दबाने पर ५ सेकंड का चेतावनी सायरन बजता है ताकि गलती होने पर ११२ कॉल से पहले रद्द किया जा सके।`
        : `Welcome to the UNIFY Accessibility Guide. 
    UNIFY provides specialized communication and navigation tools tailored for your needs:
    For Accessibility Tracker: Find nearby accessible washrooms, parking, restaurants, hospitals, public places, and transport with turn-by-turn directions and an 8-point washroom checklist.
    For Blind and Low Vision users: Say 'Hey Unisense' for complete hands-free voice control, tap Describe My Screen for layout readouts, and use High Contrast Dark Mode.
    For Deaf and Hard of Hearing users: Use Live Speech to Text scrolling captions and Sound Guard for visual screen flash alerts on fire alarms and doorbells.
    For Dyslexic and ADHD users: Use Easy Reader to break text into 3 to 5 word chunks with symbol anchors, and select OpenDyslexic fonts with glare-reducing color tints.
    For Motor and Mobility users: Large 56 pixel touch targets and hands-free voice commands ensure effortless interaction.
    For Emergency 112 SOS: Tapping SOS triggers a 5 second warning siren so you can cancel if pressed by mistake before calling 112.`;

    speakText(fullGuideText, readingSpeed, () => {
      setIsReadingEntireGuide(false);
    });
  };

  const applyPresetForDisability = (category: DisabilityCategory) => {
    triggerHaptic(50);
    playEarcon("confirm");

    if (category === "visual") {
      onUpdateSettings({
        highContrast: true,
        darkMode: true,
        audioCueSounds: true,
        textScale: 1.25,
      });
      announceToScreenReader(
        language === "hi"
          ? "दृष्टिबाधित और कम दृष्टि सुगम्यता सेटिंग्स लागू की गईं"
          : "Applied Blind and Low Vision accessibility settings"
      );
    } else if (category === "deaf") {
      onUpdateSettings({
        visualVibrationAlerts: true,
        hapticFeedback: true,
        symbolMode: true,
      });
      announceToScreenReader(
        language === "hi"
          ? "बधिर और कम सुनने वालों के लिए दृश्य चेतावनी सेटिंग्स लागू की गईं"
          : "Applied Deaf and Hard of Hearing visual settings"
      );
    } else if (category === "dyslexia") {
      onUpdateSettings({
        dyslexicFont: true,
        colorOverlay: "yellow",
        lineSpacing: "relaxed",
      });
      announceToScreenReader(
        language === "hi"
          ? "डिस्लेक्सिया पठन सेटिंग्स लागू की गईं"
          : "Applied Dyslexia reading settings"
      );
    } else if (category === "motor") {
      onUpdateSettings({
        motorLargeTargets: true,
        hapticFeedback: true,
      });
      announceToScreenReader(
        language === "hi"
          ? "मोटर ५६px बड़े बटन सेटिंग्स लागू की गईं"
          : "Applied Motor 56px large target settings"
      );
    } else if (category === "cognitive") {
      onUpdateSettings({
        focusMode: true,
        reduceMotion: true,
      });
      announceToScreenReader(
        language === "hi"
          ? "संज्ञानात्मक फ़ोकस मोड सेटिंग्स लागू की गईं"
          : "Applied Cognitive Focus Mode settings"
      );
    }
  };

  const DISABILITY_GUIDES =
    language === "hi"
      ? [
          {
            id: "visual_guide",
            category: "visual" as DisabilityCategory,
            title: "दृष्टिबाधित और कम दृष्टि परिदृश्य",
            subtitle: "स्क्रीन विवरण, ध्वनि संकेत, आवाज़ नियंत्रण और उच्च कॉन्ट्रास्ट",
            icon: Eye,
            description:
              "जब स्क्रीन पढ़ना कठिन हो, तो यूनिफ़ाई आपका पूर्ण ऑडियो साथी बन जाता है। बिना हाथ लगाए चलाने के लिए कभी भी 'हे यूनिसेंस' कहें। किसी भी पृष्ठ पर तुरंत ऑडियो सारांश सुनने के लिए 'स्क्रीन विवरण' दबाएँ।",
            actionSteps: [
              'संपूर्ण ऑडियो मार्गदर्शन के लिए "हे यूनिसेंस, मेरी स्क्रीन का विवरण दें" कहें।',
              'बातचीत का अभ्यास करने के लिए "हे यूनिसेंस, वॉइस एआई खोलें" कहें।',
              "बटन, स्कैन और टैब बदलने पर अलग-अलग मधुर ध्वनि संकेत सुनाई देते हैं।",
              "कम दृष्टि के लिए उच्च कॉन्ट्रास्ट डार्क थीम स्पष्ट विभाजन प्रदान करती है।",
            ],
            recommendedMode: "voice-ai" as AppMode,
            recommendedModeLabel: "वॉइस एआई साथी",
          },
          {
            id: "deaf_guide",
            category: "deaf" as DisabilityCategory,
            title: "बधिर और कम सुनने वालों के परिदृश्य",
            subtitle: "लाइव स्क्रॉलिंग कैप्शन, अनुवाद और ध्वनि फ़्लैश रक्षक",
            icon: Ear,
            description:
              "दैनिक काउंटर संवाद (दवा की दुकान, डॉक्टर, बैंक) में १५+ भाषाओं में बड़े लाइव कैप्शन और विभाजित काउंटर दृश्य के लिए बोलचाल और अनुवाद खोलें। आग अलार्म, दरवाज़े की दस्तक और सायरन पर स्क्रीन फ़्लैश के लिए ध्वनि रक्षक चालू करें।",
            actionSteps: [
              "डॉक्टरों और कर्मचारियों के साथ दो-तरफ़ा लाइव ट्रांसक्रिप्शन के लिए 'बोलचाल और अनुवाद' उपयोग करें।",
              "सामने बैठे व्यक्ति के लिए अनुवाद १८०° घुमाने हेतु 'काउंटर दृश्य' चालू करें।",
              "ध्वनि रक्षक परिवेश की आवाज़ पर नज़र रखता है और अलार्म पर स्क्रीन फ़्लैश व कंपन करता है।",
              "बड़ी स्क्रीन पर दिखाने के लिए होम स्क्रीन पर त्वरित कार्ड ('मैं सुन नहीं सकता/सकती', 'लिखकर दें') दबाएँ।",
            ],
            recommendedMode: "speech-to-text" as AppMode,
            recommendedModeLabel: "लाइव कैप्शन और अनुवाद",
          },
          {
            id: "dyslexia_guide",
            category: "dyslexia" as DisabilityCategory,
            title: "डिस्लेक्सिया, एडीएचडी और पठन परिदृश्य",
            subtitle: "३–५ शब्दों के हिस्से, ओपनडिस्लेक्सिक फ़ॉन्ट और चमक कम करने वाले रंग",
            icon: BookOpen,
            description:
              "लंबे अनुच्छेद, दवा की पर्चियाँ और बैंक सूचनाएँ पढ़ने में थकान पैदा कर सकती हैं। ईज़ी रीडर पाठ को प्रतीकों और संतुलित अक्षरों के साथ ३–५ शब्दों के सहज हिस्सों में बाँटता है।",
            actionSteps: [
              "तुरंत ३–५ शब्दों के सरल हिस्सों के लिए ईज़ी रीडर में किसी भी दस्तावेज़ या पर्ची की फ़ोटो लें या पाठ चिपकाएँ।",
              "हेडर में 'Aa' बटन से ओपनडिस्लेक्सिक या एटकिंसन हाइपरलेजिबल फ़ॉन्ट चालू करें।",
              "आँखों की चमक कम करने के लिए हल्का पीला, आड़ू या पुदीना रंग फ़िल्टर चुनें।",
              "किसी भी हिस्से को साथ-साथ हाइलाइट के साथ बोलकर सुनने के लिए उस पर टैप करें।",
            ],
            recommendedMode: "easy-reader" as AppMode,
            recommendedModeLabel: "ईज़ी रीडर",
          },
          {
            id: "motor_guide",
            category: "motor" as DisabilityCategory,
            title: "मोटर और गतिशीलता सहायता",
            subtitle: "५६px+ बड़े स्पर्श बटन, कंपन सहनशीलता और सुगम स्थान खोज",
            icon: Hand,
            description:
              "हाथों में कंपन, गठिया या सीमित स्पर्श नियंत्रण वाले उपयोगकर्ताओं के लिए यूनिफ़ाई सभी बटनों को ५६px+ बड़ा करता है, हैंड्स-फ़्री वॉइस नेविगेशन देता है और नज़दीकी व्हीलचेयर-सुगम स्थान खोजने में मदद करता है।",
            actionSteps: [
              "अतिरिक्त बड़े और स्पष्ट दूरी वाले बटनों के लिए 'मोटर मोड' सक्रिय करें।",
              "नज़दीकी सीढ़ी-रहित प्रवेश द्वार, सुगम शौचालय और पार्किंग खोजने के लिए सुगम्यता ट्रैकर उपयोग करें।",
              "स्क्रीन छुए बिना सभी ऐप सेटिंग्स नियंत्रित करने के लिए 'हे यूनिसेंस' वॉइस कमांड बोलें।",
            ],
            recommendedMode: "accessibility-tracker" as AppMode,
            recommendedModeLabel: "सुगम्यता ट्रैकर",
          },
          {
            id: "speech_guide",
            category: "speech" as DisabilityCategory,
            title: "वाक् और गैर-मौखिक संवाद",
            subtitle: "त्वरित एएसी आवाज़ जनरेटर, काउंटर कार्ड और अनुवाद",
            icon: Activity,
            description:
              "गैर-मौखिक व्यक्तियों, स्ट्रोक के बाद स्वास्थ्य लाभ या आवाज़ की थकान के लिए यूनिफ़ाई एक-टैप कार्ड या टाइप किए गए पाठ से स्पष्ट स्वाभाविक आवाज़ उत्पन्न करता है।",
            actionSteps: [
              "काउंटर कर्मचारियों को तुरंत स्पष्ट ऑडियो सुनाने के लिए दैनिक वाक्य कार्ड टैप करें।",
              "डॉक्टरों और फ़ार्मासिस्ट के लिए बड़ी उच्च-कॉन्ट्रास्ट आपातकालीन स्क्रीन दिखाएँ।",
            ],
            recommendedMode: "speech-to-text" as AppMode,
            recommendedModeLabel: "बोलचाल और अनुवाद",
          },
          {
            id: "cognitive_guide",
            category: "cognitive" as DisabilityCategory,
            title: "संज्ञानात्मक, ऑटिज़्म और न्यूरोडाइवर्जेंट",
            subtitle: "फ़ोकस मोड, ध्यान भटकाव हटाना और चरण-दर-चरण मार्गदर्शन",
            icon: Brain,
            description:
              "जब अधिक जानकारी से उलझन महसूस हो, तो फ़ोकस मोड अनावश्यक बैनर और जटिल विकल्प हटाकर स्पष्ट प्रतीकों के साथ शांत, सरल इंटरफ़ेस दिखाता है।",
            actionSteps: [
              "अतिरिक्त तत्व छिपाने और मानसिक भार कम करने के लिए फ़ोकस मोड सक्रिय करें।",
              "अचानक हिलने वाले एनीमेशन हटाने के लिए एनीमेशन कम करें विकल्प चालू करें।",
              "स्पष्ट प्रतीकों के साथ व्यवस्थित और पूर्वानुमेय कार्ड का पालन करें।",
            ],
            recommendedMode: "home" as AppMode,
            recommendedModeLabel: "सरल डैशबोर्ड",
          },
        ]
      : [
          {
            id: "visual_guide",
            category: "visual" as DisabilityCategory,
            title: "Blind & Low Vision Scenarios",
            subtitle: "Screen description, earcons, voice control & high contrast",
            icon: Eye,
            description:
              "When reading is difficult or impossible, UNIFY turns into a fully auditory companion. Say 'Hey Unisense' anytime to navigate or trigger features hands-free. Tap 'Describe Screen' at the top of any page to hear an instant audio layout summary.",
            actionSteps: [
              'Say "Hey Unisense, describe my screen" to get full auditory orientation.',
              'Say "Hey Unisense, navigate to Voice AI" to practice conversation.',
              "Audio Earcons sound distinctive tones on buttons, scans, and tab changes.",
              "Triple-A high contrast dark theme provides high luminance separation for low vision.",
            ],
            recommendedMode: "voice-ai" as AppMode,
            recommendedModeLabel: "Voice AI Companion",
          },
          {
            id: "deaf_guide",
            category: "deaf" as DisabilityCategory,
            title: "Deaf & Hard of Hearing Scenarios",
            subtitle: "Live scrolling captions, translation & sound flash guard",
            icon: Ear,
            description:
              "In everyday counter interactions (pharmacy, doctor, bank), open Speech to Text for large live captions in 15+ languages with split counter view. Enable Sound Guard to detect fire alarms, door knocks, and sirens with screen flashes.",
            actionSteps: [
              "Use 'Speech to Text' mode for two-way live transcriptions with doctors and clerks.",
              "Toggle 'Split Counter View' to flip translations 180° for staff across the desk.",
              "Sound Guard monitors ambient decibels and flashes the screen + vibrates for alarms.",
              "Tap quick phrases ('I am Deaf', 'Write it down') on the home screen for full-screen display.",
            ],
            recommendedMode: "speech-to-text" as AppMode,
            recommendedModeLabel: "Live Captions & Translation",
          },
          {
            id: "dyslexia_guide",
            category: "dyslexia" as DisabilityCategory,
            title: "Dyslexia, ADHD & Reading Scenarios",
            subtitle: "3–5 word phrase chunks, OpenDyslexic font & glare-reduction tints",
            icon: BookOpen,
            description:
              "Dense paragraphs, medication labels, and bank notices can cause visual crowding and reading fatigue. Dyslexia Easy Reader breaks text into 3–5 word chunks with symbol fixation anchors and weighted bottom typography.",
            actionSteps: [
              "Upload or photograph any document/prescription in Easy Reader for instant 3–5 word chunking.",
              "Toggle OpenDyslexic or Atkinson Hyperlegible fonts with the 'Aa' button.",
              "Apply soothing Yellow, Peach, or Mint color tint overlays to reduce visual glare.",
              "Tap any chunk to hear it spoken aloud with synced highlighting.",
            ],
            recommendedMode: "easy-reader" as AppMode,
            recommendedModeLabel: "Dyslexia Easy Reader",
          },
          {
            id: "motor_guide",
            category: "motor" as DisabilityCategory,
            title: "Motor & Mobility Impairments",
            subtitle: "56px+ giant touch targets, tremor tolerance & accessible place finder",
            icon: Hand,
            description:
              "For users with tremors, arthritis, or limited dexterity, UNIFY expands all buttons to 56px+ hit areas, offers hands-free voice navigation, and helps locate wheelchair-accessible washrooms, parking, and venues nearby.",
            actionSteps: [
              "Enable 'Motor Mode' for extra-wide, highly spaced buttons.",
              "Use Accessibility Tracker to locate nearby step-free entrances, accessible washrooms, and parking.",
              "Use 'Hey Unisense' voice commands to control all app settings without touching the screen.",
            ],
            recommendedMode: "accessibility-tracker" as AppMode,
            recommendedModeLabel: "Accessibility Tracker",
          },
          {
            id: "speech_guide",
            category: "speech" as DisabilityCategory,
            title: "Speech & Non-Verbal Communication",
            subtitle: "Instant AAC voice generator, counter cards & translations",
            icon: Activity,
            description:
              "For non-verbal individuals, post-stroke recovery, or vocal cord fatigue, UNIFY generates high-clarity natural speech from one-tap phrase cards or custom typed text.",
            actionSteps: [
              "Tap everyday phrase cards to instantly broadcast clear audio to counter clerks.",
              "Display large high-contrast emergency text full-screen for doctors and pharmacists.",
            ],
            recommendedMode: "speech-to-text" as AppMode,
            recommendedModeLabel: "Speech to Text Captions",
          },
          {
            id: "cognitive_guide",
            category: "cognitive" as DisabilityCategory,
            title: "Cognitive, Autism & Neurodivergent",
            subtitle: "Focus Mode, distraction elimination & step-by-step guidance",
            icon: Brain,
            description:
              "When cognitive overload occurs, Focus Mode strips away all extraneous banners and complex choices, presenting a clean, predictable interface with symbol-assisted prompts.",
            actionSteps: [
              "Activate Focus Mode to hide non-essential UI elements and reduce cognitive load.",
              "Enable Reduce Motion to eliminate disorienting animations and sudden layout shifts.",
              "Follow structured, predictable cards with clear visual iconography.",
            ],
            recommendedMode: "home" as AppMode,
            recommendedModeLabel: "Simplified Dashboard",
          },
        ];

  const APP_TOOLS_GUIDE =
    language === "hi"
      ? [
          {
            id: "tool_tracker",
            title: "सुगम्यता ट्रैकर और नज़दीकी खोज",
            subtitle: "शौचालय, पार्किंग, रेस्तरां, अस्पताल और परिवहन",
            icon: MapPin,
            isDanger: false,
            content:
              "अपने आस-पास या किसी भी शहर में सुगम स्थान और सुविधाएँ खोजें। विस्तृत ८-बिंदु शौचालय सुगम्यता स्थिति, सीढ़ी-रहित प्रवेश जानकारी, पैदल/वाहन मार्ग देखें और सत्यापित सामुदायिक अपडेट जोड़ें।",
            mode: "accessibility-tracker" as AppMode,
          },
          {
            id: "tool_unisense",
            title: "यूनिसेंस वॉइस एआई सहायक",
            subtitle: "'हे यूनिसेंस' के साथ हैंड्स-फ़्री नियंत्रण",
            icon: Bot,
            isDanger: false,
            content:
              "यूनिसेंस आपका अंतर्निहित एआई वॉइस साथी है। सक्रिय करने के लिए कहीं से भी 'हे यूनिसेंस' कहें। यह टैब बदलने, नज़दीकी शौचालय खोजने, डार्क मोड चालू करने, फ़ॉन्ट बदलने या बातचीत करने में मदद करता है।",
            mode: "voice-ai" as AppMode,
          },
          {
            id: "tool_sos",
            title: "५-सेकंड चेतावनी सायरन के साथ ११२ आपातकालीन सहायता",
            subtitle: "गलती से दबने से सुरक्षा और सीधी कॉलिंग",
            icon: ShieldAlert,
            isDanger: true,
            content:
              "एसओएस दबाने पर तेज़ सायरन और ५ सेकंड की गिनती शुरू होती है। यदि गलती से दब गया हो, तो बड़ा रद्द करें बटन तुरंत सायरन रोक देता है। ० सेकंड पर यह ११२ (राष्ट्रीय आपातकालीन हेल्पलाइन) से जुड़ता है और आपके जीपीएस निर्देशांक तैयार रखता है।",
            mode: "home" as AppMode,
          },
          {
            id: "tool_captions",
            title: "बोलचाल और लाइव कैप्शन अनुवाद",
            subtitle: "१५+ विश्व भाषाएँ और उच्चारण सहायता",
            icon: Mic,
            isDanger: false,
            content:
              "बोली जा रही बातचीत को बड़े उच्च-कॉन्ट्रास्ट स्क्रॉलिंग कैप्शन में लिखता है। उच्चारण मार्गदर्शिका के साथ १५+ भाषाओं में रीयल-टाइम अनुवाद का समर्थन करता है।",
            mode: "speech-to-text" as AppMode,
          },
          {
            id: "tool_reader",
            title: "डिस्लेक्सिया ईज़ी रीडर और स्कैनर",
            subtitle: "३–५ शब्दों के हिस्से और प्रतीक सहायता",
            icon: BookOpen,
            isDanger: false,
            content:
              "जटिल अनुच्छेदों को ३–५ शब्दों के सहज हिस्सों में तोड़ने के लिए पाठ चिपकाएँ या लेबल की फ़ोटो लें। इसमें ओपनडिस्लेक्सिक फ़ॉन्ट, प्रतीक और चमक कम करने वाले रंग फ़िल्टर शामिल हैं।",
            mode: "easy-reader" as AppMode,
          },
        ]
      : [
          {
            id: "tool_tracker",
            title: "Accessibility Tracker & Nearby Finder",
            subtitle: "Washrooms, Parking, Restaurants, Hospitals & Transit",
            icon: MapPin,
            isDanger: false,
            content:
              "Discover accessible places and facilities around you or in any searched city. View detailed 8-point washroom accessibility status, step-free entrance info, Walk/Transit/Drive routes, and submit verified community accessibility updates.",
            mode: "accessibility-tracker" as AppMode,
          },
          {
            id: "tool_unisense",
            title: "UNISENSE Voice AI Assistant",
            subtitle: "Hands-Free Control with 'Hey Unisense'",
            icon: Bot,
            isDanger: false,
            content:
              "UNISENSE is your built-in AI voice companion. Say 'Hey Unisense' from anywhere to activate. It acknowledges you and executes voice commands to navigate tabs, find nearby washrooms, toggle dark mode, switch fonts, or chat conversationally.",
            mode: "voice-ai" as AppMode,
          },
          {
            id: "tool_sos",
            title: "112 Emergency SOS with 5-Second Warning Siren",
            subtitle: "Accidental-Press Protection & Direct Calling",
            icon: ShieldAlert,
            isDanger: true,
            content:
              "Pressing SOS triggers a loud acoustic siren and a 5-second digital countdown. If pressed accidentally, a giant Cancel button stops the siren instantly. At 0 seconds, it dials 112 (National Emergency Helpline) and presents your GPS coordinates and medical profile.",
            mode: "home" as AppMode,
          },
          {
            id: "tool_captions",
            title: "Speech to Text Live Captions",
            subtitle: "15+ World Languages & Pronunciation Guides",
            icon: Mic,
            isDanger: false,
            content:
              "Transcribes incoming spoken conversation into high-contrast scrolling captions. Supports real-time translation across 15+ world languages with phonetic romanization.",
            mode: "speech-to-text" as AppMode,
          },
          {
            id: "tool_reader",
            title: "Dyslexia Easy Reader & OCR",
            subtitle: "3–5 Word Phrase Chunks & Symbol Anchors",
            icon: BookOpen,
            isDanger: false,
            content:
              "Paste text or photograph labels to break dense paragraphs into 3–5 word natural phrase chunks. Features OpenDyslexic typography, symbol anchors, and yellow/peach/mint glare-reducing color tints.",
            mode: "easy-reader" as AppMode,
          },
        ];

  const VOICE_COMMANDS_LIST =
    language === "hi"
      ? [
          {
            command: '"हे यूनिसेंस, पास के शौचालय खोजें"',
            desc: "नज़दीकी सुगम शौचालय खोजने के लिए सुगम्यता ट्रैकर खोलता है",
          },
          {
            command: '"हे यूनिसेंस, सुगम्यता ट्रैकर खोलें"',
            desc: "सुगम स्थान और सुविधा खोज पृष्ठ खोलता है",
          },
          {
            command: '"हे यूनिसेंस, वॉइस एआई खोलें"',
            desc: "सीधे वॉइस एआई साथी मोड पर जाता है",
          },
          {
            command: '"हे यूनिसेंस, ईज़ी रीडर खोलें"',
            desc: "डिस्लेक्सिया ईज़ी रीडर खोलता है",
          },
          {
            command: '"हे यूनिसेंस, कैप्शन खोलें"',
            desc: "लाइव बोलचाल और अनुवाद कैप्शन खोलता है",
          },
          {
            command: '"हे यूनिसेंस, ध्वनि रक्षक खोलें"',
            desc: "ध्वनि और फ़्लैश रक्षक खोलता है",
          },
          {
            command: '"हे यूनिसेंस, मार्गदर्शिका खोलें"',
            desc: "यह सुगम्यता मार्गदर्शिका खोलता है",
          },
          {
            command: '"हे यूनिसेंस, होम पर चलें"',
            desc: "मुख्य डैशबोर्ड पर वापस जाता है",
          },
          {
            command: '"हे यूनिसेंस, डार्क मोड चालू करें"',
            desc: "डार्क थीम सक्रिय करता है",
          },
          {
            command: '"हे यूनिसेंस, डिस्लेक्सिक फ़ॉन्ट चालू करें"',
            desc: "ओपनडिस्लेक्सिक फ़ॉन्ट चालू करता है",
          },
          {
            command: '"हे यूनिसेंस, अक्षर बड़े करें"',
            desc: "स्क्रीन पर पाठ का आकार बढ़ाता है",
          },
          {
            command: '"हे यूनिसेंस, मेरी स्क्रीन का विवरण दें"',
            desc: "मौजूदा स्क्रीन की जानकारी बोलकर सुनाता है",
          },
          {
            command: '"हे यूनिसेंस, ११२ आपातकाल कॉल करें"',
            desc: "५-सेकंड का सायरन और ११२ कॉल शुरू करता है",
          },
        ]
      : [
          {
            command: '"Hey Unisense, find nearby washrooms"',
            desc: "Opens Accessibility Tracker to locate nearby washrooms",
          },
          {
            command: '"Hey Unisense, open Accessibility Tracker"',
            desc: "Opens accessible places & facilities discovery",
          },
          {
            command: '"Hey Unisense, navigate to Voice AI"',
            desc: "Switches directly to Voice AI mode",
          },
          {
            command: '"Hey Unisense, navigate to Reader"',
            desc: "Opens Dyslexia Easy Reader",
          },
          {
            command: '"Hey Unisense, open Captions"',
            desc: "Opens live speech-to-text captions",
          },
          {
            command: '"Hey Unisense, open Sound Detector"',
            desc: "Opens Sound and Flash Guard",
          },
          {
            command: '"Hey Unisense, open Guide"',
            desc: "Opens this Accessibility Guide",
          },
          {
            command: '"Hey Unisense, take me Home"',
            desc: "Returns to main home screen",
          },
          {
            command: '"Hey Unisense, turn on Dark Mode"',
            desc: "Enables dark theme",
          },
          {
            command: '"Hey Unisense, turn on Dyslexic Font"',
            desc: "Switches to OpenDyslexic typography",
          },
          {
            command: '"Hey Unisense, make text bigger"',
            desc: "Increases text scale",
          },
          {
            command: '"Hey Unisense, describe my screen"',
            desc: "Reads all screen contents aloud",
          },
          {
            command: '"Hey Unisense, call 112 SOS"',
            desc: "Triggers 5-second siren and 112 call",
          },
        ];

  return (
    <div id="unity-guide-container" className="flex flex-col gap-5 sm:gap-6 py-2 pb-16">
      {/* Top AI Reader Hero Bar */}
      <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5 sm:gap-4">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
              <Compass className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
                  {t.guide.eyebrow}
                </span>
                <span className="text-xs font-semibold text-[var(--text-secondary)]">
                  · {t.guide.subEyebrow}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--text-primary)] mt-0.5">
                {t.guide.heading}
              </h2>
              <p className="text-xs sm:text-sm font-medium text-[var(--text-secondary)] mt-0.5 max-w-xl">
                {t.guide.subtitle}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full md:w-auto justify-end">
            <button
              id="guide-read-all-btn"
              onClick={handleReadEntireGuide}
              className={`touch-target flex flex-1 md:flex-initial items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-xs sm:text-sm font-bold transition-colors active:scale-95 whitespace-normal text-center leading-tight ${
                isReadingEntireGuide
                  ? "bg-[var(--danger)] text-white hover:bg-[var(--danger-hover)]"
                  : "bg-[var(--accent)] text-[var(--accent-fg)] hover:bg-[var(--accent-hover)]"
              }`}
            >
              {isReadingEntireGuide ? <Pause className="h-4 w-4 shrink-0" /> : <Play className="h-4 w-4 shrink-0" />}
              <span>{isReadingEntireGuide ? t.guide.stopReader : t.guide.readGuideBtn}</span>
            </button>

            <button
              id="guide-replay-tutorial-btn"
              onClick={() => {
                triggerHaptic(20);
                onOpenTutorial();
              }}
              title={t.guide.walkthroughBtn}
              className="touch-target flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-2.5 text-xs sm:text-sm font-semibold text-[var(--text-primary)] hover:border-[var(--accent-border)] whitespace-normal text-center leading-tight"
            >
              <RotateCcw className="h-4 w-4 shrink-0 text-[var(--accent-text)]" />
              <span>{t.guide.walkthroughBtn}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Sub-Tabs Selector */}
      <div className="grid grid-cols-1 sm:grid-cols-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 gap-1.5">
        <button
          id="guide-tab-disabilities"
          onClick={() => {
            triggerHaptic(15);
            playEarcon("tap");
            setActiveSubTab("disabilities");
          }}
          className={`touch-target flex-1 rounded-lg py-2.5 px-3 text-xs sm:text-sm font-bold transition-colors ${
            activeSubTab === "disabilities"
              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          {t.guide.tabDisabilities}
        </button>

        <button
          id="guide-tab-tools"
          onClick={() => {
            triggerHaptic(15);
            playEarcon("tap");
            setActiveSubTab("tools");
          }}
          className={`touch-target flex-1 rounded-lg py-2.5 px-3 text-xs sm:text-sm font-bold transition-colors ${
            activeSubTab === "tools"
              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          {t.guide.tabTools}
        </button>

        <button
          id="guide-tab-voice-commands"
          onClick={() => {
            triggerHaptic(15);
            playEarcon("tap");
            setActiveSubTab("voice_commands");
          }}
          className={`touch-target flex-1 rounded-lg py-2.5 px-3 text-xs sm:text-sm font-bold transition-colors ${
            activeSubTab === "voice_commands"
              ? "bg-[var(--accent)] text-[var(--accent-fg)]"
              : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
          }`}
        >
          {t.guide.tabVoice}
        </button>
      </div>

      {/* SUB-TAB 1: DISABILITY SCENARIOS */}
      {activeSubTab === "disabilities" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {DISABILITY_GUIDES.map((guide) => {
            const Icon = guide.icon;
            const isReading = readingSectionId === guide.id;

            return (
              <div
                key={guide.id}
                id={`guide-card-${guide.category}`}
                className={`flex flex-col justify-between rounded-2xl border bg-[var(--bg-card)] p-5 sm:p-6 transition-colors ${
                  isReading
                    ? "border-[var(--accent)] ring-2 ring-[var(--accent-border)]"
                    : "border-[var(--border-subtle)] hover:border-[var(--accent-border)]"
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] text-[var(--accent-text)]">
                        <Icon className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                          {guide.title}
                        </h3>
                        <p className="text-xs font-medium text-[var(--accent-text)]">
                          {guide.subtitle}
                        </p>
                      </div>
                    </div>

                    <button
                      id={`read-section-${guide.id}`}
                      onClick={() =>
                        handleReadSection(
                          guide.id,
                          guide.title,
                          guide.description + " " + guide.actionSteps.join(". ")
                        )
                      }
                      title={
                        isReading
                          ? t.guide.stopReader
                          : t.guide.readGuideBtn
                      }
                      aria-label={
                        isReading
                          ? t.guide.stopReader
                          : t.guide.readGuideBtn
                      }
                      className={`touch-target flex h-9 w-9 items-center justify-center rounded-xl transition-colors shrink-0 ${
                        isReading
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--accent-text)] hover:border-[var(--accent-border)]"
                      }`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed mb-4">
                    {guide.description}
                  </p>

                  <div className="rounded-xl bg-[var(--bg-subtle)] p-3.5 border border-[var(--border-subtle)] mb-4">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)] block mb-2">
                      {t.guide.recommendedActions}
                    </span>
                    <ul className="flex flex-col gap-1.5 text-xs text-[var(--text-primary)]">
                      {guide.actionSteps.map((step, idx) => (
                        <li key={idx} className="flex items-start gap-2">
                          <CheckCircle2 className="h-3.5 w-3.5 text-[var(--accent-text)] shrink-0 mt-0.5" />
                          <span>{step}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-2 pt-3 border-t border-[var(--border-subtle)]">
                  <button
                    onClick={() => applyPresetForDisability(guide.category)}
                    className="touch-target w-full sm:flex-1 flex items-center justify-center gap-1.5 rounded-xl border border-[var(--accent-border)] bg-[var(--accent-surface)] py-2.5 px-3 text-xs font-bold text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)] transition-colors whitespace-normal text-center leading-tight"
                  >
                    <Zap className="h-3.5 w-3.5 shrink-0" />
                    <span>{t.guide.applySettings}</span>
                  </button>

                  <button
                    onClick={() => {
                      triggerHaptic(25);
                      onSelectMode(guide.recommendedMode);
                    }}
                    className="touch-target w-full sm:flex-1 flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] py-2.5 px-3 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-normal text-center leading-tight"
                  >
                    <span>
                      {t.guide.openPrefix} {guide.recommendedModeLabel}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-TAB 2: APP FEATURES & TOOLS */}
      {activeSubTab === "tools" && (
        <div className="flex flex-col gap-4">
          {APP_TOOLS_GUIDE.map((tool) => {
            const Icon = tool.icon;
            const isReading = readingSectionId === tool.id;

            return (
              <div
                key={tool.id}
                className={`rounded-2xl border bg-[var(--bg-card)] p-5 sm:p-6 transition-colors ${
                  isReading
                    ? "border-[var(--accent)] ring-2 ring-[var(--accent-border)]"
                    : "border-[var(--border-subtle)]"
                }`}
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-3">
                  <div className="flex items-center gap-3.5">
                    <div
                      className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                        tool.isDanger
                          ? "bg-[var(--danger)] text-white"
                          : "bg-[var(--accent)] text-[var(--accent-fg)]"
                      }`}
                    >
                      <Icon className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                        {tool.title}
                      </h3>
                      <p className="text-xs font-medium text-[var(--text-secondary)]">
                        {tool.subtitle}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 w-full sm:w-auto justify-end">
                    <button
                      onClick={() => handleReadSection(tool.id, tool.title, tool.content)}
                      aria-label={isReading ? t.guide.stopReader : t.guide.readGuideBtn}
                      className={`touch-target flex h-9 w-9 items-center justify-center rounded-xl transition-colors ${
                        isReading
                          ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                          : "border border-[var(--border-subtle)] bg-[var(--bg-subtle)] text-[var(--accent-text)]"
                      }`}
                    >
                      <Volume2 className="h-4 w-4" />
                    </button>

                    <button
                      onClick={() => {
                        triggerHaptic(20);
                        onSelectMode(tool.mode);
                      }}
                      className="touch-target flex items-center justify-center gap-1.5 rounded-xl bg-[var(--accent)] px-3.5 py-2 text-xs font-bold text-[var(--accent-fg)] hover:bg-[var(--accent-hover)] transition-colors whitespace-normal text-center leading-tight"
                    >
                      <span>{t.guide.openTool}</span>
                      <ArrowRight className="h-3.5 w-3.5 shrink-0" />
                    </button>
                  </div>
                </div>

                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {tool.content}
                </p>
              </div>
            );
          })}
        </div>
      )}

      {/* SUB-TAB 3: VOICE COMMANDS REFERENCE */}
      {activeSubTab === "voice_commands" && (
        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-[var(--accent-fg)]">
              <Bot className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base sm:text-lg font-bold text-[var(--text-primary)]">
                {t.guide.voiceShortcutsHeading}
              </h3>
              <p className="text-xs font-medium text-[var(--text-secondary)]">
                {t.guide.voiceShortcutsDesc}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {VOICE_COMMANDS_LIST.map((cmd, idx) => (
              <div
                key={idx}
                className="flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3.5"
              >
                <Sparkles className="h-4 w-4 text-[var(--accent-text)] shrink-0 mt-0.5" />
                <div>
                  <strong className="text-xs sm:text-sm font-bold text-[var(--text-primary)] block">
                    {cmd.command}
                  </strong>
                  <span className="text-[11px] text-[var(--text-secondary)]">{cmd.desc}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
