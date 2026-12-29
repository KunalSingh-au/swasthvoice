export async function getVoiceStatus() {
  try {
    return await (await fetch('/api/voice/status')).json();
  } catch {
    return { sarvamConfigured: false };
  }
}

async function post(path, options, field, timeout = 35000) {
  const response = await fetch(path, { method: 'POST', signal: AbortSignal.timeout(timeout), ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'The Sarvam service is unavailable.');
  return data[field] || '';
}
const json = (body) => ({ headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** Saaras v4 speech to text. */
export function transcribeWithSarvam(blob, language) {
  const form = new FormData();
  form.append('language', language);
  form.append('file', blob, 'speech');
  return post('/api/voice/transcribe', { body: form }, 'transcript');
}

/** Bulbul v4 Flash text to speech. */
export async function synthesizeWithSarvam(text, language) {
  const audio = await post('/api/voice/speak', json({ text, language }), 'audio');
  if (!audio) throw new Error('Sarvam returned no audio.');
  return `data:audio/wav;base64,${audio}`;
}

/** Sarvam-105B: spoken self-registration into a patient profile. */
export function registerWithSarvam(transcript) {
  return post('/api/ai/register', json({ transcript }), 'profile', 50000);
}

/** Sarvam-105B fills in the consultation draft. */
export async function structureWithSarvam(transcript) {
  const draft = await post('/api/ai/structure', json({ transcript }), 'draft', 50000);
  if (!draft) throw new Error('Sarvam-105B returned no draft.');
  return draft;
}

/** Sarvam Translate. */
export const translateWithSarvam = (input, target, source = 'auto') => post('/api/translate', json({ input, source, target }), 'text');

/** Sarvam text language identification. */
export const detectLanguage = (input) => post('/api/detect', json({ input }), 'language', 10000);
