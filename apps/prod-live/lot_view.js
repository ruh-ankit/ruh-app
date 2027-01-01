// Production — one lot, the simple way (Ankit 1 Dec 09:28: "very clumsy and complicated"; look only, numbers from the same engine).
// 1 top card: big photo, design no., lot, ONE plain line ("141 pcs in lot · 108 back · 33 on hold"), ⋯ menu (Close / reopen)
// 2 what needs doing first ("On hold – 33 pcs with Musaraf" + Decide)
// 3 the journey as a stage row: done ✓, current highlighted, late red; who has it and how many
// 4 sizes as chips on the Ruh size chart (M/38 … 5XL/50)
// 5 History folded: plain lines, ⋯ per line, cancelled folded.
import { pick } from '../../shared/words.js';
import { fmtName, fmtDay, unitText } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { entriesHtml } from './cancel.js';
import { closeHtml } from './close.js';
import { designNumsHtml, stageTotals, N, CN_CSS } from './clear_nums.js';
import { jobCardBlock, JC_CSS, bindJobCard, showOldNo, jcFull } from './jobcard.js';
import { PF_CSS } from './part_flow.js';

const W = {
  en: { inLot: 'pcs in lot', back: 'back', hold: 'on hold', holdW: 'On hold', withK: 'with', decide: 'Decide', given: 'given', got: 'back', ready: 'Ready',
    hist: 'History', sizes: 'Sizes', late: 'late', days: 'days', notYet: 'not started', more: 'More' },
  hi: { inLot: 'पीस लॉट में', back: 'वापस', hold: 'रोके गए', holdW: 'रोका गया', withK: '—', decide: 'फ़ैसला करो', given: 'दिया', got: 'वापस', ready: 'तैयार',
    hist: 'इतिहास', sizes: 'साइज़', late: 'देर', days: 'दिन', notYet: 'शुरू नहीं', more: 'और' },
  bn: { inLot: 'পিস লটে', back: 'ফেরত', hold: 'আটকে', holdW: 'আটকে রাখা', withK: '—', decide: 'সিদ্ধান্ত নাও', given: 'দেওয়া', got: 'ফেরত', ready: 'তৈরি',
    hist: 'ইতিহাস', sizes: 'সাইজ', late: 'দেরি', days: 'দিন', notYet: 'শুরু হয়নি', more: 'আরও' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (n) => Math.round(n * 1000) / 1000;
const SZ = ['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];

/** per stage of the lot: given / back / hold (full pieces when the stage counts pieces, else the biggest part), karigars, done */
export function lotStages(b) {
  const U = b.res.units, line = {}, st = {};
  b.lines.forEach((l) => { line[l.id] = l; });
  (b.res.order || []).forEach((k) => { const u = U[k]; if (!u) return;
    const s = (st[u.stage] = st[u.stage] || { stage: u.stage, sets: null, parts: {}, done: true, any: false, kg: {} });
    if (!u.closed && !u.done) s.done = false;
    if (u.I > 0) s.any = true;
    const uom = u.lid ? ((line[u.lid] || {}).uom || 'PCS') : 'PCS';
    if (!u.lid) s.sets = { I: (s.sets ? s.sets.I : 0) + (u.Ip !== undefined ? u.Ip : u.I), R: (s.sets ? s.sets.R : 0) + u.R, H: (s.sets ? s.sets.H : 0) + (u.H || 0), uom };
    else { const p = (s.parts[uom] = s.parts[uom] || { I: 0, R: 0, H: 0, uom, n: 0 }); p.I = Math.max(p.I, u.I); p.R = Math.max(p.R, u.R); p.H = Math.max(p.H, u.H || 0); }
    Object.keys(u.K || {}).forEach((n) => { if ((u.K[n].I || 0) > 0) s.kg[fmtName(n)] = 1; });
  });
  const order = (b.job.stages && b.job.stages.length ? b.job.stages : Object.keys(st)).filter((x) => st[x]);
  return order.map((x) => { const s = st[x], pick1 = s.sets && s.sets.I > 0 ? s.sets : s.parts.PCS || Object.values(s.parts).sort((a, c) => c.I - a.I)[0] || s.sets || { I: 0, R: 0, H: 0, uom: 'PCS' };
    return { stage: x, I: r3(pick1.I), R: r3(pick1.R), H: r3(pick1.H), uom: pick1.uom, done: s.any && s.done, any: s.any, kg: Object.keys(s.kg) }; });
}

/** which lots have History open (kept across redraws and the smart refresh) */
const OPEN = new Set();
export function bindLotView(root, redraw) {
  bindJobCard(root, redraw);
  root.querySelectorAll('details.lv-h[data-no]').forEach((d) => { d.ontoggle = () => { if (d.open) OPEN.add(d.dataset.no); else OPEN.delete(d.dataset.no); }; });
}
/** opts: { photo (html), isSA, canWrite, canLot } */
export function lotViewHtml(b, opts) {
  const S = lotStages(b), lot = b.cols.reduce((a, c) => a + (Number(c.lot) || 0), 0);
  const cur = S.find((s) => s.any && !s.done) || S.find((s) => !s.any) || null, last = [...S].reverse().find((s) => s.any) || null;
  const now = cur && cur.any ? cur : last, late = (b.res.late || 0) > 0, ready = b.res.status === 'Completed';
  const unit = (s) => esc(unitText(s.uom));
  // 1 top card
  // Ankit 2 Dec 19:08: no bare '459 in lot · 116 back' — the labelled block below the top card says Lot total / Received back / Still with karigars
  const line1 = now && now.H ? `<b style="color:var(--red)">${now.H}</b> ${L('hold')}` : '', ST = stageTotals(b);
  const menu = opts.canWrite ? closeHtml(b, opts.isSA, opts.canWrite, opts.canLot) : '';
  const top = `<div class="lv-top">${opts.photo || ''}<div class="lv-t"><b class="lv-d">${esc(b.job.design)}</b><small class="muted">${esc(showOldNo(b) ? b.job.no : jcFull(b.job.no, b.job.design, b.job.date))} · ${fmtDay(b.job.date)}${b.cols.length ? ' · ' + b.cols.map((c) => `${esc(fmtName(c.name))} ${Number(c.lot) || 0}`).join(', ') : ''}${late ? ` · <b style="color:var(--red)">${b.res.late} ${L('days')} ${L('late')}</b>` : ''}</small>
      <div>${line1 || '&nbsp;'}</div></div>${menu ? `<details class="lv-dots lv-menu"${/▴|class="msg"/.test(menu) ? ' open' : ''}><summary aria-label="${L('more')}">⋯</summary><div class="lv-pop">${menu}</div></details>` : ''}</div>`;
  // 2 action card: open holds of this lot
  const holds = (b.holds || []).filter((h) => h.st === 'On Hold' && h.qty > 0), byK = {};
  holds.forEach((h) => { byK[fmtName(h.k)] = r3((byK[fmtName(h.k)] || 0) + h.qty); });
  const act = Object.keys(byK).map((k) => `<div class="lv-act"><span>⚠ <b>${L('holdW')} – ${byK[k]} ${esc(unitText('PCS'))}</b> ${L('withK')} ${esc(k)}</span><button class="btn-main" data-hg="qc">${L('decide')}</button></div>`).join('');
  // 3 journey
  const chip = (s) => { const isCur = cur && s.stage === cur.stage && s.any, red = isCur && late;
    const who = s.kg.length === 1 ? esc(s.kg[0]) + ': ' : s.kg.length ? esc(s.kg.join(', ')) + ': ' : '';
    // stage totals (all colours, all karigars) so the chip reconciles with the table: Given = Back + Still out. Done only when Still out = 0.
    const t = ST[s.stage] || { g: s.I, b: r3(s.R - s.H), o: r3(Math.max(0, s.I - s.R)) }, fin = s.any && s.done && !t.o;
    const nums = !s.any ? L('notYet') : `${fin ? '' : `<b>${N('prog')} · ${t.o} ${N('stillOutN')}</b><br>`}${N('given')} ${t.g} · ${N('back')} ${t.b} · ${N('out')} ${t.o}${s.H ? ` · <b style="color:var(--red)">${s.H} ${L('hold')}</b>` : ''}`;
    return `<div class="lv-s${fin ? ' done' : ''}${isCur || (s.any && !fin && !cur) ? ' cur' : ''}${red ? ' late' : ''}"><b>${fin ? '✓ ' : ''}${esc(stageName(s.stage))}</b><small>${s.any ? who : ''}${nums}</small></div>`; };
  const journey = `<div class="lv-j">${S.map(chip).join('<i>→</i>')}<i>→</i><div class="lv-s${ready ? ' done' : ''}"><b>${ready ? '✓ ' : ''}${L('ready')}</b></div></div>`;
  // 4 sizes as chips (Stitch receive slips)
  // audit #11: sizes are counted at one job only (the first on the route that has them — Stitch), never added again when the same pieces come back from Press etc.
  const szM = b.moves.filter((m) => m.type === 'R' && m.sizes && m.status !== 'Cancelled'), szOrd = (b.job && b.job.stages) || [], szAt = (st) => { const i = szOrd.indexOf(st); return i < 0 ? 999 : i; };
  const szSt = szM.map((m) => m.stage).sort((a, c) => szAt(a) - szAt(c))[0];
  const sizes = {}; szM.filter((m) => m.stage === szSt).forEach((m) => String(m.sizes).split(',').forEach((x) => {
    const [z, n] = x.split(':').map((y) => y.trim()); if (z && Number(n)) sizes[z] = (sizes[z] || 0) + Number(n); }));
  const zs = SZ.filter((z) => sizes[z]).concat(Object.keys(sizes).filter((z) => !SZ.includes(z)));
  const sz = zs.length ? `<div class="lv-sz">${zs.map((z) => `<span class="lv-z">${esc(z)}${SZ.includes(z) ? '/' + (38 + 2 * SZ.indexOf(z)) : ''} <b>${sizes[z]}</b></span>`).join('')}</div>` : '';
  // 5 history (folded)
  const hist = entriesHtml(b, opts.isSA, true);
  const open = OPEN.has(b.job.no) || /id="mvq"|class="msg"/.test(hist) ? ' open' : '';
  return `<div class="lv">${top}${jobCardBlock(b, opts.today || new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10), S, !!opts.canWrite)}${designNumsHtml(b)}${act}${journey}${sz}${hist.trim() ? `<details class="lv-h" data-no="${esc(b.job.no)}"${open}><summary>${L('hist')} (${b.moves.length})</summary>${hist}</details>` : ''}</div>`;
}

export const LOT_CSS = CN_CSS + JC_CSS + PF_CSS + `.lv{display:grid;gap:8px;padding:8px 0;border-top:1px solid var(--sand,var(--edge))}
.lv-top{display:flex;gap:10px;align-items:flex-start;position:relative}.lv-top img,.lv-top .ph{width:84px;height:84px;border-radius:10px;object-fit:cover;flex:none}
.lv-t{flex:1;min-width:0;display:grid;gap:2px}.lv-d{font-size:20px}
.lv-dots{position:relative}.lv-dots>summary{list-style:none;cursor:pointer;min-width:44px;min-height:44px;display:grid;place-items:center;font-size:22px;border-radius:10px}
.lv-dots>summary::-webkit-details-marker{display:none}.lv-dots[open]>summary{background:var(--sand,var(--edge-soft))}
.lv-pop,.lv-dots>button{position:absolute;right:0;top:46px;z-index:6;background:var(--bg,var(--card));border:1px solid var(--sand,var(--edge));border-radius:10px;padding:8px;min-width:220px;box-shadow:0 4px 14px rgba(0,0,0,.12)}
.lv-act{display:flex;gap:8px;align-items:center;background:var(--red-soft);border-radius:10px;padding:8px 10px}.lv-act span{flex:1}
.lv-j{display:flex;gap:4px;align-items:stretch;overflow-x:auto;padding-bottom:2px}.lv-j i{align-self:center;font-style:normal;color:var(--muted,var(--mute))}
.lv-s{flex:none;display:grid;gap:2px;padding:6px 10px;border-radius:10px;background:var(--tint);color:var(--muted,var(--mute));max-width:200px}
.lv-s small{white-space:normal}.lv-s.done{background:var(--green-soft);color:var(--green)}.lv-s.cur{background:var(--gold-tint);color:#5a3d00;outline:2px solid var(--gold,var(--gold))}
.lv-s.late{background:var(--red-soft);color:var(--red,var(--red-2));outline-color:var(--red,var(--red-2))}
.lv-sz{display:flex;gap:6px;flex-wrap:wrap}.lv-z{background:var(--tint);border-radius:999px;padding:4px 10px;font-size:14px}
.lv-h>summary{cursor:pointer;font-weight:600;min-height:44px;display:flex;align-items:center}
.lv-e{border-top:1px solid var(--sand,var(--edge));padding:6px 0}.lv-e.gone{opacity:.5}.lv-e1{display:flex;gap:8px;align-items:flex-start}.lv-e1>span{flex:1}
.lv-gone>summary{cursor:pointer;color:var(--muted,var(--mute));min-height:40px;display:flex;align-items:center}`;
