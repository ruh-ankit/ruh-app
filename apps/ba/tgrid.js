// Business Analysis › Plan › Sell › Customer targets + Scoreboard (13 Dec 2026, mock approved by Ankit: "build it").
// ONE full list of customers with a serial number. Year → quarter → month targets are typed in place, in ₹ lakh.
// Gold box = typed by the owner; the app fills the free months under it and never changes a gold box by itself.
// Views: Set targets · Compare (app / mine / done) · Past years (3 years, the owner may type a figure where Expand has none).
// Tap a customer = the full year for that customer; tap a month = its bills. Scoreboard = year, quarters, months for all customers.
// The financial year is April to March. Server: ruh_ba_tgrid / ruh_ba_tgrid_save (through the save door) / ruh_ba_tgrid_bills.
import { rpc } from '../../shared/auth.js';
import { toast } from '../../shared/ui.js';
import { fmtMoney, fmtName, fmtDay } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { save } from '../../shared/save.js';
import { fyMonths, perIdx, sumN, solve, edit, effValOf, hasMyOf, isTypedOf, weights, histVal, histKey, histTyped, LEVELS } from './tgrid_calc.js';

const W = {
  en: { title: 'Customer targets', score: 'Scoreboard', year: 'Year', set: 'Set targets', cmp: 'Compare', past: 'Past years', search: 'Search customer', no: 'No.', cust: 'Customer',
    app: 'App target', mine: 'My target', base: 'Base', stretch: 'Stretch', lvNote: 'Set Base, My target and Stretch — pick one above', diff: 'Mine − app', done: 'Done', ofMine: 'Done of mine', ofApp: 'Done of app', toGo: 'To go', ly: 'Last year', vsLy: 'Against last year',
    lakh: 'All figures in ₹ lakh', gold: 'Gold box = typed by you', grey: 'Grey = filled by the app', tapName: 'Tap a customer for the full year', fill: 'Fill all', fillLine: 'Last year +', fillGo: 'Fill',
    filled: 'Filled: %n customers. Press Save all.', save: 'Save all', undo: 'Undo', changed: 'Not saved yet: %n', saved: 'Saved', wait: 'Loading…', numOnly: 'Type only numbers.',
    tooLow: 'The boxes you typed below already add up to ₹%v L. Clear them first or type more.', raised: '%p is now ₹%v L, the total of what you typed.', saveFirst: 'Save or undo your changes first.',
    back: 'Back', bills: 'Bills', rets: 'Returns', top: 'Top designs', pcs: 'pcs', none: 'Nothing in this month.', excel: 'Excel', tapLine: 'Tap a line to see the customers behind it.',
    nSet: 'Customers with your own figure: %n', q: 'Q', allQ: 'Year and quarters', period: 'Period', all: 'All customers', tapMonth: 'Tap a month to see its bills.',
    typedPast: 'A figure you type in a past year is kept apart. The Expand sales are not changed.', soFar: 'done', pays: 'Pays in', dUnit: 'd', bHi: 'High', bMd: 'Medium', bLo: 'Low', grade: 'Grade', due: 'Due', over90: 'Over 90d', growth: 'Growth',
    mon: ['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec', 'Jan', 'Feb', 'Mar'] },
  hi: { title: 'ग्राहक टारगेट', score: 'स्कोरबोर्ड', year: 'साल', set: 'टारगेट भरें', cmp: 'तुलना', past: 'पिछले साल', search: 'ग्राहक खोजें', no: 'क्र.', cust: 'ग्राहक',
    app: 'ऐप टारगेट', mine: 'मेरा टारगेट', base: 'बेस', stretch: 'स्ट्रेच', lvNote: 'बेस, मेरा टारगेट और स्ट्रेच भरें — ऊपर से चुनें', diff: 'मेरा − ऐप', done: 'हुआ', ofMine: 'मेरे टारगेट का', ofApp: 'ऐप टारगेट का', toGo: 'बाकी', ly: 'पिछला साल', vsLy: 'पिछले साल से',
    lakh: 'सब आँकड़े ₹ लाख में', gold: 'सुनहरा डिब्बा = आपने लिखा', grey: 'स्लेटी = ऐप ने भरा', tapName: 'पूरा साल देखने के लिए ग्राहक दबाएँ', fill: 'सब भरें', fillLine: 'पिछला साल +', fillGo: 'भरें',
    filled: 'भरे गए ग्राहक: %n। सब सेव करें दबाएँ।', save: 'सब सेव करें', undo: 'वापस लें', changed: 'अभी सेव नहीं हुए: %n', saved: 'सेव हो गया', wait: 'खुल रहा है…', numOnly: 'सिर्फ़ नंबर लिखें।',
    tooLow: 'नीचे आपके लिखे डिब्बों का जोड़ पहले से ₹%v लाख है। पहले उन्हें खाली करें या ज़्यादा लिखें।', raised: '%p अब ₹%v लाख है, आपके लिखे का जोड़।', saveFirst: 'पहले बदलाव सेव करें या वापस लें।',
    back: 'वापस', bills: 'बिल', rets: 'वापसी', top: 'ज़्यादा बिके डिज़ाइन', pcs: 'पीस', none: 'इस महीने कुछ नहीं।', excel: 'Excel', tapLine: 'कोई लाइन दबाएँ, उसके ग्राहक दिखेंगे।',
    nSet: 'आपके अपने आँकड़े वाले ग्राहक: %n', q: 'तिमाही', allQ: 'साल और तिमाही', period: 'समय', all: 'सब ग्राहक', tapMonth: 'बिल देखने के लिए महीना दबाएँ।',
    typedPast: 'पिछले साल में आपका लिखा आँकड़ा अलग रखा जाता है। Expand की बिक्री नहीं बदलती।', soFar: 'हुआ', pays: 'भुगतान', dUnit: 'दिन', bHi: 'ज़्यादा', bMd: 'मध्यम', bLo: 'कम', grade: 'ग्रेड', due: 'बाकी', over90: '90+ दिन', growth: 'बढ़त',
    mon: ['अप्रै', 'मई', 'जून', 'जुला', 'अग', 'सित', 'अक्टू', 'नव', 'दिस', 'जन', 'फ़र', 'मार्च'] },
  bn: { title: 'গ্রাহক টার্গেট', score: 'স্কোরবোর্ড', year: 'বছর', set: 'টার্গেট দিন', cmp: 'তুলনা', past: 'আগের বছর', search: 'গ্রাহক খুঁজুন', no: 'ক্র.', cust: 'গ্রাহক',
    app: 'অ্যাপ টার্গেট', mine: 'আমার টার্গেট', base: 'বেস', stretch: 'স্ট্রেচ', lvNote: 'বেস, আমার টার্গেট ও স্ট্রেচ দিন — উপরে বাছুন', diff: 'আমার − অ্যাপ', done: 'হয়েছে', ofMine: 'আমার টার্গেটের', ofApp: 'অ্যাপ টার্গেটের', toGo: 'বাকি', ly: 'গত বছর', vsLy: 'গত বছরের তুলনায়',
    lakh: 'সব অঙ্ক ₹ লাখে', gold: 'সোনালি ঘর = আপনি লিখেছেন', grey: 'ধূসর = অ্যাপ ভরেছে', tapName: 'পুরো বছর দেখতে গ্রাহক টিপুন', fill: 'সব ভরুন', fillLine: 'গত বছর +', fillGo: 'ভরুন',
    filled: 'ভরা হল: %n গ্রাহক। সব সেভ করুন টিপুন।', save: 'সব সেভ করুন', undo: 'ফিরিয়ে নিন', changed: 'এখনও সেভ হয়নি: %n', saved: 'সেভ হয়েছে', wait: 'খুলছে…', numOnly: 'শুধু সংখ্যা লিখুন।',
    tooLow: 'নিচে আপনার লেখা ঘরগুলোর যোগফল আগেই ₹%v লাখ। আগে সেগুলো খালি করুন বা বেশি লিখুন।', raised: '%p এখন ₹%v লাখ, আপনার লেখার যোগফল।', saveFirst: 'আগে বদল সেভ করুন বা ফিরিয়ে নিন।',
    back: 'ফিরুন', bills: 'বিল', rets: 'ফেরত', top: 'বেশি বিক্রির ডিজাইন', pcs: 'পিস', none: 'এই মাসে কিছু নেই।', excel: 'Excel', tapLine: 'যে কোনো লাইন টিপুন, তার গ্রাহক দেখাবে।',
    nSet: 'আপনার নিজের অঙ্ক আছে এমন গ্রাহক: %n', q: 'ত্রৈমাস', allQ: 'বছর ও ত্রৈমাস', period: 'সময়', all: 'সব গ্রাহক', tapMonth: 'বিল দেখতে মাস টিপুন।',
    typedPast: 'আগের বছরে আপনার লেখা অঙ্ক আলাদা রাখা হয়। Expand-এর বিক্রি বদলায় না।', soFar: 'হয়েছে', pays: 'পেমেন্ট', dUnit: 'দিন', bHi: 'বেশি', bMd: 'মাঝারি', bLo: 'কম', grade: 'গ্রেড', due: 'বাকি', over90: '৯০+ দিন', growth: 'বৃদ্ধি',
    mon: ['এপ্রি', 'মে', 'জুন', 'জুলা', 'আগ', 'সেপ্টে', 'অক্টো', 'নভে', 'ডিসে', 'জানু', 'ফেব্রু', 'মার্চ'] },
};
const LG = ['en', 'hi', 'bn']; let lgi = 0;
const L = (k) => { const w = W[LG[lgi]] || W.en; return w[k] != null ? w[k] : W.en[k]; };
const T = { fy: null, d: null, rows: [], by: {}, ym: [], err: '', busy: false, can: false, view: 'set', per: 'Y', openQ: null, q: '', fill: false, lvl: 'target', dirty: new Set(), hd: new Map(), cust: null, bills: null };
const PERS = ['Y', 'Q1', 0, 1, 2, 'Q2', 3, 4, 5, 'Q3', 6, 7, 8, 'Q4', 9, 10, 11];

export const GRID_TITLE = (lg) => (W[LG[lg || 0]] || W.en).title;
export const SCORE_TITLE = (lg) => (W[LG[lg || 0]] || W.en).score;
/** called when the Business Analysis home data is read again: keep what is on screen and anything not saved yet */
export function gridReset() { if (T.dirty.size || T.hd.size || T.busy || (typeof document !== 'undefined' && document.querySelector('[data-tgrid]'))) return; T.d = null; T.err = ''; T.cust = null; T.bills = null; }

// ---------- small helpers (figures on this screen are in ₹ lakh)
const toL = (v) => (v == null ? '' : String(Math.round(Number(v) / 1e3) / 100));
const fromL = (s) => { const x = String(s == null ? '' : s).replace(/[,\s₹]/g, ''); if (x === '') return null; if (!/^\d*\.?\d*$/.test(x) || x === '.') return NaN; return Math.round(Number(x) * 1e5); };
const lk = (v) => (v == null ? '-' : (Math.round(Number(v) / 1e4) / 10).toFixed(1).replace('-', '−'));
const pc = (a, b) => (a != null && b > 0 ? Math.round((100 * a) / b) + '%' : '-');
const M = (v) => (v == null ? '-' : fmtMoney(Math.round(Number(v)), { short: true }));
const fyName = (fy) => `${fy}–${String((fy + 1) % 100).padStart(2, '0')}`;
// a display-only tidy of the customer name: drop a trailing " - <city>" that repeats the city shown below
function tidyName(p, city) {
  let s = String(p == null ? '' : p).replace(/\s+/g, ' ').trim(); const c = String(city || '').trim();
  if (c) s = s.replace(new RegExp('\\s*[-–·,]\\s*' + c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '\\s*$', 'i'), '').trim();
  return s.replace(/\s*[-–·]\s*$/, '').trim() || String(p == null ? '' : p);
}
const retBand = (r) => (r >= 10 ? 'hi' : r >= 5 ? 'md' : 'lo');   // returns %: Low < 5, Medium 5–10, High 10+
const gradeCls = (g) => (!g ? '' : g[0] === 'A' ? 'a' : g[0] === 'B' ? 'b' : 'c');
const money = (v) => (v == null ? '' : fmtMoney(Math.round(v), { short: true }));
function metaLine(c) {
  const chips = [];
  if (c.ret != null) { const b = retBand(c.ret); chips.push(`<span>${esc(L('rets'))} ${(+c.ret).toFixed(1)}% <i class="rb ${b}">${esc(L('b' + b[0].toUpperCase() + b.slice(1)))}</i></span>`); }
  if (c.pd != null) chips.push(`<span>${esc(L('pays'))} ${Math.round(c.pd)} ${esc(L('dUnit'))}</span>`);
  if (c.due != null && c.due > 0) chips.push(`<span>${esc(L('due'))} ${esc(money(c.due))}</span>`);
  if (c.o90 != null && c.o90 > 0) chips.push(`<span class="tx-dn">${esc(L('over90'))} ${esc(money(c.o90))}</span>`);
  if (c.grw != null) chips.push(`<span class="${c.grw >= 0 ? 'tx-up' : 'tx-dn'}">${esc(L('growth'))} ${c.grw >= 0 ? '+' : '−'}${Math.abs(Math.round(c.grw))}%</span>`);
  return chips.length ? `<small class="tx-m2">${chips.join('<em>·</em>')}</small>` : '';
}
const qName = (n) => L('q') + (lgi ? ' ' : '') + n;
const perName = (per) => (per === 'Y' ? L('year') : typeof per === 'number' ? L('mon')[per] : `${qName(per[1])} ${L('mon')[(per[1] - 1) * 3]}–${L('mon')[(per[1] - 1) * 3 + 2]}`);
const perLong = (per) => (typeof per === 'number' ? `${L('mon')[per]} ${T.ym[per].slice(0, 4)}` : per === 'Y' ? `${L('year')} ${fyName(T.fy)}` : perName(per));
const pk = (per) => (typeof per === 'number' ? 'm' + per : per);
const unpk = (s) => (s[0] === 'm' ? Number(s.slice(1)) : s);
const appVal = (c, per) => sumN(perIdx(per).map((i) => c.s[i]));
const doneVal = (c, per) => sumN(perIdx(per).map((i) => c.d[i]));
const myDiff = (c, per) => sumN(perIdx(per).map((i) => { const m = LV(c, 'target').my[i]; return m != null ? m - (c.s[i] || 0) : null; }));
const tot = (f) => sumN(T.rows.map(f));
const vs = (a, b) => (a != null && b > 0 ? `<span class="${a >= b ? 'tx-up' : 'tx-dn'}">${a >= b ? '+' : '−'}${Math.abs(Math.round((100 * (a - b)) / b))}%</span>` : '-');
const curI = () => { const i = T.ym.indexOf((T.d && T.d.cur) || ''); return i < 0 ? ((T.d && T.d.cur) || '') > T.ym[11] ? 11 : -1 : i; };
/** done against last year for the months of the period that have started (like for like) */
const vsLy = (list, per) => { const idx = perIdx(per).filter((i) => i <= curI()); if (!idx.length) return '-';
  return vs(sumN(list.flatMap((c) => idx.map((i) => c.d[i]))), sumN(list.flatMap((c) => idx.map((i) => histVal(c, 1, i, T.fy))))); };
const curPer = () => (T.view === 'set' ? (T.openQ == null ? 'Y' : 'Q' + (T.openQ + 1)) : T.per);
const LV = (c, lvl) => (c.lv && c.lv[lvl]) || { my: Array(12).fill(null), typed: {} };
const lvName = (lvl) => (lvl === 'base' ? L('base') : lvl === 'stretch' ? L('stretch') : L('mine'));
const effVal = (c, per, lvl) => effValOf(LV(c, lvl || 'target').my, c.s, per);
const hasMy = (c, per, lvl) => hasMyOf(LV(c, lvl || 'target').my, per);
const isTyped = (c, per, lvl) => isTypedOf(LV(c, lvl || 'target').typed, per, T.ym);

async function load(draw, fy) {
  T.busy = true; T.err = '';
  try {
    const d = await rpc('ruh_ba_tgrid', { p_fy: fy || null });
    if (!d || d.ok === false) T.err = (d && d.msg) || L('wait');
    else { T.d = d; T.fy = d.fy; T.ym = d.months && d.months.length === 12 ? d.months : fyMonths(d.fy); T.can = !!d.can_set; build(d); }
  } catch (e) { T.err = String((e && e.message) || e); }
  T.busy = false; draw();
}
function build(d) {
  const ym = T.ym, arr = (o) => Array.from({ length: 12 }, (_, i) => (o && o[i + 1] != null ? Number(o[i + 1]) : null));
  // one level = the saved months + the boxes the owner typed; a month saved before this screen counts as a typed month
  const mk = (saved, typedMap) => { const typed = { ...(typedMap || {}) }, my = ym.map((y) => (saved && saved[y] != null ? Number(saved[y]) : null));
    my.forEach((v, i) => { if (v != null && typed.Y == null && typed['Q' + (Math.floor(i / 3) + 1)] == null && typed[ym[i]] == null) typed[ym[i]] = v; });
    return { my, typed }; };
  T.rows = (d.cust || []).map((c, n) => {
    const city = c.city || '', s = arr(c.s), h1 = arr(c.h1), w = weights({ s, h1 });
    const lv = { base: mk((d.mb || {})[c.k], (d.tb || {})[c.k]), target: mk((d.my || {})[c.k], (d.tt || {})[c.k] || (d.typed || {})[c.k]), stretch: mk((d.ms || {})[c.k], (d.ts || {})[c.k]) };
    return { n: n + 1, k: c.k, p: tidyName(fmtName(c.p), city), city, agent: c.agent || '', g: c.g || '', ret: c.ret, pd: c.pd, cr: c.cr, due: c.due, grw: c.grw, s, d: arr(c.d), h1, h2: arr(c.h2), h3: arr(c.h3), hist: { ...((d.hist || {})[c.k] || {}) }, w, lv };
  });
  T.by = Object.fromEntries(T.rows.map((c) => [c.k, c])); T.dirty.clear(); T.hd.clear();
  if (T.cust && !T.by[T.cust]) T.cust = null;
}

// ---------- boxes and cells
const dis = () => (T.can ? '' : ' disabled');
function box(c, per, lvl) {
  lvl = lvl || 'target'; const Lv = LV(c, lvl), typed = isTypedOf(Lv.typed, per, T.ym), has = hasMyOf(Lv.my, per), v = typed ? Lv.typed[typeof per === 'number' ? T.ym[per] : per] : has ? effValOf(Lv.my, c.s, per) : null, a = appVal(c, per);
  return `<input class="tx-b${typed ? ' g' : has ? ' f' : ''}" data-setin="1" data-txb="${pk(per)}" data-txlv="${lvl}" data-txk="${esc(c.k)}" value="${toL(v)}" placeholder="${a != null ? toL(a) : '-'}" inputmode="decimal" autocomplete="off" aria-label="${esc(lvName(lvl) + ', ' + perName(per) + ', ' + c.p)}"${dis()}>`;
}
function hbox(c, j, per) {
  const v = histVal(c, j, per, T.fy), typed = histTyped(c, j, per, T.fy);
  return `<input class="tx-b${typed ? ' g' : ''}" data-setin="1" data-txh="${j}|${pk(per)}" data-txk="${esc(c.k)}" value="${toL(v)}" placeholder="-" inputmode="decimal" autocomplete="off" aria-label="${esc(fyName(T.fy - j) + ', ' + perName(per) + ', ' + c.p)}"${dis()}>`;
}
const txt = (s, cls = '') => `<span data-txv class="${cls}">${s}</span>`;
function cols() {
  if (T.view === 'cmp') { const p = T.per; return [[L('app'), (c) => txt(lk(appVal(c, p)), 'tx-mu')], [L('mine'), (c) => box(c, p, 'target')],
    [L('diff'), (c) => { const v = myDiff(c, p); return txt(v == null ? '-' : (v > 0 ? '+' : '') + lk(v), v == null ? 'tx-mu' : v >= 0 ? 'tx-up' : 'tx-dn'); }],
    [L('done'), (c) => txt(lk(doneVal(c, p)))], [L('ofMine'), (c) => txt(pc(doneVal(c, p), effVal(c, p)))], [L('ofApp'), (c) => txt(pc(doneVal(c, p), appVal(c, p)), 'tx-mu')]]; }
  if (T.view === 'past') { const p = T.per; return [[fyName(T.fy - 3), (c) => hbox(c, 3, p)], [fyName(T.fy - 2), (c) => hbox(c, 2, p)], [fyName(T.fy - 1), (c) => hbox(c, 1, p)],
    [`${fyName(T.fy)} ${L('soFar')}`, (c) => txt(lk(doneVal(c, p)))], [L('app'), (c) => txt(lk(appVal(c, p)), 'tx-mu')], [L('mine'), (c) => box(c, p, 'target')]]; }
  const q = T.openQ, p = curPer(), ps = q == null ? ['Y', 'Q1', 'Q2', 'Q3', 'Q4'] : ['Y', 'Q' + (q + 1), q * 3, q * 3 + 1, q * 3 + 2];
  return [...ps.map((x) => [perName(x), (c) => box(c, x, T.lvl), 0, typeof x === 'string' && x[0] === 'Q' ? qName(x[1]) : perName(x)]), [L('done'), (c) => txt(lk(doneVal(c, p))), 1], ['%', (c) => txt(pc(doneVal(c, p), effVal(c, p, T.lvl)), 'tx-mu'), 1]];
}
const hay = (c) => `${c.p} ${c.city} ${c.agent}`.toLowerCase();
const hide = (c) => (T.q && !hay(c).includes(T.q) ? ' hidden' : '');
function badge(g) { return g ? `<b class="tx-gb g-${gradeCls(g)}">${esc(g)}</b>` : ''; }
function rowHtml(c, C) {
  const no = String(c.n).padStart(2, '0'), sub = [c.city, c.agent].filter(Boolean).join(' · ');
  return `<div class="tx-r" data-txrow="${esc(c.k)}"${hide(c)}><span class="tx-no">${no}</span><button class="tx-nm" data-txcust="${esc(c.k)}"><b><i>${no}</i>${esc(c.p)}</b><small>${badge(c.g)}${esc(sub)}</small>${metaLine(c)}</button>${
    C.map(([l, f, x, sl]) => `<div class="c${x ? ' x' : ''}" data-l="${esc(sl || l)}">${f(c)}</div>`).join('')}</div>`;
}
function tilesHtml() {
  const p = curPer(), lvl = T.view === 'set' ? T.lvl : 'target', a = tot((c) => appVal(c, p)), m = tot((c) => effVal(c, p, lvl)), d = tot((c) => doneVal(c, p)), n = T.rows.filter((c) => hasMy(c, 'Y', lvl)).length;
  const t = (k, v, s = '') => `<div><span>${esc(k)}</span><b>${esc(v)}</b>${s ? `<small>${esc(s)}</small>` : ''}</div>`;
  return t(L('app'), M(a)) + t(lvName(lvl), M(m)) + t(L('done'), M(d), m > 0 && d != null ? pc(d, m) : '') + t(L('toGo'), m != null ? M(Math.max(0, m - (d || 0))) : '-')
    + `<p>${esc(perLong(p))}${T.view === 'set' ? ' · ' + esc(lvName(lvl)) : ''} · ${esc(L('nSet').replace('%n', n))}</p>`;
}
function saveBar() {
  const n = new Set([...T.dirty, ...[...T.hd.keys()].map((k) => k.split('\n')[0])]).size;
  return n ? `<div class="tx-save"><span>${esc(L('changed').replace('%n', n))}</span><button class="tx-btn" data-txundo>${esc(L('undo'))}</button><button class="tx-btn k" data-txsave>${esc(L('save'))}</button></div>` : '';
}
const chip = (attr, val, label, on) => `<button class="${on ? 'on' : ''}" data-tx${attr}="${esc(String(val))}" aria-pressed="${!!on}">${esc(label)}</button>`;
const perChips = () => `<div class="tx-chips" role="group" aria-label="${esc(L('period'))}">${PERS.slice().sort((a, b) => (typeof a === 'number') - (typeof b === 'number')).map((p) => chip('per', pk(p), typeof p === 'number' ? L('mon')[p] : p === 'Y' ? L('year') : qName(p[1]), T.per === p)).join('')}</div>`;

// ---------- one customer: the whole year, past years beside it, and a month's bills
function cardRows(c) {
  return PERS.map((p) => { const m = typeof p === 'number', d = doneVal(c, p), e = effVal(c, p, 'target');
    const lab = m ? `<button class="tx-mb" data-txbills="${p}">${esc(L('mon')[p])} ›</button>` : esc(p === 'Y' ? `${L('year')} ${fyName(T.fy)}` : perName(p));
    return `<tr class="${m ? 'm' : p === 'Y' ? 'y' : 'q'}"><th scope="row">${lab}</th><td>${box(c, p, 'base')}</td><td>${box(c, p, 'target')}</td><td>${box(c, p, 'stretch')}</td><td>${txt(lk(appVal(c, p)), 'tx-mu')}</td><td>${txt(lk(d))}</td><td>${txt(pc(d, e))}</td><td>${txt(vsLy([c], p))}</td><td>${hbox(c, 1, p)}</td><td>${hbox(c, 2, p)}</td><td>${hbox(c, 3, p)}</td></tr>`; }).join('');
}
function billsHtml(c) {
  const B = T.bills; if (!B) return ''; const ym = fyMonths(T.fy - B.j)[B.i], d = B.d;
  const yrs = [3, 2, 1, 0].map((j) => chip('by', j, `${L('mon')[B.i]} ${fyMonths(T.fy - j)[B.i].slice(0, 4)}`, B.j === j)).join('');
  let body = `<p class="tx-note">${esc(L('wait'))}</p>`;
  if (d) { const li = (a, f) => a.map(f).join('');
    const row = (b) => `<li><span>${esc(fmtDay(b.d))} · ${esc(b.no || '')}</span><span>${esc(String(Math.round(b.pcs || 0)))} ${esc(L('pcs'))}</span><b>${esc(M(b.amt))}</b></li>`;
    body = !(d.bills || []).length && !(d.rets || []).length ? `<p class="tx-note">${esc(L('none'))}</p>`
      : `${(d.bills || []).length ? `<h4>${esc(L('bills'))} · ${d.bills.length}</h4><ul>${li(d.bills, row)}</ul>` : ''}${(d.rets || []).length ? `<h4>${esc(L('rets'))} · ${d.rets.length}</h4><ul>${li(d.rets, row)}</ul>` : ''}${
        (d.top || []).length ? `<h4>${esc(L('top'))}</h4><ul>${li(d.top, (t) => `<li><span>${esc(t.d)}</span><span>${esc(String(Math.round(t.q || 0)))} ${esc(L('pcs'))}</span><b>${esc(M(t.a))}</b></li>`)}</ul>` : ''}`; }
  return `<section class="tx-bills" data-txbillsbox="${esc(ym)}"><div class="tx-bh"><b>${esc(L('mon')[B.i])} ${esc(ym.slice(0, 4))}</b><button class="tx-btn" data-txbclose aria-label="${esc(L('back'))}">✕</button></div><div class="tx-chips">${yrs}</div>${body}</section>`;
}
function cardHtml(c) {
  const sub = [String(c.n).padStart(2, '0'), c.city, c.agent, c.g].filter(Boolean).join(' · ');
  return `<div class="tx-top"><button class="tx-btn" data-txback>‹ ${esc(L('back'))}</button><div class="tx-cn"><b>${esc(c.p)}</b><small>${esc(sub)}</small></div></div>${billsHtml(c)}
    <div class="tx-tw"><table class="tx-t" data-txcard="${esc(c.k)}"><thead><tr><th>${esc(L('period'))}</th><th>${esc(L('base'))}</th><th>${esc(L('mine'))}</th><th>${esc(L('stretch'))}</th><th>${esc(L('app'))}</th><th>${esc(L('done'))}</th><th>${esc(L('ofMine'))}</th><th>${esc(L('vsLy'))}</th><th>${fyName(T.fy - 1)}</th><th>${fyName(T.fy - 2)}</th><th>${fyName(T.fy - 3)}</th></tr></thead><tbody>${cardRows(c)}</tbody></table></div>
    <p class="tx-note">${esc(L('lakh'))} · ${esc(L('gold'))} · ${esc(L('tapMonth'))}<br>${esc(L('typedPast'))}</p>`;
}

// ---------- the list
const waitHtml = () => (T.err ? SKIN + `<p class="tx-empty bad" data-tgerr>${esc(T.err)}</p>` : SKIN + `<p class="tx-empty" data-tgwait>${esc(L('wait'))}</p>`);
export function gridHtml(lg) {
  lgi = lg || 0; if (T.err || !T.d) return waitHtml();
  if (T.cust && T.by[T.cust]) return SKIN + `<div class="tx" data-tgrid>${cardHtml(T.by[T.cust])}<div data-txsavebar>${saveBar()}</div></div>`;
  const C = cols(), n = C.length, pn = T.view === 'set' ? 5 : 3;
  const qChips = `<div class="tx-chips">${chip('oq', '', L('allQ'), T.openQ == null)}${[0, 1, 2, 3].map((q) => chip('oq', q, `${qName(q + 1)}: ${L('mon')[q * 3]}–${L('mon')[q * 3 + 2]}`, T.openQ === q)).join('')}</div>`;
  const lvChips = `<div class="tx-chips tx-lv" role="group" aria-label="${esc(L('set'))}">${LEVELS.map((l) => chip('lv', l, lvName(l), T.lvl === l)).join('')}</div>`;
  const fillRow = T.fill && T.can ? `<div class="tx-fill"><span>${esc(L('fillLine'))}</span><input class="tx-in" data-setin="1" data-txfillpct value="${esc(String(T.d.growth != null ? T.d.growth : 20))}" inputmode="decimal" aria-label="${esc(L('fillLine'))} %"><span>%</span><button class="tx-btn k" data-txfillgo>${esc(L('fillGo'))}</button></div>` : '';
  return SKIN + `<div class="tx" data-tgrid>
    <div class="tx-top"><div class="tx-fy"><button class="tx-ar" data-txfy="-1" aria-label="${fyName(T.fy - 1)}">‹</button><b>${esc(L('year'))} ${fyName(T.fy)}</b><button class="tx-ar" data-txfy="1" aria-label="${fyName(T.fy + 1)}">›</button></div>
      <div class="tx-tools"><input class="tx-in" data-setin="1" data-txsearch type="search" value="${esc(T.q)}" placeholder="${esc(L('search'))}" aria-label="${esc(L('search'))}">${T.can && T.view === 'set' ? `<button class="tx-btn" data-txfillopen aria-expanded="${T.fill}">${esc(L('fill'))}</button>` : ''}<button class="tx-btn" data-txxls>${esc(L('excel'))}</button></div></div>
    <div class="tx-tiles" data-txtiles>${tilesHtml()}</div>
    <div class="tx-chips tx-views">${chip('view', 'set', L('set'), T.view === 'set')}${chip('view', 'cmp', L('cmp'), T.view === 'cmp')}${chip('view', 'past', L('past'), T.view === 'past')}</div>
    ${T.view === 'set' ? qChips + lvChips : perChips()}${fillRow}
    <div class="tx-list" style="--n:${n};--pn:${pn}"><div class="tx-r tx-h"><span>${esc(L('no'))}</span><span>${esc(L('cust'))}</span>${C.map(([l, , x]) => `<div class="c${x ? ' x' : ''}">${esc(l)}</div>`).join('')}</div>${T.rows.map((c) => rowHtml(c, C)).join('')}</div>
    <p class="tx-note">${esc(L('lakh'))} · ${esc(L('gold'))} · ${esc(L('grey'))} · ${esc(L('tapName'))}${T.view === 'past' ? `<br>${esc(L('typedPast'))}` : ''}</p>
    <div data-txsavebar>${saveBar()}</div></div>`;
}
// ---------- Scoreboard: year, quarters and months for all customers
export function scoreHtml(lg) {
  lgi = lg || 0; if (T.err || !T.d) return waitHtml();
  const rows = PERS.map((p) => { const ly = tot((c) => histVal(c, 1, p, T.fy)), a = tot((c) => appVal(c, p)), m = tot((c) => effVal(c, p)), d = tot((c) => doneVal(c, p)), mo = typeof p === 'number';
    return `<tr class="${mo ? 'm' : p === 'Y' ? 'y' : 'q'}" data-txsbper="${pk(p)}" tabindex="0" role="button"><th scope="row">${esc(p === 'Y' ? `${L('year')} ${fyName(T.fy)}` : perName(p))} ›</th><td>${lk(ly)}</td><td class="tx-mu">${lk(a)}</td><td><b>${lk(m)}</b></td><td>${lk(d)}</td><td>${pc(d, m)}</td><td class="tx-mu">${pc(d, a)}</td><td>${vsLy(T.rows, p)}</td></tr>`; }).join('');
  return SKIN + `<div class="tx" data-tgrid data-sb>
    <div class="tx-top"><div class="tx-fy"><button class="tx-ar" data-txfy="-1" aria-label="${fyName(T.fy - 1)}">‹</button><b>${esc(L('year'))} ${fyName(T.fy)}</b><button class="tx-ar" data-txfy="1" aria-label="${fyName(T.fy + 1)}">›</button></div><div class="tx-cn"><small>${esc(L('all'))} · ${T.rows.length}</small></div></div>
    <div class="tx-tw"><table class="tx-t sb"><thead><tr><th>${esc(L('period'))}</th><th>${esc(L('ly'))}</th><th>${esc(L('app'))}</th><th>${esc(L('mine'))}</th><th>${esc(L('done'))}</th><th>${esc(L('ofMine'))}</th><th>${esc(L('ofApp'))}</th><th>${esc(L('vsLy'))}</th></tr></thead><tbody>${rows}</tbody></table></div>
    <p class="tx-note">${esc(L('lakh'))} · ${esc(L('tapLine'))}</p><div data-txsavebar>${saveBar()}</div></div>`;
}

// ---------- wiring (one listener each for taps and typed boxes, so 500 rows stay light)
function repaint(el, html) {
  if (!el) return; const t = document.createElement('template'); t.innerHTML = html.trim(); const n = t.content.firstElementChild, S = '[data-txb],[data-txh],[data-txv]';
  const a = el.querySelectorAll(S), b = n ? n.querySelectorAll(S) : []; if (!n || a.length !== b.length) { if (n) el.replaceWith(n); return; }
  a.forEach((x, i) => { const y = b[i]; x.className = y.className; if (x.tagName === 'INPUT') { x.value = y.value; x.placeholder = y.placeholder; } else x.innerHTML = y.innerHTML; });
}
function refresh(el, c) {
  const esc2 = (s) => (window.CSS && window.CSS.escape ? window.CSS.escape(s) : s);
  const row = el.querySelector(`[data-txrow="${esc2(c.k)}"]`); if (row) repaint(row, rowHtml(c, cols()));
  const card = el.querySelector('[data-txcard]'); if (card) repaint(card.tBodies[0], `<tbody>${cardRows(c)}</tbody>`);
  const tl = el.querySelector('[data-txtiles]'); if (tl) tl.innerHTML = tilesHtml();
  const sb = el.querySelector('[data-txsavebar]'); if (sb) sb.innerHTML = saveBar();
}
function onBox(i, el) {
  const c = T.by[i.dataset.txk]; if (!c || !T.can) return; const per = unpk(i.dataset.txb), lvl = i.dataset.txlv || 'target', v = fromL(i.value), Lv = LV(c, lvl);
  if (Number.isNaN(v)) { toast(L('numOnly'), true); return refresh(el, c); }
  if (v == null && !isTypedOf(Lv.typed, per, T.ym)) return refresh(el, c);
  const r = edit(Lv.typed, c.w, per, v, T.ym);
  if (!r.ok) { toast(L('tooLow').replace('%v', toL(r.min)), true); return refresh(el, c); }
  c.lv[lvl] = { typed: r.typed, my: solve(r.typed, c.w, T.ym) };
  if (r.raised.length) { const p = r.raised[r.raised.length - 1]; toast(L('raised').replace('%p', perName(p)).replace('%v', toL(effVal(c, p, lvl)))); }
  T.dirty.add(c.k); refresh(el, c);
}
function onHist(i, el) {
  const c = T.by[i.dataset.txk]; if (!c || !T.can) return; const [j, ps] = i.dataset.txh.split('|'), per = unpk(ps), v = fromL(i.value), key = histKey(per, T.fy - Number(j));
  if (Number.isNaN(v)) { toast(L('numOnly'), true); return refresh(el, c); }
  const typed = c.hist[key] != null, cur = histVal(c, Number(j), per, T.fy);
  if (v == null) { if (typed) { delete c.hist[key]; T.hd.set(c.k + '\n' + key, null); } }
  else if (typed || toL(cur) !== toL(v)) { c.hist[key] = v; T.hd.set(c.k + '\n' + key, v); }
  refresh(el, c);
}
async function saveAll(btn, draw) {
  const rows = [...T.dirty].map((k) => { const c = T.by[k], lv = {};
    for (const lvl of LEVELS) { const m = {}; T.ym.forEach((y, i) => { m[y] = LV(c, lvl).my[i]; }); lv[lvl] = { m, typed: LV(c, lvl).typed }; }
    return { key: k, lv }; });
  const hist = [...T.hd].map(([id, amount]) => { const [key, period] = id.split('\n'); return { key, period, amount }; });
  try { const r = await save('ruh_ba_tgrid_save', { p: { fy: T.fy, rows, hist } }, btn);
    if (!r || r.ok === false) return toast((r && r.msg) || 'error', true);
    toast(L('saved')); T.dirty.clear(); T.hd.clear(); await load(draw, T.fy);
  } catch (e) { toast(String((e && e.message) || e), true); }
}
function fillAll(el, draw) {
  const p = Number(String((el.querySelector('[data-txfillpct]') || {}).value || '').replace(/[^0-9.]/g, '')); if (!Number.isFinite(p) || p > 500) return toast(L('numOnly'), true);
  let n = 0; for (const c of T.rows) { if (isTyped(c, 'Y', T.lvl)) continue; const ly = histVal(c, 1, 'Y', T.fy); if (!(ly > 0)) continue;
    const r = edit(LV(c, T.lvl).typed, c.w, 'Y', Math.round(ly * (1 + p / 100)), T.ym); if (r.ok) { c.lv[T.lvl] = { typed: r.typed, my: solve(r.typed, c.w, T.ym) }; T.dirty.add(c.k); n++; } }
  T.fill = false; toast(L('filled').replace('%n', n)); draw();
}
function xls() {
  const ym = T.ym, H = [L('no'), L('cust'), 'City', 'Agent', `${L('app')} ${fyName(T.fy)}`, `${L('base')} ${fyName(T.fy)}`, `${L('mine')} ${fyName(T.fy)}`, `${L('stretch')} ${fyName(T.fy)}`, `${L('done')} ${fyName(T.fy)}`, ...['Q1', 'Q2', 'Q3', 'Q4'].map((q) => `${L('mine')} ${perName(q)}`), ...ym.map((y) => `${L('mine')} ${y}`), fyName(T.fy - 1), fyName(T.fy - 2), fyName(T.fy - 3)];
  const num = (v) => (v == null ? '-' : String(Math.round(v)));
  const body = T.rows.map((c) => `<tr>${[c.n, c.p, c.city, c.agent, num(appVal(c, 'Y')), num(effVal(c, 'Y', 'base')), num(effVal(c, 'Y')), num(effVal(c, 'Y', 'stretch')), num(doneVal(c, 'Y')), ...['Q1', 'Q2', 'Q3', 'Q4'].map((q) => num(effVal(c, q))), ...ym.map((_, i) => num(effVal(c, i))), num(histVal(c, 1, 'Y', T.fy)), num(histVal(c, 2, 'Y', T.fy)), num(histVal(c, 3, 'Y', T.fy))].map((v) => `<td>${esc(String(v))}</td>`).join('')}</tr>`).join('');
  const html = `<html><head><meta charset="utf-8"></head><body><table><tr>${H.map((h) => `<th>${esc(h)}</th>`).join('')}</tr>${body}</table></body></html>`;
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['﻿' + html], { type: 'application/vnd.ms-excel' })); a.download = `Ruh-customer-targets-${T.fy}-${String((T.fy + 1) % 100).padStart(2, '0')}.xls`;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
async function openBills(draw, i, j) {
  const k = T.cust; T.bills = { i, j, d: null }; draw();
  try { const r = await rpc('ruh_ba_tgrid_bills', { p_key: k, p_ym: fyMonths(T.fy - j)[i] }); if (T.bills && T.cust === k && T.bills.i === i && T.bills.j === j) { T.bills.d = r && r.ok !== false ? r : { bills: [], rets: [], top: [] }; draw(); } }
  catch (e) { toast(String((e && e.message) || e), true); }
}
/** wires the list, the customer card and the Scoreboard. goSub(sub) opens another Plan sub-tab. */
export function wireGrid(root, draw, goSub) {
  const any = root.querySelector('[data-tgrid],[data-tgwait]'); if (!any) return;
  if (!T.d && !T.busy && !T.err) { load(draw, T.fy); return; }
  const el = root.querySelector('[data-tgrid]'); if (!el) return;
  el.onchange = (e) => { const i = e.target; if (!i || !i.dataset) return; if (i.dataset.txb != null) onBox(i, el); else if (i.dataset.txh != null) onHist(i, el); };
  el.onkeydown = (e) => { const i = e.target; if (e.key === 'Enter' && i.dataset && (i.dataset.txb != null || i.dataset.txh != null)) i.blur(); else if ((e.key === 'Enter' || e.key === ' ') && i.dataset && i.dataset.txsbper != null) i.click(); };
  el.oninput = (e) => { const i = e.target; if (!i.dataset || i.dataset.txsearch == null) return; T.q = i.value.trim().toLowerCase(); el.querySelectorAll('[data-txrow]').forEach((r) => { const c = T.by[r.dataset.txrow]; r.hidden = !!(T.q && c && !hay(c).includes(T.q)); }); };
  el.onclick = (e) => {
    const b = e.target.closest('button,[data-txsbper]'); if (!b || !el.contains(b)) return; const ds = b.dataset, unsaved = T.dirty.size || T.hd.size;
    if (ds.txfy != null) { if (unsaved) return toast(L('saveFirst'), true); T.cust = null; T.bills = null; return load(draw, T.fy + Number(ds.txfy)); }
    if (ds.txview != null) { T.view = ds.txview; T.fill = false; return draw(); }
    if (ds.txper != null) { T.per = unpk(ds.txper); return draw(); }
    if (ds.txoq != null) { T.openQ = ds.txoq === '' ? null : Number(ds.txoq); return draw(); }
    if (ds.txlv != null) { T.lvl = ds.txlv; return draw(); }
    if (ds.txcust != null) { T.cust = ds.txcust; T.bills = null; draw(); return window.scrollTo(0, 0); }
    if (ds.txback != null) { T.cust = null; T.bills = null; return draw(); }
    if (ds.txfillopen != null) { T.fill = !T.fill; return draw(); }
    if (ds.txfillgo != null) return fillAll(el, draw);
    if (ds.txsave != null) return saveAll(b, draw);
    if (ds.txundo != null) { T.dirty.clear(); T.hd.clear(); return load(draw, T.fy); }
    if (ds.txxls != null) return xls();
    if (ds.txbills != null) return openBills(draw, Number(ds.txbills), 0);
    if (ds.txby != null && T.bills) return openBills(draw, T.bills.i, Number(ds.txby));
    if (ds.txbclose != null) { T.bills = null; return draw(); }
    if (ds.txsbper != null) { T.view = 'cmp'; T.per = unpk(ds.txsbper); T.cust = null; if (goSub) goSub('tg'); else draw(); }
  };
}

const SKIN = `<style>
.tx{min-width:0;padding-bottom:72px;--ink:#221B18;--gold:#B08D57;--gs:#FFFDF8;--ln:#ECE6DB;--mu:#6A615B;--dg:#7A5E2E;color:var(--ink)}
.tx-empty{padding:26px 12px;text-align:center;color:#6A615B}.tx-empty.bad{color:#A3302B}
.tx-top{display:flex;flex-wrap:wrap;gap:10px;align-items:center;justify-content:space-between;margin:12px 0 6px}
.tx-fy{display:flex;align-items:center;gap:10px}.tx-fy b{font-family:Lora,Georgia,serif;font-size:22px;font-weight:700}
.tx-ar{width:40px;height:40px;border:1px solid var(--ln);border-radius:10px;background:#fff;font-size:20px;color:var(--dg)}
.tx-tools{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.tx-in[type=search]{width:230px}.tx-in{height:42px;border:1px solid var(--ln);border-radius:12px;background:#fff;padding:0 12px;font:inherit;font-size:14px;min-width:0;color:var(--ink)}
.tx-btn{height:42px;padding:0 14px;border:1px solid var(--ln);border-radius:12px;background:#fff;font-size:14px;color:var(--ink);white-space:nowrap}
.tx-btn.k{background:var(--ink);color:#FBFAF7;border-color:var(--ink);font-weight:600}
.tx-tiles{display:flex;flex-wrap:wrap;gap:6px 28px;align-items:baseline;margin:6px 2px 10px}
.tx-tiles span{font-size:12.5px;color:var(--mu)}.tx-tiles b{font-size:18px;font-weight:700;margin-left:7px;font-variant-numeric:tabular-nums}.tx-tiles small{font-size:12px;color:var(--mu);margin-left:6px}
.tx-tiles p{flex-basis:100%;margin:0;font-size:12px;color:var(--mu)}
.tx-chips{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:6px 0;padding-bottom:1px}.tx-chips::-webkit-scrollbar{display:none}
.tx-chips button{flex:none;height:36px;padding:0 13px;border:1px solid var(--ln);border-radius:999px;background:#fff;font-size:13.5px;color:var(--mu);white-space:nowrap}
.tx-chips button.on{background:var(--ink);color:#FBFAF7;border-color:var(--ink)}
.tx-views button{height:40px;font-weight:600}.tx-views button.on{background:var(--maroon);border-color:var(--maroon);color:var(--on-brand)}
.tx-lv{margin-top:2px}.tx-lv button{font-weight:600}.tx-lv button.on{background:var(--maroon);border-color:var(--maroon);color:var(--on-brand)}
.tx-fill{display:flex;gap:8px;align-items:center;flex-wrap:wrap;background:#fff;border:1px solid var(--ln);border-radius:14px;padding:8px 12px;margin:6px 0;font-size:14px}.tx-fill .tx-in{width:76px;text-align:right}
.tx-list{background:#fff;border:1px solid var(--ln);border-radius:16px;overflow:hidden;margin-top:8px}
.tx-r{display:grid;grid-template-columns:40px minmax(240px,2.4fr) repeat(var(--n),minmax(70px,1fr));gap:0 8px;align-items:center;padding:9px 12px;border-bottom:1px solid #EFE9DF}
.tx-r[hidden]{display:none}.tx-r:last-child{border-bottom:0}
.tx-h{background:#FBFAF7;font-size:11.5px;font-weight:600;letter-spacing:.03em;color:var(--mu);padding-top:11px;padding-bottom:11px}.tx-h .c{text-align:right}
.tx-no{font-size:13px;font-weight:600;color:var(--dg);font-variant-numeric:tabular-nums}
.tx-nm{display:block;width:100%;min-width:0;text-align:left;background:none;border:0;padding:0;font:inherit;color:inherit;border-radius:8px}
.tx-nm>b{display:block;font-size:14.5px;font-weight:600;line-height:1.25;white-space:normal;word-break:break-word}.tx-nm>b i{display:none;font-style:normal;color:var(--dg);margin-right:8px;font-size:13px}
.tx-nm small{display:block;font-size:12px;color:var(--mu);white-space:normal;overflow-wrap:anywhere;margin-top:1px}
.tx-gb{display:inline-block;font-size:10px;font-weight:700;padding:1px 6px;border-radius:6px;margin-right:6px;line-height:1.5;vertical-align:1px}
.g-a{background:#E7F1E8;color:#2E7D32}.g-b{background:var(--gs);color:var(--dg);border:1px solid #E7D9BC}.g-c{background:#F5E8E7;color:#A3302B}
.tx-m2{font-size:11.5px;color:var(--mu);margin-top:3px;line-height:1.6}
.tx-m2 em{font-style:normal;color:#C9BCA6;margin:0 5px}
.tx-m2 span{white-space:nowrap}
.rb{font-style:normal;font-weight:600}.rb.lo{color:#2E7D32}.rb.md{color:#B08D57}.rb.hi{color:#A3302B}
.tx-r .c{text-align:right;font-size:14px;font-variant-numeric:tabular-nums;min-width:0}
.tx-b{width:100%;box-sizing:border-box;height:40px;border:1px solid #E6DFD3;border-radius:10px;background:#fff;padding:0 9px;text-align:right;font:inherit;font-size:14px;font-variant-numeric:tabular-nums;color:var(--ink);min-width:0}
.tx-b::placeholder{color:#A49B93}.tx-b.g{border-color:var(--gold);background:var(--gs);font-weight:600}.tx-b:focus{outline:2px solid var(--gold);outline-offset:1px}.tx-b:disabled{background:#FBFAF7}
.tx-up{color:#2E7D32}.tx-dn{color:#A3302B}.tx-mu{color:var(--mu)}
.tx-note{font-size:12px;color:var(--mu);margin:10px 2px;line-height:1.6}
.tx-save{position:fixed;left:50%;transform:translateX(-50%);width:min(620px,calc(100vw - 24px));box-sizing:border-box;bottom:14px;display:flex;gap:8px;align-items:center;justify-content:flex-end;background:var(--ink);color:#FBFAF7;border-radius:14px;padding:8px 8px 8px 16px;z-index:30;font-size:14px;box-shadow:0 6px 24px rgba(34,27,24,.22)}
.tx-save span{margin-right:auto}.tx-save .tx-btn{height:40px;background:transparent;color:#FBFAF7;border-color:#6A615B}.tx-save .tx-btn.k{background:var(--gold);border-color:var(--gold);color:var(--ink)}
.tx-cn{min-width:0;flex:1}.tx-cn b{display:block;font-family:Lora,Georgia,serif;font-size:20px}.tx-cn small{font-size:12.5px;color:var(--mu)}
.tx-tw{overflow-x:auto;background:#fff;border:1px solid var(--ln);border-radius:16px;margin-top:8px}
.tx-t{width:100%;min-width:780px;border-collapse:separate;border-spacing:0;font-variant-numeric:tabular-nums}.tx-t.sb{min-width:640px}
.tx-t th,.tx-t td{padding:6px 8px;border-bottom:1px solid #EFE9DF;text-align:right;font-size:14px;font-weight:400}
.tx-t thead th{background:#FBFAF7;font-size:11.5px;font-weight:600;letter-spacing:.03em;color:var(--mu);padding:11px 8px;white-space:nowrap}
.tx-t th:first-child{text-align:left;position:sticky;left:0;background:#fff;white-space:nowrap;z-index:1}.tx-t thead th:first-child{background:#FBFAF7}
.tx-t tr.y th,.tx-t tr.y td{font-weight:700;background:#F6F1E7}.tx-t tr.q th,.tx-t tr.q td{font-weight:600;background:#FBFAF7}.tx-t tr.m th{padding-left:20px;color:var(--mu)}
.tx-t tbody tr:last-child th,.tx-t tbody tr:last-child td{border-bottom:0}.tx-t.sb td,.tx-t.sb th{padding:11px 10px}.tx-t.sb tbody tr{cursor:pointer}
.tx-t td .tx-b{min-width:74px;height:36px}.tx-mb{background:none;border:0;padding:6px 0;font:inherit;color:var(--dg)}
.tx-bills{background:#fff;border:1px solid var(--gold);border-radius:16px;padding:10px 14px;margin:8px 0}.tx-bh{display:flex;justify-content:space-between;align-items:center}.tx-bh b{font-size:16px}
.tx-bills h4{margin:10px 0 4px;font-size:12px;color:var(--mu);font-weight:600}.tx-bills ul{list-style:none;margin:0;padding:0}
.tx-bills li{display:grid;grid-template-columns:1fr auto 92px;gap:10px;padding:7px 0;border-bottom:1px solid #EFE9DF;font-size:13.5px}.tx-bills li:last-child{border-bottom:0}.tx-bills li b{text-align:right}.tx-bills li span:nth-child(2){color:var(--mu)}
@media(max-width:720px){.tx-h,.tx-no{display:none}.tx-nm>b i{display:inline}
.tx-r{grid-template-columns:repeat(var(--pn),minmax(0,1fr));gap:6px;padding:10px}.tx-nm{grid-column:1/-1}.tx-r .c.x{display:none}
.tx-r .c::before{content:attr(data-l);display:block;font-size:10.5px;color:var(--mu);margin-bottom:2px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.tx-save{bottom:calc(76px + env(safe-area-inset-bottom,0px))}.tx-b{padding:0 6px;font-size:13.5px}.tx-tools{width:100%}.tx-tools .tx-in{flex:1;width:auto}.tx-tiles{gap:6px 18px}.tx-tiles b{font-size:16px}}
</style>`;
