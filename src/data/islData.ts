export type ISLCategoryId =
  | "alphabet"
  | "numbers"
  | "greetings"
  | "everyday"
  | "family"
  | "food"
  | "feelings"
  | "questions"
  | "emergency";

export interface ISLSignEntry {
  id: string;
  category: ISLCategoryId;
  nameEn: string;
  nameHi: string;
  meaningEn: string;
  meaningHi: string;
  explanationEn: string;
  explanationHi: string;
  youtubeId: string;
  youtubeTitle: string;
  keywords: string[];
  verifiedPhraseMatch?: boolean;
  relatedIds?: string[];
  starterVocabPhraseId?: string;
}

export interface ISLQuickPhraseItem {
  id: string;
  textEn: string;
  textHi: string;
  youtubeId: string;
  youtubeTitle: string;
  matchType: "exact" | "component";
  componentNoteEn?: string;
  componentNoteHi?: string;
  companionSignId?: string;
  relatedSignId: string;
}

export const ISLRTC_OFFICIAL_LINKS = {
  website: "https://islrtc.nic.in/",
  dictionaryPortal: "https://divyangjan.depwd.gov.in/islrtc/",
  dictionaryPage: "https://islrtc.nic.in/isl-dictionary/",
  youtubeChannel: "https://www.youtube.com/@ISLRTC",
  selfLearningPlaylist: "https://www.youtube.com/playlist?list=PLFjydPMg4DapfRTBMokl09Ht-fhMOAYf6",
} as const;

export const ISL_CATEGORIES: Array<{
  id: ISLCategoryId;
  labelEn: string;
  labelHi: string;
}> = [
  { id: "alphabet", labelEn: "Alphabet", labelHi: "वर्णमाला" },
  { id: "numbers", labelEn: "Numbers", labelHi: "संख्याएँ" },
  { id: "greetings", labelEn: "Greetings", labelHi: "अभिवादन" },
  { id: "everyday", labelEn: "Everyday communication", labelHi: "दैनिक संवाद" },
  { id: "family", labelEn: "Family and relationships", labelHi: "परिवार और रिश्ते" },
  { id: "food", labelEn: "Food and daily activities", labelHi: "भोजन और दैनिक कार्य" },
  { id: "feelings", labelEn: "Feelings and emotions", labelHi: "भावनाएँ" },
  { id: "questions", labelEn: "Common questions", labelHi: "सामान्य प्रश्न" },
  { id: "emergency", labelEn: "Emergency communication", labelHi: "आपातकालीन संवाद" },
];

export const ISL_LEARNING_LIBRARY: ISLSignEntry[] = [
  // 1. Alphabet
  {
    id: "isl-alphabet-az",
    category: "alphabet",
    nameEn: "English Alphabet (A–Z) in ISL",
    nameHi: "अंग्रेज़ी वर्णमाला (A–Z) — आईएसएल",
    meaningEn: "Two-handed Indian Sign Language manual alphabet from A to Z",
    meaningHi: "भारतीय सांकेतिक भाषा में A से Z तक की दो-हाथ वाली उँगली-वर्तनी (फिंगरस्पेलिंग)",
    explanationEn:
      "Indian Sign Language primarily uses a two-handed manual alphabet (fingerspelling) to spell names, places, and technical words.",
    explanationHi:
      "भारतीय सांकेतिक भाषा में नाम, स्थान और विशेष शब्दों की वर्तनी के लिए मुख्य रूप से दो हाथों की उँगली-वर्तनी का उपयोग होता है।",
    youtubeId: "VdwKSyza5oI",
    youtubeTitle: "Alphabets A Z in ISL — ISLRTC",
    keywords: ["alphabet", "alphabets", "a to z", "letters", "fingerspelling", "abc", "वर्णमाला", "अक्षर"],
    relatedIds: ["isl-hindi-varnamala", "isl-alphabet-module", "isl-introduce"],
  },
  {
    id: "isl-hindi-varnamala",
    category: "alphabet",
    nameEn: "Standard Hindi Alphabet (Varnamala) in ISL",
    nameHi: "मानक हिंदी वर्णमाला — भारतीय सांकेतिक भाषा",
    meaningEn: "Standardized ISL manual signs for Hindi vowels and consonants",
    meaningHi: "भारतीय सांकेतिक भाषा में हिंदी स्वर और व्यंजन अक्षरों के मानक संकेत",
    explanationEn:
      "Official ISLRTC standard handshapes representing Devanagari Hindi vowels and consonants for bilingual literacy and name spelling.",
    explanationHi:
      "हिंदी नाम और शब्दों की वर्तनी के लिए आईएसएलआरटीसी द्वारा मानकीकृत देवनागरी स्वर और व्यंजन संकेत।",
    youtubeId: "nxvWn4uTQBU",
    youtubeTitle: "Standard Hindi Alphabets in ISL — ISLRTC",
    keywords: ["hindi alphabet", "varnamala", "hindi", "devanagari", "स्वर", "व्यंजन", "हिंदी वर्णमाला", "वर्णमाला"],
    relatedIds: ["isl-alphabet-az", "isl-alphabet-module"],
  },
  {
    id: "isl-alphabet-module",
    category: "alphabet",
    nameEn: "Understanding ISL Manual Alphabet (Module 2.1)",
    nameHi: "आईएसएल हस्त वर्णमाला की समझ (मॉड्यूल २.१)",
    meaningEn: "Structured lesson on using fingerspelling accurately in ISL",
    meaningHi: "दैनिक संवाद में उँगली-वर्तनी के सही प्रयोग का प्रशिक्षण पाठ",
    explanationEn:
      "Explains when to use fingerspelling versus lexical signs in Indian Sign Language, with English captions and Hindi voice-over.",
    explanationHi:
      "यह बताता है कि आईएसएल में कब उँगली-वर्तनी और कब मुख्य संकेतों का प्रयोग किया जाता है।",
    youtubeId: "0emXzSDO61U",
    youtubeTitle: "Module 2.1 Understanding the ISL Manual Alphabet — ISLRTC",
    keywords: ["manual alphabet", "fingerspell", "module 2.1", "spell", "उँगली वर्तनी"],
    relatedIds: ["isl-alphabet-az", "isl-hindi-varnamala"],
  },

  // 2. Numbers
  {
    id: "isl-numbers-basic",
    category: "numbers",
    nameEn: "Numbers in ISL",
    nameHi: "संख्याएँ (गिनती) — आईएसएल",
    meaningEn: "Basic numerical handshapes in Indian Sign Language",
    meaningHi: "भारतीय सांकेतिक भाषा में मूल संख्याओं के संकेत",
    explanationEn:
      "Demonstrates standard ISL number signs used for counting, age, time, and everyday quantities.",
    explanationHi:
      "गिनती, आयु, समय और दैनिक मात्रा बताने के लिए मानक आईएसएल संख्या संकेतों का प्रदर्शन।",
    youtubeId: "Lm7bGH4I4o0",
    youtubeTitle: "Numbers — ISLRTC",
    keywords: ["number", "numbers", "count", "counting", "1", "2", "3", "संख्या", "गिनती", "अंक"],
    relatedIds: ["isl-numbers-concept", "isl-numbers-large"],
  },
  {
    id: "isl-numbers-concept",
    category: "numbers",
    nameEn: "Number Concept & Money (Module 4.2)",
    nameHi: "संख्या अवधारणा और मुद्रा (मॉड्यूल ४.२)",
    meaningEn: "Using numbers, rupees, and prices in everyday ISL interactions",
    meaningHi: "दैनिक लेन-देन, रुपये और कीमत बताने के लिए संख्याओं का उपयोग",
    explanationEn:
      "Covers ISL number signs in context for shopping, counting currency, and asking or stating amounts.",
    explanationHi:
      "खरीदारी, मुद्रा गिनने और कीमत पूछने या बताने में आईएसएल संख्याओं का व्यावहारिक उपयोग।",
    youtubeId: "1fGEDf7FSXY",
    youtubeTitle: "Module 4.2 Number concept and money — ISLRTC",
    keywords: ["money", "price", "rupees", "cost", "number concept", "पैसे", "रुपये", "कीमत", "संख्या"],
    relatedIds: ["isl-numbers-basic", "isl-numbers-large"],
  },
  {
    id: "isl-numbers-large",
    category: "numbers",
    nameEn: "Numbers (0 to 1 Crore) in ISL",
    nameHi: "संख्याएँ (० से १ करोड़) — आईएसएल",
    meaningEn: "Complete ISL number system from zero to one crore",
    meaningHi: "शून्य से एक करोड़ तक भारतीय सांकेतिक भाषा संख्या प्रणाली",
    explanationEn:
      "Shows Indian place-value signs (hundred, thousand, lakh, crore) following standard ISL numerical conventions.",
    explanationHi:
      "भारतीय अंक प्रणाली (सौ, हजार, लाख, करोड़) के अनुसार आईएसएल में बड़ी संख्याओं के संकेत।",
    youtubeId: "sVT6S-xJcbQ",
    youtubeTitle: "Numbers (0–1 crore) — ISLRTC",
    keywords: ["zero", "hundred", "thousand", "lakh", "crore", "लाख", "करोड़", "शून्य"],
    relatedIds: ["isl-numbers-basic", "isl-numbers-concept"],
  },

  // 3. Greetings
  {
    id: "isl-hello",
    category: "greetings",
    nameEn: "Hello / Namaste",
    nameHi: "नमस्ते / हेलो",
    meaningEn: "Hello (standard ISL greeting)",
    meaningHi: "नमस्ते / अभिवादन",
    explanationEn:
      "Official ISLRTC sign for 'Hello', performed clearly at chest/face height with welcoming eye contact.",
    explanationHi:
      "आईएसएलआरटीसी का मानक 'हेलो / नमस्ते' संकेत, जिसे स्पष्ट दृष्टि संपर्क के साथ किया जाता है।",
    youtubeId: "yBQA3coUjH0",
    youtubeTitle: "hello — ISLRTC",
    keywords: ["hello", "hi", "namaste", "greet", "नमस्ते", "हेलो"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "hello",
    relatedIds: ["isl-greetings-module", "isl-goodbye", "isl-greeting-1"],
  },
  {
    id: "isl-goodbye",
    category: "greetings",
    nameEn: "Goodbye / Bye",
    nameHi: "अलविदा / फिर मिलेंगे",
    meaningEn: "Bye / Goodbye",
    meaningHi: "विदाई अभिवादन (अलविदा)",
    explanationEn:
      "Standard ISLRTC farewell sign used when parting or ending a conversation politely.",
    explanationHi:
      "बातचीत समाप्त करते या विदा लेते समय उपयोग किया जाने वाला मानक आईएसएल संकेत।",
    youtubeId: "O6YJgD20e2g",
    youtubeTitle: "bye, goodbye — ISLRTC",
    keywords: ["goodbye", "bye", "farewell", "अलविदा", "बाय", "फिर मिलेंगे"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "goodbye",
    relatedIds: ["isl-hello", "isl-greetings-module"],
  },
  {
    id: "isl-greetings-module",
    category: "greetings",
    nameEn: "Greetings & Salutations in ISL (Module 1.2)",
    nameHi: "आईएसएल में अभिवादन और शिष्टाचार (मॉड्यूल १.२)",
    meaningEn: "Good morning, afternoon, evening, and polite salutations",
    meaningHi: "सुप्रभात, नमस्ते, शुभ संध्या और विनम्र अभिवादन",
    explanationEn:
      "ISLRTC self-learning module covering time-of-day greetings, Namaste, and polite conversational openings.",
    explanationHi:
      "सुबह, दोपहर, शाम के अभिवादन और विनम्र बातचीत शुरू करने के तरीकों का आधिकारिक आईएसएल पाठ।",
    youtubeId: "5vHmvYA8Z6Q",
    youtubeTitle: "Module 1.2 Greeting and salutations in ISL — ISLRTC",
    keywords: ["greetings", "good morning", "good evening", "salutations", "अभिवादन", "सुप्रभात"],
    verifiedPhraseMatch: true,
    relatedIds: ["isl-hello", "isl-greeting-1", "isl-introduce"],
  },
  {
    id: "isl-greeting-1",
    category: "greetings",
    nameEn: "Greeting-I (Practical ISL)",
    nameHi: "अभिवादन अभ्यास - १",
    meaningEn: "Practical greeting expressions in Indian Sign Language",
    meaningHi: "दैनिक अभिवादन का व्यावहारिक आईएसएल अभ्यास",
    explanationEn:
      "Demonstrates natural facial expression and posture alongside greeting signs in ISL.",
    explanationHi:
      "अभिवादन संकेतों के साथ चेहरे के भाव और हाथ की सही स्थिति का प्रदर्शन।",
    youtubeId: "U66xltPxeGw",
    youtubeTitle: "Greeting-I | Indian Sign Language — ISLRTC",
    keywords: ["greeting", "how are you", "अभिवादन", "कैसे हैं"],
    relatedIds: ["isl-hello", "isl-greetings-module"],
  },
  {
    id: "isl-introduce",
    category: "greetings",
    nameEn: "Introducing Oneself (Module 2.2)",
    nameHi: "अपना परिचय देना (मॉड्यूल २.२)",
    meaningEn: "Sharing your name, work, and place in ISL",
    meaningHi: "आईएसएल में अपना नाम, काम और स्थान बताना",
    explanationEn:
      "Covers how to introduce yourself using ISL word order (e.g., NAME MY + fingerspelling) rather than English word-for-word structure.",
    explanationHi:
      "अंग्रेज़ी/हिंदी के बजाय सही आईएसएल व्याकरण क्रम में अपना परिचय देने की विधि।",
    youtubeId: "mc_NxVJlhi8",
    youtubeTitle: "Module 2.2 Introducing oneself — ISLRTC",
    keywords: ["introduce", "my name", "name", "work", "परिचय", "मेरा नाम"],
    relatedIds: ["isl-what-name", "isl-greetings-module"],
  },

  // 4. Everyday communication
  {
    id: "isl-thank-you",
    category: "everyday",
    nameEn: "Thank you",
    nameHi: "धन्यवाद / शुक्रिया",
    meaningEn: "Thank you",
    meaningHi: "धन्यवाद",
    explanationEn:
      "Verified ISLRTC demonstration for expressing gratitude politely in everyday situations.",
    explanationHi:
      "दैनिक परिस्थितियों में आभार व्यक्त करने के लिए आईएसएलआरटीसी का मानक 'धन्यवाद' संकेत।",
    youtubeId: "wK8amEJAK1Y",
    youtubeTitle: "Thank you — ISLRTC",
    keywords: ["thank you", "thanks", "धन्यवाद", "शुक्रिया"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "thank_you",
    relatedIds: ["isl-welcome-reply", "isl-please", "isl-polite-phrases"],
  },
  {
    id: "isl-please",
    category: "everyday",
    nameEn: "Please",
    nameHi: "कृपया",
    meaningEn: "Please (polite request)",
    meaningHi: "कृपया (विनम्र अनुरोध)",
    explanationEn:
      "Standard ISLRTC sign used to make polite requests in shops, offices, or daily life.",
    explanationHi:
      "दुकान, कार्यालय या दैनिक जीवन में विनम्र अनुरोध करने के लिए प्रयुक्त मानक आईएसएल संकेत।",
    youtubeId: "vMbLDoCayk8",
    youtubeTitle: "please (sign 1) — ISLRTC",
    keywords: ["please", "kindly", "कृपया", "विनती"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "please",
    relatedIds: ["isl-thank-you", "isl-wait", "isl-polite-phrases"],
  },
  {
    id: "isl-yes",
    category: "everyday",
    nameEn: "Yes",
    nameHi: "हाँ",
    meaningEn: "Yes / Affirmative",
    meaningHi: "हाँ / सहमति",
    explanationEn:
      "Standard ISLRTC affirmative sign paired with a natural head nod.",
    explanationHi:
      "सिर की हल्की सहमति मुद्रा के साथ किया जाने वाला मानक 'हाँ' संकेत।",
    youtubeId: "LAT-u9Ww5ZU",
    youtubeTitle: "yes (sign 1) — ISLRTC",
    keywords: ["yes", "agree", "okay", "हाँ", "जी हाँ", "ठीक"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "yes",
    relatedIds: ["isl-no", "isl-understand"],
  },
  {
    id: "isl-no",
    category: "everyday",
    nameEn: "No / Not",
    nameHi: "नहीं",
    meaningEn: "No / Negative",
    meaningHi: "नहीं / अस्वीकृति",
    explanationEn:
      "Standard ISLRTC negative sign, accompanied by a clear negative headshake (an important non-manual marker in ISL).",
    explanationHi:
      "स्पष्ट नकारात्मक सिर हिलाने (नॉन-मैनुअल संकेत) के साथ मानक 'नहीं' संकेत।",
    youtubeId: "VS_ZuiQIJx0",
    youtubeTitle: "no (sign 2) — ISLRTC",
    keywords: ["no", "not", "never", "नहीं", "ना", "मत"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "no",
    relatedIds: ["isl-yes", "isl-understand-verb"],
  },
  {
    id: "isl-wait",
    category: "everyday",
    nameEn: "Wait",
    nameHi: "रुकिए / प्रतीक्षा करें",
    meaningEn: "Wait / Hold on",
    meaningHi: "रुकिए / इंतज़ार करें",
    explanationEn:
      "Verified ISLRTC sign asking someone to wait or pause briefly.",
    explanationHi:
      "किसी को थोड़ी देर रुकने या प्रतीक्षा करने का संकेत देने के लिए मानक आईएसएल चिह्न।",
    youtubeId: "M24VjuHEfgo",
    youtubeTitle: "Wait — ISLRTC",
    keywords: ["wait", "hold on", "stop", "रुकिए", "रुको", "प्रतीक्षा", "इंतज़ार"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "wait",
    relatedIds: ["isl-please", "isl-repeat"],
  },
  {
    id: "isl-repeat",
    category: "everyday",
    nameEn: "Repeat / Again",
    nameHi: "दोहराएँ / फिर से",
    meaningEn: "Again / Repeat",
    meaningHi: "फिर से / दोहराना",
    explanationEn:
      "ISLRTC sign for 'again / repeat', commonly used when asking someone to repeat information slowly.",
    explanationHi:
      "किसी बात को दोबारा कहने का अनुरोध करने के लिए प्रयुक्त 'फिर से / दोहराएँ' संकेत।",
    youtubeId: "aO1B2sAfigI",
    youtubeTitle: "again, repeat (sign 1) — ISLRTC",
    keywords: ["repeat", "again", "say again", "दोहराएँ", "फिर से", "दोबारा"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "repeat_slowly",
    relatedIds: ["isl-please", "isl-understand-verb"],
  },
  {
    id: "isl-understand",
    category: "everyday",
    nameEn: "I understand",
    nameHi: "मैं समझ गया / समझ गई",
    meaningEn: "I understand",
    meaningHi: "मुझे समझ आ गया",
    explanationEn:
      "Official ISLRTC demonstration for expressing comprehension ('I understand').",
    explanationHi:
      "बात समझ में आने की पुष्टि करने के लिए आईएसएलआरटीसी का मानक संकेत।",
    youtubeId: "a5kEZgbaT7w",
    youtubeTitle: "I understand — ISLRTC",
    keywords: ["i understand", "understand", "got it", "समझ", "समझा", "समझ गया"],
    verifiedPhraseMatch: true,
    relatedIds: ["isl-understand-verb", "isl-no", "isl-repeat"],
  },
  {
    id: "isl-understand-verb",
    category: "everyday",
    nameEn: "Understand (Root Sign)",
    nameHi: "समझना (मूल संकेत)",
    meaningEn: "Understand — paired with negative headshake for 'do not understand'",
    meaningHi: "समझना — नकारात्मक सिर हिलाने या 'नहीं' संकेत के साथ 'समझ नहीं आया' बनता है",
    explanationEn:
      "In ISL, negation often combines the root verb ('understand') with a headshake or the 'NOT' sign at the end of the clause.",
    explanationHi:
      "आईएसएल में नकारात्मक वाक्य प्रायः मूल क्रिया ('समझना') के साथ सिर हिलाने या अंत में 'नहीं' संकेत जोड़कर बनाए जाते हैं।",
    youtubeId: "-rahbCV2Pp4",
    youtubeTitle: "Understand — ISLRTC",
    keywords: ["dont understand", "don't understand", "not understand", "समझ नहीं आया", "नहीं समझा"],
    relatedIds: ["isl-understand", "isl-no", "isl-repeat"],
  },
  {
    id: "isl-washroom",
    category: "everyday",
    nameEn: "Washroom / Restroom",
    nameHi: "शौचालय / बाथरूम",
    meaningEn: "Washroom / Toilet",
    meaningHi: "शौचालय",
    explanationEn:
      "Verified ISLRTC dictionary sign for 'washroom'. Combine with question facial expression and 'WHERE' when asking location.",
    explanationHi:
      "'शौचालय' के लिए आईएसएलआरटीसी शब्दकोश संकेत। स्थान पूछते समय इसके साथ 'कहाँ' संकेत और प्रश्नवाचक मुख-मुद्रा जोड़ें।",
    youtubeId: "pyrA60I4x5k",
    youtubeTitle: "washroom — ISLRTC",
    keywords: ["washroom", "bathroom", "restroom", "toilet", "शौचालय", "बाथरूम", "टॉयलेट"],
    starterVocabPhraseId: "bathroom",
    relatedIds: ["isl-where", "isl-help"],
  },
  {
    id: "isl-sorry",
    category: "everyday",
    nameEn: "Sorry",
    nameHi: "माफ़ कीजिए",
    meaningEn: "Sorry / Apology",
    meaningHi: "क्षमा / माफ़ कीजिए",
    explanationEn:
      "Standard ISLRTC sign for apologizing or excusing yourself politely.",
    explanationHi:
      "विनम्रता से क्षमा माँगने के लिए आईएसएलआरटीसी का मानक संकेत।",
    youtubeId: "TiPPYhh323E",
    youtubeTitle: "sorry (sign 1) — ISLRTC",
    keywords: ["sorry", "excuse me", "apologize", "माफ़", "क्षमा", "सॉरी"],
    verifiedPhraseMatch: true,
    relatedIds: ["isl-please", "isl-thank-you"],
  },
  {
    id: "isl-welcome-reply",
    category: "everyday",
    nameEn: "Welcome (Reply to Thanks)",
    nameHi: "स्वागत है (धन्यवाद का उत्तर)",
    meaningEn: "You're welcome",
    meaningHi: "आपका स्वागत है",
    explanationEn:
      "ISLRTC sign used in response to 'Thank you'.",
    explanationHi:
      "'धन्यवाद' के उत्तर में प्रयोग किया जाने वाला आईएसएल संकेत।",
    youtubeId: "UJHjwQ7yclM",
    youtubeTitle: "welcome (reply to thanks) — ISLRTC",
    keywords: ["welcome", "you are welcome", "स्वागत"],
    verifiedPhraseMatch: true,
    relatedIds: ["isl-thank-you"],
  },
  {
    id: "isl-polite-phrases",
    category: "everyday",
    nameEn: "Polite Useful Phrases (Module 1.3)",
    nameHi: "विनम्र उपयोगी वाक्यांश (मॉड्यूल १.३)",
    meaningEn: "Everyday polite requests and courteous ISL expressions",
    meaningHi: "दैनिक जीवन के विनम्र और उपयोगी आईएसएल वाक्यांश",
    explanationEn:
      "ISLRTC module demonstrating polite conversational phrases with natural facial expressions.",
    explanationHi:
      "दैनिक बातचीत में प्रयुक्त विनम्र और उपयोगी वाक्यांशों का आधिकारिक आईएसएल पाठ।",
    youtubeId: "neE5Fg4FVtA",
    youtubeTitle: "Module 1.3 Some polite useful phrases — ISLRTC",
    keywords: ["polite", "phrases", "manners", "please", "thank you", "विनम्र", "वाक्यांश"],
    relatedIds: ["isl-please", "isl-thank-you", "isl-manners"],
  },
  {
    id: "isl-manners",
    category: "everyday",
    nameEn: "Manners and Etiquettes (Module 1.1)",
    nameHi: "शिष्टाचार और आचरण (मॉड्यूल १.१)",
    meaningEn: "Deaf culture etiquette and respectful communication in ISL",
    meaningHi: "बधिर समुदाय के संवाद शिष्टाचार और सम्मानजनक व्यवहार",
    explanationEn:
      "Explains attention-getting, eye contact, and respectful communication etiquette when interacting in ISL.",
    explanationHi:
      "आईएसएल संवाद में ध्यान आकर्षित करने, दृष्टि संपर्क और शिष्टाचार के महत्वपूर्ण नियम।",
    youtubeId: "n42ohSmbAFI",
    youtubeTitle: "Module 1.1 Manners and etiquettes — ISLRTC",
    keywords: ["manners", "etiquette", "deaf culture", "शिष्टाचार"],
    relatedIds: ["isl-polite-phrases", "isl-greetings-module"],
  },

  // 5. Family and relationships
  {
    id: "isl-family",
    category: "family",
    nameEn: "Family",
    nameHi: "परिवार",
    meaningEn: "Family",
    meaningHi: "परिवार",
    explanationEn:
      "Verified ISLRTC dictionary sign for 'Family'.",
    explanationHi:
      "'परिवार' शब्द के लिए मानक आईएसएलआरटीसी संकेत।",
    youtubeId: "NNG5Id-ozfw",
    youtubeTitle: "Family — ISLRTC",
    keywords: ["family", "home", "relatives", "परिवार", "घर"],
    relatedIds: ["isl-mother", "isl-father", "isl-people-relations"],
  },
  {
    id: "isl-mother",
    category: "family",
    nameEn: "Mother",
    nameHi: "माँ / माता",
    meaningEn: "Mother",
    meaningHi: "माता / माँ",
    explanationEn:
      "Standard ISLRTC sign for 'Mother'.",
    explanationHi:
      "'माता / माँ' के लिए आधिकारिक आईएसएलआरटीसी संकेत।",
    youtubeId: "Kxj8mG2kNCc",
    youtubeTitle: "mother — ISLRTC",
    keywords: ["mother", "mom", "ma", "माँ", "माता", "मम्मी"],
    relatedIds: ["isl-father", "isl-family", "isl-people-relations"],
  },
  {
    id: "isl-father",
    category: "family",
    nameEn: "Father",
    nameHi: "पिता / पापा",
    meaningEn: "Father",
    meaningHi: "पिता",
    explanationEn:
      "Standard ISLRTC sign for 'Father'.",
    explanationHi:
      "'पिता / पापा' के लिए आधिकारिक आईएसएलआरटीसी संकेत।",
    youtubeId: "iFW5Yv8aqcw",
    youtubeTitle: "Father — ISLRTC",
    keywords: ["father", "dad", "papa", "पिता", "पापा", "बाबूजी"],
    relatedIds: ["isl-mother", "isl-family", "isl-people-relations"],
  },
  {
    id: "isl-people-relations",
    category: "family",
    nameEn: "People and Relations (Module 3.1)",
    nameHi: "लोग और पारिवारिक रिश्ते (मॉड्यूल ३.१)",
    meaningEn: "Family members, friends, and social relationships in ISL",
    meaningHi: "परिवार के सदस्य, मित्र और सामाजिक संबंधों के संकेत",
    explanationEn:
      "Comprehensive ISLRTC lesson covering brother, sister, parents, grandparents, friends, and relatives.",
    explanationHi:
      "भाई, बहन, माता-पिता, दादा-दादी और मित्रों आदि के पारिवारिक संकेतों का संपूर्ण प्रशिक्षण।",
    youtubeId: "pBTPi7fG0Gs",
    youtubeTitle: "Module 3.1 People and relations — ISLRTC",
    keywords: ["relations", "brother", "sister", "friend", "people", "रिश्ते", "भाई", "बहन", "दोस्त"],
    relatedIds: ["isl-family", "isl-mother", "isl-father"],
  },

  // 6. Food and daily activities
  {
    id: "isl-food-items",
    category: "food",
    nameEn: "Food Items in ISL (Module 3.2)",
    nameHi: "भोजन और खाद्य वस्तुएँ (मॉड्यूल ३.२)",
    meaningEn: "Common Indian meals, drinks, and everyday food signs",
    meaningHi: "दैनिक भोजन, पेय पदार्थ और आम खाद्य वस्तुओं के आईएसएल संकेत",
    explanationEn:
      "ISLRTC module demonstrating everyday food and drink signs relevant to Indian households and dining.",
    explanationHi:
      "भारतीय घरों और रोज़मर्रा के खान-पान से जुड़े प्रमुख खाद्य और पेय संकेतों का पाठ।",
    youtubeId: "TFLz5Antqq4",
    youtubeTitle: "Module 3.2 Food items — ISLRTC",
    keywords: ["food", "eat", "meal", "drink", "hungry", "भोजन", "खाना", "भूख", "पीना"],
    relatedIds: ["isl-daily-routine", "isl-time-calendar"],
  },
  {
    id: "isl-daily-routine",
    category: "food",
    nameEn: "Daily Routine & Everyday Items (Module 3.3)",
    nameHi: "दैनिक दिनचर्या और रोज़मर्रा की वस्तुएँ (मॉड्यूल ३.३)",
    meaningEn: "Waking up, bathing, working, sleeping, and household items",
    meaningHi: "जागना, नहाना, काम करना, सोना और घरेलू वस्तुओं के संकेत",
    explanationEn:
      "Practical everyday signs for describing daily routines and common objects around the home.",
    explanationHi:
      "दैनिक कार्यों और घर की आम वस्तुओं को बताने के लिए व्यावहारिक आईएसएल संकेत।",
    youtubeId: "RdAUR8z2mmM",
    youtubeTitle: "Module 3.3 Daily routine and everyday items — ISLRTC",
    keywords: ["daily", "routine", "activities", "sleep", "work", "bath", "दिनचर्या", "काम", "सोना"],
    relatedIds: ["isl-food-items", "isl-time-calendar"],
  },
  {
    id: "isl-time-calendar",
    category: "food",
    nameEn: "Time & Calendar Items (Module 4.3)",
    nameHi: "समय और कैलेंडर संकेत (मॉड्यूल ४.३)",
    meaningEn: "Today, tomorrow, yesterday, days of the week, and time",
    meaningHi: "आज, कल, सप्ताह के दिन और समय से जुड़े संकेत",
    explanationEn:
      "In ISL, time signs typically appear at the beginning of a sentence to establish context.",
    explanationHi:
      "आईएसएल व्याकरण में समय बताने वाले संकेत आमतौर पर वाक्य की शुरुआत में आते हैं।",
    youtubeId: "MCFEXhMbkxU",
    youtubeTitle: "Module 4.3 Time and calendar items — ISLRTC",
    keywords: ["time", "today", "tomorrow", "yesterday", "day", "calendar", "समय", "आज", "कल"],
    relatedIds: ["isl-daily-routine", "isl-numbers-basic"],
  },

  // 7. Feelings and emotions
  {
    id: "isl-happy",
    category: "feelings",
    nameEn: "Happy",
    nameHi: "खुश / प्रसन्न",
    meaningEn: "Happy / Joyful",
    meaningHi: "खुश / प्रसन्नता",
    explanationEn:
      "Verified ISLRTC sign for 'Happy', naturally paired with a bright, positive facial expression.",
    explanationHi:
      "प्रसन्न मुख-मुद्रा के साथ किया जाने वाला मानक आईएसएल 'खुश' संकेत।",
    youtubeId: "p9SdpeHMkZ0",
    youtubeTitle: "happy — ISLRTC",
    keywords: ["happy", "joy", "glad", "good", "खुश", "प्रसन्न", "आनंद"],
    relatedIds: ["isl-sad", "isl-angry", "isl-feelings-module"],
  },
  {
    id: "isl-sad",
    category: "feelings",
    nameEn: "Sad",
    nameHi: "उदास / दुःखी",
    meaningEn: "Sad / Unhappy",
    meaningHi: "उदास / दुःखी",
    explanationEn:
      "Standard ISLRTC sign for 'Sad', accompanied by lowered facial expression as a non-manual cue.",
    explanationHi:
      "चेहरे के स्वाभाविक भाव के साथ किया जाने वाला मानक 'उदास / दुःखी' संकेत।",
    youtubeId: "vzzmwuU-sMg",
    youtubeTitle: "sad — ISLRTC",
    keywords: ["sad", "upset", "unhappy", "उदास", "दुःखी"],
    relatedIds: ["isl-happy", "isl-angry", "isl-feelings-module"],
  },
  {
    id: "isl-angry",
    category: "feelings",
    nameEn: "Angry",
    nameHi: "गुस्सा / क्रोधित",
    meaningEn: "Angry",
    meaningHi: "गुस्सा / क्रोध",
    explanationEn:
      "Verified ISLRTC sign for 'Angry' showing expressive facial grammar alongside hand movement.",
    explanationHi:
      "चेहरे के तीव्र भाव और हाथ की मुद्रा के साथ 'गुस्सा' व्यक्त करने का मानक संकेत।",
    youtubeId: "x5VIvDZhXNg",
    youtubeTitle: "Angry — ISLRTC",
    keywords: ["angry", "mad", "upset", "गुस्सा", "क्रोध"],
    relatedIds: ["isl-sad", "isl-happy", "isl-feelings-module"],
  },
  {
    id: "isl-feelings-module",
    category: "feelings",
    nameEn: "Likes, Dislikes, Feelings & Emotions (Module 2.3)",
    nameHi: "पसंद, नापसंद और भावनाएँ (मॉड्यूल २.३)",
    meaningEn: "Expressing emotions, preferences, and feelings in ISL",
    meaningHi: "अपनी पसंद, नापसंद और भावनाएँ व्यक्त करने के संकेत",
    explanationEn:
      "Teaches how non-manual markers (facial expression and eyebrow movement) carry emotional intensity in ISL.",
    explanationHi:
      "आईएसएल में चेहरे के भाव किस प्रकार भावनाओं की तीव्रता स्पष्ट करते हैं, इसका प्रशिक्षण।",
    youtubeId: "N88aAdNtZu4",
    youtubeTitle: "Module 2.3 Expressing likes, dislikes, feelings and emotions — ISLRTC",
    keywords: ["feelings", "emotions", "like", "dislike", "भावना", "भावनाएँ", "पसंद"],
    relatedIds: ["isl-happy", "isl-sad", "isl-angry"],
  },

  // 8. Common questions
  {
    id: "isl-what",
    category: "questions",
    nameEn: "What?",
    nameHi: "क्या?",
    meaningEn: "What (WH-question word)",
    meaningHi: "क्या (प्रश्नवाचक संकेत)",
    explanationEn:
      "In ISL, WH-question words like WHAT usually appear at the end of the question with furrowed eyebrows.",
    explanationHi:
      "आईएसएल व्याकरण में 'क्या' जैसे प्रश्नवाचक शब्द आमतौर पर वाक्य के अंत में आते हैं और भौंहें हल्की सिकुड़ी होती हैं।",
    youtubeId: "4accXsYqRnA",
    youtubeTitle: "what — ISLRTC",
    keywords: ["what", "question", "क्या"],
    relatedIds: ["isl-where", "isl-who", "isl-what-name", "isl-questions-module"],
  },
  {
    id: "isl-where",
    category: "questions",
    nameEn: "Where?",
    nameHi: "कहाँ?",
    meaningEn: "Where (location question)",
    meaningHi: "कहाँ (स्थान प्रश्न)",
    explanationEn:
      "Used at the end of a question in ISL (for example: WASHROOM WHERE?) with questioning facial expression.",
    explanationHi:
      "स्थान पूछने के लिए आईएसएल में वाक्य के अंत में प्रयुक्त (जैसे: शौचालय कहाँ?)।",
    youtubeId: "8wgrPnyzpMw",
    youtubeTitle: "where — ISLRTC",
    keywords: ["where", "location", "place", "कहाँ", "किधर"],
    relatedIds: ["isl-washroom", "isl-what", "isl-questions-module"],
  },
  {
    id: "isl-who",
    category: "questions",
    nameEn: "Who / Whom?",
    nameHi: "कौन / किसको?",
    meaningEn: "Who / Whom",
    meaningHi: "कौन / किसने",
    explanationEn:
      "Standard ISLRTC WH-question sign for asking about a person.",
    explanationHi:
      "किसी व्यक्ति के बारे में पूछने के लिए मानक आईएसएल प्रश्नवाचक संकेत।",
    youtubeId: "O8jMsqDMiRE",
    youtubeTitle: "who, whom — ISLRTC",
    keywords: ["who", "whom", "person", "कौन", "किसको"],
    relatedIds: ["isl-what", "isl-where", "isl-questions-module"],
  },
  {
    id: "isl-what-name",
    category: "questions",
    nameEn: "What is your name?",
    nameHi: "आपका नाम क्या है?",
    meaningEn: "What is your name?",
    meaningHi: "आपका नाम क्या है?",
    explanationEn:
      "Verified ISLRTC phrase demonstration showing natural ISL question structure (YOUR NAME WHAT?).",
    explanationHi:
      "सही आईएसएल प्रश्न संरचना ('आपका नाम क्या?') दर्शाने वाला सत्यापित आईएसएलआरटीसी वाक्य।",
    youtubeId: "04qLwQo-2MM",
    youtubeTitle: "What is your name — ISLRTC",
    keywords: ["what is your name", "your name", "name", "आपका नाम क्या है", "नाम"],
    verifiedPhraseMatch: true,
    relatedIds: ["isl-introduce", "isl-what"],
  },
  {
    id: "isl-ask-question",
    category: "questions",
    nameEn: "Ask / Question",
    nameHi: "पूछना / प्रश्न",
    meaningEn: "Ask / Question",
    meaningHi: "सवाल पूछना",
    explanationEn:
      "Verified ISLRTC sign for 'ask / question'.",
    explanationHi:
      "'पूछना / प्रश्न' के लिए आईएसएलआरटीसी मानक संकेत।",
    youtubeId: "Owp1cwVnCok",
    youtubeTitle: "ask, question — ISLRTC",
    keywords: ["ask", "question", "पूछना", "सवाल", "प्रश्न"],
    relatedIds: ["isl-what", "isl-where", "isl-questions-module"],
  },
  {
    id: "isl-questions-module",
    category: "questions",
    nameEn: "How to Make Simple Questions (Module 5.2)",
    nameHi: "सरल प्रश्न बनाना (मॉड्यूल ५.२)",
    meaningEn: "Yes/No and WH-question grammar in Indian Sign Language",
    meaningHi: "आईएसएल में हाँ/नहीं और प्रश्नवाचक वाक्य बनाने का व्याकरण",
    explanationEn:
      "Explains ISL question word placement and eyebrow non-manual markers for forming clear questions.",
    explanationHi:
      "आईएसएल में प्रश्न शब्दों का सही स्थान और चेहरे के भावों की भूमिका समझाने वाला पाठ।",
    youtubeId: "s812LFXz31E",
    youtubeTitle: "Module 5.2 How to make simple questions — ISLRTC",
    keywords: ["how to ask", "simple questions", "grammar", "प्रश्न कैसे पूछें"],
    relatedIds: ["isl-what", "isl-where", "isl-who"],
  },

  // 9. Emergency communication
  {
    id: "isl-emergency",
    category: "emergency",
    nameEn: "Emergency",
    nameHi: "आपातकाल",
    meaningEn: "Emergency / Urgent danger",
    meaningHi: "आपातकालीन स्थिति",
    explanationEn:
      "Verified ISLRTC sign for 'Emergency'. Use clear, urgent facial expression to communicate immediate need.",
    explanationHi:
      "तत्काल संकट या आपात स्थिति बताने के लिए आईएसएलआरटीसी का मानक संकेत।",
    youtubeId: "hnwJMWsU8tg",
    youtubeTitle: "emergency — ISLRTC",
    keywords: ["emergency", "urgent", "danger", "sos", "आपातकाल", "खतरा", "तुरंत"],
    verifiedPhraseMatch: true,
    starterVocabPhraseId: "emergency",
    relatedIds: ["isl-help", "isl-ems", "isl-hospital", "isl-police"],
  },
  {
    id: "isl-help",
    category: "emergency",
    nameEn: "Help",
    nameHi: "मदद / सहायता",
    meaningEn: "Help / Assist",
    meaningHi: "मदद / सहायता करना",
    explanationEn:
      "Verified ISLRTC sign for 'Help'. Can be directed toward yourself ('help me') or another person.",
    explanationHi:
      "'मदद' के लिए मानक आईएसएल संकेत। दिशा बदलकर 'मेरी मदद करें' या 'आपकी मदद' दर्शाया जाता है।",
    youtubeId: "0iE1wBnQ7JY",
    youtubeTitle: "help — ISLRTC",
    keywords: ["help", "help me", "need help", "assist", "मदद", "सहायता"],
    starterVocabPhraseId: "help",
    relatedIds: ["isl-additional-help", "isl-emergency", "isl-police"],
  },
  {
    id: "isl-additional-help",
    category: "emergency",
    nameEn: "Additional Help / Assistance",
    nameHi: "अतिरिक्त सहायता",
    meaningEn: "Requesting or offering additional assistance",
    meaningHi: "अतिरिक्त सहायता या सहयोग की आवश्यकता",
    explanationEn:
      "ISLRTC sign used in support and assistance contexts.",
    explanationHi:
      "सहायता और सहयोग के संदर्भ में प्रयुक्त आईएसएल संकेत।",
    youtubeId: "Pgk7goTiMz0",
    youtubeTitle: "Additional help — ISLRTC",
    keywords: ["assistance", "need assistance", "support", "सहायता", "सहयोग"],
    relatedIds: ["isl-help", "isl-emergency"],
  },
  {
    id: "isl-doctor",
    category: "emergency",
    nameEn: "Doctor",
    nameHi: "डॉक्टर / चिकित्सक",
    meaningEn: "Doctor / Physician",
    meaningHi: "डॉक्टर",
    explanationEn:
      "Standard ISLRTC dictionary sign for 'Doctor', often paired with 'HELP' or 'PAIN' in clinics.",
    explanationHi:
      "चिकित्सक या डॉक्टर को संदर्भित करने के लिए मानक आईएसएलआरटीसी संकेत।",
    youtubeId: "Igfn-ktdtoY",
    youtubeTitle: "doctor — ISLRTC",
    keywords: ["doctor", "physician", "clinic", "डॉक्टर", "चिकित्सक"],
    starterVocabPhraseId: "call_doctor",
    relatedIds: ["isl-hospital", "isl-doctor-patient", "isl-ems"],
  },
  {
    id: "isl-hospital",
    category: "emergency",
    nameEn: "Hospital",
    nameHi: "अस्पताल",
    meaningEn: "Hospital / Medical facility",
    meaningHi: "अस्पताल / चिकित्सालय",
    explanationEn:
      "Verified ISLRTC sign for 'Hospital'.",
    explanationHi:
      "'अस्पताल' के लिए आधिकारिक आईएसएलआरटीसी संकेत।",
    youtubeId: "QPwNEJn87pI",
    youtubeTitle: "hospital — ISLRTC",
    keywords: ["hospital", "medical", "clinic", "अस्पताल", "दवाखाना"],
    relatedIds: ["isl-doctor", "isl-ems", "isl-emergency"],
  },
  {
    id: "isl-police",
    category: "emergency",
    nameEn: "Police",
    nameHi: "पुलिस",
    meaningEn: "Police",
    meaningHi: "पुलिस",
    explanationEn:
      "Verified ISLRTC sign for 'Police'.",
    explanationHi:
      "'पुलिस' के लिए आधिकारिक आईएसएलआरटीसी संकेत।",
    youtubeId: "NmPpZgrECW0",
    youtubeTitle: "police — ISLRTC",
    keywords: ["police", "cop", "safety", "पुलिस", "सुरक्षा"],
    starterVocabPhraseId: "call_police",
    relatedIds: ["isl-emergency", "isl-help"],
  },
  {
    id: "isl-ems",
    category: "emergency",
    nameEn: "Emergency Medical Services",
    nameHi: "आपातकालीन चिकित्सा सेवा",
    meaningEn: "Emergency Medical Services (ambulance / urgent medical care)",
    meaningHi: "आपातकालीन चिकित्सा सेवा",
    explanationEn:
      "Verified ISLRTC term demonstration for Emergency Medical Services.",
    explanationHi:
      "आपातकालीन चिकित्सा सहायता के लिए मानक आईएसएलआरटीसी शब्द संकेत।",
    youtubeId: "gOyIdF7FRH0",
    youtubeTitle: "Emergency Medical Services — ISLRTC",
    keywords: ["ambulance", "medical services", "ems", "एम्बुलेंस", "चिकित्सा सेवा"],
    relatedIds: ["isl-emergency", "isl-hospital", "isl-doctor"],
  },
  {
    id: "isl-doctor-patient",
    category: "emergency",
    nameEn: "Doctor & Patient Conversation (Module 10.3)",
    nameHi: "डॉक्टर और मरीज़ के बीच संवाद (मॉड्यूल १०.३)",
    meaningEn: "Practical ISL dialogue for medical appointments and symptoms",
    meaningHi: "अस्पताल या क्लिनिक में डॉक्टर से बातचीत का व्यावहारिक आईएसएल संवाद",
    explanationEn:
      "Demonstrates natural ISL sentences used between a doctor and a Deaf patient.",
    explanationHi:
      "डॉक्टर और बधिर रोगी के बीच स्वाभाविक आईएसएल संवाद का उदाहरण।",
    youtubeId: "FUE2HWmUIS8",
    youtubeTitle: "Module 10.3 Conversation between doctor and patient — ISLRTC",
    keywords: ["doctor patient", "pain", "sick", "medicine", "डॉक्टर मरीज़", "दर्द", "दवा"],
    relatedIds: ["isl-doctor", "isl-hospital"],
  },
];

export const ISL_QUICK_PHRASES: ISLQuickPhraseItem[] = [
  {
    id: "qp-hello",
    textEn: "Hello",
    textHi: "नमस्ते / हेलो",
    youtubeId: "yBQA3coUjH0",
    youtubeTitle: "hello — ISLRTC",
    matchType: "exact",
    relatedSignId: "isl-hello",
  },
  {
    id: "qp-goodbye",
    textEn: "Goodbye",
    textHi: "अलविदा / फिर मिलेंगे",
    youtubeId: "O6YJgD20e2g",
    youtubeTitle: "bye, goodbye — ISLRTC",
    matchType: "exact",
    relatedSignId: "isl-goodbye",
  },
  {
    id: "qp-thank-you",
    textEn: "Thank you",
    textHi: "धन्यवाद",
    youtubeId: "wK8amEJAK1Y",
    youtubeTitle: "Thank you — ISLRTC",
    matchType: "exact",
    relatedSignId: "isl-thank-you",
  },
  {
    id: "qp-yes",
    textEn: "Yes",
    textHi: "हाँ",
    youtubeId: "LAT-u9Ww5ZU",
    youtubeTitle: "yes (sign 1) — ISLRTC",
    matchType: "exact",
    relatedSignId: "isl-yes",
  },
  {
    id: "qp-no",
    textEn: "No",
    textHi: "नहीं",
    youtubeId: "VS_ZuiQIJx0",
    youtubeTitle: "no (sign 2) — ISLRTC",
    matchType: "exact",
    relatedSignId: "isl-no",
  },
  {
    id: "qp-need-help",
    textEn: "I need help",
    textHi: "मुझे मदद चाहिए",
    youtubeId: "0iE1wBnQ7JY",
    youtubeTitle: "help — ISLRTC",
    matchType: "component",
    componentNoteEn: "Shows verified ISLRTC sign for 'Help' (directional toward self for 'help me').",
    componentNoteHi: "सत्यापित आईएसएलआरटीसी 'मदद' संकेत दिखाता है (स्वयं की ओर निर्देशित)।",
    relatedSignId: "isl-help",
  },
  {
    id: "qp-please-wait",
    textEn: "Please wait",
    textHi: "कृपया रुकिए",
    youtubeId: "M24VjuHEfgo",
    youtubeTitle: "Wait — ISLRTC",
    matchType: "component",
    componentNoteEn: "Shows verified ISLRTC sign for 'Wait'. Pair with 'Please' (available in library).",
    componentNoteHi: "सत्यापित 'रुकिए' संकेत दिखाता है। साथ में 'कृपया' संकेत भी देख सकते हैं।",
    companionSignId: "isl-please",
    relatedSignId: "isl-wait",
  },
  {
    id: "qp-dont-understand",
    textEn: "I don't understand",
    textHi: "मुझे समझ नहीं आया",
    youtubeId: "-rahbCV2Pp4",
    youtubeTitle: "Understand — ISLRTC",
    matchType: "component",
    componentNoteEn:
      "Shows verified ISLRTC sign for 'Understand'. In ISL, pair with a negative headshake or 'No/Not'.",
    componentNoteHi:
      "सत्यापित 'समझना' संकेत दिखाता है। आईएसएल में इसके साथ सिर हिलाना या 'नहीं' संकेत जोड़ा जाता है।",
    companionSignId: "isl-no",
    relatedSignId: "isl-understand-verb",
  },
  {
    id: "qp-can-you-help",
    textEn: "Can you help me?",
    textHi: "क्या आप मेरी मदद कर सकते हैं?",
    youtubeId: "0iE1wBnQ7JY",
    youtubeTitle: "help — ISLRTC",
    matchType: "component",
    componentNoteEn:
      "Shows verified ISLRTC sign for 'Help'. Use questioning eyebrows and direct the sign toward yourself.",
    componentNoteHi:
      "सत्यापित 'मदद' संकेत दिखाता है। प्रश्नवाचक भाव के साथ संकेत अपनी ओर करें।",
    companionSignId: "isl-polite-phrases",
    relatedSignId: "isl-help",
  },
  {
    id: "qp-where-washroom",
    textEn: "Where is the washroom?",
    textHi: "शौचालय कहाँ है?",
    youtubeId: "pyrA60I4x5k",
    youtubeTitle: "washroom — ISLRTC",
    matchType: "component",
    componentNoteEn:
      "Shows verified ISLRTC sign for 'Washroom'. In ISL, follow with 'Where?' at the end.",
    componentNoteHi:
      "सत्यापित 'शौचालय' संकेत दिखाता है। आईएसएल में इसके बाद 'कहाँ?' संकेत जोड़ें।",
    companionSignId: "isl-where",
    relatedSignId: "isl-washroom",
  },
  {
    id: "qp-need-assistance",
    textEn: "I need assistance",
    textHi: "मुझे सहायता चाहिए",
    youtubeId: "Pgk7goTiMz0",
    youtubeTitle: "Additional help — ISLRTC",
    matchType: "component",
    componentNoteEn: "Shows verified ISLRTC sign for 'Additional help / Assistance'.",
    componentNoteHi: "सत्यापित आईएसएलआरटीसी 'सहायता' संकेत दिखाता है।",
    companionSignId: "isl-help",
    relatedSignId: "isl-additional-help",
  },
  {
    id: "qp-please-repeat",
    textEn: "Please repeat",
    textHi: "कृपया दोहराएँ",
    youtubeId: "aO1B2sAfigI",
    youtubeTitle: "again, repeat (sign 1) — ISLRTC",
    matchType: "component",
    componentNoteEn: "Shows verified ISLRTC sign for 'Again / Repeat'. Pair with 'Please'.",
    componentNoteHi: "सत्यापित 'दोहराएँ / फिर से' संकेत दिखाता है। साथ में 'कृपया' संकेत देखें।",
    companionSignId: "isl-please",
    relatedSignId: "isl-repeat",
  },
];

// Clearly defined starter vocabulary IDs supported by the camera recognition endpoint
export const ISL_CAMERA_STARTER_VOCAB_IDS = [
  "isl-hello",
  "isl-thank-you",
  "isl-please",
  "isl-yes",
  "isl-no",
  "isl-help",
  "isl-wait",
  "isl-washroom",
  "isl-goodbye",
  "isl-repeat",
  "isl-emergency",
  "isl-doctor",
  "isl-police",
] as const;

export interface ISLTextSearchResult {
  query: string;
  exactPhraseMatches: ISLSignEntry[];
  individualSignMatches: ISLSignEntry[];
  unmatchedTokens: string[];
}

const STOP_WORDS = new Set([
  "i",
  "me",
  "my",
  "is",
  "am",
  "are",
  "the",
  "a",
  "an",
  "to",
  "for",
  "of",
  "in",
  "on",
  "can",
  "you",
  "do",
  "it",
  "this",
  "that",
  "and",
  "or",
  "है",
  "हूँ",
  "हैं",
  "को",
  "का",
  "की",
  "के",
  "में",
  "से",
  "पर",
  "और",
  "या",
  "मुझे",
  "मेरा",
  "मेरी",
  "आप",
  "क्या",
]);

export function searchISLLibraryByText(rawQuery: string): ISLTextSearchResult {
  const normalized = rawQuery
    .trim()
    .toLowerCase()
    .replace(/[?!.,।]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!normalized) {
    return {
      query: rawQuery,
      exactPhraseMatches: [],
      individualSignMatches: [],
      unmatchedTokens: [],
    };
  }

  // 1. Check verified phrase-level matches
  const exactPhraseMatches = ISL_LEARNING_LIBRARY.filter((entry) => {
    if (!entry.verifiedPhraseMatch) return false;
    const enMatch = entry.nameEn.toLowerCase() === normalized || entry.meaningEn.toLowerCase() === normalized;
    const hiMatch = entry.nameHi.toLowerCase() === normalized || entry.meaningHi.toLowerCase() === normalized;
    const kwMatch = entry.keywords.some((kw) => kw.toLowerCase() === normalized);
    return enMatch || hiMatch || kwMatch;
  });

  // 2. Match individual meaningful words/tokens against verified ISLRTC entries
  const tokens = normalized.split(" ").filter(Boolean);
  const meaningfulTokens = tokens.filter((tk) => !STOP_WORDS.has(tk));
  const searchTokens = meaningfulTokens.length > 0 ? meaningfulTokens : tokens;

  const matchedSignIds = new Set(exactPhraseMatches.map((m) => m.id));
  const individualSignMatches: ISLSignEntry[] = [];
  const unmatchedTokens: string[] = [];

  // Also check full normalized query against non-verified-phrase entries (e.g., "water", "washroom", "family")
  for (const entry of ISL_LEARNING_LIBRARY) {
    if (matchedSignIds.has(entry.id)) continue;
    if (
      entry.nameEn.toLowerCase().includes(normalized) ||
      entry.nameHi.toLowerCase().includes(normalized) ||
      entry.keywords.some((kw) => kw.toLowerCase() === normalized)
    ) {
      matchedSignIds.add(entry.id);
      individualSignMatches.push(entry);
    }
  }

  for (const token of searchTokens) {
    const foundForToken = ISL_LEARNING_LIBRARY.filter((entry) => {
      if (entry.keywords.some((kw) => kw.toLowerCase() === token || kw.toLowerCase().includes(token))) {
        return true;
      }
      if (entry.nameEn.toLowerCase().split(/\W+/).includes(token)) return true;
      if (entry.nameHi.toLowerCase().includes(token)) return true;
      return false;
    });

    if (foundForToken.length > 0) {
      for (const match of foundForToken.slice(0, 2)) {
        if (!matchedSignIds.has(match.id)) {
          matchedSignIds.add(match.id);
          individualSignMatches.push(match);
        }
      }
    } else if (
      exactPhraseMatches.length === 0 &&
      !individualSignMatches.some((m) =>
        m.keywords.some((k) => k.toLowerCase().includes(token))
      )
    ) {
      unmatchedTokens.push(token);
    }
  }

  return {
    query: rawQuery,
    exactPhraseMatches,
    individualSignMatches,
    unmatchedTokens,
  };
}
