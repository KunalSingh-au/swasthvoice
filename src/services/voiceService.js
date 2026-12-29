import { browserSpeak, stopBrowserSpeak } from './speechSynthesisService';
import { synthesizeWithSarvam } from './sarvamService';

let audio = null;
let request = 0; // a newer request (or stop) cancels any older one still loading

export function stopAllSpeech() {
  request += 1;
  stopBrowserSpeak();
  audio?.pause();
  audio = null;
}

/** Speak with Sarvam when configured, otherwise with the device's own voices. */
export async function speak(text, language, { enhanced, onFallback, onEnd = () => {} }) {
  stopAllSpeech();
  const id = request;
  const isCurrent = () => id === request;
  const finish = () => isCurrent() && onEnd();
  if (enhanced) {
    try {
      const source = await synthesizeWithSarvam(text, language);
      if (!isCurrent()) return;
      audio = new Audio(source);
      audio.onended = finish;
      await audio.play();
      return;
    } catch (error) {
      if (!isCurrent()) return;
      audio = null;
      onFallback?.(error.message);
    }
  }
  await browserSpeak(text, language, isCurrent, finish);
}
