# SwasthVoice

**ABHA, one voice away. Register, record and retrieve health records just by speaking, in 11 Indian languages.**

Built for the **Sarvam Year-End Hackathon 2026** (Open Initiative track).

- **Live demo:** https://swasthvoice.onrender.com (free hosting: the first load can take ~50 s to wake up)
- **Demo video:** [demo/swasthvoice-demo.mp4](demo/swasthvoice-demo.mp4)

## The problem: ABHA accounts exist, but stay empty

India has created about **94 crore ABHA (Ayushman Bharat Health Account) IDs**. The idea is that every visit to a clinic, pharmacy or lab is added to the patient's ABHA, building a national digital public infrastructure for health: verifiable patients, early detection of disease hotspots, and better data for health policy.

In practice it was one mass registration. Records are rarely added after that:

- **Patients** don't come back to it. Carrying PDFs, handling OTPs and using portals is hard, especially for older and low-literacy people.
- **Doctors, clinics, pharmacies and labs** don't have time to type every visit into a portal and link it to the right account.
- **The government's health DPI** is delayed, because without repeat records there are no verifiable patients and no useful public-health signal.

## The idea: make every step a voice step

People across India have very different levels of comfort with phones and portals, but everyone can speak. SwasthVoice makes each step of ABHA something you say out loud:

1. **Register:** the patient says *"मेरा नाम सुनीता देवी है, मेरी उम्र 45 साल है, मैं पटना से हूँ"* ("My name is Sunita Devi, I am 45, I'm from Patna"). Sarvam-105B fills in the profile, and it gets an ABHA-linked record (demo).
2. **Record:** the doctor, pharmacist or lab technician speaks the visit in any Indian language. Sarvam-105B fills in the form, they check it, and it is saved to the patient's ABHA. No typing, no photographing paper.
3. **Ask:** the patient asks *"நான் எந்த மருந்து சாப்பிட வேண்டும்?"* ("Which medicine should I take?") and hears the answer from their own records in their language. No PDFs, no OTPs.
4. **Detect:** because visits are now recorded and linked, a district health team sees de-identified case counts and automatic **hotspot alerts** (e.g. fever in Patna at 2.8× the usual weekly count).

> Prototype with fictional patients. **ABHA numbers are samples and nothing is sent to ABDM**: real ABHA creation and record linking need Aadhaar or mobile verification, patient consent, and approved access to the ABDM (Ayushman Bharat Digital Mission) Health Information Provider APIs. It is not a medical device and is not clinically validated. A clinician checks every record before it is saved.

## Sarvam AI products used

| Product | What it does in SwasthVoice | Code |
| --- | --- | --- |
| **Saaras v4** (speech to text) | Hears voice registration, the doctor's dictation and the patient's spoken questions, in 11 languages. Long dictation is sent in 27-second parts. | [server/api.js](server/api.js), [src/hooks/useVoiceInput.js](src/hooks/useVoiceInput.js) |
| **Bulbul v4 Flash** (text to speech) | Reads answers and take-home summaries aloud, with a native voice per language (e.g. `ritu_hi_medical`, `nila_ta_customer`). | [server/api.js](server/api.js) |
| **Sarvam-105B** (chat) | Turns free dictation into the consultation form (symptoms, diagnosis, each medicine with its own dose, frequency and duration, advice, follow-up), and spoken self-registration into a patient profile. | [server/api.js](server/api.js) |
| **Sarvam Translate** (`sarvam-translate:v1`) | Answers, take-home summaries and the patient screen in Tamil, Telugu, Bengali, Marathi, Gujarati, Malayalam, Punjabi and Odia. | [src/services/assistantService.js](src/services/assistantService.js) |
| **Text language identification** | Notices which language the patient typed in and answers in that language. | [src/services/assistantService.js](src/services/assistantService.js) |

## Languages

English, हिन्दी, ಕನ್ನಡ, தமிழ், తెలుగు, বাংলা, मराठी, ગુજરાતી, മലയാളം, ਪੰਜਾਬੀ, ଓଡ଼ିଆ.

English, Hindi and Kannada also work **without** a Sarvam key: built-in rules understand dictation and answer questions in those three languages, using the browser's own speech. The other eight need Sarvam.

## How it works

```mermaid
flowchart LR
  R[Patient says name, age, town] -->|Saaras v4 + Sarvam-105B| P[(ABHA-linked profile)]
  A[Doctor, pharmacy or lab dictates] -->|Saaras v4| B[Transcript]
  B -->|Sarvam-105B| C[Draft form]
  C --> D{Doctor checks and edits}
  D -->|Save and link to ABHA| E[(Patient record)]
  E --> K[De-identified counts and hotspot alerts]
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

1. **Register by voice:** in **Doctor consultation**, choose **＋ Register patient**, tap **Speak** and say your name, age and town in any Indian language. Tap **Fill in my details**, then **Create ABHA-linked profile**.
2. **Record a visit:** tap the big microphone and speak the visit, or choose **Load typed example**. Tap **Fill in the form**, pick the record type (consultation, pharmacy or lab), check the fields, then **Save and link to ABHA**.
3. **Patient records:** open the record, pick a language and tap **▶ Patient summary** to hear it explained. **Copy for WhatsApp / SMS** puts the text on the clipboard.
4. **Patient assistant:** pick a language, tap the big microphone and ask "What medicines do I need to take?"
5. **Public health:** see this week's case counts by district and the hotspot alerts. A fever visit saved for a Patna patient adds to Patna's count.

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
