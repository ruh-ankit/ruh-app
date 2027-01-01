// Production — the job card of one lot (Ankit 10 Dec 2026): ONE card per lot from the first purchase to the last piece.
// Number = design no. + lot no. (5126-1, 5126-2 …) — given once by the server, oldest lot first, never changed.
// Read only: every number comes from the same engine and the same slips as the rest of the app; nobody types a job card.
// Shown inside the lot view: one always-visible line ("what is stopping this lot" + expected ready day) and a folded page:
//   1 POs and fabric of the design   2 every job with Given / Back / Still out, a dot and a clock   3 yield
//   4 fabric per piece, plan against given   5 cost per piece (Super Admin only — rates never reach staff)
import { rpc } from '../../shared/auth.js';
import { save as saveOnce } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { fmtName, fmtDay, fmtNum, fmtQty, fmtMoney, unitText } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { dueList } from './data.js';
import { stageTotals } from './clear_nums.js';
import { loadPartFlow, partFlowHtml } from './part_flow.js';
import { smartHtml, SMART_CSS } from './centre_smart.js';

const W = {
  en: { card: 'Job card', stop: 'What is stopping this lot', none: 'Nothing. Every piece is back.', withK: 'with', days: 'days', hold: 'on hold for quality check',
    toGive: 'waiting in house to be given for', inTitle: 'What is needed (inputs)', needV: 'to give', dueV: 'due', waitV: 'Waiting on', allInV: 'All inputs are in', notStV: 'Not started', byClothV: 'by cloth', atV: 'at', ready: 'Expected ready', po: 'POs and fabric of this design', noPo: 'No PO for this design.', ord: 'Ordered', rec: 'Received',
    jobs: 'Jobs', given: 'Given', back: 'Back', out: 'Still out', notYet: 'not started', yield: 'Yield', plan: 'Planned', fresh: 'Fresh pieces received', short: 'short',
    fab: 'Fabric per piece', planPer: 'plan', gotPer: 'given', more: 'more', less: 'less', cost: 'Cost per piece (only you see this)', fabCost: 'Fabric', workCost: 'Karigar work',
    noRate: 'rate missing', noWork: 'Karigar rates are not in the app yet.', per: 'per piece', total: 'Total', lot: 'Lot', late: 'late', closed: 'Closed', est: 'estimate',
    cl: 'Close the lot', left: 'Leftover fabric', bought: 'Bought', givenAll: 'Given to lots', should: 'Should be left', meas: 'Measured now', wh: 'Back to warehouse', scrap: 'Scrap',
    within: 'Within the limit. No approval needed.', over: 'Difference is big. Needs OK.', rej: 'Rejected pieces: where do they go?', sec: 'Seconds stock', match: 'must add up to', save: 'Close lot', saving: 'Saving…',
    wait: 'Waiting for OK', okBtn: 'OK, close', noBtn: 'Send back', done: 'Lot closed', back: 'Sent back. Please check and send again.', needM: 'Type the measured metres.', err: 'Could not save. Please try again.', noFab: 'No fabric to measure.', pcs: 'Pieces', noPoFab: 'no PO',
    sz: 'Change lot size', szNew: 'New lot size', szWhy: 'Why?', szSend: 'Send for OK', szSave: 'Save', szX: 'Close', szNeed: 'Type the new size and pick why.', whyL: ['Fabric was short', 'Fabric damaged', 'Order changed', 'Other'],
    pz: 'Plan sizes', pzT: 'Planned sizes', pzHint: 'Divide the lot into sizes. Optional. Type only numbers.', pzTot: 'Total', pzClr: 'Clear', pzOver: 'does not match the lot', pzSz: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'] },
  hi: { card: 'जॉब कार्ड', stop: 'यह लॉट कहाँ रुका है', none: 'कुछ नहीं। सारे पीस वापस आ गए।', withK: '— पास है', days: 'दिन', hold: 'क्वालिटी जाँच के लिए रुके',
    toGive: 'घर में पड़े हैं, देना है —', inTitle: 'क्या चाहिए (इनपुट)', needV: 'देना है', dueV: 'बाकी', waitV: 'इनका इंतज़ार', allInV: 'सब इनपुट आ गए', notStV: 'शुरू नहीं', byClothV: 'कपड़े से', atV: 'पर है', ready: 'तैयार होने की उम्मीद', po: 'इस डिज़ाइन के PO और कपड़ा', noPo: 'इस डिज़ाइन का कोई PO नहीं।', ord: 'ऑर्डर', rec: 'आया',
    jobs: 'काम', given: 'दिया', back: 'वापस', out: 'अभी बाहर', notYet: 'शुरू नहीं', yield: 'कितना बना', plan: 'तय', fresh: 'अच्छे पीस आए', short: 'कम',
    fab: 'हर पीस में कपड़ा', planPer: 'तय', gotPer: 'दिया', more: 'ज़्यादा', less: 'कम', cost: 'हर पीस की लागत (सिर्फ़ आप देखते हैं)', fabCost: 'कपड़ा', workCost: 'कारीगर का काम',
    noRate: 'रेट नहीं है', noWork: 'कारीगर के रेट अभी ऐप में नहीं हैं।', per: 'हर पीस', total: 'कुल', lot: 'लॉट', late: 'देर', closed: 'बंद', est: 'अंदाज़ा',
    cl: 'लॉट बंद करें', left: 'बचा हुआ कपड़ा', bought: 'खरीदा', givenAll: 'लॉट को दिया', should: 'इतना बचना चाहिए', meas: 'अभी नापा', wh: 'वेयरहाउस में वापस', scrap: 'स्क्रैप',
    within: 'सीमा के अंदर। मंज़ूरी नहीं चाहिए।', over: 'फ़र्क ज़्यादा है। मंज़ूरी चाहिए।', rej: 'रिजेक्ट पीस: कहाँ जाएँगे?', sec: 'सेकंड्स स्टॉक', match: 'जोड़ होना चाहिए', save: 'लॉट बंद करें', saving: 'सेव हो रहा है…',
    wait: 'मंज़ूरी का इंतज़ार', okBtn: 'ठीक है, बंद करें', noBtn: 'वापस भेजें', done: 'लॉट बंद', back: 'वापस भेजा गया। जाँचकर फिर भेजें।', needM: 'नापा हुआ मीटर लिखें।', err: 'सेव नहीं हुआ। फिर कोशिश करें।', noFab: 'नापने के लिए कपड़ा नहीं।', pcs: 'पीस', noPoFab: 'PO नहीं',
    sz: 'लॉट साइज़ बदलें', szNew: 'नया लॉट साइज़', szWhy: 'क्यों?', szSend: 'मंज़ूरी के लिए भेजें', szSave: 'सेव', szX: 'बंद करें', szNeed: 'नया साइज़ लिखें और कारण चुनें।', whyL: ['कपड़ा कम था', 'कपड़ा खराब निकला', 'ऑर्डर बदल गया', 'और कुछ'],
    pz: 'साइज़ प्लान', pzT: 'प्लान्ड साइज़', pzHint: 'लॉट को साइज़ में बाँटें। ज़रूरी नहीं। सिर्फ़ नंबर लिखें।', pzTot: 'कुल', pzClr: 'मिटाएँ', pzOver: 'लॉट से मेल नहीं खाता', pzSz: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'] },
  bn: { card: 'জব কার্ড', stop: 'এই লট কোথায় আটকে', none: 'কিছু না। সব পিস ফিরে এসেছে।', withK: '— কাছে', days: 'দিন', hold: 'কোয়ালিটি দেখার জন্য আটকে',
    toGive: 'ঘরে পড়ে আছে, দিতে হবে —', inTitle: 'কী দরকার (ইনপুট)', needV: 'দিতে হবে', dueV: 'বাকি', waitV: 'অপেক্ষায়', allInV: 'সব ইনপুট এসেছে', notStV: 'শুরু হয়নি', byClothV: 'কাপড় অনুযায়ী', atV: '—', ready: 'তৈরি হওয়ার আশা', po: 'এই ডিজাইনের PO ও কাপড়', noPo: 'এই ডিজাইনের কোনো PO নেই।', ord: 'অর্ডার', rec: 'এসেছে',
    jobs: 'কাজ', given: 'দেওয়া', back: 'ফেরত', out: 'এখনও বাইরে', notYet: 'শুরু হয়নি', yield: 'কত হল', plan: 'ঠিক করা', fresh: 'ভালো পিস এসেছে', short: 'কম',
    fab: 'প্রতি পিসে কাপড়', planPer: 'ঠিক', gotPer: 'দেওয়া', more: 'বেশি', less: 'কম', cost: 'প্রতি পিসের খরচ (শুধু আপনি দেখেন)', fabCost: 'কাপড়', workCost: 'কারিগরের কাজ',
    noRate: 'রেট নেই', noWork: 'কারিগরের রেট এখনও অ্যাপে নেই।', per: 'প্রতি পিস', total: 'মোট', lot: 'লট', late: 'দেরি', closed: 'বন্ধ', est: 'আন্দাজ',
    cl: 'লট বন্ধ করুন', left: 'বাকি কাপড়', bought: 'কেনা', givenAll: 'লটে দেওয়া', should: 'এতটা থাকার কথা', meas: 'এখন মাপা', wh: 'ওয়্যারহাউসে ফেরত', scrap: 'স্ক্র্যাপ',
    within: 'সীমার মধ্যে। অনুমোদন লাগবে না।', over: 'ফারাক বেশি। অনুমোদন লাগবে।', rej: 'রিজেক্ট পিস: কোথায় যাবে?', sec: 'সেকেন্ডস স্টক', match: 'যোগফল হতে হবে', save: 'লট বন্ধ করুন', saving: 'সেভ হচ্ছে…',
    wait: 'অনুমোদনের অপেক্ষা', okBtn: 'ঠিক আছে, বন্ধ করুন', noBtn: 'ফেরত পাঠান', done: 'লট বন্ধ', back: 'ফেরত পাঠানো হয়েছে। দেখে আবার পাঠান।', needM: 'মাপা মিটার লিখুন।', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', noFab: 'মাপার কাপড় নেই।', pcs: 'পিস', noPoFab: 'PO নেই',
    sz: 'লট সাইজ বদলান', szNew: 'নতুন লট সাইজ', szWhy: 'কেন?', szSend: 'অনুমোদনের জন্য পাঠান', szSave: 'সেভ', szX: 'বন্ধ করুন', szNeed: 'নতুন সাইজ লিখুন আর কারণ বাছুন।', whyL: ['কাপড় কম ছিল', 'কাপড় খারাপ ছিল', 'অর্ডার বদলেছে', 'অন্য কিছু'],
    pz: 'সাইজ প্ল্যান', pzT: 'প্ল্যান্ড সাইজ', pzHint: 'লটকে সাইজে ভাগ করুন। দরকার নেই। শুধু নম্বর লিখুন।', pzTot: 'মোট', pzClr: 'মুছুন', pzOver: 'লটের সাথে মিলছে না', pzSz: ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'] },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (n) => Math.round(n * 1000) / 1000, r2 = (n) => Math.round(n * 100) / 100;
export const designKey = (d) => String(d || '').toUpperCase().replace(/^\s*RUH\s*/, '').replace(/\s+/g, '');
const up = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');
const dayDiff = (a, b) => (a && b ? Math.max(0, Math.round((Date.parse(b) - Date.parse(a)) / 864e5)) : 0);
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);
const DONE = ['Completed', 'Force Closed', 'Cancelled'];
export const LATE_DAYS = 12, HOUSE_DAYS = 2;   // the same two rules as the rest of the app: 12 days with a karigar, 2 days in house

let CL = { limit: 0.5, rows: {} }, lotsOf = () => [];   // lot closings from the server; every lot (for "given to all lots of the design")
const FORM = {};   // the closing form being filled, per lot
let LS = [], SZ = null;   // lot size requests from the server; the one lot-size form that is open { key: job|cid, lot, why, busy, msg }
let PLAN = {}, PZ = null;   // planned sizes per colour-lot (key job|COLOURNAME → {S:..}); the one plan form that is open { key, cid, colour, sz: {S:..}, busy, msg }
const nkz = (v) => String(v ?? '').replace(/\s+/g, ' ').trim().toUpperCase();
const planKey = (job, name) => nkz(job) + '|' + nkz(name);
const WHY_SAVE = W.en.whyL;   // saved in English, shown in the person's language
export function setLotSizes(a) { LS = a || []; }
export function setLots(fn) { lotsOf = fn || (() => []); }
export function setClosings(o) { CL = o || { limit: 0.5, rows: {} }; }
let JC = null, busy = false;   // server answer: { sa, lots: { job_no: lot_no }, po: [...], rates: [...] | null }
export async function loadJobCards(redraw) {
  if (busy) return; busy = true;
  try { const [r, c, z, pl] = await Promise.all([rpc('ruh_prod_jobcards'), rpc('ruh_prod_lot_closings').catch(() => null), rpc('ruh_prod_lot_sizes').catch(() => null), rpc('ruh_prod_plan_get').catch(() => null)]);
    if (c && c.rows) CL = c; if (Array.isArray(z)) LS = z;
    if (Array.isArray(pl)) { const m = {}; pl.forEach((p) => { if (p && p.job && p.colour && p.sizes) m[planKey(p.job, p.colour)] = p.sizes; }); PLAN = m; }
    if (r && r.lots) { JC = r; if (redraw) redraw(); } } catch { /* the lot view works without it */ }
  busy = false;
}
/** Ankit 10 Dec: the old number (JC/26-27/0061) is taken off the screens step by step. Step 1: lots started on or after this day show
 *  only the new number; older lots keep the old number as a small line. It is never deleted — it stays the key of every slip and still searches. */
export const NEW_ONLY_FROM = '2026-12-10';
export const showOldNo = (b) => !lotLabel(b) || String(b.job.date || '') < NEW_ONLY_FROM;
/** the new number of a job card from its old number + design ('' when not known yet): lists, search and the printed slips use this */
export const jcNo = (jobNo, design) => { const n = JC && JC.lots && JC.lots[jobNo]; return n ? `JC/${String(design || '').trim()}/${n}` : ''; };
/** what a list shows for a lot: the new number; the old one only until the server has answered */
export const jcShow = (jobNo, design) => jcDaily(jobNo, design) || String(jobNo || '');
/** Ankit 27 Dec 2026: the DAILY name of a lot, "4078/2" (design/lot) — what staff say, search and write; shown big on every screen and slip */
export const jcDaily = (jobNo, design) => { const n = JC && JC.lots && JC.lots[jobNo]; return n ? `${String(design || '').trim()}/${n}` : ''; };
/** financial year of a day, "26-27" (April to March) */
export const fyOf = (day) => { const d = String(day || ''), y = Number(d.slice(0, 4)) || 0, m = Number(d.slice(5, 7)) || 4; const a = m >= 4 ? y : y - 1; return a ? `${String(a).slice(2)}-${String(a + 1).slice(2)}` : ''; };
/** the FULL number, "JC/26-27/53/4078/2" (year / serial / design / lot); shown small on the job card, papers and reports. Without a lot number: the old number */
export const jcFull = (jobNo, design, date) => { const n = JC && JC.lots && JC.lots[jobNo], s = (JC && JC.serials && JC.serials[jobNo]) || null;
  return n ? ['JC', (s && s.fy) || fyOf(date), s && s.n ? String(s.n) : '', String(design || '').trim(), String(n)].filter(Boolean).join('/') : String(jobNo || ''); };
/** "lot 2" number alone (the design is already on the line) */
export const lotNoOf = (jobNo) => (JC && JC.lots && JC.lots[jobNo]) || '';
/** Ankit 27 Dec 2026: the running serial of a job card in its financial year, { fy: '26-27', n: 53 } (given once by the server in start order; null until it has answered) */
export const serialOf = (jobNo) => (JC && JC.serials && JC.serials[jobNo]) || null;
/** for tests and for showing a saved copy */
export function setJobCards(o) { JC = o; }
// 19 Dec 2026 (job card centre): what the centre lists need from this file — the saved size plans, and the owner-only rates
export const hasPlan = (job, colour) => !!PLAN[planKey(job, colour)];
export const planOf = (job, colour) => PLAN[planKey(job, colour)] || null;
export const planStamp = () => PLAN;   // a new object each time the plans are read again
export const jcSa = () => !!(JC && JC.sa);
export const jcRates = () => (JC && JC.sa && Array.isArray(JC.rates) ? JC.rates : null);
/** which job cards are unfolded (kept across redraws and the smart refresh) */
const JC_OPEN = new Set();
export function bindJobCard(root, redraw = () => {}) { root.querySelectorAll('details.jc-d[data-jc]').forEach((d) => { d.ontoggle = () => { if (d.open) { JC_OPEN.add(d.dataset.jc); loadPartFlow(d.dataset.jc, redraw); } else JC_OPEN.delete(d.dataset.jc); }; });
  root.querySelectorAll('details.jc-d[open][data-jc]').forEach((d) => loadPartFlow(d.dataset.jc, redraw));
  const F = (e) => (FORM[e.closest('[data-jcl]').dataset.jcl] = FORM[e.closest('[data-jcl]').dataset.jcl] || { fab: {} });
  const one = (v) => { const s = String(v ?? '').replace(/[^0-9.]/g, ''), i = s.indexOf('.'); return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, ''); };
  root.querySelectorAll('[data-jcm]').forEach((e) => { e.oninput = () => { e.value = one(e.value); const f = F(e); (f.fab[e.dataset.jcm] = f.fab[e.dataset.jcm] || {}).m = e.value;
      // the "within the limit / needs OK" line changes in place: a redraw here would take the next box away from under the finger
      const n = e.closest('.jc-f').querySelector('[data-jcn]'), ex = e.dataset.exp, has = /^\d+(\.\d+)?$/.test(e.value);
      if (n) { const show = has && ex !== ''; n.hidden = !show; if (show) { const big = Math.abs(Number(ex) - Number(e.value)) > (Number(CL.limit) || 0.5); n.className = 'jc-note ' + (big ? 'bad' : 'ok'); n.textContent = big ? L('over') : L('within'); } } }; });
  root.querySelectorAll('[data-jcd]').forEach((b) => { b.onclick = () => { const [k, d] = JSON.parse(b.dataset.jcd), f = F(b); (f.fab[k] = f.fab[k] || {}).dest = d; redraw(); }; });
  root.querySelectorAll('[data-jcr]').forEach((e) => { e.oninput = () => { e.value = e.value.replace(/\D/g, ''); F(e)[e.dataset.jcr] = e.value; }; });
  const send = async (b, body) => { const job = b.closest('[data-jcl]').dataset.jcl, f = (FORM[job] = FORM[job] || { fab: {} }); if (f.busy) return; f.busy = true; f.msg = ''; redraw();
    try { const r = await saveOnce('ruh_prod_lot_close', { p: { job, ...body } }); f.busy = false;   // one save per tap (shared save door)
      if (r && r.ok) { delete FORM[job]; try { const c = await rpc('ruh_prod_lot_closings'); if (c && c.rows) CL = c; } catch { /* next refresh shows it */ } } else f.msg = (r && r.msg) || L('err');
    } catch { f.busy = false; f.msg = L('err'); }
    redraw(); };
  root.querySelectorAll('[data-jcs]').forEach((b) => { b.onclick = () => { const job = b.closest('[data-jcl]').dataset.jcl, f = (FORM[job] = FORM[job] || { fab: {} }), rows = JSON.parse(b.dataset.jcs);
    if (rows.some((r) => !/^\d+(\.\d+)?$/.test(String((f.fab[r.k] || {}).m ?? '')))) { f.msg = L('needM'); return redraw(); }
    const rej = Number(b.dataset.rej) || 0, sec = Number(f.sec || 0), scr = Number(f.scr || 0);
    if (rej > 0 && sec + scr !== rej) { f.msg = `${L('sec')} + ${L('scrap')}: ${L('match')} ${rej}`; return redraw(); }
    send(b, { fabric: rows.map((r) => ({ fabric: r.fabric, colour: r.colour, expected: r.exp == null ? '' : String(r.exp), measured: String(f.fab[r.k].m), dest: (f.fab[r.k] || {}).dest || 'Warehouse' })), seconds: String(sec), scrap: String(scr) }); }; });
  root.querySelectorAll('[data-jco]').forEach((b) => { b.onclick = () => send(b, { do: b.dataset.jco }); });
  // lot size change (asks the Super Admin; his own change applies at once)
  const sizeSend = async (body) => { if (SZ && SZ.busy) return; const z = (SZ = SZ || {}); z.busy = true; z.msg = ''; redraw();
    try { const r = await saveOnce('ruh_prod_lot_size', { p: body }); z.busy = false;
      if (r && r.ok) { SZ = null; try { const a = await rpc('ruh_prod_lot_sizes'); if (Array.isArray(a)) LS = a; } catch { /* next refresh shows it */ } } else z.msg = (r && r.msg) || L('err');
    } catch { z.busy = false; z.msg = L('err'); }
    redraw(); };
  root.querySelectorAll('[data-jz]').forEach((b) => { b.onclick = () => { SZ = { key: b.dataset.jz, lot: '', why: '' }; redraw(); }; });
  root.querySelectorAll('[data-jzx]').forEach((b) => { b.onclick = () => { SZ = null; redraw(); }; });
  root.querySelectorAll('[data-jzn]').forEach((e) => { e.oninput = () => { e.value = e.value.replace(/\D/g, ''); if (SZ) SZ.lot = e.value; }; });
  root.querySelectorAll('[data-jzw]').forEach((b) => { b.onclick = () => { if (SZ) { SZ.why = b.dataset.jzw; redraw(); } }; });
  root.querySelectorAll('[data-jzs]').forEach((b) => { b.onclick = () => { if (!SZ) return; if (!(Number(SZ.lot) > 0) || !SZ.why) { SZ.msg = L('szNeed'); return redraw(); }
    const [job, cid] = SZ.key.split('|'); sizeSend({ job, cid, lot: String(SZ.lot), why: SZ.why }); }; });
  root.querySelectorAll('[data-jzo]').forEach((b) => { b.onclick = () => sizeSend({ do: b.dataset.jzo, id: b.dataset.id }); });
  // planned sizes per colour-lot (Ankit 17/18 Dec): typed by hand, optional, Manager+ only; warns (never blocks) when the total is not the lot size
  const planSend = async (body) => { if (PZ && PZ.busy) return; const z = PZ; if (!z) return; z.busy = true; z.msg = ''; redraw();
    try { const r = await saveOnce('ruh_prod_plan_set', { p: body }); z.busy = false;
      if (r && r.ok) { PLAN[z.key] = body.sizes; PZ = null;
        try { const a = await rpc('ruh_prod_plan_get'); if (Array.isArray(a)) { const m = {}; a.forEach((p) => { if (p && p.job && p.colour && p.sizes) m[planKey(p.job, p.colour)] = p.sizes; }); PLAN = m; } } catch { /* next refresh shows it */ } }
      else z.msg = (r && r.msg) || L('err'); } catch { z.busy = false; z.msg = L('err'); } redraw(); };
  root.querySelectorAll('[data-pz]').forEach((b) => { b.onclick = () => { PZ = { key: b.dataset.pz, job: b.dataset.job, cid: b.dataset.cid, colour: b.dataset.cn, lot: Number(b.dataset.lot) || 0, sz: { ...(PLAN[b.dataset.pz] || {}) } }; redraw(); }; });
  root.querySelectorAll('[data-pzx]').forEach((b) => { b.onclick = () => { PZ = null; redraw(); }; });
  root.querySelectorAll('[data-pzclr]').forEach((b) => { b.onclick = () => { if (PZ) { PZ.sz = {}; redraw(); } }; });
  root.querySelectorAll('[data-pzc]').forEach((e) => { e.oninput = () => { e.value = e.value.replace(/\D/g, ''); if (!PZ) return; const z = e.dataset.pzc; if (e.value === '') delete PZ.sz[z]; else PZ.sz[z] = e.value;
      // update the running total in place (a redraw here would take the box away from under the finger)
      const t = e.closest('.jc-pz') && e.closest('.jc-pz').querySelector('[data-pzt]'); if (t) { const lot = Number(t.dataset.lot) || 0, vt = Object.keys(PZ.sz).reduce((a, k) => a + (Number(PZ.sz[k]) || 0), 0);
        t.className = 'jc-note ' + (vt === lot ? 'ok' : 'bad'); t.innerHTML = `${L('pzTot')} <b>${fmtNum(vt)}</b> / ${L('lot')} <b>${fmtNum(lot)}</b>${vt && vt !== lot ? ` · ${L('pzOver')}` : ''}`; } }; });
  root.querySelectorAll('[data-pzs]').forEach((b) => { b.onclick = () => { if (!PZ) return; const sizes = {}; Object.keys(PZ.sz).forEach((k) => { const n = Number(PZ.sz[k]); if (n > 0) sizes[k] = n; });
    planSend({ job: PZ.job, colour: PZ.colour, colour_id: PZ.cid, sizes }); }; }); }
/** "JC/5126/1" — the job card number of a lot ('' until the server has answered) */
export function lotLabel(b) { const n = JC && JC.lots && JC.lots[b.job.no]; return n ? `JC/${String(b.job.design || '').trim()}/${n}` : ''; }   // Ankit 10 Dec: JC/<design>/<lot>; the old number (JC/26-27/0061) stays as the small line and still searches

/** what is still open on this lot, in plain words (pure): [{ t: 'k' | 'hold' | 'give', q, uom, who, stage, days, late }] */
export function stoppers(b, today) {
  if (DONE.includes(b.res.status)) return [];
  const out = [], byK = {};
  dueList([b], today).forEach((r) => { const k = up(r.karigar) + '|' + r.stage + '|' + r.uom, o = (byK[k] = byK[k] || { t: 'k', q: 0, uom: r.uom, who: r.karigar, stage: r.stage, days: 0 });
    o.q = Math.max(o.q, r.pending); o.days = Math.max(o.days, r.days || 0); });
  Object.values(byK).forEach((o) => { o.late = o.days > LATE_DAYS; out.push(o); });
  const hold = (b.holds || []).filter((h) => h.st === 'On Hold' && h.qty > 0).reduce((a, h) => a + h.qty, 0);
  if (hold > 0) out.push({ t: 'hold', q: r3(hold), uom: 'PCS', late: true });
  // lying in house: ready for a job but not given yet (the biggest unit of each job counts once)
  const give = {};
  (b.res.order || []).forEach((key) => { const u = b.res.units[key]; if (!u || u.closed || u.used || !(u.toIssue > 0)) return;
    const uom = u.lid ? u.uom || 'PCS' : 'PCS', g = (give[u.stage] = give[u.stage] || { t: 'give', q: 0, uom, stage: u.stage }); if (u.toIssue > g.q) { g.q = u.toIssue; g.uom = uom; } });
  // only the first open step is "waiting in house": a later job cannot be given while an earlier one is still out
  const ord = (b.job.stages || []).map((s) => String(s).toLowerCase()), at = (s) => { const i = ord.indexOf(String(s).toLowerCase()); return i < 0 ? 999 : i; };
  const firstOpen = Math.min(999, ...out.filter((x) => x.stage).map((x) => at(x.stage)), ...Object.values(give).map((g) => at(g.stage)));
  Object.values(give).forEach((g) => { if (at(g.stage) <= firstOpen) out.push(g); });
  return out.sort((a, c) => (c.late ? 1 : 0) - (a.late ? 1 : 0) || (c.days || 0) - (a.days || 0));
}
/** every job of the lot with its clock (pure): [{ stage, given, back, out, uom, any, done, first, last, days, tone }] */
export function stageClock(b, today, stages) {   // stages = lotStages(b) of lot_view.js (passed in: no import circle)
  const ST = stageTotals(b), due = dueList([b], today);
  return (stages || []).map((s) => { const t = ST[s.stage] || { g: s.I, b: r3(s.R - s.H), o: r3(Math.max(0, s.I - s.R)) };
    const mv = b.moves.filter((m) => m.stage === s.stage && m.qty > 0 && m.status !== 'Cancelled'), ds = (ty) => mv.filter((m) => m.type === ty).map((m) => m.date).filter(Boolean).sort();
    const first = ds('I')[0] || '', lastR = ds('R').pop() || '', fin = s.any && s.done && !t.o;
    const out = Math.max(0, ...due.filter((r) => r.stage === s.stage).map((r) => r.days || 0));
    return { stage: s.stage, given: t.g, back: t.b, out: t.o, uom: s.uom, any: s.any, done: fin, first, last: lastR, kg: s.kg,
      days: !s.any ? 0 : fin ? dayDiff(first, lastR) : dayDiff(first, today), tone: !s.any ? 'grey' : fin ? 'green' : out > LATE_DAYS ? 'red' : 'amber' }; });
}
/** expected ready day (an estimate from the two rules: each job still open gets its 12 days, plus 2 days in house between jobs) */
export function readyBy(b, today, stages) {
  if (DONE.includes(b.res.status)) return '';
  const open = stageClock(b, today, stages).filter((s) => !s.done); if (!open.length) return today;
  let n = 0; open.forEach((s, i) => { n += s.any ? Math.max(1, LATE_DAYS - s.days) : LATE_DAYS; if (i) n += HOUSE_DAYS; });
  return addDays(today, n);
}
/** yield + fabric per piece (pure) */
export function yieldOf(b) {
  const lot = b.cols.reduce((a, c) => a + (Number(c.lot) || 0), 0), fresh = b.cols.reduce((a, c) => a + (Number((b.res.cols[c.id] || {}).ready) || 0), 0);
  const col = {}; b.cols.forEach((c) => { col[c.id] = c; });
  const fab = b.lines.filter((l) => !/^(PCS|SETS)$/i.test(l.uom || 'PCS')).map((l) => { const c = col[l.cid] || {}, first = (l.route || [])[0] || '';
    const given = r3(b.moves.filter((m) => m.type === 'I' && m.lid === l.id && (!first || m.stage === first) && m.status !== 'Cancelled').reduce((a, m) => a + m.qty, 0));
    const pcs = Number(c.lot) || 0;
    return { part: l.part, fabric: l.fabric || l.part, colour: c.name || '', uom: l.uom, plan: Number(l.qty) || 0, given, pcs, planPer: pcs ? r2((Number(l.qty) || 0) / pcs) : 0, gotPer: pcs && given ? r2(given / pcs) : 0 }; });
  return { lot, fresh, done: b.res.status === 'Completed', fab };
}
/** the POs of this lot's design, from the server answer (ordered / received; rate only when the server sent it) */
export function posOf(b) { const k = designKey(b.job.design); return ((JC && JC.po) || []).filter((p) => p.d === k); }
/** fabric cost of the lot (Super Admin only): metres given × the average PO rate of that fabric for the design */
export function costOf(b) {
  if (!JC || !JC.sa) return null;
  const po = posOf(b), y = yieldOf(b); let fabCost = 0, miss = 0;
  y.fab.forEach((f) => { const hit = (rows) => rows.filter((p) => p.rate != null && Number(p.rate) > 0);
    const same = hit(po.filter((p) => up(p.item) === up(f.fabric) && (!p.colour || up(p.colour) === up(f.colour)))), any = same.length ? same : hit(po.filter((p) => up(p.item) === up(f.fabric)));
    if (!any.length) { if (f.given > 0) miss++; return; }
    const q = any.reduce((a, p) => a + (Number(p.ord) || 0), 0), v = any.reduce((a, p) => a + (Number(p.ord) || 0) * Number(p.rate), 0), rate = q > 0 ? v / q : Number(any[0].rate);
    fabCost += f.given * rate; });
  const pcs = y.fresh > 0 ? y.fresh : y.lot;
  return { fab: r2(fabCost), miss, pcs, per: pcs > 0 ? r2(fabCost / pcs) : 0, work: (JC.rates || []).length > 0 };
}

const qty = (q, u) => esc(fmtQty(q, String(u || 'PCS').toLowerCase()));
const stopLine = (x) => (x.t === 'k' ? `<b>${qty(x.q, x.uom)}</b> ${L('withK')} <b>${esc(fmtName(x.who))}</b> · ${esc(stageName(x.stage))} · ${x.days} ${L('days')}${x.late ? ` · <b>${L('late')}</b>` : ''}`
  : x.t === 'hold' ? `<b>${qty(x.q, x.uom)}</b> ${L('hold')}` : `<b>${qty(x.q, x.uom)}</b> ${L('toGive')} <b>${esc(stageName(x.stage))}</b>`);

/** leftover fabric of the lot's design (pure): bought on PO − given to every lot of the design = should be left. exp = null when there is no PO for it */
export function leftoverRows(b) {
  const k = designKey(b.job.design), po = posOf(b).filter((p) => /^(MTR|MTRS|METER|METERS|METRE|METRES|MT|MTS)$/.test(up(p.uom))), all = lotsOf().filter((x) => designKey(x.job.design) === k), out = {};
  const lots = all.some((x) => x.job.no === b.job.no) ? all : all.concat([b]);
  yieldOf(b).fab.forEach((f) => { const key = up(f.fabric) + '|' + up(f.colour); if (out[key]) return;
    const hit = po.filter((p) => up(p.item) === up(f.fabric) && (!p.colour || up(p.colour) === up(f.colour))), bought = r3(hit.reduce((a, p) => a + (Number(p.rec) || 0), 0));
    let given = 0; lots.forEach((x) => yieldOf(x).fab.forEach((g) => { if (up(g.fabric) === up(f.fabric) && up(g.colour) === up(f.colour)) given += g.given; }));
    out[key] = { k: key, fabric: f.fabric, colour: f.colour, bought, given: r3(given), exp: hit.length ? r3(bought - given) : null }; });
  return Object.values(out);
}
/** "Close the lot" (stage 2, 10 Dec): only on a lot whose pieces are all back. Leftover fabric measured, rejects to seconds or scrap; a big difference or scrap waits for the Super Admin. */
function closeBlock(b, canWrite) {
  if (b.res.status !== 'Completed') return '';
  const c = (CL.rows || {})[b.job.no], lim = Number(CL.limit) || 0.5, no = esc(b.job.no);
  const figs = (x) => `${(x.fabric || []).map((r) => `<div class="jc-r"><span>${esc(fmtName(r.fabric))}${r.colour ? ' · ' + esc(fmtName(r.colour)) : ''}</span><span class="n">${r.expected != null ? `${L('should')} ${fmtNum(r.expected)} · ` : ''}${L('meas')} <b>${fmtNum(r.measured)}</b> ${esc(unitText('MTR'))} · ${r.dest === 'Scrap' ? L('scrap') : L('wh')}</span></div>`).join('')}
    ${Number((x.rejects || {}).seconds) + Number((x.rejects || {}).scrap) > 0 ? `<div class="jc-r"><span>${L('rej').split(':')[0]}</span><span class="n">${L('sec')} <b>${fmtNum(x.rejects.seconds || 0)}</b> · ${L('scrap')} <b>${fmtNum(x.rejects.scrap || 0)}</b></span></div>` : ''}`;
  if (c && c.status === 'Closed') return `<div class="jc-s jc-cl done"><b>✓ ${L('done')}</b><small class="muted">${esc(fmtName(c.by || ''))}${c.at ? ' · ' + esc(fmtDay(c.at)) : ''}${c.okBy ? ' · OK: ' + esc(fmtName(c.okBy)) : ''}</small><div class="jc-t">${figs(c)}</div></div>`;
  if (c && c.status === 'Asked') return `<div class="jc-s jc-cl ask" data-jcl="${no}"><b>${L('wait')}</b><small class="muted">${esc(fmtName(c.by || ''))}${c.at ? ' · ' + esc(fmtDay(c.at)) : ''}</small><div class="jc-t">${figs(c)}</div>
    ${(FORM[b.job.no] || {}).msg ? `<div class="msg">${esc(FORM[b.job.no].msg)}</div>` : ''}${JC && JC.sa ? `<div class="jc-2"><button class="big" data-jco="no">${L('noBtn')}</button><button class="big btn-main" data-jco="ok">${L('okBtn')}</button></div>` : ''}</div>`;
  if (!canWrite) return '';
  const f = (FORM[b.job.no] = FORM[b.job.no] || { fab: {} }), rows = leftoverRows(b), rej = r3((b.holds || []).filter((h) => h.st === 'Rejected').reduce((a, h) => a + (Number(h.qty) || 0), 0));
  const fab = rows.map((r) => { const x = f.fab[r.k] || {}, m = x.m ?? '', has = /^\d+(\.\d+)?$/.test(String(m)), d = has && r.exp != null ? r3(Math.abs(r.exp - Number(m))) : null, dest = x.dest || 'Warehouse';
    return `<div class="jc-f"><b>${esc(fmtName(r.fabric))}${r.colour ? ' · ' + esc(fmtName(r.colour)) : ''}</b>
      <div class="jc-r"><span class="muted">${r.exp != null ? `${L('bought')} ${fmtNum(r.bought)} · ${L('givenAll')} ${fmtNum(r.given)}` : L('noPoFab')}</span><span class="n">${r.exp != null ? `${L('should')} <b>${fmtNum(r.exp)}</b> ${esc(unitText('MTR'))}` : ''}</span></div>
      <label class="jc-in"><small>${L('meas')} (${esc(unitText('MTR'))})</small><input inputmode="decimal" data-jcm="${esc(r.k)}" data-exp="${r.exp == null ? '' : r.exp}" value="${esc(m)}"></label>
      <div class="jc-note ${d != null && d > lim ? 'bad' : 'ok'}" data-jcn${d == null ? ' hidden' : ''}>${d != null && d > lim ? L('over') : L('within')}</div>
      <div class="jc-2"><button class="big ${dest === 'Warehouse' ? 'btn-main' : ''}" data-jcd="${esc(JSON.stringify([r.k, 'Warehouse']))}">${L('wh')}</button><button class="big ${dest === 'Scrap' ? 'btn-main' : ''}" data-jcd="${esc(JSON.stringify([r.k, 'Scrap']))}">${L('scrap')}</button></div></div>`; }).join('');
  const rejHtml = rej > 0 ? `<div class="jc-f"><b>${fmtNum(rej)} · ${L('rej')}</b><div class="jc-2"><label class="jc-in"><small>${L('sec')}</small><input inputmode="numeric" data-jcr="sec" value="${esc(f.sec ?? '')}"></label><label class="jc-in"><small>${L('scrap')}</small><input inputmode="numeric" data-jcr="scr" value="${esc(f.scr ?? '')}"></label></div></div>` : '';
  return `<div class="jc-s jc-cl" data-jcl="${no}"><b>${L('cl')}</b>${c && c.status === 'Sent back' ? `<div class="jc-note bad">${L('back')}${c.note ? ' ' + esc(c.note) : ''}</div>` : ''}
    ${fab || `<small class="muted">${L('noFab')}</small>`}${rejHtml}${f.msg ? `<div class="msg">${esc(f.msg)}</div>` : ''}
    <button class="btn-main big" data-jcs="${esc(JSON.stringify(rows.map((r) => ({ k: r.k, fabric: r.fabric, colour: r.colour, exp: r.exp }))))}" data-rej="${rej}" ${f.busy ? 'disabled' : ''}>${f.busy ? L('saving') : L('save')}</button></div>`;
}
/** lot size of each colour, a request waiting for OK, and "Change lot size" (stage 2, 10 Dec). The lot size never changes without the Super Admin. */
function sizeBlock(b, canWrite) {
  if (DONE.includes(b.res.status) && b.res.status !== 'Completed') return '';
  const wait = LS.filter((r) => r.job === b.job.no && r.status === 'Asked'), whyT = (w) => { const i = WHY_SAVE.indexOf(w); return i < 0 ? w : L('whyL')[i]; };
  const pzSz = L('pzSz');
  const rows = b.cols.map((c) => { const key = b.job.no + '|' + c.id, w = wait.find((r) => r.cid === c.id), open = SZ && SZ.key === key, lot = Number(c.lot) || 0;
    const pkey = planKey(b.job.no, c.name), plan = PLAN[pkey], popen = PZ && PZ.key === pkey, canPlan = canWrite && b.res.status !== 'Completed';
    const psum = plan ? pzSz.filter((z) => Number(plan[z]) > 0) : [], ptot = psum.reduce((a, z) => a + (Number(plan[z]) || 0), 0);
    const planSummary = plan && psum.length && !popen ? `<div class="jc-pz-s"><span>${L('pzT')}: ${psum.map((z) => `${esc(z)} <b>${fmtNum(Number(plan[z]) || 0)}</b>`).join(' · ')}</span><b class="${ptot === lot ? '' : 'off'}">${L('pzTot')} ${fmtNum(ptot)}</b></div>` : '';
    const vtot = popen ? pzSz.reduce((a, z) => a + (Number(PZ.sz[z]) || 0), 0) : 0;
    const ed = popen ? `<div class="jc-pz"><small class="muted">${L('pzHint')}</small>
        <div class="jc-pz-g">${pzSz.map((z) => `<label><small>${esc(z)}</small><input inputmode="numeric" data-pzc="${esc(z)}" value="${esc(PZ.sz[z] ?? '')}"></label>`).join('')}</div>
        <div class="jc-note ${vtot === lot ? 'ok' : 'bad'}" data-pzt data-lot="${lot}">${L('pzTot')} <b>${fmtNum(vtot)}</b> / ${L('lot')} <b>${fmtNum(lot)}</b>${vtot && vtot !== lot ? ` · ${L('pzOver')}` : ''}</div>
        ${PZ.msg ? `<div class="msg">${esc(PZ.msg)}</div>` : ''}<div class="jc-2"><button class="big" data-pzx>${L('szX')}</button><button class="big btn-main" data-pzs ${PZ.busy ? 'disabled' : ''}>${PZ.busy ? L('saving') : L('szSave')}</button></div>
        <button class="chip" data-pzclr>${L('pzClr')}</button></div>` : '';
    return `<div class="jc-f"><div class="jc-r"><span><b>${esc(fmtName(c.name))}</b> · ${L('lot')} <b>${fmtNum(lot)}</b></span><span class="jc-chips">${!w && !open && canWrite && b.res.status !== 'Completed' ? `<button class="chip" data-jz="${esc(key)}">${L('sz')}</button>` : ''}${!popen && canPlan ? `<button class="chip" data-pz="${esc(pkey)}" data-job="${esc(b.job.no)}" data-cid="${esc(c.id)}" data-cn="${esc(c.name)}" data-lot="${lot}">${L('pz')}</button>` : ''}</span></div>
      ${planSummary}
      ${w ? `<div class="jc-note bad" style="background:var(--ivory);color:var(--gold-ink)">${fmtNum(w.old)} → <b>${fmtNum(w.new)}</b> · ${esc(whyT(w.why))} · ${L('wait')}${w.by ? ' · ' + esc(fmtName(w.by)) : ''}</div>${JC && JC.sa ? `<div class="jc-2"><button class="big" data-jzo="no" data-id="${esc(w.id)}">${L('noBtn')}</button><button class="big btn-main" data-jzo="ok" data-id="${esc(w.id)}">OK</button></div>` : ''}` : ''}
      ${open ? `<label class="jc-in"><small>${L('szNew')}</small><input inputmode="numeric" data-jzn value="${esc(SZ.lot)}"></label><small class="muted">${L('szWhy')}</small>
        <div class="jc-2">${WHY_SAVE.map((v, i) => `<button class="big ${SZ.why === v ? 'btn-main' : ''}" data-jzw="${esc(v)}">${esc(L('whyL')[i])}</button>`).join('')}</div>
        ${SZ.msg ? `<div class="msg">${esc(SZ.msg)}</div>` : ''}<div class="jc-2"><button class="big" data-jzx>${L('szX')}</button><button class="big btn-main" data-jzs ${SZ.busy ? 'disabled' : ''}>${SZ.busy ? L('saving') : JC && JC.sa ? L('szSave') : L('szSend')}</button></div>` : ''}
      ${ed}</div>`; }).join('');
  return wait.length || canWrite ? `<div class="jc-s">${rows}</div>` : '';
}
/** the job card block of one lot. today = 'YYYY-MM-DD' (IST) */
// Ankit 16 Dec: "what is needed to stitch" — per part, where it is (stage journey), to-give / given / due. From ruh_prod_part_flow.
export function jobCardBlock(b, today, stages, canWrite = false) {
  const label = lotLabel(b); if (!label) return '';
  const shut = DONE.includes(b.res.status), st = stoppers(b, today), rb = readyBy(b, today, stages), y = yieldOf(b), clock = stageClock(b, today, stages), po = posOf(b), cost = costOf(b);
  const head = `<div class="jc-h"><span class="jc-no">${esc(jcDaily(b.job.no, b.job.design) || label)}</span><small class="muted">${L('card')} ${esc(jcFull(b.job.no, b.job.design, b.job.date))}${showOldNo(b) ? ' · ' + esc(b.job.no) : ''}</small>${rb ? `<span class="jc-rb">${L('ready')}: <b>${esc(fmtDay(rb))}</b> <small class="muted">(${L('est')})</small></span>` : ''}</div>`;
  const stop = shut ? '' : `<div class="jc-stop${st.some((x) => x.late) ? ' late' : ''}"><small>${L('stop')}</small>${st.length ? st.slice(0, 4).map((x) => `<div>${stopLine(x)}</div>`).join('') + (st.length > 4 ? `<div class="muted">+${st.length - 4}</div>` : '') : `<div>${L('none')}</div>`}</div>`;
  const poHtml = `<div class="jc-s"><b>${L('po')}</b>${po.length ? `<div class="jc-t">${po.map((p) => `<div class="jc-r"><span><b>${esc(p.po)}</b> · ${esc(fmtName(p.item))}${p.colour ? ' · ' + esc(fmtName(p.colour)) : ''}${p.sup ? `<br><small class="muted">${esc(fmtName(p.sup))}${p.date ? ' · ' + esc(fmtDay(p.date)) : ''}</small>` : ''}</span>
      <span class="n">${L('ord')} ${qty(p.ord, p.uom)}<br><span style="color:${Number(p.rec) >= Number(p.ord) ? 'var(--green)' : 'var(--amber,#9a5b00)'}">${L('rec')} ${qty(p.rec, p.uom)}</span>${p.rate != null ? `<br><small class="muted">${esc(fmtMoney(p.rate, { paise: true }))}</small>` : ''}</span></div>`).join('')}</div>` : `<p class="muted">${L('noPo')}</p>`}</div>`;
  const jobs = `<div class="jc-s"><b>${L('jobs')}</b><div class="jc-t">${clock.map((s) => `<div class="jc-r"><span><i class="jc-dot ${s.tone}"></i><b>${esc(stageName(s.stage))}</b>${s.kg && s.kg.length ? `<br><small class="muted">${esc(s.kg.join(', '))}</small>` : ''}</span>
      <span class="n">${s.any ? `${L('given')} ${fmtNum(s.given)} · ${L('back')} ${fmtNum(s.back)} · <b${s.out ? ' style="color:var(--amber,var(--amber))"' : ''}>${L('out')} ${fmtNum(s.out)}</b> ${esc(unitText(s.uom))}<br><small class="muted">${s.days} ${L('days')}${s.first ? ' · ' + esc(fmtDay(s.first)) + (s.done && s.last ? ' → ' + esc(fmtDay(s.last)) : '') : ''}</small>` : `<small class="muted">${L('notYet')}</small>`}</span></div>`).join('')}</div></div>`;
  const shortN = y.lot - y.fresh;
  const yld = y.lot ? `<div class="jc-s"><b>${L('yield')}</b><div class="jc-y"><span><small>${L('plan')}</small><b>${qty(y.lot, 'PCS')}</b></span><span><small>${L('fresh')}</small><b>${qty(y.fresh, 'PCS')}</b></span>${y.done && shortN > 0 ? `<span><small>${L('short')}</small><b style="color:var(--red)">${qty(shortN, 'PCS')}</b></span>` : ''}</div></div>` : '';
  const fabRows = y.fab.filter((f) => f.pcs > 0 && f.plan > 0);
  const fab = fabRows.length ? `<div class="jc-s"><b>${L('fab')}</b><div class="jc-t">${fabRows.map((f) => { const d = f.gotPer && f.planPer ? Math.round(((f.gotPer - f.planPer) / f.planPer) * 100) : 0;
    return `<div class="jc-r"><span><b>${esc(fmtName(f.fabric))}</b>${f.colour ? ' · ' + esc(fmtName(f.colour)) : ''}</span><span class="n">${L('planPer')} ${fmtNum(f.planPer)} · ${L('gotPer')} ${f.gotPer ? fmtNum(f.gotPer) : '–'} ${esc(unitText(f.uom))}${Math.abs(d) >= 3 ? ` · <b style="color:${d > 0 ? 'var(--red)' : 'var(--green)'}">${Math.abs(d)}% ${d > 0 ? L('more') : L('less')}</b>` : ''}</span></div>`; }).join('')}</div></div>` : '';
  const costHtml = cost ? `<div class="jc-s jc-own"><b>${L('cost')}</b><div class="jc-y"><span><small>${L('fabCost')}</small><b>${esc(fmtMoney(cost.fab))}</b></span><span><small>${L('per')} (${fmtNum(cost.pcs)})</small><b>${esc(fmtMoney(cost.per, { paise: true }))}</b></span></div>
      ${cost.miss ? `<small style="color:var(--red)">${cost.miss} × ${L('fabCost')}: ${L('noRate')}</small><br>` : ''}${cost.work ? '' : `<small class="muted">${L('workCost')}: ${L('noWork')}</small>`}</div>` : '';
  return `<div class="jc">${head}${stop}${smartHtml(b, lotsOf(), today, canWrite)}${closeBlock(b, canWrite)}<details class="jc-d" data-jc="${esc(b.job.no)}"${JC_OPEN.has(b.job.no) || (SZ && SZ.key.startsWith(b.job.no + '|')) || LS.some((r) => r.job === b.job.no && r.status === 'Asked') ? ' open' : ''}><summary>${esc(label)}</summary>${sizeBlock(b, canWrite)}${partFlowHtml(b)}${poHtml}${jobs}${yld}${fab}${costHtml}</details></div>`;
}

export const JC_CSS = SMART_CSS + `.jc{display:grid;gap:6px;background:var(--card,var(--card));border:1px solid var(--sand,var(--edge));border-radius:12px;padding:10px 12px}
.jc-h{display:flex;gap:8px;align-items:baseline;flex-wrap:wrap}.jc-no{font-size:18px;font-weight:700;color:var(--maroon,var(--maroon))}.jc-rb{margin-left:auto;font-size:13px}
.jc-stop{background:var(--ivory);border-radius:8px;padding:6px 8px;display:grid;gap:2px;font-size:14px}.jc-stop.late{background:var(--red-soft)}.jc-stop small{color:var(--muted,var(--mute))}
.jc-d>summary{cursor:pointer;font-weight:600;min-height:36px;display:flex;align-items:center}.jc-s{display:grid;gap:4px;padding:8px 0;border-top:1px solid var(--sand,var(--edge))}
.jc-t{display:grid;gap:4px}.jc-r{display:flex;justify-content:space-between;gap:10px;font-size:14px;align-items:flex-start}.jc-r .n{text-align:right;font-variant-numeric:tabular-nums}
.jc-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:6px;background:var(--faint)}.jc-dot.green{background:var(--green)}.jc-dot.amber{background:#E0A100}.jc-dot.red{background:var(--red-2)}
.jc-y{display:flex;gap:18px;flex-wrap:wrap}.jc-y span{display:grid}.jc-y small{color:var(--muted,var(--mute))}.jc-y b{font-size:16px}.jc-own{background:var(--ivory);border-radius:8px;padding:8px}
.jc-cl{background:var(--ivory);border-radius:10px;padding:10px;border-top:0}.jc-cl.done{background:var(--green-soft)}.jc-cl.ask{background:var(--ivory)}.jc-f{display:grid;gap:6px;padding:8px 0;border-top:1px solid var(--sand,var(--edge))}
.jc-2{display:grid;grid-template-columns:1fr 1fr;gap:8px}.jc-in{display:grid;gap:4px}.jc-in input{height:52px;font-size:20px;font-weight:700;text-align:center;width:100%;box-sizing:border-box}
.jc-note{border-radius:8px;padding:6px 8px;font-size:13px}.jc-note.ok{background:var(--green-soft);color:var(--green)}.jc-note.bad{background:var(--red-soft);color:var(--red)}
.jc-chips{display:flex;gap:6px;flex-wrap:wrap}
.jc-pz-s{font-size:12.5px;color:var(--ink-2);display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;background:var(--ivory);border-radius:8px;padding:5px 8px}.jc-pz-s b{color:var(--ink)}.jc-pz-s b.off{color:var(--amber)}
.jc-pz{display:grid;gap:8px;padding:4px 0}.jc-pz-g{display:grid;grid-template-columns:repeat(4,1fr);gap:6px}.jc-pz-g label{display:grid;gap:2px;justify-items:center}.jc-pz-g small{font-size:11px;color:var(--mute)}.jc-pz-g input{height:46px;font-size:18px;font-weight:700;text-align:center;width:100%;box-sizing:border-box}`;
