// Purchase Order — Receive goods (GRN): several lines of ONE PO in one go (live receiveGRN). Staff pick the PO and type only numbers.
// The server (public.ruh_po_grn) runs the live checks and writes everything in one go; during the pilot it writes TEST rows only
// (TEST-GRN/26-27/0001), so the live sheet and the copied tables are never touched. Then the GRN slip shows with the Ruh logo.
import { rpc } from '../auth.js';
import { lang } from '../i18n/index.js';
import { setTitle } from '../title.js';

const W = {
  en: { title: 'Receive goods (GRN)', pickPo: 'Which PO?', search: 'Search PO, supplier, design', date: 'Goods came on', challan: 'Challan / bill no.',
    challanDate: 'Challan date', pend: 'pending', got: 'Came now', problem: 'Problem?', what: 'What problem', rest: 'Rest will not come',
    save: 'Save GRN', saving: 'Saving…', back: 'Back', dup: 'This challan is already entered:', saveAnyway: 'Save anyway', saved: 'Saved',
    print: 'Print / PDF', another: 'Another GRN', test: 'TEST — practice only. The live app is still the real one.', err: 'Could not save. Please try again.',
    signin: 'Please sign in again.', grn: 'Goods Receipt Note', po: 'PO', supplier: 'Supplier', by: 'Received by', ordered: 'Ordered', qty: 'Received',
    left: 'Still pending', ok: 'OK', onHold: 'On hold – waiting for approval', shortClosed: 'Short closed', item: 'Item', none: 'No PO with pending goods.',
    held: 'kept on hold for approval', shortReq: 'request(s) sent to the Super Admin' },
  hi: { title: 'माल आया (GRN)', pickPo: 'कौन सा PO?', search: 'PO, सप्लायर, डिज़ाइन खोजें', date: 'माल किस दिन आया', challan: 'चालान / बिल नं.',
    challanDate: 'चालान की तारीख', pend: 'बाकी', got: 'अभी आया', problem: 'खराबी?', what: 'क्या खराबी', rest: 'बाकी माल नहीं आएगा',
    save: 'GRN सेव करें', saving: 'सेव हो रहा है…', back: 'वापस', dup: 'यह चालान पहले से भरा है:', saveAnyway: 'फिर भी सेव करें', saved: 'सेव हो गया',
    print: 'प्रिंट / PDF', another: 'एक और GRN', test: 'टेस्ट — सिर्फ़ अभ्यास। असली काम अभी पुराने ऐप में।', err: 'सेव नहीं हुआ। फिर कोशिश करें।',
    signin: 'फिर से साइन इन करें।', grn: 'माल आने की रसीद', po: 'PO', supplier: 'सप्लायर', by: 'किसने लिया', ordered: 'ऑर्डर', qty: 'आया',
    left: 'अभी बाकी', ok: 'ठीक', onHold: 'रोका – मंज़ूरी बाकी', shortClosed: 'बाकी बंद', item: 'आइटम', none: 'किसी PO में माल बाकी नहीं।',
    held: 'मंज़ूरी के लिए रोका', shortReq: 'अनुरोध सुपर एडमिन को गया' },
  bn: { title: 'মাল এসেছে (GRN)', pickPo: 'কোন PO?', search: 'PO, সাপ্লায়ার, ডিজাইন খুঁজুন', date: 'মাল কবে এল', challan: 'চালান / বিল নং',
    challanDate: 'চালানের তারিখ', pend: 'বাকি', got: 'এখন এল', problem: 'সমস্যা?', what: 'কী সমস্যা', rest: 'বাকি মাল আসবে না',
    save: 'GRN সেভ করুন', saving: 'সেভ হচ্ছে…', back: 'ফিরে যান', dup: 'এই চালান আগেই লেখা আছে:', saveAnyway: 'তবুও সেভ করুন', saved: 'সেভ হয়েছে',
    print: 'প্রিন্ট / PDF', another: 'আরেকটা GRN', test: 'টেস্ট — শুধু অনুশীলন। আসল কাজ এখনও পুরনো অ্যাপে।', err: 'সেভ হয়নি। আবার চেষ্টা করুন।',
    signin: 'আবার সাইন ইন করুন।', grn: 'মাল পাওয়ার রসিদ', po: 'PO', supplier: 'সাপ্লায়ার', by: 'কে নিল', ordered: 'অর্ডার', qty: 'এসেছে',
    left: 'এখনও বাকি', ok: 'ঠিক', onHold: 'আটকে – অনুমোদন বাকি', shortClosed: 'বাকি বন্ধ', item: 'আইটেম', none: 'কোনো PO-তে মাল বাকি নেই।',
    held: 'অনুমোদনের জন্য আটকে', shortReq: 'অনুরোধ সুপার অ্যাডমিনের কাছে গেছে' },
};
// issue types for "Received with Issue" (value in English, shown in the person's language)
const ISSUES = { en: ['Wrong colour', 'Wrong size', 'Wrong item', 'Damaged', 'Quality not OK', 'Other'],
  hi: ['गलत रंग', 'गलत साइज़', 'गलत आइटम', 'खराब / फटा', 'क्वालिटी ठीक नहीं', 'और कुछ'],
  bn: ['ভুল রং', 'ভুল সাইজ', 'ভুল আইটেম', 'নষ্ট / ছেঁড়া', 'কোয়ালিটি ঠিক নয়', 'অন্য কিছু'] };
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const dmy = (d) => (d ? String(d).slice(8, 10) + '/' + String(d).slice(5, 7) + '/' + String(d).slice(0, 4) : '');
const n2 = (n) => (Math.round((Number(n) || 0) * 1000) / 1000).toLocaleString('en-IN');

let S = null, root = null, data = null, onBack = null, onSaved = null;
const fresh = () => ({ po: '', q: '', date: todayIST(), challan: '', challanDate: todayIST(), lines: {}, dup: null, saving: false, saved: null, err: '' });

/** POs that still have pending goods, newest first (one button each) */
export function openPos(d, q = '') {
  const by = {};
  (d.lines || []).filter((l) => l.pend > 0).forEach((l) => {
    if (q && ![l.po, l.sup, l.design, l.item].join(' ').toLowerCase().includes(q)) return;
    const g = (by[l.po] = by[l.po] || { po: l.po, sup: l.sup, date: l.date, n: 0 }); g.n++;
  });
  return Object.values(by).sort((a, b) => (a.date < b.date ? 1 : -1));
}
/** the body the server expects (live receiveGRN p) */
export function grnPayload(st) {
  return { po: st.po, date: st.date, challan: st.challan, challanDate: st.challanDate, confirmDup: !!st.confirmDup,
    lines: Object.keys(st.lines).map((id) => { const x = st.lines[id];
      return { lineId: id, qty: x.qty || '0', issue: !!x.issue, issueType: x.issue ? x.itype || '' : '', what: '', closeShort: !!x.rest }; })
      .filter((x) => Number(x.qty) > 0 || x.closeShort) };
}
function grnSlip(r) {
  const st = (e) => e.type === 'Short Close' ? `<b style="color:var(--red)">⚑ ${L('shortClosed')}</b>` : e.approval === 'Pending' ? `<b style="color:#9a5b00">${esc(((ISSUES[lang()] || ISSUES.en)[ISSUES.en.indexOf(e.issueType)]) || e.issueType)}</b><br><small>${L('onHold')}</small>` : L('ok');
  return `<div class="slip">${r.test ? `<div class="testband">${L('test')}</div>` : ''}
    <div style="display:flex;align-items:center;gap:12px;margin:8px 0"><img src="./ruh-logo.png" alt="Ruh" style="height:44px">
      <div style="flex:1"><div class="serif" style="font-size:20px">${L('grn')}</div><b style="font-size:18px">${esc(r.grn)}</b></div>
      <div style="text-align:right">${dmy(r.date)}</div></div>
    <div>${L('supplier')}: <b>${esc(r.supplier)}</b> · ${L('po')}: <b>${esc(r.po)}</b><br>${L('challan')}: <b>${esc(r.challan)}</b> · ${L('challanDate')}: <b>${dmy(r.challanDate)}</b></div>
    <table style="margin-top:10px"><tr><th>${L('item')}</th><th class="n">${L('ordered')}</th><th class="n">${L('qty')}</th><th></th><th class="n">${L('left')}</th></tr>
      ${(r.entries || []).map((e) => `<tr><td>${esc(e.design)} · ${esc(e.colour)}<br><b>${esc(e.item)}</b></td><td class="n">${n2(e.ordered)}</td>
        <td class="n"><b>${e.type === 'Short Close' ? '–' : n2(e.qty)}</b> ${esc(e.uom)}${e.flag && /^EXCESS/.test(e.flag) ? `<br><small style="color:var(--red)">⚑ ${esc(e.flag)}</small>` : ''}</td>
        <td>${st(e)}</td><td class="n">${e.left != null ? n2(e.left) : ''}</td></tr>`).join('')}</table>
    <div style="margin-top:12px;display:flex;justify-content:space-between"><small>${L('by')}: ${esc(r.by)}</small><small>Ruh</small></div></div>`;
}
function draw() {
  setTitle('PO', 'Receive goods');
  let body;
  if (S.saved) {
    const r = S.saved;
    body = `<div style="color:var(--green);font-weight:600">✓ ${L('saved')}${r.held ? ` · ${r.held} ${L('held')}` : ''}${r.shortRequests ? ` · ${r.shortRequests} ${L('shortReq')}` : ''}</div>${grnSlip(r)}
      <button id="gp" class="btn-main big noprint" style="width:100%">${L('print')}</button><button id="gn" class="big noprint" style="width:100%">${L('another')}</button>`;
  } else if (!S.po) {
    const list = openPos(data, S.q.trim().toLowerCase()).slice(0, 80);
    body = `<label class="label">${L('pickPo')}</label><input id="gq" placeholder="${L('search')}" value="${esc(S.q)}">
      ${list.length ? list.map((p) => `<button class="big" data-po="${esc(p.po)}" style="width:100%;text-align:left;height:auto;min-height:56px;padding:8px 14px">
        <b>${esc(p.po)}</b> · ${esc(p.sup)}<br><small>${dmy(p.date)} · ${p.n} ${L('pend')}</small></button>`).join('') : `<p>${L('none')}</p>`}`;
  } else {
    const lines = (data.lines || []).filter((l) => l.po === S.po && l.pend > 0), iss = ISSUES[lang()] || ISSUES.en;
    body = `<div class="card"><b style="font-size:18px">${esc(S.po)}</b> · ${esc((lines[0] || {}).sup || '')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">
        <span><label class="label">${L('date')}</label><input id="gd" type="date" max="${todayIST()}" value="${esc(S.date)}"></span>
        <span><label class="label">${L('challanDate')}</label><input id="gcd" type="date" max="${todayIST()}" value="${esc(S.challanDate)}"></span></div>
      <label class="label">${L('challan')}</label><input id="gc" maxlength="40" autocapitalize="characters" value="${esc(S.challan)}">
      ${lines.map((l) => { const x = S.lines[l.id] || {};
        return `<div class="card" style="display:grid;gap:6px">
          <div style="display:flex;gap:8px;align-items:center">${l.img ? `<img src="${esc(l.img)}" alt="" loading="lazy" style="width:40px;height:50px;object-fit:cover;border-radius:6px">` : ''}
            <span style="flex:1"><b>${esc(l.design)}</b> · ${esc(l.colour)} · <b>${esc(l.item)}</b><br><small>${n2(l.pend)} ${esc(l.uom)} ${L('pend')}</small></span>
            <input inputmode="decimal" style="width:96px" placeholder="${L('got')}" data-gq="${esc(l.id)}" value="${esc(x.qty || '')}"></div>
          <div class="langs" style="justify-content:flex-start;flex-wrap:wrap"><button class="chip ${x.issue ? 'on' : ''}" data-gi="${esc(l.id)}">${L('problem')}</button>
            <button class="chip ${x.rest ? 'on' : ''}" data-gr="${esc(l.id)}">${L('rest')}</button></div>
          ${x.issue ? `<span><small>${L('what')}</small><select data-gt="${esc(l.id)}"><option value="">…</option>${ISSUES.en.map((v, j) => `<option value="${esc(v)}" ${x.itype === v ? 'selected' : ''}>${esc(iss[j])}</option>`).join('')}</select></span>` : ''}
        </div>`; }).join('')}
      ${S.dup ? `<div class="card"><b>${L('dup')}</b><ul>${S.dup.map((r) => `<li>${esc(r)}</li>`).join('')}</ul><button id="ga" class="btn-main big" style="width:100%">${L('saveAnyway')}</button></div>` : ''}
      ${S.err ? `<div class="msg">${esc(S.err)}</div>` : ''}
      <button id="gs" class="btn-main big" style="width:100%" ${S.saving ? 'disabled' : ''}>${S.saving ? L('saving') : L('save')}</button>`;
  }
  root.innerHTML = `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="serif">${L('title')}</span><button id="gb">${L('back')}</button></header>
    <main style="padding:12px;max-width:640px;margin:0 auto;display:grid;gap:10px">${data.test ? `<div class="testband noprint">${L('test')}</div>` : ''}${body}</main>`;
  const $ = (s) => root.querySelector(s), on = (s, ev, f) => { const e = $(s); if (e) e[ev] = f; };
  on('#gb', 'onclick', () => { if (S.po && !S.saved) { S = fresh(); draw(); } else onBack(); });
  const gq = $('#gq'); if (gq) { gq.oninput = () => { const c = gq.selectionStart; S.q = gq.value; draw(); const n = $('#gq'); n.focus(); n.setSelectionRange(c, c); }; }
  root.querySelectorAll('[data-po]').forEach((b) => b.onclick = () => { S.po = b.dataset.po; draw(); });
  on('#gd', 'onchange', (e) => { S.date = e.target.value; });
  on('#gcd', 'onchange', (e) => { S.challanDate = e.target.value; });
  on('#gc', 'oninput', (e) => { S.challan = e.target.value.toUpperCase(); S.dup = null; });
  const L1 = (id) => (S.lines[id] = S.lines[id] || {});
  root.querySelectorAll('[data-gq]').forEach((e) => e.oninput = () => { e.value = e.value.replace(/[^0-9.]/g, ''); L1(e.dataset.gq).qty = e.value; });
  root.querySelectorAll('[data-gi]').forEach((b) => b.onclick = () => { const x = L1(b.dataset.gi); x.issue = !x.issue; draw(); });
  root.querySelectorAll('[data-gr]').forEach((b) => b.onclick = () => { const x = L1(b.dataset.gr); x.rest = !x.rest; draw(); });
  root.querySelectorAll('[data-gt]').forEach((e) => e.onchange = () => { L1(e.dataset.gt).itype = e.value; });
  on('#gs', 'onclick', () => save(false));
  on('#ga', 'onclick', () => save(true));
  on('#gp', 'onclick', () => window.print());
  on('#gn', 'onclick', () => { S = fresh(); draw(); });
}
async function save(confirmDup) {
  if (S.saving) return;
  S.saving = true; S.err = ''; draw();
  try {
    const r = await rpc('ruh_po_grn', { p: grnPayload({ ...S, confirmDup }) });
    S.saving = false;
    if (r.ok) { S.saved = r; S.dup = null; draw(); if (onSaved) onSaved().then((d) => { if (d) data = d; }).catch(() => { }); return; }
    if (r.dupChallan) S.dup = r.refs || []; else S.err = r.msg || L('err');
  } catch (e) { S.saving = false; S.err = String(e.message) === 'signed-out' ? L('signin') : L('err'); }
  draw();
}
export function openGrn(el, d, goBack, saved) { root = el; data = d; onBack = goBack; onSaved = saved || null; S = fresh(); draw(); }
