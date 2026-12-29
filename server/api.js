import express from 'express';
import multer from 'multer';

// Reads .env for both `npm run dev` and `npm start`. Real environment variables win.
try {
  process.loadEnvFile();
} catch {
  /* no .env file: browser voice mode */
}

const SARVAM = 'https://api.sarvam.ai';
// Every language Bulbul can speak. Saaras and Sarvam Translate cover all of them too.
const SPEAKERS = {
  'en-IN': 'ritu_en_medical',
  'hi-IN': 'ritu_hi_medical',
  'kn-IN': 'chaitra_kn_conversation',
  'ta-IN': 'nila_ta_customer',
  'te-IN': 'kavitha_te_conversation',
  'bn-IN': 'roopa_bn_conversational',
  'mr-IN': 'ishita_mr_conversational',
  'gu-IN': 'pooja_gu_conversational',
  'ml-IN': 'anagha_ml_companion',
  'pa-IN': 'anand_pa_conversation',
  'od-IN': 'ipsita_or_customer',
};
const LANGUAGES = Object.keys(SPEAKERS);
const KEYTERMS = [
  'paracetamol',
  'cetirizine',
  'amoxicillin',
  'azithromycin',
  'ibuprofen',
  'metformin',
  'amlodipine',
  'pantoprazole',
  'telmisartan',
  'pharyngitis',
];
const key = () => process.env.SARVAM_API_KEY?.trim();
const language = (value) => (LANGUAGES.includes(value) ? value : 'en-IN');
const MISSING = 'Not identified';
const text = (value, max = 300) => (typeof value === 'string' && value.trim() ? value.trim().slice(0, max) : MISSING);

// Structured output for Sarvam-105B. Every field is required so the draft always has the same shape.
const field = (description) => ({ type: 'string', description });
const DRAFT_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  required: ['symptoms', 'duration', 'diagnosis', 'medicines', 'advice', 'followUp'],
  properties: {
    symptoms: field('Symptoms the patient has, comma separated, in English. Leave out symptoms the doctor says are absent.'),
    duration: field('How long the symptoms have lasted, e.g. "3 days".'),
    diagnosis: field('The diagnosis the doctor states, in English.'),
    medicines: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['name', 'dosage', 'frequency', 'duration'],
        properties: {
          name: field('Medicine name in English, e.g. "Paracetamol".'),
          dosage: field('Strength, e.g. "650 mg".'),
          frequency: field('How often, e.g. "Twice daily".'),
          duration: field('For how long, e.g. "3 days".'),
        },
      },
    },
    advice: field('Advice for the patient other than medicines, in English.'),
    followUp: field('When to come back, e.g. "In 5 days" or "If symptoms persist".'),
  },
};
const STRUCTURE_PROMPT = `You fill in a clinic consultation form from a doctor's dictated notes. The notes may be in any Indian language, mixed with English, and may have no punctuation.
Rules:
- Use only what the doctor said. Never add a symptom, diagnosis, medicine, dose or instruction that was not said.
- If something was not said, write exactly "${MISSING}".
- Medicines the doctor says to stop, or the patient is allergic to, are not prescriptions: leave them out.
- Give each medicine only the details said for that medicine. Do not copy a dose or duration from another medicine.
- Write every value in short, plain English.`;

function explain(status, data) {
  if (status === 401 || status === 403) return 'The Sarvam API key was rejected.';
  if (status === 402) return 'The Sarvam account is out of credits.';
  if (status === 429) return 'Sarvam is rate limiting requests. Try again in a moment.';
  return data?.error?.message || data?.message || `Sarvam request failed (${status}).`;
}

async function callSarvam(path, options, res, pick, timeout = 30000) {
  let data;
  try {
    const upstream = await fetch(SARVAM + path, {
      ...options,
      method: 'POST',
      signal: AbortSignal.timeout(timeout),
      headers: { ...options.headers, 'api-subscription-key': key() },
    });
    data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(502).json({ error: explain(upstream.status, data) });
  } catch (error) {
    return res.status(502).json({ error: error.name === 'TimeoutError' ? 'Sarvam took too long to respond.' : 'Could not reach Sarvam.' });
  }
  try {
    res.json(pick(data));
  } catch (error) {
    res.status(502).json({ error: error.message });
  }
}

/** A public link should not be able to drain the account: cap all Sarvam calls per day. */
function dailyCap(limit) {
  let day = '';
  let used = 0;
  return (_req, res, next) => {
    const today = new Date().toISOString().slice(0, 10);
    if (today !== day) [day, used] = [today, 0];
    used += 1;
    if (used > limit) return res.status(429).json({ error: 'This demo has reached its daily limit for Sarvam requests. Please try again tomorrow.' });
    next();
  };
}

/** Voice requests cost money, so cap them per visitor. */
function rateLimit({ perMinute }) {
  const hits = new Map();
  return (req, res, next) => {
    const now = Date.now();
    const id = req.ip || req.socket.remoteAddress;
    const recent = (hits.get(id) || []).filter((time) => now - time < 60000);
    if (recent.length >= perMinute) return res.status(429).json({ error: 'Too many voice requests. Please wait a minute.' });
    hits.set(id, [...recent, now]);
    if (hits.size > 5000) hits.clear();
    next();
  };
}

export function createApi() {
  const api = express();
  if (process.env.TRUST_PROXY) api.set('trust proxy', 1); // set when hosting behind a proxy
  const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024 } });
  api.get('/api/voice/status', (_req, res) => res.json({ sarvamConfigured: Boolean(key()) }));
  // Every route below calls Sarvam: require the key, and cap use per visitor and per day.
  api.use(
    ['/api/voice/transcribe', '/api/voice/speak', '/api/ai', '/api/translate', '/api/detect'],
    (_req, res, next) => (key() ? next() : res.status(503).json({ error: 'Sarvam is not configured.' })),
    rateLimit({ perMinute: 60 }),
    dailyCap(Number(process.env.DAILY_SARVAM_LIMIT) || 3000),
  );

  api.post('/api/voice/transcribe', upload.single('file'), (req, res) => {
    if (!req.file?.size) return res.status(400).json({ error: 'Audio file is required.' });
    const type = req.file.mimetype.split(';')[0];
    const body = new FormData();
    body.append('file', new Blob([req.file.buffer], { type }), type.includes('mp4') ? 'speech.mp4' : 'speech.webm');
    body.append('model', 'saaras:v4');
    body.append('mode', 'transcribe');
    body.append('language_code', language(req.body.language));
    body.append('keyterms', JSON.stringify(KEYTERMS));
    return callSarvam('/speech-to-text', { body }, res, (data) => ({ transcript: data.transcript || '' }));
  });

  api.post('/api/voice/speak', express.json({ limit: '50kb' }), (req, res) => {
    const text = req.body?.text;
    if (!text || typeof text !== 'string') return res.status(400).json({ error: 'Text is required.' });
    const code = language(req.body.language);
    return callSarvam(
      '/text-to-speech',
      {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          text: text.slice(0, 2500),
          language_code: code,
          model: 'bulbul:v4-flash',
          speaker: SPEAKERS[code],
          enable_preprocessing: true,
        }),
      },
      res,
      (data) => ({ audio: data.audios?.[0] || '' }),
    );
  });

  // Sarvam-105B turns free dictation, in any language, into the draft form.
  api.post('/api/ai/structure', express.json({ limit: '50kb' }), (req, res) => {
    const transcript = req.body?.transcript;
    if (!transcript || typeof transcript !== 'string') return res.status(400).json({ error: 'Transcript is required.' });
    return callSarvam(
      '/v1/chat/completions',
      {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: 'sarvam-105b',
          reasoning_effort: 'low',
          temperature: 0.1,
          max_tokens: 2048,
          response_format: { type: 'json_schema', json_schema: { name: 'consultation', strict: true, schema: DRAFT_SCHEMA } },
          messages: [
            { role: 'system', content: STRUCTURE_PROMPT },
            { role: 'user', content: transcript.slice(0, 6000) },
          ],
        }),
      },
      res,
      (data) => {
        let draft;
        try {
          draft = JSON.parse(data.choices?.[0]?.message?.content || '');
        } catch {
          throw new Error('Sarvam-105B did not return a readable draft.');
        }
        const medicines = (Array.isArray(draft.medicines) ? draft.medicines : [])
          .slice(0, 12)
          .map((m) => ({ name: text(m?.name, 80), dosage: text(m?.dosage, 60), frequency: text(m?.frequency, 80), duration: text(m?.duration, 60) }))
          .filter((m) => m.name !== MISSING);
        const symptoms = text(draft.symptoms);
        return {
          draft: {
            complaint: symptoms,
            symptoms,
            duration: text(draft.duration),
            diagnosis: text(draft.diagnosis),
            medicines,
            advice: text(draft.advice, 500),
            followUp: text(draft.followUp),
          },
        };
      },
      45000,
    );
  });

  // Sarvam Translate: questions and answers in languages the app has no built-in phrases for.
  api.post('/api/translate', express.json({ limit: '50kb' }), (req, res) => {
    const { input, source = 'auto', target } = req.body || {};
    if (!input || typeof input !== 'string' || !LANGUAGES.includes(target))
      return res.status(400).json({ error: 'Text and a target language are required.' });
    return callSarvam(
      '/translate',
      {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: input.slice(0, 2000),
          source_language_code: source === 'auto' ? 'auto' : language(source),
          target_language_code: target,
          model: 'sarvam-translate:v1',
          mode: 'formal',
          numerals_format: 'international',
        }),
      },
      res,
      (data) => ({ text: data.translated_text || '' }),
    );
  });

  // Text language identification: answer in the language the patient typed in.
  api.post('/api/detect', express.json({ limit: '10kb' }), (req, res) => {
    const input = req.body?.input;
    if (!input || typeof input !== 'string') return res.status(400).json({ error: 'Text is required.' });
    return callSarvam(
      '/text-lid',
      { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ input: input.slice(0, 1000) }) },
      res,
      (data) => ({ language: data.language_code || '' }),
    );
  });

  api.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));
  api.use((error, _req, res, _next) =>
    res.status(error.status || 400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'That recording is too large.' : 'Invalid request.' }),
  );
  return api;
}
