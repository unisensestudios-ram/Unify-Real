import express, { Request, Response } from "express";
import path from "path";
import fs from "fs/promises";
import crypto from "crypto";
import { createServer as createViteServer } from "vite";
import dotenv from "dotenv";
import { GoogleGenAI, Type } from "@google/genai";

dotenv.config();

const app = express();
const PORT = 3000;
const GMP_SOLUTION_ID = "gmp_mcp_codeassist_v1_aistudio";
const REPORTS_DATA_DIR = path.join(process.cwd(), "data");
const REPORTS_FILE_PATH = path.join(REPORTS_DATA_DIR, "accessibility-reports.json");

type AppLanguage = "en" | "hi";

const SERVER_VOICE_CONFIG: Record<
  AppLanguage,
  { language: AppLanguage; speechCode: string; voiceId: string; geminiVoice: string }
> = {
  en: {
    language: "en",
    speechCode: "en-US",
    voiceId: "UgBBYS2sOqTuMpoF3BR0",
    geminiVoice: "Puck",
  },
  hi: {
    language: "hi",
    speechCode: "hi-IN",
    voiceId: "ibbx9zDYGvLgtYzRbqqG",
    geminiVoice: "Kore",
  },
};

function normalizeServerLanguage(lang?: unknown): AppLanguage {
  if (lang === "hi" || lang === "hi-IN") return "hi";
  return "en";
}

// Set high limits for image/video base64 payloads
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Initialize GoogleGenAI SDK with required User-Agent
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

// speechMetadata, speechConfig, and v1beta-scoped models require apiVersion: "v1beta" (SDK 3.0+ defaults to v1).
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: "v1beta",
  httpOptions: {
    headers: {
      "User-Agent": "aistudio-build",
    },
  },
});

const V1BETA_ONLY_MODELS = new Set([
  "gemini-3.5-transcribe",
  "gemini-3.8-flash-lite-tts",
  "gemini-3.8-flash-tts",
]);

// Helper for calling Gemini with multi-model fallback and automatic retry on 503/429/quota exhaustion
async function generateContentWithFallback(params: {
  contents: any;
  config?: any;
  preferredModel?: string;
}) {
  const preferred = params.preferredModel || "gemini-4-hydrogen";
  // Ordered by preference: primary requested model -> fast flash-lite
  const candidateModels = [
    preferred,
    "gemini-4-hydrogen",
    "gemini-3.1-flash-lite",
  ];
  // Deduplicate while preserving priority order
  const models = Array.from(new Set(candidateModels));

  let lastError: any = null;
  for (const model of models) {
    const client = V1BETA_ONLY_MODELS.has(model) ? ttsAi : ai;
    // Retry once if temporary 503 or transient network glitch
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        const response = await client.models.generateContent({
          model,
          contents: params.contents,
          config: params.config,
        });
        return response;
      } catch (err: any) {
        lastError = err;
        const errMessage = err?.message || String(err);
        const is503 =
          err?.status === "UNAVAILABLE" ||
          err?.code === 503 ||
          errMessage.includes("503") ||
          errMessage.includes("high demand") ||
          errMessage.includes("temporarily unavailable");
        const isQuota =
          err?.status === "RESOURCE_EXHAUSTED" ||
          err?.code === 429 ||
          errMessage.includes("429") ||
          errMessage.includes("quota") ||
          errMessage.includes("Quota exceeded");

        if (is503 && attempt === 0) {
          // Brief exponential jitter backoff before retry or switching model
          await new Promise((resolve) => setTimeout(resolve, 200));
          continue;
        }

        if (isQuota || is503) {
          // Switch silently to next high-availability candidate model (e.g. gemini-3.1-flash-lite)
          break;
        }

        // For non-quota/503 errors (e.g. schema/content filter), log once and try fallback model
        console.warn(`[Gemini Model Fallback] Model ${model} returned notice:`, errMessage.slice(0, 120));
        break;
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 100));
  }
  throw lastError;
}

// Local Conversational Voice AI Engine for instant zero-latency responses and 429/503 resilience
function generateLocalVoiceAIResponse(
  message: string,
  userProfile?: any,
  _history?: any[],
  language: AppLanguage = "en"
) {
  const lower = (message || "").toLowerCase().trim();

  if (language === "hi") {
    const name = userProfile?.name || "मित्र";

    if (/doctor|symptom|pain|fever|sick|hurt|headache|chest|clinic|hospital|appointment|nurse|डॉक्टर|दर्द|बुख़ार|बुखार|सिरदर्द|अस्पताल|क्लिनिक|इलाज|लक्षण|तबीयत/i.test(lower)) {
      return {
        replyText: `मैं डॉक्टर से मिलने की बातचीत का अभ्यास कराने में आपकी मदद कर सकता हूँ, ${name}। डॉक्टर को स्पष्ट बताएँ कि दर्द कहाँ है, कब शुरू हुआ और १ से १० के पैमाने पर कितना तेज़ है। आप किस लक्षण के बारे में अभ्यास करना चाहेंगे?`,
        suggestedReplies: [
          "कल से मेरे सिर में तेज़ दर्द है",
          "क्या आप जांच के निर्देश लिखकर दे सकते हैं?",
          "मुझे डॉक्टर से कौन-से प्रश्न पूछने चाहिए?",
        ],
        topic: "medical_practice",
        sentiment: "supportive",
      };
    }

    if (/pharmacy|prescription|rx|pill|medicine|dose|dosage|refill|drug|pharmacist|दवा|दवाई|पर्ची|गोली|कैप्सूल|फ़ार्मासिस्ट|दवा की दुकान|खुराक/i.test(lower)) {
      return {
        replyText: `दवा की दुकान पर जाते समय आप पूछ सकते हैं, ${name}: "यह दवा दिन में कितनी बार लेनी है?" और "क्या इसे भोजन के बाद पानी के साथ लेना है?" क्या आप फ़ार्मासिस्ट से पूछने का अभ्यास करना चाहेंगे?`,
        suggestedReplies: [
          "मुझे अपनी पर्ची की दवाइयाँ लेनी हैं",
          "क्या इस दवा का कोई दुष्प्रभाव है?",
          "कृपया दवा लेने का तरीका लिखकर दे दें",
        ],
        topic: "pharmacy_pickup",
        sentiment: "helpful",
      };
    }

    if (/washroom|bathroom|restroom|toilet|parking|accessibility tracker|nearby|places|शौचालय|बाथरूम|पार्किंग|ट्रैकर|पास|नज़दीक|नजदीक|स्थान/i.test(lower)) {
      return {
        replyText: `आप होम स्क्रीन या नीचे के नेविगेशन बार से तुरंत सुगम्यता ट्रैकर खोल सकते हैं, ${name}। यह आपके पास सुगम शौचालय, पार्किंग, रेस्तरां, अस्पताल, सार्वजनिक स्थान और परिवहन खोजकर मार्ग बताता है।`,
        suggestedReplies: [
          "सुगम्यता ट्रैकर खोलें",
          "पास के सुगम शौचालय खोजें",
          "सामुदायिक रिपोर्ट कैसे काम करती है?",
        ],
        topic: "accessibility_tracker",
        sentiment: "helpful",
      };
    }

    if (/sign|asl|gesture|deaf|hard of hearing|संकेत|सांकेतिक|बधिर|इशारा/i.test(lower)) {
      return {
        replyText: `यूनिफ़ाई में आप बोलचाल और अनुवाद तथा हमारे त्वरित कार्ड की मदद से आसानी से संवाद कर सकते हैं, ${name}। उदाहरण के लिए, "धन्यवाद" का संकेत करने के लिए सीधी उँगलियों से ठुड्डी को छूकर हाथ आगे बढ़ाएँ। क्या आप कोई और संकेत सीखना चाहेंगे?`,
        suggestedReplies: [
          "सांकेतिक भाषा में मदद कैसे कहें?",
          "सांकेतिक भाषा में कृपया कैसे कहें?",
          "बोलचाल और अनुवाद खोलें",
        ],
        topic: "sign_language",
        sentiment: "educational",
      };
    }

    if (/dyslexia|reading|read|font|chunk|reader|text|पठन|पढ़ने|डिस्लेक्सिया|ईज़ी रीडर|फ़ॉन्ट|फ़ॉर्म/i.test(lower)) {
      return {
        replyText: `हमारा ईज़ी रीडर लंबे और कठिन वाक्यों को ३ से ५ शब्दों के आसान हिस्सों और प्रतीकों में बाँट देता है, जबकि दवा की मात्रा और चेतावनियाँ पूरी तरह सुरक्षित रहती हैं। आप किसी दस्तावेज़ की फ़ोटो ले सकते हैं या पाठ चिपका सकते हैं। क्या आप इसे आज़माना चाहेंगे?`,
        suggestedReplies: [
          "ईज़ी रीडर कैसे काम करता है?",
          "क्या मैं दवा की पर्ची स्कैन कर सकता हूँ?",
          "यह पाठ बोलकर सुनाएँ",
        ],
        topic: "accessibility_features",
        sentiment: "encouraging",
      };
    }

    if (/hello|hi|hey|namaste|नमस्ते|प्रणाम|सुप्रभात|शुभ|कैसे हो|कैसे हैं/i.test(lower)) {
      return {
        replyText: `नमस्ते ${name}! आपकी आवाज़ सुनकर बहुत अच्छा लगा। मैं यूनिसेंस हूँ, आपका दैनिक सुगम्यता साथी। मैं पास की सुगम जगहें खोजने, बातचीत का अभ्यास कराने या कठिन पत्र आसान बनाने में आपकी मदद कर सकता हूँ। आज आप कैसा महसूस कर रहे हैं?`,
        suggestedReplies: [
          "आज मैं बहुत अच्छा महसूस कर रहा हूँ",
          "पास के सुगम शौचालय खोजें",
          "बातचीत का अभ्यास करने में मदद करें",
        ],
        topic: "greeting",
        sentiment: "warm",
      };
    }

    if (/how are you|आप कैसे|कैसा है|क्या हाल/i.test(lower)) {
      return {
        replyText: `मैं बिल्कुल ठीक हूँ और आपकी सहायता के लिए तैयार हूँ, ${name}! हम पास की सुगम सुविधाएँ खोज सकते हैं, मुलाक़ात की बातचीत का अभ्यास कर सकते हैं या लाइव कैप्शन उपयोग कर सकते हैं। आप अभी क्या करना चाहेंगे?`,
        suggestedReplies: [
          "सुगम्यता ट्रैकर खोलें",
          "आइए बातचीत का अभ्यास करें",
          "एक उपयोगी संवाद सुझाव दें",
        ],
        topic: "daily_chat",
        sentiment: "cheerful",
      };
    }

    if (/nervous|anxious|scared|worried|stress|panic|emergency|help me|घबराहट|डर|चिंता|आपात|मदद|तनाव/i.test(lower)) {
      return {
        replyText: `गहरी और शांत साँस लें, ${name}। आप सुरक्षित हैं। यदि यह कोई आपात स्थिति है, तो आप तुरंत लाल ११२ आपात बटन दबा सकते हैं। अभी मैं आपकी किस तरह सहायता करूँ?`,
        suggestedReplies: [
          "मुझे तुरंत सहायता चाहिए",
          "शांत होने के लिए साँस अभ्यास बताएँ",
          "आपातकालीन वाक्य दिखाएँ",
        ],
        topic: "support",
        sentiment: "empathetic",
      };
    }

    return {
      replyText: `मैं आपकी बात सुन रहा हूँ, ${name}। मैं यूनिसेंस हूँ और रोज़मर्रा के काम आत्मविश्वास के साथ करने में आपकी मदद के लिए हमेशा तैयार हूँ। क्या आप किसी स्थिति का अभ्यास करना चाहेंगे या यूनिफ़ाई के उपकरण देखना चाहेंगे?`,
      suggestedReplies: [
        "सुगम्यता ट्रैकर खोलें",
        "बातचीत का अभ्यास करने में मदद करें",
        "यूनिफ़ाई की विशेषताएँ समझाएँ",
      ],
      topic: "general",
      sentiment: "supportive",
    };
  }

  const name = userProfile?.name || "Friend";

  // 1. Doctor / Medical / Symptoms Practice
  if (/doctor|symptom|pain|fever|sick|hurt|headache|chest|clinic|hospital|appointment|nurse/i.test(lower)) {
    return {
      replyText: `I can help you practice your doctor visit, ${name}. When speaking to a doctor, clearly describe where the pain is, when it started, and how severe it feels on a scale of 1 to 10. What symptom would you like to practice explaining?`,
      suggestedReplies: [
        "I have a sharp headache since yesterday",
        "Can you write down the diagnosis for me?",
        "What questions should I ask my doctor?",
      ],
      topic: "medical_practice",
      sentiment: "supportive",
    };
  }

  // 2. Pharmacy / Medication / Prescription
  if (/pharmacy|prescription|rx|pill|medicine|dose|dosage|refill|drug|pharmacist|side effect/i.test(lower)) {
    return {
      replyText: `When visiting a pharmacy, ${name}, you can ask: "How many times a day should I take this medication?" and "Should I take it with food or water?" Would you like to practice asking the pharmacist?`,
      suggestedReplies: [
        "I need to pick up my prescription",
        "Are there any side effects with this medicine?",
        "Can I get a printed instruction label?",
      ],
      topic: "pharmacy_pickup",
      sentiment: "helpful",
    };
  }

  // 3. Accessibility Tracker / Nearby Washrooms / Places
  if (/washroom|bathroom|restroom|toilet|parking|hospital|clinic|accessibility tracker|nearby|places/i.test(lower)) {
    return {
      replyText: `You can open the Accessibility Tracker right from the Home screen or bottom navigation bar, ${name}. It helps you find nearby accessible washrooms, parking, restaurants, hospitals, public spaces, and transport with route directions.`,
      suggestedReplies: [
        "Open Accessibility Tracker",
        "Find nearby accessible washrooms",
        "How do community reports work?",
      ],
      topic: "accessibility_tracker",
      sentiment: "helpful",
    };
  }

  // 4. ASL / Sign Language
  if (/sign|asl|gesture|deaf|hard of hearing|fingerspell|hand/i.test(lower)) {
    return {
      replyText: `In UNIFY, you can use Speech & Translation and our built-in phrase guides to communicate effortlessly at counters, clinics, and shops. For example, to sign "Thank You", touch your chin with your flat fingers and move your hand forward. Would you like to practice another phrase?`,
      suggestedReplies: [
        "How do I sign 'Help' in ASL?",
        "How do I sign 'Please'?",
        "Open Speech & Translation",
      ],
      topic: "sign_language",
      sentiment: "educational",
    };
  }

  // 5. Dyslexia / Easy Reader
  if (/dyslexia|reading|read|font|chunk|reader|confusing|text/i.test(lower)) {
    return {
      replyText: `Our Easy Reader mode breaks long paragraphs into bite-sized 3 to 5 word chunks with visual emoji anchors and high-legibility fonts while keeping dosages and warnings intact. You can upload a photo of any document or paste text directly. Would you like to try it?`,
      suggestedReplies: [
        "How does the Easy Reader work?",
        "Can I scan a prescription label?",
        "Read this text aloud to me",
      ],
      topic: "accessibility_features",
      sentiment: "encouraging",
    };
  }

  // 6. Greetings & Daily Check-in
  if (/hello|hi|hey|good morning|good afternoon|good evening|howdy|sup|greetings/i.test(lower)) {
    return {
      replyText: `Hello ${name}! It is wonderful to hear your voice today. I am UNISENSE, your everyday accessibility companion. I can help you find accessible nearby facilities, practice conversations, or simplify hard-to-read documents. How are you feeling right now?`,
      suggestedReplies: [
        "I'm feeling good today!",
        "Find nearby accessible washrooms",
        "Can you help me practice a conversation?",
      ],
      topic: "greeting",
      sentiment: "warm",
    };
  }

  // 7. Feelings & Well-being
  if (/how are you|how do you feel|how's it going|how are things/i.test(lower)) {
    return {
      replyText: `I'm doing great and ready to assist you, ${name}! We can find accessible facilities near you, practice speaking for appointments, or use live captions together. What would you like to explore?`,
      suggestedReplies: [
        "Open Accessibility Tracker",
        "Let's practice a conversation",
        "Tell me a helpful communication tip",
      ],
      topic: "daily_chat",
      sentiment: "cheerful",
    };
  }

  // 8. Anxiety / Nervous / Emergency
  if (/nervous|anxious|scared|worried|stress|panic|emergency|help me/i.test(lower)) {
    return {
      replyText: `Take a gentle, deep breath, ${name}. You are safe and doing great. If this is an emergency, you can tap the red 112 SOS button for instant loud alerts or call emergency services. How can I support you right now?`,
      suggestedReplies: [
        "I need to call for assistance",
        "Help me calm down with a breathing exercise",
        "Show emergency phrases",
      ],
      topic: "support",
      sentiment: "empathetic",
    };
  }

  // 9. General conversational fallback
  return {
    replyText: `I hear you, ${name}. I am UNISENSE, always here to listen and help you navigate everyday life with confidence. Would you like to practice a scenario together or explore UNIFY's accessibility tools?`,
    suggestedReplies: [
      "Open Accessibility Tracker",
      "Help me practice a conversation",
      "Tell me an accessibility tip",
    ],
    topic: "general",
    sentiment: "supportive",
  };
}

// Local Natural Phrase Chunker for Dyslexia (Resilient zero-failure fallback)
function localChunkText(text: string, language: AppLanguage = "en") {
  const sentences = text
    .split(/(?<=[.?!;:\n।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const emojiMap: Record<string, string> = {
    capsule: "💊", capsules: "💊", pill: "💊", pills: "💊", medicine: "💊", dose: "💊", prescription: "💊",
    rx: "💊", drug: "💊", refill: "💊", refills: "💊",
    "दवा": "💊", "गोली": "💊", "गोलियाँ": "💊", "कैप्सूल": "💊", "पर्ची": "💊", "रिफ़िल": "💊", "रिफिल": "💊",
    water: "💧", drink: "💧", glass: "🥤", liquid: "💧",
    "पानी": "💧", "गिलास": "🥤", "नमी": "💧",
    doctor: "🩺", clinic: "🏥", hospital: "🏥", nurse: "🩺", clinic_visit: "🏥", surgery: "🩺",
    "डॉक्टर": "🩺", "अस्पताल": "🏥", "क्लिनिक": "🏥", "नर्स": "🩺",
    bandage: "🩹", dressing: "🩹", wound: "🩹", gauze: "🩹", clean: "🧼", dry: "🧼",
    "पट्टी": "🩹", "साफ़": "🧼", "साफ": "🧼", "सूखा": "🧼",
    fever: "🌡️", temperature: "🌡️", degree: "🌡️", degrees: "🌡️", pain: "⚠️", severe: "⚠️",
    "बुख़ार": "🌡️", "बुखार": "🌡️", "दर्द": "⚠️", "सूजन": "⚠️",
    emergency: "🚨", urgent: "🚨", immediately: "⚡",
    "आपातकालीन": "🚨", "तुरंत": "⚡",
    money: "💵", fee: "💵", fees: "💵", balance: "💰", deposit: "💰", checking: "🏦", account: "🏦",
    branch: "🏦", teller: "🏦", bank: "🏦", receipt: "🧾", refund: "💳", store: "🛒", items: "📦",
    "बैंक": "🏦", "खाता": "🏦", "शुल्क": "💵", "जमा": "💰", "शेष": "💰", "रसीद": "🧾", "रिफ़ंड": "💳", "रिफंड": "💳", "दुकान": "🛒", "सामान": "📦", "शाखा": "🏦",
    condition: "📋", credit: "💳", clearance: "🏷️",
    time: "⏰", hour: "⏰", hours: "⏰", day: "📅", daily: "📅", days: "📅", month: "📅", monthly: "📅",
    "घंटे": "⏰", "दिन": "📅", "प्रतिदिन": "📅", "मासिक": "📅",
    mouth: "👄", meal: "🍽️", meals: "🍽️", eat: "🍽️", food: "🍽️", stomach: "🫄",
    "मुँह": "👄", "भोजन": "🍽️", "खाना": "🍽️", "पेट": "🫄",
    drive: "🚗", machinery: "⚙️", heavy: "🚜", drowsy: "😴", room: "🏠", moisture: "💧", heat: "☀️",
    "वाहन": "🚗", "मशीन": "⚙️", "नींद": "😴", "चक्कर": "💫", "कमरे": "🏠", "गर्मी": "☀️",
    help: "🤝", assistance: "🤝", statement: "📄", notice: "📋", policy: "📋",
    "सहायता": "🤝", "मदद": "🤝", "विवरण": "📄", "सूचना": "📋", "नीति": "📋",
  };

  const chunks: Array<{ id: number; text: string; symbol: string; focusWord: string }> = [];
  let chunkId = 1;

  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let i = 0;
    while (i < words.length) {
      const remaining = words.length - i;
      let take = 4;
      if (remaining <= 5) {
        take = remaining;
      } else if (remaining === 6) {
        take = 3;
      } else if (remaining === 7) {
        take = 4;
      }

      const phraseWords = words.slice(i, i + take);
      const phraseText = phraseWords.join(" ");

      let symbol = "📄";
      let focusWord = phraseWords[0] || "";

      for (const w of phraseWords) {
        const clean = w.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
        if (emojiMap[clean]) {
          symbol = emojiMap[clean];
          focusWord = w;
          break;
        }
      }

      if (symbol === "📄") {
        if (/clean|dry|sterile|wash|soap|साफ़|साफ|सूखा/i.test(phraseText)) symbol = "🧼";
        else if (/call|phone|contact|visit|कॉल|संपर्क/i.test(phraseText)) symbol = "📞";
        else if (/fee|dollar|cost|price|refund|balance|शुल्क|कीमत|मूल्य/i.test(phraseText)) symbol = "💵";
        else if (/take|capsule|pill|mouth|meals|कैप्सूल|गोली|मुँह/i.test(phraseText)) symbol = "💊";
        else if (/statement|notice|account|policy|form|विवरण|सूचना|खाता|नीति/i.test(phraseText)) symbol = "📋";
        else if (/danger|severe|fever|emergency|avoid|बचें|बुख़ार|आपात|चेतावनी/i.test(phraseText)) symbol = "⚠️";
        else if (/store|shop|branch|hospital|clinic|दुकान|अस्पताल|क्लिनिक/i.test(phraseText)) symbol = "🏥";
        else symbol = "✨";
      }

      chunks.push({
        id: chunkId++,
        text: phraseText,
        symbol,
        focusWord: focusWord || phraseWords[0] || "",
      });

      i += take;
    }
  }

  const wordCount = text.split(/\s+/).filter(Boolean).length;

  return {
    originalText: text,
    readingTimeSeconds: Math.max(2, Math.ceil(wordCount / 2.5)),
    complexityLevel:
      language === "hi"
        ? "डिस्लेक्सिया-अनुकूल (३–५ शब्द हिस्से)"
        : "Dyslexia-Optimized (3-5 word chunks)",
    chunks: chunks.length > 0 ? chunks : [{ id: 1, text, symbol: "📄", focusWord: text.split(" ")[0] || "" }],
  };
}

// Comprehensive Phrasebook for Deaf / Hard-of-Hearing everyday situations
export const PHRASEBOOK = [
  { id: "hello", text: "Hello", textHi: "नमस्ते", category: "everyday", gesture: "Open hand moves from temple/forehead outward in a salute greeting.", gestureHi: "खुली हथेली को माथे के पास से बाहर की ओर अभिवादन मुद्रा में लाएँ।" },
  { id: "thank_you", text: "Thank you", textHi: "धन्यवाद", category: "everyday", gesture: "Fingertips of flat hand touch chin and move forward toward other person.", gestureHi: "सीधी उँगलियों से ठुड्डी को छूकर हाथ सामने वाले व्यक्ति की ओर बढ़ाएँ।" },
  { id: "please", text: "Please", textHi: "कृपया", category: "everyday", gesture: "Flat open hand rubs gently in a circular motion on chest.", gestureHi: "सपाट हथेली को अपनी छाती के बीच में गोलाकार घुमाएँ।" },
  { id: "yes", text: "Yes", textHi: "हाँ", category: "everyday", gesture: "Closed fist nods up and down like a head nodding.", gestureHi: "कंधे के स्तर पर बंद मुट्ठी को सिर हिलाने की तरह ऊपर-नीचे हिलाएँ।" },
  { id: "no", text: "No", textHi: "नहीं", category: "everyday", gesture: "Index and middle fingers snap together firmly with thumb.", gestureHi: "तर्जनी और मध्यमा उँगली को अँगूठे से मजबूती से मिलाएँ।" },
  { id: "help", text: "Help", textHi: "मदद", category: "everyday", gesture: "Thumbs-up hand rests on flat palm and both hands lift upward.", gestureHi: "एक हाथ की अँगूठा-ऊपर मुट्ठी को दूसरी खुली हथेली पर रखकर साथ ऊपर उठाएँ।" },
  { id: "wait", text: "Wait", textHi: "रुकिए", category: "everyday", gesture: "Both open hands held out with palms up or facing, wiggling fingers.", gestureHi: "दोनों खुली हथेलियों को ऊपर की ओर रखकर उँगलियाँ हल्के हिलाएँ।" },
  { id: "dont_understand", text: "I don't understand", textHi: "मुझे समझ नहीं आया", category: "everyday", gesture: "Index finger flicks up near forehead with head shaking slightly.", gestureHi: "सिर हल्के हिलाते हुए कनपटी के पास तर्जनी उँगली ऊपर झटकें।" },
  { id: "water", text: "Water", textHi: "पानी", category: "everyday", gesture: "W hand shape (3 fingers up) taps index finger against the chin.", gestureHi: "तीन बीच की उँगलियों से संकेत बनाकर ठुड्डी पर दो बार हल्के से थपथपाएँ।" },
  { id: "bathroom", text: "Bathroom / Restroom", textHi: "शौचालय / बाथरूम", category: "everyday", gesture: "T hand shape (thumb tucked between index & middle) shakes side to side.", gestureHi: "मुट्ठी में अँगूठा तर्जनी और मध्यमा के बीच रखकर दाएँ-बाएँ हिलाएँ।" },
  { id: "how_much", text: "How much does this cost?", textHi: "इसकी कीमत कितनी है?", category: "shopping", gesture: "Both hands in loose claw shape move upward opening, asking price.", gestureHi: "कमर के पास से दोनों हाथों को ऊपर उठाते हुए प्रश्न पूछने की मुद्रा बनाएँ।" },
  { id: "in_pain", text: "I am in pain", textHi: "मुझे दर्द हो रहा है", category: "medical", gesture: "Index fingers point at each other and twist towards pain area.", gestureHi: "दोनों तर्जनी उँगलियों को दर्द वाली जगह के पास आमने-सामने रखकर घुमाएँ।" },
  { id: "call_doctor", text: "Call a doctor", textHi: "डॉक्टर को बुलाएँ", category: "medical", gesture: "Fingertips tap pulse/wrist of other hand then gesture calling.", gestureHi: "कलाई की नाड़ी पर उँगलियों से थपथपाएँ और फिर फ़ोन करने का संकेत करें।" },
  { id: "emergency", text: "Emergency", textHi: "आपातकाल", category: "medical", gesture: "E hand shape shakes vigorously back and forth in warning.", gestureHi: "छाती के सामने मुड़ी हुई उँगलियों वाले हाथ को तेज़ी से आगे-पीछे हिलाएँ।" },
  { id: "goodbye", text: "Goodbye", textHi: "अलविदा / फिर मिलेंगे", category: "everyday", gesture: "Open hand waves side to side gently.", gestureHi: "मुस्कान के साथ खुली हथेली को दाएँ-बाएँ हिलाकर विदा कहें।" },
  { id: "prescription", text: "I need my prescription", textHi: "मुझे मेरी दवा की पर्ची चाहिए", category: "pharmacy", gesture: "Fingertips mime writing on open palm (Rx) or taking medicine.", gestureHi: "हथेली पर पर्ची लिखने या मुँह में दवा लेने का संकेत करें।" },
  { id: "allergy", text: "I have an allergy", textHi: "मुझे एलर्जी है", category: "pharmacy", gesture: "Finger touches nose and then points away firmly.", gestureHi: "तर्जनी उँगली को नाक पर छूकर तेज़ी से बाहर की ओर हटाएँ।" },
  { id: "write_down", text: "Please write it down", textHi: "कृपया इसे लिखकर दें", category: "everyday", gesture: "Mime holding a pen and writing across flat palm.", gestureHi: "दूसरी खुली हथेली पर कलम पकड़कर लिखने का अभिनय करें।" },
  { id: "deaf_person", text: "I am Deaf / Hard of Hearing", textHi: "मैं बधिर / कम सुनने वाला हूँ", category: "everyday", gesture: "Index finger touches ear then touches mouth.", gestureHi: "तर्जनी उँगली से पहले कान को और फिर मुँह के पास स्पर्श करें।" },
  { id: "dizzy", text: "I feel dizzy / sick", textHi: "मुझे चक्कर या कमज़ोरी लग रही है", category: "medical", gesture: "Curved claw hand circles in front of face or forehead.", gestureHi: "मुड़े हुए हाथ को अपने चेहरे या आँखों के सामने गोल घुमाएँ।" },
  { id: "pharmacy_where", text: "Where is the pharmacy?", textHi: "दवा की दुकान कहाँ है?", category: "pharmacy", gesture: "Middle finger rubs open palm (medicine) then shrugs where.", gestureHi: "खुली हथेली पर मध्यमा उँगली रगड़ें और फिर दोनों हाथ फैलाकर 'कहाँ' पूछें।" },
  { id: "withdraw_money", text: "I want to withdraw money", textHi: "मुझे पैसे निकालने हैं", category: "bank", gesture: "Flat hand slides out from beneath other flat hand (money pulling).", gestureHi: "एक हथेली के नीचे से दूसरा सीधा हाथ बाहर की ओर खींचें।" },
  { id: "open_account", text: "I need to open an account", textHi: "मुझे बैंक खाता खोलना है", category: "bank", gesture: "Hands open book or folder gesture.", gestureHi: "दोनों जुड़ी हथेलियों को किताब या फ़ाइल खोलने की तरह खोलें।" },
  { id: "receipt", text: "Can I have a receipt?", textHi: "क्या मुझे रसीद मिल सकती है?", category: "shopping", gesture: "Flat hand tears off paper slip from other palm.", gestureHi: "एक हाथ से दूसरी हथेली से कागज़ की पर्ची फाड़ने जैसा संकेत करें।" },
  { id: "cash_card", text: "Paying with card", textHi: "कार्ड से भुगतान कर रहा हूँ", category: "shopping", gesture: "Swipe flat hand or card shape across palm reader.", gestureHi: "हथेली के किनारे से कार्ड स्वाइप करने का संकेत करें।" },
  { id: "repeat_slowly", text: "Can you repeat slowly?", textHi: "क्या आप धीरे-धीरे दोहरा सकते हैं?", category: "everyday", gesture: "Hands roll over each other slowly in a circular cycle.", gestureHi: "दोनों हाथों को एक-दूसरे के ऊपर धीरे-धीरे गोल घुमाएँ।" },
  { id: "patience_thanks", text: "Thank you for your patience", textHi: "आपके धैर्य के लिए धन्यवाद", category: "everyday", gesture: "Thumb on chin pulls down slowly (patience) then thank you.", gestureHi: "ठुड्डी पर अँगूठा रखकर नीचे लाएँ और फिर धन्यवाद मुद्रा में हाथ आगे बढ़ाएँ।" },
  { id: "call_police", text: "Call the police", textHi: "पुलिस को बुलाएँ", category: "emergency", gesture: "C hand shape taps on chest like a police badge.", gestureHi: "बाईं छाती पर पुलिस बैज की तरह मुड़े हुए हाथ से थपथपाएँ।" },
  { id: "need_assistance", text: "I need assistance", textHi: "मुझे सहायता चाहिए", category: "everyday", gesture: "Open palm lifts cupped hand upward with eye contact.", gestureHi: "सहायता के लिए खुली हथेली आगे की ओर बढ़ाएँ।" },
  { id: "sign_here", text: "Please sign here", textHi: "कृपया यहाँ हस्ताक्षर करें", category: "bank", gesture: "Index and middle finger swipe signature motion across open palm.", gestureHi: "दो उँगलियों से खुली हथेली पर हस्ताक्षर करने की गति बनाएँ।" },
];

// 1. Health check API
app.get("/api/health", (_req: Request, res: Response) => {
  res.json({ status: "ok", timestamp: new Date().toISOString() });
});

// 2. Phrasebook list
app.get("/api/phrasebook", (req: Request, res: Response) => {
  const lang = normalizeServerLanguage(req.query.language);
  const localized = PHRASEBOOK.map((p) => ({
    ...p,
    text: lang === "hi" ? p.textHi : p.text,
    gesture: lang === "hi" ? p.gestureHi : p.gesture,
    textEn: p.text,
  }));
  res.json({ phrases: localized });
});

function getSignConfidenceThreshold(gestureSensitivity?: unknown): number {
  if (gestureSensitivity === "high") return 0.55;
  if (gestureSensitivity === "low") return 0.82;
  return 0.7;
}

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY;
  return Boolean(key && key.trim() && key !== "MY_GEMINI_API_KEY");
}

// 3. Mode 1: Sign to Speech Live Frame Analysis
app.post("/api/sign/translate-live", async (req: Request, res: Response) => {
  const { imageBase64, simulatedGestureId, language, gestureSensitivity } = req.body || {};
  const lang = normalizeServerLanguage(language);
  const threshold = getSignConfidenceThreshold(gestureSensitivity);

  try {
    if (simulatedGestureId) {
      const match = PHRASEBOOK.find((p) => p.id === simulatedGestureId);
      if (match) {
        return res.json({
          matched: true,
          phraseId: match.id,
          phraseText: lang === "hi" ? match.textHi : match.text,
          category: match.category,
          confidence: 0.96,
          detectedGesture: lang === "hi" ? match.gestureHi : match.gesture,
        });
      }
    }

    if (!imageBase64) {
      return res.status(400).json({
        error: lang === "hi" ? "छवि डेटा (imageBase64) आवश्यक है" : "Missing imageBase64 data",
      });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error:
          lang === "hi"
            ? "कैमरा सांकेतिक पहचान के लिए सर्वर पर GEMINI_API_KEY सेट नहीं है। आप नीचे दिए गए सांकेतिक वाक्य पुस्तिका और बोलकर सुनाने के विकल्प का उपयोग कर सकते हैं।"
            : "Camera sign recognition requires GEMINI_API_KEY configured on the server. You can still use the bilingual Sign Phrasebook & Speak controls below.",
        code: "GEMINI_API_KEY_MISSING",
      });
    }

    // Clean base64 string and detect mimeType
    const dataUriMatch = typeof imageBase64 === "string"
      ? imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,/)
      : null;
    const resolvedMimeType =
      dataUriMatch?.[1] ||
      (typeof req.body?.mimeType === "string" && req.body.mimeType.startsWith("image/")
        ? req.body.mimeType
        : "image/jpeg");
    const base64Data = imageBase64.replace(/^data:image\/[a-zA-Z0-9.+-]+;base64,/, "");

    const phraseListSummary = PHRASEBOOK.map(
      (p) => `- ID "${p.id}": "${p.text}" (Gesture: ${p.gesture})`
    ).join("\n");

    const prompt = `You are an Indian Sign Language (ISL) starter-vocabulary visual recognition assistant.
Inspect this camera frame of a person signing in front of their webcam.
Identify whether the person is performing one of the clearly supported starter ISL signs or everyday gestures in the vocabulary list below:

${phraseListSummary}

COMMON ISL VISUAL CUES (LIMITED STARTER VOCABULARY ONLY):
- Raised open palm greeting / Namaste / salute wave -> "hello"
- Flat hand moving from chin/chest outward -> "thank_you"
- Flat hand circling gently on chest -> "please"
- Clear thumbs-up / nodding fist -> "yes"
- Index/middle finger pinch or shaking closed index -> "no"
- Fist/thumbs-up lifted on opposite open palm -> "help"
- Both open palms held forward -> "wait"
- 'W' or three-finger hand shape near chin/mouth -> "water"
- Closed fist / T-shape / washroom gesture -> "bathroom"
- Index finger pointing near ear then mouth -> "deaf_person"
- Writing motion across open palm -> "write_down"
- Telephone/call gesture near ear or pulse tap -> "call_doctor"
- Both hands raised questioning -> "how_much" or "pharmacy_where"

STRICT RULES:
1. This system supports ONLY the limited starter ISL vocabulary listed above. Never claim full ISL conversation translation.
2. Only set matched = true when an intentional ISL gesture from the list above is clearly visible and confidence >= ${threshold}.
3. If no supported gesture is visible (hands resting, out of frame, blurred, or an unsupported ISL sign), set matched = false and confidence <= 0.4.
4. Write detectedGesture as a concise description of the visible hand shape/pose ${lang === "hi" ? "strictly in natural Devanagari Hindi (no Hinglish)" : "in clear English"}.
5. Output JSON strictly adhering to the schema.`;

    const response = await generateContentWithFallback({
      preferredModel: "gemini-4-hydrogen",
      contents: [
        {
          parts: [
            {
              inlineData: {
                data: base64Data,
                mimeType: resolvedMimeType,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      config: {
        maxOutputTokens: 240,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matched: { type: Type.BOOLEAN, description: "True if intentional hand gesture corresponds to a phrasebook sign" },
            phraseId: { type: Type.STRING, description: "Matched phrase ID from phrasebook" },
            phraseText: { type: Type.STRING, description: "Phrase text" },
            category: { type: Type.STRING, description: "Category of matched phrase" },
            confidence: { type: Type.NUMBER, description: "Confidence score between 0.0 and 1.0" },
            detectedGesture: { type: Type.STRING, description: "Brief description of the detected hand pose" },
          },
          required: ["matched", "confidence"],
        },
      },
    });

    const text = response.text || "{}";
    const result = JSON.parse(text);
    const rawConfidence = typeof result.confidence === "number" ? result.confidence : 0;

    if (result.matched && rawConfidence >= threshold) {
      const pId = (result.phraseId || "").toLowerCase().trim();
      const pText = (result.phraseText || "").toLowerCase().trim();
      const found = PHRASEBOOK.find(
        (p) =>
          p.id.toLowerCase() === pId ||
          p.text.toLowerCase() === pText ||
          (pId && pId.includes(p.id.toLowerCase())) ||
          (pText && pText.includes(p.text.toLowerCase()))
      );
      if (found) {
        result.phraseId = found.id;
        result.phraseText = lang === "hi" ? found.textHi : found.text;
        result.category = found.category;
        result.confidence = Math.min(1, Math.max(threshold, rawConfidence));
      } else {
        result.matched = false;
      }
    } else {
      result.matched = false;
    }

    res.json(result);
  } catch (error: any) {
    console.error("Sign live translation error:", error);
    return res.status(502).json({
      matched: false,
      confidence: 0,
      apiUnavailable: true,
      error:
        lang === "hi"
          ? "एआई संकेत विश्लेषण सेवा अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद पुनः प्रयास करें या नीचे दिए गए सांकेतिक वाक्य पुस्तिका का उपयोग करें।"
          : error?.message || "AI sign recognition service is temporarily unavailable.",
    });
  }
});

// 4. Mode 1: Sign to Speech Record & Send Video / Multi-frame Analysis
app.post("/api/sign/translate-video", async (req: Request, res: Response) => {
  const { frames, videoBase64, mimeType, language, gestureSensitivity } = req.body || {};
  const lang = normalizeServerLanguage(language);
  const threshold = getSignConfidenceThreshold(gestureSensitivity);

  try {
    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error:
          lang === "hi"
            ? "वीडियो सांकेतिक पहचान के लिए सर्वर पर GEMINI_API_KEY सेट नहीं है।"
            : "Video sign recognition requires GEMINI_API_KEY configured on the server.",
        code: "GEMINI_API_KEY_MISSING",
      });
    }

    const phraseListSummary = PHRASEBOOK.map(
      (p) => `- ID "${p.id}": "${p.text}" (Gesture: ${p.gesture})`
    ).join("\n");

    const langPromptRule =
      lang === "hi"
        ? "Write detectedGesture and summary strictly in natural conversational Hindi using Devanagari script (no Hinglish)."
        : "Write detectedGesture and summary in clear English.";

    const prompt = `You are an Indian Sign Language (ISL) starter-vocabulary interpreter analyzing a short recorded video clip or frame sequence.
Analyze the hand motions, trajectories, and hand shapes across the sequence to identify whether one of the supported starter ISL vocabulary signs below is being performed:

Supported Starter ISL Vocabulary:
${phraseListSummary}

Only set matched = true if an intentional ISL sign from the supported list above is clearly performed with confidence >= ${threshold}. Otherwise set matched = false and explain honestly in summary that the sign was not recognized within the limited supported ISL vocabulary.
${langPromptRule}
Return JSON with matched (boolean), phraseId (string), phraseText (string), category (string), confidence (0.0 to 1.0), detectedGesture (string), and summary (string).`;

    const parts: any[] = [];

    if (frames && Array.isArray(frames) && frames.length > 0) {
      for (const frame of frames.slice(0, 6)) {
        const cleanBase64 = frame.replace(/^data:image\/\w+;base64,/, "");
        parts.push({
          inlineData: {
            data: cleanBase64,
            mimeType: "image/jpeg",
          },
        });
      }
    } else if (videoBase64) {
      const cleanBase64 = videoBase64.replace(/^data:video\/\w+;base64,/, "");
      parts.push({
        inlineData: {
          data: cleanBase64,
          mimeType: mimeType || "video/mp4",
        },
      });
    } else {
      return res.status(400).json({
        error:
          lang === "hi"
            ? "कोई वीडियो फ़्रेम या वीडियो डेटा प्रदान नहीं किया गया"
            : "No video frames or video data provided",
      });
    }

    parts.push({ text: prompt });

    const response = await generateContentWithFallback({
      preferredModel: "gemini-4-hydrogen",
      contents: [{ parts }],
      config: {
        maxOutputTokens: 320,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            matched: { type: Type.BOOLEAN },
            phraseId: { type: Type.STRING },
            phraseText: { type: Type.STRING },
            category: { type: Type.STRING },
            confidence: { type: Type.NUMBER },
            detectedGesture: { type: Type.STRING },
            summary: { type: Type.STRING, description: "Detailed interpretation summary" },
          },
          required: ["matched", "confidence"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    const rawConfidence = typeof result.confidence === "number" ? result.confidence : 0;

    if (result.matched && rawConfidence >= threshold) {
      const pId = (result.phraseId || "").toLowerCase().trim();
      const pText = (result.phraseText || "").toLowerCase().trim();
      const found = PHRASEBOOK.find(
        (p) =>
          p.id.toLowerCase() === pId ||
          p.text.toLowerCase() === pText ||
          (pId && pId.includes(p.id.toLowerCase())) ||
          (pText && pText.includes(p.text.toLowerCase()))
      );
      if (found) {
        result.phraseId = found.id;
        result.phraseText = lang === "hi" ? found.textHi : found.text;
        result.category = found.category;
        result.confidence = Math.min(1, Math.max(threshold, rawConfidence));
      } else {
        result.matched = false;
      }
    } else {
      result.matched = false;
    }

    res.json(result);
  } catch (error: any) {
    console.error("Sign video translation error:", error);
    return res.status(502).json({
      matched: false,
      confidence: 0,
      error:
        lang === "hi"
          ? "वीडियो संकेत विश्लेषण सेवा अभी उपलब्ध नहीं है। कृपया थोड़ी देर बाद पुनः प्रयास करें।"
          : error?.message || "Video sign recognition service is temporarily unavailable.",
    });
  }
});

// 5. Mode 3: Easy Reader Text Chunking for Dyslexia
app.post("/api/reader/chunk-text", async (req: Request, res: Response) => {
  const { text, language } = req.body || {};
  const lang = normalizeServerLanguage(language);

  if (!text || typeof text !== "string" || !text.trim()) {
    return res.status(400).json({
      error: lang === "hi" ? "पाठ आवश्यक है" : "Text is required",
    });
  }

  try {
    const langInstruction =
      lang === "hi"
        ? "Write complexityLevel in natural Hindi (Devanagari script only, no Hinglish). Keep all chunk text in the exact language of the input text."
        : "Write complexityLevel in English. Keep all chunk text in the exact language of the input text.";

    const prompt = `You are an accessibility and cognitive reading assistant for dyslexic readers.
Take the following text and break it into short, natural phrase chunks that preserve exact original meaning (aim for 3-5 words per chunk, never single words, never huge run-on sentences).
CRITICAL SAFETY RULE: Preserve all medication dosages, frequencies, numeric values, times, dates, and safety warnings verbatim without altering or omitting any detail.
${langInstruction}
For each chunk, identify key nouns/verbs and assign a clear, helpful single emoji/symbol (e.g. 💊, 💧, ⏰, 🏥, 💵, 📋, 🚗, 🚪, ❓, ⚠️, 🩺) to aid comprehension.

Input Text:
"${text}"

Produce a structured JSON output with an array of chunks. Each chunk has:
- id: sequential number
- text: the 3-5 word phrase string
- symbol: single appropriate emoji or icon character representing the core action or subject
- focusWord: key word highlighted for visual fixation`;

    const response = await generateContentWithFallback({
      preferredModel: "gemini-4-hydrogen",
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            originalText: { type: Type.STRING },
            readingTimeSeconds: { type: Type.NUMBER },
            complexityLevel: { type: Type.STRING },
            chunks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  text: { type: Type.STRING, description: "3-5 word natural phrase" },
                  symbol: { type: Type.STRING, description: "Relevant emoji icon" },
                  focusWord: { type: Type.STRING, description: "Key noun or verb" },
                },
                required: ["id", "text", "symbol"],
              },
            },
          },
          required: ["chunks"],
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    if (data && data.chunks && data.chunks.length > 0) {
      return res.json(data);
    }
    const fallbackData = localChunkText(text, lang);
    return res.json(fallbackData);
  } catch (error: any) {
    console.warn("Reader chunk error (falling back to local chunking engine):", error?.message || error);
    const fallbackData = localChunkText(text, lang);
    return res.json(fallbackData);
  }
});

// 6. Mode 3: Easy Reader Photograph OCR & Chunk
app.post("/api/reader/ocr-and-chunk", async (req: Request, res: Response) => {
  const { imageBase64, language } = req.body || {};
  const lang = normalizeServerLanguage(language);

  if (!imageBase64) {
    return res.status(400).json({
      error: lang === "hi" ? "छवि डेटा आवश्यक है" : "Missing imageBase64",
    });
  }

  try {
    const cleanBase64 = imageBase64.replace(/^data:image\/\w+;base64,/, "");

    const langRule =
      lang === "hi"
        ? "Write documentType in Devanagari Hindi. If the document is in English or Hindi, preserve extractedFullText accurately and chunk it clearly."
        : "Write documentType in English.";

    const prompt = `You are an accessible OCR and dyslexia reader assistant.
1. Transcribe all legible text from this image (e.g. medicine label, banking document, hospital instruction, storefront sign).
2. Clean up any OCR artifacts while strictly preserving all medication dosages, frequencies, numeric values, dates, and safety warnings verbatim.
3. Break the extracted text into short, natural phrase chunks (3-5 words each) designed for dyslexic readers.
4. Assign a helpful relevant emoji symbol to each chunk to enhance cognitive comprehension.
5. ${langRule}`;

    const response = await generateContentWithFallback({
      preferredModel: "gemini-4-hydrogen",
      contents: [
        {
          parts: [
            {
              inlineData: {
                data: cleanBase64,
                mimeType: "image/jpeg",
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            extractedFullText: { type: Type.STRING },
            documentType: { type: Type.STRING, description: "E.g. Prescription, Receipt, Bank Form" },
            chunks: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.INTEGER },
                  text: { type: Type.STRING },
                  symbol: { type: Type.STRING },
                  focusWord: { type: Type.STRING },
                },
                required: ["id", "text", "symbol"],
              },
            },
          },
          required: ["extractedFullText", "chunks"],
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    return res.json(data);
  } catch (error: any) {
    console.error("Reader OCR error:", error);
    const fallbackText =
      lang === "hi"
        ? "दवा की पर्ची: प्रतिदिन पानी के साथ एक गोली मुँह से लें।"
        : "Prescription Label: Take one tablet by mouth daily with water.";
    const fallbackData = {
      ...localChunkText(fallbackText, lang),
      extractedFullText: fallbackText,
      documentType:
        lang === "hi"
          ? "नमूना दस्तावेज़ (ओसीआर सेवा व्यस्त है)"
          : "Sample Document (OCR Service Busy)",
    };
    return res.json(fallbackData);
  }
});

// 7. Global Speech & Caption Translation (15+ Languages)
app.post("/api/translate", async (req: Request, res: Response) => {
  try {
    const { text, sourceLang = "en", targetLang = "es" } = req.body;
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({ error: "Text is required" });
    }

    // Language Name Map
    const langNames: Record<string, string> = {
      en: "English",
      es: "Spanish (Español)",
      fr: "French (Français)",
      de: "German (Deutsch)",
      ja: "Japanese (日本語)",
      hi: "Hindi (हिन्दी)",
      ar: "Arabic (العربية)",
      zh: "Chinese Simplified (中文)",
      pt: "Portuguese (Português)",
      it: "Italian (Italiano)",
      ko: "Korean (한국어)",
      ru: "Russian (Русский)",
      vi: "Vietnamese (Tiếng Việt)",
      tl: "Filipino / Tagalog",
      bn: "Bengali (বাংলা)",
      nl: "Dutch (Nederlands)",
      tr: "Turkish (Türkçe)",
      pl: "Polish (Polski)",
    };

    const targetName = langNames[targetLang] || targetLang;
    const sourceName = langNames[sourceLang] || sourceLang;

    // Quick check: if source and target are the same
    if (sourceLang === targetLang) {
      return res.json({
        translatedText: text,
        pronunciationGuide: text,
        sourceLang,
        targetLang,
        targetName,
      });
    }

    const prompt = `You are a high-accuracy, natural accessibility translator.
Translate the following text accurately from ${sourceName} into ${targetName}.
Ensure the tone is natural, polite, and culturally appropriate for everyday conversation, medical care, emergency, or pharmacy interactions.

CRITICAL INSTRUCTION FOR TRANSLATION:
The Original Text may be provided in its native script (e.g. Devanagari, Kanji, Arabic) OR it may be phonetically transcribed/romanized (e.g. "Aap kaise ho" instead of "आप कैसे हो"). You MUST translate the meaning of the words into ${targetName}, regardless of the script used in the input. Never just return the phonetic spelling as the translation if the target language is different.

Original Text:
"${text}"

Provide a JSON output with:
- translatedText: the natural translated text in the target language script (e.g., Japanese Kanji/Kana, Korean Hangul, Hindi Devanagari, Arabic script, Simplified Chinese characters). If translating TO English, use English.
- pronunciationGuide: a detailed, crystal-clear romanization and phonetic pronunciation guide.
  * For Japanese: ALWAYS include the standard Hepburn Romaji and easy English phonetics (e.g. "Konnichiwa (kohn-nee-chee-wah)" or "Arigatō gozaimasu (ah-ree-gah-toh goh-zah-ee-mahs)").
  * For Chinese: ALWAYS provide Pinyin with tone marks and phonetic spelling (e.g. "Nǐ hǎo (nee-how)").
  * For Korean: ALWAYS provide Romanization and phonetics (e.g. "Annyeonghaseyo (ahn-nyawng-hah-seh-yoh)").
  * For Hindi: ALWAYS provide Romanized Hindi and phonetics (e.g. "Namaste (nuh-muh-stay)").
  * For Arabic/Russian/other non-Latin scripts: ALWAYS provide readable phonetic Romanization.
  * For European languages (Spanish, French, German, etc.): Provide pronunciation and stress hints.`;

    try {
      const response = await generateContentWithFallback({
        preferredModel: "gemini-4-hydrogen",
        contents: prompt,
        config: {
          maxOutputTokens: 300,
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              translatedText: { type: Type.STRING, description: "Accurate translation in target language script" },
              pronunciationGuide: { type: Type.STRING, description: "Phonetic or romanized pronunciation help, e.g. Romaji for Japanese" },
            },
            required: ["translatedText"],
          },
        },
      });

      const data = JSON.parse(response.text || "{}");
      if (data && data.translatedText) {
        return res.json({
          translatedText: data.translatedText,
          pronunciationGuide: data.pronunciationGuide || "",
          sourceLang,
          targetLang,
          targetName,
        });
      }
    } catch (modelErr: any) {
      console.warn("Translation model error, using fallback translation:", modelErr?.message || modelErr);
    }

    // Fallback translation
    res.json({
      translatedText: text,
      pronunciationGuide: "",
      sourceLang,
      targetLang,
      targetName,
      fallbackUsed: true,
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "Translation failed" });
  }
});

// 7b. Audio Speech Transcription (used as continuous fallback when Web Speech API is unavailable or blocked)
app.post("/api/ai/transcribe", async (req: Request, res: Response) => {
  try {
    const {
      audioBase64,
      mimeType = "audio/webm",
      sourceLang = "en",
      sourceLangName = "English",
    } = req.body || {};

    if (!audioBase64 || typeof audioBase64 !== "string") {
      return res.status(400).json({ error: "audioBase64 is required" });
    }

    const geminiKey = process.env.GEMINI_API_KEY;
    if (!geminiKey || geminiKey === "MY_GEMINI_API_KEY") {
      return res.status(503).json({
        error: "Gemini API key is not configured for audio transcription",
      });
    }

    const cleanBase64 = audioBase64.replace(/^data:audio\/[a-zA-Z0-9.+_-]+(?:;[^;,]+)*;base64,/, "").trim();
    if (!cleanBase64) {
      return res.json({ text: "" });
    }

    // Normalize MIME type by stripping codec params (e.g. "audio/webm;codecs=opus" -> "audio/webm")
    const normalizedMimeType = String(mimeType || "audio/webm")
      .split(";")[0]
      .trim() || "audio/webm";

    const safeLangName = String(sourceLangName || sourceLang || "English").slice(0, 64);
    const safeLangCode = String(sourceLang || "en").slice(0, 16);

    const prompt = `Transcribe ONLY the clearly spoken human speech in this audio clip.
Expected spoken language: ${safeLangName} (${safeLangCode}).

Strict rules:
- Output ONLY the exact transcribed spoken words verbatim in the natural script of ${safeLangName}.
- Do NOT translate the audio; keep it in ${safeLangName}.
- If the audio contains only silence, microphone static, breathing, background noise, or no intelligible speech, output an empty string "".
- NEVER output commentary, timestamps, speaker labels, markdown, or placeholders like "[silence]", "(silence)", "[inaudible]", or "no speech".`;

    const response = await generateContentWithFallback({
      preferredModel: "gemini-3.5-transcribe",
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: normalizedMimeType,
              data: cleanBase64,
            },
          },
          { text: prompt },
        ],
      },
    });

    let text = (response.text || "").trim();
    // Remove accidental wrapping quotes
    text = text.replace(/^["'`]+|["'`]+$/g, "").trim();

    // Filter non-speech placeholders if any model emits them
    if (
      !text ||
      /^[\[\(].*?(silence|noise|inaudible|no speech|music|applause|blank_audio|static).*?[\]\)]$/i.test(text) ||
      /^(silence|no speech|none|null|empty|\.+)$/i.test(text)
    ) {
      return res.json({ text: "" });
    }

    return res.json({ text, sourceLang: safeLangCode });
  } catch (error: any) {
    console.error("Audio transcription error:", error?.message || error);
    return res.status(502).json({
      error: error?.message || "Audio transcription service unavailable",
    });
  }
});

// 8. Text-to-Speech via ElevenLabs Voice IDs -> Gemini TTS -> Web Speech metadata fallback
app.post("/api/tts", async (req: Request, res: Response) => {
  const { text, language, speed = 1.0 } = req.body || {};
  const lang = normalizeServerLanguage(language);
  try {
    if (!text || typeof text !== "string" || !text.trim()) {
      return res.status(400).json({
        error: lang === "hi" ? "बोलने के लिए पाठ आवश्यक है" : "Text is required",
      });
    }

    const cleanText = text.trim().slice(0, 5000);
    const voiceCfg = SERVER_VOICE_CONFIG[lang];
    // Strictly enforce voice IDs: UgBBYS2sOqTuMpoF3BR0 (EN) & ibbx9zDYGvLgtYzRbqqG (HI)
    const resolvedVoiceId = voiceCfg.voiceId;
    const clampedSpeed = Math.max(0.5, Math.min(2.0, Number(speed) || 1.0));

    // Tier 1: ElevenLabs TTS when ELEVENLABS_API_KEY is configured server-side
    const elevenLabsKey = process.env.ELEVENLABS_API_KEY;
    if (elevenLabsKey && elevenLabsKey !== "MY_ELEVENLABS_API_KEY") {
      try {
        const elevenSpeed = Math.max(0.7, Math.min(1.2, clampedSpeed));
        const endpoint = `https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(resolvedVoiceId)}`;
        const headers = {
          "Content-Type": "application/json",
          "xi-api-key": elevenLabsKey,
          Accept: "audio/mpeg",
        };
        const voiceSettings = {
          stability: 0.5,
          similarity_boost: 0.78,
          speed: elevenSpeed,
        };

        let elRes = await fetch(endpoint, {
          method: "POST",
          headers,
          body: JSON.stringify({
            text: cleanText,
            model_id: "eleven_multilingual_v2",
            language_code: lang,
            voice_settings: voiceSettings,
          }),
        });

        // If language_code parameter isn't accepted by a model tier, retry once with eleven_multilingual_v2 without language_code
        if (!elRes.ok && (elRes.status === 400 || elRes.status === 422)) {
          elRes = await fetch(endpoint, {
            method: "POST",
            headers,
            body: JSON.stringify({
              text: cleanText,
              model_id: "eleven_multilingual_v2",
              voice_settings: voiceSettings,
            }),
          });
        }

        if (elRes.ok) {
          const buf = Buffer.from(await elRes.arrayBuffer());
          if (buf.length > 0) {
            return res.json({
              audioBase64: buf.toString("base64"),
              mimeType: "audio/mpeg",
              voiceId: resolvedVoiceId,
              language: lang,
              speechCode: voiceCfg.speechCode,
              provider: "elevenlabs",
            });
          }
        } else {
          console.warn(`[TTS] ElevenLabs returned HTTP ${elRes.status}, falling back`);
        }
      } catch (elErr: any) {
        console.warn("[TTS] ElevenLabs request error:", elErr?.message || elErr);
      }
    }

    // Tier 2: Gemini TTS when GEMINI_API_KEY is configured server-side (requires v1beta ttsAi client)
    const geminiKey = process.env.GEMINI_API_KEY;
    if (geminiKey && geminiKey !== "MY_GEMINI_API_KEY") {
      try {
        const ttsRes = await ttsAi.models.generateContent({
          model: "gemini-3.8-flash-lite-tts",
          contents: [
            {
              role: "user",
              parts: [
                {
                  text: cleanText,
                  speechMetadata: {
                    style:
                      lang === "hi"
                        ? "Clear, warm, natural conversational Hindi speech"
                        : "Clear, warm, natural conversational English speech",
                  },
                },
              ],
            },
          ],
          config: {
            responseModalities: ["AUDIO"],
            speechConfig: {
              voiceConfig: {
                prebuiltVoiceConfig: { voiceName: voiceCfg.geminiVoice },
              },
            },
          },
        });

        const part = ttsRes.candidates?.[0]?.content?.parts?.[0];
        const audioBase64 = part?.inlineData?.data;
        if (audioBase64) {
          return res.json({
            audioBase64,
            mimeType: part?.inlineData?.mimeType || "audio/wav",
            voiceId: resolvedVoiceId,
            language: lang,
            speechCode: voiceCfg.speechCode,
            provider: "gemini-tts",
          });
        }
      } catch (gemErr: any) {
        console.warn("[TTS] Gemini TTS unavailable, falling back to Web Speech:", gemErr?.message || gemErr);
      }
    }

    // Tier 3: Web Speech metadata fallback with exact resolved voiceId & locale
    return res.json({
      text: cleanText,
      speed: clampedSpeed,
      voiceId: resolvedVoiceId,
      language: lang,
      speechCode: voiceCfg.speechCode,
      provider: "web-speech",
      status: "ready",
    });
  } catch (error: any) {
    res.status(500).json({ error: error.message || "TTS failed" });
  }
});

// 8b. Interactive Conversational Voice AI API
app.post("/api/ai/voice-chat", async (req: Request, res: Response) => {
  try {
    const { message, history = [], userProfile, language } = req.body || {};
    const lang = normalizeServerLanguage(language);

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        error: lang === "hi" ? "उपयोगकर्ता का संदेश आवश्यक है" : "Missing user message",
      });
    }

    const userName = userProfile?.name || (lang === "hi" ? "मित्र" : "Friend");
    const disabilityLabel =
      userProfile?.disabilityLabel ||
      (lang === "hi" ? "सुगम्यता आवश्यकता" : "Accessibility Need");

    const languageRule =
      lang === "hi"
        ? `STRICT LANGUAGE REQUIREMENT (HINDI MODE):
- Respond ENTIRELY in natural, conversational Hindi written EXCLUSIVELY in Devanagari script (हिंदी).
- NEVER use Hinglish, Roman Hindi, or English words in replyText or suggestedReplies (even for brand names, write यूनिसेंस for the voice assistant and यूनिफ़ाई for the app).
- Write numbers and dates naturally so Hindi speech synthesis pronounces them smoothly and accurately.
- Every suggestedReply must also be natural Devanagari Hindi.`
        : `STRICT LANGUAGE REQUIREMENT (ENGLISH MODE):
- Respond ENTIRELY in natural, clear, conversational English.
- Every suggestedReply must also be in English.`;

    const systemPrompt = `You are UNISENSE, a highly intelligent, supportive, and capable AI voice companion in UNIFY (TECHNOLOGY WITHOUT BARRIERS.).
You are talking in a real-time spoken voice conversation with ${userName}.

${languageRule}

CONVERSATION & CAPABILITIES:
1. Be a highly knowledgeable AI capable of solving complex questions, including psychology, physics, mathematics, chemistry, history, and everyday accessibility guidance.
2. When explaining complex concepts, break them down clearly, step-by-step. Speak naturally so it's easy to listen to when synthesized to speech.
3. Do not artificially limit your knowledge. You are a full-fledged intelligent assistant.
4. If the user asks about communication, accessible facilities (Accessibility Tracker), signing, medical needs, or daily tasks, give clear, reassuring, and practical answers.
5. Provide 2 to 3 short suggested follow-up phrases that the user can speak or tap next.
6. Return strictly JSON matching the specified schema.`;

    const contents: any[] = [];

    if (Array.isArray(history)) {
      for (const turn of history.slice(-8)) {
        if (turn.role && turn.content) {
          contents.push({
            role: turn.role === "assistant" || turn.role === "model" ? "model" : "user",
            parts: [{ text: turn.content }],
          });
        }
      }
    }

    contents.push({
      role: "user",
      parts: [
        {
          text: `[Context: Speaking with ${userName}, need: ${disabilityLabel}, activeLanguage: ${lang}]\nUser says: "${message}"`,
        },
      ],
    });

    const response = await generateContentWithFallback({
      preferredModel: "gemini-4-hydrogen",
      contents,
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 800,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            replyText: {
              type: Type.STRING,
              description: "The AI's spoken conversational reply in the active language",
            },
            suggestedReplies: {
              type: Type.ARRAY,
              items: { type: Type.STRING },
              description: "2-3 short voice phrases the user might say next in the active language",
            },
            topic: {
              type: Type.STRING,
              description: "Brief topic tag",
            },
            sentiment: {
              type: Type.STRING,
              description: "E.g. 'warm', 'supportive', 'helpful', 'cheerful'",
            },
          },
          required: ["replyText", "suggestedReplies"],
        },
      },
    });

    const data = JSON.parse(response.text || "{}");
    res.json({
      replyText:
        data.replyText ||
        (lang === "hi"
          ? `${userName}, मैं यहीं आपके साथ हूँ! आप किस विषय में बात करना चाहेंगे?`
          : "I'm right here with you! What would you like to talk about?"),
      suggestedReplies:
        data.suggestedReplies ||
        (lang === "hi"
          ? [
              "आज आप कैसे हैं?",
              "बातचीत का अभ्यास करने में मदद करें",
              "यूनिफ़ाई की विशेषताएँ समझाएँ",
            ]
          : [
              "How are you today?",
              "Help me practice a conversation",
              "Explain UNIFY features",
            ]),
      topic: data.topic || "general",
      sentiment: data.sentiment || "warm",
    });
  } catch (error: any) {
    console.warn("Voice AI chat fallback to local engine:", error?.message || error);
    const { message = "", userProfile, history = [], language } = req.body || {};
    const lang = normalizeServerLanguage(language);
    const localResult = generateLocalVoiceAIResponse(message, userProfile, history, lang);
    res.json(localResult);
  }
});

// ==========================================
// 9. ACCESSIBILITY TRACKER — GOOGLE MAPS PLATFORM PROXIES (PLACES API NEW, ROUTES API, GEOCODING v4)
// ==========================================

function getMapsApiKey(): string {
  return process.env.VITE_GOOGLE_MAPS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || "";
}

function isQuotaStatus(statusCode: number, data: any): boolean {
  if (statusCode === 429) return true;
  const statusStr = String(data?.error?.status || data?.status || "").toUpperCase();
  const msgStr = String(data?.error?.message || data?.error_message || "").toLowerCase();
  return (
    statusStr === "RESOURCE_EXHAUSTED" ||
    statusStr === "OVER_QUERY_LIMIT" ||
    msgStr.includes("quota") ||
    msgStr.includes("rate limit") ||
    msgStr.includes("billing")
  );
}

function haversineDistanceMeters(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const R = 6371000;
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

type FeatureStatus = "verified_yes" | "verified_no" | "unverified";

interface WashroomFeaturesMap {
  wheelchairAccessibleEntrance: FeatureStatus;
  stepFreeAccess: FeatureStatus;
  wheelchairAccessibleStall: FeatureStatus;
  grabBars: FeatureStatus;
  accessibleSink: FeatureStatus;
  adequateManoeuvringSpace: FeatureStatus;
  accessibleDoor: FeatureStatus;
  genderNeutralWashroom: FeatureStatus;
}

interface StoredReport {
  id: string;
  placeId: string;
  placeName?: string;
  reportType: "not_accessible" | "temporarily_closed" | "incorrect_info" | "feature_update";
  note: string;
  features?: Partial<WashroomFeaturesMap>;
  moderationStatus: "pending_verification" | "verified" | "rejected";
  createdAt: string;
  reviewedAt?: string;
}

async function readReportsStore(): Promise<StoredReport[]> {
  try {
    const raw = await fs.readFile(REPORTS_FILE_PATH, "utf-8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeReportsStore(reports: StoredReport[]): Promise<void> {
  await fs.mkdir(REPORTS_DATA_DIR, { recursive: true });
  await fs.writeFile(REPORTS_FILE_PATH, JSON.stringify(reports, null, 2), "utf-8");
}

function boolToFeatureStatus(val?: boolean | null): FeatureStatus {
  if (val === true) return "verified_yes";
  if (val === false) return "verified_no";
  return "unverified";
}

function mapPlaceToAccessibleFacility(
  rawPlace: any,
  category: string,
  originLat: number,
  originLng: number,
  reports: StoredReport[],
  language: AppLanguage = "en"
) {
  const placeId = String(rawPlace.id || rawPlace.name?.replace(/^places\//, "") || "");
  const lat = Number(rawPlace.location?.latitude ?? originLat);
  const lng = Number(rawPlace.location?.longitude ?? originLng);
  const distanceMeters = haversineDistanceMeters(originLat, originLng, lat, lng);

  const acc = rawPlace.accessibilityOptions || {};
  const washroomFeatures: WashroomFeaturesMap = {
    wheelchairAccessibleEntrance: boolToFeatureStatus(acc.wheelchairAccessibleEntrance),
    stepFreeAccess: boolToFeatureStatus(acc.wheelchairAccessibleEntrance),
    wheelchairAccessibleStall: boolToFeatureStatus(acc.wheelchairAccessibleRestroom),
    grabBars: "unverified",
    accessibleSink: "unverified",
    adequateManoeuvringSpace: "unverified",
    accessibleDoor: "unverified",
    genderNeutralWashroom: "unverified",
  };

  const placeReports = reports.filter((r) => r.placeId === placeId);
  const verifiedReports = placeReports.filter((r) => r.moderationStatus === "verified");
  const pendingReports = placeReports.filter((r) => r.moderationStatus === "pending_verification");

  let latestVerifiedAt: string | null = null;
  for (const rep of verifiedReports) {
    const ts = rep.reviewedAt || rep.createdAt;
    if (ts && (!latestVerifiedAt || ts > latestVerifiedAt)) {
      latestVerifiedAt = ts;
    }
    if (rep.features) {
      const keys = Object.keys(washroomFeatures) as Array<keyof WashroomFeaturesMap>;
      for (const k of keys) {
        const val = rep.features[k];
        if (val === "verified_yes" || val === "verified_no") {
          washroomFeatures[k] = val;
        }
      }
    }
    if (rep.reportType === "not_accessible") {
      washroomFeatures.wheelchairAccessibleEntrance = "verified_no";
    }
  }

  const hasGoogleAccData =
    typeof acc.wheelchairAccessibleEntrance === "boolean" ||
    typeof acc.wheelchairAccessibleRestroom === "boolean" ||
    typeof acc.wheelchairAccessibleParking === "boolean" ||
    typeof acc.wheelchairAccessibleSeating === "boolean";

  let verificationStatus: "google_verified" | "community_verified" | "community_pending" | "unverified" =
    "unverified";
  let verificationSourceLabel =
    language === "hi"
      ? "सुगम्यता जानकारी सत्यापित नहीं है।"
      : "Accessibility information not verified.";

  if (verifiedReports.length > 0) {
    verificationStatus = "community_verified";
    verificationSourceLabel =
      language === "hi" ? "समुदाय द्वारा सत्यापित" : "Community Verified";
  } else if (hasGoogleAccData) {
    verificationStatus = "google_verified";
    verificationSourceLabel =
      language === "hi" ? "गूगल मैप्स डेटा" : "Google Maps Data";
  } else if (pendingReports.length > 0) {
    verificationStatus = "community_pending";
    verificationSourceLabel =
      language === "hi"
        ? "समुदाय द्वारा रिपोर्ट किया गया · सत्यापन लंबित"
        : "Community Reported · Pending Verification";
  }

  const verifiedCount = Object.values(washroomFeatures).filter((v) => v === "verified_yes").length;
  const extraParking = acc.wheelchairAccessibleParking === true ? 1 : 0;
  const extraSeating = acc.wheelchairAccessibleSeating === true ? 1 : 0;
  const accessibilityCompletenessScore = Math.min(
    100,
    Math.round(((verifiedCount + extraParking + extraSeating) / 8) * 100)
  );

  const openHours = rawPlace.currentOpeningHours || rawPlace.regularOpeningHours;

  return {
    id: placeId,
    name:
      rawPlace.displayName?.text ||
      (language === "hi" ? "अनाम स्थान" : "Accessible Facility"),
    category,
    primaryType: rawPlace.primaryType,
    primaryTypeDisplayName: rawPlace.primaryTypeDisplayName?.text,
    formattedAddress:
      rawPlace.formattedAddress || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
    shortFormattedAddress: rawPlace.shortFormattedAddress || rawPlace.formattedAddress,
    location: { lat, lng },
    distanceMeters,
    businessStatus: rawPlace.businessStatus,
    isOpenNow: typeof openHours?.openNow === "boolean" ? openHours.openNow : null,
    weekdayDescriptions: Array.isArray(openHours?.weekdayDescriptions)
      ? openHours.weekdayDescriptions
      : undefined,
    rating: typeof rawPlace.rating === "number" ? rawPlace.rating : null,
    userRatingCount:
      typeof rawPlace.userRatingCount === "number" ? rawPlace.userRatingCount : null,
    nationalPhoneNumber: rawPlace.nationalPhoneNumber || null,
    internationalPhoneNumber: rawPlace.internationalPhoneNumber || null,
    websiteUri: rawPlace.websiteUri || null,
    googleMapsUri: rawPlace.googleMapsUri || rawPlace.googleMapsLinks?.placeUri || null,
    directionsUri:
      rawPlace.googleMapsLinks?.directionsUri ||
      `https://www.google.com/maps/dir/?api=1&origin=${originLat},${originLng}&destination=${lat},${lng}`,
    hasRestroomFlag: typeof rawPlace.restroom === "boolean" ? rawPlace.restroom : null,
    accessibilityOptions: {
      wheelchairAccessibleParking:
        typeof acc.wheelchairAccessibleParking === "boolean"
          ? acc.wheelchairAccessibleParking
          : null,
      wheelchairAccessibleEntrance:
        typeof acc.wheelchairAccessibleEntrance === "boolean"
          ? acc.wheelchairAccessibleEntrance
          : null,
      wheelchairAccessibleRestroom:
        typeof acc.wheelchairAccessibleRestroom === "boolean"
          ? acc.wheelchairAccessibleRestroom
          : null,
      wheelchairAccessibleSeating:
        typeof acc.wheelchairAccessibleSeating === "boolean"
          ? acc.wheelchairAccessibleSeating
          : null,
    },
    washroomFeatures,
    verificationStatus,
    verificationSourceLabel,
    accessibilityCompletenessScore,
    lastUpdated: latestVerifiedAt,
    pendingReportsCount: pendingReports.length,
    verifiedCommunityReportsCount: verifiedReports.length,
    reports: placeReports.slice().sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  };
}

// 9a. Forward Geocode (Google Geocoding API v4)
app.get("/api/maps/geocode", async (req: Request, res: Response) => {
  const lang = normalizeServerLanguage(req.query.language);
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    return res.status(503).json({
      error:
        lang === "hi"
          ? "Google Maps API कुंजी कॉन्फ़िगर नहीं की गई है।"
          : "Google Maps API key is not configured.",
    });
  }

  try {
    const address = String(req.query.address || "").trim();
    if (!address) {
      return res.status(400).json({
        error: lang === "hi" ? "पता लिखना आवश्यक है" : "Address query is required",
      });
    }

    const url = `https://geocode.googleapis.com/v4/geocode/address/${encodeURIComponent(
      address
    )}?languageCode=${encodeURIComponent(lang)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "results.placeId,results.location,results.formattedAddress",
        "X-Goog-Maps-Solution-ID": GMP_SOLUTION_ID,
      },
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const quotaExceeded = isQuotaStatus(response.status, data);
      return res.status(quotaExceeded ? 429 : response.status).json({
        error:
          data?.error?.message ||
          (lang === "hi" ? "स्थान खोजने में त्रुटि हुई" : "Geocoding request failed"),
        quotaExceeded,
      });
    }

    const first = Array.isArray(data?.results) ? data.results[0] : null;
    const lat = Number(first?.location?.latitude ?? first?.geometry?.location?.lat);
    const lng = Number(first?.location?.longitude ?? first?.geometry?.location?.lng);

    if (!first || !Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(404).json({
        error:
          lang === "hi"
            ? "कोई उपयुक्त स्थान नहीं मिला। कृपया अधिक स्पष्ट शहर या पता लिखें।"
            : "No matching location found. Please try a more specific city or address.",
      });
    }

    res.json({
      placeId: first.placeId || first.place_id,
      formattedAddress: first.formattedAddress || first.formatted_address || address,
      lat,
      lng,
    });
  } catch (error: any) {
    res.status(500).json({
      error: error.message || (lang === "hi" ? "स्थान खोजने में त्रुटि हुई" : "Geocoding failed"),
    });
  }
});

// 9b. Reverse Geocode (Google Geocoding API v4)
app.get("/api/maps/reverse-geocode", async (req: Request, res: Response) => {
  const lang = normalizeServerLanguage(req.query.language);
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    return res.status(503).json({
      error:
        lang === "hi"
          ? "Google Maps API कुंजी कॉन्फ़िगर नहीं की गई है।"
          : "Google Maps API key is not configured.",
    });
  }

  try {
    const lat = Number(req.query.lat);
    const lng = Number(req.query.lng);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      return res.status(400).json({
        error: lang === "hi" ? "मान्य अक्षांश और देशांतर आवश्यक हैं" : "Valid lat and lng are required",
      });
    }

    const url = `https://geocode.googleapis.com/v4/geocode/location?location.latitude=${encodeURIComponent(
      String(lat)
    )}&location.longitude=${encodeURIComponent(String(lng))}&languageCode=${encodeURIComponent(lang)}`;

    const response = await fetch(url, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": "results.placeId,results.formattedAddress",
        "X-Goog-Maps-Solution-ID": GMP_SOLUTION_ID,
      },
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const quotaExceeded = isQuotaStatus(response.status, data);
      return res.status(quotaExceeded ? 429 : response.status).json({
        error:
          data?.error?.message ||
          (lang === "hi" ? "क्षेत्र का पता लगाने में त्रुटि हुई" : "Reverse geocoding failed"),
        quotaExceeded,
      });
    }

    const first = Array.isArray(data?.results) ? data.results[0] : null;
    res.json({
      placeId: first?.placeId || first?.place_id,
      formattedAddress:
        first?.formattedAddress || first?.formatted_address || `${lat.toFixed(4)}, ${lng.toFixed(4)}`,
      lat,
      lng,
    });
  } catch (error: any) {
    res.status(500).json({
      error:
        error.message ||
        (lang === "hi" ? "क्षेत्र का पता लगाने में त्रुटि हुई" : "Reverse geocoding failed"),
    });
  }
});

// 9c. Nearby Places Search (Google Places API New v1)
app.post("/api/places/search", async (req: Request, res: Response) => {
  const {
    lat,
    lng,
    category = "washrooms",
    radiusMeters = 3000,
    query = "",
    openNow = false,
    language,
  } = req.body || {};
  const lang = normalizeServerLanguage(language);
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    return res.status(503).json({
      error:
        lang === "hi"
          ? "Google Maps API कुंजी कॉन्फ़िगर नहीं की गई है।"
          : "Google Maps API key is not configured.",
    });
  }

  try {
    if (!Number.isFinite(Number(lat)) || !Number.isFinite(Number(lng))) {
      return res.status(400).json({
        error:
          lang === "hi"
            ? "मान्य स्थान निर्देशांक आवश्यक हैं"
            : "Valid lat and lng coordinates are required",
      });
    }

    const originLat = Number(lat);
    const originLng = Number(lng);
    const clampedRadius = Math.max(250, Math.min(25000, Number(radiusMeters) || 3000));
    const qText = String(query || "").trim();

    const fieldMask = [
      "places.id",
      "places.displayName",
      "places.primaryType",
      "places.primaryTypeDisplayName",
      "places.formattedAddress",
      "places.shortFormattedAddress",
      "places.location",
      "places.businessStatus",
      "places.currentOpeningHours",
      "places.regularOpeningHours",
      "places.rating",
      "places.userRatingCount",
      "places.nationalPhoneNumber",
      "places.internationalPhoneNumber",
      "places.websiteUri",
      "places.googleMapsUri",
      "places.googleMapsLinks",
      "places.accessibilityOptions",
      "places.restroom",
    ].join(",");

    const categoryNearbyTypes: Record<string, string[]> = {
      landmarks: ["tourist_attraction", "museum", "historical_landmark", "park", "art_gallery"],
      parking: ["parking"],
      restaurants: ["restaurant", "cafe"],
      hospitals: ["hospital", "pharmacy", "medical_clinic"],
      "public-places": ["park", "library", "museum", "shopping_mall"],
      transport: ["train_station", "subway_station", "bus_station", "transit_station"],
    };

    const categoryTextQuery: Record<string, string> = {
      landmarks: "landmarks tourist attractions monuments museums points of interest",
      washrooms: "public restroom wheelchair accessible washroom toilet",
      parking: "wheelchair accessible parking lot",
      restaurants: "wheelchair accessible restaurant cafe",
      hospitals: "hospital clinic pharmacy",
      "public-places": "public park library museum community center",
      transport: "metro station railway station bus station",
    };

    const useTextSearch = category === "washrooms" || Boolean(qText);
    const endpoint = useTextSearch
      ? "https://places.googleapis.com/v1/places:searchText"
      : "https://places.googleapis.com/v1/places:searchNearby";

    const requestBody: Record<string, any> = useTextSearch
      ? {
          textQuery: qText
            ? `${qText} ${categoryTextQuery[String(category)] || ""}`.trim()
            : categoryTextQuery[String(category)] || "accessible facility",
          languageCode: lang,
          maxResultCount: 20,
          rankPreference: "DISTANCE",
          locationBias: {
            circle: {
              center: { latitude: originLat, longitude: originLng },
              radius: clampedRadius,
            },
          },
          ...(openNow ? { openNow: true } : {}),
        }
      : {
          includedTypes: categoryNearbyTypes[String(category)] || ["park"],
          languageCode: lang,
          maxResultCount: 20,
          rankPreference: "DISTANCE",
          locationRestriction: {
            circle: {
              center: { latitude: originLat, longitude: originLng },
              radius: clampedRadius,
            },
          },
        };

    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": fieldMask,
        "X-Goog-Maps-Solution-ID": GMP_SOLUTION_ID,
      },
      body: JSON.stringify(requestBody),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const quotaExceeded = isQuotaStatus(response.status, data);
      return res.status(quotaExceeded ? 429 : response.status).json({
        error:
          data?.error?.message ||
          (lang === "hi" ? "आस-पास के स्थान खोजने में त्रुटि हुई" : "Failed to search places"),
        quotaExceeded,
      });
    }

    const reports = await readReportsStore();
    const rawPlaces: any[] = Array.isArray(data?.places) ? data.places : [];
    const mapped = rawPlaces
      .map((p) => mapPlaceToAccessibleFacility(p, String(category), originLat, originLng, reports, lang))
      .filter((p) => (openNow && !useTextSearch ? p.isOpenNow === true : true))
      .sort((a, b) => a.distanceMeters - b.distanceMeters);

    res.json({ places: mapped });
  } catch (error: any) {
    res.status(500).json({
      error:
        error.message ||
        (lang === "hi" ? "आस-पास के स्थान खोजने में त्रुटि हुई" : "Failed to search places"),
    });
  }
});

// 9d. Place Details (Google Places API New v1)
app.get("/api/places/:placeId", async (req: Request, res: Response) => {
  const lang = normalizeServerLanguage(req.query.language);
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    return res.status(503).json({
      error:
        lang === "hi"
          ? "Google Maps API कुंजी कॉन्फ़िगर नहीं की गई है।"
          : "Google Maps API key is not configured.",
    });
  }

  try {
    const placeId = String(req.params.placeId || "").trim();
    if (!placeId) {
      return res.status(400).json({
        error: lang === "hi" ? "मान्य स्थान आईडी आवश्यक है" : "Valid placeId is required",
      });
    }

    const originLat = Number(req.query.lat) || 0;
    const originLng = Number(req.query.lng) || 0;
    const category = String(req.query.category || "washrooms");

    const fieldMask = [
      "id",
      "displayName",
      "primaryType",
      "primaryTypeDisplayName",
      "formattedAddress",
      "shortFormattedAddress",
      "location",
      "businessStatus",
      "currentOpeningHours",
      "regularOpeningHours",
      "rating",
      "userRatingCount",
      "nationalPhoneNumber",
      "internationalPhoneNumber",
      "websiteUri",
      "googleMapsUri",
      "googleMapsLinks",
      "accessibilityOptions",
      "restroom",
    ].join(",");

    const response = await fetch(
      `https://places.googleapis.com/v1/places/${encodeURIComponent(
        placeId
      )}?languageCode=${encodeURIComponent(lang)}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": apiKey,
          "X-Goog-FieldMask": fieldMask,
          "X-Goog-Maps-Solution-ID": GMP_SOLUTION_ID,
        },
      }
    );

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const quotaExceeded = isQuotaStatus(response.status, data);
      return res.status(quotaExceeded ? 429 : response.status).json({
        error:
          data?.error?.message ||
          (lang === "hi" ? "स्थान का विवरण लोड नहीं हो सका" : "Failed to load place details"),
        quotaExceeded,
      });
    }

    const reports = await readReportsStore();
    const mapped = mapPlaceToAccessibleFacility(
      data,
      category,
      originLat || Number(data?.location?.latitude ?? 0),
      originLng || Number(data?.location?.longitude ?? 0),
      reports,
      lang
    );

    res.json({ place: mapped });
  } catch (error: any) {
    res.status(500).json({
      error:
        error.message ||
        (lang === "hi" ? "स्थान का विवरण लोड नहीं हो सका" : "Failed to load place details"),
    });
  }
});

// 9e. Compute Route (Google Routes API v2)
app.post("/api/routes/compute", async (req: Request, res: Response) => {
  const { origin, destination, travelMode = "WALK", language } = req.body || {};
  const lang = normalizeServerLanguage(language);
  const apiKey = getMapsApiKey();
  if (!apiKey) {
    return res.status(503).json({
      error:
        lang === "hi"
          ? "Google Maps API कुंजी कॉन्फ़िगर नहीं की गई है।"
          : "Google Maps API key is not configured.",
    });
  }

  try {
    if (
      !origin ||
      !destination ||
      !Number.isFinite(Number(origin.lat)) ||
      !Number.isFinite(Number(origin.lng)) ||
      !Number.isFinite(Number(destination.lat)) ||
      !Number.isFinite(Number(destination.lng))
    ) {
      return res.status(400).json({
        error:
          lang === "hi"
            ? "मान्य प्रस्थान और गंतव्य निर्देशांक आवश्यक हैं"
            : "Valid origin and destination coordinates are required",
      });
    }

    const normalizedMode = travelMode === "DRIVE" || travelMode === "TRANSIT" ? travelMode : "WALK";

    // Only include routingPreference for DRIVE; WALK and TRANSIT reject routingPreference with 400 INVALID_ARGUMENT
    const bodyPayload: Record<string, any> = {
      origin: {
        location: {
          latLng: { latitude: Number(origin.lat), longitude: Number(origin.lng) },
        },
      },
      destination: {
        location: {
          latLng: { latitude: Number(destination.lat), longitude: Number(destination.lng) },
        },
      },
      travelMode: normalizedMode,
      languageCode: lang,
      units: "METRIC",
    };

    if (normalizedMode === "DRIVE") {
      bodyPayload.routingPreference = "TRAFFIC_AWARE";
    }

    const response = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "X-Goog-Api-Key": apiKey,
        "X-Goog-FieldMask": [
          "routes.distanceMeters",
          "routes.duration",
          "routes.polyline.encodedPolyline",
          "routes.warnings",
          "routes.legs.steps.navigationInstruction",
          "routes.legs.steps.distanceMeters",
          "routes.legs.steps.staticDuration",
        ].join(","),
        "X-Goog-Maps-Solution-ID": GMP_SOLUTION_ID,
      },
      body: JSON.stringify(bodyPayload),
    });

    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const quotaExceeded = isQuotaStatus(response.status, data);
      return res.status(quotaExceeded ? 429 : response.status).json({
        error:
          data?.error?.message ||
          (lang === "hi" ? "दिशा-निर्देश प्राप्त करने में त्रुटि हुई" : "Failed to compute route"),
        quotaExceeded,
      });
    }

    const route = Array.isArray(data?.routes) ? data.routes[0] : null;
    if (!route) {
      return res.status(404).json({
        error: lang === "hi" ? "मार्ग नहीं मिल सका।" : "No route could be found between these points.",
      });
    }

    const distanceMeters = Math.round(Number(route.distanceMeters) || 0);
    const durationMatch = String(route.duration || "0s").match(/^(\d+)s$/);
    const durationSeconds = durationMatch ? Number(durationMatch[1]) : 0;
    const mins = Math.max(1, Math.round(durationSeconds / 60));
    const durationText =
      lang === "hi"
        ? mins >= 60
          ? `${Math.floor(mins / 60)} घंटे ${mins % 60} मिनट`
          : `${mins} मिनट`
        : mins >= 60
        ? `${Math.floor(mins / 60)} hr ${mins % 60} min`
        : `${mins} min`;

    const rawSteps: any[] = Array.isArray(route.legs?.[0]?.steps) ? route.legs[0].steps : [];
    const steps = rawSteps
      .map((s) => ({
        instruction:
          s.navigationInstruction?.instructions ||
          (lang === "hi" ? "मार्ग पर आगे बढ़ें" : "Continue along route"),
        maneuver: s.navigationInstruction?.maneuver,
        distanceMeters: typeof s.distanceMeters === "number" ? Math.round(s.distanceMeters) : undefined,
      }))
      .filter((s) => Boolean(s.instruction));

    const warnings: string[] = Array.isArray(route.warnings) ? [...route.warnings] : [];
    if (normalizedMode === "WALK") {
      const walkBetaNotice =
        lang === "hi"
          ? "बीटा सूचना: पैदल मार्गों में कभी-कभी स्पष्ट फ़ुटपाथ या पैदल क्रॉसिंग की जानकारी अधूरी हो सकती है।"
          : "Beta Notice: Walking directions are in beta and might sometimes be missing clear sidewalks or pedestrian paths.";
      if (!warnings.some((w) => w.toLowerCase().includes("beta") || w.includes("बीटा"))) {
        warnings.unshift(walkBetaNotice);
      }
    }

    res.json({
      route: {
        distanceMeters,
        durationSeconds,
        durationText,
        encodedPolyline: route.polyline?.encodedPolyline || "",
        travelMode: normalizedMode,
        steps,
        accessibilityNote:
          lang === "hi"
            ? normalizedMode === "WALK"
              ? "गूगल रूट्स एपीआई पैदल मार्ग दिखाया गया है। कृपया स्थानीय रैंप और क्रॉसिंग की जाँच करें।"
              : normalizedMode === "TRANSIT"
              ? "गूगल रूट्स एपीआई सार्वजनिक परिवहन मार्ग दिखाया गया है।"
              : "गूगल रूट्स एपीआई ड्राइविंग मार्ग दिखाया गया है। सुगम पार्किंग विवरण अवश्य देखें।"
            : normalizedMode === "WALK"
            ? "Google Routes API pedestrian path shown. Please verify curb ramps and crossings locally."
            : normalizedMode === "TRANSIT"
            ? "Google Routes API transit directions shown."
            : "Google Routes API driving route shown. Check facility details for accessible parking or drop-off.",
        warnings,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      error:
        error.message ||
        (lang === "hi" ? "दिशा-निर्देश प्राप्त करने में त्रुटि हुई" : "Failed to compute directions"),
    });
  }
});

// 9f. Community Accessibility Reports & Moderation (Privacy-Preserving: No user GPS or PII stored)
app.get("/api/accessibility-reports/:placeId", async (req: Request, res: Response) => {
  const lang = normalizeServerLanguage(req.query.language);
  try {
    const placeId = String(req.params.placeId || "").trim();
    const reports = await readReportsStore();
    const matching = reports
      .filter((r) => r.placeId === placeId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ reports: matching });
  } catch (error: any) {
    res.status(500).json({
      error: error.message || (lang === "hi" ? "सामुदायिक रिपोर्ट लोड नहीं हो सकीं" : "Could not load reports"),
    });
  }
});

app.post("/api/accessibility-reports", async (req: Request, res: Response) => {
  const { placeId, placeName, reportType, note, features, language } = req.body || {};
  const lang = normalizeServerLanguage(language);
  try {
    if (!placeId || typeof placeId !== "string") {
      return res.status(400).json({ error: lang === "hi" ? "स्थान आईडी आवश्यक है" : "placeId is required" });
    }
    const allowedTypes = ["not_accessible", "temporarily_closed", "incorrect_info", "feature_update"];
    if (!allowedTypes.includes(reportType)) {
      return res.status(400).json({ error: lang === "hi" ? "अमान्य रिपोर्ट प्रकार" : "Invalid reportType" });
    }

    const sanitizedNote = String(note || "").trim().slice(0, 600);
    if (!sanitizedNote && (!features || Object.keys(features).length === 0)) {
      return res.status(400).json({
        error:
          lang === "hi"
            ? "कृपया विवरण लिखें या अपडेट की गई सुगम्यता विशेषताएँ चुनें।"
            : "Please provide details or select updated accessibility features.",
      });
    }

    const allowedFeatureKeys = [
      "wheelchairAccessibleEntrance",
      "stepFreeAccess",
      "wheelchairAccessibleStall",
      "grabBars",
      "accessibleSink",
      "adequateManoeuvringSpace",
      "accessibleDoor",
      "genderNeutralWashroom",
    ];
    const sanitizedFeatures: Record<string, FeatureStatus> = {};
    if (features && typeof features === "object") {
      for (const k of allowedFeatureKeys) {
        const v = features[k];
        if (v === "verified_yes" || v === "verified_no" || v === "unverified") {
          sanitizedFeatures[k] = v;
        }
      }
    }

    const newReport: StoredReport = {
      id: crypto.randomUUID(),
      placeId: placeId.trim(),
      placeName: placeName ? String(placeName).trim().slice(0, 120) : undefined,
      reportType,
      note: sanitizedNote,
      features: Object.keys(sanitizedFeatures).length > 0 ? sanitizedFeatures : undefined,
      moderationStatus: "pending_verification",
      createdAt: new Date().toISOString(),
    };

    const reports = await readReportsStore();
    reports.push(newReport);
    await writeReportsStore(reports);

    res.status(201).json({ report: newReport });
  } catch (error: any) {
    res.status(500).json({
      error: error.message || (lang === "hi" ? "सामुदायिक रिपोर्ट सहेजने में त्रुटि हुई" : "Failed to save community report"),
    });
  }
});

app.patch("/api/accessibility-reports/:reportId/moderate", async (req: Request, res: Response) => {
  const { decision, language } = req.body || {};
  const lang = normalizeServerLanguage(language);
  try {
    const reportId = String(req.params.reportId || "").trim();
    if (decision !== "verified" && decision !== "rejected") {
      return res.status(400).json({
        error: lang === "hi" ? "निर्णय 'verified' या 'rejected' होना चाहिए" : "decision must be 'verified' or 'rejected'",
      });
    }

    const reports = await readReportsStore();
    const idx = reports.findIndex((r) => r.id === reportId);
    if (idx === -1) {
      return res.status(404).json({ error: lang === "hi" ? "रिपोर्ट नहीं मिली" : "Report not found" });
    }

    reports[idx] = {
      ...reports[idx],
      moderationStatus: decision,
      reviewedAt: new Date().toISOString(),
    };
    await writeReportsStore(reports);

    res.json({ report: reports[idx] });
  } catch (error: any) {
    res.status(500).json({
      error: error.message || (lang === "hi" ? "रिपोर्ट की समीक्षा करने में त्रुटि हुई" : "Failed to moderate report"),
    });
  }
});

// ==========================================
// Session & Logout Protection Endpoints
// ==========================================
const activeSessions = new Map<string, { displayName: string; createdAt: number }>();
const SESSION_COOKIE_NAME = "unisense_sid";
const LOGGED_OUT_COOKIE_NAME = "unisense_logged_out";

function parseCookies(req: Request): Record<string, string> {
  const header = req.headers.cookie;
  if (!header) return {};
  const parsed: Record<string, string> = {};
  for (const part of header.split(";")) {
    const idx = part.indexOf("=");
    if (idx <= 0) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    try {
      parsed[key] = decodeURIComponent(val);
    } catch {
      parsed[key] = val;
    }
  }
  return parsed;
}

function isTrustedOrigin(req: Request): boolean {
  const origin = req.headers.origin;
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "");
  if (origin && host) {
    try {
      const parsedOrigin = new URL(origin);
      if (parsedOrigin.host === host) return true;
    } catch {
      return false;
    }
    return false;
  }
  return req.headers["x-requested-with"] === "XMLHttpRequest" || !origin;
}

function buildCookieString(
  req: Request,
  name: string,
  value: string,
  maxAgeSeconds: number
): string {
  const isHttps = Boolean(req.secure || req.headers["x-forwarded-proto"] === "https");
  const base = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSeconds}; HttpOnly`;
  if (isHttps) {
    return `${base}; Secure; SameSite=None; Partitioned`;
  }
  return `${base}; SameSite=Lax`;
}

function extractSessionToken(req: Request): string | null {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === "string" && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer && activeSessions.has(bearer)) return bearer;
  }
  const cookies = parseCookies(req);
  const cookieSid = cookies[SESSION_COOKIE_NAME];
  if (cookieSid && activeSessions.has(cookieSid)) return cookieSid;
  return null;
}

app.get("/api/auth/session", (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  const cookies = parseCookies(req);
  const existingToken = extractSessionToken(req);

  if (existingToken) {
    const session = activeSessions.get(existingToken)!;
    return res.json({
      authenticated: true,
      displayName: session.displayName,
      sessionToken: existingToken,
    });
  }

  // If user explicitly logged out, require explicit sign-in and block auto-session
  if (cookies[LOGGED_OUT_COOKIE_NAME] === "1") {
    return res.json({ authenticated: false });
  }

  // First-time visit before any logout: issue a server-tracked session
  const sid = crypto.randomBytes(32).toString("hex");
  activeSessions.set(sid, { displayName: "", createdAt: Date.now() });
  res.setHeader("Set-Cookie", [
    buildCookieString(req, SESSION_COOKIE_NAME, sid, 86400),
    buildCookieString(req, LOGGED_OUT_COOKIE_NAME, "", 0),
  ]);
  return res.json({
    authenticated: true,
    displayName: "",
    sessionToken: sid,
  });
});

app.post("/api/auth/login", (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  if (!isTrustedOrigin(req)) {
    return res.status(403).json({ error: "Untrusted origin" });
  }

  const rawName = typeof req.body?.displayName === "string" ? req.body.displayName : "";
  const displayName = rawName.trim().slice(0, 80);

  // Rotate any old session token
  const prev = extractSessionToken(req);
  if (prev) activeSessions.delete(prev);

  const sid = crypto.randomBytes(32).toString("hex");
  activeSessions.set(sid, { displayName, createdAt: Date.now() });

  res.setHeader("Set-Cookie", [
    buildCookieString(req, SESSION_COOKIE_NAME, sid, 86400),
    buildCookieString(req, LOGGED_OUT_COOKIE_NAME, "", 0),
  ]);

  return res.json({
    authenticated: true,
    displayName,
    sessionToken: sid,
  });
});

app.post("/api/auth/logout", (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
  if (!isTrustedOrigin(req)) {
    return res.status(403).json({ error: "Untrusted origin" });
  }

  const token = extractSessionToken(req);
  if (token) {
    activeSessions.delete(token);
  }
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE_NAME]) {
    activeSessions.delete(cookies[SESSION_COOKIE_NAME]);
  }

  res.setHeader("Set-Cookie", [
    buildCookieString(req, SESSION_COOKIE_NAME, "", 0),
    buildCookieString(req, LOGGED_OUT_COOKIE_NAME, "1", 86400 * 7),
  ]);

  return res.json({ authenticated: false, loggedOut: true });
});

// Vite middleware & Production Serving
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`UNIFY server running on http://localhost:${PORT}`);
  });
}

startServer();
