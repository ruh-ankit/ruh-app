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

const sn = (s) => (up(s) === 'NOT STARTED' ? L('notStV') : (stageName(s) || s));

// One source of the computed inputs/journey for a job (lot). Used by the card (partFlowHtml)
// and by the Karigar / Design reports. { loaded:false } until the engine has answered.
export function partFlowData(job) {
  const f = FLOW[job];
  if (f == null) return { loaded: false, final: '', rows: [], blocked: [] };
  const fin = up(f.final_stage || ''), parts = f.parts || [];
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
    const isBlocked = (pcs && due > 0.001) || behind.length > 0;
    if (isBlocked) blocked.push(k);
    const where = behind.length ? behind.map((p) => ({ colour: p.colour, stage: sn(p.current_stage) })) : [{ colour: '', stage: sn(fin) }];
    return { part: k, pcs, toGive, given, due, last, uom: g[0].uom || '', where, atFinal: !behind.length, blocked: isBlocked };
  });
  return { loaded: true, final: fin, rows, blocked };
}

export function partFlowHtml(b) {
  const d = partFlowData(b.job.no);
  if (!d.loaded) return `<div class="pf-s"><b>${L('inTitle')}</b><p class="muted">…</p></div>`;
  if (!d.rows.length) return '';
  const rows = d.rows.map((r) => {
    const where = r.atFinal ? `${L('atV')} ${esc(r.where[0].stage)}` : r.where.map((w) => `${esc(fmtName(w.colour))} ${esc(w.stage)}`).join(' · ');
    const num = r.pcs
      ? `${L('needV')} ${fmtNum(r.toGive)} · ${L('given')} ${fmtNum(r.given)} · ${r.due > 0.001 ? `<b style="color:var(--red)">${L('dueV')} ${fmtNum(r.due)}</b>` : `<span style="color:var(--green)">${L('dueV')} 0</span>`}`
      : `${L('given')} ${fmtNum(r.given)} ${esc(unitText(r.uom))} · <small class="muted">${L('byClothV')}</small>`;
    return `<div class="pf-r"><span><b>${esc(fmtName(r.part))}</b><br><small class="muted">${where}</small></span><span class="n">${num}${r.last ? `<br><small class="muted">${esc(fmtDay(r.last))}</small>` : ''}</span></div>`;
  }).join('');
  const verdict = d.blocked.length
    ? `<div class="pf-flagw">⚠ ${L('waitV')}: ${d.blocked.map((k) => esc(fmtName(k))).join(', ')}</div>`
    : `<div class="pf-flagok">✓ ${L('allInV')}</div>`;
  return `<div class="pf-s"><b>${L('inTitle')}</b>${verdict}<div class="pf-t">${rows}</div></div>`;
}

// Words for the reports (so they need not re-translate): the panel title + column/verdict terms.
export const PF_W = { inTitle: L('inTitle'), needV: L('needV'), dueV: L('dueV'), waitV: L('waitV'), allInV: L('allInV'), given: L('given'), byClothV: L('byClothV'), atV: L('atV'), whereW: pick({ en: { w: 'Now at' }, hi: { w: 'अभी कहाँ' }, bn: { w: 'এখন কোথায়' } })('w'), partW: pick({ en: { w: 'Part' }, hi: { w: 'प्रोडक्ट' }, bn: { w: 'প্রোডাক্ট' } })('w') };

// Print-styled "What is needed (inputs)" section for the Karigar / Design reports, one table per lot.
// jobs: [{ job, label }]. Uses the report doc classes (t / b / n / down). Empty until the lots' flow is loaded.
export function partFlowReportHtml(jobs) {
  const blocks = (jobs || []).map(({ job, label }) => {
    const d = partFlowData(job);
    if (!d.loaded || !d.rows.length) return '';
    const body = d.rows.map((r) => {
      const where = r.atFinal ? `${PF_W.atV} ${esc(r.where[0].stage)}` : r.where.map((w) => `${esc(fmtName(w.colour))} ${esc(w.stage)}`).join(', ');
      const toGive = r.pcs ? n0(r.toGive) : '–';
      const dueCell = r.pcs ? (r.due > 0.001 ? `<span class="down">${n0(r.due)}</span>` : '0') : `<span class="mut">${esc(PF_W.byClothV)}</span>`;
      return `<tr><td class="b">${esc(fmtName(r.part))}</td><td>${where}</td><td class="n">${toGive}</td><td class="n">${n0(r.given)}</td><td class="n">${dueCell}</td></tr>`;
    }).join('');
    const verdict = d.blocked.length ? `<span class="down">⚠ ${esc(PF_W.waitV)}: ${d.blocked.map((k) => esc(fmtName(k))).join(', ')}</span>` : `✓ ${esc(PF_W.allInV)}`;
    return `<h3>${label ? esc(label) + ' — ' : ''}${verdict}</h3><table class="t"><colgroup><col style="width:26%"><col style="width:34%"><col style="width:13%"><col style="width:13%"><col style="width:14%"></colgroup>
      <thead><tr><th>${esc(PF_W.partW)}</th><th>${esc(PF_W.whereW)}</th><th class="n">${esc(PF_W.needV)}</th><th class="n">${esc(PF_W.given)}</th><th class="n">${esc(PF_W.dueV)}</th></tr></thead><tbody>${body}</tbody></table>`;
  }).filter(Boolean).join('');
  return blocks ? `<h2>${esc(PF_W.inTitle)}</h2>${blocks}` : '';
}
const n0 = (v) => fmtNum(Math.round(Number(v) || 0));

export const PF_CSS = `.pf-s{display:grid;gap:4px;padding:8px 0;border-top:1px solid var(--sand,var(--edge))}.pf-s>b{font-size:14px}
.pf-t{display:grid;gap:4px}.pf-r{display:flex;justify-content:space-between;gap:10px;font-size:14px;align-items:flex-start}.pf-r .n{text-align:right;font-variant-numeric:tabular-nums}
.pf-flagw{background:var(--red-soft);color:var(--red);border-radius:8px;padding:5px 8px;font-size:13px;font-weight:600;margin:2px 0}.pf-flagok{background:var(--green-soft);color:var(--green);border-radius:8px;padding:5px 8px;font-size:13px;font-weight:600;margin:2px 0}`;
