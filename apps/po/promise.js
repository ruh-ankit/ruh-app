// PO smart layer, phase 2 (18 Dec): the date a supplier PROMISED for a PO.
// After a WhatsApp chase, staff note the date the supplier gave. Each note is a new row on the server (ruh_po_promise_set);
// nothing is overwritten, the latest one counts. Read with ruh_po_promises. Practice mode: po_save.js refuses real POs.
// Pure parts (latest / missed / kept) are tested; the sheet is one job: pick a date, Save.
import { save } from './po_save.js';
import { fmtDay, fmtName } from '../../shared/format.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const okDate = (s) => /^\d{4}-\d{2}-\d{2}/.test(String(s || ''));
const RECV = /^(Full|Partial|Received)/;
const addDays = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10);

export const PW = {
  en: { btn: 'Promised date', title: 'Date the supplier promised', which: 'Which PO?', pick: 'Pick the date', note: 'Note (if any)', save: 'Save', back: 'Back',
    d3: 'In 3 days', d7: 'In 7 days', d15: 'In 15 days', d30: 'In 30 days', prom: 'promised {d}', missed: 'promise missed', tl: 'Supplier promised', tlMiss: 'Promise missed',
    needPo: 'Tick at least one PO.', needDate: 'Pick the date.', saved: 'Promised date saved', kept: 'Promises kept' },
  hi: { btn: 'वादे की तारीख', title: 'सप्लायर ने कौन सी तारीख दी', which: 'कौन सा PO?', pick: 'तारीख चुनें', note: 'नोट (हो तो)', save: 'सेव करें', back: 'वापस',
    d3: '3 दिन में', d7: '7 दिन में', d15: '15 दिन में', d30: '30 दिन में', prom: '{d} का वादा', missed: 'वादा टूटा', tl: 'सप्लायर का वादा', tlMiss: 'वादा टूटा',
    needPo: 'कम से कम एक PO पर टिक करें।', needDate: 'तारीख चुनें।', saved: 'वादे की तारीख सेव हुई', kept: 'वादे निभाए' },
  bn: { btn: 'কথা দেওয়া তারিখ', title: 'সাপ্লায়ার কোন তারিখ দিল', which: 'কোন PO?', pick: 'তারিখ বাছুন', note: 'নোট (থাকলে)', save: 'সেভ করুন', back: 'ফিরে যান',
    d3: '3 দিনে', d7: '7 দিনে', d15: '15 দিনে', d30: '30 দিনে', prom: '{d} তারিখের কথা', missed: 'কথা রাখেনি', tl: 'সাপ্লায়ারের কথা', tlMiss: 'কথা রাখেনি',
    needPo: 'অন্তত একটি PO-তে টিক দিন।', needDate: 'তারিখ বাছুন।', saved: 'কথা দেওয়া তারিখ সেভ হল', kept: 'কথা রেখেছে' },
};
export const pw = (lg) => { const w = PW[lg] || PW.en; return (k, o = {}) => String(w[k] ?? PW.en[k] ?? k).replace(/\{(\w)\}/g, (_, x) => (o[x] ?? '')); };

/** po → its latest promise ({ po, sup, date, note, by, at }) */
export function latestByPo(list) {
  const m = {};
  (list || []).forEach((p) => { if (!p || !p.po || !okDate(p.date)) return; const k = String(p.po).toUpperCase();
    if (!m[k] || String(p.at || '') > String(m[k].at || '')) m[k] = p; });
  return { map: m, of: (po) => m[String(po || '').toUpperCase()] || null };
}
/** the promised day passed and goods of this PO are still pending */
export const isMissed = (p, pending, today) => !!(p && pending && okDate(p.date) && String(p.date).slice(0, 10) < today);

/** promises kept per supplier: a promise is kept when goods of that PO came between the day it was noted and the promised day;
 *  missed when the promised day passed without goods; promises still running (or for POs no longer in the app) are not counted. */
export function keptBySup(list, d, today) {
  const lineOf = {}, supOf = {};
  (d.lines || []).forEach((l) => { const k = String(l.po).toUpperCase(); (lineOf[k] = lineOf[k] || new Set()).add(l.id); if (l.sup && l.sup !== '—') supOf[k] = l.sup; });
  const ins = {};   // line id → received days
  (d.receipts || []).forEach((r) => { if (RECV.test(r.type || '') && Number(r.qty) > 0 && okDate(r.date)) (ins[r.line] = ins[r.line] || []).push(String(r.date).slice(0, 10)); });
  const S = {};
  (list || []).forEach((p) => { const k = String(p.po || '').toUpperCase(), ids = lineOf[k]; if (!ids || !okDate(p.date)) return;
    const sup = p.sup || supOf[k]; if (!sup) return;
    const from = String(p.at || '').slice(0, 10) || '0000-00-00', to = String(p.date).slice(0, 10);
    const kept = [...ids].some((id) => (ins[id] || []).some((x) => x >= from && x <= to));
    if (!kept && to >= today) return;   // still running
    const s = (S[sup] = S[sup] || { kept: 0, n: 0 }); s.n++; if (kept) s.kept++;
  });
  Object.values(S).forEach((s) => { s.pct = s.n ? Math.round((s.kept / s.n) * 100) : null; });
  return S;
}

/** the little line on a chase row / PO card: "promised 22 Dec" or red "promise missed" */
export function promTag(p, pending, today, lg) {
  if (!p) return '';
  const t = pw(lg);
  return isMissed(p, pending, today) ? `<span data-prom="missed" style="color:var(--red);font-weight:600">${esc(t('missed'))} · ${esc(fmtDay(p.date))}</span>`
    : `<span data-prom="ok">${esc(t('prom', { d: fmtDay(p.date) }))}</span>`;
}
/** timeline event for smart.js timelineHtml */
export function promEvent(p, pending, today, lg) {
  if (!p) return null; const t = pw(lg), miss = isMissed(p, pending, today);
  return { d: String(p.date).slice(0, 10), k: miss ? 'pmiss' : 'prom', txt: (miss ? t('tlMiss') : t('tl')) + (p.by ? ' · ' + fmtName(p.by) : '') + (p.note ? ' · ' + p.note : '') };
}

/** the sheet: tick PO(s) (only when there are more than one), pick a date (quick chips or the calendar), Save.
 *  Resolves true when at least one promise was saved. */
export function openPromise({ pos, sup, lg, today }) {
  const t = pw(lg), list = [...new Set((pos || []).filter(Boolean))];
  return new Promise((res) => {
    const el = document.createElement('div'); el.className = 'rh-sheet'; el.dataset.promSheet = '1';
    const on = new Set(list); let date = '', busy = false, done = false;
    const quick = [3, 7, 15, 30];
    const draw = (msg) => {
      el.innerHTML = `<div class="card" style="display:grid;gap:12px;max-width:520px;margin:12px auto;width:calc(100% - 24px);box-sizing:border-box">
        <b style="font-size:18px">${esc(t('title'))}</b>${sup ? `<small style="color:var(--muted,var(--ink-2))">${esc(fmtName(sup))}</small>` : ''}
        ${list.length > 1 ? `<span class="label">${esc(t('which'))}</span><div class="chips" style="flex-wrap:wrap">${list.map((po) => `<button class="chip${on.has(po) ? ' on' : ''}" data-ppo="${esc(po)}">${on.has(po) ? '✓ ' : ''}${esc(po)}</button>`).join('')}</div>` : `<b>${esc(list[0] || '')}</b>`}
        <span class="label">${esc(t('pick'))}</span>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px">${quick.map((n) => { const v = addDays(today, n); return `<button class="big${date === v ? ' btn-main' : ''}" data-pq="${v}">${esc(t('d' + n))}<small style="display:block;font-weight:400">${esc(fmtDay(v))}</small></button>`; }).join('')}</div>
        <input type="date" id="pdt" min="${today}" max="${addDays(today, 365)}" value="${esc(date)}" style="min-height:48px">
        <input id="pnt" maxlength="200" placeholder="${esc(t('note'))}" value="${esc(el.dataset.note || '')}">
        ${msg ? `<div class="msg">${esc(msg)}</div>` : ''}
        <div class="row2"><button class="big" data-px>${esc(t('back'))}</button><button class="big btn-main" data-psave ${busy ? 'disabled' : ''}>${esc(t('save'))}</button></div></div>`;
      const di = el.querySelector('#pdt'); di.onchange = di.oninput = () => { date = di.value; };
      const ni = el.querySelector('#pnt'); ni.oninput = () => { el.dataset.note = ni.value; };
    };
    const close = (v) => { el.remove(); res(v); };
    el.onclick = async (e) => {
      if (e.target === el && !busy) return close(done);
      const b = e.target.closest('button'); if (!b || busy) return;
      if (b.dataset.ppo) { const k = b.dataset.ppo; if (on.has(k)) on.delete(k); else on.add(k); return draw(); }
      if (b.dataset.pq) { date = b.dataset.pq; return draw(); }
      if (b.hasAttribute('data-px')) return close(done);
      if (b.hasAttribute('data-psave')) {
        if (!on.size) return draw(t('needPo'));
        if (!okDate(date)) return draw(t('needDate'));
        busy = true; let bad = '';
        for (const po of list.filter((x) => on.has(x))) {
          try { const r = await save('ruh_po_promise_set', { p_po: po, p_date: date, p_note: (el.dataset.note || '').trim() }, b);
            if (r && r.ok) { done = true; on.delete(po); } else { bad = (r && r.msg) || 'Error'; break; } }
          catch (x) { bad = String((x && x.message) || x); break; }
        }
        busy = false;
        if (bad) return draw(bad);
        return close(true);
      }
    };
    draw(); document.body.appendChild(el);
  });
}
