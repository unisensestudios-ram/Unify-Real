import React, { useState } from "react";
import { AccessibilitySettings, AppMode } from "../types";
import {
  speakText,
  triggerHaptic,
  playEarcon,
  stopSpeaking,
  subscribeSpeechState,
} from "../services/speechService";
import { useLanguage } from "../i18n/LanguageContext";
import {
  Accessibility,
  ArrowRight,
  BarChart3,
  BookOpen,
  Bot,
  Briefcase,
  Building2,
  Bus,
  Ear,
  ExternalLink,
  Eye,
  Globe,
  GraduationCap,
  Hand,
  HeartPulse,
  Info,
  Laptop,
  MessageSquare,
  Mic,
  PieChart,
  Scale,
  Stethoscope,
  Users,
  Volume2,
  Waves,
} from "lucide-react";

interface InfoModeProps {
  settings: AccessibilitySettings;
  onSelectMode: (mode: AppMode) => void;
}

interface CensusCategory {
  id: string;
  nameEn: string;
  nameHi: string;
  total: number;
  percent: number;
  males: number;
  females: number;
  color: string;
}

// Official Census of India 2011 (Table C-20: Disabled Population by Type of Disability)
const CENSUS_2011_CATEGORIES: CensusCategory[] = [
  {
    id: "movement",
    nameEn: "Movement (Locomotor)",
    nameHi: "गतिशीलता (लोकोमोटर)",
    total: 5436604,
    percent: 20.3,
    males: 3370374,
    females: 2066230,
    color: "#245F56",
  },
  {
    id: "hearing",
    nameEn: "Hearing",
    nameHi: "श्रवण (सुनने में कठिनाई)",
    total: 5071007,
    percent: 18.9,
    males: 2677544,
    females: 2393463,
    color: "#397B70",
  },
  {
    id: "seeing",
    nameEn: "Visual (Seeing)",
    nameHi: "दृष्टि (देखने में कठिनाई)",
    total: 5032463,
    percent: 18.8,
    males: 2638516,
    females: 2393947,
    color: "#4B9488",
  },
  {
    id: "other",
    nameEn: "Any Other Disability",
    nameHi: "अन्य दिव्यांगता",
    total: 4927011,
    percent: 18.4,
    males: 2727828,
    females: 2199183,
    color: "#67ADA0",
  },
  {
    id: "multiple",
    nameEn: "Multiple Disabilities",
    nameHi: "बहु-दिव्यांगता",
    total: 2116487,
    percent: 7.9,
    males: 1162604,
    females: 953883,
    color: "#3D6C78",
  },
  {
    id: "speech",
    nameEn: "Speech",
    nameHi: "वाक् (बोलने में कठिनाई)",
    total: 1998535,
    percent: 7.5,
    males: 1122896,
    females: 875639,
    color: "#578C99",
  },
  {
    id: "mental-retardation",
    nameEn: "Mental Retardation (Intellectual)",
    nameHi: "बौद्धिक दिव्यांगता",
    total: 1505624,
    percent: 5.6,
    males: 870708,
    females: 634916,
    color: "#76A8B4",
  },
  {
    id: "mental-illness",
    nameEn: "Mental Illness",
    nameHi: "मानसिक अस्वस्थता",
    total: 722826,
    percent: 2.7,
    males: 415732,
    females: 307094,
    color: "#99C3CC",
  },
];

const CENSUS_2011_TOTAL = 26814994;

export const InfoMode: React.FC<InfoModeProps> = ({ settings, onSelectMode }) => {
  const { language } = useLanguage();
  const isHi = language === "hi";

  const [chartView, setChartView] = useState<"bar" | "donut" | "gender">("bar");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("movement");
  const [activeChallengeId, setActiveChallengeId] = useState<string>("education");
  const [isReadingSummary, setIsReadingSummary] = useState(false);

  React.useEffect(() => {
    return subscribeSpeechState(setIsReadingSummary);
  }, []);

  const selectedCategory =
    CENSUS_2011_CATEGORIES.find((c) => c.id === selectedCategoryId) ||
    CENSUS_2011_CATEGORIES[0];

  const handleSpeakOverview = () => {
    triggerHaptic(25);
    if (isReadingSummary) {
      stopSpeaking();
      return;
    }
    const text = isHi
      ? "विश्व स्वास्थ्य संगठन के अनुसार, दुनिया भर में लगभग 1.3 अरब लोग, यानी वैश्विक आबादी का लगभग 16 प्रतिशत या हर 6 में से 1 व्यक्ति, महत्वपूर्ण दिव्यांगता का अनुभव करता है। भारत की जनगणना 2011 के अनुसार देश में 2 करोड़ 68 लाख 14 हजार 994 दिव्यांग व्यक्ति दर्ज किए गए हैं, जो कुल जनसंख्या का 2.21 प्रतिशत है। इसमें गतिशीलता 20.3 प्रतिशत, श्रवण 18.9 प्रतिशत, दृष्टि 18.8 प्रतिशत, वाक् 7.5 प्रतिशत, बौद्धिक दिव्यांगता 5.6 प्रतिशत, मानसिक अस्वस्थता 2.7 प्रतिशत, बहु-दिव्यांगता 7.9 प्रतिशत और अन्य 18.4 प्रतिशत शामिल हैं।"
      : "According to the World Health Organization, an estimated 1.3 billion people worldwide—about 16 percent of the global population, or 1 in 6 people—experience significant disability. According to India's Census 2011, 26.8 million persons, or 2.21 percent of the national population, were recorded with disabilities, led by movement at 20.3 percent, hearing at 18.9 percent, visual at 18.8 percent, multiple disabilities at 7.9 percent, speech at 7.5 percent, intellectual disability at 5.6 percent, mental illness at 2.7 percent, and other categories at 18.4 percent.";
    speakText(text, settings.speechSpeed || 1.0);
  };

  const disabilityTypes = [
    {
      id: "visual",
      icon: Eye,
      title: isHi ? "दृष्टि दिव्यांगता" : "Visual Disabilities",
      desc: isHi
        ? "इसमें पूर्ण दृष्टिहीनता, कम दृष्टि और रंग पहचान संबंधी कठिनाइयाँ शामिल हैं, जिनमें स्क्रीन रीडर, बड़े अक्षर, उच्च कॉन्ट्रास्ट और ऑडियो सहायता की आवश्यकता होती है।"
        : "Includes total blindness, low vision, and colour-vision impairments. Individuals benefit from screen readers, scalable text, high-contrast interfaces, and audio descriptions.",
    },
    {
      id: "hearing",
      icon: Ear,
      title: isHi ? "श्रवण दिव्यांगता" : "Hearing Disabilities",
      desc: isHi
        ? "इसमें आंशिक या पूर्ण बधिरता शामिल है। लाइव कैप्शन, भारतीय सांकेतिक भाषा (ISL) और दृश्य अलर्ट संवाद को सुगम बनाते हैं।"
        : "Encompasses hard-of-hearing conditions and profound deafness. Real-time captioning, Indian Sign Language (ISL), and visual or tactile alerts support everyday communication.",
    },
    {
      id: "speech",
      icon: MessageSquare,
      title: isHi ? "वाक् और संवाद दिव्यांगता" : "Speech & Communication Disabilities",
      desc: isHi
        ? "बोलने में कठिनाई, हकलाना, वाचाघात या गैर-मौखिक स्थितियाँ। टेक्स्ट-टू-स्पीच, प्रतीक कार्ड और सांकेतिक भाषा प्रभावी विकल्प देते हैं।"
        : "Covers non-verbal communication, stammering, aphasia, and voice impairments. Text-to-speech output, symbol communication cards, and sign language offer reliable expression.",
    },
    {
      id: "physical",
      icon: Accessibility,
      title: isHi ? "शारीरिक और गतिशीलता दिव्यांगता" : "Physical & Mobility Disabilities",
      desc: isHi
        ? "अंग संचालन, मांसपेशियों, जोड़ों या संतुलन को प्रभावित करने वाली स्थितियाँ। रैंप, चौड़े स्पर्श बटन और वॉइस नियंत्रण उपयोगी होते हैं।"
        : "Conditions affecting movement, dexterity, stamina, or balance. Step-free infrastructure, 56px+ large touch targets, and hands-free voice control reduce physical strain.",
    },
    {
      id: "intellectual",
      icon: BookOpen,
      title: isHi ? "बौद्धिक और अधिगम दिव्यांगता" : "Intellectual & Learning Disabilities",
      desc: isHi
        ? "डिस्लेक्सिया, पढ़ने-समझने या स्मृति संबंधी अंतर। सरल वाक्य खंड, स्पष्ट फ़ॉन्ट और प्रतीक पठन को आसान बनाते हैं।"
        : "Includes dyslexia, dyscalculia, and developmental intellectual differences. Short chunked phrasing, dyslexia-friendly fonts, and visual symbol anchors improve comprehension.",
    },
    {
      id: "psychosocial",
      icon: HeartPulse,
      title: isHi ? "मनो-सामाजिक दिव्यांगता" : "Psychosocial Disabilities",
      desc: isHi
        ? "दीर्घकालिक मानसिक स्वास्थ्य स्थितियाँ जो एकाग्रता, तनाव या सामाजिक भागीदारी को प्रभावित करती हैं। शांत इंटरफ़ेस और फ़ोकस मोड मददगार हैं।"
        : "Long-term mental health conditions affecting daily participation, stress regulation, or concentration. Predictable layouts, reduced motion, and distraction-free focus modes help.",
    },
  ];

  const challenges = [
    {
      id: "education",
      icon: GraduationCap,
      label: isHi ? "शिक्षा" : "Education",
      problem: isHi
        ? "अधिकांश पाठ्यपुस्तकें, कक्षाएँ और परीक्षाएँ केवल मुद्रित पाठ या मौखिक व्याख्यान पर निर्भर होती हैं।"
        : "Many classrooms, printed textbooks, and digital exams rely solely on dense text or spoken lectures without captions or screen-reader structure.",
      impact: isHi
        ? "दृष्टि, श्रवण या पठन अंतर वाले विद्यार्थियों के लिए सीखने में पिछड़ने और स्कूल छोड़ने की संभावना बढ़ जाती है।"
        : "Students with visual, hearing, or learning disabilities face delayed progression, lower completion rates, and unequal learning outcomes.",
      solution: isHi
        ? "डिजिटल सुगम्य सामग्री, लाइव कैप्शन, भारतीय सांकेतिक भाषा समर्थन और छोटे भागों में बंटा पठन (Easy Reader)।"
        : "Provide accessible digital curricula, live captions, ISL interpretation, screen-reader semantics, and chunked reading aids like Easy Reader.",
    },
    {
      id: "communication",
      icon: MessageSquare,
      label: isHi ? "संवाद" : "Communication",
      problem: isHi
        ? "दवाखानों, बैंकों, अस्पतालों और सार्वजनिक काउंटरों पर केवल तेज़ बोलचाल पर निर्भरता होती है।"
        : "Public counters, clinics, banks, and emergency desks often assume spoken conversation without written, visual, or sign alternatives.",
      impact: isHi
        ? "महत्वपूर्ण स्वास्थ्य निर्देश, वित्तीय जानकारी या आपातकालीन चेतावनी छूटने का जोखिम रहता है।"
        : "Critical medical dosages, civic guidance, or urgent notices can be misunderstood, causing isolation and safety risks.",
      solution: isHi
        ? "दो-तरफ़ा लाइव कैप्शन और अनुवाद, काउंटर फ़्लिप कार्ड, त्वरित आवाज़ कार्ड और ISL संवाद उपकरण।"
        : "Deploy two-way speech-to-text translation, counter-flip display cards, quick spoken assistance phrases, and sign language support.",
    },
    {
      id: "employment",
      icon: Briefcase,
      label: isHi ? "रोज़गार" : "Employment",
      problem: isHi
        ? "असुगम कार्यालय भवन, बिना स्क्रीन-रीडर वाले आंतरिक सॉफ्टवेयर और लचीले संवाद विकल्पों की कमी।"
        : "Inaccessible workplaces, incompatible enterprise software, and rigid interview or onboarding formats exclude qualified talent.",
      impact: isHi
        ? "कौशल होने के बावजूद दिव्यांग व्यक्तियों में बेरोज़गारी दर अधिक और आर्थिक आत्मनिर्भरता कम रहती है।"
        : "Leads to disproportionately lower employment rates, underemployment, and financial dependence despite strong capability.",
      solution: isHi
        ? "कार्यस्थल पर सहायक तकनीक, WCAG-अनुरूप सॉफ्टवेयर, रैंप-युक्त प्रवेश और उचित कार्यस्थल अनुकूलन।"
        : "Adopt WCAG-compliant digital workflows, assistive tools, step-free premises, and flexible communication accommodations.",
    },
    {
      id: "transport",
      icon: Bus,
      label: isHi ? "परिवहन" : "Transportation",
      problem: isHi
        ? "बिना रैंप वाले बस स्टॉप, अस्पष्ट घोषणाएँ, टूटे फुटपाथ और सुगम शौचालयों की जानकारी का अभाव।"
        : "Steps without ramps, unannounced transit stops, uneven pavements, and scarce information about step-free washrooms or stations.",
      impact: isHi
        ? "व्यक्ति कार्यस्थल, अस्पताल या सामाजिक आयोजनों तक स्वतंत्र रूप से यात्रा करने से वंचित हो सकते हैं।"
        : "Restricts independent travel to work, education, healthcare appointments, and community events.",
      solution: isHi
        ? "सत्यापित सुगम्यता मानचित्र (Accessibility Tracker), दृश्य-श्रव्य मार्ग घोषणाएँ और चरण-दर-चरण नेविगेशन।"
        : "Provide verified accessible facility locators, dual audio-visual transit announcements, and step-free route planning.",
    },
    {
      id: "healthcare",
      icon: Stethoscope,
      label: isHi ? "स्वास्थ्य सेवा" : "Healthcare",
      problem: isHi
        ? "अस्पतालों में सांकेतिक भाषा दुभाषियों की कमी, छोटी लिखावट वाली दवा पर्चियाँ और असुगम जांच मेज़।"
        : "Lack of sign-language support in clinics, tiny prescription labels, and inaccessible waiting or examination facilities.",
      impact: isHi
        ? "रोगी अपने लक्षण ठीक से नहीं बता पाते या दवा की गलत खुराक लेने का खतरा बढ़ जाता है।"
        : "Patients struggle to describe symptoms accurately or interpret medication instructions safely.",
      solution: isHi
        ? "वॉइस अभ्यास सहायक, ईज़ी रीडर से पर्ची स्कैन, और ११२ त्वरित आपातकालीन सहायता।"
        : "Use appointment communication practice tools, OCR prescription chunking in Easy Reader, and accessible 112 emergency workflows.",
    },
    {
      id: "digital",
      icon: Laptop,
      label: isHi ? "डिजिटल तकनीक" : "Digital Technology",
      problem: isHi
        ? "बिना ऑल्ट-टेक्स्ट वाली वेबसाइट, कम कॉन्ट्रास्ट वाले छोटे बटन और बिना कैप्शन के वीडियो।"
        : "Websites and apps built with low contrast, tiny tap targets, unlabelled controls, or uncaptioned audio and video.",
      impact: isHi
        ? "ऑनलाइन बैंकिंग, सरकारी सेवाएँ, शिक्षा पोर्टल और संवाद ऐप्स लाखों लोगों के लिए बंद हो जाते हैं।"
        : "Locks people out of essential online banking, civic portals, telehealth, and everyday digital communication.",
      solution: isHi
        ? "WCAG मानकों का पालन, स्केलेबल फ़ॉन्ट, डिस्लेक्सिया-अनुकूल टाइपोग्राफ़ी और कीबोर्ड/वॉइस नेविगेशन।"
        : "Build with WCAG standards, scalable typography, dyslexia-friendly fonts, keyboard navigation, and voice commands.",
    },
  ];

  const activeChallenge =
    challenges.find((c) => c.id === activeChallengeId) || challenges[0];

  const socialImpacts = [
    {
      title: isHi ? "सामाजिक बहिष्कार" : "Social Exclusion",
      desc: isHi
        ? "जब सार्वजनिक स्थान, कार्यक्रम और डिजिटल मंच सुगम नहीं होते, तो लोग समुदाय से अलग-थलग पड़ सकते हैं।"
        : "Physical and communication barriers isolate individuals from community life, civic participation, and social gatherings.",
    },
    {
      title: isHi ? "शैक्षिक असमानता" : "Educational Inequality",
      desc: isHi
        ? "सहायक सामग्री की कमी से छात्रों को समान अवसर नहीं मिलते, जिसका सीधा असर उच्च शिक्षा पर पड़ता है।"
        : "Unadapted learning formats create avoidable learning gaps and limit access to higher education and training.",
    },
    {
      title: isHi ? "रोज़गार में कठिनाई" : "Employment Difficulties",
      desc: isHi
        ? "सुगम परिवहन और अनुकूलित कार्य-साधनों के बिना योग्य व्यक्ति भी रोज़गार के अवसर खो देते हैं।"
        : "Barriers in transit, recruitment, and workplace tools prevent capable people from entering or advancing in careers.",
    },
    {
      title: isHi ? "संवाद की बाधाएँ" : "Communication Barriers",
      desc: isHi
        ? "सांकेतिक भाषा, कैप्शन या सरल पठन के अभाव में रोज़मर्रा के सामान्य कार्य भी कठिन हो जाते हैं।"
        : "Without captions, sign support, or plain language, routine interactions at shops, clinics, and offices become stressful.",
    },
    {
      title: isHi ? "सार्वजनिक सेवाओं तक असमान पहुँच" : "Unequal Access to Public Services",
      desc: isHi
        ? "अस्पताल, परिवहन, बैंक और सरकारी पोर्टल सुगम न होने पर बुनियादी अधिकार प्रभावित होते हैं।"
        : "Inaccessible healthcare clinics, transit hubs, washrooms, and civic portals limit equal access to essential public services.",
    },
  ];

  const unisenseModules: Array<{
    mode: AppMode;
    icon: React.ComponentType<{ className?: string }>;
    title: string;
    desc: string;
  }> = [
    {
      mode: "voice-ai",
      icon: Bot,
      title: isHi ? "वॉइस एआई (Voice AI)" : "Voice AI",
      desc: isHi
        ? "दृष्टिबाधित या गतिशीलता सहायता वाले उपयोगकर्ताओं को हाथों से मुक्त बातचीत, डॉक्टर/दवाखाना अभ्यास और आवाज़ नियंत्रण देता है।"
        : "Supports blind, low-vision, and motor-impaired users with hands-free conversation, appointment practice, and spoken guidance.",
    },
    {
      mode: "speech-to-text",
      icon: Mic,
      title: isHi ? "बोलचाल और अनुवाद (Speech & Translation)" : "Speech & Translation",
      desc: isHi
        ? "बधिर और कम सुनने वाले व्यक्तियों तथा अलग-अलग भाषा बोलने वालों के लिए रीयल-टाइम बड़े कैप्शन, १५+ भाषाओं में अनुवाद और काउंटर फ़्लिप कार्ड।"
        : "Delivers continuous large captions, 15+ language two-way translation, and 180° counter-flip cards for Deaf users and multilingual conversations.",
    },
    {
      mode: "sign-language",
      icon: Hand,
      title: isHi ? "भारतीय सांकेतिक भाषा (Indian Sign Language)" : "Indian Sign Language",
      desc: isHi
        ? "कैमरा संकेत पहचान, ISLRTC-सत्यापित अध्ययन पुस्तकालय, टेक्स्ट-टू-साइन खोज और दैनिक वाक्यों द्वारा सांकेतिक संवाद को सरल बनाता है।"
        : "Bridges sign and spoken communication through camera sign detection, an ISLRTC learning library, text-to-sign lookup, and quick everyday phrases.",
    },
    {
      mode: "easy-reader",
      icon: BookOpen,
      title: isHi ? "ईज़ी रीडर (Easy Reader)" : "Easy Reader",
      desc: isHi
        ? "डिस्लेक्सिया और पठन कठिनाई वाले लोगों के लिए पर्चियों व दस्तावेज़ों को ३–५ शब्दों के सरल हिस्सों, प्रतीकों और ऑडियो में बदलता है।"
        : "Transforms complex documents and prescriptions into 3–5 word chunks with symbol anchors and synchronized audio for dyslexia and cognitive support.",
    },
    {
      mode: "sound-detector",
      icon: Waves,
      title: isHi ? "ध्वनि रक्षक (Sound Guard)" : "Sound Guard",
      desc: isHi
        ? "बधिर और कम सुनने वाले उपयोगकर्ताओं के लिए अलार्म, सायरन और दरवाज़े की दस्तक पर तुरंत स्क्रीन फ़्लैश व कंपन चेतावनी देता है।"
        : "Monitors ambient decibels for fire alarms, sirens, and door knocks, triggering visual screen flashes and tactile vibration alerts for Deaf safety.",
    },
  ];

  const references = [
    {
      org: isHi ? "विश्व स्वास्थ्य संगठन (WHO)" : "World Health Organization (WHO)",
      year: "2023",
      title: isHi
        ? "दिव्यांगता तथ्य पत्र (Disability Fact Sheet) — वैश्विक १.३ अरब / १६% अनुमान"
        : "Disability Fact Sheet — Global prevalence estimate (1.3 billion / 16% / 1 in 6)",
      url: "https://www.who.int/news-room/fact-sheets/detail/disability",
    },
    {
      org: isHi ? "विश्व स्वास्थ्य संगठन (WHO)" : "World Health Organization (WHO)",
      year: "2022",
      title: isHi
        ? "दिव्यांग व्यक्तियों के लिए स्वास्थ्य समता पर वैश्विक रिपोर्ट"
        : "Global Report on Health Equity for Persons with Disabilities",
      url: "https://www.who.int/publications/i/item/9789240063600",
    },
    {
      org: isHi
        ? "भारत के महापंजीयक एवं जनगणना आयुक्त का कार्यालय"
        : "Office of the Registrar General & Census Commissioner, India",
      year: "2011",
      title: isHi
        ? "भारत की जनगणना २०११ — दिव्यांग जनसंख्या तालिका (Table C-20: २,६८,१४,९९४ व्यक्ति)"
        : "Census of India 2011 — Data on Disability (Table C-20: 26,814,994 persons)",
      url: "https://censusindia.gov.in",
    },
    {
      org: isHi
        ? "सांख्यिकी और कार्यक्रम कार्यान्वयन मंत्रालय (MoSPI), भारत सरकार"
        : "Ministry of Statistics & Programme Implementation (MoSPI), Govt. of India",
      year: "2021 / 2018",
      title: isHi
        ? "भारत में दिव्यांगजन: सांख्यिकीय प्रोफ़ाइल (२०२१) एवं NSS ७६वाँ दौर रिपोर्ट संख्या ५८३ (२०१८)"
        : "Persons with Disabilities (Divyangjan) in India: Statistical Profile (2021) & NSS 76th Round Report No. 583 (2018)",
      url: "https://www.mospi.gov.in",
    },
    {
      org: isHi
        ? "दिव्यांगजन सशक्तिकरण विभाग (DEPwD), भारत सरकार"
        : "Department of Empowerment of Persons with Disabilities (DEPwD), Govt. of India",
      year: "2016",
      title: isHi
        ? "दिव्यांगजन अधिकार अधिनियम (RPwD Act), २०१६ और सुगम्य भारत अभियान"
        : "Rights of Persons with Disabilities (RPwD) Act, 2016 & Accessible India Campaign",
      url: "https://depwd.gov.in",
    },
  ];

  // Calculate SVG donut segments cleanly
  const donutRadius = 64;
  const donutCircumference = 2 * Math.PI * donutRadius;
  let runningPercent = 0;

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Header Banner */}
      <section className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-8 shadow-xs">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
          <div className="space-y-2 max-w-3xl">
            <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[var(--accent-text)]">
              <Info className="h-4 w-4" aria-hidden="true" />
              <span>
                {isHi
                  ? "UNIFY जागरूकता एवं शोध केंद्र"
                  : "UNIFY Disability Awareness & Research Centre"}
              </span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-[var(--text-primary)]">
              {isHi
                ? "दिव्यांगता, आँकड़े, चुनौतियाँ और सुगम समाधान"
                : "Understanding Disability, Statistics & Accessible Solutions"}
            </h1>
            <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
              {isHi
                ? "विश्व स्वास्थ्य संगठन (WHO) और भारत की जनगणना २०११ के प्रमाणित आँकड़ों के साथ वैश्विक और भारतीय परिप्रेक्ष्य, दैनिक बाधाओं और समावेशी प्रौद्योगिकी की भूमिका को समझें।"
                : "Explore verified global and Indian data from WHO and Census of India 2011 alongside clear explanations of disabilities, everyday barriers, social impact, and assistive solutions."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleSpeakOverview}
            aria-pressed={isReadingSummary}
            className={`touch-target inline-flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-xs sm:text-sm font-bold shrink-0 transition-colors cursor-pointer ${
              isReadingSummary
                ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                : "border-[var(--accent-border)] bg-[var(--accent-surface)] text-[var(--accent-text)] hover:bg-[var(--accent)] hover:text-[var(--accent-fg)]"
            }`}
          >
            <Volume2 className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>
              {isReadingSummary
                ? isHi
                  ? "सुनना रोकें"
                  : "Stop Audio"
                : isHi
                ? "सारांश बोलकर सुनें"
                : "Listen to Overview"}
            </span>
          </button>
        </div>

        {/* Section Anchor Navigation */}
        <nav
          aria-label={isHi ? "जानकारी अनुभाग" : "Information sections"}
          className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex flex-wrap gap-2"
        >
          {[
            { id: "info-world", label: isHi ? "१. वैश्विक परिदृश्य" : "1. Global Data" },
            { id: "info-india", label: isHi ? "२. भारत (जनगणना २०११)" : "2. India (Census 2011)" },
            { id: "info-types", label: isHi ? "३. प्रकार" : "3. Types" },
            { id: "info-challenges", label: isHi ? "४. चुनौतियाँ" : "4. Challenges" },
            { id: "info-impact", label: isHi ? "५. सामाजिक प्रभाव" : "5. Social Impact" },
            { id: "info-unisense", label: isHi ? "६. UNIFY सहायता" : "6. How UNIFY Helps" },
            { id: "info-sources", label: isHi ? "७. स्रोत" : "7. Sources" },
          ].map((sec) => (
            <a
              key={sec.id}
              href={`#${sec.id}`}
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-3 py-1.5 text-xs font-semibold text-[var(--text-primary)] hover:border-[var(--accent)] hover:text-[var(--accent-text)] transition-colors"
            >
              {sec.label}
            </a>
          ))}
        </nav>
      </section>

      {/* 1. DISABILITY AROUND THE WORLD */}
      <section
        id="info-world"
        aria-labelledby="info-world-heading"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 space-y-5 scroll-mt-20"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-surface)] text-[var(--accent-text)] border border-[var(--accent-border)]">
            <Globe className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="info-world-heading"
              className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]"
            >
              {isHi ? "१. विश्व भर में दिव्यांगता" : "1. Disability Around the World"}
            </h2>
            <p className="text-xs font-semibold text-[var(--accent-text)] mt-0.5">
              {isHi ? "स्रोत: विश्व स्वास्थ्य संगठन (WHO), २०२३" : "Source: World Health Organization (WHO), 2023"}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-4 sm:p-5">
            <div className="text-2xl sm:text-3xl font-extrabold text-[var(--accent-text)] tabular-nums">
              {isHi ? "~१.३ अरब" : "~1.3 Billion"}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] mt-1">
              {isHi
                ? "लोग विश्व स्तर पर महत्वपूर्ण दिव्यांगता का अनुभव करते हैं"
                : "People experience significant disability worldwide"}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5">
            <div className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {isHi ? "~१६%" : "~16%"}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)] mt-1">
              {isHi
                ? "वैश्विक जनसंख्या का लगभग १६% हिस्सा (WHO)"
                : "Approximately 16% of the global population (WHO)"}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5">
            <div className="text-2xl sm:text-3xl font-extrabold text-[var(--text-primary)] tabular-nums">
              {isHi ? "६ में १" : "1 in 6"}
            </div>
            <div className="text-xs sm:text-sm font-semibold text-[var(--text-secondary)] mt-1">
              {isHi
                ? "दुनिया भर में हर ६ में से १ व्यक्ति प्रभावित"
                : "Persons globally affected by significant disability"}
            </div>
          </div>
        </div>

        <p className="text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed">
          {isHi
            ? "WHO के अनुसार वैश्विक स्तर पर दिव्यांगता का बढ़ता प्रसार मुख्य रूप से बढ़ती उम्र, दीर्घकालिक स्वास्थ्य स्थितियों और पर्यावरणीय व सामाजिक बाधाओं से जुड़ा है। दिव्यांगता केवल किसी चिकित्सकीय स्थिति से नहीं, बल्कि स्वास्थ्य स्थिति और व्यक्तिगत व पर्यावरणीय बाधाओं के बीच की अंतःक्रिया से उत्पन्न होती है।"
            : "WHO notes that the global prevalence of disability is rising in part due to population ageing and an increase in chronic health conditions. Disability arises from the interaction between individuals with a health condition and personal or environmental barriers—meaning accessible infrastructure, communication tools, and inclusive policies directly expand everyday independence."}
        </p>
      </section>

      {/* 2. DISABILITY IN INDIA (CENSUS 2011 + INTERACTIVE CHARTS) */}
      <section
        id="info-india"
        aria-labelledby="info-india-heading"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 space-y-5 scroll-mt-20"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-surface)] text-[var(--accent-text)] border border-[var(--accent-border)]">
              <Users className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="info-india-heading"
                className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]"
              >
                {isHi ? "२. भारत में दिव्यांगता (जनगणना २०११)" : "2. Disability in India (Census 2011)"}
              </h2>
              <p className="text-xs font-semibold text-[var(--accent-text)] mt-0.5">
                {isHi
                  ? "आधिकारिक आँकड़े: भारत की जनगणना २०११ (तालिका C-20) · २,६८,१४,९९४ कुल व्यक्ति (२.२१% जनसंख्या)"
                  : "Official Data: Census of India 2011 (Table C-20) · 26,814,994 Total Persons (2.21% of Population)"}
              </p>
            </div>
          </div>

          {/* Chart Mode Switcher */}
          <div
            role="group"
            aria-label={isHi ? "चार्ट दृश्य बदलें" : "Switch chart visualization"}
            className="inline-flex rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-1 shrink-0"
          >
            {[
              { id: "bar" as const, icon: BarChart3, label: isHi ? "बार चार्ट" : "Bar Chart" },
              { id: "donut" as const, icon: PieChart, label: isHi ? "अनुपात" : "Share Donut" },
              { id: "gender" as const, icon: Users, label: isHi ? "पुरुष / महिला" : "Male vs Female" },
            ].map((tab) => {
              const Icon = tab.icon;
              const active = chartView === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic(15);
                    playEarcon("tap");
                    setChartView(tab.id);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                    active
                      ? "bg-[var(--accent)] text-[var(--accent-fg)]"
                      : "text-[var(--text-secondary)] hover:text-[var(--text-primary)]"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{tab.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Top India Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 sm:p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {isHi ? "कुल दिव्यांग व्यक्ति (२०११)" : "Total Recorded (2011)"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[var(--accent-text)] tabular-nums mt-1">
              26,814,994
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {isHi ? "२.६८ करोड़ (जनसंख्या का २.२१%)" : "2.68 Crore (2.21% of India)"}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 sm:p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {isHi ? "पुरुष (२०११)" : "Males (2011)"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tabular-nums mt-1">
              14,986,202
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {isHi ? "कुल का ५५.९%" : "55.9% of recorded total"}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 sm:p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {isHi ? "महिलाएँ (२०११)" : "Females (2011)"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tabular-nums mt-1">
              11,824,355
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {isHi ? "कुल का ४४.१%" : "44.1% of recorded total"}
            </div>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-3.5 sm:p-4">
            <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--text-muted)]">
              {isHi ? "प्रमुख श्रेणी (२०११)" : "Largest Category (2011)"}
            </div>
            <div className="text-lg sm:text-xl font-extrabold text-[var(--text-primary)] tabular-nums mt-1">
              20.3%
            </div>
            <div className="text-xs text-[var(--text-secondary)]">
              {isHi ? "गतिशीलता (५४.३६ लाख)" : "Movement (5.44M persons)"}
            </div>
          </div>
        </div>

        {/* Interactive Chart + Category Inspector */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5">
            {chartView === "bar" && (
              <div className="space-y-3" role="list" aria-label="Census 2011 Disability Categories">
                <div className="text-xs font-bold text-[var(--text-secondary)] mb-2">
                  {isHi
                    ? "किसी भी श्रेणी पर क्लिक करके विस्तृत आँकड़े देखें (स्रोत: जनगणना २०११):"
                    : "Select any bar to inspect exact Census 2011 counts:"}
                </div>
                {CENSUS_2011_CATEGORIES.map((cat) => {
                  const isSelected = cat.id === selectedCategory.id;
                  const widthPct = Math.max(10, (cat.percent / 21) * 100);
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        triggerHaptic(10);
                        setSelectedCategoryId(cat.id);
                      }}
                      className={`w-full text-left rounded-xl p-2.5 transition-all cursor-pointer border ${
                        isSelected
                          ? "border-[var(--accent)] bg-[var(--bg-card)] shadow-xs"
                          : "border-transparent hover:bg-[var(--bg-card)]/70"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 text-xs sm:text-sm font-semibold mb-1.5">
                        <span className="text-[var(--text-primary)] truncate">
                          {isHi ? cat.nameHi : cat.nameEn}
                        </span>
                        <span className="tabular-nums font-bold text-[var(--accent-text)] shrink-0">
                          {cat.total.toLocaleString("en-IN")} ({cat.percent}%)
                        </span>
                      </div>
                      <div className="h-3 w-full rounded-full bg-[var(--bg-subtle)] overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${widthPct}%`,
                            backgroundColor: cat.color,
                          }}
                        />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {chartView === "donut" && (
              <div className="flex flex-col sm:flex-row items-center gap-6 py-2">
                <div className="relative shrink-0">
                  <svg
                    width="180"
                    height="180"
                    viewBox="0 0 180 180"
                    role="img"
                    aria-label="Census 2011 Disability Share Donut Chart"
                  >
                    <g transform="translate(90,90) rotate(-90)">
                      {CENSUS_2011_CATEGORIES.map((cat) => {
                        const dash = (cat.percent / 100) * donutCircumference;
                        const offset = -(runningPercent / 100) * donutCircumference;
                        runningPercent += cat.percent;
                        const isSelected = cat.id === selectedCategory.id;
                        return (
                          <circle
                            key={cat.id}
                            r={donutRadius}
                            cx={0}
                            cy={0}
                            fill="transparent"
                            stroke={cat.color}
                            strokeWidth={isSelected ? 28 : 22}
                            strokeDasharray={`${dash} ${donutCircumference}`}
                            strokeDashoffset={offset}
                            className="cursor-pointer transition-all duration-200"
                            onClick={() => setSelectedCategoryId(cat.id)}
                          />
                        );
                      })}
                    </g>
                  </svg>
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none px-4">
                    <span className="text-lg font-extrabold text-[var(--text-primary)] tabular-nums">
                      {selectedCategory.percent}%
                    </span>
                    <span className="text-[10px] font-bold text-[var(--text-secondary)] leading-tight line-clamp-2">
                      {isHi ? selectedCategory.nameHi : selectedCategory.nameEn}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 flex-1 w-full">
                  {CENSUS_2011_CATEGORIES.map((cat) => {
                    const active = cat.id === selectedCategory.id;
                    return (
                      <button
                        key={cat.id}
                        type="button"
                        onClick={() => setSelectedCategoryId(cat.id)}
                        className={`flex items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs cursor-pointer transition-colors ${
                          active
                            ? "border-[var(--accent)] bg-[var(--bg-card)] font-bold"
                            : "border-[var(--border-subtle)] bg-[var(--bg-card)]/60 hover:bg-[var(--bg-card)]"
                        }`}
                      >
                        <span className="flex items-center gap-2 min-w-0">
                          <span
                            className="h-3 w-3 rounded-sm shrink-0"
                            style={{ backgroundColor: cat.color }}
                          />
                          <span className="truncate text-[var(--text-primary)]">
                            {isHi ? cat.nameHi : cat.nameEn}
                          </span>
                        </span>
                        <span className="tabular-nums text-[var(--accent-text)] shrink-0">
                          {cat.percent}%
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {chartView === "gender" && (
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[var(--text-secondary)]">
                  <span>
                    {isHi ? "श्रेणी के अनुसार पुरुष और महिला संख्या (२०११):" : "Male vs. Female distribution by category (Census 2011):"}
                  </span>
                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#245F56]" />
                      {isHi ? "पुरुष" : "Male"}
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-sm bg-[#67ADA0]" />
                      {isHi ? "महिला" : "Female"}
                    </span>
                  </div>
                </div>
                {CENSUS_2011_CATEGORIES.map((cat) => {
                  const malePct = Math.round((cat.males / cat.total) * 100);
                  const femalePct = 100 - malePct;
                  const active = cat.id === selectedCategory.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`w-full text-left rounded-xl p-2.5 border transition-colors cursor-pointer ${
                        active
                          ? "border-[var(--accent)] bg-[var(--bg-card)]"
                          : "border-transparent hover:bg-[var(--bg-card)]/70"
                      }`}
                    >
                      <div className="flex items-center justify-between text-xs font-semibold mb-1">
                        <span className="text-[var(--text-primary)]">
                          {isHi ? cat.nameHi : cat.nameEn}
                        </span>
                        <span className="tabular-nums text-[var(--text-secondary)]">
                          {malePct}% / {femalePct}%
                        </span>
                      </div>
                      <div className="flex h-3 w-full rounded-full overflow-hidden bg-[var(--bg-subtle)]">
                        <div style={{ width: `${malePct}%`, backgroundColor: "#245F56" }} />
                        <div style={{ width: `${femalePct}%`, backgroundColor: "#67ADA0" }} />
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Selected Category Inspector Card */}
          <div className="lg:col-span-4 rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-5 space-y-4">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-[var(--accent-text)]">
                {isHi ? "चयनित श्रेणी विवरण · २०११" : "Selected Category · Census 2011"}
              </div>
              <h3 className="text-lg font-extrabold text-[var(--text-primary)] mt-1">
                {isHi ? selectedCategory.nameHi : selectedCategory.nameEn}
              </h3>
            </div>

            <div className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-card)] px-3.5 py-2.5 border border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)] font-medium">
                  {isHi ? "कुल व्यक्ति" : "Total Persons"}
                </span>
                <span className="font-extrabold text-[var(--text-primary)] tabular-nums">
                  {selectedCategory.total.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-card)] px-3.5 py-2.5 border border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)] font-medium">
                  {isHi ? "दिव्यांग जनसंख्या में हिस्सा" : "Share of Total"}
                </span>
                <span className="font-extrabold text-[var(--accent-text)] tabular-nums">
                  {selectedCategory.percent}%
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-card)] px-3.5 py-2.5 border border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)] font-medium">
                  {isHi ? "पुरुष" : "Males"}
                </span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                  {selectedCategory.males.toLocaleString("en-IN")}
                </span>
              </div>
              <div className="flex items-center justify-between rounded-xl bg-[var(--bg-card)] px-3.5 py-2.5 border border-[var(--border-subtle)]">
                <span className="text-[var(--text-secondary)] font-medium">
                  {isHi ? "महिलाएँ" : "Females"}
                </span>
                <span className="font-bold text-[var(--text-primary)] tabular-nums">
                  {selectedCategory.females.toLocaleString("en-IN")}
                </span>
              </div>
            </div>

            <p className="text-[11px] text-[var(--text-secondary)] leading-relaxed">
              {isHi
                ? `स्रोत: भारत की जनगणना २०११ (तालिका C-20), कुल ${CENSUS_2011_TOTAL.toLocaleString("en-IN")} दर्ज व्यक्तियों में से।`
                : `Source: Census of India 2011 (Table C-20), out of ${CENSUS_2011_TOTAL.toLocaleString("en-IN")} recorded persons with disabilities.`}
            </p>
          </div>
        </div>
      </section>

      {/* 3. TYPES OF DISABILITIES */}
      <section
        id="info-types"
        aria-labelledby="info-types-heading"
        className="space-y-4 scroll-mt-20"
      >
        <div>
          <h2
            id="info-types-heading"
            className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]"
          >
            {isHi ? "३. दिव्यांगता के प्रमुख प्रकार" : "3. Types of Disabilities"}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {isHi
              ? "विभिन्न क्षमताओं और उनके अनुरूप उपयुक्त सुगम सहायता का संक्षिप्त परिचय।"
              : "A concise overview of major disability categories and the supports that empower daily life."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {disabilityTypes.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.id}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 space-y-2.5 shadow-xs"
              >
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-surface)] text-[var(--accent-text)] border border-[var(--accent-border)]">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {item.title}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                  {item.desc}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 4. EVERYDAY CHALLENGES */}
      <section
        id="info-challenges"
        aria-labelledby="info-challenges-heading"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 space-y-5 scroll-mt-20"
      >
        <div>
          <h2
            id="info-challenges-heading"
            className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]"
          >
            {isHi ? "४. दैनिक जीवन की चुनौतियाँ और समाधान" : "4. Everyday Challenges"}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {isHi
              ? "समस्या, प्रभाव और व्यावहारिक सुगम्यता समाधान देखने के लिए कोई क्षेत्र चुनें।"
              : "Select a domain to examine the barrier, its impact, and practical accessibility solutions."}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {challenges.map((c) => {
            const Icon = c.icon;
            const active = c.id === activeChallenge.id;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  triggerHaptic(15);
                  setActiveChallengeId(c.id);
                }}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs sm:text-sm font-bold transition-colors cursor-pointer ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent)] text-[var(--accent-fg)]"
                    : "border-[var(--border-subtle)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:border-[var(--accent-border)]"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{c.label}</span>
              </button>
            );
          })}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5 space-y-1.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--danger-text)]">
              {isHi ? "समस्या" : "The Problem"}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
              {activeChallenge.problem}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 sm:p-5 space-y-1.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--warning-text)]">
              {isHi ? "प्रभाव" : "Real-World Impact"}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
              {activeChallenge.impact}
            </p>
          </div>

          <div className="rounded-2xl border border-[var(--accent-border)] bg-[var(--accent-surface)] p-4 sm:p-5 space-y-1.5">
            <div className="text-xs font-extrabold uppercase tracking-wider text-[var(--accent-text)]">
              {isHi ? "सुगम्यता समाधान" : "Accessibility Solutions"}
            </div>
            <p className="text-xs sm:text-sm text-[var(--text-primary)] leading-relaxed">
              {activeChallenge.solution}
            </p>
          </div>
        </div>
      </section>

      {/* 5. SOCIAL IMPACT */}
      <section
        id="info-impact"
        aria-labelledby="info-impact-heading"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 space-y-4 scroll-mt-20"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-surface)] text-[var(--accent-text)] border border-[var(--accent-border)]">
            <Scale className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="info-impact-heading"
              className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]"
            >
              {isHi ? "५. असुगम वातावरण का सामाजिक प्रभाव" : "5. Social Impact"}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              {isHi
                ? "कैसे भौतिक और डिजिटल बाधाएँ समान अवसरों को सीमित करती हैं।"
                : "How inaccessible physical and digital environments affect communities as a whole."}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {socialImpacts.map((imp) => (
            <div
              key={imp.title}
              className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] p-4 space-y-1.5"
            >
              <h3 className="text-sm sm:text-base font-bold text-[var(--text-primary)]">
                {imp.title}
              </h3>
              <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                {imp.desc}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* 6. HOW UNIFY HELPS */}
      <section
        id="info-unisense"
        aria-labelledby="info-unisense-heading"
        className="space-y-4 scroll-mt-20"
      >
        <div>
          <h2
            id="info-unisense-heading"
            className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]"
          >
            {isHi ? "६. UNIFY कैसे सहायता करता है" : "6. How UNIFY Helps"}
          </h2>
          <p className="text-sm text-[var(--text-secondary)] mt-1">
            {isHi
              ? "प्रत्येक UNIFY उपकरण वास्तविक दैनिक आवश्यकताओं से जुड़ा हुआ है—शुरू करने के लिए किसी भी कार्ड पर क्लिक करें।"
              : "Every UNIFY module addresses specific everyday accessibility needs—select any card to try it directly."}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {unisenseModules.map((mod) => {
            const Icon = mod.icon;
            return (
              <button
                key={mod.mode}
                type="button"
                onClick={() => {
                  triggerHaptic(25);
                  playEarcon("navigate");
                  onSelectMode(mod.mode);
                }}
                className="flex flex-col justify-between text-left rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 hover:border-[var(--accent-border)] hover:-translate-y-0.5 transition-all cursor-pointer group shadow-xs"
              >
                <div className="space-y-3">
                  <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-surface)] text-[var(--accent-text)] border border-[var(--accent-border)] group-hover:bg-[var(--accent)] group-hover:text-[var(--accent-fg)] transition-colors">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <h3 className="text-base font-bold text-[var(--text-primary)]">
                    {mod.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[var(--text-secondary)] leading-relaxed">
                    {mod.desc}
                  </p>
                </div>

                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent-text)]">
                  <span>{isHi ? "उपकरण खोलें" : "Open Tool"}</span>
                  <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" aria-hidden="true" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* 7. SOURCES AND REFERENCES */}
      <section
        id="info-sources"
        aria-labelledby="info-sources-heading"
        className="rounded-3xl border border-[var(--border-subtle)] bg-[var(--bg-card)] p-5 sm:p-7 space-y-4 scroll-mt-20"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[var(--accent-surface)] text-[var(--accent-text)] border border-[var(--accent-border)]">
            <Building2 className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2
              id="info-sources-heading"
              className="text-xl sm:text-2xl font-extrabold text-[var(--text-primary)]"
            >
              {isHi ? "७. स्रोत और संदर्भ" : "7. Sources and References"}
            </h2>
            <p className="text-sm text-[var(--text-secondary)] mt-0.5">
              {isHi
                ? "सभी आँकड़े आधिकारिक सार्वजनिक संगठनों और सरकारी प्रकाशनों से वर्ष सहित लिए गए हैं।"
                : "All statistics are cited with organisation and publication year from official public sources."}
            </p>
          </div>
        </div>

        <ul className="space-y-2.5">
          {references.map((ref) => (
            <li key={ref.url + ref.year}>
              <a
                href={ref.url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-canvas)] px-4 py-3.5 hover:border-[var(--accent-border)] transition-colors group"
              >
                <div className="min-w-0">
                  <div className="text-xs font-bold text-[var(--accent-text)]">
                    {ref.org} · {ref.year}
                  </div>
                  <div className="text-xs sm:text-sm font-semibold text-[var(--text-primary)] mt-0.5">
                    {ref.title}
                  </div>
                </div>
                <ExternalLink
                  className="h-4 w-4 shrink-0 text-[var(--text-muted)] group-hover:text-[var(--accent-text)] transition-colors"
                  aria-hidden="true"
                />
              </a>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
};
