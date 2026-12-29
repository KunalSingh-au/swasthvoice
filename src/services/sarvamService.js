export async function getVoiceStatus() {
  try {
    return await (await fetch('/api/voice/status')).json();
  } catch {
    return { sarvamConfigured: false };
  }
}

async function post(path, options, field) {
  const response = await fetch(path, { method: 'POST', signal: AbortSignal.timeout(35000), ...options });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || 'The voice service is unavailable.');
  return data[field] || '';
}

export function transcribeWithSarvam(blob, language) {
  const form = new FormData();
  form.append('language', language);
  form.append('file', blob, 'speech');
  return post('/api/voice/transcribe', { body: form }, 'transcript');
}

export async function synthesizeWithSarvam(text, language) {
  const audio = await post(
    '/api/voice/speak',
    { headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ text, language }) },
    'audio',
  );
  if (!audio) throw new Error('Sarvam returned no audio.');
  return `data:audio/wav;base64,${audio}`;
}
