// RUH SHELL — the only place numbers, money, quantities, dates and times are formatted (common point 30 Nov 2026 12:20).
// Apps never call toLocaleString / Intl themselves (scripts/check.mjs fails if they do).
//   fmtNum(125000)          → "1,25,000"        (Indian commas; up to 3 decimals, no trailing zeros)
//   fmtQty(120, 'PCS')      → "120 pcs"         (one spelling per unit, small letters; no unit → "others")
//   fmtName('SHREE GROUP')  → "Shree Group"     plural(2, 'line', 'lines') → "2 lines"
//   fmtMoney(125000)        → "₹1,25,000"       fmtMoney(8008000, { short: true }) → "₹80.08 L" (dashboard cards only)
//   fmtMoney(1234.5, { paise: true }) → "₹1,234.50"  (printed PO / GRN)
//   fmtDate('2026-11-30')   → "30 Nov 2026"     fmtDay → "30 Nov"   fmtTime(new Date()) → "12:20 pm"
import { lang } from './words.js';

const NF = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });
const NF2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
export const fmtNum = (v) => NF.format(Math.round(n(v) * 1000) / 1000);
/** one spelling per unit (clean-screen rule 3): PCS / PC / PIECES / NOS → "pcs", MTR / MTRS / METER → "mtr" … ;
 *  blank or "No UOM" → "others" (never shown as "No UOM"; apps report such items to Ankit) */
const UNIT = { pcs: ['pcs', 'pc', 'pcs.', 'piece', 'pieces', 'nos', 'no', 'no.', 'pce'], mtr: ['mtr', 'mtrs', 'meter', 'meters', 'metre', 'metres', 'mts', 'mt', 'm'],
  sets: ['set', 'sets'], kg: ['kg', 'kgs', 'kilo'], gm: ['gm', 'gms', 'gram', 'grams', 'g'], rolls: ['roll', 'rolls'], pairs: ['pair', 'pairs'], yds: ['yd', 'yds', 'yard', 'yards'] };
const UMAP = {}; Object.entries(UNIT).forEach(([k, l]) => l.forEach((x) => { UMAP[x] = k; }));
export const unitText = (u) => { const s = String(u ?? '').trim().toLowerCase().replace(/\s+/g, ' '); return !s || s === 'no uom' || s === 'uom' || s === 'undefined' || s === 'null' || s === '-' ? 'others' : UMAP[s] || s; };
export const fmtQty = (v, u) => fmtNum(v) + ' ' + unitText(u);
/** names in normal case (rule 1): "SHREE GROUP" → "Shree Group", "COMMON STOCK" → "Common stock"; codes and numbers stay as they are */
const KEEP = new Set(['PO', 'GRN', 'GST', 'GSTIN', 'HSN', 'LLP', 'ID', 'XL', 'XXL', 'XS', 'UK', 'USA', 'SMS', 'PDF', 'CSV', 'KG', 'RCV', 'JC', 'BKC', 'MIS', 'OG', 'AC', 'SKU', 'RUH', 'FD', 'PCS', 'MTR']);   // OG / AC: item short forms stay in capitals (Ankit's item list 11 Dec)
const SPECIAL = { 'COMMON STOCK': 'Common stock', 'NO UOM': 'Others' };
export const fmtName = (v) => { const s = String(v ?? '').trim().replace(/\s+/g, ' '); if (!s || /[a-z]/.test(s)) return s;
  if (SPECIAL[s]) return SPECIAL[s];
  // a short word with no vowel is an initial / short form and stays in capitals: NH Mondal, SK Jabid, SKC, MD (H2, Ankit 1 Dec)
  return s.split(' ').map((w) => (/\d/.test(w) || KEEP.has(w.replace(/[^A-Z]/g, '')) || /^[A-Z]\.?$/.test(w) || /^[B-DF-HJ-NP-TV-XZ]{2,4}\.?$/.test(w) ? w
    : w.toLowerCase().replace(/(^|[-/(&'.])([a-z\u00C0-\u024F])/g, (m, a, b) => a + b.toUpperCase()))).join(' '); };
/** "1 line" / "2 lines" (rule 2) */
export const plural = (n, one, many) => fmtNum(n) + ' ' + (Number(n) === 1 ? one : many);
/** several units in one line: { PCS: 120, MTR: 35.5 } → "120 pcs · 35.5 mtr" (pcs first, then the biggest) */
export const fmtQtys = (o, sep = ' · ') => Object.keys(o).filter((k) => n(o[k])).sort((a, b) => (/^pcs$/i.test(a) ? -1 : /^pcs$/i.test(b) ? 1 : n(o[b]) - n(o[a])))
  .map((k) => fmtQty(o[k], k)).join(sep) || '0';
export function fmtMoney(v, o = {}) {
  const x = n(v), neg = x < 0 ? '−' : '', a = Math.abs(x);
  if (o.short) {
    if (a >= 1e7) return neg + '₹' + NF2.format(a / 1e7) + ' Cr';
    if (a >= 1e5) return neg + '₹' + NF2.format(a / 1e5) + ' L';
  }
  const r = Math.round(a * 100) / 100;
  return neg + '₹' + (o.paise || !Number.isInteger(r) ? NF2.format(r) : NF.format(r));   // ₹1,98,292.50 — paise always 2 digits
}
const MON = {
  en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
  hi: ['जन', 'फ़र', 'मार्च', 'अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस'],
  bn: ['জানু', 'ফেব্রু', 'মার্চ', 'এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে'],
};
const mon = (m, en) => ((en ? MON.en : MON[lang()] || MON.en)[m - 1] || '');
/** "30 Nov 2026"; en = true for papers that go out of Ruh (PO, GRN) */
// a plain date ("2026-12-01") stays as it is; a timestamp ("2026-11-30T18:56:00Z" / "+00") is turned into the INDIA day first (T4, 1 Dec:
// orders made after midnight showed the UTC day)
const istDay = (v) => { const t = String(v || ''); if (/^\d{4}-\d\d-\d\d$/.test(t) || !/^\d{4}-\d\d-\d\d[T ]\d/.test(t)) return t.slice(0, 10);
  const d = new Date(t.replace(' ', 'T').replace(/([+-]\d\d)$/, '$1:00')); return isNaN(+d) ? t.slice(0, 10) : new Date(d.getTime() + 5.5 * 3600e3).toISOString().slice(0, 10); };
export const fmtDate = (v, en) => { const s = istDay(v); if (!/^\d{4}-\d\d-\d\d$/.test(s)) return v ? String(v) : ''; const [y, m, d] = s.split('-'); return `${+d} ${mon(+m, en)} ${y}`; };
export const fmtDay = (v, en) => { const s = istDay(v); if (!/^\d{4}-\d\d-\d\d$/.test(s)) return ''; const [, m, d] = s.split('-'); return `${+d} ${mon(+m, en)}`; };
export const fmtMonth = (ym, en) => { const [y, m] = String(ym || '').split('-'); return m ? mon(+m, en) + (en === 'year' ? ' ' + y : '') : ''; };
/** "12:20 pm" (India time) */
export const fmtTime = (d) => { const t = new Date((d ? new Date(d) : new Date()).getTime() + 5.5 * 3600e3), h = t.getUTCHours(), mi = String(t.getUTCMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${mi} ${h < 12 ? 'am' : 'pm'}`; };

/** "5 Dec, 3:40 pm · Nupur" — the time stamp and the login of an entry, for every card and list (Ankit 5 Dec 2026: mandatory everywhere).
 *  No time given → just the name. */
export const fmtStamp = (at, by) => [at ? `${fmtDay(at)}, ${fmtTime(at)}` : '', by ? fmtName(by) : ''].filter(Boolean).join(' · ');
// top-bar clock text (Ankit 1 Dec 16:16): '1 Dec 2026 · 4:16 pm' in the user's language; the year hides on phones (CSS .rh-y)
const CLOCK_LOC = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' };
export function fmtClock(lg = 'en', d = new Date()) {
  const l = CLOCK_LOC[lg] || 'en-IN';
  const wd = d.toLocaleDateString(l, { weekday: 'short' });   // day of the week (Ankit 16:42): 'Tue, 1 Dec 2026 · 4:42 pm'
  const dm = d.toLocaleDateString(l, { day: 'numeric', month: 'short' }), y = d.toLocaleDateString(l, { year: 'numeric' });
  const t = d.toLocaleTimeString(l, { hour: 'numeric', minute: '2-digit', hour12: true }).replace(/\s?(AM|PM)$/i, (m) => ' ' + m.trim().toLowerCase());
  return `<span class="rh-wd">${wd}, </span><span class="rh-dm">${dm}</span><span class="rh-y"> ${y}</span> · ${t}`;
}
