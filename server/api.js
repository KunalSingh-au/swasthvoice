import express from 'express';
import multer from 'multer';

// Reads .env for both `npm run dev` and `npm start`. Real environment variables win.
try {
  process.loadEnvFile();
} catch {
  /* no .env file: browser voice mode */
}

const SARVAM = 'https://api.sarvam.ai';
const LANGUAGES = ['en-IN', 'hi-IN', 'kn-IN'];
const SPEAKERS = { 'en-IN': 'ritu_en_medical', 'hi-IN': 'ritu_hi_medical', 'kn-IN': 'chaitra_kn_conversation' };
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

function explain(status, data) {
  if (status === 401 || status === 403) return 'The Sarvam API key was rejected.';
  if (status === 402) return 'The Sarvam account is out of credits.';
  if (status === 429) return 'Sarvam is rate limiting requests. Try again in a moment.';
  return data?.error?.message || data?.message || `Sarvam request failed (${status}).`;
}

async function callSarvam(path, options, res, pick) {
  try {
    const upstream = await fetch(SARVAM + path, {
      ...options,
      method: 'POST',
      signal: AbortSignal.timeout(30000),
      headers: { ...options.headers, 'api-subscription-key': key() },
    });
    const data = await upstream.json().catch(() => ({}));
    if (!upstream.ok) return res.status(502).json({ error: explain(upstream.status, data) });
    res.json(pick(data));
  } catch (error) {
    res.status(502).json({ error: error.name === 'TimeoutError' ? 'Sarvam took too long to respond.' : 'Could not reach Sarvam.' });
  }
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
  api.use(
    '/api/voice',
    (_req, res, next) => (key() ? next() : res.status(503).json({ error: 'Sarvam is not configured.' })),
    rateLimit({ perMinute: 40 }),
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

  api.use('/api', (_req, res) => res.status(404).json({ error: 'Not found.' }));
  api.use((error, _req, res, _next) =>
    res.status(error.status || 400).json({ error: error.code === 'LIMIT_FILE_SIZE' ? 'That recording is too large.' : 'Invalid request.' }),
  );
  return api;
}
