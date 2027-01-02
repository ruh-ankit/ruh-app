// Production — Give / Take back (one slip). Staff pick from lists and type only numbers.
// Every check and every split across lots is the live app's own code (live_slip.js via sheets.js), run on the phone.
// Save sends the same slip to the server, which runs the same live code again inside one transaction (TEST rows during the pilot)
// and gives back the slip to print (Ruh logo, slip number, every line with its lot).
import { icon } from '../../shared/dash.js';
import { PR_CSS } from './look.js';
import { howTo, topBar } from '../../shared/clean.js';
import { save as saveOnce, saveDoor } from '../../shared/save.js';
import { computeAll, dueList, partsFor, stageCountsParts } from './data.js';
import { ENG } from './engine.js';
import { G, fabOf, poAvail, poLot, lotSummary, cells, GIVE_CSS } from './give_cols.js';
import { gapTag, gapTagRow, loadNoEntry } from './no_entry.js';   // 1 Jan 2027: a fabric with no entry in Purchase is marked (nothing is blocked)
import { lotScale } from './fifo.js';
import { liveRunner, namesFrom, pickNames } from './sheets.js';
import { lang, pick } from '../../shared/words.js';
import { fn, rpc } from '../../shared/auth.js';
import { SUPA_URL } from '../../shared/config.js';
import { shareButtonHtml, shareChooser } from '../../shared/share.js';
import { chipRow, bindChips, CHIPS_CSS } from '../../shared/chips.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtQty, unitText, fmtName, plural, fmtNum } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { printPage } from '../../shared/ui.js';
import { askLeave } from '../../shared/back.js';
import { jcShow, lotNoOf, planOf } from './jobcard.js';
import { repeatPreset } from './centre_calc.js';
import { evalCalc } from '../../shared/calc.js';
import { lotsOfDesign } from './design_first_calc.js';
import { dfTabs, dfHistory, dfOffers, dfColourNote, dfPlan, briefNow, DF_CSS } from './design_first.js';
import { codeOf } from '../../shared/item_codes.js';

const W = {
  en: { sItem: 'Item', sNow: 'Now', sGivenNow: 'Given now', sDue: 'Due', sLotSz: 'LOT SIZE', sPlan: 'Planned sizes', sTotLot: 'Total lot', sColour: 'colour', sColours: 'colours', sBySz: 'Now, by size', sNoSz: 'no size', sTot: 'Total', sLotTot: 'lot total', sRecTot: 'received total', sSample: 'Sample', sProd: 'Production', sRet: 'to return', sGive: 'Give', sRecv: 'Receive', sDesign: 'Design', recLot: 'Receive lot', recSample: 'Receive as Sample', fsFind: 'Search part or fabric', fsPart: 'Part', fsPo: 'PO fabric', fsCom: 'Common stock', oneD: 'Date', lotNo: 'Lot', givenB: 'given', toGiveW: 'to give', withHim: 'with him', bal: 'Balance', stillOut: 'Still out', over: 'extra', noNeg: 'Cannot be minus.', whyExtra: 'Why extra?', pickWhy: 'Pick why for the extra pieces.', onlyHas: 'Only {n} with {k}.', recvBy: 'Receive by', sizes: 'Sizes', kgsAt: 'karigars', kgAt1: 'karigar', hisGoods: 'His goods are at:', give: 'Give', back: 'Receive', stage: 'Stage', karigar: 'Karigar / unit', design: 'Design no.', pick: 'Pick…', slip: 'Slip no.', stype: 'Slip type',
    date: 'Date', lot: 'Lot', sample: 'Sample', ready: 'ready', has: 'has', check: 'Check', save: 'Save',
    goes: 'Goes to', newLot: 'New lot', whichLot: 'Add the new pieces to which lot?', lotSize: 'Lot size (pcs)', warn: 'Please check', none: 'Nothing to give or receive here.', otherDesigns: 'Other designs (new lot)', otherKg: 'Others (nothing with them here)', nothingHere: 'Nobody has goods at this stage.', stageFirst: 'Pick the stage first.',
    back2: 'Back', addDesign: '+ Design', sampleNote: 'Sample lines do not touch lots.', ok: 'All right.', title: 'Give / Receive',
    poLot: 'PO lot (pcs)', expLot: 'Expected lot (pcs)', why: 'Why different?', saveAnyway: 'Save anyway', saving: 'Saving…', saved: 'Saved', print: 'Print / PDF', newSlip: 'New slip', giveSlip: 'Give slip', backSlip: 'Receive slip',
    by: 'Entered by', qtyH: 'Qty', partH: 'Part', colourH: 'Colour', lotH: 'Lot', designH: 'Design', err: 'Could not save. Please try again.',
    signin: 'Please sign in again.', stage2: 'Stage', karigar2: 'Karigar',
    problem: 'Problem?', holdQty: 'With problem', itype: 'What problem', note: 'Note (if needed)', held: 'on hold', newCol: '+ New colour', addPart: '+ Part', colour: 'Colour', unit: 'Unit', pieces: 'pieces', remove: 'Remove', newColNote: 'New pieces of a colour (new lot). Type only numbers.' },
  hi: { sItem: 'आइटम', sNow: 'अब', sGivenNow: 'अब दिया', sDue: 'बाकी', sLotSz: 'लॉट साइज़', sPlan: 'प्लान्ड साइज़', sTotLot: 'कुल लॉट', sColour: 'रंग', sColours: 'रंग', sBySz: 'अब, साइज़ अनुसार', sNoSz: 'बिना साइज़', sTot: 'कुल', sLotTot: 'लॉट कुल', sRecTot: 'प्राप्त कुल', sSample: 'सैंपल', sProd: 'प्रोडक्शन', sRet: 'वापस आना है', sGive: 'दिया', sRecv: 'प्राप्त', sDesign: 'डिज़ाइन', recLot: 'लॉट प्राप्त करें', recSample: 'सैंपल के रूप में प्राप्त करें', fsFind: 'पार्ट या कपड़ा खोजें', fsPart: 'पार्ट', fsPo: 'PO का कपड़ा', fsCom: 'कॉमन स्टॉक', oneD: 'तारीख', lotNo: 'लॉट', givenB: 'दिया', toGiveW: 'देना है', withHim: 'उसके पास', bal: 'बाकी', stillOut: 'अभी बाहर', over: 'ज़्यादा', noNeg: 'माइनस नहीं हो सकता।', whyExtra: 'ज़्यादा क्यों?', pickWhy: 'ज़्यादा पीस का कारण चुनें।', onlyHas: '{k} के पास सिर्फ़ {n} हैं।', recvBy: 'कब तक वापस', sizes: 'साइज़', kgsAt: 'कारीगर', kgAt1: 'कारीगर', hisGoods: 'उसका माल यहाँ है:', give: 'देना', back: 'प्राप्त', stage: 'स्टेज', karigar: 'कारीगर / यूनिट', design: 'डिज़ाइन नं.', pick: 'चुनें…', slip: 'स्लिप नं.', stype: 'स्लिप टाइप',
    date: 'तारीख', lot: 'लॉट', sample: 'सैंपल', ready: 'तैयार', has: 'के पास', check: 'जाँचें', save: 'सेव',
    goes: 'जाएगा', newLot: 'नया लॉट', whichLot: 'नए पीस किस लॉट में जोड़ें?', lotSize: 'लॉट साइज़ (पीस)', warn: 'कृपया देखें', none: 'यहाँ देने या प्राप्त करने को कुछ नहीं।', otherDesigns: 'बाकी डिज़ाइन (नया लॉट)', otherKg: 'बाकी (इनके पास यहाँ कुछ नहीं)', nothingHere: 'इस स्टेज पर किसी के पास माल नहीं।', stageFirst: 'पहले स्टेज चुनें।',
    back2: 'वापस', addDesign: '+ डिज़ाइन', sampleNote: 'सैंपल लाइन लॉट को नहीं छूती।', ok: 'सब ठीक।', title: 'देना / प्राप्त करें',
    poLot: 'PO लॉट (पीस)', expLot: 'असली लॉट (पीस)', why: 'अलग क्यों?', saveAnyway: 'फिर भी सेव करें', saving: 'सेव हो रहा है…', saved: 'सेव हो गया', print: 'प्रिंट / PDF', newSlip: 'नई स्लिप', giveSlip: 'देने की स्लिप', backSlip: 'प्राप्त माल की स्लिप',
    by: 'किसने भरा', qtyH: 'मात्रा', partH: 'पार्ट', colourH: 'रंग', lotH: 'लॉट', designH: 'डिज़ाइन', err: 'सेव नहीं हुआ। फिर कोशिश करें।',
    signin: 'फिर से साइन इन करें।', stage2: 'स्टेज', karigar2: 'कारीगर',
    problem: 'खराबी?', holdQty: 'समस्या वाले', itype: 'क्या खराबी', note: 'नोट (ज़रूरत हो तो)', held: 'रोके गए', newCol: '+ नया रंग', addPart: '+ पार्ट', colour: 'रंग', unit: 'यूनिट', pieces: 'पीस', remove: 'हटाएँ', newColNote: 'किसी रंग के नए पीस (नया लॉट)। सिर्फ़ नंबर लिखें।' },
  bn: { sItem: 'আইটেম', sNow: 'এখন', sGivenNow: 'এখন দেওয়া', sDue: 'বাকি', sLotSz: 'লট সাইজ', sPlan: 'প্ল্যান্ড সাইজ', sTotLot: 'মোট লট', sColour: 'রং', sColours: 'রং', sBySz: 'এখন, সাইজ অনুযায়ী', sNoSz: 'সাইজ ছাড়া', sTot: 'মোট', sLotTot: 'লট মোট', sRecTot: 'গ্রহণ মোট', sSample: 'স্যাম্পল', sProd: 'প্রোডাকশন', sRet: 'ফেরত আসবে', sGive: 'দেওয়া', sRecv: 'গ্রহণ', sDesign: 'ডিজাইন', recLot: 'লট গ্রহণ', recSample: 'স্যাম্পল হিসেবে গ্রহণ', fsFind: 'পার্ট বা কাপড় খুঁজুন', fsPart: 'পার্ট', fsPo: 'PO-র কাপড়', fsCom: 'কমন স্টক', oneD: 'তারিখ', lotNo: 'লট', givenB: 'দেওয়া', toGiveW: 'দিতে হবে', withHim: 'তার কাছে', bal: 'বাকি', stillOut: 'এখনও বাইরে', over: 'বেশি', noNeg: 'মাইনাস হতে পারে না।', whyExtra: 'বেশি কেন?', pickWhy: 'বেশি পিসের কারণ বাছুন।', onlyHas: '{k}-এর কাছে মাত্র {n}।', recvBy: 'কবে ফেরত', sizes: 'সাইজ', kgsAt: 'কারিগর', kgAt1: 'কারিগর', hisGoods: 'তার মাল এখানে:', give: 'দেওয়া', back: 'গ্রহণ', stage: 'স্টেজ', karigar: 'কারিগর / ইউনিট', design: 'ডিজাইন নং', pick: 'বাছুন…', slip: 'স্লিপ নং', stype: 'স্লিপ টাইপ',
    date: 'তারিখ', lot: 'লট', sample: 'স্যাম্পল', ready: 'তৈরি', has: 'এর কাছে', check: 'যাচাই', save: 'সেভ',
    goes: 'যাবে', newLot: 'নতুন লট', whichLot: 'নতুন পিস কোন লটে যোগ হবে?', lotSize: 'লট সাইজ (পিস)', warn: 'দয়া করে দেখুন', none: 'এখানে দেওয়া বা গ্রহণের কিছু নেই।', otherDesigns: 'অন্য ডিজাইন (নতুন লট)', otherKg: 'অন্যরা (এখানে কিছু নেই)', nothingHere: 'এই স্টেজে কারও কাছে মাল নেই।', stageFirst: 'আগে স্টেজ বাছুন।',
    back2: 'ফিরে যান', addDesign: '+ ডিজাইন', sampleNote: 'স্যাম্পল লাইন লটে যায় না।', ok: 'সব ঠিক।', title: 'দেওয়া / গ্রহণ',
    poLot: 'PO লট (পিস)', expLot: 'আসল লট (পিস)', why: 'আলাদা কেন?', saveAnyway: 'তবুও সেভ করুন', saving: 'সেভ হচ্ছে…', saved: 'সেভ হয়েছে', print: 'প্রিন্ট / PDF', newSlip: 'নতুন স্লিপ', giveSlip: 'দেওয়ার স্লিপ', backSlip: 'গ্রহণের স্লিপ',
    by: 'কে লিখেছে', qtyH: 'পরিমাণ', partH: 'পার্ট', colourH: 'রং', lotH: 'লট', designH: 'ডিজাইন', err: 'সেভ হয়নি। আবার চেষ্টা করুন।',
    signin: 'আবার সাইন ইন করুন।', stage2: 'স্টেজ', karigar2: 'কারিগর',
    problem: 'সমস্যা?', holdQty: 'সমস্যাযুক্ত', itype: 'কী সমস্যা', note: 'নোট (দরকার হলে)', held: 'আটকে রাখা', newCol: '+ নতুন রং', addPart: '+ পার্ট', colour: 'রং', unit: 'ইউনিট', pieces: 'পিস', remove: 'সরান', newColNote: 'কোনো রঙের নতুন পিস (নতুন লট)। শুধু নম্বর লিখুন।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// "Use fabric from design" picker — filtered by the typed search (ffq) so a long design list is easy to narrow.
const ffSelect = (i, x, dsAll, q) => { const qq = String(q || '').trim().toLowerCase();
  const list = (dsAll || []).filter((d) => ENG.nameKey(d) !== ENG.nameKey(x.design) && (!qq || String(d).toLowerCase().includes(qq) || d === x.fabricFrom));
  return `<select data-ff="${i}" style="width:100%"><option value="">${G('same')} (${esc(x.design)})</option>${list.map((d) => `<option value="${esc(d)}" ${d === x.fabricFrom ? 'selected' : ''}>${esc(d)}</option>`).join('')}</select>`; };
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
// names in normal case on screen (T1: no CAPS), the saved value stays exactly as in the list; codes (slip types) shown as typed
const opt = (list, v, raw) => `<option value="">${L('pick')}</option>` + (v && !list.includes(v) ? [v].concat(list) : list).map((x) => `<option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(raw ? x : fmtName(x))}</option>`).join('');

/** what this design has at this stage: rows to fill (colour · part · ready / with the karigar) */
let _all = { d: null, t: '', v: null };
const allOf = (d, today) => { if (_all.d !== d || _all.t !== today) _all = { d, t: today, v: computeAll(d, today) }; return _all.v; };
const r3 = (v) => Math.round(v * 1000) / 1000;
const lotPend = (ch, karigar) => { const m = new Map(); ch.forEach((c) => m.set(c.no, r3((m.get(c.no) || 0) + ENG.kPend(c.K, karigar)))); return [...m].map(([no, q]) => ({ no, q })); };
/** how a received number falls on the lots (oldest first; what is over goes on the last lot, as the save does) → [{ no, q, extra }] */
export function splitOf(split, qty) { let left = Math.max(0, Number(qty) || 0); const out = [];
  (split || []).forEach((l) => { const q = Math.min(left, l.q); if (q > 0) { out.push({ no: l.no, q: r3(q), extra: 0 }); left = r3(left - q); } });
  if (left > 0 && (split || []).length) { const last = split[split.length - 1], hit = out.find((o) => o.no === last.no); if (hit) hit.extra = left; else out.push({ no: last.no, q: 0, extra: left }); }
  return out; }
const splitTxt = (split, qty) => splitOf(split, qty).map((o) => `${L('lotNo')} ${shortLot(o.no)}: ${r3(o.q + o.extra)}${o.extra ? ` (+${o.extra})` : ''}`).join(' · ');
export function slipRows(d, design, stage, type, karigar, today) {
  if (!design || !stage) return [];
  const all = allOf(d, today), SI = {};
  const lineOf = {}; (d.lines || []).forEach((l) => { lineOf[l.id] = l; });
  const lotOf = {}; all.forEach((b) => b.cols.forEach((c) => { lotOf[b.job.no + '|' + c.id] = c.lot || 0; }));
  (d.stages || []).forEach((s) => { SI[s.stage] = { name: s.stage, order: Number(s.sort) || 0, mode: s.mode || 'Part-wise' }; });
  const k = ENG.nameKey(design);
  const lots = all.filter((b) => ENG.nameKey(b.job.design) === k && !['Completed', 'Force Closed', 'Cancelled'].includes(b.job.status))
    .sort((a, b) => (a.job.date < b.job.date ? -1 : a.job.date > b.job.date ? 1 : a.job.no < b.job.no ? -1 : 1));
  const st = Object.keys(SI).find((s) => s.toLowerCase() === String(stage).toLowerCase()) || stage;
  // per line (rulebook): lot no · lot size · given before · to give (Give) or with the karigar (Receive)
  return ENG.slipUnits(lots, st, type, SI).map((u) => {
    const ch = type === 'I' ? u.chunks : u.chunks.filter((c) => ENG.kPend(c.K, karigar) > 0);
    return { colour: u.colour, part: u.part, uom: u.uom, sets: !!u.sets,
      have: r3(u.chunks.reduce((a, c) => a + (type === 'I' ? c.ready : ENG.kPend(c.K, karigar)), 0)),
      lots: [...new Set(ch.map((c) => c.no))], lot: r3([...new Set(ch.map((c) => c.no + '|' + c.cid))].reduce((a, k) => a + (lotOf[k] || 0), 0)),
      given: r3(ch.reduce((a, c) => a + ((!c.lid && c.Ip !== undefined ? c.Ip : c.I) || 0), 0)),   // full-pieces row: full pieces only (T1 03:10)
      // Google Give parity (Ankit 09:35): the lot's need for this part here, and whether this is the part's first stage (Available = PO fabric)
      need: r3(ch.reduce((a, c) => a + (c.need || 0), 0)), fabric: u.fabric || '',
      first: !!u.part && ch.some((c) => { const l = lineOf[c.lid]; return l && ENG.sortStages(SI, l.route)[0] === st; }),
      from: (ch.map((c) => (lineOf[c.lid] || {}).from).find(Boolean)) || '',
      // job card centre (19 Dec): what this karigar holds in each lot, oldest lot first — a Receive fills the lots in this order
      split: type === 'R' ? lotPend(ch, karigar) : [] };
  }).filter((r) => type === 'I' || r.have > 0);
}


/** Job card rule (Ankit 10 Dec): giving a design to a job while its goods at an EARLIER job are still shown with a karigar
 *  (the receive there was skipped) leaves a lot looking like it is in two places. We only warn — with one tap to receive first.
 *  → [{ stage, karigar, q, uom }] of what is still out at earlier jobs of this design's open lots (pure) */
export function prevOut(d, design, stage, today) {
  if (!design || !stage) return [];
  const k = ENG.nameKey(design), lots = allOf(d, today).filter((b) => ENG.nameKey(b.job.design) === k && !['Completed', 'Force Closed', 'Cancelled'].includes(b.job.status));
  const by = {};
  lots.forEach((b) => { const ord = (b.job.stages || []).map((s) => String(s).toLowerCase()), at = ord.indexOf(String(stage).toLowerCase()); if (at < 1) return;
    dueList([b], today).forEach((r) => { const i = ord.indexOf(String(r.stage).toLowerCase()); if (i < 0 || i >= at) return;
      const key = r.stage + '|' + ENG.nameKey(r.karigar) + '|' + r.uom, o = (by[key] = by[key] || { stage: r.stage, karigar: r.karigar, q: 0, uom: r.uom, _c: {} });
      o._c[b.job.no + '|' + r.cid] = Math.max(o._c[b.job.no + '|' + r.cid] || 0, r.pending); }); });
  return Object.values(by).map((o) => ({ stage: o.stage, karigar: o.karigar, uom: o.uom, q: r3(Object.values(o._c).reduce((a, v) => a + v, 0)) })).filter((o) => o.q > 0);
}
const PVW = { en: { still: 'still shown with', at: 'at', notRecv: 'Not received there yet.', recv: 'Receive first' }, hi: { still: 'अभी भी इनके पास दिख रहा है —', at: '·', notRecv: 'वहाँ से अभी प्राप्त नहीं हुआ।', recv: 'पहले प्राप्त करें' },
  bn: { still: 'এখনও এঁর কাছে দেখাচ্ছে —', at: '·', notRecv: 'ওখান থেকে এখনও গ্রহণ হয়নি।', recv: 'আগে গ্রহণ করুন' } };
const prevWarnHtml = (i, x) => { const w = PVW[lang()] || PVW.en, list = prevOut(data, x.design, S.stage, S.date || todayIST()).slice(0, 3);
  return list.map((o) => `<div class="gs-amb" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="flex:1">⚠ <b>${esc(fmtQty(o.q, String(o.uom || 'PCS').toLowerCase()))}</b> ${w.still} <b>${esc(fmtName(o.karigar))}</b> ${w.at} <b>${esc(stageName(o.stage))}</b>. ${w.notRecv}</span>
    <button type="button" class="chip" data-prx="${esc(JSON.stringify([o.stage, o.karigar, x.design]))}" style="min-height:40px">${w.recv}</button></div>`).join(''); };

/** Which designs (and karigars) make sense on this slip, worked out once per stage / type / karigar.
 *  Take back: only designs this karigar still holds at this stage; only karigars holding something here.
 *  Give: designs with goods ready for this stage first; every other design after them (a new lot can start anywhere). */
let _cand = { key: '', designs: [], kgs: [] };
function candidates(d, stage, type, karigar, today) {
  const key = [stage, type, karigar, today, (d.ver || '')].join('|');
  if (_cand.key === key) return _cand;
  const out = { key, designs: [], kgs: [] };
  if (stage) {
    const all = allOf(d, today), SI = {};
    (d.stages || []).forEach((s) => { SI[s.stage] = { name: s.stage, order: Number(s.sort) || 0, mode: s.mode || 'Part-wise' }; });
    const st = Object.keys(SI).find((s) => s.toLowerCase() === String(stage).toLowerCase()) || stage;
    const byD = {};
    all.filter((b) => !['Completed', 'Force Closed', 'Cancelled'].includes(b.job.status)).forEach((b) => {
      const k = ENG.nameKey(b.job.design); (byD[k] = byD[k] || { name: b.job.design, lots: [] }).lots.push(b); });
    const kg = new Set();
    Object.values(byD).forEach((g) => {
      const units = ENG.slipUnits(g.lots, st, type, SI);
      if (type === 'I') { if (units.some((u) => u.chunks.some((c) => c.ready > 0))) out.designs.push(g.name); return; }
      units.forEach((u) => u.chunks.forEach((c) => Object.keys(c.K || {}).forEach((n) => { if (ENG.kPend(c.K, n) > 0) kg.add(n); })));
      if (karigar ? units.some((u) => u.chunks.some((c) => ENG.kPend(c.K, karigar) > 0)) : units.length) out.designs.push(g.name);
    });
    out.kgs = [...kg].sort();
    out.designs.sort((a, b) => String(a).localeCompare(String(b), undefined, { numeric: true }));
  }
  return (_cand = out);
}
const cleanList = (a) => (a || []).filter((x) => /[0-9A-Za-z]/.test(x) && !/^['\-–]/.test(x));
const optG = (first, rest, v, head2) => `<option value="">${L('pick')}</option>` + (v && !first.includes(v) && !rest.includes(v) ? `<option value="${esc(v)}" selected>${esc(fmtName(v))}</option>` : '') + first.map((x) => `<option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(fmtName(x))}</option>`).join('')
  + (rest.length ? `<optgroup label="${esc(head2)}">${rest.map((x) => `<option value="${esc(x)}" ${x === v ? 'selected' : ''}>${esc(fmtName(x))}</option>`).join('')}</optgroup>` : '');

const UOMS = ['PCS', 'MTR', 'SETS'];
/** Give: new pieces of a colour that has no open lot here yet (live Give screen "new lot" rows): pick the colour, the usual parts
 *  of this design come by themselves (each with its unit), type only numbers; "+ Part" adds another part from the list. */
/** design first (19 Dec): fabric on hand for the fabric check — the design's PO lines of the colours typed + common stock. Not known → null. */
const dfAvail = (x) => (fabric) => { if (!(x.nw || []).some((n) => n.colour)) return null;
  const fab = fabOf(x.fabricFrom || x.design, draw); if (!fab || fab.ok === false) return null;
  const k = ENG.nameKey(fabric), cs = new Set((x.nw || []).map((n) => ENG.nameKey(n.colour || '')));
  const m = (fab.lines || []).filter((l) => ENG.nameKey(l.fabric) === k && cs.has(ENG.nameKey(l.colour))).concat((fab.common || []).filter((l) => ENG.nameKey(l.fabric) === k));
  return m.length ? r3(m.reduce((a, l) => a + (Number(l.avail) || 0), 0)) : null; };
/** design first (19 Dec): planned sizes ticked on the slip are saved AFTER the give is saved, through the existing planned-sizes door
 *  (manager and up, never in practice). One call per new colour-lot; a failure is silent — the sizes can still be set on the job card. */
function dfPlanSave(designs, r) {
  if (S.type !== 'I' || !canOld() || data.test) return;
  const lines = (r && r.slip && r.slip.lines) || [];
  designs.forEach((x) => { if (!x.planOn || x.sample || !x.design) return;
    const br = briefNow(x.design);
    dfPlan(x, allOf(data, S.date), br && br.sales ? br.sales : null, planOf).forEach((p) => {
      const l = lines.find((y) => !y.sample && !y.alter && y.lot && ENG.nameKey(ENG.tidyDesign(y.design || '')) === ENG.nameKey(ENG.tidyDesign(x.design)) && ENG.nameKey(y.colour) === ENG.nameKey(p.colour));
      if (!l || /^TEST-/i.test(String(l.lot)) || planOf(l.lot, p.colour)) return;   // a lot that already has a plan is never overwritten from here
      saveOnce('ruh_prod_plan_set', { p: { job: l.lot, colour: p.colour, sizes: p.sizes } }).catch(() => { }); }); });
}
/** rows a new colour starts with at this stage (the same as picking the colour from the list) */
const startRows = (x) => (stageCountsParts(data, S.stage) ? partsFor(data, x.design, S.stage).map((p) => ({ part: p.part, uom: p.uom, qty: '' })) : [{ part: '', uom: 'PCS', qty: '' }]);
function newBlock(i, x, rows, names) {
  if (S.type !== 'I' || !x.design || !S.stage) return '';
  const used = new Set(rows.map((r) => ENG.nameKey(r.colour))), byParts = stageCountsParts(data, S.stage);
  const nw = x.nw || [];
  // Ankit 3 Dec 08:10: a colour can be picked any number of times for the same design + lot (e.g. given in 2 parts) — no 'already used' exclusion
  // Ankit 29 Dec 2026: every colour of the Purchase colour list can be picked here too (not only colours Production has used); this design's PO colours come first
  const cols0 = names['Colour'] || [], seenC = new Set(cols0.map((c) => ENG.nameKey(c)));
  const cols = cols0.concat(poColours(draw).filter((c) => !seenC.has(ENG.nameKey(c)) && seenC.add(ENG.nameKey(c)))).sort();
  // P6 (Google Give): whose fabric this lot uses — this design (default) or another design's PO — and what each PO still has
  const src = x.fabricFrom || x.design, fab = nw.length ? fabOf(src, draw) : null, fl = FLAGS[lang()] || FLAGS.en, why = WHY[lang()] || WHY.en;
  return `${nw.length && fab && !(fab.lines || []).length ? `<small class="muted">${esc(G('noPo').replace('{d}', src))}</small>` : ''}
    ${nw.map((n, j) => {
    const poC = [...new Set(((fab && fab.lines) || []).map((l) => String(l.colour || '').trim().toUpperCase()).filter(Boolean))], poK = new Set(poC.map((c) => ENG.nameKey(c)));
    const list = poC.concat(cols.filter((c) => !poK.has(ENG.nameKey(c))));
    const have = new Set((n.rows || []).map((r) => ENG.nameKey(r.part)));
    const ck = ENG.nameKey(n.colour || ''), exp = n.colour ? poLot(fab, n.colour) : 0, act = Number(n.lot) || 0, cl = x.colLots[ck] || {};
    // a repeat line of a colour (already on the lot, or picked again above) never changes that colour's expected lot
    if (n.colour && !used.has(ck) && nw.findIndex((m) => ENG.nameKey(m.colour || '') === ck) === j) x.colLots[ck] = { ...cl, colour: n.colour, po: exp ? String(exp) : cl.po || '', exp: act ? String(act) : cl.exp || '' };
    const poRows = n.colour ? ((fab && fab.lines) || []).filter((l) => ENG.nameKey(l.colour) === ck && !have.has(ENG.nameKey(l.fabric))) : [];
    const comRows = n.colour ? ((fab && fab.common) || []).filter((l) => !have.has(ENG.nameKey(l.fabric))) : [];
    // 2 Jan 2027 ("SKC final" mock, item 8): "+ Add product" opens the product list at once, this design's products first. Where a stage has
    // no list to pick from (it counts pieces and no fabric is on a PO), it opens one blank line as before.
    if (n.addTo && !(n.rows || []).length && !((byParts && (names['Part'] || []).length) || poRows.length || comRows.length)) n.rows = [{ part: '', uom: 'MTR', qty: '' }];
    return `<div data-ncb="${i}|${j}" style="display:grid;gap:0;border:1px solid var(--edge,#DCD9CA);border-radius:14px;overflow:hidden;background:#fff">
      <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:10px;background:var(--ivory,#F6F2E8)"><span style="flex:1 1 120px;min-width:0;display:grid;gap:2px"><select style="width:100%;font-weight:600" data-ncs="${i}|${j}" ${n.addTo ? 'disabled' : ''}>${opt(list, n.colour)}</select>
          ${n.colour ? `<small class="muted" style="padding-left:4px">${(n.rows || []).length} ${P('prod')}${exp ? ` · ${G('expLot')} ${exp}` : ''}</small>` : ''}</span>
        ${n.colour && !n.addTo ? `<label style="display:grid;gap:2px;flex:none"><small style="font-size:11px;color:var(--mute,#56645F)">${G('actLot')}</small><input inputmode="numeric" data-nl="${i}|${j}" value="${esc(n.lot || '')}" style="width:72px;min-height:34px;height:34px;text-align:right"></label>` : ''}
        ${n.colour && (n.rows || []).length && !isSkc() ? `<button type="button" class="chip" data-ncp="${i}|${j}" style="flex:none">${({ en: 'Copy to another colour', hi: 'दूसरे रंग में कॉपी', bn: 'অন্য রঙে কপি' })[lang()] || 'Copy to another colour'}</button>` : ''}${xBtn(`data-nx="${i}|${j}"`, `nx|${i}|${j}`)}</div>
      ${dfColourNote(i, j, x, n, allOf(data, S.date))}${n.colour && exp && act && exp !== act ? `<div class="gs-amb" style="margin:8px 10px 0">${act > exp ? '+' : '−'}${Math.abs(act - exp)} · ${G('why')}
        <select data-lw="${i}|${esc(n.colour)}"><option value="">${L('pick')}</option>${WHY.en.map((w, q) => `<option value="${esc(w)}" ${cl.why === w ? 'selected' : ''}>${esc(why[q])}</option>`).join('')}</select></div>` : ''}
      ${n.colour && n.lotWas && String(n.lotWas) !== String(n.lot || '') ? `<div class="gs-amb" style="margin:8px 10px 0;display:block">${esc(lw('lot').replace('{a}', n.lotWas).replace('{b}', n.lot || ''))}</div>` : ''}
      ${n.colour ? (n.rows || []).map((r, k) => { const id = `${i}|${j}|${k}`, av = poAvail(fab, n.colour, r.fabric || r.part), tg = newTg(n, r), q = Number(r.qty) || 0;
        return `<div data-nrow="${id}" style="display:grid;gap:6px;border-top:1px solid var(--tint,#F1EDE2);padding:10px"><div style="display:flex;gap:8px;align-items:center">
        <span style="flex:none;width:22px;height:22px;border-radius:50%;background:var(--maroon-soft,#E6EFE9);color:var(--maroon,#0F3B33);font-size:12px;font-weight:700;display:flex;align-items:center;justify-content:center">${k + 1}</span>
        <span style="flex:1;min-width:0;overflow-wrap:anywhere"><b>${r.part ? esc(fmtName(r.part)) : L('pieces')}</b>${r.fabric && ENG.nameKey(r.fabric) !== ENG.nameKey(r.part) ? ` <small class="muted">${esc(r.fabric)}</small>` : ''}</span>
        ${r.part ? `<select style="width:auto;min-height:30px;padding:2px 8px;border-radius:999px;font-size:13px" data-nu="${id}">${UOMS.map((u) => `<option ${u === r.uom ? 'selected' : ''}>${u}</option>`).join('')}</select>` : ''}${xBtn(`data-nrx="${id}"`, 'nrx|' + id)}</div>
        ${cells4([[G('avl'), `<b>${av == null ? '–' : av}</b>`], [G('tg'), `<input inputmode="decimal" data-ntg="${id}" value="${tg || ''}">`], [G('gnow'), bkBox(`<input inputmode="decimal" data-nq="${id}" value="${esc(r.bkr || r.qty || '')}">`, 'n' + id)], [G('due'), dueHtml(`data-nd="${id}"`, tg ? r3(tg - q) : '–')]])}${bkHint('n' + id, r.bkr || '', r.uom)}<div data-nwas="${id}">${wasHtml(r)}</div>
        <div data-nfx="${id}" style="display:${tg && q > tg ? 'flex' : 'none'};gap:8px;align-items:center;background:var(--red-soft,#F8E6E3);border-radius:8px;padding:6px 8px"><b style="color:var(--red)">+<span>${r3(q - tg)}</span> ${L('over')}</b>
          <select style="flex:1" data-nfl="${id}"><option value="">${L('whyExtra')}</option>${FLAGS.en.map((w, q2) => `<option value="${esc(w)}" ${r.flag === w ? 'selected' : ''}>${esc(fl[q2])}</option>`).join('')}</select></div>
        <div class="gs-amb" data-nam="${id}" data-av="${av == null ? '' : av}" style="display:${!(tg && q > tg) && av != null && q > 0 && q > av ? 'block' : 'none'}">⚠ ${G('short')}</div>${gapTag(fab, n.colour, r.fabric || r.part, r.uom)}
        ${noteHtml('data-nnote', id, r.note, r.noteOpen)}</div>`; }).join('') : ''}
      ${(() => { if (!n.colour) return '';   // Ankit 2 Dec 19:49: ONE searchable list — Part + PO fabric + From common stock — one search box filters all of it
        const wc = (raw, disp) => { const c = codeOf(raw); return c ? `${c} · ${disp}` : disp; };   // Ankit 14 Dec: show the item code before the fabric/item name, so typing the code also finds it (the search matches the shown text)
        const it = (byParts ? (names['Part'] || []).filter((p) => !have.has(ENG.nameKey(p))).map((p) => ['P', p, wc(p, fmtName(p)), L('fsPart')]) : [])
          .concat(poRows.map((l) => ['F', `${l.fabric}|${l.uom}`, `${wc(l.fabric, l.fabric)} · ${l.po} · ${G('avl')} ${l.avail} ${l.uom}`, L('fsPo'), l.po || '']))
          .concat(comRows.map((l) => ['F', `${l.fabric}|${l.uom}`, `${wc(l.fabric, l.fabric)} · ${G('avl')} ${l.avail} ${l.uom}`, L('fsCom'), 'COMMON']));
        const inD = new Set(rows.map((r) => ENG.nameKey(r.part || '')).filter(Boolean)), isIn = (e) => inD.has(ENG.nameKey(String(e[1]).split('|')[0]));
        if (n.addTo) { it.forEach((e) => { if (isIn(e)) { e[3] = NEAT('inD'); e[5] = 1; } }); it.sort((a, b) => (b[5] || 0) - (a[5] || 0)); }   // this design's products first (the sort keeps the rest in their order)
        const openNow = n.addTo && !(n.rows || []).length;
        // Ankit 3 Dec 11:07: no list of suggestions on the screen — it opens only when something is typed, or the arrow is tapped
        // mock approved 3 Dec 18:32: one clear dashed button "+ Add product to <colour>"; a tap opens the search box with the full list under it
        return it.length ? `<div class="fs-box" style="padding:10px;border-top:1px solid var(--tint,#F1EDE2)"><button type="button" data-fst="${i}|${j}" style="width:100%;min-height:40px;border:1px dashed var(--gold,#A5803F);border-radius:10px;background:#fff;color:var(--maroon,#0F3B33);font-weight:600">+ ${P('addP')} ${esc(fmtName(n.colour))}</button>
          <input class="ds-q" data-fsq="${i}|${j}" placeholder="${esc(L('fsFind'))}" autocomplete="off" style="width:100%;margin-top:6px" ${openNow ? '' : 'hidden'}>
          <div class="fs-list" data-fsl="${i}|${j}" ${openNow ? '' : 'hidden'}>${it.map(([k, v, t, w, src, ind]) => `<button type="button" class="fs-it" data-fsp="${i}|${j}|${k}|${esc(v)}"${src ? ` data-fpo="${esc(src)}"` : ''}${ind ? ' data-ind' : ''}><span>${esc(t)}</span><small>${esc(w)}</small></button>`).join('')}</div></div>` : ''; })()}
      <div style="padding:0 10px 8px">${howTo(esc(L('newColNote')))}</div>
    </div>`; }).join('')}
    ${isSkc() && !x.sample ? `<small class="muted keepcase" data-need-bkc>${esc(NEAT('needBkc'))}</small>` : cols.length > nw.length ? `<button class="chip" style="justify-self:start" data-nc="${i}">${L('newCol')}</button>` : ''}`;
}
/** T1 P22 (Google Receive "Old goods"): goods given before this app, coming back now — Manager and above, Receive only.
 *  The live code (old rows) books them against the lot; staff pick colour (and part where the stage counts parts) and type the number. */
const canOld = () => ['Manager', 'Admin', 'Super Admin'].includes((me && me.level) || '');
function oldBlock(i, x, names) {
  if (x.sample || !x.design || !S.stage || !canOld() || (S.type !== 'R' && S.type !== 'I')) return '';   // Ankit 15 Dec: old stock can now also be GIVEN out (type I), not only received
  const byParts = stageCountsParts(data, S.stage), old = x.old || [];
  return `${old.map((o, j) => { const id = `${i}|${j}`;
    return `<div style="display:grid;gap:6px;background:var(--ivory,#F6F2E8);border-radius:8px;padding:8px"><b>${S.type === 'I' ? G('oldTg') : G('oldT')}</b>
      <div style="display:flex;gap:8px;align-items:center"><select style="flex:1" data-olc="${id}">${opt(names['Colour'] || [], o.colour)}</select><button class="chip" data-olx="${id}">${L('remove')}</button></div>
      ${byParts ? `<div style="display:flex;gap:8px"><select style="flex:1" data-olp="${id}">${opt(names['Part'] || [], o.part)}</select>
        <select style="width:84px" data-olu="${id}">${UOMS.map((u) => `<option ${u === (o.uom || 'PCS') ? 'selected' : ''}>${u}</option>`).join('')}</select></div>` : ''}
      ${cells([[S.type === 'I' ? G('gnow') : G('recNow'), `<input inputmode="decimal" data-olq="${id}" value="${esc(o.qty || '')}">`], ['', ''], ['', '']])}</div>`; }).join('')}
    <button type="button" class="gs-lnk" style="justify-self:start" data-ola="${i}">${S.type === 'I' ? G('oldAddg') : G('oldAdd')}</button>`;
}
/** "To give" of a new-lot row: the actual lot for pieces; typed fabric rows have none (Google: lot × pieces per part) */
// To give for a new line (Ankit 3 Dec 10:55): what staff typed in "To give" wins; else the colour's Actual lot (pieces only).
// Typing in To give fills Given now, and typing in Given now fills To give — until the other box is changed by hand.
// r.tgOff: staff wiped the To give box by hand — the Actual lot no longer fills it; what is typed in Given now does (Ankit 3 Dec 13:43)
const newTg = (n, r) => (Number(r.tg) > 0 ? Number(r.tg) : !r.tgOff && (r.uom || 'PCS') === 'PCS' && Number(n.lot) > 0 ? Number(n.lot) : 0);
// Give numbers (mock approved 3 Dec 11:10): Available · To give · Given now · Due on ONE line, same height, Given now the widest
// Ankit 29 Dec 2026: when the Actual lot of a colour is changed (116 -> 120), every To give of that colour is re-worked in the same ratio, full decimals kept.
// A To give that staff change by hand AFTER that is theirs: a later lot change does not touch it. Every number stays editable.
const LOTW = { en: { was: 'was', mine: 'edited by you', lot: 'Lot {a} → {b}. To give re-worked. Tap a number to change.' },
  hi: { was: 'पहले', mine: 'आपने बदला', lot: 'लॉट {a} → {b}। देना है बदला। बदलने को नंबर दबाएँ।' },
  bn: { was: 'আগে', mine: 'আপনি বদলেছেন', lot: 'লট {a} → {b}। দিতে হবে বদলেছে। বদলাতে নম্বরে চাপুন।' } };
const lw = (k) => (LOTW[lang()] || LOTW.en)[k];
const wasHtml = (r) => (r.tgWas == null ? '' : r.tgHand ? `<span class="chip" style="font-size:11px">${lw('mine')}</span>` : `<small class="muted">${lw('was')} ${esc(r.tgWas)}</small>`);
// colours of the Purchase colour list (asked once; the screen is drawn again when they arrive)
let PO_COLS = null, PO_ASK = false;
function poColours(redraw) {
  if (!PO_ASK) { PO_ASK = true; rpc('ruh_po_colour_codes').then((x) => { PO_COLS = x && x.codes ? Object.keys(x.codes).map((c) => String(c).trim().toUpperCase()).filter(Boolean) : []; if (PO_COLS.length && typeof redraw === 'function' && !(document.activeElement && document.activeElement.matches('input,textarea,select'))) redraw(); }).catch(() => { PO_COLS = []; }); }
  return PO_COLS || [];
}
const cells4 = (list) => `<div class="gs-1l">${list.map(([l, h]) => `<span><small>${esc(l)}</small>${h}</span>`).join('')}</div>`;
const dueHtml = (attr, v) => `<b ${attr} style="${Number(v) < 0 ? 'color:var(--red)' : ''}">${v}</b>`;

// Sizes at Stitch receive (Ruh size chart M–5XL); the pieces box becomes the sum of the sizes
const SIZES = ['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
// reason for giving more than "to give" (red flag, rulebook: reason chip needed; saved in Movements "Flag")
const FLAGS = { en: ['Extra cutting', 'Rework', 'Changed by Ankit', 'Other'], hi: ['ज़्यादा कटिंग', 'दोबारा काम', 'अंकित ने बदला', 'और कुछ'], bn: ['বেশি কাটিং', 'আবার কাজ', 'অঙ্কিত বদলেছেন', 'অন্য কিছু'] };
const shortLot = (no) => String(lotNoOf(no) || String(no || '').split('/').pop());   // 10 Dec: the lot number of the new job card number (JC/5126/2 → 2)
const lotsText = (a) => a.slice(0, 3).map(shortLot).join(', ') + (a.length > 3 ? ` +${a.length - 3}` : '');
const onlyHas = (n, u) => L('onlyHas').replace('{n}', u ? fmtQty(n, u) : String(n)).replace('{k}', fmtName(S.karigar || ''));
/** audit #10: the server may send the design number back tidied (case, spaces) — it is still the same design */
const sameDz = (a, b) => String(a ?? '').trim().toUpperCase().replace(/\s+/g, ' ') === String(b ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
const minusIn = () => S.designs.some((x) => [x.qty, x.bkr, x.rq].some((o) => Object.values(o || {}).some((v) => /-/.test(String(v))))   /* audit #9: a minus inside lumps (30 + -5) too */ || Object.values(x.hold || {}).some((h) => /-/.test(String((h || {}).qty || '')))
  || (x.nw || []).some((n) => (n.rows || []).some((r) => /-/.test(String(r.qty || '') + String(r.bkr || '')))) || (x.old || []).some((o) => /-/.test(String(o.qty || ''))));
const overReceive = () => S.type === 'R' ? S.designs.flatMap((x) => x.sample ? [] : Object.keys(x.qty).filter((k) => Number(x.qty[k]) > ((x.tg || {})[k] ?? Infinity)).map((k) => x.tg[k])) : [];
const balOf = (have, v) => r3(Math.max(0, have - (Number(v) || 0)));
/** Receive in pieces when metres went out (Ankit 3 Dec 13:55, mock approved 13:59). A part line given in metres (fabric) can come back as
 *  pieces (Hand Emb) or as metres (Dye). The switch on the line opens on the stage's usual unit and remembers the last choice per stage.
 *  The entry is still saved in the line's own unit — pieces are turned into metres by the lot's own ratio (lot pieces : metres needed), and
 *  "all his pieces" is exactly "all his metres" — so every balance keeps working. The pieces counted go with the entry (altQty / altUom). */
const RW = { en: { given: 'Given', lot: 'lot', lotPcs: 'Lot pieces?' }, hi: { given: 'दिया', lot: 'लॉट', lotPcs: 'लॉट के पीस?' }, bn: { given: 'দেওয়া', lot: 'লট', lotPcs: 'লটের পিস?' } };
const RL = (k) => (RW[lang()] || RW.en)[k];
const RU_KEY = (stage) => 'ruh.prod.ru.' + ENG.nameKey(stage || '');
export const metreStage = (stage) => { try { const v = localStorage.getItem(RU_KEY(stage)); if (v) return v === 'NAT'; } catch { /* private mode */ } return /dye|print|wash/i.test(String(stage || '')); };
export function recvAlt(x, key, r, stage = S && S.stage, type = S && S.type) {
  if (type !== 'R' || x.sample || !r.part || String(r.uom || 'PCS').toUpperCase() === 'PCS') return null;
  x.ru = x.ru || {}; if (!x.ru[key]) x.ru[key] = metreStage(stage) ? 'NAT' : 'PCS';
  const lot = Number(r.lot) || Number((x.rl || {})[key]) || 0, base = Number(r.need) || Number(r.given) || 0;
  return { pcs: x.ru[key] === 'PCS', lot, base, have: r.have, havePcs: lot > 0 && base > 0 ? Math.round(r.have * lot / base) : 0, ask: !(Number(r.lot) > 0) };
}
export const pcsToNat = (a, pcs) => (!(a.lot > 0 && a.base > 0) || !(pcs > 0) ? 0 : pcs === a.havePcs ? a.have : r3(pcs * a.base / a.lot));
/** one colour / part line: numbers of the lot, the box, balance; on Give a reason when more than "to give"; at Stitch receive the sizes */
function lineHtml(i, x, r) {
  const key = r.colour + '|' + r.part, k = `${i}|${esc(key)}`, v = x.qty[key] || '', u = esc(unitText(r.uom));
  x.tg = x.tg || {}; x.tg[key] = r.have;
  const give = S.type === 'I' && !x.sample, fl = FLAGS[lang()] || FLAGS.en, sz = (x.sz || {})[key] || {};
  // Google Give parity (Ankit 09:35): Available (ready here; at a part's first stage the PO fabric left) · To give (the lot's need
  // minus what was given) · Given now (the only box) · Due = To give − Given now. Red when more than To give (reason needed), amber when more than Available.
  const fab = give && r.first ? fabOf(r.from || x.design, draw) : null, pa = fab ? poAvail(fab, r.colour, r.fabric) : null;
  const av = pa != null ? pa : r.have, left = r.need > 0 ? r3(Math.max(0, r.need - r.given)) : null;
  x.left = x.left || {}; x.left[key] = left; x.av = x.av || {}; x.av[key] = av;
  // display-only (Ankit 17 Dec): keep this line's lot context so the printed slip can show To give (target) · Given before · Lot size. Never used for any stock/pay math.
  x.split = x.split || {}; x.split[key] = r.split || [];
  x.need = x.need || {}; x.need[key] = r.need; x.gaveB = x.gaveB || {}; x.gaveB[key] = r.given; x.lotSz = x.lotSz || {}; x.lotSz[key] = r.lot;
  const over = give && left != null && Number(v) > left ? r3(Number(v) - left) : 0, amber = give && !over && Number(v) > 0 && Number(v) > av;
  const bkRaw = (x.bkr || {})[key] || '';
  const ra = recvAlt(x, key, r); x.ra = x.ra || {}; x.ra[key] = ra; const pm = !!(ra && ra.pcs), pcsNow = pm ? Number(bkRead((x.rq || {})[key] || '').qty) || 0 : 0;
  const box = bkBox(`<input inputmode="decimal" style="width:100%" data-q="${k}" value="${esc(pm ? (x.rq || {})[key] || '' : bkRaw || v)}" ${Object.keys(sz).some((z) => Number(sz[z]) > 0) ? 'readonly' : ''}>`, k);
  const use = give ? av : r.have;
  return `<div style="display:grid;gap:6px;border-top:1px solid var(--sand);padding-top:6px">
    ${give ? '' : `<div><b>${esc(fmtName(r.colour))}</b>${r.part ? ' · ' + esc(fmtName(r.part)) : ''} <small class="muted">${r.lots.length ? `${L('lotNo')} ${esc(lotsText(r.lots))}${r.lot ? ` (${r.lot})` : ''} · ` : ''}${u}</small></div>`}
    ${give ? `<div class="gs-1l" data-row3 style="grid-template-columns:minmax(0,1.5fr) minmax(0,.7fr) minmax(0,1.7fr)">
        <span><b style="min-height:0;font-size:15px;overflow-wrap:anywhere;line-height:1.25">${r.part ? esc(fmtName(r.part)) : L('pieces')}</b><small>${u}${left != null && av < left ? ` · ${G('ready')} ${av}` : ''}</small></span>
        <span><small>${G('due')}</small>${dueHtml(`data-bl="${k}"`, left == null ? '–' : r3(left - (Number(v) || 0)))}</span>
        <span><small>${G('gnow')}</small>${box}</span></div>`
      : S.type === 'R' && !x.sample ? (ra ? `<div data-rub="${k}" style="display:flex;justify-content:space-between;gap:8px;align-items:center;flex-wrap:wrap"><small class="muted">${RL('given')} ${r.given} ${u}${ra.lot ? ` · ${RL('lot')} ${ra.lot} ${esc(unitText('PCS'))}` : ''}</small>
          <span style="display:inline-flex;border:1px solid var(--sand,#DCD9CA);border-radius:999px;overflow:hidden;background:#fff">${[['PCS', unitText('PCS')], ['NAT', unitText(r.uom)]].map(([m, t]) => `<button type="button" data-ru="${k}|${m}" style="border:0;border-radius:0;min-height:30px;padding:2px 14px;font-size:13px;font-weight:600;${(ra.pcs ? 'PCS' : 'NAT') === m ? 'background:var(--maroon,#0F3B33);color:#fff' : 'background:#fff;color:inherit'}">${esc(t)}</button>`).join('')}</span></div>
          ${pm && ra.ask ? `<label style="display:flex;gap:8px;align-items:center"><small style="flex:1">${RL('lotPcs')}</small><input inputmode="numeric" data-rl="${k}" value="${esc((x.rl || {})[key] || '')}" style="width:96px;text-align:right"></label>` : ''}` : '')
        + cells([[G('withK'), `<b>${pm ? `${ra.havePcs || '–'} ${esc(unitText('PCS'))}` : r.have}</b>`], [G('recNow'), box], [G('still'), `<b data-bl="${k}">${pm ? (ra.havePcs ? Math.max(0, ra.havePcs - pcsNow) : '–') : balOf(r.have, v)}</b>`]])
      : cells([[S.type === 'I' ? G('avl') : G('withK'), `<b>${r.have}</b>`], [G('gnow'), box], ['', `<b data-bl="${k}"></b>`]])}${bkHint(k, pm ? (x.rq || {})[key] || '' : bkRaw, pm ? 'PCS' : r.uom)}
    ${noteHtml('data-lnote', k, (x.notes || {})[key], (x.noteOpen || {})[key])}
    ${use > 0 ? `<div style="display:flex;justify-content:flex-end"><button type="button" class="gs-lnk" data-ua="${k}|${use}">${G('useAll')} ${use}</button></div>` : ''}
    ${/* size breakup (M–5XL) moved OUT of the product line to a colour-group header — see sizeHeader(); same data-sz / data-szo / data-szx keys, so saving and live totals are unchanged */ ''}
    ${S.type === 'R' && !x.sample ? `<div data-rx="${k}" style="display:${Number(v) > r.have ? 'block' : 'none'};background:var(--red-soft,#F8E6E3);border-radius:8px;padding:6px 8px;color:var(--red)"><b>${esc(onlyHas(r.have, r.uom))}</b></div>` : ''}
    ${S.type === 'R' && !x.sample && (r.split || []).length > 1 ? `<small class="muted" data-lsp="${k}" style="display:${Number(v) > 0 ? 'block' : 'none'}">${esc(splitTxt(r.split, v))}</small>` : ''}
    ${give ? `<div data-fx="${k}" style="display:${over ? 'flex' : 'none'};gap:8px;align-items:center;background:var(--red-soft,#F8E6E3);border-radius:8px;padding:6px 8px"><b style="color:var(--red)">+<span>${over}</span> ${L('over')}</b>
      <select style="flex:1" data-fl="${k}"><option value="">${L('whyExtra')}</option>${FLAGS.en.map((w, j) => `<option value="${esc(w)}" ${(x.flag || {})[key] === w ? 'selected' : ''}>${esc(fl[j])}</option>`).join('')}</select></div>
      <div class="gs-amb" data-am="${k}" style="display:${amber ? 'block' : 'none'}">⚠ ${G('short')}</div>${gapTagRow(data, x.design, r, S.stage, fabOf, draw)}` : ''}
    ${holdBox(i, key, x, r)}</div>`;
}
/** Ankit 15 Dec: the M–5XL size breakup shows as an OPTIONAL header of the colour group (not inside the finished-piece product line, where it looked like a duplicate). Same data-sz / data-szo / data-szx keys and the same state, so saving, the readonly box and the live total are unchanged. */
function sizeHeader(i, x, r) {
  if (x.sample || r.part || !r.sets) return '';
  const key = r.colour + '|' + r.part, k = `${i}|${esc(key)}`, sz = (x.sz || {})[key] || {};
  const open = S.type === 'R' || (x.szo || {})[key] || Object.keys(sz).some((z) => Number(sz[z]) > 0);
  if (S.type === 'I' && !open) return `<button type="button" class="gs-lnk" style="justify-self:start" data-szo="${k}">${G('szSplit')} · ${esc(fmtName(r.colour))}</button>`;
  if (!open) return '';
  return `<div style="border:1px solid var(--sand);border-radius:12px;padding:8px;background:#fff;display:grid;gap:6px">
    <small class="muted"><b>${esc(fmtName(r.colour))}</b> — ${L('sizes')}</small>
    <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px">${SIZES.map((z, j) => `
      <span style="text-align:center"><small>${z}/${38 + 2 * j}</small><input inputmode="numeric" style="width:100%;padding:6px 2px;text-align:center" data-sz="${k}|${z}" value="${esc(sz[z] || '')}"></span>`).join('')}
      <small style="grid-column:1/6" class="muted">${G('szTot')}: <b data-szt="${k}">${SIZES.reduce((a, z) => a + (Number(sz[z]) || 0), 0)}</b> — ${G('szFill')}</small>
      <button type="button" class="gs-lnk" style="grid-column:6/8;justify-self:end" data-szx="${k}">${G('szRm')}</button></div></div>`;
}
/** T1 P7 (Google Give): lines with nothing ready to give are hidden (unless a number is typed) — "N lines are hidden … Show" */
const hideRow = (x, r) => S.type === 'I' && !x.sample && !x.showAll && !(r.have > 0) && !(Number(x.qty[r.colour + '|' + r.part]) > 0);
const shownRows = (x, rows) => rows.filter((r) => !hideRow(x, r));
const hiddenNote = (i, x, rows) => { const hid = rows.filter((r) => hideRow(x, r)), n = hid.length, full = n && hid.every((r) => r.need > 0 && r.given >= r.need);
  return n ? `<div data-hid="${full ? 'full' : 'wait'}" style="display:flex;gap:8px;align-items:center"><small class="muted" style="flex:1">${esc((full ? NEAT('full') : G('hidN')).replace('{n}', n))}</small><button type="button" class="gs-lnk" data-sha="${i}">${G('show')}</button></div>` : ''; };
/** rows grouped by colour, in order */
const colGroups = (rows) => { const m = new Map(); rows.forEach((r) => { const k = ENG.nameKey(r.colour); if (!m.has(k)) m.set(k, [r.colour, []]); m.get(k)[1].push(r); }); return [...m.values()]; };
/** P4 / P19: one tap fills every line with what is ready (Give) or with the karigar (Receive) */
const giveAllHtml = (i, rows) => rows.some((r) => r.have > 0) ? `<button type="button" class="chip" style="justify-self:start" data-ga="${i}">${S.type === 'I' ? G('giveAll') : G('allBack')}</button>` : '';
/** P9 / P23: the bottom bar total (all boxes of the slip, new lots too) */
const totalNow = () => r3(S.designs.reduce((a, x) => a + Object.values(x.qty || {}).reduce((b, v) => b + (Number(v) || 0), 0)
  + (x.nw || []).reduce((b, n) => b + (n.rows || []).reduce((c, r) => c + (Number(r.qty) || 0), 0), 0) + (x.old || []).reduce((b, o) => b + (Number(o.qty) || 0), 0), 0));
/** Receive: per stage, how many karigars have goods there; and where one karigar's goods are */
let _due = { d: null, t: '', v: [] };
const dueOf = (d, today) => { if (_due.d !== d || _due.t !== today) _due = { d, t: today, v: dueList(allOf(d, today), today) }; return _due.v; };
const kn = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
/** Give: the karigars this person gave to most at this stage in the last 30 days (then everyone's), most first (Ankit 1 Dec chips) */
function topKgs(d, stage, today, who) {
  if (!stage) return [];
  const from = new Date(Date.parse(today) - 30 * 86400000).toISOString().slice(0, 10), mine = {}, all = {};
  (d.moves || []).forEach((m) => { if (!/^i/i.test(String(m.type || '')) || String(m.stage || '').toLowerCase() !== String(stage).toLowerCase()) return;
    const dt = String(m.date || '').slice(0, 10); if (dt && dt < from) return; const k = String(m.karigar_unit || '').trim(); if (!k) return;
    all[k] = (all[k] || 0) + 1; if (who && String(m.entered_by || m.created_by || '').toLowerCase() === String(who).toLowerCase()) mine[k] = (mine[k] || 0) + 1; });
  const rank = (o) => Object.keys(o).sort((a, b) => o[b] - o[a] || a.localeCompare(b));
  return [...new Set([...rank(mine), ...rank(all)])];
}
/** Give: designs given most at this stage (to this karigar first) in the last 30 days — chips after the designs with pieces ready */
function topDesigns(d, stage, today, karigar) {
  if (!stage) return [];
  const from = new Date(Date.parse(today) - 30 * 86400000).toISOString().slice(0, 10), des = {}, his = {}, all = {};
  (d.jobs || []).forEach((j) => { des[j.job_no] = j.design; });
  (d.moves || []).forEach((m) => { if (!/^i/i.test(String(m.type || '')) || String(m.stage || '').toLowerCase() !== String(stage).toLowerCase()) return;
    const dt = String(m.date || '').slice(0, 10); if (dt && dt < from) return; const g = des[m.job_no]; if (!g) return;
    all[g] = (all[g] || 0) + 1; if (karigar && String(m.karigar_unit || '').toLowerCase() === String(karigar).toLowerCase()) his[g] = (his[g] || 0) + 1; });
  const rank = (o) => Object.keys(o).sort((a, b) => o[b] - o[a] || a.localeCompare(b, undefined, { numeric: true }));
  return [...new Set([...rank(his), ...rank(all)])];
}
function stageKgs(d, today) { const o = {}; dueOf(d, today).forEach((r) => { (o[kn(r.stage)] = o[kn(r.stage)] || new Set()).add(kn(r.karigar)); }); return o; }
function hisStages(d, today, karigar) { const o = {}; dueOf(d, today).filter((r) => kn(r.karigar) === kn(karigar)).forEach((r) => { o[r.stage] = 1; }); return Object.keys(o); }
const plusDays = (iso, n) => new Date(Date.parse(iso) + n * 86400000).toISOString().slice(0, 10);

let S = null, root = null, data = null, me = null, onBack = null, onSaved = null;
// Draft (Common Points: unsent work is kept): a half-filled slip stays on this phone until it is saved or a new slip is started.
// It is per person and only for today; nothing goes to the server until Save.
const DK = () => 'ruh.slipDraft.' + ((me && me.username) || '');
const draftGet = () => { try { const x = JSON.parse(localStorage.getItem(DK()) || 'null'); return x && x.day === todayIST() ? x.s : null; } catch { return null; } };
const draftPut = () => { try { if (S && S.type && !S.saved) localStorage.setItem(DK(), JSON.stringify({ day: todayIST(), s: { ...S, res: null, ask: null, saving: false, err: '' } })); } catch { } };
const draftClear = () => { try { localStorage.removeItem(DK()); } catch { } };
/** Save + next slip (Ankit 3 Dec 12:32): several BKC / SKC for one karigar on one day. The slip is saved, and a new one opens with
 *  the same Give / Receive, stage, karigar, dates and slip type; the paper slip no. moves to the next number. Goods are never copied. */
const NW = { en: { sn: 'Save + next slip', same: 'Next slip · same karigar' }, hi: { sn: 'सेव + अगली स्लिप', same: 'अगली स्लिप · वही कारीगर' }, bn: { sn: 'সেভ + পরের স্লিপ', same: 'পরের স্লিপ · একই কারিগর' } };
const NX = (k) => (NW[lang()] || NW.en)[k];
export const nextSlipNo = (v) => (/\d+$/.test(String(v || '')) ? String(v).replace(/(\d+)$/, (m) => String(Number(m) + 1).padStart(m.length, '0')) : '');
function carryOn(sent, saved) { const p = sent || {};
  S = { ...fresh(), type: p.type || '', stage: p.stage || '', karigar: p.karigar || '', date: p.date || todayIST(), dueBack: p.dueBack || '', slipDate: p.slipDate || '',
    slipType: p.slipType || '', slip: nextSlipNo(p.slip), last: saved || null };
  draftPut(); draw(); window.scrollTo(0, 0); }
const fresh = () => ({ type: '', stage: '', karigar: '', date: todayIST(), dueBack: '', slip: '', slipType: '', designs: [{ design: '', sample: false, qty: {}, hold: {}, lot: '', colLots: {}, nw: [] }], alter: [], altBack: {}, res: null,
  ask: null, saving: false, saved: null, err: '' });
const dmy = (d) => fmtDate(d);

// live LOT_WHY_ (reason when the expected lot is not the PO lot)
const WHY = { en: ['Fabric short', 'Fabric extra', 'Cutting waste', 'Rejected fabric', 'Changed by Ankit', 'Other'],
  hi: ['कपड़ा कम', 'कपड़ा ज़्यादा', 'कटिंग में बर्बादी', 'कपड़ा रिजेक्ट', 'अंकित ने बदला', 'और कुछ'],
  bn: ['কাপড় কম', 'কাপড় বেশি', 'কাটিংয়ে নষ্ট', 'কাপড় বাতিল', 'অঙ্কিত বদলেছেন', 'অন্য কিছু'] };
// live "Quality Issue Type" list (Details For Dropdown); used only until the synced list arrives with the data
const ISSUES = ['STITCHING FAULT', 'EMBROIDERY FAULT', 'COLOUR / DYE MISMATCH', 'STAIN / DAMAGE', 'MEASUREMENT'];
const FLOW_ISSUES = ['COUNT NOT AGREED', 'WRONG ITEM OR COLOUR'];
/** Take back: quality hold for one line (live "hold" on a receive row): pcs with a problem + what problem (picked) + optional note */
function holdBox(i, key, x, r) {
  if (S.type !== 'R' || x.sample) return '';
  const h = (x.hold || {})[key];
  if (!h || !x.qty[key]) return `<button class="chip" style="justify-self:start;display:${x.qty[key] ? '' : 'none'}" data-ho="${i}|${esc(key)}">${L('problem')}</button>`;
  // four-gate flow (Ankit 20 Dec 2026): a count that is not agreed and a wrong item are problems too — held the same way, so the line waits for the owner's decision
  const list0 = (data.lists && data.lists['Quality Issue Type']) || ISSUES, list = list0.concat(FLOW_ISSUES.filter((v) => !list0.some((y) => String(y).toUpperCase() === v)));
  const hra = (x.ra || {})[key], hUom = hra && hra.pcs ? 'PCS' : (r && r.uom ? r.uom : 'PCS');
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:var(--amber-soft,#FBE8D3);border-radius:8px;padding:8px">
    <span><small>${L('holdQty')} · ${esc(unitText(hUom))}</small><input inputmode="decimal" data-hq="${i}|${esc(key)}" value="${esc(h.qty || '')}"></span>
    <span><small>${L('itype')}</small><select data-hi="${i}|${esc(key)}">${opt(list, h.itype)}</select></span>
    <span style="grid-column:1/3"><small>${L('note')}</small><input data-hw="${i}|${esc(key)}" maxlength="120" value="${esc(h.what || '')}"></span></div>`;
}
/** Lot size per colour for new pieces (live Give screen "new-lot box"): PO lot, expected lot, and a reason when they differ. Numbers only. */
function lotBoxes(x) {
  if (S.type !== 'I' || !(x.fresh || []).length) return '';
  const i = S.designs.findIndex((d) => ENG.nameKey(ENG.tidyDesign(d.design)) === ENG.nameKey(x.design));
  if (i < 0) return '';
  const cols = [...new Set(Object.keys(S.designs[i].qty).filter((k) => S.designs[i].qty[k] !== '').map((k) => k.split('|')[0]).concat(newRows(S.designs[i]).map((r) => r.colour)))];
  const why = WHY[lang()] || WHY.en;
  return cols.map((c) => { const k = ENG.nameKey(c), v = S.designs[i].colLots[k] || {};
    const diff = Number(v.po) > 0 && Number(v.exp) > 0 && Number(v.po) !== Number(v.exp);
    return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:6px"><b style="grid-column:1/3">${esc(c)} · ${L('lotSize')}</b>
      <span><small>${L('poLot')}</small><input inputmode="numeric" data-lp="${i}|${esc(c)}" value="${esc(v.po || '')}"></span>
      <span><small>${L('expLot')}</small><input inputmode="numeric" data-le="${i}|${esc(c)}" value="${esc(v.exp || '')}"></span>
      ${diff ? `<span style="grid-column:1/3"><small>${L('why')}</small><select data-lw="${i}|${esc(c)}"><option value="">${L('pick')}</option>${WHY.en.map((w, j) => `<option value="${esc(w)}" ${v.why === w ? 'selected' : ''}>${esc(why[j])}</option>`).join('')}</select></span>` : ''}</div>`; }).join('');
}

/** T1: the printed slip also shows the sizes and the pieces put on hold of each line (from what was sent; one row per colour / part) */
function extraOf(sent, l) {
  const d = ((sent && sent.designs) || []).find((x) => ENG.nameKey(ENG.tidyDesign(x.design)) === ENG.nameKey(ENG.tidyDesign(l.design)));
  // full pieces: the server names the part "Pieces", the phone sends no part (T1: sizes / held pieces missing on the Receive slip)
  const pk = (v) => { const k = ENG.nameKey(v || ''); return k === ENG.nameKey('Pieces') ? '' : k; };
  const row = d && (d.rows || []).find((x) => ENG.nameKey(x.colour) === ENG.nameKey(l.colour) && pk(x.part) === pk(l.part));
  if (!row) return '';
  const sz = row.sizes ? SIZES.filter((z) => Number(row.sizes[z]) > 0).map((z) => `${z} ${row.sizes[z]}`).join(' · ') : '';
  return (sz ? `<br><small>${esc(sz)}</small>` : '') + (row.hold && Number(row.hold.qty) > 0 ? `<br><small style="color:var(--red)">${esc(row.hold.qty)} ${esc(L('held'))} · ${esc(fmtName(row.hold.itype))}</small>` : '');
}
/** the printed slip (Ankit 2 Dec 19:08, approved mockup): a coloured band says the ACTION (Give / Receive) in big letters and the SLIP TYPE (BKC / SKC) beside it —
 *  BKC·Give maroon, SKC·Give brown, Receive green, each with its own edge so a black-and-white print still differs. Lines are grouped by design with a
 *  design-wise subtotal and a grand total; sample pieces are shown on their own and never added to the lot total. window.print() makes the PDF. */
export const SLIP_CSS = `.ps{background:#fff;border:1px solid var(--edge,#DCD9CA);border-radius:14px;overflow:hidden;color:var(--ink,#14211E);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.ps-band{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:12px 14px;color:var(--on-brand,#F6F2E8);background:var(--slip-bkc-give,#0F3B33);border-bottom:6px solid var(--gold,#A5803F)}
.ps.skc-give .ps-band{background:var(--slip-skc-give,#1D4E9E);border-bottom:6px double var(--gold,#A5803F)}.ps.recv .ps-band{background:var(--slip-skc-recv,#8F2A63);border-bottom:6px dashed var(--gold,#A5803F)}
.ps-logo{height:34px;background:#fff;border-radius:8px;padding:3px}.ps-act{display:flex;align-items:baseline;gap:8px;margin-top:6px;flex-wrap:wrap}
.ps-big{font-size:24px;font-weight:800;line-height:1}.ps-chip{font-size:13px;font-weight:800;padding:2px 10px;border-radius:999px;background:#fff;color:var(--ink,#14211E)}
.ps-r{text-align:right;min-width:0;max-width:58%}.ps-r b{font-size:14px}.ps-r small{display:block;margin-top:3px;opacity:.95}
.ps-dup{padding:5px 14px;font-size:12px;font-weight:800;background:var(--amber-soft,#FBE8D3);color:var(--amber,#9A4D08);border-bottom:1px dashed var(--gold-soft,#F3EADB)}
.ps-r .ps-kg{display:block;margin-top:8px;font-size:22px;font-weight:800;line-height:1.1;overflow-wrap:anywhere}
.ps-meta{display:flex;flex-wrap:wrap;gap:4px 14px;padding:9px 14px;font-size:12.5px;color:var(--mute,#56645F);border-bottom:1px solid var(--edge,#DCD9CA)}.ps-meta b{color:var(--ink,#14211E)}
.ps-body{padding:4px 14px}.ps-d{padding:9px 0;border-bottom:1px solid var(--edge,#DCD9CA)}.ps-d:last-child{border-bottom:0}
.ps-dh{display:flex;justify-content:space-between;align-items:baseline;gap:8px;margin-bottom:4px}.ps-dh b{font-size:15px}.ps-dh small{color:var(--mute,#56645F);text-align:right}
.ps-row{display:grid;grid-template-columns:minmax(0,1.2fr) minmax(0,1fr) minmax(96px,auto);gap:8px;font-size:13.5px;padding:6px 0 4px;border-top:1px solid var(--tint,#F1EDE2);align-items:baseline}
.ps-bk{display:flex;flex-wrap:wrap;justify-content:flex-end;align-items:center;gap:4px 6px;padding:0 0 6px;font-size:11px;color:var(--mute,#56645F);font-variant-numeric:tabular-nums}.ps-bk i{font-style:normal;border:1px solid var(--gold-soft,#F3EADB);border-radius:999px;padding:0 8px;color:var(--mute,#56645F);background:var(--ivory,#F6F2E8)}
.ps-dh b small{font-weight:500;color:var(--mute,#56645F);font-size:12px}.ps-nt{font-size:12px;color:var(--mute,#56645F);padding:0 0 5px;overflow-wrap:anywhere}
.ps-row.h{font-size:11px;color:var(--mute,#56645F);border-top:0;padding:2px 0}.ps-q{text-align:right;font-weight:600;white-space:nowrap;font-variant-numeric:tabular-nums}
.ps-row.smp{color:var(--mute,#56645F)}.ps-row.alt{color:var(--violet,#5A3D91)}.ps-sec{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 14px;font-weight:800;font-size:13px;border-top:1px solid var(--edge,#DCD9CA)}.ps-sec .n{font-variant-numeric:tabular-nums}.ps-sec.prod{background:var(--ivory,#F6F2E8);color:var(--ink,#14211E)}.ps-sec.smp{background:var(--ivory,#F6F2E8);color:var(--mute,#56645F)}.ps-sec.alt{background:var(--violet-soft,#ECE6F6);color:var(--violet,#5A3D91)}.ps-tag{display:block;width:max-content;max-width:100%;font-size:10px;font-weight:700;border:1px dashed var(--gold-soft,#F3EADB);border-radius:6px;padding:0 6px;margin-top:2px}
.ps-dt{display:flex;justify-content:flex-end;gap:10px;margin-top:6px;font-size:12.5px}.ps-dt span{color:var(--mute,#56645F)}.ps-dt b{font-variant-numeric:tabular-nums}
.ps-grand{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;padding:11px 14px;background:var(--maroon-soft,#E6EFE9)}.ps.recv .ps-grand{background:var(--slip-skc-recv-soft,#F6E8F0)}.ps.skc-give .ps-grand{background:var(--slip-skc-give-soft,#E7EDF7)}
.ps-grand b{font-size:15px;font-weight:800}.ps-grand.lot b{font-size:17px}.ps-grand small{color:var(--mute,#56645F);font-weight:600}.ps-foot{display:flex;justify-content:space-between;padding:8px 14px;font-size:11.5px;color:var(--mute,#56645F)}
.ps-dh2{font-size:13px;font-weight:800;color:var(--ink,#14211E);margin-bottom:3px}
.ps-prow{display:grid;grid-template-columns:minmax(0,1.9fr) repeat(3,minmax(34px,.7fr));gap:6px;font-size:13px;padding:4px 0 3px;border-top:1px solid var(--tint,#F1EDE2);align-items:baseline}
.ps-prow.h{font-size:11px;color:var(--mute,#56645F);border-top:0;padding:2px 0}
.ps-prow.p2{grid-template-columns:minmax(0,1.7fr) repeat(2,minmax(70px,.8fr))}.ps-due{color:var(--red,#A8322A);font-weight:700}.ps-bk span{margin-right:2px}
.ps-pend{margin:10px 14px;padding:9px 12px;border:1.5px solid var(--maroon-soft,#E6EFE9);border-radius:10px;background:var(--red-soft,#F8E6E3);font-size:13px}.ps-pend b{color:var(--red,#A8322A);display:block;margin-bottom:3px}.ps-pend div{display:flex;justify-content:space-between;gap:10px;padding:1px 0}
.ps-sign{display:flex;justify-content:space-between;gap:20px;padding:22px 14px 4px;font-size:11.5px;color:var(--mute,#56645F)}.ps-sign span{flex:1;border-top:1px solid var(--mute,#56645F);padding-top:4px}
.ps-prow .ps-q{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums;font-weight:400}.ps-prow .ps-q b{font-weight:700}
.ps-cbar{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-top:7px;padding:3px 8px;border-radius:6px;background:var(--maroon-soft,#E6EFE9)}
.ps.skc-give .ps-cbar{background:var(--slip-skc-give-soft,#E7EDF7)}.ps.recv .ps-cbar{background:var(--slip-skc-recv-soft,#F6E8F0)}
.ps-col{font-size:13px;font-weight:800;color:var(--ink,#14211E)}.ps-lotsz{margin-left:auto;display:flex;align-items:baseline;gap:3px;line-height:1}.ps-lotsz b{font-size:14px;font-weight:800;font-variant-numeric:tabular-nums}.ps-lotsz small{font-size:7.5px;font-weight:700;letter-spacing:.3px;color:var(--mute,#56645F)}
.ps-lotp{font-size:10px;font-weight:700;background:#fff;border:1px solid var(--gold-soft,#F3EADB);border-radius:999px;padding:0 7px;color:var(--mute,#56645F)}
.ps-psz{display:grid;grid-template-columns:repeat(8,1fr);gap:1px 2px;padding:1px 8px 4px;border-radius:0 0 6px 6px;background:var(--maroon-soft,#E6EFE9)}.ps.skc-give .ps-psz{background:var(--slip-skc-give-soft,#E7EDF7)}.ps.recv .ps-psz{background:var(--slip-skc-recv-soft,#F6E8F0)}
.ps-psz-l{grid-column:1/-1;font-size:9.5px;font-weight:700;color:var(--mute,#56645F)}.ps-psz-c{display:flex;flex-direction:column;align-items:center;line-height:1.05}.ps-psz-c small{font-size:8px;color:var(--mute,#56645F)}.ps-psz-c b{font-size:11px;font-weight:800;color:var(--ink,#14211E);font-variant-numeric:tabular-nums}
.ps-cbar:has(+ .ps-psz){margin-bottom:0;border-radius:6px 6px 0 0}
.ps-sz{display:flex;flex-wrap:wrap;align-items:center;gap:3px 9px;padding:2px 2px 4px;font-size:11px;color:var(--mute,#56645F);font-variant-numeric:tabular-nums}.ps-sz b{color:var(--ink,#14211E)}.ps-sz .ps-szt-t{margin-left:auto;color:var(--mute,#56645F)}
.ps-sz.hdr{margin:0 0 4px;padding:5px 9px 6px;border-radius:0 0 7px 7px;background:var(--maroon-soft,#E6EFE9);color:var(--mute,#56645F);font-size:13.5px;gap:4px 12px}.ps.skc-give .ps-sz.hdr{background:var(--slip-skc-give-soft,#E7EDF7)}.ps.recv .ps-sz.hdr{background:var(--slip-skc-recv-soft,#F6E8F0)}.ps-sz.hdr>small{font-weight:700;color:var(--ink,#14211E);margin-right:2px;font-size:11px}
.ps-sz.hdr span{color:var(--ink,#14211E)}.ps-sz.hdr b{font-size:16px;font-weight:800;color:var(--ink,#14211E);margin-left:1px}.ps-sz.hdr .ps-szt-t{font-size:11.5px;color:var(--mute,#56645F)}.ps-sz.hdr .ps-szt-t b{font-size:15px}
.ps-sz-no{font-size:10.5px;color:var(--mute,#56645F)}
.ps-cbar:has(+ .ps-sz.hdr){margin-bottom:0;border-bottom-left-radius:0;border-bottom-right-radius:0}
.ps-szt{display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;margin:4px 0 2px;padding:6px 10px;background:var(--ivory,#F6F2E8);border-radius:8px;font-size:11.5px;color:var(--mute,#56645F)}.ps-szt>small{font-weight:700;color:var(--ink,#14211E)}.ps-szt .ps-sz{padding:0;flex:1}`;
const sumTxt = (m) => { const k = Object.keys(m).filter((u) => m[u]); return k.length ? k.sort((a, b) => (a === 'PCS' ? -1 : b === 'PCS' ? 1 : a.localeCompare(b))).map((u) => fmtQty(r3(m[u]), u)).join(' & ') : fmtQty(0, 'PCS'); };
// words of the simple slip (29 Dec 2026)
const SLW = { en: { due: 'Still due', dueNote: 'Not given now. Saved as due:', still: 'Still to give to {k}', givBy: 'Given by', recBy: 'Received by' },
  hi: { due: 'अभी बाकी', dueNote: 'अभी नहीं दिया। बाकी में सेव होगा:', still: '{k} को अभी देना बाकी', givBy: 'देने वाला', recBy: 'लेने वाला' },
  bn: { due: 'এখনও বাকি', dueNote: 'এখন দেওয়া হয়নি। বাকি হিসেবে সেভ হবে:', still: '{k}-কে এখনও দিতে বাকি', givBy: 'দিয়েছেন', recBy: 'নিয়েছেন' } };
const SW = (k) => (SLW[lang()] || SLW.en)[k];
/** lump sizes in one neat line, equal lumps together: "8 × 14 · 32 · 45" (no count column — Ankit 29 Dec) */
export function lumpText(breakup) {
  const a = String(breakup || '').split('+').map((p) => p.trim()).filter(Boolean), out = [];
  for (let i = 0; i < a.length;) { let j = i; while (j < a.length && a[j] === a[i]) j++; out.push(j - i > 1 ? `${a[i]} × ${j - i}` : a[i]); i = j; }
  return out.join(' · ');
}
const lumpLine = (breakup) => (breakup ? `<div class="ps-bk" data-ps-bk style="justify-content:flex-start"><span>${lumpW()}</span> ${esc(lumpText(breakup))}</div>` : '');
/** what is still to be given at this job, for the lots on a slip: [{ lot, colour, part, qty, uom }] — from the live lots (empty when they are not loaded) */
function pendingOf(lines, stage) {
  try { if (!data) return [];
    const lots = new Set((lines || []).filter((l) => l.lot && !l.sample && !l.alter && !l.ref).map((l) => l.lot)), st = String(stage || '').trim().toUpperCase(), out = [];
    if (!lots.size || !st) return [];
    allOf(data, todayIST()).filter((b) => lots.has(b.job.no)).forEach((b) => { const U = b.res.units || {};
      (b.res.order || Object.keys(U)).forEach((k) => { const u = U[k]; if (!u || u.closed || String(u.stage).toUpperCase() !== st || !(u.toIssue > 0)) return;
        const c = b.cols.find((z) => z.id === u.cid), ln = u.lid ? b.lines.find((z) => z.id === u.lid) : null;
        out.push({ lot: b.job.no, colour: c ? c.name : '', part: ln ? ln.part : '', qty: r3(u.toIssue), uom: ln ? (ln.uom || 'PCS') : 'PCS' }); }); });
    return out; } catch { return []; }
}
export function slipView(r) {
  const x = r.slip || {}, recv = x.type === 'R', skc = /^skc$/i.test(String(x.slipType || '').trim());
  const all = {}, smpAll = {}, altAll = {}, refAll = {};
  // a line counted in pieces while metres went out: the slip shows the pieces, with the metres behind them in small
  const lines = (x.lines || []).map((l0) => (Number(l0.altQty) > 0 && l0.altUom ? { ...l0, qty: Number(l0.altQty), uom: l0.altUom, nat: `${Number(l0.qty) || 0} ${unitText(l0.uom)}` } : { ...l0 }));
  const U = (l) => String(l.uom || 'PCS').toUpperCase(), Q = (l) => Number(l.qty) || 0;
  // display meta: the server attaches To give / Given / Lot size / Due / sizes to each line. For a slip we JUST saved we also have it in r.sent,
  // so the fresh print is rich even before a reprint reads it from the server; a reprint with neither falls back to the plain view.
  if (r.sent && Array.isArray(r.sent.designs)) { const pk = (v) => { const k = ENG.nameKey(v || ''); return k === ENG.nameKey('Pieces') ? '' : k; };
    const meta = {}; r.sent.designs.forEach((dz) => { if (!dz || dz.sample || dz.alter) return; (dz.rows || []).forEach((rw) => { const key = ENG.nameKey(ENG.tidyDesign(dz.design)) + '|' + ENG.nameKey(rw.colour) + '|' + pk(rw.part); if (!(key in meta)) meta[key] = rw; }); });
    lines.forEach((l) => { if (l.sample || l.alter) return; const rw = meta[ENG.nameKey(ENG.tidyDesign(l.design)) + '|' + ENG.nameKey(l.colour) + '|' + pk(l.part)]; if (!rw) return;
      const dd = rw.disp || {}, tg = Number(dd.n) || 0, gb = Number(dd.g) || 0, ls = Number(dd.l) || 0, now = Number(l.qty) || 0;
      if (l.tg == null && tg) l.tg = r3(tg); if (l.gb == null && gb) l.gb = r3(gb); if (!l.lotSize && ls) l.lotSize = r3(ls);
      if (l.due == null && tg) l.due = Math.max(0, r3(tg - gb - now)); if (!l.sizes && rw.sizes) l.sizes = rw.sizes; }); }
  // Ankit 29 Dec 2026: every Give slip says what is STILL DUE to the karigar — for each line, and in one red box for the whole lot at this job
  // (also on a duplicate copy). Read from the live lots, so it is what is pending today.
  const pend = recv ? [] : pendingOf(lines, x.stage);
  if (!recv) lines.forEach((l) => { if (l.sample || l.alter || l.ref || l.due != null) return; const h = pend.find((q) => q.lot === l.lot && ENG.nameKey(q.colour) === ENG.nameKey(l.colour) && ENG.nameKey(q.part) === ENG.nameKey(l.part || '')); l.due = h ? h.qty : 0; });
  lines.forEach((l) => { const u = U(l), q = Q(l); if (l.ref) refAll[u] = (refAll[u] || 0) + q; else if (l.alter) altAll[u] = (altAll[u] || 0) + q; else if (l.sample) smpAll[u] = (smpAll[u] || 0) + q; else all[u] = (all[u] || 0) + q; });
  // three prominent sections on the one slip (Ankit 7 Dec): the production lot, then Samples (to return), then Alter (to return)
  const isAlt = (l) => l.alter, isSmp = (l) => !l.alter && (l.sample || l.ref), isProd = (l) => !l.alter && !l.sample && !l.ref;
  const groupBy = (ls) => { const gs = [], gi = {}; ls.forEach((l) => { const k = ENG.nameKey(ENG.tidyDesign(l.design || '')); if (!(k in gi)) { gi[k] = gs.length; gs.push({ design: l.design, lines: [] }); } gs[gi[k]].lines.push(l); }); return gs; };
  const rowHtml = (l) => `<div class="ps-row${l.alter ? ' alt' : l.sample || l.ref ? ' smp' : ''}"><span>${esc(fmtName(l.colour)) || '—'}${l.ref ? `<span class="ps-tag">${FR('ref')}${l.refFor ? ' → ' + esc(l.refFor) : ''}</span>` : ''}</span><span>${esc(fmtName(l.part))}</span>
      <span class="ps-q">${l.qty} ${esc(unitText(l.uom))}${l.nat ? `<br><small data-ps-nat>= ${esc(l.nat)}</small>` : ''}${extraOf(r.sent, l)}</span></div>${l.note ? `<div class="ps-nt" data-ps-note>✎ ${esc(l.note)}</div>` : ''}${lumpLine(l.breakup)}`;
  const designBlock = (g, lot) => { const sub = {}, lots = lot ? [...new Set(g.lines.filter((l) => l.lot).map((l) => l.lot))] : [];
    g.lines.forEach((l) => { const u = U(l); sub[u] = (sub[u] || 0) + Q(l); });
    return `<div class="ps-d"><div class="ps-dh"><b>${L('sDesign')} ${esc(g.design)} <small>· ${esc(stageName(x.stage))}</small></b><small>${lots.length ? lots.map((n) => { const j = jcShow(n, g.design); return (j === n ? L('lotH') + ' ' : '') + esc(j); }).join(', ') : ''}</small></div>
      <div class="ps-row h"><span>${L('colourH')}</span><span>${L('partH')}</span><span class="ps-q">${L('qtyH')}</span></div>
      ${g.lines.map(rowHtml).join('')}
      ${lot && Object.keys(sub).length ? `<div class="ps-dt"><span>${esc(g.design)} ${recv ? L('sRecTot') : L('sLotTot')}</span><b data-ps-sub="${esc(g.design)}">${sumTxt(sub)}</b></div>` : ''}</div>`; };
  const sTot = (ls) => { const m = {}; ls.forEach((l) => { const u = U(l); m[u] = (m[u] || 0) + Q(l); }); return m; };
  // size split (Ankit 17 Dec): only what this slip gives now, by size — the lot's own size breakup is not stored, so never shown as such
  const szOrder = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
  const addSz = (acc, sz) => { if (sz && typeof sz === 'object') Object.keys(sz).forEach((z) => { const n = Number(sz[z]) || 0; if (n) acc[z] = (acc[z] || 0) + n; }); return acc; };
  const szKeys = (o) => szOrder.filter((z) => o[z]).concat(Object.keys(o).filter((z) => !szOrder.includes(z) && o[z]));
  const szStrip = (o, hdr, pcs) => { const ks = szKeys(o); if (!ks.length) return ''; const tot = ks.reduce((a, z) => a + o[z], 0);
    const noSz = Number(pcs) > tot ? r3(Number(pcs) - tot) : 0;   // pieces given with no size split typed — so the by-size total reconciles to the colour / slip total
    return `<div class="ps-sz${hdr ? ' hdr' : ''}">${hdr ? `<small>${L('sBySz')}</small>` : ''}${ks.map((z) => `<span>${esc(z)} <b>${r3(o[z])}</b></span>`).join('')}${noSz ? `<span class="ps-sz-no">+${noSz} ${esc(L('sNoSz'))}</span>` : ''}<span class="ps-szt-t">${L('sTot')} <b>${r3(tot)}</b></span></div>`; };
  const num = (v) => (v == null || v === '' ? '–' : String(r3(Number(v) || 0)));
  // planned sizes (Ankit 17/18 Dec): the lot's size plan, typed by hand, totals the lot size. One compact line under the colour.
  const planStrip = (plan) => { if (!plan || typeof plan !== 'object') return ''; const ks = szOrder.filter((z) => Number(plan[z]) > 0).concat(Object.keys(plan).filter((z) => !szOrder.includes(z) && Number(plan[z]) > 0)); if (!ks.length) return '';
    return `<div class="ps-psz" data-ps-plan><span class="ps-psz-l">${L('sPlan')}</span>${ks.map((z) => `<span class="ps-psz-c"><small>${esc(z)}</small><b>${r3(Number(plan[z]) || 0)}</b></span>`).join('')}</div>`; };
  // rich Give block (Ankit 17/18 Dec, approved mock): design · one "Given now" column · colour patch with lot number + job card + lot size · planned sizes
  const richProdBlock = (g) => {
    const groups = colGroups(g.lines);
    const rowP = (l) => `<div class="ps-prow p2"><span>${esc(fmtName(l.part)) || L('pieces')}${l.nat ? `<br><small data-ps-nat>= ${esc(l.nat)}</small>` : ''}</span>
        <span class="ps-q"><b>${l.qty} ${esc(unitText(l.uom))}</b></span><span class="ps-q${Number(l.due) > 0 ? ' ps-due' : ''}" data-ps-due>${Number(l.due) > 0 ? `${num(l.due)} ${esc(unitText(l.uom))}` : num(l.due)}</span></div>${l.note ? `<div class="ps-nt" data-ps-note>✎ ${esc(l.note)}</div>` : ''}${lumpLine(l.breakup)}`;
    const colBlock = ([colour, ls]) => {
      const jobNos = [...new Set(ls.filter((l) => l.lot).map((l) => l.lot))];
      const lotNos = jobNos.map((n) => lotNoOf(n)).filter(Boolean), jcs = jobNos.map((n) => jcShow(n, g.design));
      const lotSz = Math.max(0, ...ls.map((l) => Number(l.lotSize) || 0)), plan = (ls.find((l) => l.plan) || {}).plan;
      const pill = jobNos.length ? `<span class="ps-lotp">${lotNos.length ? L('lotH') + ' ' + lotNos.map(esc).join(', ') + ' · ' : ''}${jcs.map(esc).join(', ')}</span>` : '';
      return `<div class="ps-cbar"><span class="ps-col">${esc(fmtName(colour)) || '—'}</span>${pill}${lotSz ? `<span class="ps-lotsz"><b>${lotSz}</b><small>${L('sLotSz')}</small></span>` : ''}</div>${planStrip(plan)}
        ${ls.map(rowP).join('')}`; };
    return `<div class="ps-d"><div class="ps-dh2">${L('sDesign')} ${esc(g.design)}</div>
      <div class="ps-prow p2 h"><span>${L('sItem')}</span><span class="ps-q">${L('sGivenNow')}</span><span class="ps-q">${SW('due')}</span></div>
      ${groups.map(colBlock).join('')}</div>`;
  };
  const ret = recv ? '' : ' · ' + L('sRet');
  const prodLs = lines.filter(isProd), smpLs = lines.filter(isSmp), altLs = lines.filter(isAlt);
  // old slips saved before 17 Dec have no lot context — those keep the plain Colour · Part · Qty view (designBlock)
  const hasDisp = (!recv && prodLs.some((l) => l.lot)) || prodLs.some((l) => l.tg != null || l.gb != null || l.due != null || Number(l.lotSize) > 0 || (l.sizes && Object.keys(l.sizes).length));
  const secs = [['prod', L('sProd'), all, prodLs, true], ['smp', L('sSample') + ret, sTot(smpLs), smpLs, false],
    ['alt', A('tag') + ret, sTot(altLs), altLs, false]].filter((sc) => sc[3].length);
  const multi = secs.length > 1;   // one kind only: no section bars, looks like before. Mixed: a bar before each chunk
  const body = secs.map(([cls, title, tot, ls, lot]) => (multi ? `<div class="ps-sec ${cls}"><span class="t">${esc(title)}</span><span class="n">${sumTxt(tot)}</span></div>` : '') + groupBy(ls).map((g) => (cls === 'prod' && hasDisp ? richProdBlock(g) : designBlock(g, lot))).join('')).join('');
  // a give slip shows planned sizes per colour, so it needs no slip-level "now, by size" table; a receive slip still gets it
  const giveTotal = hasDisp && !recv;
  const szAll = {}; if (hasDisp && !giveTotal) prodLs.forEach((l) => addSz(szAll, l.sizes));
  const szAllPcs = (hasDisp && !giveTotal) ? prodLs.reduce((a, l) => a + (U(l) === 'PCS' ? Q(l) : 0), 0) : 0;
  const szTable = szKeys(szAll).length ? `<div class="ps-szt"><small>${L('sBySz')}</small>${szStrip(szAll, false, szAllPcs)}</div>` : '';
  const hasSmp = Object.keys(smpAll).some((u) => smpAll[u]), lumpsAll = (x.lines || []).reduce((a, l) => a + (l.breakup ? String(l.breakup).split('+').length : 0), 0);
  // total lot: sum of each colour-lot's lot size, shown once in the grand bar (Ankit 17 Dec — not per design, not twice)
  const lotByCol = {}; if (giveTotal) prodLs.forEach((l) => { if (!l.lot) return; const k = l.lot + '|' + ENG.nameKey(l.colour); const v = Number(l.lotSize) || 0; if (v > (lotByCol[k] || 0)) lotByCol[k] = v; });
  const totalLot = r3(Object.values(lotByCol).reduce((a, v) => a + v, 0)), nCol = Object.keys(lotByCol).length;
  const extras = `${hasSmp ? `<small data-ps-smp>+ ${L('sSample')} ${sumTxt(smpAll)}${recv ? '' : ` (${L('sRet')})`}</small>` : ''}${Object.keys(refAll).some((u) => refAll[u]) ? `<small data-ps-ref>+ ${FR('ref')} ${sumTxt(refAll)}${recv ? '' : ` (${L('sRet')})`}</small>` : ''}${Object.keys(altAll).some((u) => altAll[u]) ? `<small data-ps-alt>+ ${A('tag')} ${sumTxt(altAll)}${recv ? '' : ` (${L('sRet')})`}</small>` : ''}`;
  const grand = (giveTotal && totalLot)
    ? `<div class="ps-grand lot"><b data-ps-total>${L('sTotLot')} — ${totalLot}</b>${nCol ? `<small>${nCol} ${nCol === 1 ? L('sColour') : L('sColours')}</small>` : ''}${extras}</div>`
    : `<div class="ps-grand"><b data-ps-total>${L('sTot')} — ${sumTxt(all)}</b>${extras}</div>`;
  // "Against BKC n" on an SKC give: a fresh slip carries it from the screen; a REPRINT (2 Jan 2027) works it out the same way the screen does —
  // the first BKC give of that lot to this karigar at this stage — so nothing new has to be stored.
  const agNos = !skc || recv ? [] : r.sent ? [...new Set((r.sent.designs || []).map((dz) => dz && dz.against).filter(Boolean))]
    : [bkcOf(data, [...new Set(lines.filter((l) => !l.sample && !l.alter && !l.ref && l.lot).map((l) => l.lot))], x.stage, x.karigar)].filter(Boolean);
  const metaBits = [x.stage ? `<span>${L('stage')} <b>${esc(stageName(x.stage))}</b></span>` : '', !recv && x.dueBack ? `<span>${L('recvBy')} <b>${dmy(x.dueBack)}</b></span>` : '', ...agNos.map((n) => `<span data-ps-against class="keepcase"><b>${esc(NEAT('ag').replace('{n}', n))}</b></span>`)].filter(Boolean).join('');
  return `<div class="slip ps ${recv ? 'recv' : skc ? 'skc-give' : 'give'}" data-ps="${recv ? 'R' : 'I'}|${esc(x.slipType || '')}">
    <div class="ps-band"><div><img class="ps-logo" src="./ruh-logo.png" alt="Ruh">
        <div class="ps-act"><span class="ps-big">${recv ? L('sRecv') : L('sGive')}</span>${x.slipType || x.slipNo ? `<span class="ps-chip" data-ps-no>${esc([x.slipType, x.slipNo].filter(Boolean).join(' '))}</span>` : ''}</div></div>
      <div class="ps-r"><b>${esc(x.doc)}</b><small>${dmy(x.date)}</small><b class="ps-kg" data-ps-kg>${esc(fmtName(x.karigar))}</b></div></div>
    ${metaBits ? `<div class="ps-meta" data-ps-meta>${metaBits}</div>` : ''}
    ${r.dup ? `<div class="ps-dup" data-ps-dup>${F('dup')} · ${dmy(todayIST())}</div>` : ''}<div class="ps-body">${body}${szTable}</div>
    ${grand}
    ${pend.length ? `<div class="ps-pend" data-ps-pend><b>${esc(SW('still').replace('{k}', fmtName(x.karigar)))}</b>${pend.map((q) => `<div><span>${esc(fmtName(q.colour))}${q.part ? ' · ' + esc(fmtName(q.part)) : ''}</span><span>${r3(q.qty)} ${esc(unitText(q.uom))}</span></div>`).join('')}</div>` : ''}
    <div class="ps-sign" data-ps-sign><span>${recv ? SW('recBy') : SW('givBy')}: ${esc(fmtName(x.by))}</span><span>${recv ? SW('givBy') : SW('recBy')}: ${esc(fmtName(x.karigar))}</span></div>
    <div class="ps-foot"><span>${L('by')}: ${esc(fmtName(x.by))}</span><b>Ruh</b></div></div>`;
}

/** Give screen, premium (mock approved 3 Dec 18:32): a cross on every level (product, colour, design), products numbered under their colour,
 *  an optional note on each line, and one clear "+ Add product" button per colour. A cross on a block that already holds numbers asks once. */
const PW = { en: { note: 'Add note', noteP: 'Note', addP: 'Add product to', prod: 'products', sure: 'Remove?', dz: 'Design' },
  hi: { note: 'नोट जोड़ें', noteP: 'नोट', addP: 'प्रोडक्ट जोड़ें ·', prod: 'प्रोडक्ट', sure: 'हटाएं?', dz: 'डिज़ाइन' },
  bn: { note: 'নোট যোগ করুন', noteP: 'নোট', addP: 'প্রোডাক্ট যোগ করুন ·', prod: 'প্রোডাক্ট', sure: 'সরাবেন?', dz: 'ডিজাইন' } };
const P = (k) => (PW[lang()] || PW.en)[k];
const XB = 'flex:none;width:30px;height:30px;min-height:30px;padding:0;border-radius:50%;border:1px solid var(--sand,#DCD9CA);background:#fff;color:var(--mute,#56645F);font-size:15px;line-height:1';
/** the round cross; armed (second tap needed) it turns red and says "Remove?" */
const xBtn = (attr, armKey) => (S.arm === armKey ? `<button type="button" ${attr} class="chip" style="flex:none;background:var(--red-soft,#F8E6E3);color:var(--red);font-weight:700;min-height:30px;padding:2px 10px">${P('sure')}</button>` : `<button type="button" ${attr} aria-label="${esc(L('remove'))}" style="${XB}">✕</button>`);
/** an optional note under a line: a small link, which opens one slim box */
const noteHtml = (attr, id, v, open) => (open || v ? `<span data-note-box style="display:flex;align-items:center;gap:6px"><input ${attr}="${id}" maxlength="120" placeholder="${esc(P('noteP'))}" value="${esc(v || '')}" autocomplete="off" style="flex:1;min-width:0;min-height:34px;height:34px;font-size:14px;background:var(--ivory,#F6F2E8)"></span>`
  : `<button type="button" class="gs-lnk" data-nopen="${attr}|${id}" style="justify-self:start">✎ ${P('note')}</button>`);

/** Break-up (Ankit 3 Dec 10:34): "Given now" / "Received now" takes one total, or lumps typed as 31+21+31 (a space also makes a +).
 *  The total is the quantity everywhere; the break-up is kept on the line and printed under the total on the slip. */
// Ankit 29 Dec 2026: the quantity boxes work as a full calculator — + − × ÷ and brackets — not only addition.
//   8*14            → 112, kept as 14 lumps of 8          (a "size × count" piece counts as that many lumps)
//   32+45+31+30+1.2 → 139.2, 5 lumps                      (as before)
//   (106+61+112)-4.5 → 274.5, one figure (a sum with − ÷ or brackets is a calculation, not a lump list)
// The box keeps what was typed; the answer shows under it at once. Worked out by the shared parser (shared/calc.js), never eval().
const CALC_RE = /[*\/()x×÷]|[\d.)]\s*-\s*[\d.(]/i;
function bkCalc(v) {
  const expr = String(v ?? '').replace(/[x×]/gi, '*').replace(/÷/g, '/').replace(/[^0-9.+\-*/() ]/g, '').replace(/ +/g, '');
  const val = evalCalc(expr), ok = val != null && Number.isFinite(val);
  // lump list: only "+" between plain numbers or "size*count" pieces, no brackets, minus or divide
  const terms = expr.split('+'), lumpy = ok && !/[()\-/]/.test(expr) && terms.every((t) => /^\d+(\.\d+)?(\*\d+)?$/.test(t));
  const parts = lumpy ? terms.flatMap((t) => { const [a, n] = t.split('*'); return n == null ? [a] : Array(Math.min(Number(n), 500)).fill(a); }) : [];
  return { raw: expr, qty: ok ? String(r3(val)) : '', text: parts.length > 1 ? parts.join(' + ') : '', calc: true };
}
export function bkRead(v) {
  if (CALC_RE.test(String(v ?? ''))) return bkCalc(v);
  const raw = String(v ?? '').replace(/[^0-9.+\- ]/g, '').replace(/ +/g, '+').replace(/\++/g, '+').replace(/^\+/, '')
    .split('+').map((t) => { const i = t.indexOf('.'); return i < 0 ? t : t.slice(0, i + 1) + t.slice(i + 1).replace(/\./g, ''); }).join('+');   // audit #9: one dot per number (12.5.2 is shown and counted as 12.52, never dropped)
  if (!raw.includes('+')) return { raw, qty: raw, text: '' };
  const parts = raw.split('+').filter((x) => x !== '');
  return { raw, qty: String(r3(parts.reduce((a, x) => a + (Number(x) || 0), 0))), text: parts.length > 1 && parts.every((x) => /^\d+(\.\d+)?$/.test(x)) ? parts.join(' + ') : '' };
}
const LW = { en: 'lumps', hi: 'लंप', bn: 'লাম্প' }, lumpW = () => LW[lang()] || LW.en;
const bkLine = (b, uom) => (b.calc && !b.text ? (b.qty !== '' ? `= <b style="color:var(--ink,#14211E)">${b.qty} ${esc(unitText(uom || 'PCS'))}</b>` : '') : b.text ? `${b.text.split(' + ').length} ${lumpW()} · ${L('sTot')} <b style="color:var(--ink,#14211E)">${b.qty} ${esc(unitText(uom || 'PCS'))}</b>` : '');
/** the quantity box: the "+" button is joined to its right side (phone number pads have no plus key) */
// data-nocalc (19 Dec): these boxes have their OWN sum (31+21+31 kept as lumps and printed on the slip), so the app-wide calculator must leave them alone
// 29 Dec 2026: phone number pads have no − × ÷ ( ) keys either — a small key row shows above the box while it is in use
const BK_KEYS = [['-', '−'], ['*', '×'], ['/', '÷'], ['(', '('], [')', ')']];
const bkKeys = (id) => `<span class="bk-keys noprint">${BK_KEYS.map(([c, t]) => `<button type="button" data-bkk="${c}" data-bki="${id}" tabindex="-1">${t}</button>`).join('')}</span>`;
// the key row floats ABOVE the box (no room is taken or given back), so nothing on the screen moves when a box is entered or left — a tap elsewhere always lands
const BK_CSS = `.gs-1l>span,.bk-at{position:relative}.bk-keys{display:none;gap:3px;position:absolute;right:0;bottom:calc(100% - 14px);z-index:6;background:#fff;border:1px solid var(--sand,#DCD9CA);border-radius:10px;padding:3px;box-shadow:0 4px 12px rgba(0,0,0,.12);width:max-content}.bk-keys:has(+ .bk-g:focus-within),.bk-keys:active{display:flex}.bk-keys button{flex:none;width:34px;min-height:32px;padding:0;border:1px solid var(--sand,#DCD9CA);border-radius:8px;background:var(--ivory,#F6F2E8);color:var(--maroon,#0F3B33);font-size:16px;font-weight:700;line-height:1}`;
// Ankit 29 Dec 2026 (approved mock "SKC final"): on Give, a running lot is shown ONCE — a one-line heading for the lot and one for each colour
// (the second table Lot size · Given before · Giving now · Balance said the same thing again), and "+ Add product" under every colour.
// A product added that way goes on the same lot (the server picks the lot, oldest first); it has no lot box — the lot was set on the first slip.
const NEATW = { en: { addP: 'Add product', lot: 'lot', full: '{n} products fully given', needBkc: 'A new colour needs a fresh BKC.', ag: 'Against BKC {n}', chg: 'Change', info: 'About this design', inD: 'In this design' },
  hi: { addP: 'प्रोडक्ट जोड़ें', lot: 'लॉट', full: '{n} प्रोडक्ट पूरे दिए जा चुके', needBkc: 'नए रंग के लिए नई BKC चाहिए।', ag: 'BKC {n} के सामने', chg: 'बदलें', info: 'इस डिज़ाइन के बारे में', inD: 'इस डिज़ाइन में' },
  bn: { addP: 'প্রোডাক্ট যোগ করুন', lot: 'লট', full: '{n}টি প্রোডাক্ট পুরো দেওয়া হয়েছে', needBkc: 'নতুন রঙের জন্য নতুন BKC লাগবে।', ag: 'BKC {n}-এর বিপরীতে', chg: 'বদলান', info: 'এই ডিজাইন সম্পর্কে', inD: 'এই ডিজাইনে' } };
// Ankit 29–30 Dec 2026: an SKC is given AGAINST the BKC of the running lot — the lot pieces line is not shown again (size split only on the BKC), a new colour needs a fresh BKC,
// and the BKC is picked by itself: this design + this karigar + the open lot, oldest lot first.
const isSkc = (st = S) => st.type === 'I' && /^skc$/i.test(String(st.slipType || '').trim());
export function bkcOf(d, lots, stage, karigar) { const lk = (v) => ENG.nameKey(v || '');
  for (const no of lots || []) { let best = null;
    ((d && d.moves) || []).forEach((m) => { if (String(m.job_no) !== String(no) || lk(m.stage) !== lk(stage) || lk(m.karigar_unit) !== lk(karigar) || !/^i/i.test(String(m.type || '')) || !/^bkc$/i.test(String(m.slip_type || '').trim()) || !String(m.slip_no || '').trim() || /^cancel/i.test(String(m.status || ''))) return;
      if (!best || String(m.date || '') < String(best.date || '')) best = m; });
    if (best) return String(best.slip_no).trim(); }
  return ''; }
const againstHtml = (x, rows) => { if (!isSkc() || x.sample) return ''; const n = bkcOf(data, [...new Set(rows.flatMap((r) => r.lots || []))], S.stage, S.karigar); x.against = n;
  return n ? `<div data-skc-of class="keepcase" style="justify-self:start;background:var(--amber-soft,#FBE8D3);color:var(--amber,#9A4D08);border-radius:999px;padding:3px 12px;font-size:13px;font-weight:600">${esc(NEAT('ag').replace('{n}', n))}</div>` : ''; };
const NEAT = (k) => (NEATW[lang()] || NEATW.en)[k];
const lotHead = (x, rows) => { const nos = [...new Set(rows.flatMap((r) => r.lots || []))], cl = {}; rows.forEach((r) => { const k = ENG.nameKey(r.colour); cl[k] = Math.max(cl[k] || 0, Number(r.lot) || 0); });
  const pcs = Object.values(cl).reduce((a, v) => a + v, 0);
  return `<div data-lot-head style="display:flex;justify-content:space-between;align-items:baseline;gap:8px"><b style="font-size:16px">${nos.map((no) => esc(jcShow(no, x.design))).join(' · ') || esc(x.design)}</b>${pcs ? `<small style="color:var(--mute,#56645F)">${NEAT('lot')} ${fmtNum(pcs)} ${esc(unitText('PCS'))}</small>` : ''}</div>`; };
const colHead = (c, rs) => { const lot = rs.reduce((a, r) => Math.max(a, Number(r.lot) || 0), 0);
  return `<div data-col-head style="display:flex;justify-content:space-between;align-items:baseline;gap:8px;background:var(--ivory,#F6F2E8);border-radius:10px;padding:6px 10px;margin-top:4px"><b>${esc(fmtName(c))}</b>${lot ? `<small style="color:var(--mute,#56645F)">${NEAT('lot')} ${fmtNum(lot)} ${esc(unitText('PCS'))}</small>` : ''}</div>`; };
// Ankit 29 Dec 2026 23:42: no key row of − × ÷ ( ) on the screen — it looked busy. The box still works out a sum that is typed (8*14, (106+61)-4.5); only the + key stays.
const bkBox = (input, id) => `<span class="bk-g" data-nocalc style="display:flex;align-items:stretch;min-width:0">${input.replace(' style="width:100%"', '').replace('<input ', '<input style="flex:1;min-width:0;width:100%;border-top-right-radius:0;border-bottom-right-radius:0" ')}<button type="button" class="noprint" data-bp="${id}" aria-label="+" style="flex:none;width:34px;padding:0;border:1px solid var(--sand,#DCD9CA);border-left:0;border-radius:0 10px 10px 0;background:var(--ivory,#F6F2E8);color:var(--maroon,#0F3B33);font-size:18px;font-weight:700;line-height:1">+</button></span>`;
/** one quiet line under the numbers: "4 lumps · Total 163 pcs" */
const bkHint = (id, raw, uom) => { const b = bkRead(raw); return `<small class="muted" data-bt="${id}" data-u="${esc(uom || '')}" style="display:${b.text || (b.calc && b.qty !== '') ? 'block' : 'none'}">${bkLine(b, uom)}</small>`; };
const bkShow = (id, b) => { const h = root.querySelector(`[data-bt="${CSS.escape(id)}"]`); if (h) { h.style.display = b.text || (b.calc && b.qty !== '') ? 'block' : 'none'; h.innerHTML = bkLine(b, h.dataset.u); } };

/** Find an old slip and print it again (Ankit 3 Dec 10:20): search by karigar and design no. (or the paper / app number), newest first.
 *  A tap opens the same coloured slip with Share and Print; every reprint is marked "Duplicate copy" with today's date. Nothing is changed. */
const FW = { en: { find: 'Find old slip', allK: 'All karigars', no: 'Slip no.', none: 'No slip found.', dup: 'Duplicate copy', list: 'Back to list', wait: 'Looking…' },
  hi: { find: 'पुरानी स्लिप खोजें', allK: 'सभी कारीगर', no: 'स्लिप नं.', none: 'कोई स्लिप नहीं मिली।', dup: 'डुप्लिकेट कॉपी', list: 'सूची पर वापस', wait: 'खोज रहे हैं…' },
  bn: { find: 'পুরনো স্লিপ খুঁজুন', allK: 'সব কারিগর', no: 'স্লিপ নং', none: 'কোনো স্লিপ পাওয়া যায়নি।', dup: 'ডুপ্লিকেট কপি', list: 'তালিকায় ফিরুন', wait: 'খোঁজা হচ্ছে…' } };
const F = (k) => (FW[lang()] || FW.en)[k];
let findSeq = 0, findT = 0;
function findRun(now) { clearTimeout(findT); findT = setTimeout(() => { const f = S.find; if (!f) return; const my = ++findSeq; f.busy = true; findList();
  rpc('ruh_prod_find_slips', { p_karigar: f.karigar || '', p_design: (f.design || '').trim(), p_q: (f.q || '').trim(), p_limit: 60 })
    .then((r) => { if (my !== findSeq || !S.find) return; S.find.busy = false; S.find.list = Array.isArray(r) ? r : []; findList(); })
    .catch(() => { if (my !== findSeq || !S.find) return; S.find.busy = false; S.find.list = []; findList(); }); }, now ? 0 : 350); }
export function findRowsHtml(list) {
  return list.map((x, i) => { const pcs = {}, dz = [...new Set((x.lines || []).map((l) => l.design).filter(Boolean))];
    (x.lines || []).forEach((l) => { const u = String(l.uom || 'PCS').toUpperCase(); pcs[u] = (pcs[u] || 0) + (Number(l.qty) || 0); });
    return `<button type="button" class="card fs-row" data-fo="${i}" style="display:grid;gap:2px;text-align:left;width:100%;border-left:5px solid ${x.type === 'R' ? 'var(--slip-skc-recv,#8F2A63)' : /^skc$/i.test(x.slipType || '') ? 'var(--slip-skc-give,#1D4E9E)' : 'var(--slip-bkc-give,#0F3B33)'}">
      <span style="display:flex;justify-content:space-between;gap:8px"><b>${x.type === 'R' ? L('sRecv') : L('sGive')}${x.slipType ? ' · ' + esc(x.slipType) : ''}${x.slipNo ? ' ' + esc(x.slipNo) : ''}</b><span>${dmy(x.date)}</span></span>
      <span style="min-width:0;overflow-wrap:anywhere"><b>${esc(fmtName(x.karigar))}</b> · ${esc(stageName(x.stage))}</span>
      <span style="display:flex;justify-content:space-between;gap:8px"><small style="min-width:0;overflow-wrap:anywhere">${dz.map(esc).join(', ')}</small><b style="white-space:nowrap">${sumTxt(pcs)}</b></span>
      <small class="muted">${esc(x.doc)}</small></button>`; }).join('');
}
function findList() { const box = root && root.querySelector('#fl'), f = S.find; if (!box || !f) return;
  box.innerHTML = f.busy && !f.list ? `<small class="muted">${F('wait')}</small>` : (f.list || []).length ? findRowsHtml(f.list) : `<small class="muted">${F('none')}</small>`;
  box.querySelectorAll('[data-fo]').forEach((b) => b.onclick = () => { S.find.open = S.find.list[+b.dataset.fo]; draw(); window.scrollTo(0, 0); }); }

/** Alter / rework (Ankit 3 Dec 09:51): pieces of ANY design given to ANY karigar to mend — no lot, no pay — and received back later.
 *  Give: a small card "design · item · pcs". Receive: what is still out with the picked karigar, with a box for what came back. */
const AW = { en: { pickItem: 'Pick the item for every alter row.', t: 'Alter / Rework', note: 'No pay. Lots are not touched.', add: '+ Alter item', dz: 'Design no.', pcs: 'Pcs', withK: 'Alter with', has: 'with him', tag: 'Alter', over: 'More than he has for alter.' },
  hi: { pickItem: 'हर ऑल्टर लाइन का आइटम चुनें।', t: 'ऑल्टर / दोबारा काम', note: 'पैसा नहीं। लॉट नहीं बदलता।', add: '+ ऑल्टर आइटम', dz: 'डिज़ाइन नं.', pcs: 'पीस', withK: 'ऑल्टर इनके पास', has: 'इनके पास', tag: 'ऑल्टर', over: 'ऑल्टर में इतना इनके पास नहीं है।' },
  bn: { pickItem: 'প্রতিটি অল্টার লাইনের আইটেম বাছুন।', t: 'অল্টার / আবার কাজ', note: 'টাকা নেই। লট বদলায় না।', add: '+ অল্টার আইটেম', dz: 'ডিজাইন নং', pcs: 'পিস', withK: 'অল্টার এঁর কাছে', has: 'এঁর কাছে', tag: 'অল্টার', over: 'অল্টারে এত এঁর কাছে নেই।' } };
const A = (k) => (AW[lang()] || AW.en)[k];
// Ankit 11 Dec 2026 21:22: alteration / reference items come only from the one master Item list (no separate fixed list)
let ALT = null, altAt = 0;
function loadAlt(force) { if (!force && Date.now() - altAt < 30e3) return; altAt = Date.now();
  rpc('ruh_prod_alter_out').then((r) => { if (!Array.isArray(r)) return; const was = JSON.stringify(ALT); ALT = r;
    if (was !== JSON.stringify(r) && root && root.isConnected && S && S.type === 'R' && !S.saved && !S.saving) draw(); }).catch(() => { /* the card simply stays hidden */ }); }
export const altKey = (a) => [a.design, a.part, a.colour || ''].concat(a.kind === 'ref' ? ['ref'] : []).join('|');
/** Reference piece given with a sample (Ankit 3 Dec 14:33): another design's top / front handed over to copy from. Noted with the sample,
 *  no lot, no pay, and DUE with the karigar until it comes back — Receive reminds (amber) but never blocks. */
const FRW = { en: { ref: 'Reference', add: '+ Reference sample', due: 'Reference still with him', note: 'Given to copy from. To be returned.' },
  hi: { ref: 'रेफरेंस', add: '+ रेफरेंस सैंपल', due: 'रेफरेंस अभी इनके पास है', note: 'देखकर बनाने के लिए दिया। वापस लेना है।' },
  bn: { ref: 'রেফারেন্স', add: '+ রেফারেন্স স্যাম্পল', due: 'রেফারেন্স এখনো এঁর কাছে', note: 'দেখে বানানোর জন্য দেওয়া। ফেরত নিতে হবে।' } };
const FR = (k) => (FRW[lang()] || FRW.en)[k];
export function refHtml(i, x, names) { if (S.type !== 'I' || !x.sample || !x.design) return '';
  const items = [...new Set(cleanList((names || {})['Part']).map((p) => String(p).toUpperCase()))];
  return `<div data-refs="${i}" style="display:grid;gap:6px;border-top:1px solid var(--sand);padding-top:8px">${(x.refs || []).length ? `<small class="muted"><b>${FR('ref')}</b> · ${FR('note')}</small>` : ''}
    ${(x.refs || []).map((a, j) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 58px 34px;gap:6px;align-items:center">
      <input data-rfd="${i}|${j}" inputmode="numeric" data-nocalc placeholder="${A('dz')}" value="${esc(a.design || '')}" autocomplete="off" style="width:100%;min-width:0">
      <select data-rfi="${i}|${j}" style="width:100%;min-width:0"><option value="">${esc(L('pick'))}</option>${(a.item && !items.includes(a.item) ? [a.item].concat(items) : items).map((p) => `<option value="${esc(p)}" ${p === a.item ? 'selected' : ''}>${esc(fmtName(p))}</option>`).join('')}</select>
      <input data-rfq="${i}|${j}" inputmode="numeric" placeholder="${A('pcs')}" value="${esc(a.qty || '')}" style="width:100%;min-width:0">
      <button type="button" class="chip" data-rfx="${i}|${j}" style="padding:4px 0">✕</button></div>`).join('')}
    <button type="button" class="chip" style="justify-self:start" data-rfa="${i}">${FR('add')}</button></div>`; }
export const alterOf = (list, karigar) => (karigar ? (list || []).filter((a) => ENG.nameKey(a.karigar) === ENG.nameKey(karigar)) : []);
export function alterHtml(state, names, list) {
  if (state.type === 'I') { if (!state.stage) return '';
    const items = [...new Set(cleanList((names || {})['Part']).map((p) => String(p).toUpperCase()))];
    return `<div class="card" data-alt="I" style="display:grid;gap:8px"><b>${A('t')}</b><small>${A('note')}</small>
      ${(state.alter || []).map((a, i) => `<div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.2fr) 58px 34px;gap:6px;align-items:center">
        <input data-ad="${i}" inputmode="numeric" data-nocalc placeholder="${A('dz')}" value="${esc(a.design || '')}" autocomplete="off" style="width:100%;min-width:0">
        <select data-ai="${i}" style="width:100%;min-width:0"><option value="">${esc(L('pick'))}</option>${(a.item && !items.includes(a.item) ? [a.item].concat(items) : items).map((p) => `<option value="${esc(p)}" ${p === a.item ? 'selected' : ''}>${esc(fmtName(p))}</option>`).join('')}</select>
        <input data-aq="${i}" inputmode="numeric" placeholder="${A('pcs')}" value="${esc(a.qty || '')}" style="width:100%;min-width:0">
        <button type="button" class="chip" data-ax="${i}" style="padding:4px 0">✕</button></div>`).join('')}
      <button type="button" id="aa">${A('add')}</button></div>`; }
  const mine = alterOf(list, state.karigar);
  if (state.type !== 'R' || !mine.length) return '';
  const refs = mine.filter((a) => a.kind === 'ref');
  return `<div class="card" data-alt="R" style="display:grid;gap:8px">${refs.length ? `<div class="gs-amb" data-ref-due style="display:block">⚠ ${FR('due')}: ${refs.map((a) => `<b>${esc(a.design)}</b> · ${esc(fmtName(a.part))} · ${fmtNum(a.out)}`).join(', ')}</div>` : ''}
    <b>${A('withK')} ${esc(fmtName(state.karigar))}</b><small>${A('note')}</small>
    ${mine.map((a) => { const k = altKey(a), v = (state.altBack || {})[k] || '';
      return `<div style="display:grid;grid-template-columns:minmax(0,1fr) 70px;gap:8px;align-items:center"><span style="min-width:0">${a.kind === 'ref' ? `<span class="chip" style="padding:0 8px;min-height:0;font-size:11px;background:var(--amber-soft,#FBE8D3);color:var(--amber,#9A4D08)">${FR('ref')}${a.for ? ' → ' + esc(a.for) : ''}</span> ` : ''}<b>${esc(a.design)}</b> · ${esc(fmtName(a.part))}${a.colour ? ' · ' + esc(fmtName(a.colour)) : ''}
        <br><small>${A('has')} <b>${fmtNum(a.out)}</b></small></span><input data-ar="${esc(k)}" inputmode="numeric" placeholder="0" value="${esc(v)}" style="width:100%;min-width:0"></div>`; }).join('')}</div>`;
}
/** the alter lines a slip sends: Give = the typed rows; Receive = what came back, never more than is out */
export function alterLines(state, list) {
  if (state.type === 'I') return (state.alter || []).filter((a) => String(a.design || '').trim() && a.item && Number(a.qty) > 0).map((a) => ({ design: String(a.design).trim(), alter: true, rows: [{ part: a.item, qty: String(a.qty) }] }))
    .concat(state.designs.filter((x) => x.sample && x.design).flatMap((x) => (x.refs || []).filter((a) => String(a.design || '').trim() && a.item && Number(a.qty) > 0).map((a) => ({ design: String(a.design).trim(), alter: true, ref: true, refFor: x.design, rows: [{ part: a.item, qty: String(a.qty) }] }))));
  return alterOf(list, state.karigar).filter((a) => Number((state.altBack || {})[altKey(a)]) > 0).map((a) => ({ design: a.design, alter: true, ...(a.kind === 'ref' ? { ref: true, refFor: a.for || '' } : {}), rows: [{ part: a.part, colour: a.colour || '', qty: String(state.altBack[altKey(a)]) }] }));
}
const alterOver = () => S.type === 'R' && alterOf(ALT, S.karigar).some((a) => Number((S.altBack || {})[altKey(a)]) > Number(a.out));

/** A1 (Ankit 2 Dec 19:08): the karigars who do the picked stage (Master Links › Lists › Karigars › Type), as chips. Any karigar can still be picked from the list. */
let KT = null, ktAt = 0;
function loadKT() { if (Date.now() - ktAt < 300e3) return; ktAt = Date.now();
  try { KT = KT || JSON.parse(localStorage.getItem('ruh.prod.kt') || 'null'); } catch { /* no saved copy */ }
  rpc('ruh_prod_karigar_types').then((r) => { if (r && typeof r === 'object' && !Array.isArray(r) && r.ok === undefined) { KT = r; try { localStorage.setItem('ruh.prod.kt', JSON.stringify(r)); } catch { /* full */ } if (root && root.isConnected && S && S.type && !S.saved && !S.karigar) draw(); } }).catch(() => { /* chips fall back to the usual ones */ }); }
export function stageKarigars(types, stage, all) { const k = ENG.nameKey(stage || ''), o = {}; Object.keys(types || {}).forEach((n) => { o[ENG.nameKey(n)] = types[n]; });
  return k ? (all || []).filter((n) => (o[ENG.nameKey(n)] || []).some((t) => ENG.nameKey(t) === k)) : []; }
/** Receive: "Dye · 3 karigars" so the person sees where goods are waiting */
function stageOpts(stages) {
  const n = stageKgs(data, S.date);
  return `<option value="">${L('pick')}</option>` + stages.map((x) => { const c = (n[kn(x)] || new Set()).size;
    return `<option value="${esc(x)}" ${x === S.stage ? 'selected' : ''}>${esc(stageName(x))}${c ? ` · ${esc(plural(c, L('kgAt1'), L('kgsAt')))}` : ''}</option>`; }).join('');
}
/** T1 P13 / P17 (Google design picker): type the design no. on the slip → cards with photo, open lots, what is ready / pending; ★ first */
let PH = null, STAR = null;
const photoOf = (d) => { if (!PH) { try { PH = JSON.parse(localStorage.getItem('ruh.prod.ph') || '{}') || {}; } catch { PH = {}; } }
  const k = String(d || '').toUpperCase(); return PH[k] || PH[Object.keys(PH).find((x) => x.startsWith(k + '|')) || ''] || ''; };
const stars = () => { if (!STAR) { try { STAR = new Set(JSON.parse(localStorage.getItem('ruh.prod.star') || '[]')); } catch { STAR = new Set(); } } return STAR; };
function openLots(d, today) {
  const n = {}; allOf(d, today).forEach((b) => { if (!['Completed', 'Force Closed', 'Cancelled'].includes(b.job.status)) { const k = ENG.nameKey(b.job.design); n[k] = (n[k] || 0) + 1; } });
  return n;
}
function dsCards(i, q, C, allD) {
  const k = String(q || '').trim().toLowerCase().replace(/\s+/g, ''), st = stars();
  const pool = [...new Set(S.type === 'R' ? C.designs : C.designs.concat(allD))];
  const list = pool.filter((d) => !k || String(d).toLowerCase().replace(/\s+/g, '').includes(k))
    .sort((a, b) => (st.has(b) ? 1 : 0) - (st.has(a) ? 1 : 0)).slice(0, k ? 8 : Math.min(8, [...st].length + 4));
  if (!k) return '';   // Ankit 2 Dec 19:49: no suggested design numbers — only what staff type
  // Ankit 3 Dec 10:10: a design number that is nowhere yet can still be given — one tap makes it (its design card is made on Save)
  const typed = ENG.tidyDesign(String(q || '').trim()), isNew = S.type === 'I' && typed && !pool.some((d) => ENG.nameKey(d) === ENG.nameKey(typed));
  const newBtn = isNew ? `<button type="button" class="ds-p" data-dsp="${i}|${esc(typed)}" data-dsn style="border:1px dashed var(--gold,#A5803F);border-radius:10px;padding:8px 10px;width:100%;text-align:left"><b>+ ${esc(({ en: 'New design', hi: 'नया डिज़ाइन', bn: 'নতুন ডিজাইন' })[lang()] || 'New design')} ${esc(typed)}</b></button>` : '';
  if (!list.length) return newBtn || `<small class="muted">${esc(L('none'))}</small>`;
  const lots = openLots(data, S.date);
  return `<div class="ds-list">${list.map((d) => { const rows = slipRows(data, d, S.stage, S.type, S.karigar, S.date).filter((r) => r.have > 0), ph = photoOf(d);
    const sum = rows.slice(0, 3).map((r) => `${r.part ? esc(fmtName(r.part)) : G('sets')} ${fmtNum(r.have)}${r.uom !== 'PCS' ? ' ' + esc(unitText(r.uom)) : ''}`).join(', ');
    const n = lots[ENG.nameKey(d)] || 0;
    return `<div class="ds-c"><button type="button" class="ds-p" data-dsp="${i}|${esc(d)}">${ph ? `<img src="${esc(ph)}" alt="" loading="lazy" onerror="this.remove()">` : '<span class="ds-i"></span>'}
      <span><b>${esc(d)}</b><br><small class="muted">${n ? `${n} ${G('openLots')}` : ''}${sum ? `${n ? ' · ' : ''}${S.type === 'R' ? G('pendW') : G('ready')}: ${sum}` : ''}</small></span></button>
      <button type="button" class="ds-s${st.has(d) ? ' on' : ''}" data-dss="${esc(d)}" aria-label="★">${st.has(d) ? '★' : '☆'}</button></div>`; }).join('')}</div>${newBtn}`;
}
/** T1 P11 / P15 (Google chips): Give — designs ready at each stage; Receive — pieces pending at each stage and with each karigar there */
let _cc = { d: null, t: '', v: null };
function chipCounts(d, today) {
  if (_cc.d === d && _cc.t === today) return _cc.v;
  const ready = {}, pend = {}, kg = {}, seen = {};
  allOf(d, today).forEach((b) => { if (['Completed', 'Force Closed', 'Cancelled'].includes(b.job.status)) return;
    Object.values(b.res.units || {}).forEach((u) => { const k = kn(u.stage);
      if (!u.closed && u.toIssue > 0 && !seen[k + '|' + b.job.design]) { seen[k + '|' + b.job.design] = 1; ready[k] = (ready[k] || 0) + 1; } }); });
  dueOf(d, today).forEach((r) => { if (r.uom !== 'PCS') return; const k = kn(r.stage); pend[k] = (pend[k] || 0) + r.pending; kg[k + '|' + kn(r.karigar)] = (kg[k + '|' + kn(r.karigar)] || 0) + r.pending; });
  return (_cc = { d, t: today, v: { ready, pend, kg } }).v;
}
/** Receive: the karigar has nothing at this stage (or no stage yet) → one tap to the stage where his goods are */
function hisHtml() {
  if (S.type !== 'R' || !S.karigar) return '';
  const at = hisStages(data, S.date, S.karigar);
  if (!at.length || at.some((x) => kn(x) === kn(S.stage))) return '';
  return `<div class="langs" style="justify-content:flex-start;flex-wrap:wrap"><small>${L('hisGoods')}</small>${at.map((x) => `<button class="chip" data-hs="${esc(x)}">${esc(fmtName(x))}</button>`).join('')}</div>`;
}
/** Ankit 2 Dec 19:49: on Receive the receive date and the slip date are the same day — one date only (Give keeps Date + Receive by) */
const oneDate = (st = S) => st.type === 'R';
function draw() {
  if (S.type === 'R' && oneDate()) S.slipDate = S.date;
  loadKT();
  draftPut();
  setTitle('Production', S.type === 'I' ? 'Give' : S.type === 'R' ? 'Receive' : 'Give / Receive');
  const names = pickNames(data);
  const stages = (data.stages || []).filter((s) => s.active !== false).sort((a, b) => (a.sort || 0) - (b.sort || 0)).map((s) => s.stage);
  let body = '';
  if (!S.type) {
    body = `<div class="pr-pick"><button data-t="I">${icon('give', 28)}<b>${L('give')}</b></button>
            <button data-t="R">${icon('receive', 28)}<b>${L('back')}</b></button></div>
      <button type="button" id="fs" class="big" style="width:100%;margin-top:10px">${F('find')}</button>`;
    if (S.find) { const f = S.find, kgs = cleanList(names['Karigar / Unit']);
      body = f.open ? `<button data-goback type="button" id="fb" class="chip noprint">‹ ${F('list')}</button>${slipView({ slip: f.open, dup: true })}
          <div class="noprint">${shareButtonHtml('id="sh" style="width:100%"')}</div><button id="pr" class="big noprint" style="width:100%">${L('print')}</button>`
        : `<h1 class="pr-st">${F('find')}</h1>
          <label class="label">${L('karigar')}</label><select id="fk"><option value="">${F('allK')}</option>${kgs.map((k) => `<option value="${esc(k)}" ${ENG.nameKey(k) === ENG.nameKey(f.karigar || '') ? 'selected' : ''}>${esc(fmtName(k))}</option>`).join('')}</select>
          <div style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px"><span style="min-width:0"><label class="label">${A('dz')}</label><input id="fd" inputmode="numeric" data-nocalc value="${esc(f.design || '')}" autocomplete="off" style="width:100%"></span>
            <span style="min-width:0"><label class="label">${F('no')}</label><input id="fq" value="${esc(f.q || '')}" autocomplete="off" style="width:100%"></span></div>
          <div id="fl" style="display:grid;gap:8px;margin-top:8px"></div>`; }
  } else {
    const C = candidates(data, S.stage, S.type, S.karigar, S.date);
    const allD = cleanList(names['Design']), haveD = new Set(C.designs.map((x) => ENG.nameKey(x)));
    const giveFirst = S.type === 'I';   // Ankit 19 Dec: on Give the design number comes first — it can be picked before the stage
    const designOpts = (v) => !S.stage && !giveFirst ? opt([], v)
      : S.type === 'R' ? opt(C.designs.includes(v) || !v ? C.designs : C.designs.concat(v), v)
      : optG(C.designs, allD.filter((x) => !haveD.has(ENG.nameKey(x))), v, L('otherDesigns'));
    const kgList = cleanList(names['Karigar / Unit']), kgOpts = S.type === 'R' && S.stage
      ? optG(C.kgs, kgList.filter((x) => !C.kgs.includes(x)), S.karigar, L('otherKg')) : opt(kgList, S.karigar);
    let head0 = '';
    const blocks = S.designs.map((x, i) => {
      const rows0 = slipRows(data, x.design, S.stage, S.type, S.karigar, S.date), skc = isSkc() && !x.sample;
      if (skc) rows0.filter((r) => !r.part && r.sets).forEach((r) => { const key = r.colour + '|' + r.part; [x.qty, x.sz, x.bkr, x.szo].forEach((o) => { if (o) delete o[key]; }); });
      const rows = skc ? rows0.filter((r) => r.part || !r.sets) : rows0;
      const ffOn = S.type === 'I' && x.design && S.stage, dsAll = cleanList(names['Design']);
      const canPick = S.stage || giveFirst, hist = giveFirst && x.design && !x.sample && x.tab === 'hist';
      const pickHtml = `<div style="display:grid;gap:6px;min-width:0">
        <label class="label">${L('design')}</label>${canPick && (!x.design || giveFirst) ? `<input class="ds-q" data-dsq="${i}" placeholder="${esc(G('dsFind'))}" value="${esc(x.q || '')}" autocomplete="off">
          <div data-dsl="${i}">${dsCards(i, x.q || '', C, allD)}</div>` : ''}<select data-dz="${i}" ${canPick ? '' : 'disabled'}>${designOpts(x.design)}</select>${canPick ? (S.type === 'R' && !C.designs.length ? `<small>${L('nothingHere')}</small>` : '') : `<small>${L('stageFirst')}</small>`}
</div>`;
      const tabsHtml = `${giveFirst && !x.sample ? dfTabs(i, x, allOf(data, S.date)) : ''}${hist ? dfHistory(i, x, { bundles: allOf(data, S.date), today: S.date, redraw: draw }) : ''}`;
      const ffHtml = ffOn ? `<div style="display:grid;gap:6px;min-width:0"><label class="label">${G('fabFrom')}</label>
          <input class="ds-q" data-ffq="${i}" placeholder="${esc(G('ffFind'))}" value="${esc(x.ffq || '')}" autocomplete="off" style="width:100%">
          <div data-ffl="${i}">${ffSelect(i, x, dsAll, x.ffq || '')}</div></div>` : '';
      // design 0 of a Give sits on top of the slip (head0), before the stage; its card keeps everything else
      const top0 = giveFirst && i === 0;
      const smRow = `<div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><span style="display:inline-flex;border:1px solid var(--sand,#DCD9CA);border-radius:999px;overflow:hidden;background:#fff">${[[0, S.type === 'R' ? L('recLot') : L('lot')], [1, S.type === 'R' ? L('recSample') : L('sample')]].map(([v, t]) => `<button type="button" class="${(x.sample ? 1 : 0) === v ? 'on' : ''}" data-sm="${i}|${v}" style="border:0;border-radius:0;min-height:32px;padding:2px 16px;font-size:13px;font-weight:600;${(x.sample ? 1 : 0) === v ? 'background:var(--maroon,#0F3B33);color:#fff' : 'background:#fff;color:inherit'}">${t}</button>`).join('')}</span>
          ${x.design || S.designs.length > 1 ? xBtn(`data-dx="${i}"`, 'dx|' + i) : ''}</div>`;
      // 19 Dec (Ankit's saved page): on top the first design keeps its own Lot / Sample and remove button — no empty box further down
      const pickRow = `<div style="display:grid;grid-template-columns:${ffOn && !hist ? 'minmax(0,1fr) minmax(0,1fr)' : 'minmax(0,1fr)'};gap:8px;align-items:start">${pickHtml}${hist ? '' : ffHtml}</div>${top0 && !hist ? smRow : ''}${tabsHtml}`;
      if (top0) head0 = `<div class="card" data-dhead style="display:grid;gap:8px;border-radius:16px">${pickRow}</div>`;
      if (hist) return top0 ? '' : `<div class="card" data-dcard="${i}" style="display:grid;gap:10px;border-radius:16px">${pickRow}</div>`;
      // 2 Jan 2027 ("SKC final" mock, item 7): on an SKC of a RUNNING lot the info lines (colours made before, who did it last, holding now, unsold, sizes …)
      // sit behind one tap, so the products to give come first. A fresh lot keeps them open — its colours are picked from there.
      const offers = S.type === 'I' && S.stage ? dfOffers(i, x, { bundles: allOf(data, S.date), today: S.date, stage: S.stage, karigar: S.karigar, redraw: draw, planOf, availOf: dfAvail(x), armed: S.arm, canPlan: canOld() && !data.test }) : '';
      const nInfo = (offers.match(/class="df-o(?: amb)?"/g) || []).length, tuck = !!offers && rows.length > 0 && !x.sample && isSkc();   // only on an SKC: on a BKC the same lines start a new lot (colours made before, fill like the last lot)
      const infoHtml = tuck ? `<button type="button" class="gs-lnk" data-inf="${i}" data-infn="${nInfo}" style="justify-self:start${/class="df-o amb"/.test(offers) ? ';color:var(--amber,#9A4D08)' : ''}">${NEAT('info')} · ${nInfo} ${x.infOpen ? '▴' : '▾'}</button>${x.infOpen ? offers : ''}` : offers;
      const inner = `${x.sample ? `<small>${L('sampleNote')}</small>` : ''}
        ${x.design && S.stage && !x.sample && rows.length ? (S.type === 'I' ? lotHead(x, rows) + againstHtml(x, rows) : lotSummary(rows, x.qty)) + giveAllHtml(i, rows) : ''}
        ${x.design && S.stage ? (rows.length ? colGroups(shownRows(x, rows)).map(([c, rs]) => (colGroups(rows).length > 1 && rs.some((r) => r.have > 0)
          ? `<button type="button" class="gs-lnk" style="justify-self:start" data-ga="${i}|${esc(ENG.nameKey(c))}">${S.type === 'I' ? G('giveCol') : G('allCol')} · ${esc(fmtName(c))}</button>` : '')
          + (S.type === 'I' ? colHead(c, rs) : '')
          + (rs.find((r) => !r.part && r.sets) ? sizeHeader(i, x, rs.find((r) => !r.part && r.sets)) : '')
          + rs.map((r) => lineHtml(i, x, r)).join('')
          + (S.type === 'I' && !x.sample ? `<button type="button" class="gs-lnk" style="justify-self:start" data-ncc="${i}|${esc(c)}">+ ${NEAT('addP')}</button>` : '')).join('') + hiddenNote(i, x, rows) : (S.type === 'I' ? '' : `<small>${L('none')}</small>`)) : ''}
        ${S.type === 'I' && x.design && S.stage && !x.sample ? prevWarnHtml(i, x) : ''}${infoHtml}${newBlock(i, x, rows, names)}${oldBlock(i, x, names)}${refHtml(i, x, names)}`;
      if (top0) return inner.trim() ? `<div class="card" data-dcard="${i}" style="display:grid;gap:10px;border-radius:16px"><b data-dname style="font-size:15px">${L('design')} ${esc(x.design)}</b>${inner}</div>` : '';
      return `<div class="card" data-dcard="${i}" style="display:grid;gap:10px;border-radius:16px">
        ${pickRow}
        ${smRow}
        ${inner}
      </div>`;
    }).join('');
    const res = S.res, d0 = S.designs[0], histOnly = giveFirst && d0 && d0.design && !d0.sample && d0.tab === 'hist';
    // 2 Jan 2027 ("SKC final" mock, item 4): once karigar, stage, design and the slip number are filled, the top of a Give folds into one card of chips
    // with "Change"; the boxes stay on the page (hidden), so nothing typed is lost. The design box with its New / History tabs stays open above it.
    const topFold = giveFirst && !S.topOpen && !histOnly && !!(S.stage && S.karigar && d0 && d0.design && S.slipType && String(S.slip || '').trim());
    body = `${S.fromDraft ? `<div class="gs-amb" style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="flex:1">${G('unsaved')} — ${S.type === 'I' ? L('give') : L('back')} · ${S.designs.filter((x) => x.design).length} ${G('designs')}</b>
        <button type="button" class="chip" id="dk">${G('cont')}</button><button type="button" class="chip" id="dd">${G('discard')}</button></div>` : ''}<h1 class="pr-st">${S.type === 'I' ? L('give') : L('back')}</h1>${head0}${topFold ? `<div class="card" data-topcard style="display:flex;gap:6px;align-items:center;flex-wrap:wrap;border-radius:16px;padding:10px">
        ${[fmtName(S.karigar), stageName(S.stage), dmy(S.date), S.dueBack ? L('recvBy') + ' ' + dmy(S.dueBack) : '', [S.slipType, S.slip].filter(Boolean).join(' ')].filter(Boolean).map((t, k) => `<span data-tc="${k}" class="keepcase" style="background:var(--ivory,#F6F2E8);border-radius:999px;padding:4px 10px;font-size:13px;font-weight:600;overflow-wrap:anywhere">${esc(t)}</span>`).join('')}
        <button type="button" class="chip" data-topchg style="margin-left:auto">${NEAT('chg')}</button></div>` : ''}${topFold ? '<div data-topbox hidden>' : ''}`;
    if (!histOnly) body += `<label class="label">${L('stage')}</label><select id="st">${S.type === 'R' ? stageOpts(stages) : `<option value="">${L('pick')}</option>` + stages.map((x) => `<option value="${esc(x)}" ${x === S.stage ? 'selected' : ''}>${esc(stageName(x))}</option>`).join('')}</select>${chipRow('#st', stages.map((x) => { const c = chipCounts(data, S.date)[S.type === 'R' ? 'pend' : 'ready'][kn(x)]; return { v: x, t: stageName(x) + (c ? ' ' + fmtNum(Math.round(c)) : '') }; }), S.stage, { max: 12 })}
      <label class="label">${L('karigar')}</label><select id="kg">${kgOpts}</select>${S.stage ? chipRow('#kg', (S.type === 'R' ? C.kgs : (stageKarigars(KT, S.stage, kgList).length ? stageKarigars(KT, S.stage, kgList) : topKgs(data, S.stage, S.date, me && me.username))).map((k) => { const c = S.type === 'R' ? (chipCounts(data, S.date).kg[kn(S.stage) + '|' + kn(k)] || 0) : 0; return { v: k, t: fmtName(k) + (c ? ' ' + fmtNum(Math.round(c)) : '') }; }), S.karigar, { max: 40 }) : ''}
      ${hisHtml()}
      <div class="slip-hd" style="display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:8px">
        <span style="min-width:0"><label class="label">${S.type === 'R' ? L('oneD') : L('date')}</label><input id="dt" type="date" max="${todayIST()}" value="${esc(S.date)}" style="width:100%"></span>
        ${S.type === 'I' ? `<span style="min-width:0"><label class="label">${L('recvBy')}</label><input id="db" type="date" min="${esc(S.date)}" value="${esc(S.dueBack)}" style="width:100%"></span>` : ''}
        <span style="min-width:0"><label class="label">${L('stype')}</label><select id="sty" style="width:100%">${opt(names['Slip Type'], S.slipType, true)}</select>${chipRow('#sty', cleanList(names['Slip Type']), S.slipType, { max: 10 })}</span>
        <span style="min-width:0"><label class="label">${L('slip')}</label><input id="sl" value="${esc(S.slip)}" style="width:100%"></span></div>${topFold ? '</div>' : ''}
      ${blocks}<button id="ad">${L('addDesign')}</button>
      ${alterHtml(S, names, ALT)}
      <label class="label">${G('remark')}</label><input id="rm" maxlength="300" value="${esc(S.remark || '')}">
      ${res ? `<div class="card">${!res.ok && res.msg ? `<div class="msg">${esc(res.msg)}</div>` : ''}
        ${(res.warnings || []).length ? `<b>${L('warn')}</b><ul>${res.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
        ${(res.designs || [res]).filter((x) => x && x.plan).map((x) => `<div><b>${esc(x.design)}</b>${x.plan.map((p) => `<div>${esc(p.label)}: <b>${p.qty}</b> → ${esc(p.no)}</div>`).join('')}
          ${(x.fresh || []).map((f) => `<div>${esc(f.label)}: <b>${f.qty}</b> → ${f.to ? esc(jcShow(f.to, x.design)) : L('newLot')}</div>`).join('')}${(x.due || []).length ? `<div data-due-note style="margin-top:6px;color:var(--red);font-weight:600">${esc(SW('dueNote'))}</div>${x.due.map((f) => `<div style="color:var(--red)">${esc(f.label)}: <b>${f.qty}</b> ${esc(unitText(f.uom))}</div>`).join('')}` : ''}${lotBoxes(x)}</div>`).join('')}
        ${res.ok && !(res.warnings || []).length ? `<div style="color:var(--green)">${L('ok')}</div>` : ''}</div>` : ''}
      ${S.ask && S.ask.warnings ? `<div class="card" id="askc"><b>${L('warn')}</b><ul>${S.ask.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
        <button id="sa" class="btn-main big" style="width:100%">${L('saveAnyway')}</button></div>` : ''}
      ${S.ask && S.ask.lots ? S.ask.lots.map((x) => `<div class="card"><b>${esc(x.design)}</b> · ${L('whichLot')}
        <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${[...x.lots].sort((a, c) => String(a.date || '').localeCompare(String(c.date || '')) || String(a.no).localeCompare(String(c.no))).map((l, li) => `<button class="chip${li === 0 && x.lots.length > 1 ? ' on' : ''}" data-lot="${esc(x.design)}|${esc(l.no)}">${esc(jcShow(l.no, x.design))}${li === 0 && x.lots.length > 1 ? ' · ' + ({ hi: 'सबसे पुराना', bn: 'সবচেয়ে পুরনো' }[lang()] || 'oldest') : ''} · ${esc(l.sum)}</button>`).join('')}   
        <button class="chip" data-lot="${esc(x.design)}|new">${L('newLot')}</button></div></div>`).join('') : ''}
      ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
      <div class="gs-bar"><span><small>${S.type === 'I' ? G('givingNow') : G('recNow')}</small><br><b id="gtot">${totalNow()}</b></span>
        <button id="sv" class="btn-main big" ${S.saving ? 'disabled' : ''}>${S.saving ? L('saving') : L('save')}</button>
        <button id="svn" class="big" style="grid-column:1/-1;min-height:40px" ${S.saving ? 'disabled' : ''}>${NX('sn')}</button></div>`;
  }
  if (S.saved) {
    // Ankit 1 Dec: Share on WhatsApp is the main button after a save, then Print
    // Ankit 29 Dec 2026: the buttons come FIRST, right under "Saved" — staff did not find Print under the long slip
    body = `<div style="color:var(--green);font-weight:600">✓ ${L('saved')}</div>
      <div class="noprint">${shareButtonHtml('id="sh" style="width:100%"')}</div>
      <button id="pr" class="big noprint" style="width:100%">${L('print')}</button>
      <button id="nsk" class="big noprint" style="width:100%">${NX('same')}</button>
      <button id="ns" class="big noprint" style="width:100%">${L('newSlip')}</button>${slipView(S.saved)}`;
  }
  // the slip saved just before this one (Save + next): one green line on top, with Print; a tap shows that slip
  if (S.peek) body = `<button data-goback type="button" id="pb" class="chip noprint">‹ ${L('newSlip')}</button>${slipView(S.peek)}
      <div class="noprint">${shareButtonHtml('id="sh" style="width:100%"')}</div><button id="pr" class="big noprint" style="width:100%">${L('print')}</button>`;
  else if (!S.saved && !S.find && S.type && S.last && S.last.slip) body = `<div data-last style="display:flex;justify-content:space-between;gap:8px;align-items:center;color:var(--green);font-weight:600"><span style="min-width:0;overflow-wrap:anywhere">✓ ${L('saved')} ${esc(S.last.slip.doc || '')}</span>
      <button type="button" id="lp" class="chip">${L('print')}</button></div>` + body;
  root.innerHTML = `<i hidden data-route="give"></i>${topBar({ titleHtml: L('title'), back: 'data-goback id="bk"', backLabel: L('back2') })}
    <main class="pr-slip" data-calc-show style="padding:16px 12px;max-width:680px;margin:0 auto;display:grid;gap:10px">${body}</main><style>${BK_CSS}${PR_CSS}${CHIPS_CSS}${GIVE_CSS}${SLIP_CSS}${DF_CSS}</style>`;
  const $ = (s) => root.querySelector(s), on = (s, ev, f) => { const e = $(s); if (e) e[ev] = f; };
  root.oninput = root.onchange = () => draftPut();      // every typed number is kept in the draft (runs after the box's own handler)
  root.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { S.type = b.dataset.t; if (S.type === 'I' && !S.dueBack) S.dueBack = plusDays(S.date, 12); draw(); });
  on('#db', 'onchange', (e) => { S.dueBack = e.target.value; });
  root.querySelectorAll('[data-hs]').forEach((b) => b.onclick = () => { S.stage = b.dataset.hs; S.res = null; S.designs.forEach((x) => { x.nw = []; }); draw(); });
  root.querySelectorAll('[data-fl]').forEach((e) => e.onchange = () => { const [i, ...k] = e.dataset.fl.split('|'); const x = S.designs[+i]; x.flag = x.flag || {}; x.flag[k.join('|')] = e.value; S.err = ''; S.res = null; draftPut(); });
  root.querySelectorAll('[data-sz]').forEach((e) => e.oninput = () => { const p = e.dataset.sz.split('|'), i = +p[0], z = p.pop(), key = p.slice(1).join('|'), x = S.designs[i];
    e.value = e.value.replace(/[^0-9]/g, ''); x.sz = x.sz || {}; x.sz[key] = { ...(x.sz[key] || {}), [z]: e.value };
    const sum = SIZES.reduce((a, q) => a + (Number(x.sz[key][q]) || 0), 0); x.qty[key] = sum ? String(sum) : '';
    const box = root.querySelector(`[data-q="${CSS.escape(i + '|' + key)}"]`); if (box) { box.value = x.qty[key]; box.readOnly = sum > 0; }
    const bl = root.querySelector(`[data-bl="${CSS.escape(i + '|' + key)}"]`); if (bl) bl.textContent = S.type === 'I' ? ((x.left || {})[key] == null ? '–' : r3((x.left || {})[key] - sum)) : balOf(x.tg[key] || 0, sum);
    const gt = root.querySelector('#gtot'); if (gt) gt.textContent = totalNow();
    const st = root.querySelector(`[data-szt="${CSS.escape(i + '|' + key)}"]`); if (st) st.textContent = sum;
    S.res = null; draftPut(); });
  root.querySelectorAll('[data-szx]').forEach((b) => b.onclick = () => { const [i, ...k] = b.dataset.szx.split('|'), x = S.designs[+i], key = k.join('|'); (x.sz || {})[key] = {}; x.qty[key] = ''; (x.szo || {})[key] = false; S.res = null; draw(); });
  const oldOf = (e, a) => { const [i, j] = e.dataset[a].split('|').map(Number); return S.designs[i].old[j]; };
  root.querySelectorAll('[data-ola]').forEach((b) => b.onclick = () => { const x = S.designs[+b.dataset.ola]; x.old = [...(x.old || []), { colour: '', part: '', uom: 'PCS', qty: '' }]; S.res = null; draw(); });
  root.querySelectorAll('[data-olx]').forEach((b) => b.onclick = () => { const [i, j] = b.dataset.olx.split('|').map(Number); S.designs[i].old.splice(j, 1); S.res = null; draw(); });
  root.querySelectorAll('[data-olc]').forEach((e) => e.onchange = () => { oldOf(e, 'olc').colour = e.value; S.res = null; draftPut(); });
  root.querySelectorAll('[data-olp]').forEach((e) => e.onchange = () => { oldOf(e, 'olp').part = e.value; S.res = null; draftPut(); });
  root.querySelectorAll('[data-olu]').forEach((e) => e.onchange = () => { oldOf(e, 'olu').uom = e.value; S.res = null; draftPut(); });
  root.querySelectorAll('[data-olq]').forEach((e) => e.oninput = () => { noNeg(e); e.value = e.value.replace(/[^0-9.-]/g, ''); oldOf(e, 'olq').qty = e.value; S.res = null; draftPut();
    const gt = root.querySelector('#gtot'); if (gt) gt.textContent = totalNow(); });
  root.querySelectorAll('[data-sha]').forEach((b) => b.onclick = () => { S.designs[+b.dataset.sha].showAll = true; draw(); });
  root.querySelectorAll('[data-szo]').forEach((b) => b.onclick = () => { const [i, ...k] = b.dataset.szo.split('|'), x = S.designs[+i]; x.szo = { ...(x.szo || {}), [k.join('|')]: true }; draw(); });
  on('#rm', 'oninput', (ev) => { S.remark = ev.target.value.slice(0, 300); draftPut(); });
  on('#dd', 'onclick', () => { draftClear(); S = fresh(); draw(); });
  on('#dk', 'onclick', () => { S.fromDraft = false; draw(); });
  on('#bk', 'onclick', () => { if (S.peek) { S.peek = null; draw(); } else if (S.find && S.find.open) { S.find.open = null; draw(); } else if (S.find && !S.find.ext) { S.find = null; draw(); } else if (S.find) { root.oninput = root.onchange = null; onBack(); } else if (S.type) { draftClear(); S = fresh(); draw(); } else { root.oninput = root.onchange = null; onBack(); } });
  bindChips(root);
  on('#st', 'onchange', (e) => { S.stage = e.target.value; S.res = null; S.designs.forEach((x) => { x.nw = []; }); draw(); });
  on('#kg', 'onchange', (e) => { S.karigar = e.target.value; S.res = null; draw(); });
  on('#dt', 'onchange', (e) => { const was = S.date; S.date = e.target.value; if (S.slipDate && S.slipDate > S.date) S.slipDate = ''; if (S.type === 'I' && (!S.dueBack || S.dueBack === plusDays(was, 12))) S.dueBack = plusDays(S.date, 12); S.res = null; draw(); });
  on('#sty', 'onchange', (e) => { S.slipType = e.target.value; draw(); });
  on('#sl', 'oninput', (e) => { S.slip = e.target.value.replace(/[^0-9A-Za-z\/\-. ]/g, ''); });
  const rf = (e, a) => { const [i, j] = e.dataset[a].split('|').map(Number); return [S.designs[i], j]; };
  root.querySelectorAll('[data-rfa]').forEach((b) => b.onclick = () => { const x = S.designs[+b.dataset.rfa]; x.refs = (x.refs || []).concat([{ design: '', item: '', qty: '1' }]); S.res = null; draw();
    const all = root.querySelectorAll(`[data-rfd^="${+b.dataset.rfa}|"]`); if (all.length) all[all.length - 1].focus(); });
  root.querySelectorAll('[data-rfd]').forEach((e) => e.oninput = () => { const [x, j] = rf(e, 'rfd'); x.refs[j].design = e.value; S.err = ''; draftPut(); });
  root.querySelectorAll('[data-rfi]').forEach((e) => e.onchange = () => { const [x, j] = rf(e, 'rfi'); x.refs[j].item = e.value; draftPut(); });
  root.querySelectorAll('[data-rfq]').forEach((e) => e.oninput = () => { e.value = e.value.replace(/[^0-9]/g, ''); const [x, j] = rf(e, 'rfq'); x.refs[j].qty = e.value; draftPut(); });
  root.querySelectorAll('[data-rfx]').forEach((b) => b.onclick = () => { const [x, j] = rf(b, 'rfx'); x.refs.splice(j, 1); draw(); });
  on('#aa', 'onclick', () => { S.alter = (S.alter || []).concat([{ design: '', item: '', qty: '1' }]); S.res = null; draw(); const b = root.querySelectorAll('[data-ad]'); if (b.length) b[b.length - 1].focus(); });
  root.querySelectorAll('[data-ad]').forEach((e) => e.oninput = () => { S.alter[+e.dataset.ad].design = e.value; S.res = null; S.err = ''; });
  root.querySelectorAll('[data-ai]').forEach((e) => e.onchange = () => { S.alter[+e.dataset.ai].item = e.value; S.res = null; });
  root.querySelectorAll('[data-aq]').forEach((e) => e.oninput = () => { e.value = e.value.replace(/[^0-9]/g, ''); S.alter[+e.dataset.aq].qty = e.value; S.res = null; });
  root.querySelectorAll('[data-ax]').forEach((b) => b.onclick = () => { S.alter.splice(+b.dataset.ax, 1); S.res = null; draw(); });
  root.querySelectorAll('[data-ar]').forEach((e) => e.oninput = () => { e.value = e.value.replace(/[^0-9]/g, ''); S.altBack = S.altBack || {}; S.altBack[e.dataset.ar] = e.value; S.res = null; S.err = ''; });
  // design first (19 Dec): tabs under the design number + the offers. Each one only fills a box; nothing is saved here.
  root.querySelectorAll('[data-dft]').forEach((b) => b.onclick = () => { const [i, t] = b.dataset.dft.split('|'); S.designs[+i].tab = t === 'hist' ? 'hist' : ''; draw(); });
  root.querySelectorAll('[data-dfc]').forEach((b) => b.onclick = () => { const [i, ...c] = b.dataset.dfc.split('|'), x = S.designs[+i], colour = c.join('|'); if (!S.stage) return;
    if ((x.nw || []).some((n) => ENG.nameKey(n.colour || '') === ENG.nameKey(colour))) return;
    const blank = (x.nw || []).find((n) => !n.colour), n = blank || { colour: '', rows: [] }; n.colour = colour; n.keep = true; if (!n.rows || !n.rows.length) n.rows = startRows(x);
    if (!blank) x.nw = [...(x.nw || []), n]; S.res = null; draw(); });
  root.querySelectorAll('[data-dfl]').forEach((b) => b.onclick = () => { const i = +b.dataset.dfl, x = S.designs[i], key = 'dfl|' + i; if (!S.stage) return;
    const typed = (x.nw || []).some((n) => (n.rows || []).some((r) => r.qty !== '' && r.qty != null));
    if (typed && S.arm !== key) { S.arm = key; draw(); return; }
    const lb = lotsOfDesign(allOf(data, S.date), x.design).pop(); S.arm = ''; if (!lb) return;
    x.nw = repeatPreset(lb).colours.map((c) => { const rs = c.parts.filter((p) => !p.route.length || p.route[0] === S.stage).map((p) => ({ part: p.part, fabric: p.fabric || p.part, uom: p.uom || 'MTR', qty: '' }));
      return { colour: c.colour, keep: true, lot: c.lot ? String(c.lot) : '', rows: rs.length ? rs : startRows(x) }; });
    S.res = null; draw(); });
  root.querySelectorAll('[data-dfpz]').forEach((b) => b.onclick = () => { const x = S.designs[+b.dataset.dfpz]; x.planOn = !x.planOn; draw(); });
  root.querySelectorAll('[data-dfk]').forEach((b) => b.onclick = () => { S.karigar = b.dataset.dfk; S.res = null; draw(); });
  root.querySelectorAll('[data-dfd]').forEach((b) => b.onclick = () => { const n = Number(b.dataset.dfd); if (n > 0 && S.date) { S.dueBack = plusDays(S.date, n); draw(); } });
  root.querySelectorAll('[data-dfuse]').forEach((b) => b.onclick = () => { const [i, j, ...c] = b.dataset.dfuse.split('|'), n = S.designs[+i].nw[+j]; if (!n) return; n.colour = c.join('|'); n.keep = true; S.res = null; draw(); });
  root.querySelectorAll('[data-dfkeep]').forEach((b) => b.onclick = () => { const [i, j] = b.dataset.dfkeep.split('|'), n = S.designs[+i].nw[+j]; if (n) { n.keep = true; draw(); } });
  on('#ad', 'onclick', () => { S.designs.push({ design: '', sample: false, qty: {}, hold: {}, lot: '', colLots: {}, nw: [] }); draw(); });
  root.querySelectorAll('[data-dz]').forEach((e) => e.onchange = () => { S.designs[+e.dataset.dz] = { ...S.designs[+e.dataset.dz], design: e.value, qty: {}, hold: {}, nw: [], tab: '' }; S.res = null; draw(); });
  root.querySelectorAll('[data-dsq]').forEach((e) => e.oninput = () => { const i = +e.dataset.dsq, x = S.designs[i]; x.q = e.value;
    const C = candidates(data, S.stage, S.type, S.karigar, S.date), box = root.querySelector(`[data-dsl="${i}"]`);
    if (box) { box.innerHTML = dsCards(i, x.q, C, cleanList(pickNames(data)['Design'])); bindDs(); } });
  const bindDs = () => {
    root.querySelectorAll('[data-dsp]').forEach((b) => b.onclick = () => { const [i, ...d] = b.dataset.dsp.split('|'); S.designs[+i] = { ...S.designs[+i], design: d.join('|'), q: '', qty: {}, hold: {}, nw: [], tab: '' }; S.res = null; draw(); });
    root.querySelectorAll('[data-dss]').forEach((b) => b.onclick = () => { const st = stars(), d = b.dataset.dss; if (st.has(d)) st.delete(d); else st.add(d);
      try { localStorage.setItem('ruh.prod.star', JSON.stringify([...st])); } catch { /* full */ } b.classList.toggle('on', st.has(d)); b.textContent = st.has(d) ? '★' : '☆'; }); };
  bindDs();
  root.querySelectorAll('[data-sm]').forEach((b) => b.onclick = () => { const [i, v] = b.dataset.sm.split('|'); S.designs[+i].sample = v === '1'; S.res = null; draw(); });
  root.querySelectorAll('[data-ru]').forEach((b) => b.onclick = () => { const [i, ...rest] = b.dataset.ru.split('|'), m = rest.pop(), key = rest.join('|'), x = S.designs[+i];
    x.ru = x.ru || {}; if (x.ru[key] === m) return; x.ru[key] = m; x.qty[key] = ''; if (x.rq) delete x.rq[key]; if (x.bkr) delete x.bkr[key];
    try { localStorage.setItem(RU_KEY(S.stage), m); } catch { /* private mode */ } S.res = null; S.err = ''; draw(); });
  root.querySelectorAll('[data-rl]').forEach((e) => e.onchange = () => { const [i, ...k] = e.dataset.rl.split('|'), x = S.designs[+i]; x.rl = x.rl || {}; x.rl[k.join('|')] = e.value.replace(/[^0-9]/g, ''); x.qty[k.join('|')] = ''; if (x.rq) delete x.rq[k.join('|')]; draw(); });
  root.querySelectorAll('[data-bkk]').forEach((b) => { b.onpointerdown = (ev) => ev.preventDefault();   // the box keeps the cursor, so the key row stays
    b.onclick = () => { const id = b.dataset.bki, e = id.charAt(0) === 'n' && root.querySelector(`[data-nq="${CSS.escape(id.slice(1))}"]`) || root.querySelector(`[data-q="${CSS.escape(id)}"]`);
      if (!e || e.readOnly) return; e.value += b.dataset.bkk; e.focus(); try { e.setSelectionRange(e.value.length, e.value.length); } catch { /* number pads */ } e.oninput(); }; });
  root.querySelectorAll('[data-bp]').forEach((b) => b.onclick = () => { const id = b.dataset.bp, e = id.charAt(0) === 'n' && root.querySelector(`[data-nq="${CSS.escape(id.slice(1))}"]`) || root.querySelector(`[data-q="${CSS.escape(id)}"]`);
    if (!e || e.readOnly || !/\d$/.test(e.value)) { if (e) e.focus(); return; } e.value += '+'; e.focus(); try { e.setSelectionRange(e.value.length, e.value.length); } catch { /* number pads */ } e.oninput(); });
  root.querySelectorAll('[data-q]').forEach((e) => e.oninput = () => { const [i, ...k] = e.dataset.q.split('|');
    noNeg(e); const bk = bkRead(e.value); e.value = bk.raw; const x = S.designs[+i], key = k.join('|'), ra = (x.ra || {})[key], pm = !!(ra && ra.pcs), qv = pm ? String(pcsToNat(ra, Number(bk.qty) || 0) || '') : bk.qty; x.qty[key] = qv; x.bkr = x.bkr || {}; if (bk.raw.includes('+') || bk.calc) x.bkr[key] = bk.raw; else delete x.bkr[key];
    x.rq = x.rq || {}; if (pm) x.rq[key] = bk.raw; else delete x.rq[key]; bkShow(e.dataset.q, bk); S.res = null; S.ask = null; draftPut();
    const ak = root.querySelector('#askc'); if (ak) ak.remove();   // T1: an old "Save anyway" must never save changed numbers
    const tg = (x.tg || {})[key] || 0, left = (x.left || {})[key], q = Number(qv) || 0, give = S.type === 'I' && !x.sample, Q = (a) => root.querySelector(`[data-${a}="${CSS.escape(e.dataset.q)}"]`);
    { const sp = Q('lsp'); if (sp) { sp.textContent = splitTxt((x.split || {})[key], q); sp.style.display = q > 0 ? 'block' : 'none'; } }   // job card centre: which lot the pieces go to
    const bl = Q('bl'); if (bl) bl.textContent = give ? (left == null ? '–' : r3(left - q)) : pm ? (ra.havePcs ? Math.max(0, ra.havePcs - (Number(bk.qty) || 0)) : '–') : S.type === 'R' ? balOf(tg, qv) : '';
    const am = Q('am'); if (am) am.style.display = give && !(left != null && q > left) && q > ((x.av || {})[key] ?? Infinity) ? 'block' : 'none';
    const gt = root.querySelector('#gtot'); if (gt) gt.textContent = totalNow();
    const ho = root.querySelector(`[data-ho="${CSS.escape(e.dataset.q)}"]`); if (ho) ho.style.display = Number(qv) > 0 ? '' : 'none';
    const rx = root.querySelector(`[data-rx="${CSS.escape(e.dataset.q)}"]`); if (rx) rx.style.display = (Number(qv) || 0) > tg ? 'block' : 'none';
    const fx = Q('fx'); if (fx) { const o = left == null ? 0 : r3(q - left); fx.style.display = o > 0 ? 'flex' : 'none'; fx.querySelector('span').textContent = o; } });
  // P2 / P19 "Use all N", P4 "Give everything ready" / "Give all of this colour": fill the boxes, staff only check
  const fill = (x, keys) => { keys.forEach(([k, n]) => { if (!(n > 0)) return; x.qty[k] = String(n);
      // audit #8: the box, the lumps and the sizes always agree with what is queued (metres counted back in pieces show the pieces)
      if (x.bkr) delete x.bkr[k]; if (x.sz) delete x.sz[k];
      const ra = (x.ra || {})[k]; if (ra && ra.pcs) { const pc = ra.lot > 0 && ra.base > 0 ? (n === ra.have ? ra.havePcs : Math.round(n * ra.lot / ra.base)) : 0;
        x.rq = x.rq || {}; if (pc > 0) x.rq[k] = String(pc); else { delete x.rq[k]; x.ru[k] = 'NAT'; } } });
    S.res = null; S.ask = null; draw(); };
  root.querySelectorAll('[data-ua]').forEach((b) => b.onclick = () => { const [i, ...k] = b.dataset.ua.split('|'), n = Number(k.pop()); fill(S.designs[+i], [[k.join('|'), n]]); });
  root.querySelectorAll('[data-ga]').forEach((b) => b.onclick = () => { const [i, c] = b.dataset.ga.split('|'), x = S.designs[+i];
    fill(x, slipRows(data, x.design, S.stage, S.type, S.karigar, S.date).filter((r) => c === undefined || ENG.nameKey(r.colour) === c)
      .map((r) => [r.colour + '|' + r.part, S.type === 'I' ? Math.min(r.have, (x.av || {})[r.colour + '|' + r.part] ?? r.have) : r.have])); });
  root.querySelectorAll('[data-cs]').forEach((b) => b.onclick = () => save());
  // "Receive first": a fresh Receive slip for that karigar, job and design (asks before dropping numbers already typed on this slip)
  root.querySelectorAll('[data-prx]').forEach((b) => b.onclick = async () => { let a; try { a = JSON.parse(b.dataset.prx); } catch { return; }
    const typed = S.designs.some((x) => Object.values(x.qty || {}).some((v) => Number(v) > 0) || (x.nw || []).length);
    if (typed && !(await askLeave(true, root.querySelector('#sv')))) return;
    draftClear(); const o = fresh(); o.type = 'R'; o.stage = a[0]; o.karigar = a[1]; o.designs[0].design = a[2]; S = o; draw(); window.scrollTo(0, 0); });
  // the "Problem?" button shows / hides in place (a redraw here would swallow the tap on Check / Save)
  const hk = (e, a) => { const [i, ...k] = e.dataset[a].split('|'); const x = S.designs[+i]; x.hold = x.hold || {}; return [x.hold, k.join('|')]; };
  root.querySelectorAll('[data-ho]').forEach((b) => b.onclick = () => { const [H, k] = hk(b, 'ho'); H[k] = { qty: '', itype: '', what: '' }; draw(); });
  root.querySelectorAll('[data-hq]').forEach((e) => e.oninput = () => { noNeg(e); e.value = e.value.replace(/[^0-9.-]/g, ''); const [H, k] = hk(e, 'hq'); H[k].qty = e.value; S.res = null; });
  root.querySelectorAll('[data-hi]').forEach((e) => e.onchange = () => { const [H, k] = hk(e, 'hi'); H[k].itype = e.value; S.res = null; });
  root.querySelectorAll('[data-hw]').forEach((e) => e.oninput = () => { const [H, k] = hk(e, 'hw'); H[k].what = e.value; S.res = null; });
  const nk = (e, a) => e.dataset[a].split('|').map(Number);
  root.querySelectorAll('[data-inf]').forEach((b) => b.onclick = () => { const x = S.designs[+b.dataset.inf]; if (x) { x.infOpen = !x.infOpen; draw(); } });
  on('[data-topchg]', 'onclick', () => { S.topOpen = true; draw(); const f = root.querySelector('#kg'); if (f) f.scrollIntoView({ block: 'center' }); });
  root.querySelectorAll('[data-ncc]').forEach((b) => b.onclick = () => { const cut = b.dataset.ncc.indexOf('|'), x = S.designs[+b.dataset.ncc.slice(0, cut)];
    x.nw = [...(x.nw || []), { colour: b.dataset.ncc.slice(cut + 1), addTo: true, rows: [] }]; S.res = null; draw(); });
  root.querySelectorAll('[data-nc]').forEach((b) => b.onclick = () => { const x = S.designs[+b.dataset.nc]; x.nw = [...(x.nw || []), { colour: '', rows: [] }]; draw(); });
  // a cross removes at once when the block is empty; when numbers are already typed in it, the first tap asks ("Remove?") and the second removes
  const armed = (key, hasData, go) => { if (!hasData || S.arm === key) { S.arm = ''; go(); S.res = null; S.err = ''; draftPut(); draw(); } else { S.arm = key; draw(); } };
  const rowHas = (r) => Number(r.qty) > 0 || !!r.note, colHas = (n) => (n.rows || []).some(rowHas);
  root.querySelectorAll('[data-nx]').forEach((b) => b.onclick = () => { const [i, j] = nk(b, 'nx'); armed(`nx|${i}|${j}`, colHas(S.designs[i].nw[j]), () => S.designs[i].nw.splice(j, 1)); });
  root.querySelectorAll('[data-nrx]').forEach((b) => b.onclick = () => { const [i, j, k] = nk(b, 'nrx'); armed(`nrx|${i}|${j}|${k}`, rowHas(S.designs[i].nw[j].rows[k]), () => S.designs[i].nw[j].rows.splice(k, 1)); });
  root.querySelectorAll('[data-dx]').forEach((b) => b.onclick = () => { const i = +b.dataset.dx, x = S.designs[i];
    armed('dx|' + i, Object.keys(x.qty || {}).some((k) => Number(x.qty[k]) > 0) || (x.nw || []).some(colHas) || (x.refs || []).length > 0,
      () => { if (S.designs.length > 1) S.designs.splice(i, 1); else S.designs = fresh().designs; }); });
  root.onclick = (e) => { if (S && S.arm && !(e.target.closest && e.target.closest('[data-dx],[data-nx],[data-nrx],[data-dfl]'))) S.arm = ''; };
  // optional note under a line
  root.querySelectorAll('[data-nopen]').forEach((b) => b.onclick = () => { const [attr, ...rest] = b.dataset.nopen.split('|'), id = rest.join('|');
    if (attr === 'data-nnote') { const [i, j, k] = id.split('|').map(Number); S.designs[i].nw[j].rows[k].noteOpen = true; } else { const [i, ...kk] = id.split('|'), x = S.designs[+i]; x.noteOpen = x.noteOpen || {}; x.noteOpen[kk.join('|')] = true; }
    draw(); const e = root.querySelector(`[${attr}="${CSS.escape(id)}"]`); if (e) e.focus(); });
  root.querySelectorAll('[data-nnote]').forEach((e) => e.oninput = () => { const [i, j, k] = nk(e, 'nnote'); S.designs[i].nw[j].rows[k].note = e.value; draftPut(); });
  root.querySelectorAll('[data-lnote]').forEach((e) => e.oninput = () => { const [i, ...kk] = e.dataset.lnote.split('|'), x = S.designs[+i]; x.notes = x.notes || {}; x.notes[kk.join('|')] = e.value; draftPut(); });
  // Ankit 3 Dec 10:25: Copy a colour block — same parts, units and pieces; only the colour is left to pick (pieces can be changed)
  root.querySelectorAll('[data-ncp]').forEach((b) => b.onclick = () => { const [i, j] = nk(b, 'ncp'), x = S.designs[i], n = x.nw[j];
    x.nw.splice(j + 1, 0, { colour: '', lot: n.lot || '', rows: (n.rows || []).map((r) => ({ part: r.part, uom: r.uom, qty: '', ...(Number(r.tg) > 0 ? { tg: r.tg, tgAuto: false } : {}), ...(r.tgOff ? { tgOff: true } : {}), ...(r.fabric ? { fabric: r.fabric } : {}) })) });   // 29 Dec: all products and To give are copied; Given now starts blank (the new colour has its own lumps)
    S.res = null; draw(); const sel = root.querySelector(`[data-ncs="${i}|${j + 1}"]`); if (sel) { sel.scrollIntoView({ block: 'center' }); sel.focus(); } });
  root.querySelectorAll('[data-ncs]').forEach((e) => e.onchange = () => { const [i, j] = nk(e, 'ncs'), x = S.designs[i], n = x.nw[j];
    n.colour = e.value; n.keep = false;
    if (!n.rows || !n.rows.length) n.rows = stageCountsParts(data, S.stage) ? partsFor(data, x.design, S.stage).map((p) => ({ part: p.part, uom: p.uom, qty: '' })) : [{ part: '', uom: 'PCS', qty: '' }];
    S.res = null; draw(); });
  root.querySelectorAll('[data-fsq]').forEach((e) => e.oninput = () => { const k = e.value.trim().toLowerCase(), box = root.querySelector(`[data-fsl="${CSS.escape(e.dataset.fsq)}"]`);
    if (box) { box.querySelectorAll('[data-fsp]').forEach((b) => { b.hidden = !!k && !b.textContent.toLowerCase().includes(k); }); box.hidden = false; } });
  root.querySelectorAll('[data-fst]').forEach((b) => b.onclick = () => { const box = root.querySelector(`[data-fsl="${CSS.escape(b.dataset.fst)}"]`), q = root.querySelector(`[data-fsq="${CSS.escape(b.dataset.fst)}"]`); if (!box || !q) return;
    const open = q.hidden; q.hidden = !open; box.hidden = !open; if (open) { q.value = ''; box.querySelectorAll('[data-fsp]').forEach((x) => { x.hidden = false; }); q.focus(); } });
  root.querySelectorAll('[data-fsp]').forEach((b) => b.onclick = () => { const [i, j, kind, ...rest] = b.dataset.fsp.split('|'), n = S.designs[+i].nw[+j], v = rest.join('|');
    if (kind === 'P') n.rows.push({ part: v, uom: 'PCS', qty: '' }); else { const [f, u] = v.split('|'); n.rows.push({ part: f, fabric: f, uom: UOMS.includes(u) ? u : 'MTR', qty: '', ...(b.dataset.fpo ? { po: b.dataset.fpo } : {}) }); }   // job card centre: where this fabric came from goes with the give
    S.res = null; draw(); });
  const bindFf = () => root.querySelectorAll('[data-ff]').forEach((e) => e.onchange = () => { S.designs[+e.dataset.ff].fabricFrom = e.value; S.res = null; draw(); });
  bindFf();
  root.querySelectorAll('[data-ffq]').forEach((e) => e.oninput = () => { const i = +e.dataset.ffq, x = S.designs[i]; x.ffq = e.value;
    const box = root.querySelector(`[data-ffl="${i}"]`); if (box) { box.innerHTML = ffSelect(i, x, cleanList(pickNames(data)['Design']), x.ffq); bindFf(); } });
  root.querySelectorAll('[data-nu]').forEach((e) => e.onchange = () => { const [i, j, k] = nk(e, 'nu'); S.designs[i].nw[j].rows[k].uom = e.value; S.res = null; });
  root.querySelectorAll('[data-nl]').forEach((e) => e.onchange = () => { const [i, j] = nk(e, 'nl'); e.value = e.value.replace(/[^0-9]/g, ''); const n = S.designs[i].nw[j]; lotScale(n, n.lot, e.value); n.lot = e.value; S.res = null; draftPut(); draw(); });
  root.querySelectorAll('[data-nfl]').forEach((e) => e.onchange = () => { const [i, j, k] = nk(e, 'nfl'); S.designs[i].nw[j].rows[k].flag = e.value; S.err = ''; S.res = null; });
  // one place to redraw a new line's numbers (Due, the red "over" line, the amber "short" line, the total)
  const nUpd = (id) => { const [i, j, k] = id.split('|').map(Number), n = S.designs[i].nw[j], r = n.rows[k], tg = newTg(n, r), q = Number(r.qty) || 0, Q = (a) => root.querySelector(`[data-${a}="${CSS.escape(id)}"]`);
    const d = Q('nd'); if (d) { d.textContent = tg ? r3(tg - q) : '–'; d.style.color = tg && q > tg ? 'var(--red)' : ''; }
    const f = Q('nfx'); if (f) { f.style.display = tg && q > tg ? 'flex' : 'none'; f.querySelector('span').textContent = r3(q - tg); }
    const a = Q('nam'); if (a) a.style.display = !(tg && q > tg) && a.dataset.av !== '' && q > 0 && q > Number(a.dataset.av) ? 'block' : 'none';
    const gt = root.querySelector('#gtot'); if (gt) gt.textContent = totalNow(); };
  root.querySelectorAll('[data-nq]').forEach((e) => e.oninput = () => { const [i, j, k] = nk(e, 'nq'); noNeg(e); const bk = bkRead(e.value); e.value = bk.raw;
    const n = S.designs[i].nw[j], rr = n.rows[k]; rr.qty = bk.qty; rr.qAuto = false; if (bk.raw.includes('+') || bk.calc) rr.bkr = bk.raw; else delete rr.bkr; bkShow('n' + e.dataset.nq, bk);
    // Given now fills To give while To give is empty (or was filled by itself) and the Actual lot does not already set it
    if ((!(Number(rr.tg) > 0) || rr.tgAuto) && (rr.tgOff || !((rr.uom || 'PCS') === 'PCS' && Number(n.lot) > 0))) { rr.tg = Number(bk.qty) > 0 ? bk.qty : ''; rr.tgAuto = true; const t = root.querySelector(`[data-ntg="${CSS.escape(e.dataset.nq)}"]`); if (t) t.value = rr.tg; }
    S.res = null; draftPut(); nUpd(e.dataset.nq); });
  root.querySelectorAll('[data-ntg]').forEach((e) => e.oninput = () => { const [i, j, k] = nk(e, 'ntg'); e.value = e.value.replace(/[^0-9.]/g, ''); const rr = S.designs[i].nw[j].rows[k]; rr.tg = e.value; rr.tgAuto = false; rr.tgOff = e.value === ''; if (rr.tgWas != null) { rr.tgHand = true; const w = root.querySelector(`[data-nwas="${CSS.escape(e.dataset.ntg)}"]`); if (w) w.innerHTML = wasHtml(rr); }
    // To give fills Given now while Given now is empty (or was filled by itself)
    if (rr.qty === '' || rr.qty == null || rr.qAuto) { rr.qty = e.value; rr.qAuto = true; delete rr.bkr; const g = root.querySelector(`[data-nq="${CSS.escape(e.dataset.ntg)}"]`); if (g) g.value = e.value; bkShow('n' + e.dataset.ntg, bkRead(e.value)); }
    S.res = null; draftPut(); nUpd(e.dataset.ntg); });
  // Ankit 3 Dec 12:39: the Check button is gone — Save runs the same rules and says what is wrong
  on('#sv', 'onclick', () => { S.nextAfter = false; save(false); });
  const lotIn = (attr, field) => root.querySelectorAll(`[data-${attr}]`).forEach((e) => {
    const [i, c] = e.dataset[attr === 'lp' ? 'lp' : attr === 'le' ? 'le' : 'lw'].split('|'), k = ENG.nameKey(c), x = S.designs[+i];
    const set = () => { x.colLots[k] = { ...(x.colLots[k] || { why: '' }), colour: c, [field]: field === 'why' ? e.value : e.value.replace(/[^0-9]/g, '') }; };
    if (field === 'why') e.onchange = set; else { e.oninput = () => { e.value = e.value.replace(/[^0-9]/g, ''); set(); }; e.onchange = () => { set(); draw(); }; }
  });
  lotIn('lp', 'po'); lotIn('le', 'exp'); lotIn('lw', 'why');
  on('#sa', 'onclick', () => save(true));
  on('#pr', 'onclick', () => printPage());
  on('#fs', 'onclick', () => { S.find = { karigar: '', design: '', q: '', list: null }; draw(); findRun(true); });
  on('#fk', 'onchange', (e) => { S.find.karigar = e.target.value; findRun(true); });
  on('#fd', 'oninput', (e) => { S.find.design = e.target.value; findRun(); });
  on('#fq', 'oninput', (e) => { S.find.q = e.target.value; findRun(); });
  on('#fb', 'onclick', () => { S.find.open = null; draw(); });
  if (S.find && !S.find.open) findList();
  on('#sh', 'onclick', (e) => { const x = (S.peek && S.peek.slip) || (S.find && S.find.open) || (S.saved && S.saved.slip) || {}, lot = ((x.lines || []).find((l) => l.lot) || {}).lot || x.doc || '';
    const kind = x.type === 'R' ? 'receive slip' : 'give slip';
    shareChooser(e.currentTarget, { getEl: () => root.querySelector('.slip'), css: SLIP_CSS, name: `Ruh ${String(lot).replace(/\//g, '-')} ${kind}`,
      title: `${x.type === 'R' ? L('backSlip') : L('giveSlip')} ${x.doc || ''}`, text: `Ruh · ${x.type === 'R' ? L('backSlip') : L('giveSlip')} ${x.doc || ''} · ${fmtName(x.karigar || '')} · ${dmy(x.date)}` }); });
  on('#ns', 'onclick', () => { draftClear(); S = fresh(); draw(); });
  on('#nsk', 'onclick', () => carryOn(S.saved && S.saved.sent, null));
  on('#svn', 'onclick', () => { S.nextAfter = true; save(false); });
  on('#lp', 'onclick', () => { S.peek = S.last; draw(); window.scrollTo(0, 0); });
  on('#pb', 'onclick', () => { S.peek = null; draw(); });
  root.querySelectorAll('[data-lot]').forEach((b) => b.onclick = () => { const [dz, no] = b.dataset.lot.split('|');
    S.designs.forEach((x) => { if (sameDz(x.design, dz)) x.lot = no; }); S.ask = null; save(true); });
}

/** Ankit 3 Dec 08:23 — work is never blocked: a Give of more than is available (stock short, or stock not set yet) saves at once.
 *  The line is marked with the amber 'Stock short' flag, and the lot is picked by itself: the lot the line belongs to, or the design's only open lot.
 *  Only when a design has several open lots and the line fits none of them does the form still ask "which lot?" — shown right at the Save button. */
export const SHORT_FLAG = 'Stock short';
export function shortFix(state = S, d = data) {
  if (state.type !== 'I' || !state.stage) return;
  state.designs.forEach((x) => { if (!x.design || x.sample) return;
    const rows = slipRows(d, x.design, state.stage, 'I', state.karigar, state.date), lots = new Set(), all = new Set(); x.short = {};
    rows.forEach((r) => { (r.lots || []).forEach((n) => all.add(n)); const k = `${r.colour}|${r.part}`, q = Number(x.qty[k]) || 0;
      if (q > (Number(r.have) || 0)) { x.short[k] = 1; (r.lots || []).forEach((n) => lots.add(n)); } });
    if (!x.lot && Object.keys(x.short).length) { const pickFrom = lots.size ? lots : all; if (pickFrom.size === 1) x.lot = [...pickFrom][0]; } });
}
/** Save: the server runs the same live code; it may ask "save anyway?" (warnings) or "which lot?" first */
async function save(confirm, again) {
  if (S.saving) return;
  // Receive never more than the karigar has (rulebook "No double saves"; the database refuses it too) — say it now, not after Save
  if (minusIn()) { S.err = L('noNeg'); draw(); return; }
  // an alter / reference row with a design and pieces but no item picked is never dropped silently (items come from the master list only)
  if (S.type === 'I' && [].concat(S.alter || [], ...S.designs.map((x) => (x.sample && x.refs) || [])).some((a) => String(a.design || '').trim() && Number(a.qty) > 0 && !a.item)) { S.err = A('pickItem'); draw(); return; }
  // audit #8: pieces typed for metres but no lot pieces to turn them into metres — ask, never drop the line silently
  if (S.type === 'R' && S.designs.some((x) => !x.sample && Object.keys(x.rq || {}).some((k) => (x.ru || {})[k] === 'PCS' && Number(bkRead(x.rq[k]).qty) > 0 && !(Number(x.qty[k]) > 0)))) { S.err = RL('lotPcs'); draw(); return; }
  const over = overReceive();
  if (over.length) { S.err = onlyHas(over[0], ''); draw(); return; }
  if (alterOver()) { S.err = A('over'); draw(); return; }
  if (isSkc() && S.designs.some((x) => !x.sample && (x.nw || []).some((n) => n.colour && !n.addTo))) { S.err = NEAT('needBkc'); draw(); return; }
  if (S.type === 'I' && S.designs.some((x) => !x.sample && (x.nw || []).some((n) => (n.rows || []).some((r) => { const t = newTg(n, r); return t && Number(r.qty) > t && !r.flag; })))) { S.err = L('pickWhy'); draw(); return; }
  if (S.type === 'I' && S.designs.some((x) => !x.sample && Object.keys(x.qty).some((k) => Number(x.qty[k]) > ((x.left || {})[k] ?? Infinity) && !(x.flag || {})[k]))) { S.err = L('pickWhy'); draw(); return; }
  shortFix();
  S.saving = true; S.err = ''; draw();
  try {
    const r = await saveDoor('production', 'slip', { ...payload(S), confirm: !!confirm });
    S.saving = false;
    if (r.ok) { const sentNow = payload(S), goNext = !!S.nextAfter; S.saved = { ...r, sent: sentNow }; dfPlanSave(S.designs, r); S.ask = null; S.res = null; draftClear(); altAt = 0;
      if (goNext) carryOn(sentNow, { ...r, sent: sentNow }); else draw();
      if (onSaved) onSaved().then((d) => { if (d) data = d; }).catch(() => { }); return; }
    if (r.needConfirm) S.ask = { warnings: r.warnings || [] };
    else if (r.needLot) { const ask = r.designs || [{ design: (S.designs[0] || {}).design, lots: r.lots || [] }];
      // one open lot only: there is nothing to choose — take it and save (never a second question for a short give)
      if (!again && ask.length && ask.every((a) => (a.lots || []).length === 1)) { ask.forEach((a) => S.designs.forEach((x) => { if (sameDz(x.design, a.design) && !x.lot) x.lot = a.lots[0].no; })); return save(confirm, true); }
      S.ask = { lots: ask }; }
    else S.err = r.msg || L('err');
  } catch (e) { S.saving = false; S.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
  const see = root && (root.querySelector('#askc') || root.querySelector('[data-lot]') || root.querySelector('.msg')); if (see && see.scrollIntoView) see.scrollIntoView({ block: 'center' });
}

/** the live preview (nothing is saved) */
export function check(state = S, d = data, user = me) {
  const lv = { 'Super Admin': 'Super Admin', Admin: 'Admin', 'General Manager': 'Admin', Owner: 'Admin', Manager: 'Manager', 'Department Head': 'Manager', Employee: 'Employee', Staff: 'Employee', Viewer: 'Viewer' }[user && user.level] || 'Employee';   // new level names = the same rank
  const run = liveRunner(d, { user: { u: user ? user.username : '', r: lv, n: user ? user.name : '' }, today: todayIST(), dropdowns: namesFrom(d) });
  return run.slip({ ...payload(state), preview: true });
}
/** new-colour rows of one design block, as live slip rows (colour · part · unit · qty) */
export function newRows(x) {
  const out = [];
  (x.nw || []).forEach((n) => { if (!n.colour) return; (n.rows || []).forEach((r) => {
    // Ankit 29 Dec 2026: To give filled, Given now blank = the product is saved as DUE (still to give), not dropped
    if ((r.qty === '' || r.qty == null) && r.part && Number(newTg(n, r)) > 0) { out.push({ colour: n.colour, part: r.part, uom: r.uom || 'PCS', qty: '', due: true, toGive: String(newTg(n, r)), ...(r.fabric ? { fabric: r.fabric } : {}), ...(r.po ? { po: String(r.po) } : {}) }); return; }
    if (r.qty !== '' && r.qty != null) { const tg = newTg(n, r), ls = Number(n.lot) || 0;
    out.push({ colour: n.colour, part: r.part || '', uom: r.uom || 'PCS', qty: r.qty, ...(r.fabric ? { fabric: r.fabric } : {}), ...(r.po ? { po: String(r.po) } : {}), ...(tg ? { toGive: String(tg) } : {}), ...(r.flag ? { flag: r.flag } : {}), ...(bkRead(r.bkr || '').text ? { breakup: bkRead(r.bkr).text } : {}), ...(String(r.note || '').trim() ? { note: String(r.note).trim().slice(0, 120) } : {}), ...(tg || ls ? { disp: { n: r3(tg), g: 0, l: r3(ls) } } : {}) }); } }); });
  // repeat lines of one colour: the same colour + part + unit typed twice goes as ONE line with the quantities added (the save refuses the same colour and part twice)
  const by = {}, merged = [];
  out.forEach((r) => { const k = `${ENG.nameKey(r.colour)}|${ENG.nameKey(r.part)}|${r.uom}`, a = by[k];
    if (!a) { by[k] = { ...r }; merged.push(by[k]); return; }
    if (r.note) a.note = [a.note, r.note].filter(Boolean).join(' · ').slice(0, 120);
    if (a.breakup || r.breakup) a.breakup = `${a.breakup || a.qty} + ${r.breakup || r.qty}`;
    const sum = Number(a.qty) + Number(r.qty); a.qty = Number.isFinite(sum) ? String(Math.round(sum * 1000) / 1000) : a.qty;
    if (a.toGive && r.toGive) a.toGive = String(Number(a.toGive) + Number(r.toGive));
    if (a.disp && r.disp) a.disp = { n: r3((Number(a.disp.n) || 0) + (Number(r.disp.n) || 0)), g: r3((Number(a.disp.g) || 0) + (Number(r.disp.g) || 0)), l: Number(a.disp.l) || Number(r.disp.l) || 0 }; });
  return merged;
}
/** the slip as the live saveSlip expects it (the same body for the check and for the save) */
/** T1 03:10: a minus sign is never dropped silently — it stays in the box with "Cannot be minus." under it; Check / Save refuse it */
function noNeg(e) {
  const at = e.closest('.bk-g') || e, neg = /^\s*-/.test(e.value) || Number(bkRead(e.value).qty) < 0 || (/-/.test(e.value) && !bkRead(e.value).calc), n = at.nextElementSibling, has = n && n.classList && n.classList.contains('negw');
  if (neg && !has) { const m = document.createElement('small'); m.className = 'negw'; m.style.cssText = 'display:block;color:var(--red)'; m.textContent = L('noNeg'); at.insertAdjacentElement('afterend', m); }
  if (!neg && has) n.remove();
  return neg;
}
export function payload(state) {
  const designs = state.designs.filter((x) => x.design).map((x) => ({ design: x.design, sample: x.sample, lot: x.lot, colLots: x.colLots, ...(x.fabricFrom ? { fabricFrom: x.fabricFrom } : {}), ...(isSkc(state) && !x.sample && x.against ? { against: String(x.against) } : {}),
    rows: Object.keys(x.qty).filter((k) => x.qty[k] !== '').map((k) => { const [colour, part] = k.split('|'), h = (x.hold || {})[k];
      // hold: the live code needs "what was wrong"; staff only pick the problem, so the note defaults to the problem's name
      // Ankit 15 Dec: when a fabric line is received in pieces mode, the "Problem?" quantity is typed in pieces too — convert it to the
      // line's native unit with the same lot ratio as the received qty, so the server's "hold <= received" check and the balance stay in one unit.
      const pmH = state.type === 'R' && (x.ru || {})[k] === 'PCS' && (x.ra || {})[k];
      const holdQty = h ? (pmH ? String(r3(pcsToNat((x.ra || {})[k], Number(h.qty) || 0))) : h.qty) : '';
      const hold = state.type === 'R' && !x.sample && h && Number(h.qty) > 0 ? { qty: holdQty, itype: h.itype, what: (h.what || '').trim() || h.itype, photo: '' } : null;
      const row = { colour, part, qty: x.qty[k] }; if (String((x.notes || {})[k] || '').trim()) row.note = String(x.notes[k]).trim().slice(0, 120); { const b = bkRead((x.bkr || {})[k] || ''), pq = state.type === 'R' && (x.ru || {})[k] === 'PCS' && (x.rq || {})[k] ? Number(bkRead(x.rq[k]).qty) || 0 : 0;
        if (pq > 0) { row.altQty = String(pq); row.altUom = 'PCS'; if (b.text) row.breakup = b.text; } else if (b.text && b.qty === String(r3(Number(x.qty[k])))) row.breakup = b.text; }
      if (hold) row.hold = hold;
      const sz = (x.sz || {})[k]; if (!x.sample && sz) { const o = {}; SIZES.forEach((z) => { if (Number(sz[z]) > 0) o[z] = sz[z]; }); if (Object.keys(o).length) row.sizes = o; }
      if (state.type === 'I' && !x.sample) { const tg = (x.left || {})[k]; if (tg != null && Number(tg) > 0) row.toGive = String(tg); if ((x.flag || {})[k]) row.flag = x.flag[k]; else if ((x.short || {})[k]) row.flag = SHORT_FLAG;
        // display-only slip meta (Ankit 17 Dec): the lot's target, what was given before it, and the lot size — for the printed slip only, no engine field
        const nd = Number((x.need || {})[k]) || 0, gb = Number((x.gaveB || {})[k]) || 0, ls = Number((x.lotSz || {})[k]) || 0; if (nd || gb || ls) row.disp = { n: r3(nd), g: r3(gb), l: r3(ls) }; }
      return row; })
      .concat(state.type === 'I' ? newRows(x) : [])
      .concat(!x.sample && (state.type === 'R' || state.type === 'I') ? (x.old || []).filter((o) => o.colour && Number(o.qty) > 0).map((o) => ({ colour: o.colour, part: o.part || '', uom: o.part ? o.uom || 'PCS' : 'PCS', qty: o.qty, old: true })) : []) }));
  // a TEST design or TEST lot is always a TEST slip (TEST- numbers, TEST tables), whoever saves it — even on LIVE Production
  alterLines(state, ALT).forEach((a) => designs.push(a));
  const test = designs.some((x) => /^TEST-/i.test(String(x.design || '')) || /^TEST-/i.test(String(x.lot || '')));
  return { type: state.type, stage: state.stage, karigar: state.karigar, date: state.date, remark: (state.remark || '').trim(), ...(state.type === 'R' && (oneDate(state) ? state.date : state.slipDate) ? { slipDate: oneDate(state) ? state.date : state.slipDate } : {}), dueBack: state.type === 'I' ? state.dueBack || '' : '', slip: state.slip, slipType: state.slipType, designs, ...(test ? { test: true } : {}) };
}

/** Ankit 1 Dec (saves under 2 s): wake the server's Give / Receive function before Save is tapped — a plain GET, no data, at most once a minute */
let warmAt = 0;
export function warmSlip() { if (Date.now() - warmAt < 60e3) return; warmAt = Date.now(); try { fetch(SUPA_URL + '/functions/v1/production?do=warm').catch(() => {}); } catch (_) { /* best effort */ } }
export function openSlip(el, d, person, goBack, saved, preset) {
  warmSlip(); loadAlt(true); loadNoEntry();   // 2 Jan 2027: the no-entry mark reads which fabric came on closed POs (once a minute at most; no redraw)
  root = el; data = d; me = person; onBack = goBack; onSaved = saved || null;
  if (preset && preset.find) { S = { ...fresh(), find: { karigar: preset.find.karigar || '', design: preset.find.design || '', q: '', list: null, ext: true } }; draw(); findRun(true); return; }
  const dr = draftGet();   // a half-filled slip always wins over a shortcut (never lose typed work)
  S = !dr && preset ? { ...fresh(), ...preset, dueBack: preset.type === 'I' ? plusDays(todayIST(), 12) : '' } : dr ? { ...fresh(), ...dr, fromDraft: !!dr.type, designs: (dr.designs || []).map((x) => ({ hold: {}, colLots: {}, qty: {}, nw: [], sz: {}, flag: {}, tg: {}, ...x })) } : fresh();
  S.designs.forEach((x) => { x.tab = ''; });   // a slip always opens on New lot, never on History
  draw();
}
