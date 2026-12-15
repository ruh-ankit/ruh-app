// Shared "What is needed (inputs)" panel — per part×colour stage journey + to-give / given / due.
// One source used by the Design (job) card and the Karigar card. Reads the live engine
// public.ruh_prod_part_flow(p_job). Self-contained CSS (pf-*) so it renders on any screen.
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { fmtName, fmtDay, fmtNum, unitText } from '../../shared/format.js';
import { stageName } from './stage_words.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const up = (s) => String(s || '').trim().toUpperCase().replace(/\s+/g, ' ');

const W = {
  en: { inTitle: 'What is needed (inputs)', needV: 'to give', dueV: 'due', waitV: 'Waiting on', allInV: 'All inputs are in', notStV: 'Not started', byClothV: 'by cloth', atV: 'at', given: 'Given' },
  hi: { inTitle: 'क्या चाहिए (इनपुट)', needV: 'देना है', dueV: 'बाकी', waitV: 'इनका इंतज़ार', allInV: 'सब इनपुट आ गए', notStV: 'शुरू नहीं', byClothV: 'कपड़े से', atV: 'पर है', given: 'दिया' },
  bn: { inTitle: 'কী দরকার (ইনপুট)', needV: 'দিতে হবে', dueV: 'বাকি', waitV: 'অপেক্ষায়', allInV: 'সব ইনপুট এসেছে', notStV: 'শুরু হয়নি', byClothV: 'কাপড় অনুযায়ী', atV: '—', given: 'দেওয়া' },
};
const L = pick(W);

let FLOW = {};   // ruh_prod_part_flow per job_no: { final_stage, parts } ; undefined = not loaded, null = loading
export function setPartFlow(o) { FLOW = o || {}; }
export async function loadPartFlow(job, redraw = () => {}) {
  if (!job || FLOW[job] !== undefined) return; FLOW[job] = null;
  try { const r = await rpc('ruh_prod_part_flow', { p_job: job }); FLOW[job] = r && r.parts ? r : { final_stage: '', parts: [] }; }
  catch { FLOW[job] = { final_stage: '', parts: [] }; }
  redraw();
}

export function partFlowHtml(b) {
  const f = FLOW[b.job.no];
  if (f == null) return `<div class="pf-s"><b>${L('inTitle')}</b><p class="muted">…</p></div>`;
  const fin = up(f.final_stage || ''), parts = f.parts || [];
  if (!parts.length) return '';
  const sn = (s) => (up(s) === 'NOT STARTED' ? L('notStV') : (stageName(s) || s));
  const order = [], by = {};
  parts.forEach((p) => { const k = p.part || '-'; if (!by[k]) { by[k] = []; order.push(k); } by[k].push(p); });
  const blocked = [];
  const rows = order.map((k) => {
    const g = by[k], pcs = (g[0].uom || '') === 'PCS';
    const toGive = pcs ? g.reduce((s, p) => s + (Number(p.to_give) || 0), 0) : null;
    const given = g.reduce((s, p) => s + (Number(p.given_final) || 0), 0);
    const due = pcs ? g.reduce((s, p) => s + (Number(p.due) || 0), 0) : 0;
    const last = g.map((p) => p.last_given).filter(Boolean).sort().slice(-1)[0] || '';
    const behind = g.filter((p) => up(p.current_stage) !== fin || (pcs && Number(p.due) > 0.001));
    if ((pcs && due > 0.001) || behind.length) blocked.push(k);
    const where = behind.length ? behind.map((p) => `${esc(fmtName(p.colour))} ${esc(sn(p.current_stage))}`).join(' · ') : `${L('atV')} ${esc(sn(fin))}`;
    const num = pcs
      ? `${L('needV')} ${fmtNum(toGive)} · ${L('given')} ${fmtNum(given)} · ${due > 0.001 ? `<b style="color:var(--red)">${L('dueV')} ${fmtNum(due)}</b>` : `<span style="color:var(--green)">${L('dueV')} 0</span>`}`
      : `${L('given')} ${fmtNum(given)} ${esc(unitText(g[0].uom))} · <small class="muted">${L('byClothV')}</small>`;
    return `<div class="pf-r"><span><b>${esc(fmtName(k))}</b><br><small class="muted">${where}</small></span><span class="n">${num}${last ? `<br><small class="muted">${esc(fmtDay(last))}</small>` : ''}</span></div>`;
  }).join('');
  const verdict = blocked.length
    ? `<div class="pf-flagw">⚠ ${L('waitV')}: ${blocked.map((k) => esc(fmtName(k))).join(', ')}</div>`
    : `<div class="pf-flagok">✓ ${L('allInV')}</div>`;
  return `<div class="pf-s"><b>${L('inTitle')}</b>${verdict}<div class="pf-t">${rows}</div></div>`;
}

export const PF_CSS = `.pf-s{display:grid;gap:4px;padding:8px 0;border-top:1px solid var(--sand,#e7dcc8)}.pf-s>b{font-size:14px}
.pf-t{display:grid;gap:4px}.pf-r{display:flex;justify-content:space-between;gap:10px;font-size:14px;align-items:flex-start}.pf-r .n{text-align:right;font-variant-numeric:tabular-nums}
.pf-flagw{background:#FDECEC;color:#8a1c1c;border-radius:8px;padding:5px 8px;font-size:13px;font-weight:600;margin:2px 0}.pf-flagok{background:#E8F3EA;color:#1E4D2B;border-radius:8px;padding:5px 8px;font-size:13px;font-weight:600;margin:2px 0}`;
