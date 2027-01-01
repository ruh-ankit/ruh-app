// Production Give — Google Give screen parity (Ankit 1 Dec 09:35, T1 P1–P9): the PO fabric of a design (Available at a part's
// first stage), the four columns' words, the lot summary card. Read only: the numbers come from the server (ruh_prod_fabric_for)
// and from the same engine the save uses, so nothing is counted twice.
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { ENG } from './engine.js';
import { fmtName } from '../../shared/format.js';

const W = {
  en: { avl: 'Available', tg: 'To give', gnow: 'Given now', due: 'Due', ready: 'Ready', soFar: 'given so far', useAll: 'Use all', withK: 'With karigar', recNow: 'Received now', still: 'Still pending',
    short: 'More than available — stock is short', giveAll: 'Give everything ready', giveCol: 'Give all of this colour', lots: 'Lot', lotSize: 'Lot size', givenB: 'Given before',
    givingNow: 'Giving now', balTg: 'Balance to give', colour: 'Colour', checkSave: 'Check & save', check: 'Check', fabFrom: 'Use fabric from design', same: 'Same design', ffFind: 'Search design no.',
    noPo: 'No fabric ordered for design {d} on a PO', addPo: '+ PO fabric', addCom: '+ From common stock', expLot: 'Expected lot (PO)', actLot: 'Actual lot', why: 'Why different?', pcs: 'pcs', allCol: 'All of this colour came', allBack: 'Everything received', remark: 'Remark (if needed)', unsaved: 'Unsaved slip', designs: 'design(s)', cont: 'Continue', discard: 'Discard', szTot: 'Sizes total', szFill: 'the quantity is filled from the sizes', szRm: 'Remove sizes', recDate: 'Receive date', slipDate: 'Slip date (on the paper)', dsFind: 'Type the design no. written on the slip', openLots: 'open lots', pendW: 'Pending', sets: 'sets', szSplit: '+ Size split (M–5XL, optional)', hidN: '{n} line(s) hidden (nothing ready to give).', show: 'Show', oldT: 'Old goods (given before this app)', oldAdd: '+ Add old goods (given before this app)', oldTg: 'Old stock (not on any PO)', oldAddg: '+ Add old stock' },
  hi: { avl: 'मौजूद', tg: 'देना है', gnow: 'अभी दिया', due: 'बाकी', ready: 'तैयार', soFar: 'अब तक दिया', useAll: 'सब दो', withK: 'कारीगर के पास', recNow: 'अभी आया', still: 'अभी बाकी',
    short: 'मौजूद से ज़्यादा — माल कम है', giveAll: 'तैयार सब दो', giveCol: 'इस रंग का सब दो', lots: 'लॉट', lotSize: 'लॉट साइज़', givenB: 'पहले दिया',
    givingNow: 'अभी दे रहे', balTg: 'देना बाकी', colour: 'रंग', checkSave: 'जाँचो और सेव करो', check: 'जाँचो', fabFrom: 'किस डिज़ाइन का कपड़ा', same: 'यही डिज़ाइन', ffFind: 'डिज़ाइन नंबर खोजें',
    noPo: 'डिज़ाइन {d} का कपड़ा किसी PO में नहीं', addPo: '+ PO का कपड़ा', addCom: '+ कॉमन स्टॉक से', expLot: 'अनुमानित लॉट (PO)', actLot: 'असली लॉट', why: 'फ़र्क क्यों?', pcs: 'पीस', allCol: 'इस रंग का सब आया', allBack: 'सब आ गया', remark: 'नोट (ज़रूरत हो तो)', unsaved: 'बिना सेव की पर्ची', designs: 'डिज़ाइन', cont: 'जारी रखो', discard: 'हटाओ', szTot: 'साइज़ कुल', szFill: 'गिनती साइज़ से भरती है', szRm: 'साइज़ हटाओ', recDate: 'माल आने की तारीख', slipDate: 'पर्ची की तारीख', dsFind: 'पर्ची पर लिखा डिज़ाइन नंबर लिखो', openLots: 'खुले लॉट', pendW: 'बाकी', sets: 'सेट', szSplit: '+ साइज़ बाँटो (M–5XL, चाहें तो)', hidN: '{n} लाइन छिपी हैं (देने को कुछ तैयार नहीं)।', show: 'दिखाओ', oldT: 'पुराना माल (ऐप से पहले दिया)', oldAdd: '+ पुराना माल जोड़ो (ऐप से पहले दिया)', oldTg: 'पुराना स्टॉक (किसी PO में नहीं)', oldAddg: '+ पुराना स्टॉक जोड़ो' },
  bn: { avl: 'আছে', tg: 'দিতে হবে', gnow: 'এখন দেওয়া', due: 'বাকি', ready: 'তৈরি', soFar: 'এ পর্যন্ত দেওয়া', useAll: 'সব দাও', withK: 'কারিগরের কাছে', recNow: 'এখন এল', still: 'এখনও বাকি',
    short: 'যা আছে তার বেশি — মাল কম', giveAll: 'তৈরি সব দাও', giveCol: 'এই রঙের সব দাও', lots: 'লট', lotSize: 'লট সাইজ', givenB: 'আগে দেওয়া',
    givingNow: 'এখন দিচ্ছি', balTg: 'দিতে বাকি', colour: 'রং', checkSave: 'দেখো ও সেভ করো', check: 'দেখো', fabFrom: 'কোন ডিজাইনের কাপড়', same: 'এই ডিজাইন', ffFind: 'ডিজাইন নম্বর খুঁজুন',
    noPo: 'ডিজাইন {d}-এর কাপড় কোনো PO-তে নেই', addPo: '+ PO-র কাপড়', addCom: '+ কমন স্টক থেকে', expLot: 'আন্দাজ লট (PO)', actLot: 'আসল লট', why: 'পার্থক্য কেন?', pcs: 'পিস', allCol: 'এই রঙের সব এল', allBack: 'সব এসে গেছে', remark: 'নোট (দরকার হলে)', unsaved: 'সেভ না করা স্লিপ', designs: 'ডিজাইন', cont: 'চালিয়ে যাও', discard: 'বাদ দাও', szTot: 'সাইজ মোট', szFill: 'সংখ্যা সাইজ থেকে ভরে', szRm: 'সাইজ সরাও', recDate: 'মাল আসার তারিখ', slipDate: 'স্লিপের তারিখ', dsFind: 'স্লিপে লেখা ডিজাইন নম্বর লেখো', openLots: 'খোলা লট', pendW: 'বাকি', sets: 'সেট', szSplit: '+ সাইজ ভাগ (M–5XL, চাইলে)', hidN: '{n}টি লাইন লুকানো (দেওয়ার মতো কিছু তৈরি নেই)।', show: 'দেখাও', oldT: 'পুরোনো মাল (অ্যাপের আগে দেওয়া)', oldAdd: '+ পুরোনো মাল যোগ করো (অ্যাপের আগে দেওয়া)', oldTg: 'পুরোনো স্টক (কোনো PO-তে নেই)', oldAddg: '+ পুরোনো স্টক যোগ করো' },
};
export const G = pick(W);
const r3 = (v) => Math.round(v * 1000) / 1000;
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** PO fabric of a design (and the common stock), fetched once a minute per design; redraw() is called when it arrives */
const FAB = {};
export function fabOf(design, redraw) {
  const k = ENG.nameKey(ENG.tidyDesign(design || '')); if (!k) return null;
  const f = FAB[k];
  if (!f || (Date.now() - f.at > 60e3 && !f.busy)) {
    FAB[k] = { at: Date.now(), busy: true, v: f ? f.v : null };
    rpc('ruh_prod_fabric_for', { p_design: design }).then((v) => { FAB[k] = { at: Date.now(), v: v && v.ok ? v : { ok: true, lines: [], common: [] } }; if (redraw) redraw(); })
      .catch(() => { FAB[k] = { at: Date.now(), v: { ok: false, lines: [], common: [] } }; });
  }
  return FAB[k].v;
}
const nk = (v) => ENG.nameKey(v || '');
/** Available of a part at its first stage = PO fabric received − already given (same colour + fabric); null when no PO has it */
export function poAvail(fab, colour, fabric) {
  if (!fab || !fabric) return null;
  const m = (fab.lines || []).filter((l) => nk(l.colour) === nk(colour) && nk(l.fabric) === nk(fabric))
    .concat((fab.common || []).filter((l) => nk(l.fabric) === nk(fabric)));
  return m.length ? r3(m.reduce((a, l) => a + (Number(l.avail) || 0), 0)) : null;
}
/** the PO lot of a colour (Expected lot) */
export const poLot = (fab, colour) => Math.max(0, ...((fab && fab.lines) || []).filter((l) => nk(l.colour) === nk(colour)).map((l) => Number(l.lot) || 0));

/** P3 lot summary card: lots of this design with their size + given before, then per colour Lot size / Given before / Giving now / Balance */
export function lotSummary(rows, qty) {
  const cols = {}, lots = {};
  rows.forEach((r) => {
    const c = cols[nk(r.colour)] || (cols[nk(r.colour)] = { colour: r.colour, lot: 0, given: 0, now: 0, done: 0 });
    c.lot = Math.max(c.lot, r.lot || 0);
    if ((r.uom || 'PCS') === 'PCS') { c.given = Math.max(c.given, r.given || 0); c.now = Math.max(c.now, Number(qty[r.colour + '|' + r.part]) || 0);
      c.done = Math.max(c.done, (r.given || 0) + (Number(qty[r.colour + '|' + r.part]) || 0)); }   // audit #5: per part, given before + giving now
    (r.lots || []).forEach((no) => { lots[no] = 1; });
  });
  // audit #5: one part given earlier and another part today is still one lot, not two — "giving now" is only what goes beyond the most-given part
  Object.values(cols).forEach((c) => { c.now = r3(Math.max(0, c.done - c.given)); });
  const list = Object.values(cols).filter((c) => c.lot > 0);
  if (!list.length) return '';
  const tot = list.reduce((a, c) => ({ lot: a.lot + c.lot, given: a.given + c.given, now: a.now + c.now }), { lot: 0, given: 0, now: 0 });
  const bal = (c) => r3(c.lot - c.given - c.now), td = (v) => `<td style="text-align:right${v < 0 ? ';color:var(--red)' : ''}">${v}</td>`;
  return `<div class="gs-card"><div><small>${G('lots')}</small> <b>${esc(Object.keys(lots).join(', '))}</b></div>
    <div class="gs-4"><span><small>${G('lotSize')}</small><b>${tot.lot}</b></span><span><small>${G('givenB')}</small><b>${tot.given}</b></span>
      <span><small>${G('givingNow')}</small><b data-gsn>${tot.now}</b></span><span><small>${G('balTg')}</small><b style="color:var(${bal(tot) < 0 ? '--red' : '--green'})">${bal(tot)}</b></span></div>
    ${list.length > 1 ? `<table class="gs-t"><tr><th>${G('colour')}</th><th>${G('lotSize')}</th><th>${G('givenB')}</th><th>${G('givingNow')}</th><th>${G('balTg')}</th></tr>
      ${list.map((c) => `<tr><td>${esc(fmtName(c.colour))}</td>${td(c.lot)}${td(c.given)}${td(c.now)}${td(bal(c))}</tr>`).join('')}</table>` : ''}</div>`;
}
/** one row of number cells: [label, inner html] pairs */
export const cells = (list) => `<div class="gs-c${list.length}">${list.map(([l, h]) => `<span><small>${esc(l)}</small>${h}</span>`).join('')}</div>`;
export const GIVE_CSS = `.gs-1l{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,.9fr) minmax(0,1.9fr) minmax(0,.7fr);gap:6px;align-items:end}.gs-1l>span{display:grid;gap:3px;min-width:0}
.gs-1l small{font-size:12px;color:var(--muted,var(--mute));white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.gs-1l b{font-size:17px;min-height:40px;display:flex;align-items:center;font-variant-numeric:tabular-nums}
.gs-1l input{width:100%;min-width:0;min-height:40px;height:40px;padding:4px 8px;text-align:right;font-size:16px}.gs-1l .bk-g button{height:40px}
.gs-card{background:var(--tint);border-radius:10px;padding:8px;display:grid;gap:6px}
.gs-4,.gs-c4,.gs-c3{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;align-items:end}.gs-c3{grid-template-columns:repeat(3,minmax(0,1fr))}
.gs-4 span,.gs-c4 span,.gs-c3 span{display:grid;gap:2px;min-width:0}.gs-4 small,.gs-c4 small,.gs-c3 small{font-size:12px;color:var(--muted,var(--mute))}
.gs-c4 input,.gs-c3 input{width:100%;min-width:0}.gs-c4 b,.gs-c3 b{font-size:17px}.gs-t{width:100%;border-collapse:collapse;font-size:13px}.gs-t th{font-weight:500;text-align:right;color:var(--muted,var(--mute))}
.gs-t th:first-child,.gs-t td:first-child{text-align:left}.gs-t td{border-top:1px solid var(--sand,var(--edge));padding:3px 2px}
.gs-amb{background:var(--gold-tint);border-radius:8px;padding:6px 8px;color:var(--gold-ink)}.gs-lnk{background:none;border:0;color:var(--brand,var(--maroon));text-decoration:underline;padding:4px 0;min-height:0;font-size:14px}
.gs-bar{position:sticky;bottom:0;z-index:5;background:var(--bg,var(--card));border-top:1px solid var(--sand,var(--edge));padding:8px 0;display:grid;grid-template-columns:1fr auto;gap:8px;align-items:center}
.gs-bar b{font-size:20px}
.ds-q{width:100%}.fs-box{display:grid;gap:6px}.fs-list{display:grid;gap:4px;max-height:232px;overflow-y:auto;border:1px solid var(--sand,var(--edge));border-radius:10px;padding:4px;background:var(--card)}.fs-it{display:flex;justify-content:space-between;gap:8px;align-items:center;min-height:44px;text-align:left;background:none;border:0;border-bottom:1px solid var(--gold-tint);padding:4px 8px;border-radius:0}.fs-it:last-child{border-bottom:0}.fs-it span{min-width:0;overflow-wrap:anywhere}.fs-it small{color:var(--muted,var(--mute));white-space:nowrap}.fs-it[hidden]{display:none}.ds-list{display:grid;gap:6px;margin-top:6px}.ds-c{display:flex;gap:6px;align-items:stretch}
.ds-p{flex:1;display:flex;gap:10px;align-items:center;text-align:left;background:var(--bg,var(--card));border:1px solid var(--sand,var(--edge));border-radius:10px;padding:6px 8px;min-height:56px}
.ds-p img,.ds-i{width:40px;height:52px;object-fit:cover;border-radius:6px;flex:none;background:var(--tint)}.ds-s{min-width:48px;font-size:22px;border-radius:10px;color:var(--gold,var(--gold))}`;
