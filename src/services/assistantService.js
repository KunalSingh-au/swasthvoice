import { BUILT_IN, LANGUAGES } from '../data/lexicon';
import { answerPatientQuestion, intentOf, patientSummary, questionLanguage, structureTranscript } from '../utils/clinical';
import { detectLanguage, structureWithSarvam, translateWithSarvam } from './sarvamService';

const SUPPORTED = LANGUAGES.map(([code]) => code);

/** The consultation draft: Sarvam-105B when available, otherwise the built-in rules. */
export async function organizeConsultation(transcript, sarvam) {
  if (sarvam) {
    try {
      return { draft: { ...(await structureWithSarvam(transcript)), transcript: transcript.trim() }, by: 'Sarvam-105B' };
    } catch (error) {
      return {
        draft: structureTranscript(transcript),
        by: 'built-in rules',
        warning: `${error.message} The built-in rules filled in the draft instead.`,
      };
    }
  }
  return { draft: structureTranscript(transcript), by: 'built-in rules' };
}

/**
 * Answers only ever come from the patient's saved records. Sarvam is used to understand the
 * question's language and to translate; the facts come from the rules in clinical.js.
 */
export async function answerQuestion(question, records, chosen, sarvam) {
  let lang = questionLanguage(question, chosen);
  if (sarvam) {
    // English-looking text stays in the chosen language: it is often romanised Hindi or Tamil.
    const detected = await detectLanguage(question).catch(() => '');
    if (SUPPORTED.includes(detected) && detected !== 'en-IN') lang = detected;
  }
  if (!sarvam) return BUILT_IN.includes(lang) ? { text: answerPatientQuestion(question, records, lang), lang } : { text: answerPatientQuestion(question, records, 'en-IN'), lang: 'en-IN' };
  if (lang === 'en-IN') return { text: answerPatientQuestion(question, records, 'en-IN'), lang };
  // The facts are worked out in English from the saved record, then Sarvam Translate writes the whole
  // sentence in the patient's language. (The record itself is in English, so built-in phrases would mix languages.)
  const understood = BUILT_IN.includes(lang) && intentOf(question, records) !== 'help';
  const english = understood ? question : await translateWithSarvam(question, 'en-IN', lang).catch(() => question);
  const answer = answerPatientQuestion(english, records, 'en-IN');
  try {
    return { text: await translateWithSarvam(answer, lang, 'en-IN'), lang, translated: true };
  } catch {
    return BUILT_IN.includes(lang) ? { text: answerPatientQuestion(english, records, lang), lang } : { text: answer, lang: 'en-IN' };
  }
}

/** Take-home summary of a record, in any supported language. */
export async function summarize(record, lang, sarvam) {
  if (!sarvam || lang === 'en-IN') return BUILT_IN.includes(lang) ? { text: patientSummary(record, lang), lang } : { text: patientSummary(record, 'en-IN'), lang: 'en-IN' };
  try {
    return { text: await translateWithSarvam(patientSummary(record, 'en-IN'), lang, 'en-IN'), lang, translated: true };
  } catch (error) {
    if (BUILT_IN.includes(lang)) return { text: patientSummary(record, lang), lang };
    throw error;
  }
}

/** Interface text for languages without built-in phrases, translated once and kept on this device. */
export async function translateInterface(strings, lang) {
  const key = `sv-ui-${lang}`;
  try {
    const saved = JSON.parse(localStorage.getItem(key));
    if (saved && Object.keys(strings).every((k) => saved[k])) return saved;
  } catch {
    /* translate again */
  }
  const entries = await Promise.all(Object.entries(strings).map(async ([k, v]) => [k, await translateWithSarvam(v, lang, 'en-IN')]));
  const result = Object.fromEntries(entries);
  try {
    localStorage.setItem(key, JSON.stringify(result));
  } catch {
    /* fine without caching */
  }
  return result;
}
