// Production — random QC check (Rulebook – Production c, 28 Nov). TEST mode: saved in production.test_qc_checks.
// QC is done by Ruh on finished lots (not a stage). The app picks lots per karigar (the one who returned the last stage):
// oldest finished first, every 5th lot; every 2nd when his QC rejection % is above 5 % (settings QC_EVERY / QC_EVERY_HIGH / QC_HIGH_PCT).
// Any finished lot can also be checked. Rejected pieces go back to the same karigar as rework until "Rework back".
// Who: Manager and up always; Employee only with the "check" tick; Viewer looks only. The server checks all of it again.
import { pick } from '../../shared/words.js';
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { fmtDay, fmtNum, fmtName, plural } from '../../shared/format.js';
import { statusChip, dots, listCard } from '../../shared/clean.js';
import { printPaper } from '../../shared/ui.js';

const W = {
  en: { rslip: 'Slip', rslipT: 'Rework slip', sure: 'Sure? Tap again', due: 'QC due', none: 'No QC due.', check: 'Check', other: 'Check another lot', pickLot: 'Pick a finished lot…', karigar: 'Karigar', colour: 'Colour', all: 'All colours',
    checked: 'Pieces checked', rejected: 'Rejected', reason: 'Why rejected?', sizes: 'Sizes', note: 'Note (if needed)', save: 'Save', cancel: 'Back', saved: 'Saved',
    rework: 'Rework out', back: 'Rework back', history: 'Checks', pass: 'pass', rej: 'rejected', out: 'out', notReady: 'QC is not ready on the server yet.', cannot: 'You can look only.',
    cancelChk: 'Cancel check', why: 'Why cancel?', pick: 'Pick…', st: { Done: 'Done', Cancelled: 'Cancelled' }, lot1: 'lot', lots: 'lots', karigars: 'By karigar',
    reasons: ['Stitching fault', 'Measurement', 'Stain / damage', 'Embroidery fault', 'Colour mismatch', 'Other'], cwhy: ['Wrong entry', 'Entered twice', 'Other'] },
  hi: { rslip: 'स्लिप', rslipT: 'रीवर्क स्लिप', sure: 'पक्का? फिर दबाएँ', due: 'QC बाकी', none: 'कोई QC बाकी नहीं।', check: 'जाँचें', other: 'और लॉट जाँचें', pickLot: 'पूरा लॉट चुनें…', karigar: 'कारीगर', colour: 'रंग', all: 'सब रंग',
    checked: 'जाँचे गए पीस', rejected: 'रिजेक्ट', reason: 'रिजेक्ट क्यों?', sizes: 'साइज़', note: 'नोट (ज़रूरत हो तो)', save: 'सेव', cancel: 'वापस', saved: 'सेव हो गया',
    rework: 'रीवर्क बाहर', back: 'रीवर्क वापस', history: 'जाँच', pass: 'पास', rej: 'रिजेक्ट', out: 'बाहर', notReady: 'QC अभी सर्वर पर तैयार नहीं।', cannot: 'आप सिर्फ़ देख सकते हैं।',
    cancelChk: 'जाँच रद्द करें', why: 'रद्द क्यों?', pick: 'चुनें…', st: { Done: 'हो गया', Cancelled: 'रद्द' }, lot1: 'लॉट', lots: 'लॉट', karigars: 'कारीगर अनुसार',
    reasons: ['सिलाई में खराबी', 'नाप', 'दाग / नुकसान', 'कढ़ाई में खराबी', 'रंग मेल नहीं', 'और कुछ'], cwhy: ['गलत एंट्री', 'दो बार एंट्री', 'और कुछ'] },
  bn: { rslip: 'স্লিপ', rslipT: 'রিওয়ার্ক স্লিপ', sure: 'নিশ্চিত? আবার চাপুন', due: 'QC বাকি', none: 'কোনো QC বাকি নেই।', check: 'যাচাই', other: 'অন্য লট যাচাই', pickLot: 'শেষ হওয়া লট বাছুন…', karigar: 'কারিগর', colour: 'রং', all: 'সব রং',
    checked: 'যাচাই করা পিস', rejected: 'বাতিল', reason: 'বাতিল কেন?', sizes: 'সাইজ', note: 'নোট (দরকার হলে)', save: 'সেভ', cancel: 'ফিরে যান', saved: 'সেভ হয়েছে',
    rework: 'রিওয়ার্ক বাইরে', back: 'রিওয়ার্ক ফেরত', history: 'যাচাই', pass: 'পাস', rej: 'বাতিল', out: 'বাইরে', notReady: 'QC এখনও সার্ভারে তৈরি নয়।', cannot: 'আপনি শুধু দেখতে পারেন।',
    cancelChk: 'যাচাই বাতিল', why: 'বাতিল কেন?', pick: 'বাছুন…', st: { Done: 'হয়েছে', Cancelled: 'বাতিল' }, lot1: 'লট', lots: 'লট', karigars: 'কারিগর অনুযায়ী',
    reasons: ['সেলাইয়ে ভুল', 'মাপ', 'দাগ / ক্ষতি', 'এমব্রয়ডারিতে ভুল', 'রং মেলে না', 'অন্য কিছু'], cwhy: ['ভুল এন্ট্রি', 'দুবার এন্ট্রি', 'অন্য কিছু'] },
};
const EN = W.en, L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const kn = (s) => String(s || '').replace(/\s+/g, ' ').trim().toLowerCase();
const SIZES = ['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
const shortLot = (no) => String(no || '').split('/').pop();

let Q = null, busy = false, F = null, msg = '', err = '';   // Q = server answer (checks + settings); F = open form

/** finished lots with the karigar of the last piece stage and the day it came back (oldest first) */
export function finishedLots(bundles) {
  const out = [];
  bundles.forEach((b) => {
    if (b.res.status !== 'Completed') return;
    const last = b.res.assemble || (b.res.pieceStages || [])[(b.res.pieceStages || []).length - 1];
    if (!last) return;
    const by = {}; let day = '';
    b.moves.filter((m) => m.type === 'R' && m.stage === last && m.qty > 0).forEach((m) => { by[m.k] = (by[m.k] || 0) + m.qty; if (m.date > day) day = m.date; });
    const k = Object.keys(by).sort((a, c) => by[c] - by[a])[0];
    if (!k) return;
    const ready = b.cols.reduce((a, c) => a + ((b.res.cols[c.id] || {}).ready || 0), 0);
    out.push({ no: b.job.no, design: b.job.design, karigar: k, stage: last, day, ready, cols: b.cols.map((c) => c.name) });
  });
  return out.sort((a, c) => String(a.day).localeCompare(String(c.day)) || String(a.no).localeCompare(String(c.no)));
}
/** QC numbers per karigar (checks, pieces, ok, rejected, pass %, rejection %, rework still out) — cancelled checks never count */
export function qcStats(checks) {
  const o = {};
  (checks || []).filter((c) => c.status !== 'Cancelled').forEach((c) => {
    const s = (o[kn(c.karigar)] = o[kn(c.karigar)] || { name: c.karigar, n: 0, pcs: 0, ok: 0, rej: 0, out: 0, jobs: new Set() });
    s.n++; s.pcs += +c.checked || 0; s.ok += +c.ok || 0; s.rej += +c.rejected || 0; s.jobs.add(c.job);
    if (c.rst === 'Out') s.out += (+c.rejected || 0) - (+c.back || 0);
  });
  Object.values(o).forEach((s) => { s.pass = s.pcs ? Math.round(s.ok / s.pcs * 1000) / 10 : null; s.rejPct = s.pcs ? Math.round(s.rej / s.pcs * 1000) / 10 : 0; });
  return o;
}
/** the app's pick: per karigar, oldest finished first, every Nth lot not yet checked (N = 2 above the rejection limit, else 5) */
export function qcDue(lots, q) {
  const st = qcStats(q.checks), done = new Set((q.checks || []).filter((c) => c.status !== 'Cancelled').map((c) => c.job)), per = {}, due = [];
  lots.forEach((l) => { (per[kn(l.karigar)] = per[kn(l.karigar)] || []).push(l); });
  Object.keys(per).forEach((k) => {
    const s = st[k], n = s && s.rejPct > (q.high_pct ?? 5) ? (q.every_high || 2) : (q.every || 5);
    per[k].forEach((l, i) => { if ((i + 1) % n === 0 && !done.has(l.no)) due.push({ ...l, every: n }); });
  });
  return due.sort((a, c) => String(a.day).localeCompare(String(c.day)));
}

export async function loadQc(redraw) {
  try { Q = await rpc('ruh_prod_qc_data'); } catch { Q = { err: true, checks: [] }; }
  redraw();
}

function formHtml(lots, photo) {
  const l = lots.find((x) => x.no === F.job);
  if (!l) return '';
  const rs = L('reasons'), szOn = +F.rejected > 0;
  return `<div class="card" style="display:grid;gap:8px">
    <div>${photo(l.design)}<b>${esc(shortLot(l.no))}</b> · ${esc(l.design)} · ${esc(fmtName(l.karigar))}</div>
    <label class="label">${L('colour')}</label><select data-qf="colour"><option value="">${L('all')}</option>${l.cols.map((c) => `<option value="${esc(c)}" ${F.colour === c ? 'selected' : ''}>${esc(fmtName(c))}</option>`).join('')}</select>
    <div class="row2"><span><label class="label">${L('checked')}</label><input inputmode="numeric" data-qf="checked" value="${esc(F.checked)}"></span>
      <span><label class="label">${L('rejected')}</label><input inputmode="numeric" data-qf="rejected" value="${esc(F.rejected)}"></span></div>
    ${szOn ? `<label class="label">${L('reason')}</label><select data-qf="reason"><option value="">${L('pick')}</option>${EN.reasons.map((r, i) => `<option value="${esc(r)}" ${F.reason === r ? 'selected' : ''}>${esc(rs[i])}</option>`).join('')}</select>
      <div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px"><small style="grid-column:1/8">${L('sizes')}</small>${SIZES.map((z) => `<span style="text-align:center"><small>${z}</small>
        <input inputmode="numeric" style="width:100%;padding:6px 2px;text-align:center" data-qz="${z}" value="${esc((F.sizes || {})[z] || '')}"></span>`).join('')}</div>` : ''}
    <label class="label">${L('note')}</label><input data-qf="note" maxlength="300" value="${esc(F.note || '')}">
    ${err ? `<div class="msg">${esc(err)}</div>` : ''}
    <div class="row2"><button class="big" id="qcx">${L('cancel')}</button><button class="big btn-main" id="qcs" ${busy ? 'disabled' : ''}>${L('save')}</button></div></div>`;
}

/** the QC screen: due list, another lot, rework out, numbers per karigar, last checks */
export function qcHtml(bundles, isSA, photo) {
  if (!Q) return `<p>…</p>`;
  if (Q.err) return `<p>${L('notReady')}</p>`;
  const lots = finishedLots(bundles), due = qcDue(lots, Q), can = !!Q.can, cw = L('cwhy');
  if (F) return formHtml(lots, photo);
  const st = qcStats(Q.checks), outs = (Q.checks || []).filter((c) => c.status !== 'Cancelled' && c.rst === 'Out');
  return `${msg ? `<div class="msg ok" style="color:var(--green)">✓ ${esc(msg)}</div>` : ''}${err ? `<div class="msg">${esc(err)}</div>` : ''}${can ? '' : `<small class="muted">${L('cannot')}</small>`}
    <b>${L('due')}</b>${due.length ? due.map((l) => listCard({ title: `${photo(l.design)}<span class="lc-t"><b>${esc(shortLot(l.no))}</b> · ${esc(l.design)}</span>`,
      main: can ? `<button class="btn-main" data-qc="${esc(l.no)}">${L('check')}</button>` : '',
      sub: dots(esc(fmtName(l.karigar)), fmtDay(l.day), `${fmtNum(l.ready)} pcs`) })).join('') : `<p>${L('none')}</p>`}
    ${can && lots.length ? `<select id="qco"><option value="">${L('other')}</option>${lots.slice().reverse().slice(0, 200).map((l) => `<option value="${esc(l.no)}">${esc(shortLot(l.no))} · ${esc(l.design)} · ${esc(fmtName(l.karigar))}</option>`).join('')}</select>` : ''}
    ${outs.length ? `<b>${L('rework')}</b>` + outs.map((c) => listCard({ title: `<span class="lc-t"><b>${esc(shortLot(c.job))}</b> · ${esc(c.design)}</span>`,   // T1: the lot, not the rework slip no.
      main: `<button data-qr="${esc(c.id)}">${L('rslip')}</button>` + (can ? `<button data-qb="${esc(c.id)}">${L('back')}</button>` : ''),
      sub: dots(esc(fmtName(c.karigar)), `${fmtNum((+c.rejected || 0) - (+c.back || 0))} pcs ${L('out')}`, esc(fmtName(c.reason || '')), esc(c.rwk || '')) })).join('') : ''}
    ${Object.keys(st).length ? `<b>${L('karigars')}</b><div class="card">${Object.values(st).sort((a, c) => c.rejPct - a.rejPct).map((s) => `<div>${esc(fmtName(s.name))}
      <small class="muted">${dots(plural(s.jobs.size, L('lot1'), L('lots')), `${fmtNum(s.pcs)} pcs`, s.pass !== null ? `${s.pass}% ${L('pass')}` : '', `${s.rejPct}% ${L('rej')}`, s.out ? `${fmtNum(s.out)} ${L('out')}` : '')}</small></div>`).join('')}</div>` : ''}
    ${(Q.checks || []).length ? `<b>${L('history')}</b>` + Q.checks.slice(0, 40).map((c) => listCard({
      title: `<span class="lc-t"><b>${esc(shortLot(c.job))}</b> · ${esc(c.design)}</span>`, status: statusChip((L('st'))[c.status] || c.status || '', c.status === 'Cancelled' ? '' : 'green'),
      main: isSA && c.test && c.status !== 'Cancelled' ? `<select data-qk="${esc(c.id)}" style="width:auto"><option value="">${L('cancelChk')}</option>${EN.cwhy.map((w, i) => `<option value="${esc(w)}">${esc(cw[i])}</option>`).join('')}</select>` : '',
      sub: dots(fmtDay(c.date), esc(fmtName(c.karigar)), `${fmtNum(c.checked)} / ${fmtNum(c.rejected)} ${L('rej')}`, esc(c.reason || ''), c.sizes ? esc(c.sizes) : '') })).join('') : ''}`;
}

export function bindQc(root, redraw, bundles) {
  const go = (job) => { if (!job) return; const l = finishedLots(bundles()).find((x) => x.no === job);
    F = { job, karigar: l ? l.karigar : '', stage: l ? l.stage : '', colour: '', checked: l && l.ready ? String(l.ready) : '', rejected: '', reason: '', sizes: {}, note: '' }; msg = ''; err = ''; redraw(); };
  root.querySelectorAll('[data-qc]').forEach((b) => b.onclick = () => go(b.dataset.qc));
  const o = root.querySelector('#qco'); if (o) o.onchange = () => go(o.value);
  root.querySelectorAll('[data-qf]').forEach((e) => { const k = e.dataset.qf;
    const set = () => { F[k] = /checked|rejected/.test(k) ? e.value.replace(/[^0-9]/g, '') : e.value; if (/checked|rejected/.test(k)) e.value = F[k]; err = ''; };
    e.oninput = set; e.onchange = () => { set(); if (k === 'rejected') redraw(); }; });
  root.querySelectorAll('[data-qz]').forEach((e) => e.oninput = () => { e.value = e.value.replace(/[^0-9]/g, ''); F.sizes = { ...(F.sizes || {}), [e.dataset.qz]: e.value }; });
  const x = root.querySelector('#qcx'); if (x) x.onclick = () => { F = null; err = ''; redraw(); };
  const s = root.querySelector('#qcs'); if (s) s.onclick = async () => {
    if (busy) return; busy = true; err = '';
    try {
      const r = await save('ruh_prod_qc_save', { p: { do: 'check', job: F.job, karigar: F.karigar, stage: F.stage, colour: F.colour, checked: F.checked, rejected: F.rejected || '0',
        reason: F.reason, sizes: F.sizes, note: F.note } }, s);
      if (r && r.ok) { msg = `${L('saved')}: ${r.id}${r.rework ? ' · ' + r.rework : ''}`; F = null; await loadQc(() => {}); } else err = (r && r.msg) || '…';
    } catch (e) { err = String(e.message || e); }
    busy = false; redraw(); };
  // rework slip (Ankit 1 Dec, share option): what goes back to the karigar — printed / shared on WhatsApp
  root.querySelectorAll('[data-qr]').forEach((b) => b.onclick = () => { const c = (Q.checks || []).find((x) => x.id === b.dataset.qr); if (!c) return;
    const out = (+c.rejected || 0) - (+c.back || 0);
    printPaper(`${L('rslipT')} ${c.rwk || c.id}`, `<table class="ptab"><tr><th>${L('lot')}</th><th>${L('karigar')}</th><th>${L('colour')}</th><th class="n">${L('out')}</th></tr>
      <tr><td>${esc(c.job)} · ${esc(c.design)}</td><td>${esc(fmtName(c.karigar))}</td><td>${esc(fmtName(c.colour || ''))}</td><td class="n"><b>${fmtNum(out)}</b> pcs${c.sizes ? `<br><small>${esc(c.sizes)}</small>` : ''}</td></tr></table>
      <p>${esc(fmtName(c.reason || ''))}${c.note ? ' · ' + esc(c.note) : ''}</p><p><small>${esc(fmtDay(c.date))} · ${esc(c.id)}</small></p>`, `Ruh ${String(c.job || '').replace(/\//g, '-')} rework slip`); });
  root.querySelectorAll('[data-qb]').forEach((b) => b.onclick = async () => {
    // T1: "Rework back" asks "Sure?" first (one tap shows it, the second saves)
    if (b.dataset.sure !== '1') { b.dataset.sure = '1'; b.textContent = L('sure'); b.classList.add('btn-main'); return; }
    const r = await save('ruh_prod_qc_save', { p: { do: 'back', id: b.dataset.qb } }, b);
    if (r && r.ok) { msg = L('saved'); await loadQc(() => {}); } else err = (r && r.msg) || '…';
    redraw(); });
  root.querySelectorAll('[data-qk]').forEach((e) => e.onchange = async () => { if (!e.value) return;
    const r = await save('ruh_prod_qc_save', { p: { do: 'cancel', id: e.dataset.qk, reason: e.value } });
    if (r && r.ok) { msg = L('saved'); await loadQc(() => {}); } else err = (r && r.msg) || '…';
    redraw(); });
}
export const qcFormOpen = () => !!F;

/** Production Home (Ankit 1 Dec): lots waiting for QC and rework pieces still out — null until the QC data is loaded */
export function qcHomeCounts(bundles) {
  if (!Q || Q.err) return null;
  const out = (Q.checks || []).filter((c) => c.status !== 'Cancelled' && c.rst === 'Out').reduce((a, c) => a + ((+c.rejected || 0) - (+c.back || 0)), 0);
  return { waiting: qcDue(finishedLots(bundles), Q).length, reworkOut: out };
}
