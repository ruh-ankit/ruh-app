// Production — Quality tab (live decideHold): the Super Admin sees every case still "On Hold" and decides
// Accept / Rework / Reject. Rework and Reject need a reason picked from a list (+ a few words only for "Other").
// The server (public.ruh_prod_hold_decide) checks everything again; in the pilot it writes only TEST copies.
import { save as saveOnce } from '../../shared/save.js';
import { rpc } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { fmtDay, unitText, fmtName } from '../../shared/format.js';
import { stageName } from './stage_words.js';

const REASONS = ['Karigar will fix it', 'We will fix it', 'Cannot be used', 'Karigar will pay', 'Other'];
// T1 (30 Nov): Rework shows only fix reasons, Reject only reject reasons
const REASONS_FOR = { Rework: ['Karigar will fix it', 'We will fix it', 'Other'], Rejected: ['Cannot be used', 'Karigar will pay', 'Other'] };
const W = {
  en: { tab: 'Quality', none: 'No quality case waiting.', accept: 'Accept', rework: 'Rework', reject: 'Reject', why: 'Why?', words: 'A few words',
    save: 'Save', back: 'Back', held: 'Held on', slip: 'Slip', wrong: 'Problem', done: 'Saved', pick: 'Pick the reason', write: 'Write a few words',
    reasons: { 'Karigar will fix it': 'Karigar will fix it', 'We will fix it': 'We will fix it', 'Cannot be used': 'Cannot be used', 'Karigar will pay': 'Karigar will pay', Other: 'Other' },
    err: 'Could not save. Please try again.' },
  hi: { tab: 'क्वालिटी', none: 'कोई क्वालिटी केस बाकी नहीं।', accept: 'ठीक है', rework: 'दोबारा काम', reject: 'रिजेक्ट', why: 'क्यों?', words: 'थोड़ा लिखें',
    save: 'सेव', back: 'वापस', held: 'रोका', slip: 'स्लिप', wrong: 'समस्या', done: 'सेव हो गया', pick: 'कारण चुनें', write: 'थोड़ा लिखें',
    reasons: { 'Karigar will fix it': 'कारीगर ठीक करेगा', 'We will fix it': 'हम ठीक करेंगे', 'Cannot be used': 'काम का नहीं', 'Karigar will pay': 'कारीगर पैसे देगा', Other: 'और कुछ' },
    err: 'सेव नहीं हुआ। फिर से कोशिश करें।' },
  bn: { tab: 'কোয়ালিটি', none: 'কোনো কোয়ালিটি কেস বাকি নেই।', accept: 'ঠিক আছে', rework: 'আবার কাজ', reject: 'বাতিল', why: 'কেন?', words: 'একটু লিখুন',
    save: 'সেভ', back: 'ফিরে যান', held: 'আটকানো', slip: 'স্লিপ', wrong: 'সমস্যা', done: 'সেভ হয়েছে', pick: 'কারণ বাছুন', write: 'একটু লিখুন',
    reasons: { 'Karigar will fix it': 'কারিগর ঠিক করবে', 'We will fix it': 'আমরা ঠিক করব', 'Cannot be used': 'কাজে লাগবে না', 'Karigar will pay': 'কারিগর টাকা দেবে', Other: 'অন্য কিছু' },
    err: 'সেভ হয়নি। আবার চেষ্টা করুন।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const dm = (d) => fmtDay(d);

/** Cases still On Hold, with design, colour, part and unit from the same data (oldest first). */
export function qualityList(d) {
  if (!d) return [];
  const job = {}, col = {}, line = {}, mv = {};
  (d.jobs || []).forEach((j) => { job[j.job_no] = j; });
  (d.cols || []).forEach((c) => { col[c.colour_id] = c; });
  (d.lines || []).forEach((l) => { line[l.line_id] = l; });
  (d.moves || []).forEach((m) => { mv[m.move_id] = m; });
  return (d.holds || []).filter((h) => (h.status || 'On Hold') === 'On Hold' && job[h.job_no] && String(h.issue_type || '').toUpperCase() !== 'BALANCE').map((h) => ({   // BALANCE holds are decided on the Balance BKC screen (9 Dec)
    id: h.hold_id, job: h.job_no, design: job[h.job_no].design, colour: (col[h.colour_id] || {}).colour || '', part: (line[h.line_id] || {}).part || '',
    uom: (line[h.line_id] || {}).uom || 'PCS', stage: h.stage, karigar: h.karigar_unit, qty: Number(h.qty) || 0, issue: h.issue_type || '',
    wrong: h.what_was_wrong || '', doc: h.doc_no || (mv[h.move_id] || {}).doc_no || '', held: h.held_on || '' }))
    .sort((a, b) => String(a.held).localeCompare(String(b.held)) || String(a.job).localeCompare(String(b.job)));
}

// one case open at a time: { id, dec, why, note, busy, msg }
let Q = { id: '', dec: '', why: '', note: '', busy: false, msg: '' };

export function qualityHtml(d, q) {
  const list = qualityList(d).filter((c) => !q || [c.karigar, c.design, c.job].some((x) => String(x).toLowerCase().includes(q)));
  if (!list.length) return `<p>${L('none')}</p>`;
  const R = L('reasons');
  return list.map((c) => `<div class="card" data-hold="${esc(c.id)}">
      <b style="font-size:15px">${esc(c.design)}</b> · ${esc(fmtName(c.colour))}${c.part ? ' · ' + esc(fmtName(c.part)) : ''} · ${esc(stageName(c.stage))}<br>
      <b style="font-size:16px">${c.qty} ${esc(unitText(c.uom))}</b> · ${esc(fmtName(c.karigar))}<br>
      <small>${L('wrong')}: ${esc(fmtName(c.issue))}${c.wrong && c.wrong !== 'NA' && String(c.wrong).trim().toLowerCase() !== String(c.issue).trim().toLowerCase() ? ' – ' + esc(fmtName(c.wrong)) : ''} · ${L('slip')} ${esc(c.doc)} · ${L('held')} ${dm(c.held)}</small>
      ${Q.id === c.id && Q.dec && Q.dec !== 'Accepted' ? `<div style="display:grid;gap:8px;margin-top:8px">
          <b>${L('why')}</b>
          <div class="langs" style="justify-content:flex-start;flex-wrap:wrap">${(REASONS_FOR[Q.dec] || REASONS).map((r) => `<button class="chip qr ${Q.why === r ? 'on' : ''}" data-r="${esc(r)}" style="height:44px">${esc(R[r])}</button>`).join('')}</div>
          ${Q.why === 'Other' ? `<input id="qn" placeholder="${L('words')}" maxlength="300" value="${esc(Q.note)}">` : ''}
          ${Q.msg ? `<div class="msg">${esc(Q.msg)}</div>` : ''}
          <div style="display:flex;gap:8px"><button class="qb" style="flex:1;height:52px">${L('back')}</button>
            <button class="btn-main qs" style="flex:2;height:52px" ${Q.busy ? 'disabled' : ''}>${L('save')} – ${Q.dec === 'Rework' ? L('rework') : L('reject')}</button></div></div>`
      : `${Q.id === c.id && Q.msg ? `<div class="msg">${esc(Q.msg)}</div>` : ''}
        <div style="display:flex;gap:8px;margin-top:8px">
          <button class="qd btn-main" data-dec="Accepted" style="flex:1;height:52px;background:var(--green);border-color:var(--green)" ${Q.busy ? 'disabled' : ''}>${L('accept')}</button>
          <button class="qd" data-dec="Rework" style="flex:1;height:52px">${L('rework')}</button>
          <button class="qd" data-dec="Rejected" style="flex:1;height:52px;color:var(--red);border-color:var(--red)">${L('reject')}</button></div>`}
    </div>`).join('');
}

/** Buttons of the Quality tab. redraw() draws the screen again; reload() asks the server for fresh data. */
export function bindQuality(root, redraw, reload) {
  const card = (b) => b.closest('[data-hold]').dataset.hold;
  root.querySelectorAll('.qd').forEach((b) => b.onclick = () => {
    Q = { id: card(b), dec: b.dataset.dec, why: '', note: '', busy: false, msg: '' };
    if (Q.dec === 'Accepted') save(redraw, reload); else redraw();
  });
  root.querySelectorAll('.qr').forEach((b) => b.onclick = () => { Q.why = b.dataset.r; Q.msg = ''; redraw(); });
  const n = root.querySelector('#qn'); if (n) n.oninput = () => { Q.note = n.value; };
  root.querySelectorAll('.qb').forEach((b) => b.onclick = () => { Q = { id: '', dec: '', why: '', note: '', busy: false, msg: '' }; redraw(); });
  root.querySelectorAll('.qs').forEach((b) => b.onclick = () => {
    if (!Q.why) { Q.msg = L('pick'); redraw(); return; }
    if (Q.why === 'Other' && !Q.note.trim()) { Q.msg = L('write'); redraw(); return; }
    save(redraw, reload);
  });
}

async function save(redraw, reload) {
  Q.busy = true; Q.msg = ''; redraw();
  try {
    const r = await saveOnce('ruh_prod_hold_decide', { p_hold: Q.id, p_decision: Q.dec, p_reason: Q.why, p_note: Q.why === 'Other' ? Q.note : '' });
    if (r && r.ok) { Q = { id: '', dec: '', why: '', note: '', busy: false, msg: '' }; await reload(); return; }
    Q.busy = false; Q.msg = (r && r.msg) || L('err');
  } catch { Q.busy = false; Q.msg = L('err'); }
  redraw();
}
