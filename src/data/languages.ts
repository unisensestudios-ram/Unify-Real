export interface LanguageOption {
  code: string; // ISO 639-1 / BCP 47 (e.g. 'en', 'es', 'fr')
  speechCode: string; // TTS / STT speech recognition language tag (e.g. 'en-US', 'es-ES')
  name: string; // English Name
  nativeName: string; // Native script
  flag: string; // Emoji flag
}

export const SUPPORTED_LANGUAGES: LanguageOption[] = [
  { code: "en", speechCode: "en-US", name: "English", nativeName: "English", flag: "🇺🇸" },
  { code: "es", speechCode: "es-ES", name: "Spanish", nativeName: "Español", flag: "🇪🇸" },
  { code: "fr", speechCode: "fr-FR", name: "French", nativeName: "Français", flag: "🇫🇷" },
  { code: "de", speechCode: "de-DE", name: "German", nativeName: "Deutsch", flag: "🇩🇪" },
  { code: "ja", speechCode: "ja-JP", name: "Japanese", nativeName: "日本語", flag: "🇯🇵" },
  { code: "hi", speechCode: "hi-IN", name: "Hindi", nativeName: "हिन्दी", flag: "🇮🇳" },
  { code: "ar", speechCode: "ar-SA", name: "Arabic", nativeName: "العربية", flag: "🇸🇦" },
  { code: "zh", speechCode: "zh-CN", name: "Chinese (Simplified)", nativeName: "中文", flag: "🇨🇳" },
  { code: "pt", speechCode: "pt-BR", name: "Portuguese", nativeName: "Português", flag: "🇧🇷" },
  { code: "it", speechCode: "it-IT", name: "Italian", nativeName: "Italiano", flag: "🇮🇹" },
  { code: "ko", speechCode: "ko-KR", name: "Korean", nativeName: "한국어", flag: "🇰🇷" },
  { code: "ru", speechCode: "ru-RU", name: "Russian", nativeName: "Русский", flag: "🇷🇺" },
  { code: "vi", speechCode: "vi-VN", name: "Vietnamese", nativeName: "Tiếng Việt", flag: "🇻🇳" },
  { code: "tl", speechCode: "fil-PH", name: "Filipino / Tagalog", nativeName: "Tagalog", flag: "🇵🇭" },
  { code: "bn", speechCode: "bn-IN", name: "Bengali", nativeName: "বাংলা", flag: "🇧🇩" },
  { code: "nl", speechCode: "nl-NL", name: "Dutch", nativeName: "Nederlands", flag: "🇳🇱" },
  { code: "tr", speechCode: "tr-TR", name: "Turkish", nativeName: "Türkçe", flag: "🇹🇷" },
  { code: "pl", speechCode: "pl-PL", name: "Polish", nativeName: "Polski", flag: "🇵🇱" },
];

export interface OfflineTranslation {
  text: string;
  pronunciation?: string;
}

// Offline translation fallback dictionary with comprehensive pronunciation guides
export const OFFLINE_DICTIONARY: Record<string, Record<string, OfflineTranslation>> = {
  "hello": {
    es: { text: "Hola", pronunciation: "OH-lah" },
    fr: { text: "Bonjour", pronunciation: "bohn-zhoor" },
    de: { text: "Hallo", pronunciation: "HAH-loh" },
    ja: { text: "こんにちは", pronunciation: "Konnichiwa (kohn-nee-chee-wah)" },
    hi: { text: "नमस्ते", pronunciation: "Namaste (nuh-muh-stay)" },
    ar: { text: "مرحبا", pronunciation: "Marhaban (mar-hah-ban)" },
    zh: { text: "你好", pronunciation: "Nǐ hǎo (nee-how)" },
    pt: { text: "Olá", pronunciation: "oh-LAH" },
    it: { text: "Ciao", pronunciation: "CHOW" },
    ko: { text: "안녕하세요", pronunciation: "Annyeonghaseyo (ahn-nyawng-hah-seh-yoh)" },
    ru: { text: "Здравствуйте", pronunciation: "Zdravstvuyte (zdrahv-stvooy-tyeh)" },
    vi: { text: "Xin chào", pronunciation: "sin chow" },
    tl: { text: "Kumusta", pronunciation: "koo-moos-TAH" },
    bn: { text: "হ্যালো", pronunciation: "Hyālō (hyaa-loh)" },
    nl: { text: "Hallo", pronunciation: "HAH-loh" },
    tr: { text: "Merhaba", pronunciation: "MARE-hah-bah" },
    pl: { text: "Cześć", pronunciation: "chehshch" },
  },
  "thank you": {
    es: { text: "Gracias", pronunciation: "GRAH-syahs" },
    fr: { text: "Merci", pronunciation: "mehr-SEE" },
    de: { text: "Danke", pronunciation: "DAHN-kuh" },
    ja: { text: "ありがとうございます", pronunciation: "Arigatō gozaimasu (ah-ree-gah-toh goh-zah-ee-mahs)" },
    hi: { text: "धन्यवाद", pronunciation: "Dhanyavaad (dhun-yuh-vaad)" },
    ar: { text: "شكرا لك", pronunciation: "Shukran lak (shook-ran lak)" },
    zh: { text: "谢谢", pronunciation: "Xièxiè (syeh-syeh)" },
    pt: { text: "Obrigado", pronunciation: "oh-bree-GAH-doo" },
    it: { text: "Grazie", pronunciation: "GRAHT-tsyeh" },
    ko: { text: "감사합니다", pronunciation: "Gamsahamnida (gahm-sah-hahm-nee-dah)" },
    ru: { text: "Спасибо", pronunciation: "Spasibo (spuh-SEE-buh)" },
    vi: { text: "Cảm ơn", pronunciation: "kahm un" },
    tl: { text: "Salamat", pronunciation: "sah-LAH-maht" },
    bn: { text: "ধন্যবাদ", pronunciation: "Dhonnobad (dhon-noh-bahd)" },
    nl: { text: "Dank je", pronunciation: "dahnk yuh" },
    tr: { text: "Teşekkürler", pronunciation: "teh-shek-kewr-ler" },
    pl: { text: "Dziękuję", pronunciation: "jen-KOO-yeh" },
  },
  "please": {
    es: { text: "Por favor", pronunciation: "por fah-VOR" },
    fr: { text: "S'il vous plaît", pronunciation: "seel voo pleh" },
    de: { text: "Bitte", pronunciation: "BIT-tuh" },
    ja: { text: "お願いします", pronunciation: "Onegaishimasu (oh-neh-gah-ee-shee-mahs)" },
    hi: { text: "कृपया", pronunciation: "Kripya (krip-yah)" },
    ar: { text: "من فضلك", pronunciation: "Min fadlak (min fad-lak)" },
    zh: { text: "请", pronunciation: "Qǐng (ching)" },
    pt: { text: "Por favor", pronunciation: "poor fah-VOR" },
    it: { text: "Per favore", pronunciation: "pair fah-VOH-reh" },
    ko: { text: "부탁합니다", pronunciation: "Butakhamnida (boo-tahk-hahm-nee-dah)" },
    ru: { text: "Пожалуйста", pronunciation: "Pozhaluysta (pah-ZHAH-loo-stuh)" },
    vi: { text: "Làm ơn", pronunciation: "lahm un" },
    tl: { text: "Pakiusap", pronunciation: "pah-kee-OO-sahp" },
    bn: { text: "দয়া করে", pronunciation: "Doya kore (doh-yah koh-reh)" },
    nl: { text: "Alsjeblieft", pronunciation: "ahs-yuh-bleeft" },
    tr: { text: "Lütfen", pronunciation: "LEWT-fen" },
    pl: { text: "Proszę", pronunciation: "PROH-sheh" },
  },
  "i need help": {
    es: { text: "Necesito ayuda", pronunciation: "neh-seh-SEE-toh ah-YOO-dah" },
    fr: { text: "J'ai besoin d'aide", pronunciation: "zhay buh-ZWAN dehd" },
    de: { text: "Ich brauche Hilfe", pronunciation: "ikh BROW-khuh HIL-fuh" },
    ja: { text: "助けが必要です", pronunciation: "Tasuke ga hitsuyō desu (tah-soo-keh gah heet-soo-yoh deh-soo)" },
    hi: { text: "मुझे मदद चाहिए", pronunciation: "Mujhe madad chahiye (moojh-hay muh-dud chah-hee-ye)" },
    ar: { text: "أحتاج إلى مساعدة", pronunciation: "Ahtaju ila musa'adah (ah-tah-joo ee-lah moo-sah-ah-dah)" },
    zh: { text: "我需要帮助", pronunciation: "Wǒ xūyào bāngzhù (waw shyoo-yow bahng-joo)" },
    pt: { text: "Preciso de ajuda", pronunciation: "preh-SEE-zoo jee ah-ZHOO-dah" },
    it: { text: "Ho bisogno di aiuto", pronunciation: "oh bee-ZOHN-yoh dee ah-YOO-toh" },
    ko: { text: "도움이 필요합니다", pronunciation: "Doumi piryohamnida (doh-oom-ee peel-yoh-hahm-nee-dah)" },
    ru: { text: "Мне нужна помощь", pronunciation: "Mne nuzhna pomoshch (mnyeh noozh-NAH POH-mushch)" },
    vi: { text: "Tôi cần giúp đỡ", pronunciation: "toy kuhn zoop duh" },
    tl: { text: "Kailangan ko ng tulong", pronunciation: "kah-ee-lah-NGAN koh nang TOO-long" },
    bn: { text: "আমার সাহায্য দরকার", pronunciation: "Amar sahajjo dorkar (ah-mar sah-haj-joh dor-kar)" },
    nl: { text: "Ik heb hulp nodig", pronunciation: "ik hehp hoolp NOH-dikh" },
    tr: { text: "Yardıma ihtiyacım var", pronunciation: "yahr-duh-mah eeh-tee-yah-jum vahr" },
    pl: { text: "Potrzebuję pomocy", pronunciation: "pot-she-BOO-yeh poh-MOH-tseh" },
  },
  "i am deaf": {
    es: { text: "Soy sordo/a. Por favor escriba las instrucciones.", pronunciation: "soy SOR-doh / SOR-dah. por fah-VOR es-KREE-bah" },
    fr: { text: "Je suis sourd(e). Veuillez écrire les instructions.", pronunciation: "zhuh swee soor(d). vuh-YAY ay-KREER" },
    de: { text: "Ich bin gehörlos. Bitte schreiben Sie Anweisungen auf.", pronunciation: "ikh bin guh-HOOR-lohs. BIT-tuh SHRY-ben zee" },
    ja: { text: "耳が聞こえません。筆談でお願いします。", pronunciation: "Mimi ga kikoemasen. Hitsudan de onegaishimasu. (mee-mee gah kee-koh-eh-mah-sen. heet-soo-dahn deh oh-neh-gah-ee-shee-mahs)" },
    hi: { text: "मैं सुन नहीं सकता। कृपया लिखकर बताएं।", pronunciation: "Main sun nahi sakta. Kripya likhkar batayein." },
    ar: { text: "أنا أصم. يرجى كتابة التعليمات.", pronunciation: "Ana asamm. Yurja kitabat al-ta'limat." },
    zh: { text: "我是听障人士。请用文字交流。", pronunciation: "Wǒ shì tīngzhàng rénshì. Qǐng yòng wénzì jiāoliú." },
    pt: { text: "Sou surdo(a). Por favor escreva as instruções.", pronunciation: "soh SOOR-doo. poor fah-VOR es-KREH-vah" },
    it: { text: "Sono sordo/a. Per favore scriva le istruzioni.", pronunciation: "SOH-noh SOR-doh. pair fah-VOH-reh SKREE-vah" },
    ko: { text: "청각 장애가 있습니다. 글씨로 적어주세요.", pronunciation: "Cheong-gak jang-aega itseumnida. Geulssiro jeog-eojuseyo." },
    ru: { text: "Я глухой. Пожалуйста, напишите инструкции.", pronunciation: "Ya glukhoy. Pozhaluysta, napishite instruktsii." },
    vi: { text: "Tôi bị điếc. Xin vui lòng viết ra.", pronunciation: "toy bee dyek. sin vwee lawng vyet zah" },
    tl: { text: "Ako ay bingi. Pakiusap isulat ang mga tagubilin.", pronunciation: "ah-KOH eye beeng-EE. pah-kee-OO-sahp ee-soo-LAHT" },
    bn: { text: "আমি বধির। দয়া করে লিখে দিন।", pronunciation: "Ami bodhir. Doya kore likhe din." },
    nl: { text: "Ik ben doof. Schrijf instructies alstublieft op.", pronunciation: "ik ben dohf. skhreyf in-STRUK-tsis" },
    tr: { text: "Ben işitme engelliyim. Lütfen yazarak anlatın.", pronunciation: "ben ee-sheet-MEH eng-el-LEE-yim" },
    pl: { text: "Jestem osobą niesłyszącą. Proszę o pisanie instrukcji.", pronunciation: "YES-tem oh-SOH-boh nyeh-swy-SHON-tseh" },
  },
  "i am in pain": {
    es: { text: "Tengo dolor. Por favor llame a un médico.", pronunciation: "TEN-goh doh-LOR. por fah-VOR YAH-meh ah oon MEH-dee-koh" },
    fr: { text: "J'ai mal. Veuillez appeler un médecin.", pronunciation: "zhay mahl. vuh-YAY ah-play un mayd-SAN" },
    de: { text: "Ich habe Schmerzen. Bitte rufen Sie einen Arzt.", pronunciation: "ikh HAH-buh SHMAIR-tsen. BIT-tuh ROO-fen zee EYE-nen ahrtst" },
    ja: { text: "痛みがあります。医師を呼んでください。", pronunciation: "Itami ga arimasu. Isha o yonde kudasai. (ee-tah-mee gah ah-ree-mahs. ee-shah oh yon-deh koo-dah-sah-ee)" },
    hi: { text: "मुझे दर्द हो रहा है। कृपया डॉक्टर को बुलाएं।", pronunciation: "Mujhe dard ho raha hai. Kripya doctor ko bulayein." },
    ar: { text: "أشعر بألم. يرجى الاتصال بالطبيب.", pronunciation: "Ash'uru bi-alam. Yurja al-ittisal bit-tabeeb." },
    zh: { text: "我很痛苦。请叫医生。", pronunciation: "Wǒ hěn tòngkǔ. Qǐng jiào yīshēng. (waw hun tong-koo. ching jow yee-shung)" },
    pt: { text: "Estou com dor. Por favor chame um médico.", pronunciation: "esh-TOH kohm dor. poor fah-VOR SHAH-mee oom MEH-jee-koo" },
    it: { text: "Ho dolore. Per favore chiami un medico.", pronunciation: "oh doh-LOH-reh. pair fah-VOH-reh KEE-ah-mee oon MEH-dee-koh" },
    ko: { text: "통증이 있습니다. 의사를 불러주세요.", pronunciation: "Tongjeung-i itseumnida. Uisareul bulleojuseyo." },
    ru: { text: "Мне больно. Пожалуйста, вызовите врача.", pronunciation: "Mne bol'no. Pozhaluysta, vyzovite vracha." },
    vi: { text: "Tôi đang bị đau. Xin vui lòng gọi bác sĩ.", pronunciation: "toy dahng bee dow. sin vwee lawng goy bahk see" },
    tl: { text: "Nasasaktan ako. Pakiusap tumawag ng doktor.", pronunciation: "nah-sah-sahk-TAHN ah-KOH. pah-kee-OO-sahp too-MAH-wahg nang dohk-TOR" },
    bn: { text: "আমার কষ্ট হচ্ছে। দয়া করে ডাক্তার ডাকুন।", pronunciation: "Amar koshto hochhe. Doya kore daktar dakun." },
    nl: { text: "Ik heb pijn. Bel alsjeblieft een dokter.", pronunciation: "ik hehp peyn. bel ahs-yuh-bleeft ayn DOK-ter" },
    tr: { text: "Ağrım var. Lütfen bir doktor çağırın.", pronunciation: "ah-ruhm vahr. LEWT-fen beer dohk-TOR chah-uh-RUN" },
    pl: { text: "Boli mnie. Proszę wezwać lekarza.", pronunciation: "BOH-lee mnyeh. PROH-sheh VEZ-vatch leh-KAH-zhah" },
  },
  "where is the bathroom": {
    es: { text: "¿Dónde está el baño?", pronunciation: "DOHN-deh es-TAH el BAHN-yoh" },
    fr: { text: "Où sont les toilettes ?", pronunciation: "oo sohn lay twah-LET" },
    de: { text: "Wo ist die Toilette?", pronunciation: "voh ist dee twah-LET-tuh" },
    ja: { text: "トイレはどこですか？", pronunciation: "Toire wa doko desu ka? (toy-reh wah doh-koh deh-soo kah)" },
    hi: { text: "शौचालय कहाँ है?", pronunciation: "Shauchalay kahan hai? (show-chah-lay kuh-hahn hai)" },
    ar: { text: "أين الحمام؟", pronunciation: "Ayna al-hammam? (eye-nah al-hahm-mahm)" },
    zh: { text: "洗手间在哪里？", pronunciation: "Xǐshǒujiān zài nǎlǐ? (shee-show-jyen zye nah-lee)" },
    pt: { text: "Onde fica o banheiro?", pronunciation: "OHN-jee FEE-kah oo bahn-YAY-roo" },
    it: { text: "Dov'è il bagno?", pronunciation: "doh-VEH eel BAHN-yoh" },
    ko: { text: "화장실이 어디인가요?", pronunciation: "Hwajangshil-i eodi-ingayo? (hwah-jahng-sheel-ee uh-dee-eeng-gah-yoh)" },
    ru: { text: "Где находится туалет?", pronunciation: "Gde nakhoditsya tualet? (gdeh nuh-KHO-deet-syuh too-ah-LYET)" },
    vi: { text: "Nhà vệ sinh ở đâu?", pronunciation: "nyah vay sin uh dow" },
    tl: { text: "Nasaan ang banyo?", pronunciation: "NAH-sah-ahn ahng BAHN-yoh" },
    bn: { text: "বাথরুম কোথায়?", pronunciation: "Bathroom kothay? (baath-room koh-thye)" },
    nl: { text: "Waar is het toilet?", pronunciation: "vahr is het twah-LET" },
    tr: { text: "Tuvalet nerede?", pronunciation: "too-vah-LET neh-reh-DEH" },
    pl: { text: "Gdzie jest toaleta?", pronunciation: "gdjeh yest toh-ah-LEH-tah" },
  },
  "how much does this cost": {
    es: { text: "¿Cuánto cuesta esto?", pronunciation: "KWAHN-toh KWEHS-tah EHS-toh" },
    fr: { text: "Combien ça coûte ?", pronunciation: "kohm-BYAN sah koot" },
    de: { text: "Wie viel kostet das?", pronunciation: "vee feel KOS-tet dahs" },
    ja: { text: "これはいくらですか？", pronunciation: "Kore wa ikura desu ka? (koh-reh wah ee-koo-rah deh-soo kah)" },
    hi: { text: "इसकी कीमत कितनी है?", pronunciation: "Iski keemat kitni hai? (is-kee kee-mut kit-nee hai)" },
    ar: { text: "كم تكلفة هذا؟", pronunciation: "Kam taklufat hadha? (kam tak-loo-fat hah-dhah)" },
    zh: { text: "这个多少钱？", pronunciation: "Zhège duōshǎo qián? (jay-guh dwoh-shaow chyen)" },
    pt: { text: "Quanto custa isto?", pronunciation: "KWAHN-too KOOS-tah EESH-too" },
    it: { text: "Quanto costa questo?", pronunciation: "KWAHN-toh KOHS-tah KWEHS-toh" },
    ko: { text: "얼마인가요?", pronunciation: "Eolma-ingayo? (uhl-mah-eeng-gah-yoh)" },
    ru: { text: "Сколько это стоит?", pronunciation: "Skol'ko eto stoit? (SKOHL-kuh EH-tuh STOH-eet)" },
    vi: { text: "Cái này giá bao nhiêu?", pronunciation: "kye nye zah bow nyew" },
    tl: { text: "Magkano ito?", pronunciation: "mahg-KAH-noh EE-toh" },
    bn: { text: "এটার দাম কত?", pronunciation: "Etar daam koto? (eh-tar dahm koh-toh)" },
    nl: { text: "Hoeveel kost dit?", pronunciation: "HOO-veyl kost dit" },
    tr: { text: "Bunun fiyatı ne kadar?", pronunciation: "boo-NOON fee-yah-TUH neh kah-DAR" },
    pl: { text: "Ile to kosztuje?", pronunciation: "EE-leh toh kosh-TOO-yeh" },
  },
};

export function getOfflineTranslation(
  text: string,
  targetLangCode: string
): OfflineTranslation | null {
  const clean = text.toLowerCase().replace(/[^a-z0-9\s]/g, "").trim();
  if (OFFLINE_DICTIONARY[clean] && OFFLINE_DICTIONARY[clean][targetLangCode]) {
    const item = OFFLINE_DICTIONARY[clean][targetLangCode];
    if (typeof item === "string") {
      return { text: item, pronunciation: "" };
    }
    return item;
  }
  return null;
}
