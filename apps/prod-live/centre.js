// Production — Job card centre (Ankit 19 Dec 2026, "nothing stops the floor"): three read-only lists made from the lots already loaded.
//   1 Fill later   what is still missing (rate, fabric source, sizes, fabric per piece, lot size, slip number), oldest first
//   2 Daily list   gives past the due date (one tap to Receive), lots with no piece back, fabric jumps, slow lots, two lots running
//   3 Lots         every lot of a design side by side, with the lot that is out of line marked
// Two one-tap fills use doors that already exist: planned sizes (ruh_prod_plan_set) and fabric per piece (ruh_prod_fabric_set).
// The sums are in centre_calc.js. Rates and cost show only to the Super Admin (the server sends them to nobody else).
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { fmtName, fmtNum, fmtQty, fmtMoney, fmtDay, plural } from '../../shared/format.js';
import { statusChip } from '../../shared/clean.js';
import { dlBar, wireDl } from '../../shared/dl_bar.js';
import { stageName } from './stage_words.js';
import { fillLater, dailyList, designLots, splitReceive, sizeGuess, prevLot, groups, dKey, lotCost, readyClose, lotSales, joinLots, countList, oldStockList } from './centre_calc.js';
import { salesFifo, skuKey } from './fifo.js';
import { finishedSizes } from './jc_page.js';
import { posOf, jcShow, hasPlan, planOf, jcRates, jcSa, planStamp, loadJobCards, designKey } from './jobcard.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const W = {
  en: { title: 'Job card centre', fill: 'Fill later', day: 'Daily list', lots: 'Lots by design', none: 'Nothing here.', hint: 'Nothing here stops work. Fill when you know.',
    rate: 'Karigar rate', src: 'Where the fabric came from', sizes: 'Planned sizes', per: 'Fabric per piece', lot: 'Lot size', slip: 'Slip number',
    open: 'Open', days: 'days', lot1: 'lot', lots2: 'lots', useLast: 'Use last lot sizes', yes: 'Yes, use', aPiece: 'a piece', saved: 'Saved', err: 'Could not save. Please try again.',
    rateAt: 'Type it in Accounts, Rates', more: 'more', od: 'Past the due date', gives: 'gives', give1: 'give', recv: 'Receive', worst: 'oldest', nb: 'No piece back yet', at: 'at',
    waste: 'More fabric than the last lot', slow: 'Slower than usual', by: 'by', twice: 'Two lots of one design running', old: 'Fill later, over 7 days', allOk: 'All clear today.',
    cLot: 'Lot', cPcs: 'Pcs', cDays: 'Days', cCost: 'Cost a piece', cMade: 'Made', run: 'running', fCost: 'cost up', fFab: 'more fabric', fSlow: 'slow',
    spT: 'Pieces came back together?', spH: 'Type the pieces. The oldest lot fills first.', extra: 'extra', with: 'with karigar', est: 'estimate', lines: 'lines', find: 'Design no.',
    oldT: 'Old stock taken in', oldH: 'Entries with nothing behind them. The app took them as old stock.', oldAuto: 'added by the app', oldTick: 'ticked as old goods', oldGap: 'Given with no receipt', oldGapH: 'Counted as old stock in the store', oldNone: 'No old stock taken in.', oldTw: 'Same slip at two stages', oldTwH: 'Check that it was not entered twice',
    sto: 'To store', stoH: 'Finished pieces received from Stitch. They are in the store.', stoNew: 'pieces not yet in the stock file of', stoNone: 'No finished piece has been received from Stitch yet.', stoNoSz: 'no sizes typed', pcs: 'pcs',
    cnt: 'Stock count', book: 'In the app', counted: 'Counted', sendC: 'Send count', waitC: 'Waiting for OK', okC: 'OK', noC: 'No', lastC: 'Last count', never: 'Never counted', minusC: 'given with no receipt', cntH: 'Measure the fabric. Type what you find.', diff: 'Difference',
    com: 'Common stock', oldS: 'Old stock', rc: 'Ready to close', short: 'short', cSold: 'Sold', cLeft: 'Left', soldUp: 'Sales up to', soldOver: 'sold from older stock', join: 'Tick lots to see them as one', joined: 'Together',
    rateBox: 'Rate a piece, all karigars', saveQ: 'Tap again to save', save: 'Save' },
  hi: { title: 'जॉब कार्ड सेंटर', fill: 'बाद में भरें', day: 'रोज़ की लिस्ट', lots: 'डिज़ाइन के लॉट', none: 'यहाँ कुछ नहीं।', hint: 'यहाँ कुछ भी काम नहीं रोकता। पता हो तब भरें।',
    rate: 'कारीगर का रेट', src: 'कपड़ा कहाँ से आया', sizes: 'साइज़ प्लान', per: 'हर पीस में कपड़ा', lot: 'लॉट साइज़', slip: 'स्लिप नंबर',
    open: 'खोलें', days: 'दिन', lot1: 'लॉट', lots2: 'लॉट', useLast: 'पिछले लॉट के साइज़ लें', yes: 'हाँ, यही लें', aPiece: 'हर पीस', saved: 'सेव हो गया', err: 'सेव नहीं हुआ। फिर कोशिश करें।',
    rateAt: 'अकाउंट्स, रेट में लिखें', more: 'और', od: 'तारीख निकल गई', gives: 'एंट्री', give1: 'एंट्री', recv: 'वापस लें', worst: 'सबसे पुराना', nb: 'अभी तक कोई पीस वापस नहीं', at: '—',
    waste: 'पिछले लॉट से ज़्यादा कपड़ा', slow: 'आम से धीमा', by: '—', twice: 'एक डिज़ाइन के दो लॉट चल रहे हैं', old: 'बाद में भरें, 7 दिन से ज़्यादा', allOk: 'आज सब ठीक है।',
    cLot: 'लॉट', cPcs: 'पीस', cDays: 'दिन', cCost: 'हर पीस की लागत', cMade: 'बने', run: 'चालू', fCost: 'लागत बढ़ी', fFab: 'ज़्यादा कपड़ा', fSlow: 'धीमा',
    spT: 'पीस एक साथ वापस आए?', spH: 'पीस लिखें। सबसे पुराना लॉट पहले भरेगा।', extra: 'ज़्यादा', with: 'कारीगर के पास', est: 'अंदाज़ा', lines: 'लाइन', find: 'डिज़ाइन नं.',
    oldT: 'पुराना स्टॉक लिया गया', oldH: 'जिन एंट्री के पीछे कुछ नहीं था। ऐप ने इन्हें पुराना स्टॉक माना।', oldAuto: 'ऐप ने जोड़ा', oldTick: 'पुराना माल चुना गया', oldGap: 'बिना रसीद दिया गया', oldGapH: 'स्टोर का पुराना स्टॉक माना गया', oldNone: 'कोई पुराना स्टॉक नहीं लिया गया।', oldTw: 'एक ही पर्ची दो स्टेज पर', oldTwH: 'देखें कि दो बार तो नहीं चढ़ी',
    sto: 'स्टोर में', stoH: 'सिलाई से आए तैयार पीस। ये स्टोर में हैं।', stoNew: 'पीस अभी स्टॉक फ़ाइल में नहीं, फ़ाइल की तारीख', stoNone: 'सिलाई से अभी कोई तैयार पीस नहीं आया।', stoNoSz: 'साइज़ नहीं लिखे', pcs: 'पीस',
    cnt: 'स्टॉक गिनती', book: 'ऐप में', counted: 'गिना', sendC: 'गिनती भेजें', waitC: 'मंज़ूरी का इंतज़ार', okC: 'ठीक', noC: 'नहीं', lastC: 'पिछली गिनती', never: 'कभी नहीं गिना', minusC: 'बिना रसीद दिया गया', cntH: 'कपड़ा नापें। जो मिले वह लिखें।', diff: 'फ़र्क',
    com: 'कॉमन स्टॉक', oldS: 'पुराना स्टॉक', rc: 'बंद करने को तैयार', short: 'कम', cSold: 'बिके', cLeft: 'बचे', soldUp: 'बिक्री इस तारीख तक', soldOver: 'पुराने स्टॉक से बिके', join: 'लॉट चुनें, एक साथ देखें', joined: 'एक साथ',
    rateBox: 'हर पीस का रेट, सब कारीगर', saveQ: 'सेव करने के लिए फिर दबाएँ', save: 'सेव' },
  bn: { title: 'জব কার্ড সেন্টার', fill: 'পরে ভরুন', day: 'রোজের লিস্ট', lots: 'ডিজাইনের লট', none: 'এখানে কিছু নেই।', hint: 'এখানে কিছুই কাজ থামায় না। জানলে ভরুন।',
    rate: 'কারিগরের রেট', src: 'কাপড় কোথা থেকে এল', sizes: 'সাইজ প্ল্যান', per: 'প্রতি পিসে কাপড়', lot: 'লট সাইজ', slip: 'স্লিপ নম্বর',
    open: 'খুলুন', days: 'দিন', lot1: 'লট', lots2: 'লট', useLast: 'আগের লটের সাইজ নিন', yes: 'হ্যাঁ, এটাই নিন', aPiece: 'প্রতি পিস', saved: 'সেভ হয়েছে', err: 'সেভ হয়নি। আবার চেষ্টা করুন।',
    rateAt: 'অ্যাকাউন্টস, রেটে লিখুন', more: 'আরও', od: 'তারিখ পেরিয়ে গেছে', gives: 'এন্ট্রি', give1: 'এন্ট্রি', recv: 'ফেরত নিন', worst: 'সবচেয়ে পুরনো', nb: 'এখনও কোনো পিস ফেরেনি', at: '—',
    waste: 'আগের লটের চেয়ে বেশি কাপড়', slow: 'স্বাভাবিকের চেয়ে ধীর', by: '—', twice: 'এক ডিজাইনের দুটো লট চলছে', old: 'পরে ভরুন, ৭ দিনের বেশি', allOk: 'আজ সব ঠিক আছে।',
    cLot: 'লট', cPcs: 'পিস', cDays: 'দিন', cCost: 'প্রতি পিসের খরচ', cMade: 'হয়েছে', run: 'চলছে', fCost: 'খরচ বেড়েছে', fFab: 'বেশি কাপড়', fSlow: 'ধীর',
    spT: 'পিস একসাথে ফিরেছে?', spH: 'পিস লিখুন। সবচেয়ে পুরনো লট আগে ভরবে।', extra: 'বাড়তি', with: 'কারিগরের কাছে', est: 'আনুমানিক', lines: 'লাইন', find: 'ডিজাইন নং',
    oldT: 'পুরনো স্টক নেওয়া হয়েছে', oldH: 'যে এন্ট্রির পিছনে কিছু ছিল না। অ্যাপ এগুলো পুরনো স্টক ধরেছে।', oldAuto: 'অ্যাপ যোগ করেছে', oldTick: 'পুরনো মাল বাছা হয়েছে', oldGap: 'রসিদ ছাড়া দেওয়া', oldGapH: 'স্টোরের পুরনো স্টক ধরা হয়েছে', oldNone: 'কোনো পুরনো স্টক নেওয়া হয়নি।', oldTw: 'একই স্লিপ দুই স্টেজে', oldTwH: 'দেখুন দুবার তোলা হয়নি তো',
    sto: 'স্টোরে', stoH: 'সেলাই থেকে আসা তৈরি পিস। এগুলো স্টোরে আছে।', stoNew: 'পিস এখনও স্টক ফাইলে নেই, ফাইলের তারিখ', stoNone: 'সেলাই থেকে এখনও কোনো তৈরি পিস আসেনি।', stoNoSz: 'সাইজ লেখা নেই', pcs: 'পিস',
    cnt: 'স্টক গোনা', book: 'অ্যাপে', counted: 'গোনা', sendC: 'গোনা পাঠান', waitC: 'অনুমোদনের অপেক্ষা', okC: 'ঠিক', noC: 'না', lastC: 'শেষ গোনা', never: 'কখনও গোনা হয়নি', minusC: 'রসিদ ছাড়া দেওয়া', cntH: 'কাপড় মাপুন। যা পান লিখুন।', diff: 'পার্থক্য',
    com: 'কমন স্টক', oldS: 'পুরনো স্টক', rc: 'বন্ধ করার জন্য তৈরি', short: 'কম', cSold: 'বিক্রি', cLeft: 'বাকি', soldUp: 'এই তারিখ পর্যন্ত বিক্রি', soldOver: 'পুরনো স্টক থেকে বিক্রি', join: 'লট বাছুন, একসাথে দেখুন', joined: 'একসাথে',
    rateBox: 'প্রতি পিসের রেট, সব কারিগর', saveQ: 'সেভ করতে আবার চাপুন', save: 'সেভ' },
};
export const XL = pick(W);
const L = XL;

const X = { sub: 'fill', k: '', per: undefined, led: null, msg: '', busy: '', q: '', src: null, sales: null, counts: null, items: null, store: null, tick: {}, arm: '', rt: {} };
// src / sales / counts come from doors that are new with this screen (migration 20261219120000). Until they are on the server each read fails quietly and that part stays hidden.   // per: saved fabric-per-piece rows (undefined = not asked, null = could not read)
export async function loadCentre(redraw = () => {}) {
  if (X.per !== undefined) return; X.per = null;
  try { const r = await rpc('ruh_prod_fabric'); X.per = r && Array.isArray(r.per) ? r.per : null; } catch { X.per = null; }
  redraw();
  // owner only: the PO fabric report's value of each fabric in hand → a rate for lots made from common stock (the server sends value only with the rates tick)
  try { const r = await rpc('ruh_po_fabric_ledger', { p_item: null }), m = {};
    X.items = (r && r.items) || null;
    ((r && r.items) || []).forEach((x) => { const hand = x.left != null ? Number(x.left) || 0 : (Number(x.rec) || 0) - (Number(x.ret) || 0) - (Number(x.used) || 0); if (Number(x.value) > 0 && hand > 0) m[up(x.k)] = Number(x.value) / hand; });
    if (Object.keys(m).length) X.led = m; redraw(); } catch { /* cost then uses the design's own POs only */ }
  await loadExtra(redraw);
}
async function loadExtra(redraw = () => {}) {
  const get = async (fn) => { try { return await rpc(fn); } catch { return null; } };
  const [a, b, c, d, e] = await Promise.all([get('ruh_prod_src_get'), get('ruh_prod_design_sales'), get('ruh_prod_counts'), get('ruh_prod_made'), get('ruh_prod_sku_sales')]);
  X.sku = e && e.ok && Array.isArray(e.rows) ? e : null;   // 28 Dec: sold by design + colour + size (from the SKU of each bill line)
  X.store = d && d.ok && Array.isArray(d.rows) ? d : null;   // 19 Dec: finished pieces that reached the store (hidden until the read is on the server)
  X.src = Array.isArray(a) ? a : null; X.sales = b && b.ok && Array.isArray(b.rows) ? b : null; X.counts = c && c.ok ? c : null; redraw();
}
const up = (s) => String(s ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
/** ₹ a metre for a fabric of a lot: the design's own PO lines first (average), else the fabric's value in common stock */
function rateOf(fabric, b) {
  const hit = posOf(b).filter((p) => up(p.item) === up(fabric) && Number(p.rate) > 0);
  if (hit.length) { const q = hit.reduce((a, p) => a + (Number(p.ord) || 0), 0), v = hit.reduce((a, p) => a + (Number(p.ord) || 0) * Number(p.rate), 0); return q > 0 ? v / q : Number(hit[0].rate); }
  return (X.led && X.led[up(fabric)]) || null;
}
const costOf = (b) => lotCost(b, rateOf);
const opts = () => ({ hasPlan, rates: jcRates(), per: Array.isArray(X.per) ? X.per : null, costOf: jcSa() ? costOf : null, src: X.src });
// the lists are worked out once per data version (same lots, same day, same plans / rates / saved fabric-per-piece)
let M = { key: [], fill: null, day: null, lots: null };
const fresh = (bundles, today) => { const o = opts(), key = [bundles, today, o.rates, o.per, o.costOf, planStamp(), o.src]; if (key.some((v, i) => v !== M.key[i])) M = { key, fill: null, day: null, lots: null }; return o; };
const fillOf = (bundles, today) => { const o = fresh(bundles, today); return M.fill || (M.fill = fillLater(bundles, today, o)); };
const dayOf = (bundles, today) => { const o = fresh(bundles, today); return M.day || (M.day = dailyList(bundles, today, o)); };
const lotsOf = (bundles, today) => { const o = fresh(bundles, today); return M.lots || (M.lots = designLots(bundles, today, o)); };
const jobBtn = (job, design, txt) => `<button type="button" class="jz cx-j" data-go="job" data-j="${esc(job)}">${esc(txt || jcShow(job, design))}</button>`;
const age = (d) => (d > 0 ? `<small class="muted">${fmtNum(d)} ${L('days')}</small>` : '');
const SHOW = 40;

/** the small strip on Production Home (Manager and up): how much is waiting in the centre */
export function centreHomeHtml(bundles, today) {
  const f = fillOf(bundles, today), d = dayOf(bundles, today);
  return `<button type="button" class="cx-home" data-tab="ctr"><b>${esc(L('title'))}</b><span>${esc(L('fill'))} <b>${fmtNum(f.total)}</b></span><span class="${d.overdue.n ? 'red' : ''}">${esc(L('od'))} <b>${fmtNum(d.overdue.n)}</b></span></button>`;
}

function fillHtml(bundles, today, canWrite) {
  const f = fillOf(bundles, today), by = {}; bundles.forEach((b) => { by[b.job.no] = b; });
  if (!f.total) return `<p class="muted">${esc(L('none'))}</p>`;
  const rateFirst = {}; ((f.kinds.find((x) => x.k === 'rate') || {}).rows || []).slice(0, SHOW).forEach((r) => { if (!rateFirst[r.stage]) rateFirst[r.stage] = r; });
  const row = (k, r) => {
    const who = r.job ? jobBtn(r.job, r.design) : '';
    if (k === 'rate') { const id = 'rt|' + r.stage, first = rateFirst[r.stage] === r;   // the owner types ONE rate for the stage (money: two taps), on the first line of that stage
      return `<div class="cx-r"><span><b>${esc(fmtName(r.karigar))}</b> · ${esc(stageName(r.stage))}<br><small class="muted">${plural(r.lots, L('lot1'), L('lots2'))} · ${esc(L('rateAt'))}</small></span>${age(r.age)}</div>`
        + (first && jcSa() && canWrite ? `<div class="cx-rt"><label class="label">${esc(stageName(r.stage))} · ${esc(L('rateBox'))}</label><span><input inputmode="decimal" data-cxrt="${esc(r.stage)}" placeholder="₹" value="${esc(X.rt[r.stage] || '')}">
          <button type="button" class="chip on" data-cxrts="${esc(r.stage)}"${X.busy ? ' disabled' : ''}>${esc(X.arm === id ? L('saveQ') : L('save'))}</button></span></div>` : ''); }
    if (k === 'sizes') { const b = by[r.job], p = b ? prevLot(bundles, b) : null, last = p ? planOf(p.job.no, r.colour) : null, g = last ? sizeGuess(last, r.lot) : null;
      return `<div class="cx-r"><span>${who} · ${esc(fmtName(r.colour))} <small class="muted">${fmtNum(r.lot)}</small>${g ? `<br><small class="muted">${Object.keys(g).map((s) => `${esc(s)} ${fmtNum(g[s])}`).join(' · ')}</small>` : ''}</span>
        ${g && canWrite ? `<button type="button" class="chip on" data-cxsz='${esc(JSON.stringify({ job: r.job, colour: r.colour, colour_id: r.cid, sizes: g }))}'${X.busy ? ' disabled' : ''}>${esc(L('useLast'))}</button>` : age(r.age)}</div>`; }
    if (k === 'per') return `<div class="cx-r"><span><b>${esc(r.design)}</b> · ${esc(fmtName(r.fabric))}<br><small class="muted">${fmtNum(r.guess)} ${esc(String(r.uom || 'MTR').toLowerCase())} ${esc(L('aPiece'))} · ${esc(jcShow(r.job, r.design))}</small></span>
        ${canWrite ? `<button type="button" class="chip on" data-cxper='${esc(JSON.stringify({ design: r.design, colour: '', fabric: r.fabric, per: String(r.guess), uom: 'MTR' }))}'${X.busy ? ' disabled' : ''}>${esc(L('yes'))} ${fmtNum(r.guess)}</button>` : age(r.age)}</div>`;
    if (k === 'src') { const b = by[r.job], pos = b && X.src ? [...new Set(posOf(b).filter((p) => up(p.item) === up(r.fabric)).map((p) => p.po).filter(Boolean))].slice(0, 3) : [];
      const pick = (src, t) => `<button type="button" class="chip" data-cxsrc='${esc(JSON.stringify({ job: r.job, fabric: r.fabric, src }))}'${X.busy ? ' disabled' : ''}>${esc(t)}</button>`;
      return `<div class="cx-r"><span>${who} · ${esc(fmtName(r.fabric))}<br><small class="muted">${esc(fmtQty(r.given, r.uom))}</small></span>${age(r.age)}</div>`
        + (X.src && canWrite ? `<div class="chips cx-src">${pos.map((po) => pick('PO:' + po, po)).join('')}${pick('COMMON', L('com'))}${pick('OLD', L('oldS'))}</div>` : ''); }
    if (k === 'slip') return `<div class="cx-r"><span>${who} · ${esc(stageName(r.stage))}<br><small class="muted">${esc(fmtName(r.karigar))} · ${esc(fmtDay(r.date))}</small></span>${age(r.age)}</div>`;
    return `<div class="cx-r"><span>${who} · ${esc(fmtName(r.colour))}</span>${age(r.age)}</div>`;
  };
  return `<p class="muted cx-h">${esc(L('hint'))}</p>${X.msg ? `<div class="msg">${esc(X.msg)}</div>` : ''}` + f.kinds.filter((x) => x.n).map((x) => `<div class="lc cx-k${X.k === x.k ? ' open' : ''}">
    <button type="button" class="cx-kh" data-cxk="${x.k}"><b>${esc(L(x.k))}</b><span class="cx-n">${fmtNum(x.n)}</span></button>
    ${X.k === x.k ? `<div class="cx-rows">${x.rows.slice(0, SHOW).map((r) => row(x.k, r)).join('')}${x.n > SHOW ? `<small class="muted">+ ${fmtNum(x.n - SHOW)} ${esc(L('more'))}</small>` : ''}</div>` : ''}</div>`).join('');
}

function dayHtml(bundles, today, canSlip) {
  const d = dayOf(bundles, today), out = [];
  if (d.overdue.n) out.push(`<div class="lc cx-b red"><b>${fmtNum(d.overdue.n)} ${esc(L('od'))}</b><div class="cx-rows">${d.overdue.byK.map((k) => `<div class="cx-r"><span><b>${esc(fmtName(k.karigar))}</b><br>
      <small class="muted">${plural(k.n, L('give1'), L('gives'))} · ${plural(k.lots, L('lot1'), L('lots2'))} · ${esc(L('worst'))} ${fmtNum(k.worst)} ${esc(L('days'))}</small></span>
      ${canSlip ? `<button type="button" class="chip on kgo" data-kt="R" data-kn="${esc(k.karigar)}">${esc(L('recv'))}</button>` : ''}</div>`).join('')}</div></div>`);
  if (d.noBack.length) out.push(`<div class="lc cx-b red"><b>${fmtNum(d.noBack.length)} ${esc(L('nb'))}</b><div class="cx-rows">${d.noBack.slice(0, SHOW).map((r) => `<div class="cx-r"><span>${jobBtn(r.job, r.design)} · ${fmtNum(r.pcs)}<br>
      <small class="muted">${esc(stageName(r.stage))} · ${esc(fmtName(r.karigar))}</small></span>${age(r.days)}</div>`).join('')}</div></div>`);
  const rc = readyClose(bundles, today);
  if (rc.length) out.push(`<div class="lc cx-b amber" data-cxrc><b>${fmtNum(rc.length)} ${esc(L('rc'))}</b><div class="cx-rows">${rc.slice(0, SHOW).map((r) => `<div class="cx-r"><span>${jobBtn(r.job, r.design)} · ${fmtNum(r.made)} / ${fmtNum(r.pcs)}${r.short ? `<br>
      <small class="muted">${fmtNum(r.short)} ${esc(L('short'))}</small>` : ''}</span>${age(r.days)}</div>`).join('')}</div></div>`);
  if (d.twice.length) { const by = {}; bundles.forEach((b) => { by[b.job.no] = b; });
    out.push(`<div class="lc cx-b amber"><b>${esc(L('twice'))}</b><div class="cx-rows">${d.twice.map((t) => { const ls = t.lots.map((j) => by[j]).filter(Boolean).map((b) => ({ job: b.job.no, date: b.job.date, design: t.design,
        pending: groups(b).filter((g) => !g.lid && g.pending > 0).reduce((a, g) => a + g.pending, 0) }));
      return `<div class="cx-sp" data-cxsp='${esc(JSON.stringify(ls))}'><span><b>${esc(t.design)}</b> · ${ls.map((l) => `${esc(jcShow(l.job, t.design))} <small class="muted">${fmtNum(l.pending)} ${esc(L('with'))}</small>`).join(' · ')}</span>
        <label class="label">${esc(L('spT'))}</label><input inputmode="numeric" data-cxspq placeholder="0" aria-label="${esc(L('spH'))}"><small class="muted">${esc(L('spH'))}</small><div data-cxspo class="cx-spo"></div></div>`; }).join('')}</div></div>`); }
  if (d.waste.length) out.push(`<div class="lc cx-b amber"><b>${esc(L('waste'))}</b><div class="cx-rows">${d.waste.map((r) => `<div class="cx-r"><span>${jobBtn(r.job, r.design)} · ${esc(fmtName(r.fabric))}<br>
      <small class="muted">${fmtNum(r.per)} · ${fmtNum(r.was)}</small></span>${statusChip('+' + r.pct + '%', 'amber')}</div>`).join('')}</div></div>`);
  if (d.slow.length) out.push(`<div class="lc cx-b amber"><b>${esc(L('slow'))}</b><div class="cx-rows">${d.slow.map((r) => `<div class="cx-r"><span>${jobBtn(r.job, r.design)}</span><small class="muted">+${fmtNum(r.by)} ${esc(L('days'))}</small></div>`).join('')}</div></div>`);
  if (d.fillOld) out.push(`<button type="button" class="lc cx-b amber cx-go" data-cx="fill"><b>${fmtNum(d.fillOld)} ${esc(L('old'))}</b></button>`);
  return out.length ? out.join('') : `<p class="muted">${esc(L('allOk'))}</p>`;
}

function lotsHtml(bundles, today) {
  const sa = jcSa(), q = dKey(X.q), all = lotsOf(bundles, today), list = (q ? all.filter((g) => dKey(g.design).includes(q)) : all).slice(0, SHOW);
  const flag = (f) => (f.t === 'cost' ? statusChip(`${L('fCost')} ${f.pct}%`, 'red') : f.t === 'fab' ? statusChip(`${L('fFab')} ${f.pct}%`, 'amber') : statusChip(`${L('fSlow')} +${f.by}`, 'amber'));
  const sold = {}; if (X.sales) X.sales.rows.forEach((r) => { sold[r.d] = r; });
  const saleOf = (g) => { const r = sold[designKey(g.design)]; return X.sales ? lotSales(g.lots, r ? r.sold : 0, r ? r.ret : 0) : null; };
  const sl = {}; list.forEach((g) => { const x = saleOf(g); if (x) { sl[g.design] = x; x.by = {}; x.rows.forEach((r) => { x.by[r.job] = r; }); } });
  const ss = !!X.sales, tk = (g) => g.lots.filter((l) => X.tick[l.job]);
  LOTX = { sa, ss, saleOf, list: q ? all.filter((g) => dKey(g.design).includes(q)) : all };
  return `<div class="pr-find"><input type="search" inputmode="numeric" data-nocalc data-cxq placeholder="${esc(L('find'))}" value="${esc(X.q)}"></div>` + (list.length ? list.map((g) => `<div class="lc cx-d"><div class="cx-dh"><b>${esc(g.design)}</b>
      <small class="muted">${plural(g.n, L('lot1'), L('lots2'))} · ${fmtNum(g.pcs)}</small></div>
      <div class="cx-tw"><table class="cx-t"><thead><tr><th>${esc(L('cLot'))}</th><th class="n">${esc(L('cPcs'))}</th><th class="n">${esc(L('cMade'))}</th><th class="n">${esc(L('cDays'))}</th>${ss ? `<th class="n">${esc(L('cSold'))}</th><th class="n">${esc(L('cLeft'))}</th>` : ''}${sa ? `<th class="n">${esc(L('cCost'))}</th>` : ''}</tr></thead><tbody>
      ${g.lots.map((l) => `<tr><td>${g.n > 1 ? `<input type="checkbox" class="cx-ck" data-cxtk="${esc(l.job)}"${X.tick[l.job] ? ' checked' : ''} aria-label="${esc(L('join'))}"> ` : ''}${jobBtn(l.job, g.design)}${l.flags.length ? `<div class="cx-f">${l.flags.map(flag).join('')}</div>` : ''}</td><td class="n">${fmtNum(l.pcs)}</td><td class="n">${fmtNum(l.made)}</td>
        <td class="n">${l.start ? fmtNum(l.days) : '–'}${l.done ? '' : `<br><small class="muted">${esc(L('run'))}</small>`}</td>${ss ? `<td class="n">${fmtNum(((sl[g.design] || {}).by[l.job] || {}).sold || 0)}</td><td class="n">${fmtNum(((sl[g.design] || {}).by[l.job] || {}).left || 0)}</td>` : ''}${sa ? `<td class="n">${l.cost ? esc(fmtMoney(l.cost)) : '–'}${l.cost && (!l.done || l.costMiss) ? `<br><small class="muted">${esc(L('est'))}</small>` : ''}</td>` : ''}</tr>`).join('')}
      ${(() => { const j = tk(g).length > 1 ? joinLots(tk(g), today) : null; return j ? `<tr class="cx-jn"><td><b>${esc(L('joined'))}</b> <small class="muted">${plural(j.n, L('lot1'), L('lots2'))}</small></td><td class="n">${fmtNum(j.pcs)}</td><td class="n">${fmtNum(j.made)}</td><td class="n">${fmtNum(j.days)}</td>${ss ? '<td></td><td></td>' : ''}${sa ? `<td class="n">${j.cost ? esc(fmtMoney(j.cost)) : '–'}</td>` : ''}</tr>` : ''; })()}
      </tbody></table></div>${g.n > 1 && tk(g).length < 2 ? `<small class="muted">${esc(L('join'))}</small>` : ''}${ss && sl[g.design] && sl[g.design].over > 0 ? `<small class="muted">${fmtNum(sl[g.design].over)} ${esc(L('soldOver'))}</small>` : ''}</div>`).join('')
      + (ss && X.sales.upto ? `<small class="muted">${esc(L('soldUp'))} ${esc(fmtDay(X.sales.upto))}</small>` : '') + `<div class="chips cx-dl">${dlBar('cx')}</div>` : `<p class="muted">${esc(L('none'))}</p>`);
}
let LOTX = { sa: false, ss: false, saleOf: () => null, list: [] };
/** the Lots list as a table for Excel / PDF: one row per lot, every design shown (cost only for the owner) */
function lotsExport() {
  const head = [L('find'), L('cLot'), L('cPcs'), L('cMade'), L('cDays'), L('run')].concat(LOTX.ss ? [L('cSold'), L('cLeft')] : [], LOTX.sa ? [L('cCost')] : []);
  const rows = LOTX.list.flatMap((g) => { const x = LOTX.saleOf(g), by = {}; if (x) x.rows.forEach((r) => { by[r.job] = r; });
    return g.lots.map((l) => [g.design, jcShow(l.job, g.design), l.pcs, l.made, l.start ? l.days : '', l.done ? '' : L('run')].concat(LOTX.ss ? [(by[l.job] || {}).sold || 0, (by[l.job] || {}).left || 0] : [], LOTX.sa ? [l.cost || ''] : [])); });
  return { title: 'Ruh ' + L('lots'), head, rows };
}

/** Stock count: a manager measures a fabric and types the number; the owner says OK or No. A record only — it stops nothing. */
/** To store (Ankit 19 Dec, choice 1): every whole-piece Receive at Stitch IS the pieces reaching the store — nothing more to enter */
const SZ = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
function storeHtml() {
  const st = X.store; if (!st) return `<p class="muted">${esc(L('none'))}</p>`;
  const head = `<p class="muted cx-h">${esc(L('stoH'))}</p>${Number(st.newPcs) > 0 && st.asOn ? `<div class="lc cx-c amber" data-stonew><b>${fmtNum(st.newPcs)}</b> ${esc(L('stoNew'))} ${esc(fmtDay(st.asOn))}</div>` : ''}`;
  if (!st.rows.length) return head + `<p class="muted" data-stonone>${esc(L('stoNone'))}</p>`;
  return head + st.rows.slice(0, SHOW * 2).map((r) => { const z = r.sizes || {}, ks = SZ.filter((k) => Number(z[k]) > 0).concat(Object.keys(z).filter((k) => !SZ.includes(k) && Number(z[k]) > 0));
    return `<div class="lc cx-c" data-sto="${esc(r.id)}"><div class="cx-dh"><b>${jobBtn(r.job, r.design)} · ${esc(fmtName(r.colour || ''))}</b><b>${fmtNum(r.qty)} ${esc(L('pcs'))}</b></div>
      <small class="muted">${esc(fmtDay(r.date))} · ${esc(fmtName(r.karigar || ''))}${r.slip ? ' · ' + esc(r.slip) : ''}</small>
      <div class="cx-sz">${ks.length ? ks.map((k) => `<span>${esc(k)} <b>${fmtNum(z[k])}</b></span>`).join('') : `<small class="muted">${esc(L('stoNoSz'))}</small>`}</div></div>`; }).join('');
}
/** Old stock taken in (Ankit 20 Dec 2026): what the app counted as old stock because nothing stood behind the entry. Nothing to tap — it is the owner's list. */
function oldHtml(bundles, today) {
  const o = oldStockList(bundles, X.items, today), u = (x) => esc(String(x || '').toLowerCase());
  if (!o.n) return `<p class="muted" data-oldnone>${esc(L('oldNone'))}</p>`;
  return `<p class="muted cx-h">${esc(L('oldH'))}</p>` + o.lots.slice(0, SHOW * 2).map((r) => `<div class="lc cx-c${r.auto ? ' amber' : ''}" data-old="${esc(r.no)}"><div class="cx-dh"><b>${jobBtn(r.no, r.design)}${r.colours.length ? ' · ' + esc(r.colours.map((c) => fmtName(c)).join(', ')) : ''}</b><b>${r.qty.map((q) => `${fmtNum(q.qty)} ${u(q.uom)}`).join(' + ')}</b></div>
      <small class="muted">${esc(fmtDay(r.date))}${r.karigar ? ' · ' + esc(fmtName(r.karigar)) : ''} · ${esc(L(r.auto ? 'oldAuto' : 'oldTick'))}</small></div>`).join('')
    + (o.gaps.length ? `<p class="muted cx-h" data-oldgaph>${esc(L('oldGap'))} · ${esc(L('oldGapH'))}</p>` + o.gaps.slice(0, SHOW * 2).map((g) => `<div class="lc cx-c" data-oldgap="${esc(g.k)}"><div class="cx-dh"><b>${esc(fmtName(g.item))}</b><b>${fmtNum(g.gap)} ${u(g.uom)}</b></div></div>`).join('') : '')
    + (o.twice.length ? `<p class="muted cx-h" data-oldtwh>${esc(L('oldTw'))} · ${esc(L('oldTwH'))}</p>` + o.twice.slice(0, SHOW * 2).map((t) => `<div class="lc cx-c amber" data-oldtw="${esc(t.slip)}"><div class="cx-dh"><b>${jobBtn(t.no, t.design)} · ${esc(t.slip)}</b><b>${fmtNum(t.qty)} ${u(t.uom)}</b></div>
      <small class="muted">${esc(fmtDay(t.date))} · ${esc(t.stages.map((x, i) => fmtName(x) + (t.karigars[i] ? ' (' + fmtName(t.karigars[i]) + ')' : '')).join(' + '))}</small></div>`).join('') : '');
}
function countHtml(today, canWrite) {
  if (!X.counts || !X.items) return `<p class="muted">${esc(L('none'))}</p>`;
  const list = countList(X.items, X.counts.rows, today), sa = !!X.counts.sa, u = (r) => esc(String(r.uom || '').toLowerCase());
  if (!list.length) return `<p class="muted">${esc(L('none'))}</p>`;
  return `<p class="muted cx-h">${esc(L('cntH'))}</p>${X.msg ? `<div class="msg">${esc(X.msg)}</div>` : ''}` + list.slice(0, SHOW).map((r) => { const w = r.wait, l = r.last, df = w ? Math.round((w.counted - w.book) * 100) / 100 : 0;
    return `<div class="lc cx-c${w ? ' amber' : ''}"><div class="cx-dh"><b>${esc(fmtName(r.item))}</b><small class="${r.book < 0 ? 'red' : 'muted'}">${esc(L('book'))} ${fmtNum(r.book)} ${u(r)}${r.book < 0 ? ' · ' + esc(L('minusC')) : ''}</small></div>
      ${w ? `<div class="cx-r"><span>${esc(L('counted'))} <b>${fmtNum(w.counted)}</b> · ${esc(L('diff'))} <b class="${df < 0 ? 'red' : ''}">${df > 0 ? '+' : ''}${fmtNum(df)}</b><br><small class="muted">${esc(fmtName(w.by || ''))} · ${esc(fmtDay(String(w.at).slice(0, 10)))}${w.note ? ' · ' + esc(w.note) : ''}</small></span>
          ${sa ? `<span class="chips"><button type="button" class="chip on" data-cxcd='${esc(JSON.stringify({ id: w.id, do: 'ok' }))}'${X.busy ? ' disabled' : ''}>${esc(L('okC'))}</button><button type="button" class="chip" data-cxcd='${esc(JSON.stringify({ id: w.id, do: 'no' }))}'${X.busy ? ' disabled' : ''}>${esc(L('noC'))}</button></span>` : statusChip(L('waitC'), 'amber')}</div>`
        : `<small class="muted">${l ? `${esc(L('lastC'))} ${fmtNum(l.counted)} · ${esc(fmtDay(String(l.decided_at || l.at).slice(0, 10)))}` : esc(L('never'))}</small>
          ${canWrite ? `<div class="cx-rt"><span><input inputmode="decimal" data-cxcq="${esc(r.id)}" placeholder="${u(r) || '0'}" aria-label="${esc(L('counted'))}">
            <button type="button" class="chip on" data-cxcs='${esc(JSON.stringify({ item: r.item, uom: r.uom, book: r.book, k: r.id }))}'${X.busy ? ' disabled' : ''}>${esc(L('sendC'))}</button></span></div>` : ''}`}</div>`; }).join('');
}

/** the whole screen. canWrite = Manager and up (the two one-tap fills); canSlip = may enter a slip (the Receive button) */
export function centreHtml({ bundles, today, canWrite, canSlip }) {
  const tabs = [['fill', L('fill')], ['day', L('day')], ['lots', L('lots')]].concat(X.counts && X.items ? [['cnt', L('cnt')]] : []).concat(X.store ? [['sto', L('sto')]] : []).concat(canWrite && oldStockList(bundles, X.items, today).n ? [['old', L('oldT')]] : []);
  return `<div class="cx"><div class="chips cx-tabs">${tabs.map(([k, t]) => `<button type="button" class="chip${X.sub === k ? ' on' : ''}" data-cx="${k}">${esc(t)}</button>`).join('')}</div>
    <div class="cx-body" data-cxsub="${X.sub}">${X.sub === 'old' ? oldHtml(bundles, today) : X.sub === 'sto' ? storeHtml() : X.sub === 'cnt' ? countHtml(today, canWrite) : X.sub === 'day' ? dayHtml(bundles, today, canSlip) : X.sub === 'lots' ? lotsHtml(bundles, today) : fillHtml(bundles, today, canWrite)}</div></div>`;
}

/** buttons of the screen. redraw() draws again; reload() reads the lots again from the server (after a fill) */
export function bindCentre(root, redraw, reload = async () => {}) {
  root.querySelectorAll('[data-cx]').forEach((b) => { b.onclick = () => { X.sub = b.dataset.cx; X.msg = ''; redraw(); window.scrollTo(0, 0); }; });
  root.querySelectorAll('[data-cxk]').forEach((b) => { b.onclick = () => { X.k = X.k === b.dataset.cxk ? '' : b.dataset.cxk; redraw(); }; });
  wireDl(root, lotsExport, 'cx');
  const q = root.querySelector('[data-cxq]'); if (q) q.oninput = () => { X.q = q.value; const p = q.selectionStart; redraw(); const n = root.querySelector('[data-cxq]'); if (n) { n.focus(); try { n.setSelectionRange(p, p); } catch { /* number box */ } } };
  const send = async (door, body, after) => { if (X.busy) return; X.busy = door; X.msg = ''; redraw();
    try { const r = await save(door, { p: body }); if (r && r.ok) { X.msg = L('saved'); await after(); } else X.msg = (r && r.msg) || L('err'); } catch { X.msg = L('err'); }
    X.busy = ''; redraw(); };
  root.querySelectorAll('[data-cxsz]').forEach((b) => { b.onclick = () => send('ruh_prod_plan_set', JSON.parse(b.dataset.cxsz), () => loadJobCards(() => {})); });
  root.querySelectorAll('[data-cxper]').forEach((b) => { b.onclick = () => send('ruh_prod_fabric_set', JSON.parse(b.dataset.cxper), async () => { X.per = undefined; await loadCentre(() => {}); }); });
  root.querySelectorAll('[data-cxsrc]').forEach((b) => { b.onclick = () => send('ruh_prod_src_set', JSON.parse(b.dataset.cxsrc), () => loadExtra(() => {})); });
  root.querySelectorAll('[data-cxtk]').forEach((b) => { b.onchange = () => { X.tick[b.dataset.cxtk] = b.checked; redraw(); }; });
  // karigar rate: the owner's number for the whole stage. Money, so the first tap only arms the button; the second one saves (Accounts' own door).
  root.querySelectorAll('[data-cxrt]').forEach((i) => { i.oninput = () => { i.value = i.value.replace(/[^0-9.]/g, ''); X.rt[i.dataset.cxrt] = i.value; if (X.arm) { X.arm = ''; const b = root.querySelector(`[data-cxrts="${CSS.escape(i.dataset.cxrt)}"]`); if (b) b.textContent = L('save'); } }; });
  root.querySelectorAll('[data-cxrts]').forEach((b) => { b.onclick = () => { const st = b.dataset.cxrts, v = Number(X.rt[st]); if (!(v > 0)) return;
    if (X.arm !== 'rt|' + st) { X.arm = 'rt|' + st; redraw(); return; }
    X.arm = ''; send('ruh_acc_more_save', { kind: 'rate', stage: st, design: '', rate: String(v) }, async () => { delete X.rt[st]; await loadJobCards(() => {}, true); }); }; });
  root.querySelectorAll('[data-cxcs]').forEach((b) => { b.onclick = () => { const o = JSON.parse(b.dataset.cxcs), i = root.querySelector(`[data-cxcq="${CSS.escape(o.k)}"]`), v = i ? i.value.trim() : '';
    if (!/^\d+(\.\d+)?$/.test(v)) { if (i) i.focus(); return; } send('ruh_prod_count_ask', { item: o.item, uom: o.uom, book: o.book, counted: v }, () => loadExtra(() => {})); }; });
  root.querySelectorAll('[data-cxcq]').forEach((i) => { i.oninput = () => { i.value = i.value.replace(/[^0-9.]/g, ''); }; });
  root.querySelectorAll('[data-cxcd]').forEach((b) => { b.onclick = () => send('ruh_prod_count_decide', JSON.parse(b.dataset.cxcd), () => loadExtra(() => {})); });
  root.querySelectorAll('[data-cxsp]').forEach((box) => { const i = box.querySelector('[data-cxspq]'), o = box.querySelector('[data-cxspo]'); if (!i || !o) return;
    i.oninput = () => { i.value = i.value.replace(/\D/g, ''); const ls = JSON.parse(box.dataset.cxsp), s = splitReceive(Number(i.value) || 0, ls);
      o.innerHTML = s.parts.map((p) => `<span><b>${esc(jcShow(p.job, (ls[0] || {}).design))}</b> ${fmtNum(p.qty)}</span>`).join('') + (s.extra > 0 ? `<span class="red">${esc(L('extra'))} ${fmtNum(s.extra)}</span>` : ''); }; });
}
export const centreSub = (k) => { if (k) X.sub = k; return X.sub; };
/** 27 Dec 2026 (job card page, "Sold" box): pieces of ONE lot taken as sold, oldest lot of the design first — the same sum as "Lots by design".
 *  null until the sales figures have come from the server (the page then shows its note). → { sold, stock, made } */
export function jobSold(bundles, today, jobNo, design) {
  if (!X.sales) return null;
  const g = lotsOf(bundles, today).find((x) => designKey(x.design) === designKey(design)); if (!g) return null;
  const r = X.sales.rows.find((y) => y.d === designKey(design)), x = lotSales(g.lots, r ? r.sold : 0, r ? r.ret : 0), row = x.rows.find((y) => y.job === jobNo);
  return row && row.made > 0 ? { sold: row.sold, stock: row.left, made: row.made } : null;
}

/** 28 Dec 2026 (job card page): sold pieces of ONE lot by colour and size, oldest lot of the SKU first (FIFO — nobody links a sale to a lot).
 *  Needs finished pieces entered with their sizes on this design; null otherwise (the page then shows the design-level sum of jobSold).
 *  → { sold, stock, made, by: [{ colour, size, made, sold, left }], older } · older = sold with no sized lot stock behind it (old stock) */
export function jobSoldSku(bundles, jobNo, design) {
  if (!X.sku) return null;
  const dk = designKey(design), lots = bundles.filter((b) => designKey(b.job.design) === dk), made = [];
  lots.forEach((b) => finishedSizes(b).forEach((r) => made.push({ job: b.job.no, date: b.job.date, design: dk, colour: r.colour, size: r.size, qty: r.qty })));
  if (!made.some((m) => m.job === jobNo)) return null;
  const sold = X.sku.rows.filter((r) => r.d === dk).map((r) => ({ design: dk, colour: r.c, size: r.s, qty: (Number(r.sold) || 0) - (Number(r.ret) || 0) }));
  const f = salesFifo(made, sold), j = f.byJob[jobNo]; if (!j) return null;
  const by = []; Object.keys(f.bySku).forEach((k) => { const row = f.bySku[k].find((x) => x.job === jobNo), p = k.split('|'); if (row) by.push({ colour: p[1], size: p[2], made: row.made, sold: row.sold, left: row.left }); });
  const mine = new Set(by.map((x) => skuKey(dk, x.colour, x.size)));
  return { sold: j.sold, stock: j.left, made: j.made, by, older: Object.keys(f.older).filter((k) => mine.has(k)).reduce((a, k) => a + f.older[k], 0) };
}
export const CX_CSS = `.cx-sz{display:flex;flex-wrap:wrap;gap:4px 12px;margin-top:4px}.cx{display:grid;gap:10px}.cx-tabs{position:sticky;top:0;z-index:1}.cx-body{display:grid;gap:10px}.cx-h{margin:0}
.cx-k{padding:0;overflow:hidden}.cx-kh{display:flex;justify-content:space-between;align-items:center;gap:10px;width:100%;min-height:52px;padding:10px 14px;background:none;border:0;font:inherit;text-align:left;cursor:pointer}
.cx-n{font-weight:600;font-size:18px;color:var(--maroon,var(--maroon))}.cx-rows{display:grid;gap:0;padding:0 14px 10px}
.cx-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 0;border-top:1px solid var(--sand,var(--edge));font-size:14px}.cx-r>span{min-width:0}
.cx-j{background:none;border:0;padding:0;font:600 14px/1.3 inherit;color:var(--maroon,var(--maroon));text-decoration:underline;cursor:pointer}
.cx-b{display:grid;gap:4px;padding:12px 14px;text-align:left;font:inherit;width:100%}.cx-b>b{font-size:15px}.cx-b.red{border-color:var(--red-soft);background:var(--ivory)}.cx-b.amber{border-color:var(--edge);background:var(--ivory)}
.cx-b .cx-rows{padding:0}.cx-go{cursor:pointer}.cx-sp{display:grid;gap:6px;padding:8px 0;border-top:1px solid var(--sand,var(--edge));font-size:14px}.cx-sp input{max-width:140px}
.cx-spo{display:flex;flex-wrap:wrap;gap:6px 14px}.cx-spo .red{color:var(--red);font-weight:600}.cx-dh .red{color:var(--red);font-weight:600}
.cx-d{padding:12px 14px}.cx-dh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:6px}.cx-dh b{font-weight:600;font-size:18px;color:var(--maroon,var(--maroon))}
.cx-tw{overflow-x:auto}.cx-t{width:100%;border-collapse:collapse;font-size:14px}.cx-t th{font-size:12px;font-weight:600;color:var(--muted,var(--mute));text-align:left;padding:4px 6px;border-bottom:1px solid var(--sand,var(--edge))}
.cx-t td{padding:7px 6px;border-bottom:1px solid var(--sand,var(--edge));vertical-align:top}.cx-t .n{text-align:right;font-variant-numeric:tabular-nums}.cx-t tr:last-child td{border-bottom:0}.cx-f{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}
.cx-home{display:flex;flex-wrap:wrap;align-items:center;gap:6px 16px;width:100%;margin:0 0 12px;padding:12px 14px;background:var(--card);border:1px solid var(--sand,var(--edge));border-radius:12px;font:inherit;text-align:left;cursor:pointer}
.cx-rt{display:grid;gap:4px;padding:0 0 10px}.cx-rt>span{display:flex;gap:8px;align-items:center}.cx-rt input{max-width:130px}.cx-src{padding:0 0 10px}.cx-ck{width:20px;height:20px;vertical-align:middle}
.cx-jn td{background:var(--ivory);font-weight:600}.cx-c{display:grid;gap:6px;padding:12px 14px}.cx-c.amber{border-color:var(--edge);background:var(--ivory)}.cx-c .cx-r{border-top:0;padding:0}.cx-c .red{color:var(--red)}
.cx-home>b{flex:1 1 100%;color:var(--maroon,var(--maroon))}.cx-home span b{font-size:17px}.cx-home .red{color:var(--red)}`;
