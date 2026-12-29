import test from 'node:test';
import assert from 'node:assert/strict';
import { answerPatientQuestion, structureTranscript, MISSING } from '../src/utils/clinical.js';
import { EXAMPLES, SUGGESTIONS } from '../src/data/lexicon.js';
import { seedRecords } from '../src/data/demoData.js';

const unpunctuated = (text) => text.replace(/[.।]/g, '').toLowerCase();
const para = { name: 'Paracetamol', dosage: '650 mg', frequency: 'Twice daily', duration: '3 days' };

for (const [label, change] of [
  ['punctuated', (t) => t],
  ['unpunctuated', unpunctuated],
]) {
  test(`English dictation, ${label}`, () => {
    const d = structureTranscript(change(EXAMPLES['en-IN']));
    assert.equal(d.symptoms, 'Fever, Throat pain');
    assert.equal(d.duration, '3 days');
    assert.equal(d.diagnosis, 'Acute pharyngitis');
    assert.deepEqual(d.medicines, [para, { name: 'Cetirizine', dosage: '10 mg', frequency: 'Once daily', duration: '5 days' }]);
    assert.equal(d.advice, 'Warm fluids and rest');
    assert.equal(d.followUp, 'If symptoms persist');
  });
  for (const lang of ['hi-IN', 'kn-IN'])
    test(`${lang} dictation, ${label}`, () => {
      const d = structureTranscript(change(EXAMPLES[lang]));
      assert.equal(d.symptoms, 'Fever, Throat pain');
      assert.equal(d.duration, '3 days');
      assert.equal(d.diagnosis, 'Viral fever');
      assert.deepEqual(d.medicines, [para]);
      assert.notEqual(d.advice, MISSING);
      assert.equal(d.followUp, 'In 5 days');
    });
}

test('denied symptoms are not recorded', () => {
  assert.equal(structureTranscript('Patient denies fever, cough or vomiting but has headache for 2 days').symptoms, 'Headache');
  assert.equal(structureTranscript('no fever and no cough').symptoms, MISSING);
});
test('missing details are never borrowed from another medicine', () => {
  const { medicines } = structureTranscript('Prescribe paracetamol 650 mg and azithromycin 500 mg once daily for 3 days');
  assert.deepEqual(medicines[0], { name: 'Paracetamol', dosage: '650 mg', frequency: MISSING, duration: MISSING });
  assert.equal(medicines[1].duration, '3 days');
});
test('unlisted medicines are captured; stopped and allergic ones are not prescribed', () => {
  assert.equal(structureTranscript('Prescribe ramipril 2.5 mg at night for 1 month').medicines[0].name, 'Ramipril');
  assert.equal(structureTranscript('Prescribe ramipril 2.5 mg at night').medicines[0].dosage, '2.5 mg');
  assert.deepEqual(structureTranscript('Patient is allergic to amoxicillin. Stop aspirin.').medicines, []);
});
test('intervals are not mistaken for treatment duration', () => {
  assert.deepEqual(structureTranscript('Prescribe paracetamol 500 mg every six hours for two days').medicines[0], {
    name: 'Paracetamol',
    dosage: '500 mg',
    frequency: 'Every 6 hours',
    duration: '2 days',
  });
});
test('text without clinical content stays unidentified', () => {
  const d = structureTranscript('hello how are you');
  assert.equal(d.symptoms, MISSING);
  assert.deepEqual(d.medicines, []);
  assert.equal(d.diagnosis, MISSING);
});

const mine = seedRecords.filter((r) => r.patientId === 'SV-2048');
test('suggested questions are answered in every language', () => {
  const expected = [/Amlodipine|एम्लोडिपिन|ಅಮ್ಲೋಡಿಪಿನ್/, /20\d\d/, /104/, /salt|नमक|ಉಪ್ಪು/];
  for (const [lang, questions] of Object.entries(SUGGESTIONS))
    questions.forEach((q, i) => assert.match(answerPatientQuestion(q, mine, lang), expected[i], `${lang}: ${q}`));
});
test('questions route to the right answer', () => {
  assert.doesNotMatch(answerPatientQuestion('is my medicine available', mine), /lab/i);
  assert.match(answerPatientQuestion('how long should I take the medicine', mine), /does not say how long/);
  assert.match(answerPatientQuestion('when should I come back', mine), /2 weeks/);
  assert.match(answerPatientQuestion('what is the weather', mine), /I can tell you/);
  assert.match(answerPatientQuestion('मुझे कौन सी दवा लेनी है', [], 'hi-IN'), /नहीं मिली/);
});
