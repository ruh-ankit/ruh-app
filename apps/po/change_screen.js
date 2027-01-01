// Purchase Order — Edit a PO and Cancel an item (live requestEdit / receiveLine Cancel · Part Cancel).
// Edit: dates, Order By (picked from the list), and per line qty / rate / lot pieces (numbers only), colour / item picked from lists.
// Only the boxes that were changed are sent; the server works out old → new and runs the live checks.
// Cancel: all pending or some (number), who stopped it and why are picked from lists. Staff send a request; the Super Admin's save is final.
// During the pilot everything goes to the server's TEST rows.
import { orderByList } from './allpos.js';
import { askLeave } from '../../shared/back.js';
import { save as saveOnce, saveDoor, poTest } from './po_save.js';
import { rpc } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { setTitle } from '../../shared/title.js';
import { topBar } from '../../shared/clean.js';
import { fmtNum, fmtQty, unitText, fmtName } from '../../shared/format.js';

const W = {
  en: { less: 'can\'t be less than {n} (already came)', edit: 'Edit PO', cancel: 'Cancel item', back: 'Back', poDate: 'PO date', exp: 'Expected', orderBy: 'Order by', qty: 'Qty', rate: 'Rate', lot: 'Lot pcs',
    colour: 'Colour', item: 'Item', save: 'Save', saveReq: 'Send for approval', saving: 'Saving…', nothing: 'Nothing changed yet', pend: 'pending',
    all: 'Cancel all pending', some: 'Cancel some', howMany: 'How many to cancel?', who: 'Who stopped it?', whoL: ['Supplier', 'Ruh'], why: 'Why?',
    reasons: ['Supplier stopped supply', 'Not needed any more', 'Wrong order', 'Rate dispute', 'Other'], note: 'Note (optional)', date: 'Date',
    err: 'Could not save. Please try again.', staffNote: 'The Super Admin will approve this change.' },
  hi: { less: '{n} से कम नहीं हो सकता (पहले ही आ चुका)', edit: 'PO बदलें', cancel: 'आइटम कैंसल', back: 'वापस', poDate: 'PO तारीख', exp: 'आने की तारीख', orderBy: 'किसके कहने पर', qty: 'मात्रा', rate: 'रेट', lot: 'लॉट पीस',
    colour: 'रंग', item: 'आइटम', save: 'सेव करें', saveReq: 'मंज़ूरी के लिए भेजें', saving: 'सेव हो रहा है…', nothing: 'अभी कुछ नहीं बदला', pend: 'बाकी',
    all: 'सारा बाकी कैंसल', some: 'कुछ कैंसल', howMany: 'कितना कैंसल?', who: 'किसने रोका?', whoL: ['सप्लायर', 'रूह'], why: 'क्यों?',
    reasons: ['सप्लायर ने माल देना बंद किया', 'अब ज़रूरत नहीं', 'गलत ऑर्डर', 'रेट का झगड़ा', 'और कुछ'], note: 'नोट (चाहें तो)', date: 'तारीख',
    err: 'सेव नहीं हुआ। फिर कोशिश करें।', staffNote: 'सुपर एडमिन इस बदलाव को मंज़ूर करेंगे।' },
  bn: { less: '{n}-এর কম হবে না (আগেই এসেছে)', edit: 'PO বদলান', cancel: 'আইটেম বাতিল', back: 'ফিরে যান', poDate: 'PO তারিখ', exp: 'আসার তারিখ', orderBy: 'কার কথায়', qty: 'পরিমাণ', rate: 'রেট', lot: 'লট পিস',
    colour: 'রং', item: 'আইটেম', save: 'সেভ করুন', saveReq: 'অনুমোদনের জন্য পাঠান', saving: 'সেভ হচ্ছে…', nothing: 'এখনও কিছু বদলায়নি', pend: 'বাকি',
    all: 'সব বাকি বাতিল', some: 'কিছু বাতিল', howMany: 'কত বাতিল?', who: 'কে বন্ধ করল?', whoL: ['সাপ্লায়ার', 'রুহ'], why: 'কেন?',
    reasons: ['সাপ্লায়ার মাল দেওয়া বন্ধ করেছে', 'আর দরকার নেই', 'ভুল অর্ডার', 'রেটের বিবাদ', 'অন্য কিছু'], note: 'নোট (ইচ্ছে হলে)', date: 'তারিখ',
    err: 'সেভ হয়নি। আবার চেষ্টা করুন।', staffNote: 'সুপার অ্যাডমিন এই বদল অনুমোদন করবেন।' },
};
const L = pick(W);
const numClean = (v) => { const s = String(v ?? '').replace(/[^0-9.]/g, ''), i = s.indexOf('.'); return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, ''); };   // audit #35: digits and one dot only
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const n2 = fmtNum;
const num = (v) => numClean(v);   // audit #35: digits and one dot only

/** Only the boxes that differ from the saved PO (the server checks and keeps old → new itself) */
/** ids of the lot lines of the same PO, design and colour as this line (they share one lot-pieces number) */
export function sameColour(d, po, id, form) {
  // audit #30: a colour changed on this screen counts as the new colour
  const col = (l) => (form && form.lines && form.lines[l.id] && form.lines[l.id].colour) || l.colour;
  const ls = (d.lines || []).filter((l) => l.po === po), me = ls.find((l) => l.id === id) || {}, k = (l) => `${String(l.design).toUpperCase()}|${String(col(l)).toUpperCase()}`;
  return ls.filter((l) => l.lotPcs && k(l) === k(me)).map((l) => l.id);
}

export function editPayload(d, po, form) {
  const lines = (d.lines || []).filter((l) => l.po === po), first = lines[0] || {}, out = { po, header: {}, lines: [] };
  if (form.poDate && form.poDate !== (first.date || '')) out.header.poDate = form.poDate;
  if ((form.exp || '') !== (first.exp || '')) out.header.exp = form.exp || '';
  if ((form.orderBy || '') !== (first.orderBy || '')) out.header.orderBy = form.orderBy || '';
  lines.forEach((l) => {
    const f = form.lines[l.id] || {}, x = { id: l.id };
    // audit #30: an emptied box is "not changed"; audit #3: a missing rate can be filled in later
    if (f.qty !== undefined && f.qty !== '' && Number(f.qty) !== Number(l.qty)) x.qty = f.qty;
    if (f.rate !== undefined && f.rate !== '' && (l.rate == null ? d.rates === true : Number(f.rate) !== Number(l.rate))) x.rate = f.rate;
    if (f.lotPcs !== undefined && Number(f.lotPcs || 0) !== Number(l.lotPcs || 0)) x.lotPcs = f.lotPcs;
    if (f.colour && f.colour !== l.colour) x.colour = f.colour;
    if (f.item && f.item !== l.item) x.item = f.item;
    if (Object.keys(x).length > 1) out.lines.push(x);
  });
  return out;
}
export function changed(p) { return Object.keys(p.header).length + p.lines.length > 0; }
/** the cancel body the server expects (live receiveLine p for Cancel / Part Cancel) — words saved in English */
export function cancelPayload(line, f) {
  return { lineId: line.id, type: f.all ? 'Cancel' : 'Part Cancel', qty: f.all ? null : f.qty, date: f.date,
    cancelBy: W.en.whoL[f.who] || '', reason: (W.en.reasons[f.why] || '') + (f.note.trim() ? ' – ' + f.note.trim() : ''), remark: '' };
}

let S = null;
const head = (title) => topBar({ titleHtml: title, back: 'id="xb"', backLabel: L('back'), practice: poTest() });
const opts = (list, cur) => [...new Set([cur, ...(list || [])].filter(Boolean))].map((v) => `<option value="${esc(v)}" ${v === cur ? 'selected' : ''}>${esc(fmtName(v))}</option>`).join('');

async function save(fn, args, el) {
  if (S.busy) return; S.busy = true; S.err = ''; S.draw(el);
  try {
    const r = await saveOnce(fn, args); S.busy = false;
    if (r && r.ok) { S.done(r); return; }
    S.err = simpleErr((r && r.msg) || L('err'), S.lines);
  } catch { S.busy = false; S.err = L('err'); }
  S.draw(el);
}

/** server line errors in plain words: "TEST-AR/402-1: qty can't be less than … (110)" → "Red – Cloth: can't be less than 110 (already came)" */
export function simpleErr(msg, lines) {
  const m = String(msg || '').match(/^(\S+): (.*)$/), l = m && (lines || []).find((x) => x.id === m[1]);
  if (!l) return msg;
  const name = [fmtName(l.colour), fmtName(l.item)].filter(Boolean).join(' – '), less = m[2].match(/less than already received.*\(([\d.]+)\)\s*$/);
  return `${name}: ${less ? L('less').replace('{n}', fmtNum(Number(less[1]))) : m[2]}`;
}

/** Edit a PO: back() returns to the PO list, saved(r) after the server said ok */
export function openEdit(el, d, po, back, saved) {
  const lines = (d.lines || []).filter((l) => l.po === po), first = lines[0] || {}, sa = d.can && d.can.super;
  S = { busy: false, err: '', form: { poDate: first.date || '', exp: first.exp || '', orderBy: first.orderBy || '', lines: {} }, done: saved, lines, draw: drawEdit };
  S.draw = (e) => drawEdit(e, d, po, lines, sa, back);
  S.draw(el);
}
function drawEdit(el, d, po, lines, sa, back) {
  setTitle('PO', 'Change PO');
  const f = S.form, fm = d.form || {}, p = editPayload(d, po, f);
  el.innerHTML = head(L('edit') + ' · ' + esc(po)) + `<main style="padding:12px;max-width:720px;margin:0 auto;display:grid;gap:10px">
    
    <div class="card" style="display:grid;gap:8px;grid-template-columns:1fr 1fr">
      <span><label class="label">${L('poDate')}</label><input id="ed" type="date" value="${esc(f.poDate)}"></span>
      <span><label class="label">${L('exp')}</label><input id="ee" type="date" min="${esc(f.poDate)}" value="${esc(f.exp)}"></span>
      ${orderByList(d).length ? `<span style="grid-column:1/-1"><label class="label">${L('orderBy')}</label><select id="eo"><option value=""></option>${opts(orderByList(d), f.orderBy)}</select></span>` : ''}</div>
    ${lines.map((l) => { const x = f.lines[l.id] || {};
      return `<div class="card" style="display:grid;gap:6px"><b>${esc(l.design)} · ${esc(fmtName(l.colour))} · ${esc(fmtName(l.item))}</b>
        <div style="display:grid;gap:6px;grid-template-columns:repeat(auto-fit,minmax(110px,1fr))">
          <span><label class="label">${L('qty')} (${esc(unitText(l.uom))})</label><input inputmode="decimal" data-l="${esc(l.id)}" data-k="qty" value="${esc(x.qty ?? n2(l.qty).replace(/,/g, ''))}"></span>
          ${l.rate != null || d.rates === true ? `<span><label class="label">${L('rate')}</label><input inputmode="decimal" data-l="${esc(l.id)}" data-k="rate" value="${esc(x.rate ?? l.rate ?? '')}"></span>` : ''}
          ${l.lotPcs ? `<span><label class="label">${L('lot')}</label><input inputmode="numeric" data-l="${esc(l.id)}" data-k="lotPcs" value="${esc(x.lotPcs ?? l.lotPcs)}"></span>` : ''}
          ${(fm.colours || []).length ? `<span><label class="label">${L('colour')}</label><select data-l="${esc(l.id)}" data-k="colour">${opts(fm.colours, x.colour || l.colour)}</select></span>` : ''}
          ${(fm.items || []).length ? `<span><label class="label">${L('item')}</label><select data-l="${esc(l.id)}" data-k="item">${opts(fm.items, x.item || l.item)}</select></span>` : ''}
        </div><small class="label">${n2(l.pend)} ${esc(unitText(l.uom))} ${L('pend')}</small></div>`; }).join('')}
    ${sa ? '' : `<small class="label">${L('staffNote')}</small>`}
    ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
    <button id="es" class="btn-main big" style="width:100%" ${S.busy || !changed(p) ? 'disabled' : ''}>${S.busy ? L('saving') : !changed(p) ? L('nothing') : sa ? L('save') : L('saveReq')}</button></main>`;
  el.querySelector('#xb').onclick = async () => { if (await askLeave(changed(editPayload(d, po, S.form)), el.querySelector('#es'))) back(); };
  const put = (k, v) => { S.form[k] = v; S.draw(el); };
  el.querySelector('#ed').onchange = (e) => put('poDate', e.target.value);
  el.querySelector('#ee').onchange = (e) => put('exp', e.target.value);
  const eo = el.querySelector('#eo'); if (eo) eo.onchange = (e) => put('orderBy', e.target.value);
  el.querySelectorAll('[data-l]').forEach((i) => {
    const set = () => { const x = (S.form.lines[i.dataset.l] = S.form.lines[i.dataset.l] || {}); x[i.dataset.k] = i.tagName === 'SELECT' ? i.value : num(i.value); };
    if (i.tagName === 'SELECT') i.onchange = () => { set(); S.draw(el); };
    else { i.oninput = () => { const c = i.selectionStart; const v = num(i.value); if (v !== i.value) { i.value = v; i.setSelectionRange(c - 1, c - 1); } set();
      if (i.dataset.k === 'lotPcs') sameColour(d, po, i.dataset.l, S.form).forEach((id) => {   // live rule: all parts of one design + colour carry the same lot pieces
        (S.form.lines[id] = S.form.lines[id] || {}).lotPcs = v; const o = el.querySelector(`[data-l="${CSS.escape(id)}"][data-k="lotPcs"]`); if (o && o !== i) o.value = v; });
      const b = el.querySelector('#es'), ok = changed(editPayload(d, po, S.form)); b.disabled = !ok; b.textContent = !ok ? L('nothing') : sa ? L('save') : L('saveReq'); }; }
  });
  el.querySelector('#es').onclick = () => save('ruh_po_edit', { p: editPayload(d, po, S.form) }, el);
}

/** Cancel one PO line (all pending or some) */
export function openCancel(el, d, lineId, back, saved) {
  const line = (d.lines || []).find((l) => l.id === lineId) || {};
  S = { busy: false, err: '', form: { all: true, qty: '', who: 0, why: -1, note: '', date: todayIST() }, done: saved, lines: [line] };
  S.draw = (e) => drawCancel(e, d, line, back);
  S.draw(el);
}
function drawCancel(el, d, line, back) {
  setTitle('PO', 'Cancel');
  const f = S.form, ready = f.why >= 0 && (f.all || (Number(f.qty) > 0 && Number(f.qty) <= Number(line.pend)));   // audit #36: not more than what is pending
  el.innerHTML = head(L('cancel')) + `<main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">
    
    <div class="card"><b style="font-size:15px">${esc(line.po)} · ${esc(line.design)} · ${esc(fmtName(line.colour))} · ${esc(fmtName(line.item))}</b><br>
      <b style="font-size:16px">${n2(line.pend)} ${esc(unitText(line.uom))}</b> ${L('pend')}</div>
    <div class="langs" style="justify-content:flex-start"><button class="big ${f.all ? 'btn-main' : ''}" data-all="1">${L('all')}</button><button class="big ${f.all ? '' : 'btn-main'}" data-all="0">${L('some')}</button></div>
    ${f.all ? '' : `<label class="label">${L('howMany')}</label><input id="cq" inputmode="decimal" value="${esc(f.qty)}">`}
    <label class="label">${L('who')}</label>
    <div class="langs" style="justify-content:flex-start">${L('whoL').map((w, i) => `<button class="big ${f.who === i ? 'btn-main' : ''}" data-who="${i}">${esc(w)}</button>`).join('')}</div>
    <label class="label">${L('why')}</label>
    ${L('reasons').map((r, i) => `<button class="big ${f.why === i ? 'btn-main' : ''}" data-why="${i}" style="width:100%;text-align:left">${esc(r)}</button>`).join('')}
    <input id="cn" placeholder="${L('note')}" value="${esc(f.note)}">
    <span><label class="label">${L('date')}</label><input id="cd" type="date" max="${todayIST()}" value="${esc(f.date)}"></span>
    ${d.can && d.can.super ? '' : `<small class="label">${L('staffNote')}</small>`}
    ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
    <button id="cs" class="btn-main big" style="width:100%" ${S.busy || !ready ? 'disabled' : ''}>${S.busy ? L('saving') : d.can && d.can.super ? L('save') : L('saveReq')}</button></main>`;
  el.querySelector('#xb').onclick = async () => { const f = S.form; if (await askLeave(f.why >= 0 || !!f.qty || !!f.note, el.querySelector('#cs'))) back(); };
  el.querySelectorAll('[data-all]').forEach((b) => b.onclick = () => { S.form.all = b.dataset.all === '1'; S.draw(el); });
  el.querySelectorAll('[data-who]').forEach((b) => b.onclick = () => { S.form.who = Number(b.dataset.who); S.draw(el); });
  el.querySelectorAll('[data-why]').forEach((b) => b.onclick = () => { S.form.why = Number(b.dataset.why); S.draw(el); });
  const cq = el.querySelector('#cq');
  if (cq) cq.oninput = () => { cq.value = num(cq.value); S.form.qty = cq.value; el.querySelector('#cs').disabled = S.busy || !(S.form.why >= 0 && Number(S.form.qty) > 0 && Number(S.form.qty) <= Number(line.pend)); };
  el.querySelector('#cn').oninput = (e) => { S.form.note = e.target.value; };
  el.querySelector('#cd').onchange = (e) => { S.form.date = e.target.value; };
  el.querySelector('#cs').onclick = () => save('ruh_po_cancel', { p: cancelPayload(line, S.form) }, el);
}
