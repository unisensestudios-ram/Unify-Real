import { AppLanguage, SignDetectionResult, EasyReaderResult } from "../types";
import { getSpeechLanguage } from "./speechService";

export async function analyzeSignLiveFrame(
  imageBase64: string,
  simulatedGestureId?: string,
  gestureSensitivity?: "high" | "medium" | "low"
): Promise<SignDetectionResult> {
  const language = getSpeechLanguage();
  const response = await fetch("/api/sign/translate-live", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ imageBase64, simulatedGestureId, language, gestureSensitivity }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({
      error: language === "hi" ? "सर्वर त्रुटि" : "Server error",
    }));
    throw new Error(
      err.error ||
        (language === "hi"
          ? "सांकेतिक मुद्रा का विश्लेषण करने में त्रुटि हुई"
          : "Failed to analyze sign gesture")
    );
  }

  return response.json();
}

export const recognizeSignGesture = analyzeSignLiveFrame;

export async function analyzeRecordedSignVideo(
  frames: string[],
  videoBase64?: string,
  gestureSensitivity?: "high" | "medium" | "low"
): Promise<SignDetectionResult> {
  const language = getSpeechLanguage();
  const response = await fetch("/api/sign/translate-video", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ frames, videoBase64, language, gestureSensitivity }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({
      error: language === "hi" ? "सर्वर त्रुटि" : "Server error",
    }));
    throw new Error(
      err.error ||
        (language === "hi"
          ? "वीडियो रिकॉर्डिंग का विश्लेषण करने में त्रुटि हुई"
          : "Failed to analyze video recording")
    );
  }

  return response.json();
}

// Client-side fallback chunker for instant zero-latency processing
function clientSideChunkText(text: string, language: AppLanguage = getSpeechLanguage()): EasyReaderResult {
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
    doctor: "🩺", clinic: "🏥", hospital: "🏥", nurse: "🩺", surgery: "🩺",
    "डॉक्टर": "🩺", "अस्पताल": "🏥", "क्लिनिक": "🏥", "नर्स": "🩺",
    bandage: "🩹", dressing: "🩹", wound: "🩹", gauze: "🩹", clean: "🧼", dry: "🧼",
    "पट्टी": "🩹", "साफ़": "🧼", "साफ": "🧼", "सूखा": "🧼",
    fever: "🌡️", temperature: "🌡️", pain: "⚠️", severe: "⚠️", emergency: "🚨", urgent: "🚨",
    "बुख़ार": "🌡️", "बुखार": "🌡️", "दर्द": "⚠️", "सूजन": "⚠️", "आपातकालीन": "🚨", "तुरंत": "🚨",
    money: "💵", fee: "💵", fees: "💵", balance: "💰", deposit: "💰", checking: "🏦", account: "🏦",
    branch: "🏦", teller: "🏦", bank: "🏦", receipt: "🧾", refund: "💳", store: "🛒",
    "बैंक": "🏦", "खाता": "🏦", "शुल्क": "💵", "जमा": "💰", "शेष": "💰", "रसीद": "🧾", "रिफ़ंड": "💳", "रिफंड": "💳", "दुकान": "🛒", "सामान": "📦", "शाखा": "🏦",
    time: "⏰", hour: "⏰", hours: "⏰", day: "📅", daily: "📅", days: "📅", month: "📅",
    "घंटे": "⏰", "दिन": "📅", "प्रतिदिन": "📅", "मासिक": "📅",
    mouth: "👄", meal: "🍽️", meals: "🍽️", eat: "🍽️", food: "🍽️", stomach: "🫄",
    "मुँह": "👄", "भोजन": "🍽️", "खाना": "🍽️", "पेट": "🫄",
    drive: "🚗", heavy: "🚜", drowsy: "😴", room: "🏠", moisture: "💧", heat: "☀️",
    "वाहन": "🚗", "मशीन": "⚙️", "नींद": "😴", "चक्कर": "💫", "कमरे": "🏠", "गर्मी": "☀️",
  };

  const chunks = [];
  let chunkId = 1;

  for (const sentence of sentences) {
    const words = sentence.split(/\s+/).filter(Boolean);
    if (words.length === 0) continue;

    let i = 0;
    while (i < words.length) {
      const remaining = words.length - i;
      let take = 4;
      if (remaining <= 5) take = remaining;
      else if (remaining === 6) take = 3;
      else if (remaining === 7) take = 4;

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
        if (/clean|dry|sterile|wash|साफ़|साफ|सूखा/i.test(phraseText)) symbol = "🧼";
        else if (/call|phone|contact|कॉल|संपर्क/i.test(phraseText)) symbol = "📞";
        else if (/fee|dollar|cost|price|शुल्क|कीमत|मूल्य/i.test(phraseText)) symbol = "💵";
        else if (/take|capsule|mouth|कैप्सूल|गोली|मुँह/i.test(phraseText)) symbol = "💊";
        else if (/statement|notice|account|विवरण|सूचना|खाता/i.test(phraseText)) symbol = "📋";
        else if (/danger|severe|fever|emergency|avoid|बचें|बुख़ार|आपात|चेतावनी/i.test(phraseText)) symbol = "⚠️";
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
        ? "डिस्लेक्सिया-अनुकूल (३–५ शब्द)"
        : "Dyslexia-Optimized (3-5 words)",
    chunks: chunks.length > 0 ? chunks : [{ id: 1, text, symbol: "📄", focusWord: text.split(" ")[0] || "" }],
  };
}

export async function chunkTextForDyslexia(text: string, languageOverride?: AppLanguage): Promise<EasyReaderResult> {
  const language = languageOverride || getSpeechLanguage();
  try {
    const response = await fetch("/api/reader/chunk-text", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, language }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.chunks && data.chunks.length > 0) {
        return data;
      }
    }
    // Fallback if response wasn't ok or output was empty
    return clientSideChunkText(text, language);
  } catch (err) {
    console.warn("Client fallback chunking engaged:", err);
    return clientSideChunkText(text, language);
  }
}

export async function ocrAndChunkImageForDyslexia(
  imageBase64: string,
  languageOverride?: AppLanguage
): Promise<EasyReaderResult> {
  const language = languageOverride || getSpeechLanguage();
  const response = await fetch("/api/reader/ocr-and-chunk", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ imageBase64, language }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({
      error: language === "hi" ? "सर्वर त्रुटि" : "Server error",
    }));
    throw new Error(
      err.error ||
        (language === "hi"
          ? "छवि से पाठ पढ़ने और फ़ॉर्मेट करने में त्रुटि हुई"
          : "Failed to OCR and format image")
    );
  }

  return response.json();
}

export interface TranslationResult {
  translatedText: string;
  pronunciationGuide?: string;
  sourceLang: string;
  targetLang: string;
  targetName?: string;
}

export async function translateText(
  text: string,
  sourceLang: string = "en",
  targetLang: string = "es"
): Promise<TranslationResult> {
  try {
    const response = await fetch("/api/translate", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ text, sourceLang, targetLang }),
    });

    if (response.ok) {
      const data = await response.json();
      if (data && data.translatedText) {
        return data;
      }
    }
  } catch (err) {
    console.warn("Translation service call error:", err);
  }

  return {
    translatedText: text,
    pronunciationGuide: "",
    sourceLang,
    targetLang,
  };
}

export async function transcribeAudioChunk(
  audioBase64: string,
  mimeType: string,
  sourceLang: string = "en",
  sourceLangName: string = "English"
): Promise<{ text: string }> {
  const response = await fetch("/api/ai/transcribe", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ audioBase64, mimeType, sourceLang, sourceLangName }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({ error: "Transcription failed" }));
    throw new Error(err.error || `Transcription HTTP ${response.status}`);
  }

  return response.json();
}
