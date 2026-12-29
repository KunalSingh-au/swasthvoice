// De-identified weekly counts a health department would see once clinics link records to ABHA.
// Fictional figures for the demo; the current week also counts records saved in this browser.
export const DISTRICTS = ['Patna', 'Jaipur', 'Ahmedabad', 'Bengaluru Urban', 'Madurai'];
export const CONDITIONS = ['Fever', 'Cough', 'Diarrhoea', 'Rash'];
// counts[district][condition] = last 4 weeks, oldest first
export const WEEKLY = {
  Patna: { Fever: [21, 24, 22, 63], Cough: [18, 20, 19, 31], Diarrhoea: [9, 8, 11, 10], Rash: [3, 4, 2, 3] },
  Jaipur: { Fever: [14, 15, 13, 16], Cough: [22, 19, 24, 23], Diarrhoea: [7, 6, 8, 7], Rash: [2, 3, 3, 2] },
  Ahmedabad: { Fever: [17, 16, 18, 19], Cough: [15, 17, 16, 15], Diarrhoea: [12, 14, 13, 38], Rash: [4, 3, 5, 4] },
  'Bengaluru Urban': { Fever: [25, 23, 26, 24], Cough: [30, 28, 31, 29], Diarrhoea: [10, 9, 11, 10], Rash: [6, 5, 7, 6] },
  Madurai: { Fever: [12, 13, 11, 14], Cough: [9, 10, 8, 9], Diarrhoea: [6, 5, 7, 6], Rash: [8, 7, 9, 21] },
};
const KEYWORDS = {
  Fever: /fever|बुखार|ಜ್ವರ|காய்ச்சல்|జ్వరం|জ্বর|ताप|તાવ|പനി|ਬੁਖਾਰ|ଜ୍ୱର/i,
  Cough: /cough|खांसी|खाँसी|ಕೆಮ್ಮು|இருமல்|దగ్గు|কাশি|खोकला|ઉધરસ|ചുമ|ਖੰਘ|କାଶ/i,
  Diarrhoea: /diarr|loose motion|दस्त|ಅತಿಸಾರ|வயிற்றுப்போக்கு/i,
  Rash: /rash|चकत्त|ದದ್ದು|தடிப்பு/i,
};
export const conditionsIn = (record) =>
  CONDITIONS.filter((c) => KEYWORDS[c].test([record.complaint, record.symptoms, record.diagnosis].join(' ')));
/** A hotspot: this week is at least twice the average of the three weeks before, with 15+ cases. */
export function hotspots(table) {
  const found = [];
  for (const district of Object.keys(table))
    for (const condition of CONDITIONS) {
      const weeks = table[district][condition];
      const before = (weeks[0] + weeks[1] + weeks[2]) / 3;
      const now = weeks[3];
      if (now >= 15 && now >= 2 * before) found.push({ district, condition, now, before: Math.round(before), ratio: now / before });
    }
  return found.sort((a, b) => b.ratio - a.ratio);
}
