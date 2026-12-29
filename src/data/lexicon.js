// Shared English / Hindi / Kannada vocabulary. Used both to understand dictated
// text and to phrase answers in the patient's language.

// [English name, Hindi, Kannada, ...other spellings heard in transcripts]
export const MEDICINES = [
  ['Paracetamol', 'पैरासिटामोल', 'ಪ್ಯಾರಸಿಟಮಾಲ್', 'पेरासिटामोल', 'पैरासिटामॉल', 'पेरासिटामॉल', 'ಪ್ಯಾರಾಸಿಟಮಾಲ್', 'ಪ್ಯಾರಸಿಟಮೋಲ್', 'ಪ್ಯಾರಾಸಿಟಮೋಲ್', 'acetaminophen'],
  ['Dolo', 'डोलो', 'ಡೋಲೋ'],
  ['Cetirizine', 'सेटिरिज़िन', 'ಸೆಟಿರಿಜಿನ್', 'सेटिरिजिन', 'सिट्रीजन', 'सिट्रिजिन', 'ಸಿಟ್ರಿಜಿನ್'],
  ['Amoxicillin', 'एमोक्सिसिलिन', 'ಅಮೋಕ್ಸಿಸಿಲಿನ್', 'अमोक्सिसिलिन'],
  ['Azithromycin', 'एज़िथ्रोमाइसिन', 'ಅಜಿಥ್ರೊಮೈಸಿನ್', 'एजिथ्रोमाइसिन', 'अजिथ्रोमाइसिन', 'ಅಜಿಥ್ರೋಮೈಸಿನ್'],
  ['Ibuprofen', 'आइबुप्रोफेन', 'ಐಬುಪ್ರೊಫೇನ್', 'इबुप्रोफेन'],
  ['Metformin', 'मेटफॉर्मिन', 'ಮೆಟ್ಫಾರ್ಮಿನ್', 'मेटफार्मिन', 'ಮೆಟ್‌ಫಾರ್ಮಿನ್'],
  ['Amlodipine', 'एम्लोडिपिन', 'ಅಮ್ಲೋಡಿಪಿನ್', 'एमलोडिपिन'],
  ['Pantoprazole', 'पैंटोप्राज़ोल', 'ಪ್ಯಾಂಟೊಪ್ರಜೋಲ್', 'पैंटोप्राजोल', 'पेंटोप्राजोल'],
  ['Omeprazole', 'ओमेप्राज़ोल', 'ಒಮೆಪ್ರಜೋಲ್', 'ओमेप्राजोल'],
  ['Telmisartan', 'टेल्मिसार्टन', 'ಟೆಲ್ಮಿಸಾರ್ಟನ್'],
  ['Atorvastatin', 'एटोरवास्टेटिन', 'ಅಟೋರ್ವಾಸ್ಟಾಟಿನ್'],
  ['Montelukast', 'मोंटेलुकास्ट', 'ಮಾಂಟೆಲುಕಾಸ್ಟ್'],
  ['Levocetirizine', 'लेवोसेटिरिज़िन', 'ಲೆವೊಸೆಟಿರಿಜಿನ್', 'लेवोसेटिरिजिन'],
  ['Diclofenac', 'डाइक्लोफेनाक', 'ಡೈಕ್ಲೋಫೆನಾಕ್'],
  ['Ondansetron', 'ओंडैनसेट्रॉन', 'ಒಂಡಾನ್ಸೆಟ್ರಾನ್'],
  ['Aspirin', 'एस्पिरिन', 'ಆಸ್ಪಿರಿನ್'],
  ['ORS', 'ओआरएस', 'ಒಆರ್‌ಎಸ್'],
];

// [pattern across all three languages, English, Hindi, Kannada]
export const SYMPTOMS = [
  [/fever|बुखार|फीवर|ಜ್ವರ/i, 'Fever', 'बुखार', 'ಜ್ವರ'],
  [
    /throat (?:pain|ache)|sore throat|pain in (?:the |his |her )?throat|गले (?:में|मे) (?:\S+ )?(?:दर्द|खराश)|गला खराब|ಗಂಟಲು ?ನೋವು|ಗಂಟಲ ನೋವು/i,
    'Throat pain',
    'गले में दर्द',
    'ಗಂಟಲು ನೋವು',
  ],
  [/head ?aches?|सिर ?दर्द|सर ?दर्द|सिर (?:में|मे) दर्द|ತಲೆ ?ನೋವು/i, 'Headache', 'सिरदर्द', 'ತಲೆನೋವು'],
  [/cough|खांसी|खाँसी|ಕೆಮ್ಮು/i, 'Cough', 'खांसी', 'ಕೆಮ್ಮು'],
  [
    /breath(?:ing)? difficult(?:y|ies)|difficulty (?:in )?breathing|short(?:ness)? of breath|breathless|सा[ंँ]स (?:लेने )?(?:में |की |फूल)(?:तकलीफ|दिक्कत|परेशानी)?|ಉಸಿರಾಟದ ತೊಂದರೆ|ಉಸಿರಾಟ/i,
    'Breathing difficulty',
    'सांस लेने में तकलीफ',
    'ಉಸಿರಾಟದ ತೊಂದರೆ',
  ],
  [/runny nose|नाक बह|ಮೂಗು ಸೋರ/i, 'Runny nose', 'नाक बहना', 'ಮೂಗು ಸೋರುವಿಕೆ'],
  [/\bcold\b(?! (?:water|drinks?|food|compress))|जुकाम|ज़ुकाम|सर्दी|ನೆಗಡಿ|ಶೀತ/i, 'Cold', 'सर्दी-जुकाम', 'ನೆಗಡಿ'],
  [/back ?(?:pain|ache)|कमर (?:में |मे )?दर्द|पीठ (?:में |मे )?दर्द|ಬೆನ್ನು ?ನೋವು/i, 'Back pain', 'कमर दर्द', 'ಬೆನ್ನು ನೋವು'],
  [/(?:stomach|abdominal) ?(?:pain|ache)|पेट (?:में |मे )?दर्द|ಹೊಟ್ಟೆ ?ನೋವು/i, 'Abdominal pain', 'पेट दर्द', 'ಹೊಟ್ಟೆ ನೋವು'],
  [/chest pain|सीने (?:में |मे )?दर्द|छाती (?:में |मे )?दर्द|ಎದೆ ?ನೋವು/i, 'Chest pain', 'सीने में दर्द', 'ಎದೆ ನೋವು'],
  [/body ?(?:pain|ache)s?|बदन दर्द|शरीर (?:में |मे )?दर्द|ಮೈ ?ಕೈ ನೋವು|ಮೈ ನೋವು/i, 'Body ache', 'बदन दर्द', 'ಮೈಕೈ ನೋವು'],
  [/vomit|उल्टी|उलटी|ವಾಂತಿ/i, 'Vomiting', 'उल्टी', 'ವಾಂತಿ'],
  [/diarrh?o?ea|loose motions?|दस्त|ಭೇದಿ|ಬೇಧಿ/i, 'Diarrhoea', 'दस्त', 'ಭೇದಿ'],
  [/dizz|giddi|चक्कर|ತಲೆ ?ಸುತ್ತು/i, 'Dizziness', 'चक्कर', 'ತಲೆಸುತ್ತು'],
  [/weakness|fatigue|tired|कमजोरी|कमज़ोरी|थकान|ಸುಸ್ತು|ಆಯಾಸ/i, 'Weakness', 'कमजोरी', 'ಸುಸ್ತು'],
];

// Phrases that can be shown in any of the three languages. Anything not listed
// here is always shown exactly as the clinician saved it.
export const PHRASES = [
  ['Viral fever', 'वायरल बुखार', 'ವೈರಲ್ ಜ್ವರ'],
  ['Acute pharyngitis', 'गले का संक्रमण (एक्यूट फैरिंजाइटिस)', 'ಗಂಟಲಿನ ಸೋಂಕು (ಅಕ್ಯೂಟ್ ಫ್ಯಾರಿಂಜೈಟಿಸ್)'],
  ['Elevated blood pressure reading', 'बढ़ा हुआ ब्लड प्रेशर', 'ಹೆಚ್ಚಿದ ರಕ್ತದೊತ್ತಡ'],
  ['Seasonal allergy symptoms', 'मौसमी एलर्जी के लक्षण', 'ಋತುಮಾನದ ಅಲರ್ಜಿ ಲಕ್ಷಣಗಳು'],
  ['Type 2 diabetes follow-up', 'टाइप 2 डायबिटीज़ की जांच', 'ಟೈಪ್ 2 ಮಧುಮೇಹದ ತಪಾಸಣೆ'],
  ['Muscle strain (demo record)', 'मांसपेशियों में खिंचाव', 'ಸ್ನಾಯು ಸೆಳೆತ'],
  ['Occasional headaches and elevated blood pressure', 'कभी-कभी सिरदर्द और बढ़ा हुआ ब्लड प्रेशर', 'ಆಗಾಗ ತಲೆನೋವು ಮತ್ತು ಹೆಚ್ಚಿದ ರಕ್ತದೊತ್ತಡ'],
  ['Routine monitoring', 'नियमित जांच', 'ನಿಯಮಿತ ತಪಾಸಣೆ'],
  ['Sneezing and itchy eyes', 'छींकें और आंखों में खुजली', 'ಸೀನು ಮತ್ತು ಕಣ್ಣುಗಳ ತುರಿಕೆ'],
  ['Diabetes monitoring', 'डायबिटीज़ की निगरानी', 'ಮಧುಮೇಹದ ಮೇಲ್ವಿಚಾರಣೆ'],
  ['Routine diabetes follow-up', 'डायबिटीज़ की नियमित जांच', 'ಮಧುಮೇಹದ ನಿಯಮಿತ ತಪಾಸಣೆ'],
  ['Lower back discomfort after lifting', 'वजन उठाने के बाद कमर में तकलीफ', 'ಭಾರ ಎತ್ತಿದ ನಂತರ ಬೆನ್ನು ನೋವು'],
  ['Reduce salt; monitor blood pressure at home', 'नमक कम करें और घर पर ब्लड प्रेशर जांचते रहें', 'ಉಪ್ಪು ಕಡಿಮೆ ಮಾಡಿ ಮತ್ತು ಮನೆಯಲ್ಲಿ ರಕ್ತದೊತ್ತಡ ಪರೀಕ್ಷಿಸಿ'],
  [
    'Fasting glucose: 104 mg/dL; within demo reference range',
    'खाली पेट ग्लूकोज़: 104 mg/dL, डेमो की सामान्य सीमा में',
    'ಉಪವಾಸದ ಗ್ಲೂಕೋಸ್: 104 mg/dL, ಡೆಮೊ ಸಾಮಾನ್ಯ ಮಿತಿಯಲ್ಲಿದೆ',
  ],
  ['HbA1c: 7.1% (demo value)', 'HbA1c: 7.1% (डेमो आंकड़ा)', 'HbA1c: 7.1% (ಡೆಮೊ ಮೌಲ್ಯ)'],
  ['Avoid known triggers', 'जिन चीज़ों से एलर्जी होती है उनसे बचें', 'ಅಲರ್ಜಿ ಉಂಟುಮಾಡುವ ವಸ್ತುಗಳಿಂದ ದೂರವಿರಿ'],
  ['Continue food and activity log', 'खाने और व्यायाम का रिकॉर्ड रखते रहें', 'ಆಹಾರ ಮತ್ತು ಚಟುವಟಿಕೆಯ ದಾಖಲೆ ಮುಂದುವರಿಸಿ'],
  ['Rest and gentle movement', 'आराम करें और हल्की गतिविधि करें', 'ವಿಶ್ರಾಂತಿ ಮತ್ತು ಲಘು ಚಲನೆ'],
  ['Warm fluids', 'गुनगुने तरल पदार्थ पिएं', 'ಬೆಚ್ಚಗಿನ ದ್ರವಗಳನ್ನು ಕುಡಿಯಿರಿ'],
  ['Warm fluids and rest', 'गुनगुने तरल पदार्थ पिएं और आराम करें', 'ಬೆಚ್ಚಗಿನ ದ್ರವಗಳನ್ನು ಕುಡಿಯಿರಿ ಮತ್ತು ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ'],
  ['Rest', 'आराम करें', 'ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ'],
  ['If symptoms persist', 'अगर लक्षण बने रहें', 'ಲಕ್ಷಣಗಳು ಮುಂದುವರಿದರೆ'],
  ['If symptoms worsen', 'अगर लक्षण बढ़ जाएं', 'ಲಕ್ಷಣಗಳು ಹೆಚ್ಚಾದರೆ'],
  ['If pain persists', 'अगर दर्द बना रहे', 'ನೋವು ಮುಂದುವರಿದರೆ'],
  ['Routine follow-up', 'नियमित जांच', 'ನಿಯಮಿತ ತಪಾಸಣೆ'],
  ['Review with clinician', 'डॉक्टर से मिलकर समीक्षा करें', 'ವೈದ್ಯರೊಂದಿಗೆ ಪರಿಶೀಲಿಸಿ'],
  ['Consultation', 'परामर्श', 'ಸಮಾಲೋಚನೆ'],
  ['Lab report', 'लैब रिपोर्ट', 'ಲ್ಯಾಬ್ ವರದಿ'],
  ['Once daily', 'दिन में एक बार', 'ದಿನಕ್ಕೆ ಒಂದು ಬಾರಿ'],
  ['Twice daily', 'दिन में दो बार', 'ದಿನಕ್ಕೆ ಎರಡು ಬಾರಿ'],
  ['Three times daily', 'दिन में तीन बार', 'ದಿನಕ್ಕೆ ಮೂರು ಬಾರಿ'],
  ['Four times daily', 'दिन में चार बार', 'ದಿನಕ್ಕೆ ನಾಲ್ಕು ಬಾರಿ'],
  ['Morning and night', 'सुबह और रात', 'ಬೆಳಿಗ್ಗೆ ಮತ್ತು ರಾತ್ರಿ'],
  ['At night', 'रात को', 'ರಾತ್ರಿ'],
  ['As needed', 'ज़रूरत पड़ने पर', 'ಅಗತ್ಯವಿದ್ದಾಗ'],
];

export const UNITS = {
  hour: ['घंटे', 'ಗಂಟೆ'],
  day: ['दिन', 'ದಿನ'],
  week: ['हफ़्ते', 'ವಾರ'],
  month: ['महीने', 'ತಿಂಗಳು'],
};

export const EXAMPLES = {
  'en-IN':
    'Patient has fever for three days and mild throat pain. The patient has no breathing difficulty. Diagnosis is acute pharyngitis. Prescribe paracetamol 650 milligrams twice daily for three days and cetirizine 10 milligrams once daily for five days. Advise warm fluids and rest and follow up if symptoms persist.',
  'hi-IN':
    'मरीज को तीन दिन से बुखार है और गले में दर्द है। सांस लेने में तकलीफ नहीं है। निदान वायरल बुखार है। पैरासिटामोल 650 मिलीग्राम दिन में दो बार तीन दिन तक लें। गुनगुना पानी पिएं और आराम करें। पांच दिन बाद फॉलो-अप के लिए आएं।',
  'kn-IN':
    'ರೋಗಿಗೆ ಮೂರು ದಿನಗಳಿಂದ ಜ್ವರ ಮತ್ತು ಗಂಟಲು ನೋವು ಇದೆ. ಉಸಿರಾಟದ ತೊಂದರೆ ಇಲ್ಲ. ರೋಗನಿರ್ಣಯ ವೈರಲ್ ಜ್ವರ. ಪ್ಯಾರಸಿಟಮಾಲ್ 650 ಮಿಲಿಗ್ರಾಂ ದಿನಕ್ಕೆ ಎರಡು ಬಾರಿ ಮೂರು ದಿನಗಳ ಕಾಲ ತೆಗೆದುಕೊಳ್ಳಿ. ಬೆಚ್ಚಗಿನ ನೀರು ಕುಡಿಯಿರಿ ಮತ್ತು ವಿಶ್ರಾಂತಿ ಪಡೆಯಿರಿ. ಐದು ದಿನಗಳ ನಂತರ ಮತ್ತೆ ಬನ್ನಿ.',
};

export const SUGGESTIONS = {
  'en-IN': ['What medicines do I need to take?', 'When was my last consultation?', 'What was my last blood test?', 'What did the doctor tell me?'],
  'hi-IN': ['मुझे कौन सी दवा लेनी है?', 'मैं आखिरी बार डॉक्टर से कब मिला था?', 'मेरी पिछली खून की जांच में क्या आया?', 'डॉक्टर ने क्या सलाह दी?'],
  'kn-IN': ['ನಾನು ಯಾವ ಔಷಧಿ ತೆಗೆದುಕೊಳ್ಳಬೇಕು?', 'ನನ್ನ ಕೊನೆಯ ಭೇಟಿ ಯಾವಾಗ?', 'ನನ್ನ ಕೊನೆಯ ರಕ್ತ ಪರೀಕ್ಷೆಯಲ್ಲಿ ಏನಿತ್ತು?', 'ವೈದ್ಯರು ಏನು ಸಲಹೆ ನೀಡಿದರು?'],
};

export const TEST_LINE = {
  'en-IN': 'Hello. Your health records are ready. What would you like to know?',
  'hi-IN': 'नमस्ते। आपके स्वास्थ्य रिकॉर्ड तैयार हैं। आप क्या जानना चाहते हैं?',
  'kn-IN': 'ನಮಸ್ಕಾರ. ನಿಮ್ಮ ಆರೋಗ್ಯ ದಾಖಲೆಗಳು ಸಿದ್ಧವಾಗಿವೆ. ನೀವು ಏನು ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಿ?',
};

// [code, name in its own script, English name]. The first three have built-in phrases and work
// without Sarvam; the rest use Sarvam Translate and Sarvam voices.
export const LANGUAGES = [
  ['en-IN', 'English', 'English'],
  ['hi-IN', 'हिन्दी', 'Hindi'],
  ['kn-IN', 'ಕನ್ನಡ', 'Kannada'],
  ['ta-IN', 'தமிழ்', 'Tamil'],
  ['te-IN', 'తెలుగు', 'Telugu'],
  ['bn-IN', 'বাংলা', 'Bengali'],
  ['mr-IN', 'मराठी', 'Marathi'],
  ['gu-IN', 'ગુજરાતી', 'Gujarati'],
  ['ml-IN', 'മലയാളം', 'Malayalam'],
  ['pa-IN', 'ਪੰਜਾਬੀ', 'Punjabi'],
  ['od-IN', 'ଓଡ଼ିଆ', 'Odia'],
];
export const BUILT_IN = ['en-IN', 'hi-IN', 'kn-IN'];
