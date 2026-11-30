// Production — Give / Take back (one slip). Staff pick from lists and type only numbers.
// Every check and every split across lots is the live app's own code (live_slip.js via sheets.js), run on the phone.
// Save sends the same slip to the server, which runs the same live code again inside one transaction (TEST rows during the pilot)
// and gives back the slip to print (Ruh logo, slip number, every line with its lot).
import { howTo } from '../../shared/clean.js';
import { save as saveOnce, saveDoor } from '../../shared/save.js';
import { computeAll, partsFor, stageCountsParts } from './data.js';
import { ENG } from './engine.js';
import { liveRunner, namesFrom, pickNames } from './sheets.js';
import { lang, pick } from '../../shared/words.js';
import { fn } from '../../shared/auth.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, unitText, fmtName } from '../../shared/format.js';

const W = {
  en: { give: 'Give', back: 'Receive', stage: 'Stage', karigar: 'Karigar / unit', design: 'Design no.', pick: 'Pick…', slip: 'Slip no.', stype: 'Slip type',
    date: 'Date', lot: 'Lot', sample: 'Sample', ready: 'ready', has: 'has', check: 'Check', save: 'Save',
    goes: 'Goes to', newLot: 'New lot', whichLot: 'Add the new pieces to which lot?', lotSize: 'Lot size (pcs)', warn: 'Please check', none: 'Nothing to give or receive here.', otherDesigns: 'Other designs (new lot)', otherKg: 'Others (nothing with them here)', nothingHere: 'Nobody has goods at this stage.', stageFirst: 'Pick the stage first.',
    back2: 'Back', addDesign: '+ Design', sampleNote: 'Sample lines do not touch lots.', ok: 'All right.', title: 'Give / Receive',
    poLot: 'PO lot (pcs)', expLot: 'Expected lot (pcs)', why: 'Why different?', saveAnyway: 'Save anyway', saving: 'Saving…', saved: 'Saved', print: 'Print / PDF', newSlip: 'New slip', giveSlip: 'Give slip', backSlip: 'Receive slip',
    by: 'Entered by', qtyH: 'Qty', partH: 'Part', colourH: 'Colour', lotH: 'Lot', designH: 'Design', test: 'TEST – practice only', err: 'Could not save. Please try again.',
    signin: 'Please sign in again.', stage2: 'Stage', karigar2: 'Karigar',
    problem: 'Problem?', holdQty: 'Pcs with problem', itype: 'What problem', note: 'Note (if needed)', held: 'on hold', newCol: '+ New colour', addPart: '+ Part', colour: 'Colour', unit: 'Unit', pieces: 'pieces', remove: 'Remove', newColNote: 'New pieces of a colour (new lot). Type only numbers.' },
  hi: { give: 'देना', back: 'प्राप्त', stage: 'स्टेज', karigar: 'कारीगर / यूनिट', design: 'डिज़ाइन नं.', pick: 'चुनें…', slip: 'स्लिप नं.', stype: 'स्लिप टाइप',
    date: 'तारीख', lot: 'लॉट', sample: 'सैंपल', ready: 'तैयार', has: 'के पास', check: 'जाँचें', save: 'सेव',
    goes: 'जाएगा', newLot: 'नया लॉट', whichLot: 'नए पीस किस लॉट में जोड़ें?', lotSize: 'लॉट साइज़ (पीस)', warn: 'कृपया देखें', none: 'यहाँ देने या प्राप्त करने को कुछ नहीं।', otherDesigns: 'बाकी डिज़ाइन (नया लॉट)', otherKg: 'बाकी (इनके पास यहाँ कुछ नहीं)', nothingHere: 'इस स्टेज पर किसी के पास माल नहीं।', stageFirst: 'पहले स्टेज चुनें।',
    back2: 'वापस', addDesign: '+ डिज़ाइन', sampleNote: 'सैंपल लाइन लॉट को नहीं छूती।', ok: 'सब ठीक।', title: 'देना / प्राप्त करें',
    poLot: 'PO लॉट (पीस)', expLot: 'असली लॉट (पीस)', why: 'अलग क्यों?', saveAnyway: 'फिर भी सेव करें', saving: 'सेव हो रहा है…', saved: 'सेव हो गया', print: 'प्रिंट / PDF', newSlip: 'नई स्लिप', giveSlip: 'देने की स्लिप', backSlip: 'प्राप्त माल की स्लिप',
    by: 'किसने भरा', qtyH: 'मात्रा', partH: 'पार्ट', colourH: 'रंग', lotH: 'लॉट', designH: 'डिज़ाइन', test: 'टेस्ट – सिर्फ़ अभ्यास', err: 'सेव नहीं हुआ। फिर कोशिश करें।',
    signin: 'फिर से साइन इन करें।', stage2: 'स्टेज', karigar2: 'कारीगर',
    problem: 'खराबी?', holdQty: 'खराब पीस', itype: 'क्या खराबी', note: 'नोट (ज़रूरत हो तो)', held: 'रोके गए', newCol: '+ नया रंग', addPart: '+ पार्ट', colour: 'रंग', unit: 'यूनिट', pieces: 'पीस', remove: 'हटाएँ', newColNote: 'किसी रंग के नए पीस (नया लॉट)। सिर्फ़ नंबर लिखें।' },
  bn: { give: 'দেওয়া', back: 'গ্রহণ', stage: 'স্টেজ', karigar: 'কারিগর / ইউনিট', design: 'ডিজাইন নং', pick: 'বাছুন…', slip: 'স্লিপ নং', stype: 'স্লিপ টাইপ',
    date: 'তারিখ', lot: 'লট', sample: 'স্যাম্পল', ready: 'তৈরি', has: 'এর কাছে', check: 'যাচাই', save: 'সেভ',
    goes: 'যাবে', newLot: 'নতুন লট', whichLot: 'নতুন পিস কোন লটে যোগ হবে?', lotSize: 'লট সাইজ (পিস)', warn: 'দয়া করে দেখুন', none: 'এখানে দেওয়া বা গ্রহণের কিছু নেই।', otherDesigns: 'অন্য ডিজাইন (নতুন লট)', otherKg: 'অন্যরা (এখানে কিছু নেই)', nothingHere: 'এই স্টেজে কারও কাছে মাল নেই।', stageFirst: 'আগে স্টেজ বাছুন।',
    back2: 'ফিরে যান', addDesign: '+ ডিজাইন', sampleNote: 'স্যাম্পল লাইন লটে যায় না।', ok: 'সব ঠিক।', title: 'দেওয়া / গ্রহণ',
    poLot: 'PO লট (পিস)', expLot: 'আসল লট (পিস)', why: 'আলাদা কেন?', saveAnyway: 'তবুও সেভ করুন', saving: 'সেভ হচ্ছে…', saved: 'সেভ হয়েছে', print: 'প্রিন্ট / PDF', newSlip: 'নতুন স্লিপ', giveSlip: 'দেওয়ার স্লিপ', backSlip: 'গ্রহণের স্লিপ',
    by: 'কে লিখেছে', qtyH: 'পরিমাণ', partH: 'পার্ট', colourH: 'রং', lotH: 'লট', designH: 'ডিজাইন', test: 'টেস্ট – শুধু অনুশীলন', err: 'সেভ হয়নি। আবার চেষ্টা করুন।',
    signin: 'আবার সাইন ইন করুন।', stage2: 'স্টেজ', karigar2: 'কারিগর',
    problem: 'সমস্যা?', holdQty: 'সমস্যার পিস', itype: 'কী সমস্যা', note: 'নোট (দরকার হলে)', held: 'আটকে রাখা', newCol: '+ নতুন রং', addPart: '+ পার্ট', colour: 'রং', unit: 'ইউনিট', pieces: 'পিস', remove: 'সরান', newColNote: 'কোনো রঙের নতুন পিস (নতুন লট)। শুধু নম্বর লিখুন।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const opt = (list, v) => `<option value="">${L('pick')}</option>` + list.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');

/** what this design has at this stage: rows to fill (colour · part · ready / with the karigar) */
export function slipRows(d, design, stage, type, karigar, today) {
  if (!design || !stage) return [];
  const all = computeAll(d, today), SI = {};
  (d.stages || []).forEach((s) => { SI[s.stage] = { name: s.stage, order: Number(s.sort) || 0, mode: s.mode || 'Part-wise' }; });
  const k = ENG.nameKey(design);
  const lots = all.filter((b) => ENG.nameKey(b.job.design) === k && !['Completed', 'Force Closed', 'Cancelled'].includes(b.job.status))
    .sort((a, b) => (a.job.date < b.job.date ? -1 : a.job.date > b.job.date ? 1 : a.job.no < b.job.no ? -1 : 1));
  const st = Object.keys(SI).find((s) => s.toLowerCase() === String(stage).toLowerCase()) || stage;
  return ENG.slipUnits(lots, st, type, SI).map((u) => ({ colour: u.colour, part: u.part, uom: u.uom,
    have: Math.round(u.chunks.reduce((a, c) => a + (type === 'I' ? c.ready : ENG.kPend(c.K, karigar)), 0) * 1000) / 1000 }))
    .filter((r) => type === 'I' || r.have > 0);
}


/** Which designs (and karigars) make sense on this slip, worked out once per stage / type / karigar.
 *  Take back: only designs this karigar still holds at this stage; only karigars holding something here.
 *  Give: designs with goods ready for this stage first; every other design after them (a new lot can start anywhere). */
let _cand = { key: '', designs: [], kgs: [] };
function candidates(d, stage, type, karigar, today) {
  const key = [stage, type, karigar, today, (d.ver || '')].join('|');
  if (_cand.key === key) return _cand;
  const out = { key, designs: [], kgs: [] };
  if (stage) {
    const all = computeAll(d, today), SI = {};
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
const optG = (first, rest, v, head2) => `<option value="">${L('pick')}</option>` + first.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')
  + (rest.length ? `<optgroup label="${esc(head2)}">${rest.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('')}</optgroup>` : '');

const UOMS = ['PCS', 'MTR', 'SETS'];
/** Give: new pieces of a colour that has no open lot here yet (live Give screen "new lot" rows): pick the colour, the usual parts
 *  of this design come by themselves (each with its unit), type only numbers; "+ Part" adds another part from the list. */
function newBlock(i, x, rows, names) {
  if (S.type !== 'I' || !x.design || !S.stage) return '';
  const used = new Set(rows.map((r) => ENG.nameKey(r.colour))), byParts = stageCountsParts(data, S.stage);
  const nw = x.nw || [];
  const cols = (names['Colour'] || []).filter((c) => !used.has(ENG.nameKey(c)));
  return `${nw.map((n, j) => {
    const taken = new Set(nw.filter((m, q) => q !== j).map((m) => ENG.nameKey(m.colour)));
    const list = cols.filter((c) => !taken.has(ENG.nameKey(c)));
    const have = new Set((n.rows || []).map((r) => ENG.nameKey(r.part)));
    return `<div style="display:grid;gap:6px;background:#F7F1E6;border-radius:8px;padding:8px">
      ${howTo(esc(L('newColNote')))}
      <div style="display:flex;gap:8px;align-items:center"><select style="flex:1" data-ncs="${i}|${j}">${opt(list, n.colour)}</select>
        <button class="chip" data-nx="${i}|${j}">${L('remove')}</button></div>
      ${n.colour ? (n.rows || []).map((r, k) => `<div style="display:flex;gap:8px;align-items:center">
        <span style="flex:1"><b>${esc(n.colour)}</b> · ${r.part ? esc(fmtName(r.part)) : L('pieces')}</span>
        ${r.part ? `<select style="width:84px" data-nu="${i}|${j}|${k}">${UOMS.map((u) => `<option ${u === r.uom ? 'selected' : ''}>${u}</option>`).join('')}</select>` : ''}
        <input inputmode="decimal" style="width:96px" data-nq="${i}|${j}|${k}" value="${esc(r.qty || '')}"></div>`).join('') : ''}
      ${n.colour && byParts ? `<select data-np="${i}|${j}"><option value="">${L('addPart')}</option>${(names['Part'] || []).filter((p) => !have.has(ENG.nameKey(p))).map((p) => `<option>${esc(p)}</option>`).join('')}</select>` : ''}
    </div>`; }).join('')}
    ${cols.length > nw.length ? `<button class="chip" style="justify-self:start" data-nc="${i}">${L('newCol')}</button>` : ''}`;
}

let S = null, root = null, data = null, me = null, onBack = null, onSaved = null;
// Draft (Common Points: unsent work is kept): a half-filled slip stays on this phone until it is saved or a new slip is started.
// It is per person and only for today; nothing goes to the server until Save.
const DK = () => 'ruh.slipDraft.' + ((me && me.username) || '');
const draftGet = () => { try { const x = JSON.parse(localStorage.getItem(DK()) || 'null'); return x && x.day === todayIST() ? x.s : null; } catch { return null; } };
const draftPut = () => { try { if (S && S.type && !S.saved) localStorage.setItem(DK(), JSON.stringify({ day: todayIST(), s: { ...S, res: null, ask: null, saving: false, err: '' } })); } catch { } };
const draftClear = () => { try { localStorage.removeItem(DK()); } catch { } };
const fresh = () => ({ type: '', stage: '', karigar: '', date: todayIST(), slip: '', slipType: '', designs: [{ design: '', sample: false, qty: {}, hold: {}, lot: '', colLots: {}, nw: [] }], res: null,
  ask: null, saving: false, saved: null, err: '' });
const dmy = (d) => fmtDate(d);

// live LOT_WHY_ (reason when the expected lot is not the PO lot)
const WHY = { en: ['Fabric short', 'Fabric extra', 'Cutting waste', 'Rejected fabric', 'Changed by Ankit', 'Other'],
  hi: ['कपड़ा कम', 'कपड़ा ज़्यादा', 'कटिंग में बर्बादी', 'कपड़ा रिजेक्ट', 'अंकित ने बदला', 'और कुछ'],
  bn: ['কাপড় কম', 'কাপড় বেশি', 'কাটিংয়ে নষ্ট', 'কাপড় বাতিল', 'অঙ্কিত বদলেছেন', 'অন্য কিছু'] };
// live "Quality Issue Type" list (Details For Dropdown); used only until the synced list arrives with the data
const ISSUES = ['STITCHING FAULT', 'EMBROIDERY FAULT', 'COLOUR / DYE MISMATCH', 'STAIN / DAMAGE', 'MEASUREMENT'];
/** Take back: quality hold for one line (live "hold" on a receive row): pcs with a problem + what problem (picked) + optional note */
function holdBox(i, key, x) {
  if (S.type !== 'R' || x.sample || !x.qty[key]) return '';
  const h = (x.hold || {})[key];
  if (!h) return `<button class="chip" style="justify-self:start" data-ho="${i}|${esc(key)}">${L('problem')}</button>`;
  const list = (data.lists && data.lists['Quality Issue Type']) || ISSUES;
  return `<div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;background:#FFF6E5;border-radius:8px;padding:8px">
    <span><small>${L('holdQty')}</small><input inputmode="decimal" data-hq="${i}|${esc(key)}" value="${esc(h.qty || '')}"></span>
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

/** the printed slip (Ruh logo, number, every line with its lot); window.print() makes the PDF */
function slipView(r) {
  const x = r.slip || {};
  return `<div class="slip">
    ${r.test ? `<div class="testband">${L('test')}</div>` : ''}
    <div style="display:flex;align-items:center;gap:12px;margin:8px 0"><img src="./ruh-logo.png" alt="Ruh" style="height:44px">
      <div style="flex:1"><div class="ttl" style="font-size:16px">${x.type === 'R' ? L('backSlip') : L('giveSlip')}</div><b style="font-size:16px">${esc(x.doc)}</b></div>
      <div style="text-align:right">${L('date')}: <b>${dmy(x.date)}</b></div></div>
    <div>${L('stage2')}: <b>${esc(fmtName(x.stage))}</b> · ${L('karigar2')}: <b>${esc(fmtName(x.karigar))}</b>${x.slipNo ? ` · ${esc(x.slipType)} ${L('slip')} <b>${esc(x.slipNo)}</b>` : ''}</div>
    <table style="margin-top:10px"><tr><th>${L('designH')}</th><th>${L('lotH')}</th><th>${L('colourH')}</th><th>${L('partH')}</th><th class="n">${L('qtyH')}</th></tr>
      ${(x.lines || []).map((l) => `<tr><td>${esc(l.design)}</td><td>${l.sample ? L('sample') : esc(l.lot)}</td><td>${esc(fmtName(l.colour))}</td><td>${esc(fmtName(l.part))}</td>
        <td class="n"><b>${l.qty}</b> ${esc(unitText(l.uom))}${l.flag ? `<br><small>${esc(l.flag)}</small>` : ''}</td></tr>`).join('')}</table>
    <div style="margin-top:12px;display:flex;justify-content:space-between"><small>${L('by')}: ${esc(fmtName(x.by))}</small><small>Ruh</small></div></div>`;
}

function draw() {
  draftPut();
  setTitle('Production', S.type === 'I' ? 'Give' : S.type === 'R' ? 'Receive' : 'Give / Receive');
  const names = pickNames(data);
  const stages = (data.stages || []).filter((s) => s.active !== false).sort((a, b) => (a.sort || 0) - (b.sort || 0)).map((s) => s.stage);
  let body = '';
  if (!S.type) {
    body = `<button class="btn-main big" data-t="I" style="width:100%;height:72px">${L('give')}</button>
            <button class="big" data-t="R" style="width:100%;height:72px">${L('back')}</button>`;
  } else {
    const C = candidates(data, S.stage, S.type, S.karigar, S.date);
    const allD = cleanList(names['Design']), haveD = new Set(C.designs.map((x) => ENG.nameKey(x)));
    const designOpts = (v) => !S.stage ? opt([], v)
      : S.type === 'R' ? opt(C.designs.includes(v) || !v ? C.designs : C.designs.concat(v), v)
      : optG(C.designs, allD.filter((x) => !haveD.has(ENG.nameKey(x))), v, L('otherDesigns'));
    const kgList = cleanList(names['Karigar / Unit']), kgOpts = S.type === 'R' && S.stage
      ? optG(C.kgs, kgList.filter((x) => !C.kgs.includes(x)), S.karigar, L('otherKg')) : opt(kgList, S.karigar);
    const blocks = S.designs.map((x, i) => {
      const rows = slipRows(data, x.design, S.stage, S.type, S.karigar, S.date);
      return `<div class="card" style="display:grid;gap:8px">
        <label class="label">${L('design')}</label><select data-dz="${i}" ${S.stage ? '' : 'disabled'}>${designOpts(x.design)}</select>${S.stage ? (S.type === 'R' && !C.designs.length ? `<small>${L('nothingHere')}</small>` : '') : `<small>${L('stageFirst')}</small>`}
        <div class="langs" style="justify-content:flex-start"><button class="chip ${x.sample ? '' : 'on'}" data-sm="${i}|0">${L('lot')}</button>
          <button class="chip ${x.sample ? 'on' : ''}" data-sm="${i}|1">${L('sample')}</button></div>
        ${x.sample ? `<small>${L('sampleNote')}</small>` : ''}
        ${x.design && S.stage ? (rows.length ? rows.map((r) => { const key = r.colour + '|' + r.part; return `
          <div style="display:flex;gap:8px;align-items:center"><span style="flex:1"><b>${esc(fmtName(r.colour))}</b>${r.part ? ' · ' + esc(fmtName(r.part)) : ''}<br>
            <small>${S.type === 'I' ? L('ready') : esc(S.karigar) + ' ' + L('has')}: ${r.have} ${esc(unitText(r.uom))}</small></span>
            <input inputmode="decimal" style="width:96px" data-q="${i}|${esc(key)}" value="${esc(x.qty[key] || '')}"></div>${holdBox(i, key, x)}`; }).join('') : (S.type === 'I' ? '' : `<small>${L('none')}</small>`)) : ''}
        ${newBlock(i, x, rows, names)}
      </div>`;
    }).join('');
    const res = S.res;
    body = `<div class="label">${S.type === 'I' ? L('give') : L('back')}</div>
      <label class="label">${L('stage')}</label><select id="st">${opt(stages, S.stage)}</select>
      <label class="label">${L('karigar')}</label><select id="kg">${kgOpts}</select>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px">
        <span><label class="label">${L('date')}</label><input id="dt" type="date" max="${todayIST()}" value="${esc(S.date)}"></span>
        <span><label class="label">${L('stype')}</label><select id="sty">${opt(names['Slip Type'], S.slipType)}</select></span>
        <span><label class="label">${L('slip')}</label><input id="sl" inputmode="numeric" value="${esc(S.slip)}"></span></div>
      ${blocks}<button id="ad">${L('addDesign')}</button>
      ${res ? `<div class="card">${!res.ok && res.msg ? `<div class="msg">${esc(res.msg)}</div>` : ''}
        ${(res.warnings || []).length ? `<b>${L('warn')}</b><ul>${res.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>` : ''}
        ${(res.designs || [res]).filter((x) => x && x.plan).map((x) => `<div><b>${esc(x.design)}</b>${x.plan.map((p) => `<div>${esc(p.label)}: <b>${p.qty}</b> → ${esc(p.no)}</div>`).join('')}
          ${(x.fresh || []).map((f) => `<div>${esc(f.label)}: <b>${f.qty}</b> → ${L('newLot')}</div>`).join('')}${lotBoxes(x)}</div>`).join('')}
        ${res.ok && !(res.warnings || []).length ? `<div style="color:var(--green)">${L('ok')}</div>` : ''}</div>` : ''}
      ${S.ask && S.ask.warnings ? `<div class="card"><b>${L('warn')}</b><ul>${S.ask.warnings.map((w) => `<li>${esc(w)}</li>`).join('')}</ul>
        <button id="sa" class="btn-main big" style="width:100%">${L('saveAnyway')}</button></div>` : ''}
      ${S.ask && S.ask.lots ? S.ask.lots.map((x) => `<div class="card"><b>${esc(x.design)}</b> · ${L('whichLot')}
        <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${x.lots.map((l) => `<button class="chip" data-lot="${esc(x.design)}|${esc(l.no)}">${esc(l.no)} · ${esc(l.sum)}</button>`).join('')}
        <button class="chip" data-lot="${esc(x.design)}|new">${L('newLot')}</button></div></div>`).join('') : ''}
      ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
      <button id="ck" class="big" style="width:100%">${L('check')}</button>
      <button id="sv" class="btn-main big" style="width:100%" ${S.saving ? 'disabled' : ''}>${S.saving ? L('saving') : L('save')}</button>`;
  }
  if (S.saved) {
    body = `<div style="color:var(--green);font-weight:600">✓ ${L('saved')}</div>${slipView(S.saved)}
      <button id="pr" class="btn-main big noprint" style="width:100%">${L('print')}</button>
      <button id="ns" class="big noprint" style="width:100%">${L('newSlip')}</button>`;
  }
  root.innerHTML = `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="ttl">${L('title')}</span><button id="bk">${L('back2')}</button></header>
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">${body}</main>`;
  const $ = (s) => root.querySelector(s), on = (s, ev, f) => { const e = $(s); if (e) e[ev] = f; };
  root.oninput = root.onchange = () => draftPut();      // every typed number is kept in the draft (runs after the box's own handler)
  root.querySelectorAll('[data-t]').forEach((b) => b.onclick = () => { S.type = b.dataset.t; draw(); });
  on('#bk', 'onclick', () => { if (S.type) { draftClear(); S = fresh(); draw(); } else { root.oninput = root.onchange = null; onBack(); } });
  on('#st', 'onchange', (e) => { S.stage = e.target.value; S.res = null; S.designs.forEach((x) => { x.nw = []; }); draw(); });
  on('#kg', 'onchange', (e) => { S.karigar = e.target.value; S.res = null; draw(); });
  on('#dt', 'onchange', (e) => { S.date = e.target.value; S.res = null; });
  on('#sty', 'onchange', (e) => { S.slipType = e.target.value; });
  on('#sl', 'oninput', (e) => { S.slip = e.target.value.replace(/[^0-9A-Za-z\/\-. ]/g, ''); });
  on('#ad', 'onclick', () => { S.designs.push({ design: '', sample: false, qty: {}, hold: {}, lot: '', colLots: {}, nw: [] }); draw(); });
  root.querySelectorAll('[data-dz]').forEach((e) => e.onchange = () => { S.designs[+e.dataset.dz] = { ...S.designs[+e.dataset.dz], design: e.value, qty: {}, hold: {}, nw: [] }; S.res = null; draw(); });
  root.querySelectorAll('[data-sm]').forEach((b) => b.onclick = () => { const [i, v] = b.dataset.sm.split('|'); S.designs[+i].sample = v === '1'; S.res = null; draw(); });
  root.querySelectorAll('[data-q]').forEach((e) => e.oninput = () => { const [i, ...k] = e.dataset.q.split('|');
    e.value = e.value.replace(/[^0-9.]/g, ''); S.designs[+i].qty[k.join('|')] = e.value; S.res = null; draftPut(); });
  root.querySelectorAll('[data-q]').forEach((e) => { e.onchange = () => { if (S.type === 'R') draw(); }; });   // shows the "Problem?" button
  const hk = (e, a) => { const [i, ...k] = e.dataset[a].split('|'); const x = S.designs[+i]; x.hold = x.hold || {}; return [x.hold, k.join('|')]; };
  root.querySelectorAll('[data-ho]').forEach((b) => b.onclick = () => { const [H, k] = hk(b, 'ho'); H[k] = { qty: '', itype: '', what: '' }; draw(); });
  root.querySelectorAll('[data-hq]').forEach((e) => e.oninput = () => { e.value = e.value.replace(/[^0-9.]/g, ''); const [H, k] = hk(e, 'hq'); H[k].qty = e.value; S.res = null; });
  root.querySelectorAll('[data-hi]').forEach((e) => e.onchange = () => { const [H, k] = hk(e, 'hi'); H[k].itype = e.value; S.res = null; });
  root.querySelectorAll('[data-hw]').forEach((e) => e.oninput = () => { const [H, k] = hk(e, 'hw'); H[k].what = e.value; S.res = null; });
  const nk = (e, a) => e.dataset[a].split('|').map(Number);
  root.querySelectorAll('[data-nc]').forEach((b) => b.onclick = () => { const x = S.designs[+b.dataset.nc]; x.nw = [...(x.nw || []), { colour: '', rows: [] }]; draw(); });
  root.querySelectorAll('[data-nx]').forEach((b) => b.onclick = () => { const [i, j] = nk(b, 'nx'); S.designs[i].nw.splice(j, 1); S.res = null; draw(); });
  root.querySelectorAll('[data-ncs]').forEach((e) => e.onchange = () => { const [i, j] = nk(e, 'ncs'), x = S.designs[i], n = x.nw[j];
    n.colour = e.value;
    if (!n.rows || !n.rows.length) n.rows = stageCountsParts(data, S.stage) ? partsFor(data, x.design, S.stage).map((p) => ({ part: p.part, uom: p.uom, qty: '' })) : [{ part: '', uom: 'PCS', qty: '' }];
    S.res = null; draw(); });
  root.querySelectorAll('[data-np]').forEach((e) => e.onchange = () => { if (!e.value) return; const [i, j] = nk(e, 'np'); S.designs[i].nw[j].rows.push({ part: e.value, uom: 'PCS', qty: '' }); S.res = null; draw(); });
  root.querySelectorAll('[data-nu]').forEach((e) => e.onchange = () => { const [i, j, k] = nk(e, 'nu'); S.designs[i].nw[j].rows[k].uom = e.value; S.res = null; });
  root.querySelectorAll('[data-nq]').forEach((e) => e.oninput = () => { const [i, j, k] = nk(e, 'nq'); e.value = e.value.replace(/[^0-9.]/g, ''); S.designs[i].nw[j].rows[k].qty = e.value; S.res = null; draftPut(); });
  on('#ck', 'onclick', () => { S.res = check(); S.ask = null; S.err = ''; draw(); });
  on('#sv', 'onclick', () => save(false));
  const lotIn = (attr, field) => root.querySelectorAll(`[data-${attr}]`).forEach((e) => {
    const [i, c] = e.dataset[attr === 'lp' ? 'lp' : attr === 'le' ? 'le' : 'lw'].split('|'), k = ENG.nameKey(c), x = S.designs[+i];
    const set = () => { x.colLots[k] = { ...(x.colLots[k] || { why: '' }), colour: c, [field]: field === 'why' ? e.value : e.value.replace(/[^0-9]/g, '') }; };
    if (field === 'why') e.onchange = set; else { e.oninput = () => { e.value = e.value.replace(/[^0-9]/g, ''); set(); }; e.onchange = () => { set(); draw(); }; }
  });
  lotIn('lp', 'po'); lotIn('le', 'exp'); lotIn('lw', 'why');
  on('#sa', 'onclick', () => save(true));
  on('#pr', 'onclick', () => window.print());
  on('#ns', 'onclick', () => { draftClear(); S = fresh(); draw(); });
  root.querySelectorAll('[data-lot]').forEach((b) => b.onclick = () => { const [dz, no] = b.dataset.lot.split('|');
    S.designs.forEach((x) => { if (x.design === dz) x.lot = no; }); S.ask = null; save(true); });
}

/** Save: the server runs the same live code; it may ask "save anyway?" (warnings) or "which lot?" first */
async function save(confirm) {
  if (S.saving) return;
  S.saving = true; S.err = ''; draw();
  try {
    const r = await saveDoor('production', 'slip', { ...payload(S), confirm: !!confirm });
    S.saving = false;
    if (r.ok) { S.saved = r; S.ask = null; S.res = null; draftClear(); draw(); if (onSaved) onSaved().then((d) => { if (d) data = d; }).catch(() => { }); return; }
    if (r.needConfirm) S.ask = { warnings: r.warnings || [] };
    else if (r.needLot) S.ask = { lots: r.designs || [{ design: (S.designs[0] || {}).design, lots: r.lots || [] }] };
    else S.err = r.msg || L('err');
  } catch (e) { S.saving = false; S.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
}

/** the live preview (nothing is saved) */
export function check(state = S, d = data, user = me) {
  const lv = { 'Super Admin': 'Super Admin', Admin: 'Admin', Manager: 'Manager', Employee: 'Employee', Viewer: 'Viewer' }[user && user.level] || 'Employee';
  const run = liveRunner(d, { user: { u: user ? user.username : '', r: lv, n: user ? user.name : '' }, today: todayIST(), dropdowns: namesFrom(d) });
  return run.slip({ ...payload(state), preview: true });
}
/** new-colour rows of one design block, as live slip rows (colour · part · unit · qty) */
export function newRows(x) {
  const out = [];
  (x.nw || []).forEach((n) => { if (!n.colour) return; (n.rows || []).forEach((r) => { if (r.qty !== '' && r.qty != null) out.push({ colour: n.colour, part: r.part || '', uom: r.uom || 'PCS', qty: r.qty }); }); });
  return out;
}
/** the slip as the live saveSlip expects it (the same body for the check and for the save) */
export function payload(state) {
  const designs = state.designs.filter((x) => x.design).map((x) => ({ design: x.design, sample: x.sample, lot: x.lot, colLots: x.colLots,
    rows: Object.keys(x.qty).filter((k) => x.qty[k] !== '').map((k) => { const [colour, part] = k.split('|'), h = (x.hold || {})[k];
      // hold: the live code needs "what was wrong"; staff only pick the problem, so the note defaults to the problem's name
      const hold = state.type === 'R' && !x.sample && h && Number(h.qty) > 0 ? { qty: h.qty, itype: h.itype, what: (h.what || '').trim() || h.itype, photo: '' } : null;
      return hold ? { colour, part, qty: x.qty[k], hold } : { colour, part, qty: x.qty[k] }; })
      .concat(state.type === 'I' ? newRows(x) : []) }));
  return { type: state.type, stage: state.stage, karigar: state.karigar, date: state.date, slip: state.slip, slipType: state.slipType, designs };
}

export function openSlip(el, d, person, goBack, saved) {
  root = el; data = d; me = person; onBack = goBack; onSaved = saved || null;
  const dr = draftGet();
  S = dr ? { ...fresh(), ...dr, designs: (dr.designs || []).map((x) => ({ hold: {}, colLots: {}, qty: {}, nw: [], ...x })) } : fresh();
  draw();
}
