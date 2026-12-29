const NAMES = { 'en-IN': 'English', 'hi-IN': 'Hindi', 'kn-IN': 'Kannada' };

/** Voices load asynchronously in Chrome, so wait briefly for the first list. */
function loadVoices() {
  const voices = window.speechSynthesis.getVoices();
  if (voices.length) return Promise.resolve(voices);
  return new Promise((resolve) => {
    const done = () => resolve(window.speechSynthesis.getVoices());
    window.speechSynthesis.addEventListener('voiceschanged', done, { once: true });
    setTimeout(done, 1000);
  });
}

export async function browserSpeak(text, language, isCurrent, onEnd) {
  if (!('speechSynthesis' in window)) throw new Error('Spoken output is unavailable in this browser. The answer is shown as text.');
  const voices = await loadVoices();
  if (!isCurrent()) return;
  const code = (voice) => voice.lang.replace('_', '-');
  const voice = voices.find((v) => code(v) === language) || voices.find((v) => code(v).startsWith(language.slice(0, 2)));
  if (!voice)
    throw new Error(`This device has no ${NAMES[language]} voice, so the answer is shown as text. Add a Sarvam key for spoken ${NAMES[language]}.`);
  const utterance = new SpeechSynthesisUtterance(text);
  Object.assign(utterance, { lang: language, voice, rate: 0.96, onend: onEnd, onerror: onEnd });
  window.speechSynthesis.speak(utterance);
}
export const stopBrowserSpeak = () => window.speechSynthesis?.cancel();
