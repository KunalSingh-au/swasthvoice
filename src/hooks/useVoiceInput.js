import { useCallback, useEffect, useRef, useState } from 'react';
import { createBrowserRecognition } from '../services/speechRecognitionService';
import { transcribeWithSarvam } from '../services/sarvamService';

const SEGMENT_MS = 27000; // Sarvam accepts at most 30 seconds per request

/**
 * Microphone input. `onText` receives everything heard so far; `onDone` receives
 * the final text once. Uses Sarvam when `enhanced`, else the browser's recogniser.
 */
export function useVoiceInput({ language, enhanced, continuous, onText, onDone, onError, onSarvamFailed }) {
  const [phase, setPhase] = useState('idle'); // idle | starting | listening | transcribing
  const handlers = useRef({});
  handlers.current = { onText, onDone, onError, onSarvamFailed };
  const session = useRef(null);

  const cancel = useCallback(() => {
    const active = session.current;
    session.current = null;
    active?.abort?.();
    setPhase('idle');
  }, []);

  const stop = useCallback(() => {
    const active = session.current;
    if (!active) return;
    if (active.finish) active.finish();
    else cancel();
  }, [cancel]);

  const startBrowser = (me) => {
    let before = '';
    let current = '';
    let stopped = false;
    const heard = () => [before, current].filter(Boolean).join(' ');
    const live = () => session.current === me;
    const listen = () => {
      const recognition = createBrowserRecognition(language, {
        continuous,
        onText: (text) => {
          if (live()) {
            current = text;
            handlers.current.onText(heard());
          }
        },
        onError: (message, code) => {
          if (!live() || (code === 'no-speech' && (heard() || continuous))) return;
          stopped = true;
          handlers.current.onError(message);
        },
        onEnd: () => {
          if (!live()) return;
          before = heard();
          current = '';
          // Chrome ends sessions after a pause; keep dictation going until the user stops it.
          if (continuous && !stopped) {
            try {
              listen();
              return;
            } catch {
              /* finish below */
            }
          }
          session.current = null;
          setPhase('idle');
          if (before) handlers.current.onDone(before);
        },
      });
      me.abort = () => recognition.abort();
      me.finish = () => {
        stopped = true;
        recognition.stop();
      };
      recognition.start();
    };
    listen();
    setPhase('listening');
  };

  const startSarvam = async (me) => {
    const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    const release = () => stream.getTracks().forEach((track) => track.stop());
    if (session.current !== me) {
      release();
      return;
    }
    const parts = [];
    let recorder;
    let timer;
    const record = () => {
      const chunks = [];
      const active = new MediaRecorder(stream);
      recorder = active;
      active.ondataavailable = (event) => event.data.size && chunks.push(event.data);
      active.segment = new Promise((resolve) => {
        active.onstop = () => resolve(new Blob(chunks, { type: active.mimeType }));
      });
      active.start();
      timer = setTimeout(() => {
        if (continuous) {
          close();
          record();
        } else me.finish();
      }, SEGMENT_MS);
    };
    const close = () => {
      clearTimeout(timer);
      const closing = recorder;
      const index = parts.push('') - 1;
      const task = closing.segment
        .then((blob) => (session.current === me && blob.size ? transcribeWithSarvam(blob, language) : ''))
        .then((text) => {
          parts[index] = text.trim();
          if (text && session.current === me) handlers.current.onText(parts.filter(Boolean).join(' '));
        });
      task.catch(() => {}); // reported from finish()
      me.tasks.push(task);
      closing.stop();
    };
    me.tasks = [];
    me.abort = () => {
      clearTimeout(timer);
      if (recorder.state !== 'inactive') recorder.stop();
      release();
    };
    me.finish = async () => {
      me.finish = () => {};
      close();
      release();
      setPhase('transcribing');
      const failed = (await Promise.allSettled(me.tasks)).find((result) => result.status === 'rejected');
      if (session.current !== me) return;
      session.current = null;
      setPhase('idle');
      const text = parts.filter(Boolean).join(' ');
      if (failed) handlers.current.onSarvamFailed(failed.reason.message);
      else if (text) handlers.current.onDone(text);
      else handlers.current.onError('We did not hear anything. Please try again.');
    };
    record();
    setPhase('listening');
  };

  const start = async () => {
    if (session.current) return;
    const me = {};
    session.current = me;
    setPhase('starting');
    try {
      if (enhanced && navigator.mediaDevices?.getUserMedia && window.MediaRecorder) await startSarvam(me);
      else startBrowser(me);
    } catch (error) {
      if (session.current !== me) return;
      session.current = null;
      setPhase('idle');
      handlers.current.onError(
        error.name === 'NotAllowedError' ? 'Microphone access is blocked. Allow it in your browser settings, or type instead.' : error.message,
      );
    }
  };

  useEffect(() => cancel, [cancel]);
  return { phase, listening: phase === 'listening', busy: phase === 'transcribing' || phase === 'starting', start, stop, cancel };
}
