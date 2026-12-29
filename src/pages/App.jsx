import React, { useEffect, useMemo, useRef, useState } from 'react';
import { seedPatients, seedRecords } from '../data/demoData';
import { BUILT_IN, EXAMPLES, LANGUAGES, SUGGESTIONS, TEST_LINE } from '../data/lexicon';
import { isMissing, localDate, medicinesOf, MISSING } from '../utils/clinical';
import { answerQuestion, organizeConsultation, summarize, translateInterface } from '../services/assistantService';
import { getVoiceStatus, registerWithSarvam } from '../services/sarvamService';
import { conditionsIn, CONDITIONS, DISTRICTS, hotspots, WEEKLY } from '../data/publicHealth';
import { speak, stopAllSpeech } from '../services/voiceService';
import { useVoiceInput } from '../hooks/useVoiceInput';

const SARVAM_PRODUCTS = [
  ['Saaras v4', 'Speech to text: hears the doctor and the patient'],
  ['Bulbul v4 Flash', 'Text to speech: reads answers aloud in 11 languages'],
  ['Sarvam-105B', 'Fills in prescriptions and voice registrations from free speech'],
  ['Sarvam Translate', 'Answers and summaries in the patient’s language'],
  ['Language identification', 'Answers in the language the patient typed'],
];
const fields = [
  ['complaint', 'Chief complaint'],
  ['symptoms', 'Symptoms'],
  ['duration', 'Symptom duration'],
  ['diagnosis', 'Diagnosis'],
  ['advice', 'Advice'],
  ['followUp', 'Follow-up'],
];
const medicineFields = [
  ['name', 'Medicine'],
  ['dosage', 'Strength'],
  ['frequency', 'How often'],
  ['duration', 'For how long'],
];
const PAGE_NAMES = {
  home: 'Home',
  doctor: 'Doctor consultation',
  assistant: 'Patient assistant',
  records: 'Patient records',
  impact: 'Public health',
  settings: 'Settings',
};
const ASSISTANT_TEXT = {
  'en-IN': {
    title: 'What would you like to know?',
    hint: 'Ask about a prescription, a visit, or what your doctor said.',
    placeholder: 'Ask about medicines, visits, tests…',
    listen: 'Listen to answer',
  },
  'hi-IN': {
    title: 'आप क्या जानना चाहते हैं?',
    hint: 'अपनी दवा, पिछले परामर्श या डॉक्टर की सलाह के बारे में पूछें।',
    placeholder: 'दवा, परामर्श या जांच के बारे में पूछें…',
    listen: 'जवाब सुनें',
  },
  'kn-IN': {
    title: 'ನೀವು ಏನು ತಿಳಿಯಲು ಬಯಸುತ್ತೀರಿ?',
    hint: 'ನಿಮ್ಮ ಔಷಧಿ, ಭೇಟಿ ಅಥವಾ ವೈದ್ಯರ ಸಲಹೆಯ ಬಗ್ಗೆ ಕೇಳಿ.',
    placeholder: 'ಔಷಧಿ, ಭೇಟಿ ಅಥವಾ ಪರೀಕ್ಷೆಯ ಬಗ್ಗೆ ಕೇಳಿ…',
    listen: 'ಉತ್ತರ ಕೇಳಿ',
  },
};
const NO_MESSAGES = [];
const VOICE_SOURCE = 'Doctor voice consultation';
const RECORD_TYPES = ['Consultation', 'Pharmacy dispense', 'Lab report'];
const EMPTY_REG = {
  name: '',
  age: '',
  sex: 'Female',
  district: '',
  history: '',
};
// Demo only: a real ABHA number is issued by the National Health Authority after Aadhaar or mobile verification.
const demoAbha = () => `91-${Array.from({ length: 3 }, () => String(Math.floor(1000 + Math.random() * 9000))).join('-')}`;
const initials = (name) =>
  name
    .split(/\s+/)
    .map((n) => n[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();
const getStored = (key, fallback) => {
  try {
    return JSON.parse(localStorage.getItem(key)) ?? fallback;
  } catch {
    return fallback;
  }
};
const getStoredList = (key, fallback) => {
  const value = getStored(key, fallback);
  return Array.isArray(value) ? value : fallback;
};
/** State that survives a reload. */
function useStored(key, load, onFail) {
  const [value, setValue] = useState(load);
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      onFail?.();
    }
  }, [key, value]);
  return [value, setValue];
}
function Icon({ name }) {
  const paths = {
    home: 'M3 10.5 12 3l9 7.5M5 9v11h14V9M9 20v-6h6v6',
    doctor: 'M12 2a4 4 0 0 0-4 4v2a4 4 0 0 0 8 0V6a4 4 0 0 0-4-4ZM5 21v-2a7 7 0 0 1 14 0v2M12 15v4',
    voice: 'M12 2a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3ZM5 10v1a7 7 0 0 0 14 0v-1M12 18v4m-4 0h8',
    records: 'M5 3h14v18H5zM8 8h8M8 12h8M8 16h5',
    impact: 'M4 19V5m0 14h17M8 15l3-4 3 2 5-7',
    settings:
      'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8ZM19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.7 2.9-.2-.1a1.7 1.7 0 0 0-1.9.2 1.7 1.7 0 0 0-.7 1.5v.2H10v-.2a1.7 1.7 0 0 0-1-1.5 1.7 1.7 0 0 0-1.9.1l-.2.1-1.7-2.9.1-.1a1.7 1.7 0 0 0 .3-1.9 1.7 1.7 0 0 0-1.4-.9h-.2v-3.4h.2a1.7 1.7 0 0 0 1.4-.9 1.7 1.7 0 0 0-.3-1.9l-.1-.1 1.7-2.9.2.1a1.7 1.7 0 0 0 1.9-.1 1.7 1.7 0 0 0 .7-1.5V3h5.3v.2a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.9-.1l.2-.1 1.7 2.9-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.4.9h.2v3.4h-.2a1.7 1.7 0 0 0-1.4 1.3Z',
  };
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d={paths[name] || paths.home} />
    </svg>
  );
}
function App() {
  const [page, setPage] = useState('home');
  const [status, setStatus] = useState('');
  const [notice, setNotice] = useState('');
  const [records, setRecords] = useStored(
    'sv-records',
    () => getStoredList('sv-records', seedRecords),
    () => setStatus('This browser could not save records. They will be lost when you close this tab.'),
  );
  const [patients, setPatients] = useStored('sv-patients', () => getStoredList('sv-patients', seedPatients));
  const [chats, setChats] = useStored('sv-chats', () => getStored('sv-chats', {})); // { patientId: messages }
  const [lang, setLang] = useStored('sv-lang', () => {
    const value = getStored('sv-lang', 'en-IN');
    return LANGUAGES.some(([code]) => code === value) ? value : 'en-IN';
  });
  const [patientId, setPatientId] = useState(patients[0].id);
  const [transcript, setTranscript] = useState('');
  const [draft, setDraft] = useState(null);
  const [organizing, setOrganizing] = useState(false);
  const [answering, setAnswering] = useState(false);
  const [summary, setSummary] = useState(null); // { recordId, text, lang } | { recordId, loading }
  const [uiText, setUiText] = useState({}); // interface text translated by Sarvam, per language
  const [sarvamConfigured, setSarvamConfigured] = useState(null); // null until the server answers
  const [sarvamInputFailed, setSarvamInputFailed] = useState(false);
  const [speakingText, setSpeakingText] = useState('');
  const [question, setQuestion] = useState('');
  const [search, setSearch] = useState('');
  const [recordFilter, setRecordFilter] = useState('All');
  const [selectedId, setSelectedId] = useState(null);
  const [addingPatient, setAddingPatient] = useState(false);
  const [reg, setReg] = useState(EMPTY_REG);
  const [regText, setRegText] = useState('');
  const [registering, setRegistering] = useState(false);
  const voiceTarget = useRef('main'); // 'register' while the patient speaks their details
  const conversation = useRef(null);
  const draftPanel = useRef(null);
  const dictated = useRef(''); // text already in the box when dictation starts

  const patient = patients.find((p) => p.id === patientId) || patients[0];
  const nameOf = (id) => patients.find((p) => p.id === id)?.name || 'Patient';
  const patientRecords = useMemo(
    () => records.filter((r) => r.patientId === patientId).sort((a, b) => b.date.localeCompare(a.date)),
    [records, patientId],
  );
  const visibleRecords = patientRecords.filter(
    (r) =>
      (recordFilter === 'All' || r.type === recordFilter) &&
      [r.type, r.complaint, r.symptoms, r.diagnosis, r.advice, ...medicinesOf(r).map((m) => m.name)]
        .join(' ')
        .toLowerCase()
        .includes(search.trim().toLowerCase()),
  );
  const selectedRecord = visibleRecords.find((r) => r.id === selectedId) || visibleRecords[0];
  const messages = chats[patientId] || NO_MESSAGES;
  const allQuestions = Object.values(chats)
    .flat()
    .filter((m) => m.role === 'user').length;
  const voiceConsultations = records.filter((r) => r.source === VOICE_SOURCE).length;
  const provider = sarvamConfigured && !sarvamInputFailed;
  const builtIn = BUILT_IN.includes(lang);
  const translated = uiText[lang];
  const text = builtIn ? ASSISTANT_TEXT[lang] : { ...ASSISTANT_TEXT['en-IN'], ...translated };
  const suggestions = builtIn
    ? SUGGESTIONS[lang]
    : translated
      ? [translated.s0, translated.s1, translated.s2, translated.s3]
      : SUGGESTIONS['en-IN'];
  const testLine = builtIn ? TEST_LINE[lang] : translated?.test || TEST_LINE['en-IN'];
  const weekly = useMemo(() => {
    const table = structuredClone(WEEKLY);
    const weekAgo = localDate(new Date(Date.now() - 7 * 86400000));
    for (const r of records) {
      const district = patients.find((p) => p.id === r.patientId)?.district;
      if (!table[district] || r.date < weekAgo) continue;
      for (const c of conditionsIn(r)) table[district][c][3] += 1;
    }
    return table;
  }, [records, patients]);
  const hotspotList = hotspots(weekly);
  const languageName = LANGUAGES.find(([code]) => code === lang)?.[2];

  const voice = useVoiceInput({
    language: lang,
    enhanced: provider,
    continuous: page === 'doctor',
    onText: (heard) =>
      voiceTarget.current === 'register'
        ? setRegText(heard)
        : page === 'assistant'
          ? setQuestion(heard)
          : setTranscript([dictated.current, heard].filter(Boolean).join(' ')),
    onDone: (heard) =>
      voiceTarget.current === 'register'
        ? setStatus('Here’s what we heard. Tap “Fill in my details”.')
        : page === 'assistant'
          ? ask(heard)
          : setStatus('Here’s what we heard. Check it, then organize the draft.'),
    onError: setStatus,
    onSarvamFailed: (message) => {
      setSarvamInputFailed(true);
      setNotice(`${message} Tap the microphone again to use browser voice instead.`);
    },
  });
  const { listening } = voice;
  const startListening = (target = 'main') => {
    voiceTarget.current = target;
    setStatus('');
    setNotice('');
    stopAllSpeech(); // otherwise the microphone hears the app talking
    setSpeakingText('');
    dictated.current = transcript.trim();
    setQuestion('');
    if (target === 'register') setRegText('');
    voice.start();
  };
  const fillRegistration = async () => {
    if (!regText.trim() || registering) return;
    voice.cancel();
    setRegistering(true);
    try {
      const found = await registerWithSarvam(regText);
      const known = (v) => (v && !isMissing(v) ? v : '');
      setReg({
        name: known(found.name),
        age: found.age ? String(found.age) : '',
        sex: found.sex,
        district: known(found.district),
        history: known(found.history),
      });
      setStatus('Details filled in. Check them, then create the ABHA-linked profile.');
    } catch (error) {
      setStatus(`Could not read the details: ${error.message} Please type them instead.`);
    } finally {
      setRegistering(false);
    }
  };

  useEffect(() => {
    getVoiceStatus().then((s) => setSarvamConfigured(Boolean(s.sarvamConfigured)));
  }, []);
  // Without Sarvam only the built-in languages work.
  useEffect(() => {
    if (sarvamConfigured === false && !builtIn) setLang('en-IN');
  }, [sarvamConfigured]);
  useEffect(() => {
    if (builtIn || !sarvamConfigured || uiText[lang]) return undefined;
    let current = true;
    const english = ASSISTANT_TEXT['en-IN'];
    const [s0, s1, s2, s3] = SUGGESTIONS['en-IN'];
    translateInterface(
      {
        ...english,
        s0,
        s1,
        s2,
        s3,
        test: TEST_LINE['en-IN'],
        example: EXAMPLES['en-IN'],
      },
      lang,
    )
      .then((result) => current && setUiText((prev) => ({ ...prev, [lang]: result })))
      .catch((error) => current && setNotice(`Could not translate the screen into ${languageName}: ${error.message}`));
    return () => {
      current = false;
    };
  }, [lang, sarvamConfigured]);
  // Anything being heard or spoken belongs to the page, patient and language it started with.
  useEffect(() => {
    voice.cancel();
    stopAllSpeech();
    setSpeakingText('');
    setQuestion('');
  }, [page, patientId, lang]);
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [page]);
  useEffect(() => {
    if (!status) return undefined;
    const timer = setTimeout(() => setStatus(''), 6000);
    return () => clearTimeout(timer);
  }, [status]);
  useEffect(() => {
    conversation.current?.scrollTo({
      top: conversation.current.scrollHeight,
      behavior: 'smooth',
    });
  }, [messages, page]);
  useEffect(() => {
    if (draft)
      draftPanel.current?.scrollIntoView({
        behavior: 'smooth',
        block: 'start',
      });
  }, [Boolean(draft)]);

  const loadExample = () => {
    voice.cancel();
    setTranscript(EXAMPLES[lang] || translated?.example || EXAMPLES['en-IN']);
    setStatus('Example text loaded. This was not recorded from the microphone.');
  };
  const generateDraft = () => {
    if (organizing) return;
    if (!transcript.trim()) {
      setStatus('Add or speak a consultation first.');
      return;
    }
    voice.cancel();
    setStatus('');
    setOrganizing(true);
    // The draft stays with this patient even if another one is selected later.
    const forPatient = patientId;
    organizeConsultation(transcript, sarvamConfigured).then(({ draft: filled, by, warning }) => {
      setOrganizing(false);
      setDraft({ ...filled, patientId: forPatient, filledBy: by });
      if (warning) setNotice(warning);
    });
  };
  const updateDraft = (key, value) => setDraft((prev) => ({ ...prev, [key]: value }));
  const updateMedicine = (index, key, value) =>
    setDraft((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m, i) => (i === index ? { ...m, [key]: value } : m)),
    }));
  const addMedicine = () =>
    setDraft((prev) => ({
      ...prev,
      medicines: [...prev.medicines, { name: '', dosage: '', frequency: '', duration: '' }],
    }));
  const removeMedicine = (index) =>
    setDraft((prev) => ({
      ...prev,
      medicines: prev.medicines.filter((_, i) => i !== index),
    }));
  const saveRecord = () => {
    const filled = (value) => value?.trim() || MISSING;
    const entry = {
      ...draft,
      ...Object.fromEntries(fields.map(([key]) => [key, filled(draft[key])])),
      medicines: draft.medicines
        .filter((m) => !isMissing(m.name))
        .map((m) => Object.fromEntries(medicineFields.map(([key]) => [key, filled(m[key])]))),
      id: `REC-${Date.now()}`,
      date: localDate(),
      type: draft.type || 'Consultation',
      source: VOICE_SOURCE,
      abhaLinked: Boolean(patients.find((p) => p.id === draft.patientId)?.abha),
    };
    setRecords((prev) => [entry, ...prev]);
    setDraft(null);
    setTranscript('');
    setSearch('');
    setRecordFilter('All');
    setPatientId(entry.patientId);
    setSelectedId(entry.id);
    const abha = patients.find((p) => p.id === entry.patientId)?.abha;
    setStatus(
      abha ? `Saved and linked to ${nameOf(entry.patientId)}’s ABHA ${abha} (demo).` : `Saved to ${nameOf(entry.patientId)}’s records.`,
    );
    setPage('records');
  };
  const ask = async (value = question) => {
    const asked = value.trim();
    if (!asked || answering) return;
    voice.cancel();
    const forPatient = patientId;
    const add = (message) =>
      setChats((prev) => ({
        ...prev,
        [forPatient]: [...(prev[forPatient] || []), message],
      }));
    add({ role: 'user', text: asked });
    setQuestion('');
    setAnswering(true);
    try {
      const answer = await answerQuestion(asked, patientRecords, lang, sarvamConfigured);
      add({ role: 'assistant', ...answer });
      speakAnswer(answer.text, answer.lang);
    } catch (error) {
      add({
        role: 'assistant',
        text: `Sorry, I could not answer that: ${error.message}`,
        lang: 'en-IN',
      });
    } finally {
      setAnswering(false);
    }
  };
  const showSummary = async (record) => {
    setSummary({ recordId: record.id, loading: true });
    try {
      const result = await summarize(record, lang, sarvamConfigured);
      setSummary({ recordId: record.id, ...result });
      speakAnswer(result.text, result.lang);
    } catch (error) {
      setSummary(null);
      setStatus(`Could not make the summary: ${error.message}`);
    }
  };
  const speakAnswer = async (value, language = lang) => {
    setSpeakingText(value);
    try {
      await speak(value, language, {
        enhanced: sarvamConfigured,
        onFallback: (message) => setNotice(`${message} Using this device’s voice instead.`),
        onEnd: () => setSpeakingText(''),
      });
    } catch (error) {
      setSpeakingText('');
      setStatus(error.message);
    }
  };
  const stopSpeaking = () => {
    stopAllSpeech();
    setSpeakingText('');
  };
  const addPatient = (event) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const next = Math.max(...patients.map((p) => Number(p.id.replace(/\D/g, '')) || 0)) + 1;
    const name = form.get('name').trim();
    const added = {
      id: `SV-${next}`,
      abha: demoAbha(),
      abhaAddress: `${name
        .toLowerCase()
        .replace(/[^a-z]+/g, '.')
        .replace(/^\.|\.$/g, '')}@sbx`,
      name,
      age: Number(form.get('age')),
      sex: form.get('sex'),
      district: form.get('district').trim(),
      history: form.get('history').trim() || 'No history recorded yet.',
      registeredByVoice: Boolean(regText.trim()),
    };
    if (!added.name) return;
    setReg(EMPTY_REG);
    setRegText('');
    setPatients((prev) => [...prev, added]);
    setPatientId(added.id);
    setAddingPatient(false);
    setStatus(`${added.name} registered with ABHA ${added.abha} (demo).`);
  };
  const reset = () => {
    if (!window.confirm('Delete everything you added and go back to the original demo data?')) return;
    setRecords(seedRecords);
    setPatients(seedPatients);
    setChats({});
    setDraft(null);
    setPatientId(seedPatients[0].id);
    setStatus('Demo data reset.');
  };
  const nav = [
    ['home', 'Home', 'home'],
    ['doctor', 'Doctor consultation', 'doctor'],
    ['assistant', 'Patient assistant', 'voice'],
    ['records', 'Patient records', 'records'],
    ['impact', 'Public health', 'impact'],
  ];
  const selector = (
    <select value={patientId} onChange={(e) => setPatientId(e.target.value)} aria-label="Select demo patient">
      {patients.map((p) => (
        <option key={p.id} value={p.id}>
          {p.name} · {p.id}
        </option>
      ))}
    </select>
  );
  const languageSelect = (
    <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label="Select language">
      {LANGUAGES.map(([code, native, english]) => (
        <option key={code} value={code} disabled={!sarvamConfigured && !BUILT_IN.includes(code)}>
          {code === 'en-IN' ? 'English' : `${native} · ${english}`}
          {!sarvamConfigured && !BUILT_IN.includes(code) ? ' (needs Sarvam key)' : ''}
        </option>
      ))}
    </select>
  );
  const micLabel = listening && voiceTarget.current === 'main' ? 'Stop' : voice.busy ? 'One moment' : 'Speak';
  const mic = (
    <button
      className={`mic ${listening && voiceTarget.current === 'main' ? 'live' : ''}`}
      onClick={listening ? voice.stop : () => startListening()}
      disabled={voice.busy || (listening && voiceTarget.current !== 'main')}
      aria-label={listening ? 'Stop listening' : 'Start microphone'}
    >
      <span className="mic-icon">
        <Icon name="voice" />
      </span>
      <span>{micLabel}</span>
    </button>
  );
  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">✳</div>
          <div>
            <strong>SwasthVoice</strong>
            <small>ABHA, ONE VOICE AWAY</small>
          </div>
        </div>
        <div className="prototype">
          HACKATHON PROTOTYPE <span>·</span> DEMO DATA
        </div>
        <nav>
          {nav.map(([key, label, icon]) => (
            <button
              className={page === key ? 'active' : ''}
              key={key}
              onClick={() => {
                setPage(key);
                setStatus('');
              }}
            >
              <Icon name={icon} />
              {label}
              {key === 'doctor' && <span className="nav-dot" />}
            </button>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="provider">
            <span className="provider-dot" />
            <div>
              <b>{provider ? 'Sarvam voice mode' : 'Browser voice mode'}</b>
              <small>{provider ? 'Saaras v4 · Bulbul v4 Flash' : 'Using your browser voice APIs'}</small>
            </div>
          </div>
          <button className="settings-link" onClick={() => setPage('settings')}>
            <Icon name="settings" /> Voice settings
          </button>
          <div className="profile">
            <div className="avatar">DR</div>
            <div>
              <b>Demo clinic</b>
              <small>Clinician workspace</small>
            </div>
          </div>
        </div>
      </aside>
      <main className="main">
        <header className="topbar">
          <div className="mobile-brand">
            <span className="brand-mark">✳</span>
            <b>SwasthVoice</b>
          </div>
          <div className="breadcrumbs">
            Workspace <span>/</span> <b>{PAGE_NAMES[page]}</b>
          </div>
          <div className="top-right">
            <span className="live-status">
              <i /> Demo environment
            </span>
            <span className="top-avatar" title="Demo clinician">
              DR
            </span>
          </div>
        </header>
        {status && (
          <div className="toast" role="status">
            {status}
            <button onClick={() => setStatus('')} aria-label="Dismiss">
              ×
            </button>
          </div>
        )}
        {notice && (
          <div className="notice" role="status">
            {notice}
            <button onClick={() => setNotice('')}>Dismiss</button>
          </div>
        )}
        {page === 'home' && (
          <section className="page">
            <div className="welcome-line">
              <span>
                {new Date()
                  .toLocaleDateString('en-IN', {
                    weekday: 'long',
                    day: 'numeric',
                    month: 'long',
                  })
                  .toUpperCase()}{' '}
                · DEMO CLINIC
              </span>
              <button className="text-button" onClick={() => setPage('settings')}>
                ⚙ Voice settings
              </button>
            </div>
            <section className="hero">
              <div className="hero-copy">
                <div className="eyebrow">
                  <span className="spark">✳</span> VOICE-FIRST ABHA
                </div>
                <h1>
                  94 crore ABHA accounts.
                  <br />
                  <em>
                    Now fill them,
                    <br />
                    by voice.
                  </em>
                </h1>
                <p>
                  Most ABHA health accounts stay empty after registration: typing into portals is slow for clinics, and PDFs and OTPs are
                  hard for patients. SwasthVoice lets people register, doctors and pharmacies record, and patients ask, all by speaking in
                  their own language.
                </p>
                <div className="hero-actions">
                  <button className="primary" onClick={() => setPage('doctor')}>
                    Start a voice consultation <span>↗</span>
                  </button>
                  <button className="secondary" onClick={() => setPage('assistant')}>
                    Ask about health records <span>→</span>
                  </button>
                </div>
                <div className="trust-note">
                  <span>✳</span> Demo with fictional patients and sample ABHA numbers. A clinician reviews every record before it is saved.
                </div>
              </div>
              <div className="hero-art" aria-hidden="true">
                <div className="sun-glow" />
                <div className="abha-card">
                  <div className="abha-top">
                    <span>AYUSHMAN BHARAT HEALTH ACCOUNT</span>
                    <span className="abha-chip">ABHA</span>
                  </div>
                  <div className="abha-person">
                    <div className="abha-avatar">SD</div>
                    <div>
                      <b>Sunita Devi</b>
                      <small>45 · Female · Patna</small>
                    </div>
                  </div>
                  <div className="abha-number">91-4021-7733-5108</div>
                  <small className="abha-sample">sunita.devi@sbx · sample number</small>
                  <div className="abha-records">
                    {[
                      ['Consultation', 'Fever, cough', 'Today'],
                      ['Pharmacy', 'Paracetamol 650 mg', 'Today'],
                      ['Lab report', 'Blood sugar', '3 weeks ago'],
                    ].map(([type, what, when]) => (
                      <div key={type}>
                        <i />
                        <span>
                          <b>{type}</b> {what}
                        </span>
                        <time>{when}</time>
                      </div>
                    ))}
                  </div>
                </div>
                <div className="float-tag voice-chip">
                  <span className="mini-wave">
                    {[0, 1, 2, 3, 4].map((i) => (
                      <i key={i} />
                    ))}
                  </span>
                  “मुझे कौन सी दवा लेनी है?”
                </div>
                <div className="float-tag linked-chip">
                  <span>✓</span> Linked by voice, no typing
                </div>
              </div>
            </section>
            <div className="metrics">
              <Metric
                number={records.filter((r) => patients.find((p) => p.id === r.patientId)?.abha).length}
                label="records linked to ABHA"
              />
              <Metric
                number={patients.filter((p) => records.filter((r) => r.patientId === p.id).length > 1).length}
                label="patients with repeat records"
              />
              <Metric number={allQuestions} label="questions asked by voice" />
              <div className="metric-note">
                Prototype data
                <br />
                <b>Stored on this device</b>
              </div>
            </div>
            <div className="section-heading">
              <div>
                <span className="eyebrow">YOUR WORKSPACE</span>
                <h2>Where would you like to begin?</h2>
              </div>
              <span className="muted">
                {sarvamConfigured ? `Works in ${LANGUAGES.length} Indian languages with Sarvam AI` : 'English · हिन्दी · ಕನ್ನಡ'}
              </span>
            </div>
            <div className="workflow-cards">
              <Workflow
                icon="doctor"
                number="01"
                title="Clinic, pharmacy or lab"
                text="Register a patient by voice, speak the visit, check the form, and link it to their ABHA. No typing into portals."
                action="Start recording"
                onClick={() => setPage('doctor')}
              />
              <Workflow
                icon="voice"
                number="02"
                title="Patient voice assistant"
                text="No PDFs, no OTPs. Ask in any of 11 Indian languages and hear the answer from your ABHA-linked records."
                action="Ask about records"
                onClick={() => setPage('assistant')}
              />
            </div>
            <div className="lower-grid">
              <div className="panel recent-panel">
                <div className="panel-head">
                  <div>
                    <span className="eyebrow">LATEST ACTIVITY</span>
                    <h3>Recent records</h3>
                  </div>
                  <button className="text-button" onClick={() => setPage('records')}>
                    View all →
                  </button>
                </div>
                {[...records]
                  .sort((a, b) => b.date.localeCompare(a.date))
                  .slice(0, 3)
                  .map((r) => (
                    <div className="activity-row" key={r.id}>
                      <div className="activity-icon">
                        <Icon name={r.type === 'Lab report' ? 'records' : 'doctor'} />
                      </div>
                      <div className="activity-copy">
                        <b>{nameOf(r.patientId)}</b>
                        <span>
                          {r.type} · {r.complaint}
                        </span>
                      </div>
                      <time>{r.date}</time>
                    </div>
                  ))}
              </div>
              <div className="panel how-panel">
                <span className="eyebrow">HOW IT WORKS</span>
                <h3>
                  Every record linked
                  <br />
                  helps the whole country.
                </h3>
                <div className="mini-flow">
                  <span>Register</span>
                  <i>→</i>
                  <span>Record</span>
                  <i>→</i>
                  <span>Ask</span>
                  <i>→</i>
                  <span>Detect</span>
                </div>
                <button className="text-button" onClick={() => setPage('impact')}>
                  See the public-health view <span>↗</span>
                </button>
              </div>
            </div>
          </section>
        )}
        {page === 'doctor' && (
          <section className="page">
            <PageHeading
              eyebrow="CLINIC · PHARMACY · LAB"
              title="Speak it. It’s on their ABHA."
              subtitle="No typing into portals. Speak the visit, check the form, and it links to the patient’s ABHA."
            />

            <div className="doctor-layout">
              <div className="panel patient-panel">
                <div className="panel-title">
                  <div>
                    <span className="eyebrow">PATIENT</span>
                    <h3>Choose who you’re seeing</h3>
                  </div>
                  <button className="text-button" onClick={() => setAddingPatient((open) => !open)}>
                    {addingPatient ? 'Cancel' : '＋ Register patient'}
                  </button>{' '}
                </div>
                {addingPatient ? (
                  <form className="patient-form" onSubmit={addPatient}>
                    <div className="voice-register">
                      <b>Register by voice</b>
                      <small>
                        {sarvamConfigured
                          ? 'The patient says their name, age and town in any Indian language.'
                          : 'Needs a Sarvam key. Type the details below instead.'}
                      </small>
                      <div className="voice-register-row">
                        <button
                          type="button"
                          className={`mic small ${listening && voiceTarget.current === 'register' ? 'live' : ''}`}
                          onClick={listening ? voice.stop : () => startListening('register')}
                          disabled={!sarvamConfigured || voice.busy || registering}
                          aria-label={listening ? 'Stop listening' : 'Speak registration details'}
                        >
                          <span className="mic-icon">
                            <Icon name="voice" />
                          </span>
                          <span>{listening && voiceTarget.current === 'register' ? 'Stop' : 'Speak'}</span>
                        </button>
                        <textarea
                          value={regText}
                          onChange={(e) => setRegText(e.target.value)}
                          placeholder="मेरा नाम सुनीता देवी है, मेरी उम्र 45 साल है, मैं पटना से हूँ…"
                          aria-label="What the patient said"
                        />
                      </div>
                      <button
                        type="button"
                        className="secondary"
                        onClick={fillRegistration}
                        disabled={!sarvamConfigured || !regText.trim() || registering}
                      >
                        {registering ? 'Sarvam-105B is reading…' : 'Fill in my details'}
                      </button>
                    </div>
                    <label>
                      Full name
                      <input
                        name="name"
                        required
                        maxLength="60"
                        value={reg.name}
                        onChange={(e) => setReg({ ...reg, name: e.target.value })}
                      />
                    </label>
                    <div>
                      <label>
                        Age
                        <input
                          name="age"
                          type="number"
                          min="0"
                          max="120"
                          required
                          value={reg.age}
                          onChange={(e) => setReg({ ...reg, age: e.target.value })}
                        />
                      </label>
                      <label>
                        Sex
                        <select name="sex" value={reg.sex} onChange={(e) => setReg({ ...reg, sex: e.target.value })}>
                          <option>Female</option>
                          <option>Male</option>
                          <option>Other</option>
                        </select>
                      </label>
                    </div>
                    <label>
                      Town or district
                      <input
                        name="district"
                        maxLength="60"
                        value={reg.district}
                        onChange={(e) => setReg({ ...reg, district: e.target.value })}
                      />
                    </label>
                    <label>
                      Known history (optional)
                      <input
                        name="history"
                        maxLength="200"
                        value={reg.history}
                        onChange={(e) => setReg({ ...reg, history: e.target.value })}
                      />
                    </label>
                    <button className="primary">Create ABHA-linked profile</button>
                    <small>
                      Demo: a sample ABHA number is generated. Real ABHA creation needs Aadhaar or mobile OTP through ABDM. Use made-up
                      details only.
                    </small>
                  </form>
                ) : (
                  selector
                )}
                <div className="patient-card">
                  <div className="patient-avatar">{initials(patient.name)}</div>
                  <div>
                    <h3>{patient.name}</h3>
                    <p>
                      {patient.age} years · {patient.sex}
                    </p>
                    <span className="patient-id">{patient.abha ? `ABHA ${patient.abha}` : patient.id}</span>
                    {patient.abhaAddress && (
                      <small className="abha-address">
                        {patient.abhaAddress}
                        {patient.district ? ` · ${patient.district}` : ''}
                      </small>
                    )}
                  </div>
                </div>
                <div className="patient-context">
                  <span>DEMO MEDICAL CONTEXT</span>
                  <p>{patient.history}</p>
                </div>
                <div className="prior-records">
                  <div className="subhead">
                    Recent history <span>{patientRecords.length} records</span>
                  </div>
                  {patientRecords.slice(0, 3).map((r) => (
                    <button
                      key={r.id}
                      onClick={() => {
                        setSelectedId(r.id);
                        setSearch('');
                        setRecordFilter('All');
                        setPage('records');
                      }}
                    >
                      <i className="record-dot" />
                      <span>
                        <b>{r.type}</b>
                        <small>{r.complaint}</small>
                      </span>
                      <time>{r.date}</time>
                    </button>
                  ))}
                </div>
                <div className="disclaimer">Fictional data for demonstration. Not an active patient record.</div>
              </div>
              <div className="panel consult-panel">
                <ol className="steps" aria-label="Progress">
                  {['Speak or type the visit', 'Check the filled-in form', 'Save to the record'].map((label, i) => (
                    <li key={label} className={i < (draft ? 1 : 0) ? 'done' : i === (draft ? 1 : 0) ? 'current' : ''}>
                      <span>{i < (draft ? 1 : 0) ? '✓' : i + 1}</span>
                      {label}
                    </li>
                  ))}
                </ol>
                <div className="consult-heading">
                  <div>
                    <span className="eyebrow">NEW CONSULTATION</span>
                    <h2>Tell the story of the visit</h2>
                    <p>Speak a consultation, then review what was heard.</p>
                  </div>
                  <div className="language-wrap">
                    <label>LANGUAGE</label>
                    {languageSelect}
                  </div>
                </div>
                <div className="mic-zone">
                  {mic}
                  {listening && voiceTarget.current === 'main' && (
                    <div className="bars" aria-hidden="true">
                      {[1, 2, 3, 4, 5, 6, 7].map((i) => (
                        <i key={i} />
                      ))}
                    </div>
                  )}
                  <b>
                    {voiceTarget.current === 'register' && (listening || voice.busy)
                      ? 'Registering the patient…'
                      : listening
                        ? 'Listening… speak now, then tap Stop'
                        : voice.phase === 'transcribing'
                          ? 'Writing down what you said…'
                          : transcript
                            ? 'Tap the microphone to add more'
                            : 'Tap the microphone to begin'}
                  </b>
                  <small>{provider ? 'Sarvam Indian-language recognition' : 'Using your browser’s speech recognition'}</small>
                </div>
                <div className="or-divider">
                  <span /> OR <span />
                </div>
                <div className="transcript-head">
                  <label htmlFor="transcript">CONSULTATION TRANSCRIPT</label>
                  <div>
                    <button className="text-button" onClick={loadExample}>
                      ＋ Load typed example
                    </button>
                    <button
                      className="text-button danger-text"
                      onClick={() => {
                        voice.cancel();
                        setTranscript('');
                        setDraft(null);
                      }}
                    >
                      Clear
                    </button>
                  </div>
                </div>
                <textarea
                  id="transcript"
                  value={transcript}
                  readOnly={listening || voice.busy}
                  onChange={(e) => setTranscript(e.target.value)}
                  placeholder="Your words will appear here. You can also type or edit the transcript."
                  rows="5"
                />
                <div className="field-hint">
                  <span>✎</span> You can edit this transcript before creating a clinical draft.
                </div>
                <div className="actions-row">
                  <span>{transcript.length} characters</span>
                  <button className="primary" onClick={generateDraft} disabled={organizing || listening}>
                    {organizing ? (sarvamConfigured ? 'Sarvam-105B is reading…' : 'Filling in…') : 'Fill in the form'} <span>→</span>
                  </button>
                </div>
              </div>
            </div>
            {draft && (
              <div className="panel draft-panel" ref={draftPanel}>
                <div className="draft-header">
                  <div>
                    <span className="draft-tag">✳ DRAFT · FILLED IN BY {draft.filledBy?.toUpperCase()} · CHECK BEFORE SAVING</span>
                    <h2>Review the consultation</h2>
                    <p>Filled in from the transcript. Anything highlighted was not heard clearly enough to fill in.</p>
                  </div>
                  <div className="draft-patient">
                    For <b>{nameOf(draft.patientId)}</b>
                  </div>
                </div>
                <div className="draft-fields">
                  {fields.map(([key, label]) => (
                    <label key={key}>
                      {label}
                      <input
                        className={isMissing(draft[key]) ? 'missing' : ''}
                        value={draft[key] || ''}
                        onChange={(e) => updateDraft(key, e.target.value)}
                      />{' '}
                    </label>
                  ))}{' '}
                </div>
                <div className="medicine-editor">
                  <div className="subhead">
                    MEDICINES{' '}
                    <button className="text-button" onClick={addMedicine}>
                      ＋ Add medicine
                    </button>
                  </div>
                  {draft.medicines.length === 0 && <p>No medicine was identified in the transcript.</p>}
                  {draft.medicines.map((m, index) => (
                    <div className="medicine-row" key={index}>
                      {medicineFields.map(([key, label]) => (
                        <label key={key}>
                          {label}
                          <input
                            className={isMissing(m[key]) ? 'missing' : ''}
                            value={m[key]}
                            onChange={(e) => updateMedicine(index, key, e.target.value)}
                          />
                        </label>
                      ))}
                      <button className="remove" onClick={() => removeMedicine(index)} aria-label={`Remove ${m.name || 'medicine'}`}>
                        ×
                      </button>
                    </div>
                  ))}
                </div>
                <label className="record-type">
                  Record type
                  <select value={draft.type || 'Consultation'} onChange={(e) => updateDraft('type', e.target.value)}>
                    {RECORD_TYPES.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                </label>
                <div className="safety-copy">
                  This is a demo-generated draft, not a prescription. Please confirm each detail before saving.
                </div>
                <div className="actions-row">
                  <button className="secondary" onClick={() => setDraft(null)}>
                    Back to transcript
                  </button>
                  <button className="primary" onClick={saveRecord}>
                    {patient.abha ? 'Save and link to ABHA' : 'Confirm and save record'} <span>✓</span>
                  </button>
                </div>
              </div>
            )}
          </section>
        )}
        {page === 'assistant' && (
          <section className="page assistant-page">
            <PageHeading
              eyebrow="PATIENT VOICE ASSISTANT"
              title="Your records, easy to ask about."
              subtitle="Ask in your own words. No PDFs, no OTPs. Ask out loud and hear the answer from the records linked to your ABHA."
            />
            <div className="assistant-layout">
              <div className="assistant-main panel">
                <div className="assistant-patient">
                  <div className="patient-avatar small">{initials(patient.name)}</div>
                  <div>
                    <b>{patient.name}</b>
                    <small>
                      {patient.abha ? `ABHA ${patient.abha}` : patient.id} · {patientRecords.length} saved record
                      {patientRecords.length === 1 ? '' : 's'}
                    </small>
                  </div>
                  {selector}
                  <div className="language-wrap">
                    <label>LANGUAGE</label>
                    {languageSelect}
                  </div>
                </div>
                <div className="conversation" aria-live="polite" ref={conversation}>
                  {messages.length === 0 ? (
                    <div className="empty-conversation">
                      <button
                        className={`big-mic ${listening ? 'live' : ''}`}
                        onClick={listening ? voice.stop : () => startListening()}
                        disabled={voice.busy || answering}
                        aria-label={listening ? 'Stop listening' : 'Ask by voice'}
                      >
                        <Icon name="voice" />
                      </button>
                      <small className="big-mic-label">
                        {listening
                          ? 'Listening… tap to stop'
                          : voice.phase === 'transcribing'
                            ? 'Writing down what you said…'
                            : `Tap and ask in ${languageName}${sarvamConfigured ? ' or any Indian language' : ''}`}
                      </small>

                      <h2>{text.title}</h2>
                      <p>{text.hint}</p>
                      <div className="suggestions">
                        {suggestions.map((q) => (
                          <button key={q} onClick={() => ask(q)}>
                            {q}
                            <span>↗</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    messages.map((m, i) => (
                      <div key={i} className={`message ${m.role}`}>
                        <div className="message-avatar">{m.role === 'assistant' ? '✳' : patient.name.slice(0, 1)}</div>
                        <div className="bubble">
                          <small>
                            {m.role === 'assistant'
                              ? `SWASTHVOICE · FROM SAVED RECORDS${m.translated ? ' · SARVAM TRANSLATE' : ''}`
                              : 'YOU'}
                          </small>
                          <p>{m.text}</p>
                          {m.role === 'assistant' && (
                            <button
                              className={`speak-button ${speakingText === m.text ? 'speaking' : ''}`}
                              onClick={() => (speakingText === m.text ? stopSpeaking() : speakAnswer(m.text, m.lang))}
                            >
                              {speakingText === m.text ? '■ Stop' : `▶ ${ASSISTANT_TEXT[m.lang]?.listen || text.listen}`}
                            </button>
                          )}
                        </div>
                      </div>
                    ))
                  )}
                  {answering && (
                    <div className="message assistant pending">
                      <div className="message-avatar">✳</div>
                      <div className="bubble typing" aria-label="Finding the answer">
                        <i />
                        <i />
                        <i />
                      </div>
                    </div>
                  )}
                </div>
                <div className="ask-controls">
                  <div className="assistant-mic">
                    {mic}
                    <span>
                      {listening ? 'Listening…' : voice.phase === 'transcribing' ? 'Writing down what you said…' : 'Tap to ask out loud'}
                    </span>
                    {messages.length > 0 && (
                      <button
                        className="text-button clear-chat"
                        onClick={() => {
                          stopSpeaking();
                          setChats((prev) => ({ ...prev, [patientId]: [] }));
                        }}
                      >
                        Clear chat
                      </button>
                    )}
                  </div>
                  <div className="ask-input">
                    <textarea
                      value={question}
                      onChange={(e) => setQuestion(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                          e.preventDefault();
                          ask();
                        }
                      }}
                      rows="2"
                      placeholder={text.placeholder}
                      aria-label="Your question"
                    />
                    <button
                      className="send-button"
                      onClick={() => ask()}
                      aria-label="Send question"
                      disabled={!question.trim() || listening}
                    >
                      ↑
                    </button>
                  </div>
                  <div className="ask-footer">
                    <span>Answers are retrieved from saved demo records.</span>
                    <button className="text-button" onClick={stopSpeaking}>
                      ■ Stop speaking
                    </button>
                  </div>
                </div>
              </div>
              <aside className="panel assistant-side">
                <span className="eyebrow">VOICE SETTINGS</span>
                <h3>Make it yours</h3>
                <label className="side-label">Choose language</label>
                {languageSelect}
                <div className="provider-card">
                  <span className="provider-dot" />
                  <b>{provider ? 'Sarvam voice mode' : 'Browser voice mode'}</b>
                  <small>{provider ? 'Saaras v4 · Bulbul v4 Flash' : 'Available where your browser supports speech'}</small>
                </div>
                <button className="secondary full" onClick={() => speakAnswer(testLine, builtIn || translated ? lang : 'en-IN')}>
                  Test spoken output
                </button>
                <button className="secondary full" onClick={stopSpeaking}>
                  Stop speaking
                </button>
                <p className="side-disclaimer">For questions about treatment, please follow guidance from your clinician.</p>
              </aside>
            </div>
          </section>
        )}
        {page === 'records' && (
          <section className="page">
            <PageHeading
              eyebrow="DEMO PATIENT HISTORY"
              title="Records that stay close."
              subtitle="Fictional demo records are stored on this device and appear here after confirmation."
            />
            <div className="records-toolbar panel">
              <div>
                <span className="eyebrow">PATIENT</span>
                {selector}
              </div>
              <div className="searchbox">
                <span>⌕</span>
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search this patient’s records" />
              </div>
              <div>
                <span className="eyebrow">TYPE</span>
                <select value={recordFilter} onChange={(e) => setRecordFilter(e.target.value)}>
                  <option>All</option>
                  <option>Consultation</option>
                  <option>Lab report</option>
                  <option>Pharmacy dispense</option>
                </select>
              </div>
              <button className="secondary" onClick={reset}>
                Reset demo data
              </button>
            </div>
            <div className="records-layout">
              <div className="record-list">
                <div className="timeline-label">
                  <span>{patient.name}</span>
                  <span>{patientRecords.length} records</span>
                </div>
                {visibleRecords.length === 0 && (
                  <p className="no-records">
                    {patientRecords.length ? 'No records match this search.' : 'No records yet. Save a consultation to add one.'}
                  </p>
                )}
                {visibleRecords.map((r) => (
                  <button
                    className={`record-item ${selectedRecord?.id === r.id ? 'selected' : ''}`}
                    key={r.id}
                    onClick={() => setSelectedId(r.id)}
                  >
                    <span className="timeline-line" />
                    <span className="record-icon">
                      <Icon name={r.type === 'Lab report' ? 'records' : 'doctor'} />
                    </span>
                    <span className="record-item-main">
                      <small>
                        {r.type.toUpperCase()} · {r.date}
                      </small>
                      <b>{r.complaint}</b>
                      <span>{isMissing(r.diagnosis) ? r.advice : r.diagnosis}</span>
                    </span>
                    <span className="record-arrow">→</span>
                  </button>
                ))}
              </div>
              <div className="panel record-detail">
                {selectedRecord ? (
                  <>
                    <span className="eyebrow">
                      {selectedRecord.type.toUpperCase()} · {selectedRecord.date}
                    </span>
                    <h2>{selectedRecord.complaint}</h2>
                    <span className="saved-badge">
                      {patient.abha ? `✓ Linked to ABHA ${patient.abha} (demo)` : '✓ Saved to SwasthVoice demo records'}
                    </span>
                    <div className="detail-grid">
                      {fields.map(([key, label]) => (
                        <div key={key}>
                          <small>{label}</small>
                          <b className={isMissing(selectedRecord[key]) ? 'none' : ''}>{selectedRecord[key] || MISSING}</b>{' '}
                        </div>
                      ))}{' '}
                    </div>
                    {medicinesOf(selectedRecord).length > 0 && (
                      <div className="medicine-list">
                        <small>Medicines</small>
                        {medicinesOf(selectedRecord).map((m, i) => (
                          <div key={i}>
                            <b>
                              {m.name} {!isMissing(m.dosage) && m.dosage}
                            </b>
                            <span>{[m.frequency, m.duration].filter((v) => !isMissing(v)).join(' · ') || 'No schedule recorded'}</span>
                          </div>
                        ))}
                      </div>
                    )}
                    <div className="patient-summary">
                      <div>
                        <b>Explain it to the patient</b>
                        <small>
                          A short summary in {languageName}
                          {sarvamConfigured ? '' : ' (more languages with a Sarvam key)'}, read aloud.
                        </small>
                      </div>
                      <div className="summary-actions">
                        {languageSelect}
                        <button className="primary" onClick={() => showSummary(selectedRecord)} disabled={summary?.loading}>
                          {summary?.loading && summary.recordId === selectedRecord.id ? 'Preparing…' : '▶ Patient summary'}
                        </button>
                      </div>
                      {summary?.recordId === selectedRecord.id && summary.text && (
                        <div className="summary-text">
                          <p lang={summary.lang}>{summary.text}</p>
                          <div>
                            <button
                              className="text-button"
                              onClick={() => (speakingText === summary.text ? stopSpeaking() : speakAnswer(summary.text, summary.lang))}
                            >
                              {speakingText === summary.text ? '■ Stop' : '▶ Play again'}
                            </button>
                            <button
                              className="text-button"
                              onClick={() =>
                                navigator.clipboard
                                  ?.writeText(summary.text)
                                  .then(() => setStatus('Summary copied. Paste it into a message to the patient.'))
                              }
                            >
                              Copy for WhatsApp / SMS
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                    {selectedRecord.transcript && (
                      <details className="source-text">
                        <summary>What was dictated</summary>
                        <p>{selectedRecord.transcript}</p>
                      </details>
                    )}
                    <p className="record-source">{selectedRecord.source} · Demo app, not a clinical record</p>
                  </>
                ) : (
                  <div className="detail-empty">
                    <span className="record-icon">
                      <Icon name="records" />
                    </span>
                    <h3>Select a record</h3>
                    <p>Choose a record in the timeline to see its details.</p>
                  </div>
                )}
              </div>
            </div>
          </section>
        )}
        {page === 'impact' && (
          <section className="page">
            <PageHeading
              eyebrow="PUBLIC HEALTH VIEW"
              title="When records flow, hotspots show."
              subtitle="What a district health team could see once clinics link visits to ABHA: de-identified counts, no names. Fictional figures; this week also counts records saved here."
            />
            <div className="impact-grid">
              <Metric
                number={records.filter((r) => patients.find((p) => p.id === r.patientId)?.abha).length}
                label="records linked to ABHA"
              />
              <Metric number={patients.filter((p) => p.registeredByVoice).length} label="patients registered by voice" />
              <Metric
                number={patients.filter((p) => records.filter((r) => r.patientId === p.id).length > 1).length}
                label="patients with repeat records"
              />
              <Metric number={allQuestions} label="patient questions answered" />
            </div>
            {hotspotList.length > 0 && (
              <div className="hotspot-alerts">
                {hotspotList.map((h) => (
                  <div className="hotspot" key={h.district + h.condition}>
                    <span className="hotspot-dot" />
                    <div>
                      <b>
                        {h.condition} in {h.district}: {h.now} cases this week
                      </b>
                      <small>
                        {h.ratio.toFixed(1)}× the usual {h.before} a week. Possible outbreak: alert the district surveillance officer.
                      </small>
                    </div>
                  </div>
                ))}
              </div>
            )}
            <div className="panel district-panel">
              <span className="eyebrow">CASES PER WEEK, LAST 4 WEEKS</span>
              <h3>By district and condition</h3>
              <div className="district-table" role="table">
                <div className="district-row head" role="row">
                  <span>District</span>
                  {CONDITIONS.map((c) => (
                    <span key={c}>{c}</span>
                  ))}
                </div>
                {DISTRICTS.map((d) => (
                  <div className="district-row" role="row" key={d}>
                    <b>{d}</b>
                    {CONDITIONS.map((c) => {
                      const weeks = weekly[d][c];
                      const top = Math.max(...weeks);
                      const hot = hotspotList.some((h) => h.district === d && h.condition === c);
                      return (
                        <span key={c} className={`spark-cell ${hot ? 'hot' : ''}`} title={`${weeks.join(', ')} cases`}>
                          <span className="spark-bars">
                            {weeks.map((n, i) => (
                              <i
                                key={i}
                                style={{
                                  height: `${Math.max(8, (n / top) * 100)}%`,
                                }}
                              />
                            ))}
                          </span>
                          {weeks[3]}
                        </span>
                      );
                    })}
                  </div>
                ))}
              </div>
              <p>A hotspot is flagged when this week has at least 15 cases and twice the average of the three weeks before.</p>
            </div>
            <div className="panel flow-panel">
              <span className="eyebrow">WHY VOICE FIXES ABHA ADOPTION</span>
              <h3>Four steps, all spoken</h3>
              <div className="flow">
                <div>
                  <span className="flow-n">01</span>
                  <span className="flow-icon">◖</span>
                  <b>Register</b>
                  <p>Patients say their name, age and town. No forms, in any of 11 languages.</p>
                </div>
                <i>→</i>
                <div>
                  <span className="flow-n">02</span>
                  <span className="flow-icon">✎</span>
                  <b>Record</b>
                  <p>Doctors, pharmacies and labs speak instead of typing into portals. Every visit lands on the ABHA.</p>
                </div>
                <i>→</i>
                <div>
                  <span className="flow-n">03</span>
                  <span className="flow-icon">⌕</span>
                  <b>Ask</b>
                  <p>Patients ask out loud instead of carrying PDFs, so they keep coming back.</p>
                </div>
                <i>→</i>
                <div>
                  <span className="flow-n">04</span>
                  <span className="flow-icon">◎</span>
                  <b>Detect</b>
                  <p>Repeat, verified records give the health system early outbreak signals and better policy data.</p>
                </div>
              </div>
            </div>
            <div className="small-note">
              Prototype: ABHA numbers are samples and nothing is sent to ABDM. A real deployment would link records through the ABDM Health
              Information Provider APIs with patient consent.
            </div>
          </section>
        )}
        {page === 'settings' && (
          <section className="page settings-page">
            <PageHeading
              eyebrow="VOICE PREFERENCES"
              title="Voice that feels familiar."
              subtitle="Choose how SwasthVoice listens and speaks during the demo."
            />
            <div className="panel settings-panel">
              <div>
                <span className="eyebrow">LANGUAGE</span>
                <h3>Choose your language</h3>
                <p>This setting is used for speech recognition and spoken responses.</p>
              </div>
              {languageSelect}
            </div>
            <div className="panel settings-panel">
              <div>
                <span className="eyebrow">SARVAM AI</span>
                <h3>{provider ? 'Sarvam voice mode' : 'Browser voice mode'}</h3>
                <p>
                  {sarvamConfigured
                    ? 'Audio and answers go to Sarvam (Saaras v4 for listening, Bulbul v4 Flash for speaking). If Sarvam is unavailable, the app switches to browser voice.'
                    : 'Your browser is handling speech, and may send audio to its own provider to do so. Add a Sarvam API key to the server for better Hindi and Kannada, including a Kannada voice.'}
                </p>
              </div>
              <span className="provider-pill">● {provider ? 'Sarvam' : 'Browser'}</span>
            </div>
            {sarvamConfigured && (
              <div className="panel products-panel">
                <span className="eyebrow">SARVAM PRODUCTS IN USE</span>
                <ul>
                  {SARVAM_PRODUCTS.map(([name, use]) => (
                    <li key={name}>
                      <b>{name}</b>
                      <span>{use}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
            <div className="panel settings-panel">
              <div>
                <span className="eyebrow">TRY IT</span>
                <h3>Test spoken output</h3>
                <p>Hear a short sample in your selected language.</p>
              </div>
              <div className="button-pair">
                <button className="secondary" onClick={() => speakAnswer(testLine, builtIn || translated ? lang : 'en-IN')}>
                  ▶ Test voice
                </button>
                <button className="secondary" onClick={stopSpeaking}>
                  ■ Stop speaking
                </button>
              </div>
            </div>
            <div className="small-note">
              Speech recognition accuracy varies by browser, device, language, and accent. You can always type or edit the transcript.
            </div>
          </section>
        )}
        <footer className="footer">
          <span>✳ SwasthVoice</span>
          <span>Hackathon prototype · fictional data · not a clinical system</span>
          <span>Local demo storage</span>
        </footer>
      </main>
    </div>
  );
}
function Metric({ number, label }) {
  return (
    <div className="metric">
      <b>{Number.isInteger(number) ? number : number.toFixed(0)}</b>
      <span>{label}</span>
    </div>
  );
}
function Workflow({ icon, number, title, text, action, onClick }) {
  return (
    <button className="workflow-card" onClick={onClick}>
      <div className="workflow-top">
        <span className="workflow-icon">
          <Icon name={icon} />
        </span>
        <span className="workflow-number">{number}</span>
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      <span className="workflow-action">
        {action} <b>↗</b>
      </span>
    </button>
  );
}
function PageHeading({ eyebrow, title, subtitle }) {
  return (
    <div className="page-heading">
      <span className="eyebrow">{eyebrow}</span>
      <h1>{title}</h1>
      <p>{subtitle}</p>
    </div>
  );
}
export default App;
