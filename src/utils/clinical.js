import { MEDICINES, PHRASES, SYMPTOMS, UNITS } from '../data/lexicon.js';

export const MISSING = 'Not identified';
export const isMissing = (value) => !value || /^not (identified|specified)$/i.test(String(value).trim());
export const localDate = (date = new Date()) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

/** Medicines on a record. Older records stored a single flat medicine. */
export function medicinesOf(record) {
  if (Array.isArray(record?.medicines)) return record.medicines.filter((m) => !isMissing(m.name));
  if (isMissing(record?.medication)) return [];
  return [{ name: record.medication, dosage: record.dosage, frequency: record.frequency, duration: record.treatmentDuration }];
}

// ---------------------------------------------------------------------------
// Understanding dictated text
// ---------------------------------------------------------------------------

const NUMBERS = {
  one: 1,
  two: 2,
  three: 3,
  four: 4,
  five: 5,
  six: 6,
  seven: 7,
  eight: 8,
  nine: 9,
  ten: 10,
  fourteen: 14,
  fifteen: 15,
  एक: 1,
  दो: 2,
  तीन: 3,
  चार: 4,
  पांच: 5,
  पाँच: 5,
  छह: 6,
  छः: 6,
  छे: 6,
  सात: 7,
  आठ: 8,
  नौ: 9,
  दस: 10,
  पंद्रह: 15,
  ಒಂದು: 1,
  ಎರಡು: 2,
  ಮೂರು: 3,
  ನಾಲ್ಕು: 4,
  ಐದು: 5,
  ಆರು: 6,
  ಏಳು: 7,
  ಎಂಟು: 8,
  ಒಂಬತ್ತು: 9,
  ಹತ್ತು: 10,
};
const UNIT_WORDS = {
  hour: 'hours?|घंटे|घंटा|घंटों|ಗಂಟೆ',
  day: 'days?|दिनों|दिन|ದಿನ',
  week: 'weeks?|हफ्ते|हफ़्ते|हफ्ता|सप्ताह|ವಾರ',
  month: 'months?|महीने|महीना|महीनों|ತಿಂಗಳು|ತಿಂಗಳ',
};
const ANY_UNIT = Object.values(UNIT_WORDS).join('|');
const TIMES = 'times|बार|ಬಾರಿ|ಸಲ';
const NOT_LETTER_BEFORE = '(?<![\\p{L}\\p{M}])';
const NOT_LETTER_AFTER = '(?![\\p{L}\\p{M}])';
const SPAN = new RegExp(`(\\d+(?:\\s*(?:-|to|से)\\s*\\d+)?)[\\s-]*(${ANY_UNIT})`, 'iu');
const DOSE =
  /(\d+(?:\.\d+)?)\s*(milligrams?|mg|micrograms?|mcg|grams?|g|millilit(?:er|re)s?|ml|tablets?|मिलीग्राम|मिग्रा|एमजी|एमएल|मिलीलीटर|गोली|ಮಿಲಿಗ್ರಾಂ|ಮಿಗ್ರಾಂ|ಎಂಜಿ|ಎಂಎಲ್|ಮಾತ್ರೆ)(?![\p{L}\p{M}])/iu;

function normalise(raw) {
  let text = raw
    .replace(/[०-९]/g, (d) => d.charCodeAt(0) - 0x966)
    .replace(/[೦-೯]/g, (d) => d.charCodeAt(0) - 0xce6)
    .replace(/\s+/g, ' ')
    .trim();
  // Number words only become digits next to a unit, so "दो" (give) stays a word.
  const words = Object.keys(NUMBERS)
    .sort((a, b) => b.length - a.length)
    .join('|');
  const range = new RegExp(`${NOT_LETTER_BEFORE}(${words})(?=\\s+(?:to|से)\\s+(?:${words}|\\d+)\\s+(?:${ANY_UNIT}))`, 'giu');
  const single = new RegExp(`${NOT_LETTER_BEFORE}(${words})(?=[\\s-]+(?:${ANY_UNIT}|${TIMES}|tablets?|गोली|ಮಾತ್ರೆ))`, 'giu');
  text = text.replace(range, (w) => NUMBERS[w.toLowerCase()]).replace(single, (w) => NUMBERS[w.toLowerCase()]);
  text = text.replace(new RegExp(`\\ban? (?=(?:${ANY_UNIT})\\b)(?<!\\b(?:once|twice|times) an? )`, 'giu'), '1 ');
  // Medicine names in any script become their English name.
  const aliases = MEDICINES.flatMap(([name, ...others]) => others.map((alias) => [alias, name])).sort((a, b) => b[0].length - a[0].length);
  for (const [alias, name] of aliases) text = text.replace(new RegExp(`${NOT_LETTER_BEFORE}${alias}(?!\\p{M})`, 'giu'), name);
  return text;
}

function parseSpan(text) {
  const match = text.match(SPAN);
  if (!match) return MISSING;
  const unit = Object.keys(UNIT_WORDS).find((key) => new RegExp(`^(?:${UNIT_WORDS[key]})$`, 'iu').test(match[2]));
  const amount = match[1].replace(/\s*(?:-|to|से)\s*/i, '-');
  return `${amount} ${unit}${amount === '1' ? '' : 's'}`;
}

function parseDose(text) {
  const match = text.match(DOSE);
  if (!match) return MISSING;
  const unit = match[2].toLowerCase();
  if (/^(microg|mcg)/.test(unit)) return `${match[1]} mcg`;
  if (/^(millil|ml|एमएल|मिलीली|ಎಂಎಲ್)/.test(unit)) return `${match[1]} ml`;
  if (/^(tablet|गोली|ಮಾತ್ರೆ)/.test(unit)) return `${match[1]} tablet${match[1] === '1' ? '' : 's'}`;
  if (/^(g|grams?)$/.test(unit)) return `${match[1]} g`;
  return `${match[1]} mg`;
}

function parseFrequency(text) {
  const hours = text.match(/(?:every|हर|ಪ್ರತಿ)\s*(\d+)\s*(?:hours?|hourly|घंटे|ಗಂಟೆ)/i);
  if (hours) return `Every ${hours[1]} hours`;
  if (/morning and (?:night|evening)|सुबह[\s-]*(?:और\s*)?(?:शाम|रात)|ಬೆಳಿಗ್ಗೆ (?:ಮತ್ತು )?(?:ರಾತ್ರಿ|ಸಂಜೆ)/i.test(text)) return 'Morning and night';
  const times = text.match(/(\d+)\s*(?:times|बार|ಬಾರಿ|ಸಲ)/i)?.[1];
  if (times === '1' || /\bonce\b|\bOD\b/i.test(text)) return 'Once daily';
  if (times === '2' || /\btwice\b|\bBD\b/i.test(text)) return 'Twice daily';
  if (times === '3' || /\bthrice\b|\bTDS\b/i.test(text)) return 'Three times daily';
  if (times === '4' || /\bQID\b/i.test(text)) return 'Four times daily';
  if (/at (?:night|bedtime)|रात (?:को|में)|ರಾತ್ರಿ/i.test(text)) return 'At night';
  if (/as needed|when needed|\bSOS\b|ज़?रूरत|जरूरत|ಅಗತ್ಯ/i.test(text)) return 'As needed';
  if (/\bdaily\b|every day|per day|रोज|प्रतिदिन|ಪ್ರತಿದಿನ|ದಿನಾ/i.test(text)) return 'Once daily';
  return MISSING;
}

const CUES = {
  followUp:
    /\bfollow[\s-]?up\b|\breview (?=in|after|on|if)|\b(?:come|return) (?:back )?(?=in|after|if|on)|फॉलो[\s-]?अप|फालो[\s-]?अप|दोबारा|वापस आ|फिर से (?:आ|दिखा)|ಮತ್ತೆ ಬನ್ನಿ|ಮರು ?ಭೇಟಿ|ಫಾಲೋ/i,
  diagnosis: /\b(?:diagnosis|diagnosed|impression)\b|निदान|डायग्नोसिस|ರೋಗ ?ನಿರ್ಣಯ|ಡಯಾಗ್ನೋಸಿಸ್/i,
  prescribe: /\bprescri\w+\b|\bstart(?:ed)? (?=\S+(?: \S+)? \d)|\b(?:give|take) (?=\S+(?: \S+)? \d)/i,
  advice: /\badvi[sc]e[ds]?\b|\brecommend(?:ed)?\b|\b(?:take|drink) (?:rest|plenty|warm|lots)|सलाह|पिएं|पिएँ|पियें|आराम|परहेज|ಸಲಹೆ|ಕುಡಿಯ|ವಿಶ್ರಾಂತಿ/i,
};

/** Browser speech often has no punctuation, so also break at cue words and Hindi/Kannada sentence endings. */
function splitClauses(text) {
  const breakBefore =
    /\s+(?:(?:and|then|also)\s+)?(?=(?:the )?diagnos(?:is|ed)\b|impression\b|prescri\w+\b|(?:start(?:ed)?|give|take) \S+(?: \S+)? \d|advi[sc]e[ds]?\b|recommend(?:ed)?\b|follow[\s-]?up\b|review (?:in|after|on|if)\b|(?:come|return) (?:back )?(?:in|after|if|on)\b|(?:take|drink) (?:rest|plenty|warm|lots)|निदान|डायग्नोसिस|ರೋಗ ?ನಿರ್ಣಯ|ಡಯಾಗ್ನೋಸಿಸ್)/gi;
  return text
    .replace(breakBefore, '\n')
    .replace(
      /((?:diagnosis|diagnosed|निदान|डायग्नोसिस|ರೋಗ ?ನಿರ್ಣಯ)[^.;।\n]*?)\s(?=[\p{L}\p{M}-]+ \d+(?:\.\d+)? ?(?:mg|mcg|ml|milli|मिली|एमजी|ಮಿಲಿ|ಎಂಜಿ))/giu,
      '$1\n',
    )
    .replace(/(\s(?:है|हैं|लें|दें|करें|ಇದೆ|ಇಲ್ಲ|ತೆಗೆದುಕೊಳ್ಳಿ|ಪಡೆಯಿರಿ|ಮಾಡಿ))(?=\s)/g, '$1\n')
    .split(/[;।\n]+|\.(?!\d)/)
    .map((clause) =>
      clause
        .replace(/^[\s,:]+|[\s,:]+$/g, '')
        .replace(/^(?:और|ಮತ್ತು)\s+/, '')
        .replace(/\s+(?:and|then|also)$/i, ''),
    )
    .filter(Boolean);
}

const NEGATED_LIST =
  /\b(?:no|not|without|den(?:y|ies|ied))\b(?:\s+(?!(?:but|however|has|have|had|with|reports?|complains?)\b)[\w-]+){1,5}(?:(?:,\s*[\w-]+(?:\s[\w-]+)?)*,?\s+or\s+[\w-]+(?:\s[\w-]+)?)?/gi;
const NEGATIVE_CLAUSE = /नहीं|नही|ಇಲ್ಲ/;
const NOT_A_NAME = new Set(
  'the a an of and with for on tablet tablets capsule capsules syrup injection tab cap patient him her them prescribe prescribed prescribing start started give take is to also then plus continue की का को दवा गोली और ಮತ್ತು ಔಷಧಿ ಮಾತ್ರೆ'.split(
    ' ',
  ),
);
const tidy = (text) => {
  const clean = text.replace(/^[\s:,-]+|[\s,:-]+$/g, '');
  return clean ? clean[0].toUpperCase() + clean.slice(1) : MISSING;
};

function findMedicines(clause) {
  const found = [];
  const add = (name, index) => {
    if (!found.some((m) => m.index === index)) found.push({ name, index });
  };
  const known = new RegExp(`\\b(${MEDICINES.map(([name]) => name).join('|')})\\b`, 'gi');
  for (const m of clause.matchAll(known)) add(MEDICINES.find(([name]) => name.toLowerCase() === m[1].toLowerCase())[0], m.index);
  // Unknown names: a word directly before a strength, or directly after "prescribe".
  const unknown = [
    ...clause.matchAll(/([\p{L}\p{M}][\p{L}\p{M}-]+)\s+(?=\d+(?:\.\d+)?\s*(?:mg|mcg|g|ml|milli|micro|मिली|एमजी|ಮಿಲಿ|ಎಂಜಿ))/giu),
    ...clause.matchAll(/\bprescri\w+\s+(?:(?:tablet|tab|capsule|cap|syrup|a|an|the)\s+)*([a-z][a-z-]+)/gi),
  ];
  for (const m of unknown) {
    const index = m.index + m[0].indexOf(m[1]);
    if (!NOT_A_NAME.has(m[1].toLowerCase()) && !/^(?:milli|micro)/i.test(m[1])) add(tidy(m[1]), index);
  }
  found.sort((a, b) => a.index - b.index);
  return found
    .map(({ name, index }, i) => {
      // Each medicine only reads details spoken before the next medicine.
      const details = clause.slice(index, found[i + 1]?.index);
      const stopped = /\b(?:stop|discontinue|avoid|allergic to|allergy to|no|not)\s+(?:the |any |taking )?$/i.test(clause.slice(0, index));
      return stopped
        ? null
        : {
            name,
            dosage: parseDose(details),
            frequency: parseFrequency(details),
            duration: parseSpan(details.replace(/(?:every|हर|ಪ್ರತಿ)\s*\d+\s*\S+/gi, '').replace(/(?:दिन में|ದಿನಕ್ಕೆ)/g, '')),
          };
    })
    .filter(Boolean);
}

function parseFollowUp(clause) {
  const span = parseSpan(clause);
  if (/symptoms? persist|लक्षण (?:बने|रह)|ಲಕ್ಷಣ\S* ಮುಂದುವರಿ/i.test(clause)) return 'If symptoms persist';
  if (span !== MISSING) return `In ${span}`;
  return tidy(clause.replace(/^(?:advised? )?(?:follow[\s-]?up|review|come back|return)\b\s*(?:is\b)?/i, ''));
}

export function structureTranscript(raw) {
  const clauses = splitClauses(normalise(raw));
  const symptoms = [];
  const medicines = [];
  const advice = [];
  let duration = MISSING;
  let diagnosis = MISSING;
  let followUp = MISSING;

  for (const clause of clauses) {
    if (CUES.followUp.test(clause)) {
      followUp = parseFollowUp(clause);
      continue;
    }
    if (CUES.diagnosis.test(clause)) {
      const text = clause
        .replace(/^.*?(?:diagnosis|diagnosed|impression|निदान|डायग्नोसिस|ರೋಗ ?ನಿರ್ಣಯ|ಡಯಾಗ್ನೋಸಿಸ್)\s*/i, '')
        .replace(/^(?:is|as|with|of|:|है)(?=\s)\s*/i, '')
        .replace(/\s+(?:है|हैं|ಇದೆ|ಆಗಿದೆ)$/, '');
      if (text) diagnosis = toEnglish(tidy(text));
      continue;
    }
    const found = findMedicines(clause);
    if (found.length) {
      medicines.push(...found);
      continue;
    }
    if (CUES.advice.test(clause)) {
      advice.push(tidy(clause.replace(/^.*?\b(?:advi[sc]e[ds]?|recommend(?:ed)?)\b\s*(?:is\b|to\b|:)?/i, '').replace(/^सलाह (?:है )?(?:कि )?/, '')));
      continue;
    }
    const affirmed = NEGATIVE_CLAUSE.test(clause) ? '' : clause.replace(NEGATED_LIST, ' ');
    const matched = SYMPTOMS.filter(([pattern]) => pattern.test(affirmed)).map(([, name]) => name);
    for (const name of matched) if (!symptoms.includes(name)) symptoms.push(name);
    if (matched.length && duration === MISSING) duration = parseSpan(affirmed);
  }

  const symptomText = symptoms.join(', ') || MISSING;
  return {
    complaint: symptomText,
    symptoms: symptomText,
    duration,
    diagnosis,
    medicines,
    advice:
      advice
        .filter((a) => !isMissing(a))
        .map(toEnglish)
        .join('; ') || MISSING,
    followUp,
    transcript: raw.trim(),
  };
}

// ---------------------------------------------------------------------------
// Answering patients in their language
// ---------------------------------------------------------------------------

const column = (lang) => (lang === 'hi-IN' ? 1 : lang === 'kn-IN' ? 2 : 0);
const TRANSLATIONS = [...PHRASES, ...SYMPTOMS.map(([, ...names]) => names), ...MEDICINES.map((names) => names.slice(0, 3))];
const lookup = new Map(TRANSLATIONS.flatMap((row) => row.map((text) => [text.toLowerCase(), row])));
function toEnglish(text) {
  return lookup.get(text.toLowerCase())?.[0] || text;
}

/** Translate a stored value when we have a checked phrase for it; otherwise keep the clinician's own words. */
export function localise(value, lang) {
  if (isMissing(value)) return '';
  const text = String(value).trim();
  const row = lookup.get(text.toLowerCase());
  if (row) return row[column(lang)];
  if (column(lang) === 0) return text;
  const units = (n, unit) => `${n} ${UNITS[unit][column(lang) - 1]}`;
  let m;
  if ((m = text.match(/^(\d+(?:-\d+)?) (hour|day|week|month)s?$/i))) return units(m[1], m[2].toLowerCase());
  if ((m = text.match(/^(?:review )?in (\d+(?:-\d+)?) (day|week|month)s?$/i)))
    return `${units(m[1], m[2].toLowerCase())} ${lang === 'hi-IN' ? 'बाद' : 'ನಂತರ'}`;
  if ((m = text.match(/^every (\d+) hours$/i))) return lang === 'hi-IN' ? `हर ${m[1]} घंटे में` : `ಪ್ರತಿ ${m[1]} ಗಂಟೆಗೊಮ್ಮೆ`;
  if ((m = text.match(/^(\d+(?:\.\d+)?) mg$/i))) return `${m[1]} ${lang === 'hi-IN' ? 'मिलीग्राम' : 'ಮಿಲಿಗ್ರಾಂ'}`;
  const parts = text.split(', ');
  if (parts.length > 1 && parts.every((part) => lookup.has(part.toLowerCase()))) return parts.map((part) => localise(part, lang)).join(', ');
  return text;
}

const sentence = (text) => text.replace(/[.।\s]+$/, '');
export function spokenDate(iso, lang) {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(`${lang}-u-nu-latn`, { day: 'numeric', month: 'long', year: 'numeric' });
}

const REPLIES = {
  'en-IN': {
    forDuration: (d) => `for ${d}`,
    medicines: (date, list) => `Your prescription from ${date} lists ${list}. Please follow the instructions confirmed by your doctor.`,
    noMedicines: 'I could not find a medicine in your saved records.',
    noDuration: (names) => `Your record does not say how long to take ${names}. Please check with your doctor.`,
    visit: (date, reason) => `Your last consultation was on ${date}${reason ? `, for ${reason.toLowerCase()}` : ''}.`,
    noVisit: 'I could not find a consultation in your saved records.',
    lab: (date, result) => `Your latest lab report is from ${date}. ${result}.`,
    noLab: 'I could not find a lab test in your saved records.',
    diagnosis: (date, d) => `On ${date}, the doctor recorded: ${d}.`,
    noDiagnosis: 'Your latest consultation does not have a diagnosis recorded.',
    advice: (date, a) => `On ${date}, your doctor advised: ${a.toLowerCase()}.`,
    noAdvice: 'Your latest consultation does not have any advice recorded.',
    followUp: (f) => `Follow up ${f}.`,
    noFollowUp: 'Your latest consultation does not have a follow-up recorded.',
    history: (n, list) => `You have ${n} saved record${n === 1 ? '' : 's'}. ${list}.`,
    noHistory: 'There are no saved records for you yet.',
    help: 'I can tell you about your medicines, your last visit, lab tests, your diagnosis, or what the doctor advised. Please ask about one of those.',
  },
  'hi-IN': {
    forDuration: (d) => `${d} तक`,
    medicines: (date, list) => `${date} के पर्चे में आपकी दवा है: ${list}। कृपया अपने डॉक्टर के बताए निर्देशों का पालन करें।`,
    noMedicines: 'आपके रिकॉर्ड में कोई दवा नहीं मिली।',
    noDuration: (names) => `आपके रिकॉर्ड में नहीं लिखा है कि ${names} कितने दिन लेनी है। कृपया अपने डॉक्टर से पूछें।`,
    visit: (date, reason) => `आपका पिछला परामर्श ${date} को हुआ था।${reason ? ` कारण: ${reason}।` : ''}`,
    noVisit: 'आपके रिकॉर्ड में कोई परामर्श नहीं मिला।',
    lab: (date, result) => `आपकी सबसे नई लैब रिपोर्ट ${date} की है। ${result}।`,
    noLab: 'आपके रिकॉर्ड में कोई लैब जांच नहीं मिली।',
    diagnosis: (date, d) => `${date} को डॉक्टर ने यह निदान लिखा था: ${d}।`,
    noDiagnosis: 'आपके पिछले परामर्श में कोई निदान दर्ज नहीं है।',
    advice: (date, a) => `${date} को डॉक्टर ने यह सलाह दी थी: ${a}।`,
    noAdvice: 'आपके पिछले परामर्श में कोई सलाह दर्ज नहीं है।',
    followUp: (f) => `दोबारा डॉक्टर को दिखाएं: ${f}।`,
    noFollowUp: 'आपके पिछले परामर्श में दोबारा दिखाने का समय दर्ज नहीं है।',
    history: (n, list) => `आपके ${n} रिकॉर्ड सेव हैं। ${list}।`,
    noHistory: 'आपका अभी कोई रिकॉर्ड सेव नहीं है।',
    help: 'मैं आपकी दवा, पिछले परामर्श, लैब जांच, निदान या डॉक्टर की सलाह के बारे में बता सकता हूं। कृपया इनमें से कुछ पूछें।',
  },
  'kn-IN': {
    forDuration: (d) => `${d}ಗಳ ಕಾಲ`,
    medicines: (date, list) => `${date} ರ ದಾಖಲೆಯಲ್ಲಿ ನಿಮ್ಮ ಔಷಧಿ: ${list}. ದಯವಿಟ್ಟು ನಿಮ್ಮ ವೈದ್ಯರ ಸೂಚನೆಗಳನ್ನು ಪಾಲಿಸಿ.`,
    noMedicines: 'ನಿಮ್ಮ ದಾಖಲೆಗಳಲ್ಲಿ ಯಾವುದೇ ಔಷಧಿ ಕಂಡುಬಂದಿಲ್ಲ.',
    noDuration: (names) => `${names} ಎಷ್ಟು ದಿನ ತೆಗೆದುಕೊಳ್ಳಬೇಕು ಎಂದು ನಿಮ್ಮ ದಾಖಲೆಯಲ್ಲಿ ಇಲ್ಲ. ದಯವಿಟ್ಟು ನಿಮ್ಮ ವೈದ್ಯರನ್ನು ಕೇಳಿ.`,
    visit: (date, reason) => `ನಿಮ್ಮ ಕೊನೆಯ ಭೇಟಿ ${date} ರಂದು ಆಗಿತ್ತು.${reason ? ` ಕಾರಣ: ${reason}.` : ''}`,
    noVisit: 'ನಿಮ್ಮ ದಾಖಲೆಗಳಲ್ಲಿ ಯಾವುದೇ ಭೇಟಿ ಕಂಡುಬಂದಿಲ್ಲ.',
    lab: (date, result) => `ನಿಮ್ಮ ಇತ್ತೀಚಿನ ಲ್ಯಾಬ್ ವರದಿ ${date} ರದ್ದು. ${result}.`,
    noLab: 'ನಿಮ್ಮ ದಾಖಲೆಗಳಲ್ಲಿ ಯಾವುದೇ ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆ ಕಂಡುಬಂದಿಲ್ಲ.',
    diagnosis: (date, d) => `${date} ರಂದು ವೈದ್ಯರು ದಾಖಲಿಸಿದ ರೋಗನಿರ್ಣಯ: ${d}.`,
    noDiagnosis: 'ನಿಮ್ಮ ಕೊನೆಯ ಭೇಟಿಯಲ್ಲಿ ರೋಗನಿರ್ಣಯ ದಾಖಲಾಗಿಲ್ಲ.',
    advice: (date, a) => `${date} ರಂದು ವೈದ್ಯರ ಸಲಹೆ: ${a}.`,
    noAdvice: 'ನಿಮ್ಮ ಕೊನೆಯ ಭೇಟಿಯಲ್ಲಿ ಯಾವುದೇ ಸಲಹೆ ದಾಖಲಾಗಿಲ್ಲ.',
    followUp: (f) => `ಮತ್ತೆ ವೈದ್ಯರನ್ನು ಭೇಟಿ ಮಾಡಿ: ${f}.`,
    noFollowUp: 'ನಿಮ್ಮ ಕೊನೆಯ ಭೇಟಿಯಲ್ಲಿ ಮರುಭೇಟಿ ದಾಖಲಾಗಿಲ್ಲ.',
    history: (n, list) => `ನಿಮ್ಮ ${n} ದಾಖಲೆಗಳಿವೆ. ${list}.`,
    noHistory: 'ನಿಮ್ಮ ದಾಖಲೆಗಳು ಇನ್ನೂ ಇಲ್ಲ.',
    help: 'ನಿಮ್ಮ ಔಷಧಿ, ಕೊನೆಯ ಭೇಟಿ, ಲ್ಯಾಬ್ ಪರೀಕ್ಷೆ, ರೋಗನಿರ್ಣಯ ಅಥವಾ ವೈದ್ಯರ ಸಲಹೆಯ ಬಗ್ಗೆ ನಾನು ಹೇಳಬಲ್ಲೆ. ದಯವಿಟ್ಟು ಅವುಗಳಲ್ಲಿ ಒಂದನ್ನು ಕೇಳಿ.',
  },
};

const INTENTS = [
  ['lab', /\blabs?\b|(?:blood|lab|sugar|last|latest|my) tests?\b|test results?|\breports?\b|खून|ब्लड टेस्ट|लैब|टेस्ट|रिपोर्ट|ರಕ್ತ|ಲ್ಯಾಬ್|ಪರೀಕ್ಷೆ|ವರದಿ/i],
  [
    'followUp',
    /follow[\s-]?up|next (?:visit|appointment|consultation)|(?:come|go|see .*) (?:back|again)|फॉलो|दोबारा|फिर (?:से )?कब|ಮತ್ತೆ|ಮರು ?ಭೇಟಿ|ಫಾಲೋ/i,
  ],
  ['duration', /how many days|how long|कितने दिन|कब तक|ಎಷ್ಟು ದಿನ|ಎಲ್ಲಿಯವರೆಗೆ/i],
  ['medicines', /medicines?|medications?|tablets?|pills?|prescri|dos(?:e|age)|दवा|दवाई|गोली|पर्च|ಔಷಧ|ಮಾತ್ರೆ|\bdawa/i],
  [
    'visit',
    /(?:last|latest|previous|when).*(?:consultation|visit|appointment|doctor)|consultation date|(?:कब|पिछल|आखिरी).*(?:परामर्श|डॉक्टर|मिला|मिली|दिखाया|विजिट)|ಕೊನೆಯ ಭೇಟಿ|ಯಾವಾಗ/i,
  ],
  ['diagnosis', /diagnos|what.*(?:wrong|condition|illness|disease)|निदान|बीमारी|क्या हुआ|ರೋಗ|ಕಾಯಿಲೆ/i],
  ['advice', /advi[sc]e|doctor (?:tell|say|said)|told me|instructions?|सलाह|डॉक्टर ने|ಸಲಹೆ|ವೈದ್ಯರು/i],
  ['history', /history|records?|रिकॉर्ड|इतिहास|ದಾಖಲೆ|ಇತಿಹಾಸ/i],
];

/** The reply language follows the script of the question, then the chosen setting. */
export const questionLanguage = (question, lang) => (/[\u0900-\u097f]/.test(question) ? 'hi-IN' : /[\u0c80-\u0cff]/.test(question) ? 'kn-IN' : lang);

/** Which kind of question this is, or 'help' when the built-in phrases do not recognise it. */
export function intentOf(question, records = []) {
  const asked = normalise(question).toLowerCase();
  const named = records.some((r) => medicinesOf(r).some((m) => asked.includes(m.name.toLowerCase())));
  return INTENTS.find(([, pattern]) => pattern.test(question))?.[0] || (named ? 'medicines' : 'help');
}

/** A short take-home summary of one record, in the patient's language. */
export function patientSummary(record, lang = 'en-IN') {
  const parts = [answerPatientQuestion('what medicines', [record], lang), answerPatientQuestion('what did the doctor advise', [record], lang)];
  if (!isMissing(record.diagnosis)) parts.unshift(answerPatientQuestion('diagnosis', [record], lang));
  return parts.filter((part) => part !== REPLIES[lang]?.noMedicines && part !== REPLIES[lang]?.noAdvice).join(' ');
}

export function answerPatientQuestion(question, records, lang = 'en-IN') {
  const say = REPLIES[lang] || REPLIES['en-IN'];
  const text = (value) => sentence(localise(value, lang));
  const sorted = [...records].sort((a, b) => b.date.localeCompare(a.date));
  const visit = sorted.find((r) => r.type === 'Consultation');
  const asked = normalise(question).toLowerCase();
  const named = (m) => asked.includes(m.name.toLowerCase());
  const prescription = sorted.find((r) => medicinesOf(r).some(named)) || sorted.find((r) => medicinesOf(r).length);
  const meds = prescription ? medicinesOf(prescription) : [];
  const chosen = meds.some(named) ? meds.filter(named) : meds;
  const intent = intentOf(question, records);
  const plain = (value) => (lang === 'en-IN' ? text(value).toLowerCase() : text(value));
  const list = chosen
    .map((m) =>
      [
        [text(m.name), text(m.dosage)].filter(Boolean).join(' '),
        plain(m.frequency),
        isMissing(m.duration) ? '' : /^\d/.test(m.duration) ? say.forDuration(text(m.duration)) : text(m.duration),
      ]
        .filter(Boolean)
        .join(', '),
    )
    .join('; ');

  switch (intent) {
    case 'lab': {
      const lab = sorted.find((r) => r.type === 'Lab report');
      return lab ? say.lab(spokenDate(lab.date, lang), text(lab.advice)) : say.noLab;
    }
    case 'duration':
    case 'medicines':
      if (!chosen.length) return say.noMedicines;
      if (intent === 'duration' && chosen.every((m) => isMissing(m.duration))) return say.noDuration(chosen.map((m) => text(m.name)).join(', '));
      return say.medicines(spokenDate(prescription.date, lang), list);
    case 'visit':
      return visit ? say.visit(spokenDate(visit.date, lang), text(visit.complaint)) : say.noVisit;
    case 'diagnosis':
      if (!visit) return say.noVisit;
      return isMissing(visit.diagnosis) ? say.noDiagnosis : say.diagnosis(spokenDate(visit.date, lang), text(visit.diagnosis));
    case 'followUp':
      if (!visit) return say.noVisit;
      return isMissing(visit.followUp) ? say.noFollowUp : say.followUp(plain(visit.followUp));
    case 'advice': {
      if (!visit) return say.noVisit;
      const advice = isMissing(visit.advice) ? say.noAdvice : say.advice(spokenDate(visit.date, lang), text(visit.advice));
      return isMissing(visit.followUp) ? advice : `${advice} ${say.followUp(plain(visit.followUp))}`;
    }
    case 'history':
      return sorted.length
        ? say.history(sorted.length, sorted.map((r) => `${spokenDate(r.date, lang)}: ${text(r.type)}, ${text(r.complaint)}`).join('. '))
        : say.noHistory;
    default:
      return say.help;
  }
}
