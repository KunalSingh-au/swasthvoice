# SwasthVoice

**Your health records. Your language. Your voice.**

SwasthVoice is a voice-first healthcare record assistant prototype for a small clinic. Doctors can dictate a consultation, review a locally structured clinical draft, edit it, and save it to fictional patient history. Patients can ask questions and retrieve answers from the selected patient's saved records.

> Hackathon prototype using fictional demo data. It is not clinically validated, does not replace a clinician, and does not connect to ABHA or ABDM. A clinician must review and confirm every consultation draft.

## Features

- Doctor consultation flow with browser microphone recognition and editable transcript.
- Rule-based local extraction in English, Hindi and Kannada: symptoms, duration, diagnosis, any number of medicines (strength, frequency, duration), advice, and follow-up. Works without punctuation. Missing fields remain **Not identified**.
- Patient assistant that answers from the selected patient's records in English, Hindi or Kannada, and speaks the answer when a voice is available. Each patient has a separate conversation.
- Add your own (fictional) patients.
- LocalStorage persistence, patient timeline, record search, prototype metrics, and reset demo data.
- Optional server-side Sarvam proxy: Saaras v4 ASR and Bulbul v4 Flash TTS. The API key is never sent to the browser.
- Responsive desktop and mobile interface.

## Simple workflow diagrams

### Doctor consultation

```mermaid
flowchart LR
  A[Choose patient and language] --> B[Speak into microphone]
  B --> C[Transcript appears]
  C --> D[Local deterministic extraction]
  D --> E[Edit clinical draft]
  E --> F{Clinician confirms?}
  F -->|Yes| G[Save to this device]
  G --> H[Patient record timeline]
  F -->|No| E
```

### Voice provider and fallback

```mermaid
flowchart TD
  A[Microphone request] --> B{Sarvam key configured?}
  B -->|Yes| C[Saaras v4 via protected server proxy]
  C -->|Error or unavailable| D[Browser SpeechRecognition]
  B -->|No| D
  E[Assistant answer text] --> F{Sarvam key configured?}
  F -->|Yes| G[Bulbul v4 Flash via protected server proxy]
  G -->|Error or unavailable| H[Browser speechSynthesis]
  F -->|No| H
  D --> I[Editable transcript]
  H --> J[Answer remains visible as text]
```

### Patient question

```mermaid
flowchart LR
  A[Patient asks a question] --> B[Local intent rules]
  B --> C[Search selected patient's LocalStorage records]
  C --> D[Build answer from matching record]
  D --> E[Show answer]
  D --> F[Speak answer when supported]
```

## Technology and architecture

- React, Vite, JavaScript, CSS
- LocalStorage for prototype data
- Browser `SpeechRecognition` / `webkitSpeechRecognition` and `speechSynthesis` as no-key defaults
- Optional Express proxy reads `SARVAM_API_KEY` from server environment. Client code only calls `/api/voice/*`.
- No LLM is used for medical structuring, symptom or diagnosis extraction, patient intent, or record retrieval.

```text
src/
  data/demoData.js                 Fictional patients and sample records
  pages/App.jsx                    Main app flows and page navigation
  services/voiceService.js         Provider routing and speech interface
  services/speechRecognitionService.js
  services/speechSynthesisService.js
  services/sarvamService.js        Browser-to-proxy requests (no secret)
  hooks/useVoiceInput.js           Microphone handling for both providers
  data/lexicon.js                  English / Hindi / Kannada vocabulary
  utils/clinical.js                Deterministic extraction and record Q&A
server/api.js                      Key-protected Sarvam proxy
server/index.js                    Static server for the built app
```

## Run locally

1. Install Node.js 20 or newer.
2. Install dependencies: `npm install`
3. Start Vite: `npm run dev`
4. Open the URL printed by Vite (typically `http://localhost:5173`). The voice API runs inside the same dev server.
5. Allow microphone permission when prompted. Use Chrome or Edge for the best chance of browser speech recognition support; availability and language accuracy vary by browser/device.

For Sarvam voice, copy `.env.example` to `.env`, add your key and restart. Run the tests with `npm test`; run the production build with `npm run preview`.

Browser voice mode requires no API key. Chrome may send microphone audio to Google for recognition. In a secure context such as localhost, microphone access is provided by the user's browser; Docker does not access the microphone itself.

## Run with Docker Compose

```sh
docker compose up --build
```

Open `http://localhost:3000`. Docker needs no `.env` file and starts in browser voice mode. Microphone permission is still granted by the browser on the host device. For optional Sarvam mode, set `SARVAM_API_KEY` in the shell or `.env` file before starting Compose. Do not commit `.env` or the real key.

## Demo in three minutes

1. Open **Doctor consultation** and choose Ramesh Kumar or another demo patient.
2. Pick English (India), Hindi, or Kannada. Tap the microphone and speak a consultation. If the browser blocks speech recognition, allow microphone access or choose **Load typed example** (clearly marked as typed demo text).
3. Select **Organize clinical draft**, review and edit fields, then **Confirm and save record**.
4. Go to **Patient assistant**, choose the same patient, ask “What medicines do I need to take?” and select **Listen to answer**.
5. Open **Patient records** to show the saved timeline entry.

## Voice implementation and limitations

- Browser mode uses actual Web Speech API recognition when available; it does not fake recording. Unsupported browsers receive a text editor fallback.
- Browser speech synthesis speaks responses when the browser provides it. Text remains visible if audio is unavailable.
- With a server-side `SARVAM_API_KEY`, the proxy uses Sarvam `saaras:v4` for captured microphone audio and `bulbul:v4-flash` for spoken output. Sarvam accepts 30 seconds per request, so longer dictation is sent in 27-second parts; a word spoken exactly at a boundary may be cut. After a Sarvam recognition error, the next tap uses browser recognition. TTS errors fall back to browser speech synthesis.
- Most computers, including Macs, have no Kannada system voice. Without Sarvam, Kannada answers appear as text only.
- Hindi and Kannada wording has not been reviewed by a native-speaking clinician. Advice or diagnoses outside the built-in phrase list are shown in the words the clinician used.
- The server listens on this computer only unless `HOST` is set, and limits voice requests to 40 a minute per visitor.
- Indian-language recognition quality and available voices vary. This prototype does not claim perfect accuracy for any language or accent.
- LocalStorage is not an encrypted medical database. Data is fictional and stays in the browser profile for this demo.

## Safety and prototype limits

All sample names, IDs, histories, and records are fictional. Extracted notes are drafts, not prescriptions or medical advice. Extraction uses deterministic phrase rules and may miss or misread clinical language; a clinician must inspect every field. Patient answers are assembled only from the currently selected patient's available demo records. No ABHA/ABDM, clinic system, cloud database, real patient data upload, or clinical validation is implemented.

## Future roadmap

- Improve local-language phrase coverage with clinician-reviewed test transcripts.
- Add explicit data export and per-patient consent flows before any real-world data use.
- Replace browser-only persistence with an appropriately secured backend only after privacy and clinical governance review.
