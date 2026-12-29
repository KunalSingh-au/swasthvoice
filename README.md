# SwasthVoice

**The doctor speaks. The record writes itself. The patient asks in their own language.**

SwasthVoice is a voice-first record assistant for small clinics in India. A doctor dictates the visit in any Indian language, mixed with English if they like. Sarvam-105B fills in a structured consultation form, the doctor checks it, and it is saved. Later the patient asks questions out loud ("मुझे कौन सी दवा लेनी है?", "எனக்கு என்ன மருந்து?") and hears the answer in their own language. The answer is built from their saved records only.

Built for the **Sarvam Year-End Hackathon 2026**.

- **Live demo:** https://swasthvoice.onrender.com (free hosting: the first load can take ~50 s to wake up)
- **Demo video:** [demo/swasthvoice-demo.mp4](demo/swasthvoice-demo.mp4)

> Prototype with fictional patients. It is not a medical device, is not clinically validated and does not connect to ABHA/ABDM. A clinician checks every record before it is saved.

## Sarvam AI products used

| Product | What it does in SwasthVoice | Code |
| --- | --- | --- |
| **Saaras v4** (speech to text) | Hears the doctor's dictation and the patient's spoken questions, in 11 languages. Long dictation is sent in 27-second parts. | [server/api.js](server/api.js), [src/hooks/useVoiceInput.js](src/hooks/useVoiceInput.js) |
| **Bulbul v4 Flash** (text to speech) | Reads answers and take-home summaries aloud, with a native voice per language (e.g. `ritu_hi_medical`, `nila_ta_customer`). | [server/api.js](server/api.js) |
| **Sarvam-105B** (chat, structured output) | Turns free dictation into the consultation form: symptoms, diagnosis, each medicine with its own dose, frequency and duration, advice, follow-up. | [server/api.js](server/api.js) |
| **Sarvam Translate** (`sarvam-translate:v1`) | Answers, take-home summaries and the patient screen in Tamil, Telugu, Bengali, Marathi, Gujarati, Malayalam, Punjabi and Odia. | [src/services/assistantService.js](src/services/assistantService.js) |
| **Text language identification** | Notices which language the patient typed in and answers in that language. | [src/services/assistantService.js](src/services/assistantService.js) |

## Languages

English, हिन्दी, ಕನ್ನಡ, தமிழ், తెలుగు, বাংলা, मराठी, ગુજરાતી, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ.

English, Hindi and Kannada also work **without** a Sarvam key: built-in rules understand dictation and answer questions in those three languages, using the browser's own speech. The other eight need Sarvam.

## How it works

```mermaid
flowchart LR
  A[Doctor dictates, any language] -->|Saaras v4| B[Transcript]
  B -->|Sarvam-105B, structured output| C[Draft form]
  C --> D{Doctor checks and edits}
  D -->|Save| E[(Patient record)]
  F[Patient asks, any language] -->|Saaras v4 + language ID| G[Question]
  G -->|Sarvam Translate| H[Look up in this patient's records only]
  E --> H
  H -->|Sarvam Translate| I[Answer in patient's language]
  I -->|Bulbul v4 Flash| J[Spoken answer]
```

**Safety by design**

- The language model only fills in a form, and the doctor checks every field. Anything not said stays "Not identified" and is highlighted.
- Patient answers are never written by a language model. The facts come from the saved record through fixed rules, and Sarvam Translate only changes the language. The app cannot make up a dose.
- If any Sarvam call fails, the app falls back to built-in rules and browser speech, and says so.
- The API key stays on the server. Every Sarvam route has a per-visitor rate limit and a daily cap (`DAILY_SARVAM_LIMIT`, default 3000).

## Try it in one minute

1. **Doctor consultation:** tap the microphone and speak a visit, or choose **Load typed example**. Tap **Fill in the form**, check the fields, then **Confirm and save record**.
2. **Patient records:** open the record, pick a language and tap **▶ Patient summary** to hear it explained. **Copy for WhatsApp / SMS** puts the text on the clipboard.
3. **Patient assistant:** pick a language, tap the big microphone and ask "What medicines do I need to take?"

## Run it locally

Needs Node.js 20.12 or newer and Chrome or Edge.

```sh
npm install
cp .env.example .env     # then put your key from https://indus.sarvam.ai/key-management in SARVAM_API_KEY
npm run dev              # open the printed URL, usually http://localhost:5173
```

Without a key the app runs in browser voice mode (English, Hindi, Kannada). `npm test` runs the extraction and answer tests. `npm run preview` builds and serves the production version on port 3000.

## Deploy (free) on Render

1. Push this repo to GitHub.
2. On [render.com](https://render.com): **New → Blueprint**, pick the repo. Render reads [render.yaml](render.yaml).
3. Paste your Sarvam key when asked for `SARVAM_API_KEY`, then deploy. Microphone access works because Render serves over HTTPS.

The free plan sleeps when idle, so the first visit can take about a minute.

## Project layout

```text
server/api.js                      Sarvam proxy: Saaras, Bulbul, Sarvam-105B, Translate, language ID
server/index.js                    Serves the built app and the API
src/pages/App.jsx                  Screens
src/services/assistantService.js   Drafts, answers, summaries and translation
src/services/sarvamService.js      Browser calls to the proxy (never sees the key)
src/hooks/useVoiceInput.js         Microphone handling for Sarvam and browser speech
src/utils/clinical.js              Built-in rules for English, Hindi and Kannada
src/data/lexicon.js                Vocabulary and the language list
test/clinical.test.js              Tests
```

## Limits

- Records are kept in the browser (localStorage), unencrypted. Use made-up patients only.
- The Hindi and Kannada built-in phrases, and the translated text, have not been reviewed by native-speaking clinicians.
- Speech recognition quality varies with microphone, accent and background noise. The transcript can always be edited.
