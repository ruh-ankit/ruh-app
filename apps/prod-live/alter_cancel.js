// Production — cancel a wrong ALTER / REFERENCE entry from the Karigar card (Ankit 13 Dec 2026 19:33: "I also want an option here
// itself"). Super Admin only; one entry at a time, with a reason. Server door: public.ruh_prod_alter_cancel (nothing is deleted —
// the entry is marked Cancelled and the old row is kept). The reasons and the common words are the ones of cancel.js.
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { fmtDay, fmtNum, fmtName } from '../../shared/format.js';
import { cancelL as L, CANCEL_WHY as WHY } from './cancel.js';

const X = pick({
  en: { sa: 'Only the Super Admin can cancel.', gone: 'This entry is already cancelled.', back: 'These pieces have already come back. Cancel the receive first.' },
  hi: { sa: 'सिर्फ़ सुपर एडमिन रद्द कर सकते हैं।', gone: 'यह एंट्री पहले ही रद्द है।', back: 'ये पीस वापस आ चुके हैं। पहले प्राप्ति रद्द करें।' },
  bn: { sa: 'শুধু সুপার অ্যাডমিন বাতিল করতে পারেন।', gone: 'এই এন্ট্রি আগেই বাতিল হয়েছে।', back: 'এই পিস ফেরত এসে গেছে। আগে গ্রহণ বাতিল করুন।' },
});
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const keyOf = (a) => [a.kind, a.karigar, a.design, a.part, a.colour].map((v) => String(v || '').toUpperCase().trim()).join('|');
let A = { id: '', why: '', note: '', busy: false, msg: '' }, done = { key: '', msg: '' };
const OPEN = new Set(), reset = () => { A = { id: '', why: '', note: '', busy: false, msg: '' }; };

function formHtml() {
  const R = L('why_');
  return `<div style="display:grid;gap:8px;margin:6px 0"><b>${L('why')}</b>
    <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${WHY.map((w) => `<button class="chip alw ${A.why === w ? 'on' : ''}" data-w="${esc(w)}" style="height:44px">${esc(R[w])}</button>`).join('')}</div>
    ${A.why === 'Other' ? `<input id="aln" placeholder="${L('words')}" maxlength="200" value="${esc(A.note)}">` : ''}
    ${A.msg ? `<div class="msg">${esc(A.msg)}</div>` : ''}
    <div style="display:flex;gap:8px"><button class="alb" style="flex:1;height:52px">${L('close')}</button>
      <button class="btn-main als" style="flex:2;height:52px" ${A.busy ? 'disabled' : ''}>${L('save')} – ${L('cancel')}</button></div></div>`;
}
/** Under one "Alter due" line of a karigar: its own entries, each with Cancel (Super Admin). '' when there is nothing to show. */
export function altRowsHtml(a, isSA) {
  const rows = (a && a.rows) || []; if (!isSA || !rows.length) return '';
  const key = keyOf(a), mine = rows.some((r) => r.id === A.id) || (done.msg && done.key === key);
  return `<details class="al-ent" data-ak="${esc(key)}"${mine || OPEN.has(key) ? ' open' : ''} style="grid-column:1/-1"><summary style="min-height:44px;display:flex;align-items:center;gap:6px;cursor:pointer"><b>${L('entries')}</b> · ${rows.length}</summary>
    ${done.msg && done.key === key ? `<div class="msg">${esc(done.msg)}</div>` : ''}
    ${rows.map((r) => `<div data-al="${esc(r.id)}" data-ak2="${esc(key)}" style="border-top:1px solid var(--sand);padding:6px 0">
      <div style="display:flex;gap:8px;align-items:center"><span style="flex:1;min-width:0">${r.give ? '→ ' + L('give') : '← ' + L('back')} <b>${fmtNum(r.q)}</b> · ${fmtDay(r.d)}<br>
        <small class="muted">${esc([r.doc, r.slip, fmtName(r.by || '')].filter(Boolean).join(' · '))}</small></span>
        ${A.id === r.id ? '' : `<button class="alc" style="height:44px;color:var(--red);border-color:var(--red)">${L('cancel')}</button>`}</div>
      ${A.id === r.id ? formHtml() : ''}</div>`).join('')}</details>`;
}
/** Buttons of the list. redraw() draws the screen again; reload() reads the alter list again from the server. */
export function bindAltCancel(root, redraw, reload) {
  root.querySelectorAll('details.al-ent').forEach((d) => d.ontoggle = () => { if (d.open) OPEN.add(d.dataset.ak); else OPEN.delete(d.dataset.ak); });
  root.querySelectorAll('.alc').forEach((b) => b.onclick = () => { reset(); A.id = b.closest('[data-al]').dataset.al; done = { key: '', msg: '' }; redraw(); });
  root.querySelectorAll('.alw').forEach((b) => b.onclick = () => { A.why = b.dataset.w; A.msg = ''; redraw(); });
  root.querySelectorAll('.alb').forEach((b) => b.onclick = () => { reset(); redraw(); });
  const n = root.querySelector('#aln'); if (n) n.oninput = () => { A.note = n.value; };
  root.querySelectorAll('.als').forEach((b) => b.onclick = async () => {
    if (!A.why) { A.msg = L('pick'); redraw(); return; } if (A.why === 'Other' && !A.note.trim()) { A.msg = L('write'); redraw(); return; }
    const key = b.closest('[data-al]').dataset.ak2; A.busy = true; A.msg = ''; redraw();
    try {
      const r = await save('ruh_prod_alter_cancel', { p: { id: A.id, why: A.why, note: A.note } });
      if (r && r.ok) { reset(); OPEN.add(key); done = { key, msg: L('done') }; redraw(); await reload(); return; }
      A.busy = false; A.msg = (r && X(r.code)) || L('err');
    } catch { A.busy = false; A.msg = L('err'); }
    redraw();
  });
}
