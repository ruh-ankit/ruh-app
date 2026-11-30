// RUH SHELL — the only place numbers, money, quantities, dates and times are formatted (common point 30 Nov 2026 12:20).
// Apps never call toLocaleString / Intl themselves (scripts/check.mjs fails if they do).
//   fmtNum(125000)          → "1,25,000"        (Indian commas; up to 3 decimals, no trailing zeros)
//   fmtQty(120, 'PCS')      → "120 pcs"         (unit in small letters; "No UOM" stays as it is)
//   fmtMoney(125000)        → "₹1,25,000"       fmtMoney(8008000, { short: true }) → "₹80.08 L" (dashboard cards only)
//   fmtMoney(1234.5, { paise: true }) → "₹1,234.50"  (printed PO / GRN)
//   fmtDate('2026-11-30')   → "30 Nov 2026"     fmtDay → "30 Nov"   fmtTime(new Date()) → "12:20 pm"
import { lang } from './words.js';

const NF = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 3 });
const NF2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const n = (v) => { const x = Number(v); return Number.isFinite(x) ? x : 0; };
export const fmtNum = (v) => NF.format(Math.round(n(v) * 1000) / 1000);
export const unitText = (u) => { const s = String(u ?? '').trim(); return !s ? '' : /^no uom$/i.test(s) ? 'No UOM' : s.toLowerCase(); };
export const fmtQty = (v, u) => { const t = unitText(u); return fmtNum(v) + (t ? ' ' + t : ''); };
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
export const fmtDate = (v, en) => { const s = String(v || '').slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(s)) return v ? String(v) : ''; const [y, m, d] = s.split('-'); return `${+d} ${mon(+m, en)} ${y}`; };
export const fmtDay = (v, en) => { const s = String(v || '').slice(0, 10); if (!/^\d{4}-\d\d-\d\d$/.test(s)) return ''; const [, m, d] = s.split('-'); return `${+d} ${mon(+m, en)}`; };
export const fmtMonth = (ym, en) => { const [y, m] = String(ym || '').split('-'); return m ? mon(+m, en) + (en === 'year' ? ' ' + y : '') : ''; };
/** "12:20 pm" (India time) */
export const fmtTime = (d) => { const t = new Date((d ? new Date(d) : new Date()).getTime() + 5.5 * 3600e3), h = t.getUTCHours(), mi = String(t.getUTCMinutes()).padStart(2, '0');
  return `${h % 12 || 12}:${mi} ${h < 12 ? 'am' : 'pm'}`; };
