const ERRORS = {
  'not-allowed': 'Microphone access is blocked. Allow it in your browser settings, or type instead.',
  'audio-capture': 'No microphone was found. You can type instead.',
  'no-speech': 'We did not hear anything. Please try again.',
  'language-not-supported': 'This browser cannot recognise that language. You can type instead.',
  network: 'Browser speech recognition could not be reached. You can type instead.',
};

export function createBrowserRecognition(language, { continuous, onText, onError, onEnd }) {
  const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Recognition) throw new Error('This browser does not support voice input. Use Chrome or Edge, or type instead.');
  const recognition = new Recognition();
  Object.assign(recognition, { lang: language, continuous, interimResults: true, maxAlternatives: 1 });
  recognition.onresult = (event) =>
    onText(
      Array.from(event.results, (result) => result[0]?.transcript.trim())
        .filter(Boolean)
        .join(' '),
    );
  recognition.onerror = (event) =>
    event.error !== 'aborted' && onError(ERRORS[event.error] || `Voice input stopped (${event.error}). You can type instead.`, event.error);
  recognition.onend = onEnd;
  return recognition;
}
