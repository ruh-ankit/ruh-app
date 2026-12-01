// Production stage names in the person's language (Ankit 1 Dec: "stage names in Hindi and Bengali").
// The saved value never changes (DYE, STITCH …); only what is shown. English = normal case (fmtName). A new stage not in the list shows in English.
import { lang } from '../../shared/words.js';
import { fmtName } from '../../shared/format.js';

const ST = {
  'DYE': { hi: 'रंगाई', bn: 'রং করা' },
  'COMPUTER EMB': { hi: 'कंप्यूटर कढ़ाई', bn: 'কম্পিউটার এমব্রয়ডারি' },
  'MACHINE EMB': { hi: 'मशीन कढ़ाई', bn: 'মেশিন এমব্রয়ডারি' },
  'HAND EMB': { hi: 'हाथ की कढ़ाई', bn: 'হাতের এমব্রয়ডারি' },
  'KATHA': { hi: 'कांथा', bn: 'কাঁথা' },
  'STONE': { hi: 'स्टोन', bn: 'স্টোন' },
  'TATAL': { hi: 'टाटल', bn: 'টাটাল' },
  'STITCH': { hi: 'सिलाई', bn: 'সেলাই' },
  'FINISHING': { hi: 'फिनिशिंग', bn: 'ফিনিশিং' },
  'QC': { hi: 'QC', bn: 'QC' },
  'PACKING': { hi: 'पैकिंग', bn: 'প্যাকিং' },
};
/** "DYE" → "Dye" / "रंगाई" / "রং করা" */
export function stageName(s) {
  const k = String(s ?? '').trim().replace(/\s+/g, ' ').toUpperCase(), l = lang();
  return (l === 'hi' || l === 'bn') && ST[k] ? ST[k][l] : fmtName(s);
}
