const DIGIT_BLOCKS = [0x0966, 0x09e6, 0x0a66, 0x0ae6, 0x0be6, 0x0c66, 0x0ce6, 0x0d66];
const DIGIT_MAP = new Map();
for (const base of DIGIT_BLOCKS) {
  for (let i = 0; i < 10; i++) DIGIT_MAP.set(String.fromCodePoint(base + i), String(i));
}

const NUM_WORDS = {
  zero: 0, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9,
  ten: 10, eleven: 11, twelve: 12, thirteen: 13, fourteen: 14, fifteen: 15, sixteen: 16,
  seventeen: 17, eighteen: 18, nineteen: 19, twenty: 20, thirty: 30, forty: 40, fifty: 50,
  sixty: 60, seventy: 70, eighty: 80, ninety: 90, hundred: 100, thousand: 1000, lakh: 100000,

  शून्य: 0, एक: 1, दो: 2, तीन: 3, चार: 4, पांच: 5, पाँच: 5, छह: 6, छः: 6, सात: 7,
  आठ: 8, नौ: 9, दस: 10, ग्यारह: 11, बारह: 12, तेरह: 13, चौदह: 14, पंद्रह: 15,
  सोलह: 16, सत्रह: 17, अठारह: 18, उन्नीस: 19, बीस: 20, तीस: 30, चालीस: 40,
  पचास: 50, साठ: 60, सत्तर: 70, अस्सी: 80, नब्बे: 90, सौ: 100, हज़ार: 1000,
  हजार: 1000, लाख: 100000,

  दोन: 2, पाच: 5, सहा: 6, नऊ: 9, दहा: 10, अकरा: 11, बारा: 12, तेरा: 13, चौदा: 14,
  पंधरा: 15, सोळा: 16, सतरा: 17, अठरा: 18, एकोणीस: 19, वीस: 20, चाळीस: 40,
  पन्नास: 50, सत्तर: 70, ऐंशी: 80, नव्वद: 90, शंभर: 100,

  ಸೊನ್ನೆ: 0, ಒಂದು: 1, ಎರಡು: 2, ಮೂರು: 3, ನಾಲ್ಕು: 4, ಐದು: 5, ಆರು: 6, ಏಳು: 7,
  ಎಂಟು: 8, ಒಂಬತ್ತು: 9, ಹತ್ತು: 10, ಹನ್ನೊಂದು: 11, ಹನ್ನೆರಡು: 12, ಹದಿಮೂರು: 13,
  ಹದಿನಾಲ್ಕು: 14, ಹದಿನೈದು: 15, ಹದಿನಾರು: 16, ಹದಿನೇಳು: 17, ಹದಿನೆಂಟು: 18,
  ಹತ್ತೊಂಬತ್ತು: 19, ಇಪ್ಪತ್ತು: 20, ಮೂವತ್ತು: 30, ನಲವತ್ತು: 40, ಐವತ್ತು: 50,
  ಅರವತ್ತು: 60, ಎಪ್ಪತ್ತು: 70, ಎಂಬತ್ತು: 80, ತೊಂಬತ್ತು: 90, ನೂರು: 100,
  ಸಾವಿರ: 1000, ಲಕ್ಷ: 100000,

  பூஜ்யம்: 0, ஒன்று: 1, இரண்டு: 2, மூன்று: 3, நான்கு: 4, ஐந்து: 5, ஆறு: 6,
  ஏழு: 7, எட்டு: 8, ஒன்பது: 9, பத்து: 10, பதினொன்று: 11, பன்னிரண்டு: 12,
  பதிமூன்று: 13, பதினான்கு: 14, பதினைந்து: 15, பதினாறு: 16, பதினேழு: 17,
  பதினெட்டு: 18, பத்தொன்பது: 19, இருபது: 20, முப்பது: 30, நாற்பது: 40,
  ஐம்பது: 50, அறுபது: 60, எழுபது: 70, எண்பது: 80, தொண்ணூறு: 90,
  நூறு: 100, ஆயிரம்: 1000, லட்சம்: 100000,

  సున్నా: 0, ఒకటి: 1, రెండు: 2, మూడు: 3, నాలుగు: 4, ఐదు: 5, ఆరు: 6, ఏడు: 7,
  ఎనిమిది: 8, తొమ్మిది: 9, పది: 10, పదకొండు: 11, పన్నెండు: 12, పదమూడు: 13,
  పద్నాలుగు: 14, పదిహేను: 15, పదహారు: 16, పదిహేడు: 17, పద్దెనిమిది: 18,
  పంతొమ్మిది: 19, ఇరవై: 20, ముప్పై: 30, నలభై: 40, యాభై: 50, అరవై: 60,
  డెబ్బై: 70, ఎనభై: 80, తొంభై: 90, వంద: 100, వెయ్యి: 1000, లక్ష: 100000,

  শূন্য: 0, এক: 1, দুই: 2, তিন: 3, চার: 4, পাঁচ: 5, ছয়: 6, সাত: 7, আট: 8,
  নয়: 9, দশ: 10, এগারো: 11, বারো: 12, তেরো: 13, চৌদ্দ: 14, পনেরো: 15,
  ষোলো: 16, সতেরো: 17, আঠারো: 18, উনিশ: 19, বিশ: 20, ত্রিশ: 30, চল্লিশ: 40,
  পঞ্চাশ: 50, ষাট: 60, সত্তর: 70, আশি: 80, নব্বই: 90, একশ: 100, শত: 100,
  হাজার: 1000, লক্ষ: 100000,

  શૂન્ય: 0, એક: 1, બે: 2, ત્રણ: 3, ચાર: 4, પાંચ: 5, છ: 6, સાત: 7, આઠ: 8,
  નવ: 9, દસ: 10, અગિયાર: 11, બાર: 12, તેર: 13, ચૌદ: 14, પંદર: 15, સોળ: 16,
  સત્તર: 17, અઢાર: 18, ઓગણીસ: 19, વીસ: 20, ત્રીસ: 30, ચાલીસ: 40,
  પચાસ: 50, સાઠ: 60, સિત્તેર: 70, એંસી: 80, નેવું: 90, સો: 100,
  હજાર: 1000, લાખ: 100000,

  പൂജ്യം: 0, ഒന്ന്: 1, രണ്ട്: 2, മൂന്ന്: 3, നാല്: 4, അഞ്ച്: 5, ആറ്: 6,
  ഏഴ്: 7, എട്ട്: 8, ഒമ്പത്: 9, പത്ത്: 10, പതിനൊന്ന്: 11, പന്ത്രണ്ട്: 12,
  പതിമൂന്ന്: 13, പതിനാല്: 14, പതിനഞ്ച്: 15, പതിനാറ്: 16, പതിനേഴ്: 17,
  പതിനെട്ട്: 18, പത്തൊമ്പത്: 19, ഇരുപത്: 20, മുപ്പത്: 30, നാല്പത്: 40,
  അമ്പത്: 50, അറുപത്: 60, എഴുപത്: 70, എൺപത്: 80, തൊണ്ണൂറ്: 90,
  നൂറ്: 100, ആയിരം: 1000, ലക്ഷം: 100000,

  ਸਿਫ਼ਰ: 0, ਜ਼ੀਰੋ: 0, ਇੱਕ: 1, ਦੋ: 2, ਤਿੰਨ: 3, ਚਾਰ: 4, ਪੰਜ: 5, ਛੇ: 6,
  ਸੱਤ: 7, ਅੱਠ: 8, ਨੌਂ: 9, ਦਸ: 10, ਗਿਆਰਾਂ: 11, ਬਾਰਾਂ: 12, ਤੇਰਾਂ: 13,
  ਚੌਦਾਂ: 14, ਪੰਦਰਾਂ: 15, ਸੋਲਾਂ: 16, ਸਤਾਰਾਂ: 17, ਅਠਾਰਾਂ: 18, ਉੱਨੀ: 19,
  ਵੀਹ: 20, ਤੀਹ: 30, ਚਾਲੀ: 40, ਪੰਜਾਹ: 50, ਸੱਠ: 60, ਸੱਤਰ: 70, ਅੱਸੀ: 80,
  ਨੱਬੇ: 90, ਸੌ: 100, ਹਜ਼ਾਰ: 1000, ਲੱਖ: 100000,
};

const AND_WORDS = new Set([
  "and", "और", "आणि", "ಮತ್ತು", "மற்றும்", "మరియు", "এবং", "અને", "കൂടാതെ", "ਅਤੇ",
]);

const BILL = "(?:bill|बिल|बील|ಬಿಲ್|பில்|బిల్లు|బిల్|বিল|બિલ|ബിൽ|ਬਿੱਲ)";
const TARIFF = "(?:tariff|rate|per\\s*unit|दर|दाम|कीमत|ದರ|கட்டணம்|రేటు|ధర|দর|દર|നിരക്ക്|ਦਰ)";
const KW = "(?:kw|kilowatts?|kilo\\s*watts?|किलोवाट|किलोवॅट|ಕಿಲೋವ್ಯಾಟ್|கிலோவாட்|కిలోవాట్|কিলোওয়াট|કિલોવોટ|കിലോവാട്ട്|ਕਿਲੋਵਾਟ)";
const UNIT = "(?:units?|यूनिट|युनिट|ಯೂನಿಟ್|யூனிட்|యూనిట్|ইউনিট|યુનિટ|യൂണിറ്റ്|ਯੂਨਿਟ)";
const SUMMER = "(?:summer|गर्मी|गर्मियों|उन्हाळा|ಬೇಸಿಗೆ|கோடை|వేసవి|গ্রীষ্ম|ઉનાળો|വേനൽ|ਗਰਮੀ)";
const WINTER = "(?:winter|सर्दी|सर्दियों|हिवाळा|ಚಳಿಗಾಲ|குளிர்காலம்|చలికాలం|শীত|શિયાળો|ശൈത്യം|ਸਰਦੀ)";
const CURRENCY = "(?:rupees?|rs|₹|रुपये|रुपए|रुपया|ರೂಪಾಯಿ|ரூபாய்|రూపాయలు|রুপি|টাকা|રૂપિયા|രൂപ|ਰੁਪਏ)";
const PLACE_MARKER = "(?:in|at|city|location|में|शहर|जगह|ನಲ್ಲಿ|ಊರು|இல்|ஊர்|లో|నగరం|এ|শহর|માં|શહેર|ഇൽ|നഗരം|ਵਿੱਚ|ਸ਼ਹਿਰ)";
const NUM = "(\\d+(?:\\.\\d+)?)";

const PLACES = {
  // Hindi
  "दिल्ली": "Delhi", "नई दिल्ली": "New Delhi", "मुंबई": "Mumbai", "मुम्बई": "Mumbai",
  "बेंगलुरु": "Bengaluru", "बेंगलूरु": "Bengaluru", "बंगलौर": "Bengaluru",
  "हैदराबाद": "Hyderabad", "चेन्नई": "Chennai", "कोलकाता": "Kolkata", "कलकत्ता": "Kolkata",
  "पुणे": "Pune", "अहमदाबाद": "Ahmedabad", "जयपुर": "Jaipur", "लखनऊ": "Lucknow",
  "लखनौ": "Lucknow", "सूरत": "Surat", "कानपुर": "Kanpur", "नागपुर": "Nagpur",
  "इंदौर": "Indore", "भोपाल": "Bhopal", "पटना": "Patna", "चंडीगढ़": "Chandigarh",
  "कोच्चि": "Kochi", "कोची": "Kochi", "गुवाहाटी": "Guwahati", "विशाखापत्तनम": "Visakhapatnam",
  // Marathi
  "बेंगळुरू": "Bengaluru", "जयपूर": "Jaipur", "नागपूर": "Nagpur", "इंदूर": "Indore",
  "भोपाळ": "Bhopal", "पाटणा": "Patna", "चंडीगड": "Chandigarh", "कोची": "Kochi",
  // Kannada
  "ದೆಹಲಿ": "Delhi", "ಮುಂಬೈ": "Mumbai", "ಬೆಂಗಳೂರು": "Bengaluru", "ಹೈದರಾಬಾದ್": "Hyderabad",
  "ಚೆನ್ನೈ": "Chennai", "ಕೋಲ್ಕತ್ತಾ": "Kolkata", "ಪುಣೆ": "Pune", "ಅಹಮದಾಬಾದ್": "Ahmedabad",
  "ಜೈಪುರ": "Jaipur", "ಲಕ್ನೋ": "Lucknow", "ಸೂರತ್": "Surat", "ಕಾನ್ಪುರ": "Kanpur",
  "ನಾಗಪುರ": "Nagpur", "ಇಂದೋರ್": "Indore", "ಭೋಪಾಲ್": "Bhopal", "ಪಟ್ನಾ": "Patna",
  "ಚಂಡೀಗಢ": "Chandigarh", "ಕೊಚ್ಚಿ": "Kochi", "ಗುವಾಹಟಿ": "Guwahati",
  // Tamil
  "டெல்லி": "Delhi", "மும்பை": "Mumbai", "பெங்களூரு": "Bengaluru", "ஹைதராபாத்": "Hyderabad",
  "சென்னை": "Chennai", "கொல்கத்தா": "Kolkata", "புனே": "Pune", "அகமதாபாத்": "Ahmedabad",
  "ஜெய்ப்பூர்": "Jaipur", "லக்னோ": "Lucknow", "சூரத்": "Surat", "கான்பூர்": "Kanpur",
  "நாக்பூர்": "Nagpur", "இந்தூர்": "Indore", "போபால்": "Bhopal", "பாட்னா": "Patna",
  "சண்டிகர்": "Chandigarh", "கொச்சி": "Kochi", "குவஹாத்தி": "Guwahati",
  // Telugu
  "ఢిల్లీ": "Delhi", "ముంబై": "Mumbai", "బెంగళూరు": "Bengaluru", "హైదరాబాద్": "Hyderabad",
  "చెన్నై": "Chennai", "కోల్కతా": "Kolkata", "పుణే": "Pune", "అహ్మదాబాద్": "Ahmedabad",
  "జైపూర్": "Jaipur", "లక్నో": "Lucknow", "సూరత్": "Surat", "కాన్పూర్": "Kanpur",
  "నాగపూర్": "Nagpur", "ఇండోర్": "Indore", "భోపాల్": "Bhopal", "పట్నా": "Patna",
  "చండీగఢ్": "Chandigarh", "కొచ్చి": "Kochi", "గౌహతి": "Guwahati", "విశాఖపట్నం": "Visakhapatnam",
  // Bengali
  "দিল্লি": "Delhi", "মুম্বই": "Mumbai", "বেঙ্গালুরু": "Bengaluru", "হায়দরাবাদ": "Hyderabad",
  "চেন্নাই": "Chennai", "কলকাতা": "Kolkata", "পুণে": "Pune", "আহমেদাবাদ": "Ahmedabad",
  "জয়পুর": "Jaipur", "লখনউ": "Lucknow", "সুরাট": "Surat", "কানপুর": "Kanpur",
  "নাগপুর": "Nagpur", "ইন্দোর": "Indore", "ভোপাল": "Bhopal", "পাটনা": "Patna",
  "চণ্ডীগড়": "Chandigarh", "কোচি": "Kochi", "গুয়াহাটি": "Guwahati", "বিশাখাপত্তনম": "Visakhapatnam",
  // Gujarati
  "દિલ્હી": "Delhi", "મુંબઈ": "Mumbai", "બેંગલુરુ": "Bengaluru", "હૈદરાબાદ": "Hyderabad",
  "ચેન્નઈ": "Chennai", "કોલકાતા": "Kolkata", "પુણે": "Pune", "અમદાવાદ": "Ahmedabad",
  "જયપુર": "Jaipur", "લખનૌ": "Lucknow", "સુરત": "Surat", "કાનપુર": "Kanpur",
  "નાગપુર": "Nagpur", "ઇન્દોર": "Indore", "ભોપાલ": "Bhopal", "પટના": "Patna",
  "ચંડીગઢ": "Chandigarh", "કોચી": "Kochi", "ગુવાહાટી": "Guwahati", "વિશાખાપટ્ટનમ": "Visakhapatnam",
  // Malayalam
  "ഡൽഹി": "Delhi", "മുംബൈ": "Mumbai", "ബെംഗളൂരു": "Bengaluru", "ഹൈദരാബാദ്": "Hyderabad",
  "ചെന്നൈ": "Chennai", "കൊൽക്കത്ത": "Kolkata", "പൂനെ": "Pune", "അഹമ്മദാബാദ്": "Ahmedabad",
  "ജയ്പൂർ": "Jaipur", "ലഖ്നൗ": "Lucknow", "സൂറത്ത്": "Surat", "കാൺപൂർ": "Kanpur",
  "നാഗ്പൂർ": "Nagpur", "ഇൻഡോർ": "Indore", "ഭോപ്പാൽ": "Bhopal", "പട്ന": "Patna",
  "ചണ്ഡീഗഢ്": "Chandigarh", "കൊച്ചി": "Kochi", "ഗുവാഹത്തി": "Guwahati", "വിശാഖപട്ടണം": "Visakhapatnam",
  // Punjabi
  "ਦਿੱਲੀ": "Delhi", "ਮੁੰਬਈ": "Mumbai", "ਬੰਗਲੌਰ": "Bengaluru", "ਹੈਦਰਾਬਾਦ": "Hyderabad",
  "ਚੇਨਈ": "Chennai", "ਕੋਲਕਾਤਾ": "Kolkata", "ਪੁਣੇ": "Pune", "ਅਹਿਮਦਾਬਾਦ": "Ahmedabad",
  "ਜੈਪੁਰ": "Jaipur", "ਲਖਨਊ": "Lucknow", "ਸੂਰਤ": "Surat", "ਕਾਨਪੁਰ": "Kanpur",
  "ਨਾਗਪੁਰ": "Nagpur", "ਇੰਦੌਰ": "Indore", "ਭੋਪਾਲ": "Bhopal", "ਪਟਨਾ": "Patna",
  "ਚੰਡੀਗੜ੍ਹ": "Chandigarh", "ਕੋਚੀ": "Kochi", "ਗੁਹਾਟੀ": "Guwahati", "ਵਿਸ਼ਾਖਾਪਟਨਮ": "Visakhapatnam",
};

const PLACE_ALIASES = Object.entries(PLACES).sort((a, b) => b[0].length - a[0].length);

export const VOICE_UI = {
  "en-IN": {
    title: "Voice input", language: "Language", record: "Record", listening: "Listening…",
    try: "Try: “my monthly bill is 2500 rupees, tariff 6 rupees per unit, 3 kilowatt, Lucknow”.",
    transcript: "Transcript (edit if needed)", understood: "Understood", nothing: "nothing yet",
    apply: "Apply to the sidebar", details: "Parsed values",
    help: "Uses the browser's speech recognition. Audio may be processed by the browser vendor; avoid personal details. Always check values before applying.",
    noSpeech: "This browser has no speech recognition. Type the sentence in the transcript box instead.",
    speechFailed: "Speech recognition failed",
    fields: { size: "size", tariff: "tariff", bill: "monthly bill", season: "summer/winter bills", units: "units", place: "place" },
  },
  "hi-IN": {
    title: "आवाज़ से जानकारी", language: "भाषा", record: "रिकॉर्ड करें", listening: "सुन रहे हैं…",
    try: "ऐसे कहें: “मेरा मासिक बिल 2500 रुपये है, दर 6 रुपये प्रति यूनिट, 3 किलोवाट, लखनऊ”।",
    transcript: "ट्रांसक्रिप्ट (ज़रूरत हो तो बदलें)", understood: "समझा गया", nothing: "अभी कुछ नहीं",
    apply: "साइडबार में लागू करें", details: "पहचाने गए मान",
    help: "ब्राउज़र की आवाज़ पहचान का उपयोग होता है। ऑडियो ब्राउज़र कंपनी द्वारा प्रोसेस हो सकता है; निजी जानकारी न बोलें। लागू करने से पहले मान जाँचें।",
    noSpeech: "इस ब्राउज़र में आवाज़ पहचान उपलब्ध नहीं है। वाक्य ट्रांसक्रिप्ट बॉक्स में लिखें।",
    speechFailed: "आवाज़ पहचान नहीं हो सकी",
    fields: { size: "सिस्टम साइज़", tariff: "टैरिफ", bill: "मासिक बिल", season: "गर्मी/सर्दी बिल", units: "यूनिट", place: "जगह" },
  },
  "mr-IN": {
    title: "आवाज़ाद्वारे माहिती", language: "भाषा", record: "रेकॉर्ड करा", listening: "ऐकत आहे…",
    try: "असे म्हणा: “माझे मासिक बिल 2500 रुपये आहे, दर 6 रुपये प्रति युनिट, 3 किलोवॅट, पुणे”.",
    transcript: "ट्रान्स्क्रिप्ट (गरज असल्यास बदला)", understood: "समजले", nothing: "अजून काही नाही",
    apply: "साइडबारमध्ये लागू करा", details: "ओळखलेली मूल्ये",
    help: "ब्राउझरची वाक् ओळख वापरली जाते. ऑडिओ ब्राउझर कंपनीकडे प्रक्रिया होऊ शकतो; वैयक्तिक माहिती बोलू नका. लागू करण्यापूर्वी मूल्ये तपासा.",
    noSpeech: "या ब्राउझरमध्ये वाक् ओळख नाही. वाक्य ट्रान्स्क्रिप्ट बॉक्समध्ये लिहा.",
    speechFailed: "वाक् ओळख अयशस्वी",
    fields: { size: "सिस्टम आकार", tariff: "दर", bill: "मासिक बिल", season: "उन्हाळा/हिवाळा बिल", units: "युनिट", place: "ठिकाण" },
  },
  "kn-IN": {
    title: "ಧ್ವನಿ ಇನ್‌ಪುಟ್", language: "ಭಾಷೆ", record: "ರೆಕಾರ್ಡ್ ಮಾಡಿ", listening: "ಕೇಳುತ್ತಿದೆ…",
    try: "ಹೀಗೆ ಹೇಳಿ: “ನನ್ನ ಮಾಸಿಕ ಬಿಲ್ 2500 ರೂಪಾಯಿ, ದರ 6 ರೂಪಾಯಿ ಪ್ರತಿ ಯೂನಿಟ್, 3 ಕಿಲೋವ್ಯಾಟ್, ಬೆಂಗಳೂರು”.",
    transcript: "ಟ್ರಾನ್ಸ್‌ಕ್ರಿಪ್ಟ್ (ಅಗತ್ಯವಿದ್ದರೆ ತಿದ್ದಿ)", understood: "ಅರ್ಥವಾಯಿತು", nothing: "ಇನ್ನೂ ಏನೂ ಇಲ್ಲ",
    apply: "ಸೈಡ್‌ಬಾರ್‌ಗೆ ಅನ್ವಯಿಸಿ", details: "ಗುರುತಿಸಿದ ಮೌಲ್ಯಗಳು",
    help: "ಬ್ರೌಸರ್‌ನ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಬಳಸಲಾಗುತ್ತದೆ. ಆಡಿಯೋ ಬ್ರೌಸರ್ ಕಂಪನಿಯಿಂದ ಪ್ರಕ್ರಿಯೆಯಾಗಬಹುದು; ವೈಯಕ್ತಿಕ ಮಾಹಿತಿ ಹೇಳಬೇಡಿ. ಅನ್ವಯಿಸುವ ಮೊದಲು ಮೌಲ್ಯಗಳನ್ನು ಪರಿಶೀಲಿಸಿ.",
    noSpeech: "ಈ ಬ್ರೌಸರ್‌ನಲ್ಲಿ ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ಇಲ್ಲ. ವಾಕ್ಯವನ್ನು ಟ್ರಾನ್ಸ್‌ಕ್ರಿಪ್ಟ್ ಬಾಕ್ಸ್‌ನಲ್ಲಿ ಬರೆಯಿರಿ.",
    speechFailed: "ಧ್ವನಿ ಗುರುತಿಸುವಿಕೆ ವಿಫಲವಾಯಿತು",
    fields: { size: "ಸಿಸ್ಟಂ ಗಾತ್ರ", tariff: "ದರ", bill: "ಮಾಸಿಕ ಬಿಲ್", season: "ಬೇಸಿಗೆ/ಚಳಿಗಾಲ ಬಿಲ್", units: "ಯೂನಿಟ್", place: "ಸ್ಥಳ" },
  },
  "ta-IN": {
    title: "குரல் உள்ளீடு", language: "மொழி", record: "பதிவு செய்", listening: "கேட்கிறது…",
    try: "இப்படிச் சொல்லுங்கள்: “என் மாதாந்திர பில் 2500 ரூபாய், கட்டணம் 6 ரூபாய் ஒரு யூனிட், 3 கிலோவாட், சென்னை”.",
    transcript: "எழுத்துப்பெயர்ப்பு (தேவைப்பட்டால் திருத்துங்கள்)", understood: "புரிந்தது", nothing: "இன்னும் எதுவும் இல்லை",
    apply: "பக்கப்பட்டியில் பயன்படுத்து", details: "அடையாளம் கண்ட மதிப்புகள்",
    help: "உலாவியின் குரல் அறிதல் பயன்படுத்தப்படுகிறது. ஒலி உலாவி நிறுவனத்தால் செயலாக்கப்படலாம்; தனிப்பட்ட தகவல்களைச் சொல்ல வேண்டாம். பயன்படுத்தும் முன் மதிப்புகளைச் சரிபார்க்கவும்.",
    noSpeech: "இந்த உலாவியில் குரல் அறிதல் இல்லை. வாக்கியத்தை எழுத்துப்பெயர்ப்புப் பெட்டியில் தட்டச்சு செய்யுங்கள்.",
    speechFailed: "குரல் அறிதல் தோல்வியடைந்தது",
    fields: { size: "அமைப்பு அளவு", tariff: "கட்டணம்", bill: "மாதாந்திர பில்", season: "கோடை/குளிர் பில்", units: "யூனிட்", place: "இடம்" },
  },
  "te-IN": {
    title: "వాయిస్ ఇన్‌పుట్", language: "భాష", record: "రికార్డ్ చేయండి", listening: "వినిపిస్తోంది…",
    try: "ఇలా చెప్పండి: “నా నెలవారీ బిల్లు 2500 రూపాయలు, టారిఫ్ 6 రూపాయలు యూనిట్‌కు, 3 కిలోవాట్, హైదరాబాద్”.",
    transcript: "ట్రాన్స్‌క్రిప్ట్ (అవసరమైతే సవరించండి)", understood: "అర్థమైంది", nothing: "ఇంకా ఏమీ లేదు",
    apply: "సైడ్‌బార్‌కు వర్తించు", details: "గుర్తించిన విలువలు",
    help: "బ్రౌజర్ వాయిస్ గుర్తింపు ఉపయోగించబడుతుంది. ఆడియో బ్రౌజర్ కంపెనీ ద్వారా ప్రాసెస్ కావచ్చు; వ్యక్తిగత వివరాలు చెప్పవద్దు. వర్తించే ముందు విలువలను తనిఖీ చేయండి.",
    noSpeech: "ఈ బ్రౌజర్‌లో వాయిస్ గుర్తింపు లేదు. వాక్యాన్ని ట్రాన్స్‌క్రిప్ట్ బాక్స్‌లో టైప్ చేయండి.",
    speechFailed: "వాయిస్ గుర్తింపు విఫలమైంది",
    fields: { size: "సిస్టమ్ పరిమాణం", tariff: "టారిఫ్", bill: "నెలవారీ బిల్లు", season: "వేసవి/చలికాలం బిల్లు", units: "యూనిట్లు", place: "ప్రదేశం" },
  },
  "bn-IN": {
    title: "কণ্ঠ ইনপুট", language: "ভাষা", record: "রেকর্ড করুন", listening: "শুনছে…",
    try: "এভাবে বলুন: “আমার মাসিক বিল 2500 টাকা, রেট 6 টাকা প্রতি ইউনিট, 3 কিলোওয়াট, কলকাতা”।",
    transcript: "ট্রান্সক্রিপ্ট (প্রয়োজনে সম্পাদনা করুন)", understood: "বোঝা গেছে", nothing: "এখনও কিছু নেই",
    apply: "সাইডবারে প্রয়োগ করুন", details: "শনাক্ত করা মান",
    help: "ব্রাউজারের কণ্ঠ শনাক্তকরণ ব্যবহার করা হয়। অডিও ব্রাউজার কোম্পানি প্রক্রিয়া করতে পারে; ব্যক্তিগত তথ্য বলবেন না। প্রয়োগের আগে মান যাচাই করুন।",
    noSpeech: "এই ব্রাউজারে কণ্ঠ শনাক্তকরণ নেই। বাক্যটি ট্রান্সক্রিপ্ট বাক্সে লিখুন।",
    speechFailed: "কণ্ঠ শনাক্তকরণ ব্যর্থ হয়েছে",
    fields: { size: "সিস্টেমের আকার", tariff: "রেট", bill: "মাসিক বিল", season: "গ্রীষ্ম/শীত বিল", units: "ইউনিট", place: "স্থান" },
  },
  "gu-IN": {
    title: "અવાજ ઇનપુટ", language: "ભાષા", record: "રેકોર્ડ કરો", listening: "સાંભળી રહ્યું છે…",
    try: "આમ કહો: “મારું માસિક બિલ 2500 રૂપિયા છે, દર 6 રૂપિયા પ્રતિ યુનિટ, 3 કિલોવોટ, અમદાવાદ”.",
    transcript: "ટ્રાન્સક્રિપ્ટ (જરૂર હોય તો સુધારો)", understood: "સમજાયું", nothing: "હજી કંઈ નથી",
    apply: "સાઇડબારમાં લાગુ કરો", details: "ઓળખેલા મૂલ્યો",
    help: "બ્રાઉઝરની વાણી ઓળખ વપરાય છે. ઓડિયો બ્રાઉઝર કંપની દ્વારા પ્રોસેસ થઈ શકે છે; અંગત માહિતી ન બોલો. લાગુ કરતા પહેલા મૂલ્યો તપાસો.",
    noSpeech: "આ બ્રાઉઝરમાં વાણી ઓળખ નથી. વાક્ય ટ્રાન્સક્રિપ્ટ બોક્સમાં લખો.",
    speechFailed: "વાણી ઓળખ નિષ્ફળ ગઈ",
    fields: { size: "સિસ્ટમ સાઇઝ", tariff: "દર", bill: "માસિક બિલ", season: "ઉનાળો/શિયાળો બિલ", units: "યુનિટ", place: "જગ્યા" },
  },
  "ml-IN": {
    title: "ശബ്ദ ഇൻപുട്ട്", language: "ഭാഷ", record: "റെക്കോർഡ് ചെയ്യുക", listening: "കേൾക്കുന്നു…",
    try: "ഇങ്ങനെ പറയുക: “എന്റെ മാസവില 2500 രൂപ, നിരക്ക് 6 രൂപ ഒരു യൂണിറ്റിന്, 3 കിലോവാട്ട്, കൊച്ചി”.",
    transcript: "ട്രാൻസ്ക്രിപ്റ്റ് (ആവശ്യമെങ്കിൽ തിരുത്തുക)", understood: "മനസ്സിലായി", nothing: "ഇതുവരെ ഒന്നുമില്ല",
    apply: "സൈഡ്ബാറിൽ പ്രയോഗിക്കുക", details: "തിരിച്ചറിഞ്ഞ മൂല്യങ്ങൾ",
    help: "ബ്രൗസറിന്റെ ശബ്ദ തിരിച്ചറിയൽ ഉപയോഗിക്കുന്നു. ഓഡിയോ ബ്രൗസർ കമ്പനി പ്രോസസ്സ് ചെയ്തേക്കാം; സ്വകാര്യ വിവരങ്ങൾ പറയരുത്. പ്രയോഗിക്കുന്നതിന് മുമ്പ് മൂല്യങ്ങൾ പരിശോധിക്കുക.",
    noSpeech: "ഈ ബ്രൗസറിൽ ശബ്ദ തിരിച്ചറിയൽ ഇല്ല. വാക്യം ട്രാൻസ്ക്രിപ്റ്റ് ബോക്സിൽ എഴുതുക.",
    speechFailed: "ശബ്ദ തിരിച്ചറിയൽ പരാജയപ്പെട്ടു",
    fields: { size: "സിസ്റ്റം വലുപ്പം", tariff: "നിരക്ക്", bill: "മാസവില", season: "വേനൽ/ശൈത്യ വില", units: "യൂണിറ്റ്", place: "സ്ഥലം" },
  },
  "pa-IN": {
    title: "ਆਵਾਜ਼ ਇਨਪੁਟ", language: "ਭਾਸ਼ਾ", record: "ਰਿਕਾਰਡ ਕਰੋ", listening: "ਸੁਣ ਰਿਹਾ ਹੈ…",
    try: "ਇੰਝ ਕਹੋ: “ਮੇਰਾ ਮਹੀਨਾਵਾਰ ਬਿੱਲ 2500 ਰੁਪਏ ਹੈ, ਦਰ 6 ਰੁਪਏ ਪ੍ਰਤੀ ਯੂਨਿਟ, 3 ਕਿਲੋਵਾਟ, ਲੁਧਿਆਣਾ”।",
    transcript: "ਟ੍ਰਾਂਸਕ੍ਰਿਪਟ (ਲੋੜ ਹੋਵੇ ਤਾਂ ਬਦਲੋ)", understood: "ਸਮਝ ਲਿਆ", nothing: "ਹਾਲੇ ਕੁਝ ਨਹੀਂ",
    apply: "ਸਾਈਡਬਾਰ ਵਿੱਚ ਲਾਗੂ ਕਰੋ", details: "ਪਛਾਣੇ ਮੁੱਲ",
    help: "ਬ੍ਰਾਊਜ਼ਰ ਦੀ ਆਵਾਜ਼ ਪਛਾਣ ਵਰਤੀ ਜਾਂਦੀ ਹੈ। ਆਡੀਓ ਬ੍ਰਾਊਜ਼ਰ ਕੰਪਨੀ ਵੱਲੋਂ ਪ੍ਰੋਸੈਸ ਹੋ ਸਕਦੀ ਹੈ; ਨਿੱਜੀ ਜਾਣਕਾਰੀ ਨਾ ਬੋਲੋ। ਲਾਗੂ ਕਰਨ ਤੋਂ ਪਹਿਲਾਂ ਮੁੱਲ ਜਾਂਚੋ।",
    noSpeech: "ਇਸ ਬ੍ਰਾਊਜ਼ਰ ਵਿੱਚ ਆਵਾਜ਼ ਪਛਾਣ ਨਹੀਂ ਹੈ। ਵਾਕ ਟ੍ਰਾਂਸਕ੍ਰਿਪਟ ਬਾਕਸ ਵਿੱਚ ਲਿਖੋ।",
    speechFailed: "ਆਵਾਜ਼ ਪਛਾਣ ਅਸਫਲ ਰਹੀ",
    fields: { size: "ਸਿਸਟਮ ਸਾਈਜ਼", tariff: "ਦਰ", bill: "ਮਹੀਨਾਵਾਰ ਬਿੱਲ", season: "ਗਰਮੀ/ਸਰਦੀ ਬਿੱਲ", units: "ਯੂਨਿਟ", place: "ਥਾਂ" },
  },
};

export function voiceUi(lang) {
  return VOICE_UI[lang] || VOICE_UI["en-IN"];
}

function normalizeDigits(text) {
  return Array.from(text, (ch) => DIGIT_MAP.get(ch) ?? ch).join("");
}

function wordsToDigits(text) {
  const out = [];
  let cur = 0;
  let total = 0;
  let active = false;
  for (const raw of text.split(/\s+/)) {
    const word = raw.replace(/[.,]/g, "");
    const value = NUM_WORDS[word];
    if (value != null) {
      if (value >= 100) {
        total += Math.max(cur, 1) * value;
        cur = 0;
      } else {
        cur += value;
      }
      active = true;
    } else if (AND_WORDS.has(word) && active) {
      continue;
    } else {
      if (active) {
        out.push(String(total + cur));
        cur = 0;
        total = 0;
        active = false;
      }
      out.push(raw);
    }
  }
  if (active) out.push(String(total + cur));
  return out.join(" ");
}

function findPlace(text) {
  for (const [alias, canonical] of PLACE_ALIASES) {
    if (text.includes(alias)) return canonical;
  }
  const match = text.match(new RegExp(`(?:${PLACE_MARKER})\\s+([\\p{L}\\p{M}][\\p{L}\\p{M} .'-]{1,35})$`, "u"));
  if (!match) return null;
  return match[1].trim().replace(/\b\w/g, (c) => c.toUpperCase());
}

export function parseVoice(text, months = []) {
  const normalized = wordsToDigits(normalizeDigits(String(text || "").toLowerCase()).replace(/,/g, ""));
  const got = { bills: {}, found: [] };
  const number = NUM;

  const mSummer = normalized.match(new RegExp(`(?:${SUMMER})[^\\d]{0,25}${number}`));
  const mWinter = normalized.match(new RegExp(`(?:${WINTER})[^\\d]{0,25}${number}`));

  if (mSummer || mWinter) {
    months.forEach((month, index) => {
      const value = [2, 3, 4, 5].includes(index) ? mSummer : mWinter;
      if (value) got.bills[month] = Math.round(parseFloat(value[1]));
    });
    got.found.push("season");
  } else {
    const billMatch = normalized.match(new RegExp(`(?:${BILL})[^\\d]{0,35}${number}`));
    const amountMatch = !new RegExp(TARIFF, "i").test(normalized)
      ? normalized.match(new RegExp(`${number}\\s*${CURRENCY}`))
      : null;
    const match = billMatch || amountMatch;
    if (match) {
      months.forEach((month) => { got.bills[month] = Math.round(parseFloat(match[1])); });
      got.found.push("bill");
    }
  }

  const rateMatch = normalized.match(new RegExp(`(?:${TARIFF})[^\\d]{0,20}${number}`))
    || normalized.match(new RegExp(`${number}\\s*${CURRENCY}[^\\d]{0,12}(?:${TARIFF})`))
    || normalized.match(new RegExp(`${number}\\s*${CURRENCY}\\s*(?:per|a|/|प्रति|ಪ್ರತಿ|ஒரு|కు|প্রতি|પ્રતિ|ഒരു|ਪ੍ਰਤੀ)?\\s*${UNIT}`));
  if (rateMatch) {
    got.rate = Math.min(30, parseFloat(rateMatch[1]));
    got.found.push("tariff");
  }

  const kwMatch = normalized.match(new RegExp(`${number}\\s*${KW}`))
    || normalized.match(new RegExp(`${KW}[^\\d]{0,8}${number}`));
  if (kwMatch) {
    got.kw = Math.min(10, Math.max(1, Math.round(parseFloat(kwMatch[1]) * 2) / 2));
    got.found.push("size");
  }

  let unitMatch = normalized.match(new RegExp(`${number}\\s*${UNIT}`))
    || normalized.match(new RegExp(`${UNIT}[^\\d]{0,12}${number}`));
  if (unitMatch && kwMatch && unitMatch[1] === kwMatch[1]) unitMatch = null;
  if (unitMatch) {
    got.units = Math.round(parseFloat(unitMatch[1]));
    got.found.push("units");
  }

  const place = findPlace(normalized);
  if (place) {
    got.place = place;
    got.found.push("place");
  }

  return got;
}
