// Purchase Order — New PO (live submitPO). Pick the supplier, dates and lines from lists; type only numbers.
// The next PO number is shown at once (server ruh_po_next_no). "Copy line" repeats design + colour so a part list is quick.
// Lot PO: one "lot pieces" number per design + colour (same on all its parts). The server (public.ruh_po_new) runs the live checks
// and, during the pilot, writes TEST rows only (TEST-AG/422), so the live sheet and the copied tables are never touched.
import { rpc } from '../auth.js';
import { lang } from '../i18n/index.js';
import { poDocHtml, PO_DOC_CSS } from './po_doc.js';

const W = {
  en: { title: 'New PO', sup: 'Supplier', pick: 'Pick…', newSup: 'New supplier', supName: 'Supplier name', code: 'Code (e.g. AG)', start: 'First PO no.',
    next: 'PO number will be', poDate: 'PO date', exp: 'Expected delivery', orderBy: 'Order by', lot: 'Lot PO (pieces per colour)',
    line: 'Line', design: 'Design', colour: 'Colour', item: 'Item', qty: 'Qty', uom: 'Unit', rate: 'Rate ₹', remark: 'Note (optional)', main: 'Main item',
    lotPcs: 'Lot pieces', add: '+ Add line', copy: 'Copy line', del: 'Remove', save: 'Save PO', saving: 'Saving…', back: 'Back', saved: 'PO saved',
    print: 'Print / PDF', another: 'Another PO', err: 'Could not save. Please try again.', signin: 'Please sign in again.', total: 'Total',
    test: 'TEST — practice only. The live app is still the real one.' },
  hi: { title: 'नया PO', sup: 'सप्लायर', pick: 'चुनें…', newSup: 'नया सप्लायर', supName: 'सप्लायर का नाम', code: 'कोड (जैसे AG)', start: 'पहला PO नंबर',
    next: 'PO नंबर होगा', poDate: 'PO की तारीख', exp: 'माल आने की तारीख', orderBy: 'किसने ऑर्डर दिया', lot: 'लॉट PO (हर रंग के पीस)',
    line: 'लाइन', design: 'डिज़ाइन', colour: 'रंग', item: 'आइटम', qty: 'मात्रा', uom: 'यूनिट', rate: 'रेट ₹', remark: 'नोट (चाहें तो)', main: 'मुख्य आइटम',
    lotPcs: 'लॉट पीस', add: '+ लाइन जोड़ें', copy: 'लाइन कॉपी', del: 'हटाएँ', save: 'PO सेव करें', saving: 'सेव हो रहा है…', back: 'वापस', saved: 'PO सेव हो गया',
    print: 'प्रिंट / PDF', another: 'एक और PO', err: 'सेव नहीं हुआ। फिर कोशिश करें।', signin: 'फिर से साइन इन करें।', total: 'कुल',
    test: 'टेस्ट — सिर्फ़ अभ्यास। असली काम अभी पुराने ऐप में।' },
  bn: { title: 'নতুন PO', sup: 'সাপ্লায়ার', pick: 'বেছে নিন…', newSup: 'নতুন সাপ্লায়ার', supName: 'সাপ্লায়ারের নাম', code: 'কোড (যেমন AG)', start: 'প্রথম PO নম্বর',
    next: 'PO নম্বর হবে', poDate: 'PO-র তারিখ', exp: 'মাল আসার তারিখ', orderBy: 'কে অর্ডার দিল', lot: 'লট PO (প্রতি রঙের পিস)',
    line: 'লাইন', design: 'ডিজাইন', colour: 'রং', item: 'আইটেম', qty: 'পরিমাণ', uom: 'ইউনিট', rate: 'রেট ₹', remark: 'নোট (ইচ্ছে হলে)', main: 'প্রধান আইটেম',
    lotPcs: 'লট পিস', add: '+ লাইন যোগ', copy: 'লাইন কপি', del: 'বাদ দিন', save: 'PO সেভ করুন', saving: 'সেভ হচ্ছে…', back: 'ফিরে যান', saved: 'PO সেভ হয়েছে',
    print: 'প্রিন্ট / PDF', another: 'আরেকটা PO', err: 'সেভ হয়নি। আবার চেষ্টা করুন।', signin: 'আবার সাইন ইন করুন।', total: 'মোট',
    test: 'টেস্ট — শুধু অনুশীলন। আসল কাজ এখনও পুরনো অ্যাপে।' },
};
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const num = (v) => String(v || '').replace(/[^0-9.]/g, '');
const blank = (u) => ({ design: '', colour: '', item: '', qty: '', uom: u || 'MTR', rate: '', remark: '', main: false, lotPcs: '' });

let S = null, root = null, data = null, onBack = null, onSaved = null;
const fresh = () => ({ supplier: '', isNew: false, ns: { name: '', code: '', start: '400' }, next: '', poDate: todayIST(), exp: '', orderBy: '', lot: false,
  lines: [blank()], saving: false, err: '', saved: null });

/** the body the server expects (live submitPO payload) */
export function poPayload(st) {
  return { poDate: st.poDate, expectedDelivery: st.exp || '', orderBy: st.orderBy || '',
    supplier: st.isNew ? '' : st.supplier, newSupplier: st.isNew ? { name: st.ns.name, code: st.ns.code, start: st.ns.start } : null,
    lines: st.lines.map((l) => ({ design: l.design, colour: l.colour, item: l.item, qty: l.qty, uom: l.uom, rate: l.rate, remark: l.remark,
      main: !st.lot && !!l.main, lotPcs: st.lot ? l.lotPcs : '' })) };
}
/** Lot PO: the lot pieces typed on one part go to every part of the same design + colour (live: same number on all parts) */
export function shareLot(lines, i) {
  const k = (l) => String(l.design).trim().toUpperCase() + '|' + String(l.colour).trim().toUpperCase(), v = lines[i].lotPcs;
  lines.forEach((l, j) => { if (j !== i && k(l) === k(lines[i]) && k(l) !== '|') l.lotPcs = v; });
  return lines;
}
/** pick lists instead of typing (Common Points: staff pick from lists, type only numbers) */
function pickOpts(vals, v, label) {
  const a = [...new Set((vals || []).map((x) => String(x ?? '').trim()).filter((x) => /[0-9A-Za-z]/.test(x) && !/^['\-–]/.test(x)))];
  if (v && !a.includes(v)) a.unshift(v);
  return `<option value="">${esc(label)}…</option>` + a.map((x) => `<option ${x === v ? 'selected' : ''}>${esc(x)}</option>`).join('');
}
function list(id, vals) { return `<datalist id="${id}">${(vals || []).slice(0, 2000).map((v) => `<option value="${esc(v)}">`).join('')}</datalist>`; }
function draw() {
  const f = data.form || {}, sups = data.suppliers || [];
  let body;
  if (S.saved) {
    body = `<div style="color:var(--green);font-weight:600;font-size:18px">✓ ${L('saved')}: ${esc(S.saved.poNo)}</div>
      <style>${PO_DOC_CSS}</style><div class="slip" style="padding:0">${poDocHtml(data, S.saved.poNo) || ''}</div>
      <button id="np" class="btn-main big noprint" style="width:100%">${L('print')}</button><button id="nn" class="big noprint" style="width:100%">${L('another')}</button>`;
  } else {
    const total = S.lines.reduce((s, l) => s + (Number(l.qty) || 0) * (Number(l.rate) || 0), 0);
    body = `<label class="label">${L('sup')}</label>
      <select id="ns">${`<option value="">${L('pick')}</option>`}${sups.map((s) => `<option ${!S.isNew && S.supplier === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('')}
        <option value="__new" ${S.isNew ? 'selected' : ''}>＋ ${L('newSup')}</option></select>
      ${S.isNew ? `<div class="card" style="display:grid;gap:6px"><input id="nsn" placeholder="${L('supName')}" autocapitalize="characters" value="${esc(S.ns.name)}">
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><input id="nsc" placeholder="${L('code')}" autocapitalize="characters" maxlength="8" value="${esc(S.ns.code)}">
        <input id="nss" inputmode="numeric" placeholder="${L('start')}" value="${esc(S.ns.start)}"></div></div>` : ''}
      ${S.next ? `<div class="card"><span class="label">${L('next')}</span> <b style="font-size:20px">${esc(S.next)}</b></div>` : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <span><label class="label">${L('poDate')}</label><input id="nd" type="date" value="${esc(S.poDate)}"></span>
        <span><label class="label">${L('exp')}</label><input id="ne" type="date" min="${esc(S.poDate)}" value="${esc(S.exp)}"></span></div>
      ${(f.orderBy || []).length ? `<label class="label">${L('orderBy')}</label><select id="no"><option value="">—</option>${f.orderBy.map((n) => `<option ${S.orderBy === n ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>` : ''}
      <div class="langs" style="justify-content:flex-start"><button class="chip ${S.lot ? 'on' : ''}" id="nl">${L('lot')}</button></div>
      ${S.lines.map((l, i) => `<div class="card" style="display:grid;gap:6px">
        <div style="display:flex;justify-content:space-between;align-items:center"><b>${L('line')} ${i + 1}</b>
          <span><button class="chip" data-cp="${i}">${L('copy')}</button>${S.lines.length > 1 ? ` <button class="chip" data-rm="${i}">${L('del')}</button>` : ''}</span></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
          <select data-f="design" data-i="${i}">${pickOpts(f.designs, l.design, L('design'))}</select>
          <select data-f="colour" data-i="${i}">${pickOpts(f.colours, l.colour, L('colour'))}</select></div>
        <select data-f="item" data-i="${i}">${pickOpts(f.items, l.item, L('item'))}</select>
        <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:6px">
          <input inputmode="decimal" placeholder="${L('qty')}" data-n="qty" data-i="${i}" value="${esc(l.qty)}">
          <select data-f="uom" data-i="${i}">${(f.uoms || ['PCS', 'MTR', 'SETS']).map((u) => `<option ${l.uom === u ? 'selected' : ''}>${esc(u)}</option>`).join('')}</select>
          <input inputmode="decimal" placeholder="${L('rate')}" data-n="rate" data-i="${i}" value="${esc(l.rate)}"></div>
        ${S.lot ? `<input inputmode="numeric" placeholder="${L('lotPcs')}" data-n="lotPcs" data-i="${i}" value="${esc(l.lotPcs)}">`
          : `<label style="display:flex;gap:8px;align-items:center"><input type="checkbox" style="width:24px;height:24px" data-mn="${i}" ${l.main ? 'checked' : ''}> ${L('main')}</label>`}
        <input placeholder="${L('remark')}" data-f="remark" data-i="${i}" value="${esc(l.remark)}">
      </div>`).join('')}
      <button id="na" class="big" style="width:100%">${L('add')}</button>
      ${data.rates ? `<div class="card">${L('total')}: <b>₹ ${total.toLocaleString('en-IN', { maximumFractionDigits: 2 })}</b></div>` : ''}
      ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
      <button id="nv" class="btn-main big" style="width:100%" ${S.saving ? 'disabled' : ''}>${S.saving ? L('saving') : L('save')}</button>`;
  }
  root.innerHTML = `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="serif">${L('title')}</span><button id="nb">${L('back')}</button></header>
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">${data.test ? `<div class="testband noprint">${L('test')}</div>` : ''}${body}</main>`;
  const $ = (s) => root.querySelector(s), on = (s, ev, fn) => { const e = $(s); if (e) e[ev] = fn; };
  on('#nb', 'onclick', () => onBack());
  on('#ns', 'onchange', (e) => { S.isNew = e.target.value === '__new'; S.supplier = S.isNew ? '' : e.target.value; S.next = ''; draw(); nextNo(); });
  on('#nsn', 'oninput', (e) => { S.ns.name = e.target.value.toUpperCase(); });
  on('#nsc', 'oninput', (e) => { S.ns.code = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''); e.target.value = S.ns.code; });
  on('#nss', 'oninput', (e) => { S.ns.start = num(e.target.value); e.target.value = S.ns.start; });
  on('#nd', 'onchange', (e) => { S.poDate = e.target.value; });
  on('#ne', 'onchange', (e) => { S.exp = e.target.value; });
  on('#no', 'onchange', (e) => { S.orderBy = e.target.value; });
  on('#nl', 'onclick', () => { S.lot = !S.lot; draw(); });
  root.querySelectorAll('[data-f]').forEach((e) => { const ev = e.tagName === 'SELECT' ? 'onchange' : 'oninput';
    e[ev] = () => { const l = S.lines[e.dataset.i]; l[e.dataset.f] = e.dataset.f === 'remark' ? e.value : e.value.toUpperCase(); }; });
  root.querySelectorAll('[data-n]').forEach((e) => e.oninput = () => { e.value = num(e.value); S.lines[e.dataset.i][e.dataset.n] = e.value;
    if (e.dataset.n === 'lotPcs') { shareLot(S.lines, Number(e.dataset.i)); root.querySelectorAll('[data-n="lotPcs"]').forEach((x) => { if (x !== e) x.value = S.lines[x.dataset.i].lotPcs; }); } });
  root.querySelectorAll('[data-mn]').forEach((e) => e.onchange = () => { S.lines[e.dataset.mn].main = e.checked; });
  root.querySelectorAll('[data-cp]').forEach((b) => b.onclick = () => { const s = S.lines[b.dataset.cp];
    S.lines.splice(Number(b.dataset.cp) + 1, 0, { ...blank(s.uom), design: s.design, colour: s.colour, lotPcs: s.lotPcs }); draw(); });
  root.querySelectorAll('[data-rm]').forEach((b) => b.onclick = () => { S.lines.splice(Number(b.dataset.rm), 1); draw(); });
  on('#na', 'onclick', () => { const last = S.lines[S.lines.length - 1]; S.lines.push(blank(last && last.uom)); draw(); });
  on('#nv', 'onclick', save);
  on('#np', 'onclick', () => window.print());
  on('#nn', 'onclick', () => { S = fresh(); draw(); });
}
async function nextNo() {
  if (!S.supplier) return;
  const want = S.supplier;
  try { const n = await rpc('ruh_po_next_no', { p_supplier: want }); if (S.supplier === want && n) { S.next = n; draw(); } } catch { /* shown after save */ }
}
async function save() {
  if (S.saving) return;
  S.saving = true; S.err = ''; draw();
  try {
    const r = await rpc('ruh_po_new', { p: poPayload(S) });
    S.saving = false;
    if (r.ok) { S.saved = r; if (onSaved) { const d = await onSaved().catch(() => null); if (d) data = d; } draw(); return; }
    S.err = r.msg || L('err');
  } catch (e) { S.saving = false; S.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
}
export function openNewPO(el, d, goBack, saved) { root = el; data = d; onBack = goBack; onSaved = saved || null; S = fresh(); draw(); }
