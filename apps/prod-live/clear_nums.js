// Production — clear numbers (Ankit 2 Dec 19:08, approved mockup): every number is labelled Given / Back / Still out
// (for a karigar: "Still with him"), colour-wise, with totals that reconcile (Given = Back + Still out).
// Read only: counted from the lot's own entries (the same moves the engine uses). Cancelled entries count 0.
import { pick } from '../../shared/words.js';
import { fmtName, fmtNum, unitText } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { ENG } from './engine.js';
import { partFlowHtml } from './part_flow.js';

const W = {
  en: { lotTot: 'Lot total', recBack: 'Received back', stillK: 'Still with karigars', stillHim: 'Still with him', returned: 'Returned', given: 'Given', back: 'Back', out: 'Still out', him: 'With him',
    colour: 'Colour', total: 'Total', notGiven: 'Not yet given', done: 'Done', stillOutN: 'still out', lot: 'lot', prog: 'In progress' },
  hi: { lotTot: 'लॉट कुल', recBack: 'वापस मिला', stillK: 'कारीगरों के पास बाकी', stillHim: 'इनके पास बाकी', returned: 'लौटाया', given: 'दिया', back: 'वापस', out: 'अभी बाहर', him: 'इनके पास',
    colour: 'रंग', total: 'कुल', notGiven: 'अभी दिया नहीं', done: 'पूरा', stillOutN: 'अभी बाहर', lot: 'लॉट', prog: 'काम चालू' },
  bn: { lotTot: 'লট মোট', recBack: 'ফেরত এসেছে', stillK: 'কারিগরদের কাছে বাকি', stillHim: 'ওনার কাছে বাকি', returned: 'ফেরত দিয়েছেন', given: 'দেওয়া', back: 'ফেরত', out: 'এখনো বাইরে', him: 'ওনার কাছে',
    colour: 'রং', total: 'মোট', notGiven: 'এখনো দেওয়া হয়নি', done: 'শেষ', stillOutN: 'এখনো বাইরে', lot: 'লট', prog: 'কাজ চলছে' },
};
export const N = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (n) => Math.round(n * 1000) / 1000;

/** one block per stage + karigar of a lot: [{ stage, k, uom, cols: [{ c, g, b, o }], g, b, o }] in the lot's stage order.
 *  Full pieces (no part) are used when the stage counts pieces; else the biggest PCS part of each colour (parts are the same pieces, never added up). */
export function gbsBlocks(b, onlyK) {
  const line = {}, col = {}, A = {}, ok = onlyK ? ENG.nameKey(onlyK) : '';
  (b.lines || []).forEach((l) => { line[l.id] = l; }); (b.cols || []).forEach((c) => { col[c.id] = c; });
  (b.moves || []).forEach((m) => { const q = Number(m.qty) || 0; if (!q || m.status === 'Cancelled' || !m.k) return; if (ok && ENG.nameKey(m.k) !== ok) return;
    const key = m.stage + '|' + ENG.nameKey(m.k), blk = (A[key] = A[key] || { stage: m.stage, k: m.k, c: {} }), cc = (blk.c[m.cid] = blk.c[m.cid] || {}), x = (cc[m.lid || ''] = cc[m.lid || ''] || { I: 0, R: 0, bk: [], ap: 0, W: 0 });
    x[m.type === 'R' ? 'R' : 'I'] += q;
    // lumps typed on Give (31 + 21 + 31), and pieces counted back when metres went out (Ankit 3 Dec 13:55)
    if (m.type !== 'R' && m.bk) String(m.bk).split('+').forEach((p) => { if (p.trim()) x.bk.push(p.trim()); });
    if (m.type === 'R' && String(m.au || '').toUpperCase() === 'PCS') x.ap += Number(m.aq) || 0; });
  // audit #4: pieces sent back for rework are with the karigar again (the engine counts them the same way)
  (b.holds || []).forEach((h) => { const q = Number(h.qty) || 0; if (!q || String(h.st || '').toLowerCase() !== 'rework' || !h.k) return; if (ok && ENG.nameKey(h.k) !== ok) return;
    const blk = A[h.stage + '|' + ENG.nameKey(h.k)], x = blk && blk.c[h.cid] && blk.c[h.cid][h.lid || '']; if (x) x.W = (x.W || 0) + q; });
  const order = b.job && b.job.stages && b.job.stages.length ? b.job.stages : [];
  return Object.values(A).map((blk) => { let uom = 'PCS';
    const cols = Object.keys(blk.c).map((cid) => { const by = blk.c[cid], lids = Object.keys(by);
      let pk = by[''] && by[''].I > 0 ? '' : lids.filter((l) => l && ((line[l] || {}).uom || 'PCS') === 'PCS').sort((a, c) => by[c].I - by[a].I)[0];
      if (pk === undefined) { pk = lids.sort((a, c) => by[c].I - by[a].I)[0]; uom = (line[pk] || {}).uom || 'PCS'; }
      // audit #4: never "0 ✓" for a colour while another part of it is still out — show the part with the most still out
      if (pk) { const out = (l) => by[l].I - by[l].R + (by[l].W || 0); if (out(pk) <= 0) { const worse = lids.filter((l) => l && out(l) > 0).sort((a, c) => out(c) - out(a))[0]; if (worse) pk = worse; } }
      const x0 = by[pk] || { I: 0, R: 0, bk: [], ap: 0 }, lotPcs = Number((col[cid] || {}).lot) || 0, base = Number((line[pk] || {}).qty) || x0.I;
      // audit #4: only parts were given (no "Pieces" line) and finished pieces came back: the pieces count as that much of the part back
      const sets = pk && by[''] && !(by[''].I > 0) ? by[''].R : 0, ratio = lotPcs > 0 && base > 0 ? base / lotPcs : 1;
      const x = sets > 0 ? { ...x0, R: r3(Math.min(x0.I, x0.R + sets * ratio)), ap: x0.ap + sets } : x0, o = r3(Math.max(0, x.I - x.R + (x.W || 0)));
      const lu = (line[pk] || {}).uom || 'PCS';
      return { c: (col[cid] || {}).name || '', sort: (col[cid] || {}).sort || 0, g: r3(x.I), b: r3(x.R), o, lot: lotPcs, lumps: x.bk || [], u: lu,
        // metres out, pieces back: what is still with him, in pieces (the same ratio the Receive screen uses)
        op: lu !== 'PCS' && x.ap > 0 && lotPcs > 0 && base > 0 ? Math.max(0, Math.round(o * lotPcs / base)) : null, bp: x.ap || 0 }; })
      .filter((c) => c.g > 0 || c.b > 0).sort((a, c) => a.sort - c.sort);
    { const us = [...new Set(cols.map((c) => c.u))]; if (us.length === 1) uom = us[0]; }   // audit #4: the block's unit is the unit of its rows
    const sum = (f) => r3(cols.reduce((a, c) => a + c[f], 0));
    return { stage: blk.stage, k: blk.k, uom, cols, g: sum('g'), b: sum('b'), o: sum('o') }; })
    .filter((x) => x.cols.length).sort((a, c) => (order.indexOf(a.stage) + 1 || 99) - (order.indexOf(c.stage) + 1 || 99) || String(a.k).localeCompare(String(c.k)));
}
/** two tiles side by side: green = back / returned, amber = still out */
export const tilesHtml = (backLabel, back, outLabel, out, uom = 'PCS') => `<div class="cn-tiles"><div class="cn-t g"><small>${esc(backLabel)}</small><b>${fmtNum(back)} ${esc(unitText(uom))}</b></div>
  <div class="cn-t a"><small>${esc(outLabel)}</small><b>${fmtNum(out)} ${esc(unitText(uom))}</b></div></div>`;
/** Colour | Given | Back | Still out (him = "With him") with a Total row */
export function gbsTable(x, him) {
  const cell = (v, cls) => `<span class="cn-n${cls ? ' ' + cls : ''}">${v}</span>`;
  return `<div class="cn-tb"><div class="cn-r h"><span>${N('colour')}</span>${cell(N('given'))}${cell(N('back'))}${cell(him ? N('him') : N('out'))}</div>
    ${x.cols.map((c) => `<div class="cn-r"><span>${esc(fmtName(c.c))}</span>${cell(fmtNum(c.g))}${cell(fmtNum(c.b), c.b ? 'g' : 'm')}${cell(c.o ? fmtNum(c.o) : '0 ✓', c.o ? 'a' : 'm')}</div>`).join('')}
    <div class="cn-r t"><span>${N('total')}</span>${cell(fmtNum(x.g))}${cell(fmtNum(x.b), 'g')}${cell(fmtNum(x.o), 'a')}</div></div>`;
}
/** Design card: lot total, Received back, Still with karigars, then one labelled block per stage + karigar */
export function designNumsHtml(b) {
  const B = gbsBlocks(b), lot = (b.cols || []).reduce((a, c) => a + (Number(c.lot) || 0), 0);
  if (!B.length) return lot ? `<div class="cn"><div class="cn-l"><span>${N('lotTot')}</span><b>${fmtNum(lot)} ${esc(unitText('PCS'))}</b></div></div>` : '';
  const curStage = B[B.length - 1].stage, cur = B.filter((x) => x.stage === curStage && x.uom === 'PCS'), stillAll = r3(B.filter((x) => x.uom === 'PCS').reduce((a, x) => a + x.o, 0));
  const back = r3(cur.reduce((a, x) => a + x.b, 0)), given = r3(cur.reduce((a, x) => a + x.g, 0)), notYet = lot ? r3(Math.max(0, lot - given)) : 0;
  return `<div class="cn" data-cn="design"><div class="cn-l"><span>${N('lotTot')}</span><b>${lot ? fmtNum(lot) : '—'} ${esc(unitText('PCS'))}</b></div>
    ${tilesHtml(`${N('recBack')} · ${stageName(curStage)}`, back, N('stillK'), stillAll)}
    ${notYet ? `<small class="muted">${N('notGiven')} · ${esc(stageName(curStage))}: <b>${fmtNum(notYet)}</b></small>` : ''}
    ${B.map((x) => `<div class="cn-b"><div class="cn-bh"><b>${esc(stageName(x.stage))} · ${esc(fmtName(x.k))}</b><span class="${x.o ? 'a' : 'g'}">${x.o ? `${fmtNum(x.o)} ${N('stillOutN')}` : `✓ ${N('done')}`}</span></div>${gbsTable(x)}</div>`).join('')}</div>`;
}
/** stage totals of a lot { stage: { g, b, o } } — the stage chip uses these (all colours, all karigars), so it reconciles with the table; Done only at o = 0 */
export const stageTotals = (b) => { const o = {}; gbsBlocks(b).forEach((x) => { const t = (o[x.stage] = o[x.stage] || { g: 0, b: 0, o: 0 }); t.g = r3(t.g + x.g); t.b = r3(t.b + x.b); t.o = r3(t.o + x.o); }); return o; };
export const stageOut = (b) => { const t = stageTotals(b), o = {}; Object.keys(t).forEach((k) => { o[k] = t[k].o; }); return o; };
/** D (Ankit 2 Dec 19:49): one karigar, one stage, across all his lots — a karigar who works at several stages gets one block per stage, never mixed */
export function karigarStageHtml(list, karigar, stage) {
  const t = { g: 0, b: 0, o: 0 }; let uom = 'PCS';
  list.forEach((b) => gbsBlocks(b, karigar).filter((x) => x.stage === stage).forEach((x) => { t.g = r3(t.g + x.g); t.b = r3(t.b + x.b); t.o = r3(t.o + x.o); uom = x.uom; }));
  return `<div class="cn-sh" data-cn-stage="${esc(stage)}"><b>${esc(stageName(stage))}</b><span>${N('given')} <b>${fmtNum(t.g)}</b> · ${N('back')} <b class="g">${fmtNum(t.b)}</b> · ${N('him')} <b class="a">${fmtNum(t.o)}</b> ${esc(unitText(uom))}</span></div>`;
}
/** a small colour dot for the common colour names only (the app keeps no shade per colour) */
const DOTS = { RANI: '#c2185b', MUSTARD: '#d4a017', BLACK: '#222222', RED: '#c62828', YELLOW: '#f2c200', RAMA: '#009688', CHERRY: '#8e1b3a', PINK: '#ec6f9c', BLUE: '#1e5fa8', NAVY: '#1a2b5c',
  GREEN: '#2e7d32', MAROON: '#6a1b2d', ORANGE: '#ef7c1a', PURPLE: '#6a3fa0', WINE: '#5b1a2e', PEACH: '#f4b48e', GREY: '#8a8a8a', GRAY: '#8a8a8a', SKY: '#6bb6e8', BEIGE: '#d9c7a3', CREAM: '#f1e6c8',
  BROWN: '#6d4c33', LEMON: '#f0e04a', MEHENDI: '#7a8b2a', FIROZI: '#1aa7b8', ONION: '#b8627a', MAGENTA: '#b0227a', WHITE: '#ffffff' };
const dot = (c) => { const k = ENG.nameKey(c).toUpperCase(), h = DOTS[k] || DOTS[k.split(' ')[0]]; return h ? `<i class="kc-dot" style="background:${h}"></i>` : ''; };
const KW = { en: { lot: 'Lot', lumps: 'lumps' }, hi: { lot: 'लॉट', lumps: 'लंप' }, bn: { lot: 'লট', lumps: 'লাম্প' } }, KL = pick(KW);
/** Karigar card, one lot at one stage (mock approved 3 Dec 13:59): design + stage, one line "Returned x / y" with a slim bar, then one block per colour —
 *  with him (big), Given · Back, the lot size, and the lumps given — and a total bar. meta = { design, job, since, days, late, photo, chip } */
// ---- the simple karigar page (Ankit 29 Dec 2026, approved mock): ONE table per lot — To give · Given · Due · Back · With him — colour by colour,
// with the lump sizes of what he took in one line under the item. It replaces the lot card + the separate "What is needed (inputs)" box,
// which showed the same goods twice. Every number is counted from the lot's own slips and the engine's "still to give".
const KS = { en: { item: 'Item', toGive: 'To give', given: 'Given', due: 'Due', back: 'Back', him: 'With him', lumps: 'lumps', total: 'Total', pieces: 'Pieces', lot: 'lot', dueTo: 'Due to him', none: 'Nothing with him on this lot.' },
  hi: { item: 'आइटम', toGive: 'देना है', given: 'दिया', due: 'बाकी', back: 'वापस', him: 'इनके पास', lumps: 'लम्प', total: 'कुल', pieces: 'पीस', lot: 'लॉट', dueTo: 'इन्हें देना बाकी', none: 'इस लॉट में इनके पास कुछ नहीं।' },
  bn: { item: 'আইটেম', toGive: 'দিতে হবে', given: 'দেওয়া', due: 'বাকি', back: 'ফেরত', him: 'ওনার কাছে', lumps: 'লাম্প', total: 'মোট', pieces: 'পিস', lot: 'লট', dueTo: 'ওনাকে দিতে বাকি', none: 'এই লটে ওনার কাছে কিছু নেই।' } };
const ks = pick(KS);
const lumpTxt = (list) => { const a = list.flatMap((t) => String(t || '').split('+').map((p) => p.trim()).filter(Boolean)), out = [];
  for (let i = 0; i < a.length;) { let j = i; while (j < a.length && a[j] === a[i]) j++; out.push(j - i > 1 ? `${a[i]} × ${j - i}` : a[i]); i = j; } return out.join(' · '); };
/** rows of one lot for one karigar at one job: [{ colour, lotPcs, part, uom, toGive, given, due, back, him, lumps }] */
export function karRows(b, karigar, stage) {
  const st = String(stage || '').toUpperCase(), kk = ENG.nameKey(karigar), U = (b.res && b.res.units) || {}, out = [];
  const mv = (b.moves || []).filter((m) => m.status !== 'Cancelled' && m.qty > 0 && String(m.stage).toUpperCase() === st);
  const his = mv.some((m) => m.type === 'I' && ENG.nameKey(m.k) === kk);   // he is the karigar of this job on this lot: what is still to give is due to HIM
  ((b.res && b.res.order) || Object.keys(U)).forEach((key) => { const u = U[key]; if (!u || String(u.stage).toUpperCase() !== st) return;
    const mine = mv.filter((m) => m.cid === u.cid && (m.lid || '') === (u.lid || '') && ENG.nameKey(m.k) === kk);
    const given = r3(mine.filter((m) => m.type === 'I').reduce((a, m) => a + m.qty, 0)), back = r3(mine.filter((m) => m.type === 'R').reduce((a, m) => a + m.qty, 0));
    const due = his && !u.closed ? r3(Math.max(0, u.toIssue || 0)) : 0; if (!(given > 0) && !(due > 0)) return;
    const c = (b.cols || []).find((z) => z.id === u.cid), ln = u.lid ? (b.lines || []).find((z) => z.id === u.lid) : null;
    out.push({ colour: c ? c.name : '', lotPcs: c ? Number(c.lot) || 0 : 0, part: ln ? ln.part : '', uom: ln ? (ln.uom || 'PCS') : 'PCS', toGive: r3(given + due), given, due, back, him: r3(Math.max(0, given - back)),
      lumps: lumpTxt(mine.filter((m) => m.type === 'I' && m.bk).map((m) => m.bk)) }); });
  return out;
}
export function karSimpleCard(b, karigar, stage, meta = {}) {
  const rows = karRows(b, karigar, stage); if (!rows.length) return '';
  const cols = [...new Set(rows.map((r) => r.colour))], n = (v) => fmtNum(v), un = (r) => esc(unitText(r.uom));
  const tot = {}; rows.forEach((r) => { const t = (tot[r.uom] = tot[r.uom] || { given: 0, due: 0, back: 0, him: 0 }); t.given += r.given; t.due += r.due; t.back += r.back; t.him += r.him; });
  const body = cols.map((cn) => { const rs = rows.filter((r) => r.colour === cn), lp = rs[0].lotPcs;
    return `<tr class="ks-c"><td colspan="6"><b>${esc(fmtName(cn)) || '—'}</b>${lp ? ` · <span data-kc-lot>${ks('lot')} ${n(lp)} ${esc(unitText('PCS'))}</span>` : ''}</td></tr>` + rs.map((r) => `<tr><td>${esc(fmtName(r.part)) || ks('pieces')}</td><td class="n">${n(r.toGive)}</td><td class="n">${n(r.given)}</td><td class="n${r.due > 0 ? ' ks-due' : ''}" data-ks-due>${r.due > 0 ? `${n(r.due)} ${un(r)}` : '0'}</td><td class="n">${n(r.back)}</td><td class="n"><b>${n(r.him)}</b> ${un(r)}</td></tr>${r.lumps ? `<tr class="ks-l" data-kc-lumps><td colspan="6"><span>${ks('lumps')}</span> <i data-ks-lumps style="font-style:normal">${esc(r.lumps)}</i></td></tr>` : ''}`).join(''); }).join('');
  const totRows = Object.keys(tot).sort().map((uo) => `<tr class="ks-t"><td>${ks('total')} ${esc(unitText(uo))}</td><td class="n"></td><td class="n">${n(r3(tot[uo].given))}</td><td class="n${tot[uo].due > 0 ? ' ks-due' : ''}">${n(r3(tot[uo].due))}</td><td class="n">${n(r3(tot[uo].back))}</td><td class="n">${n(r3(tot[uo].him))}</td></tr>`).join('');
  return `<div class="kc ks${meta.late ? ' late' : ''}" data-cn="karigar" data-ks="${esc(b.job.no)}"><div class="kc-h"><div class="kc-t">${meta.photo || ''}<span><button class="jz kc-jc" data-go="job" data-j="${esc(b.job.no)}"><b>${esc(meta.design || '')}</b><span class="kc-go" aria-hidden="true">›</span></button><small>${esc(meta.sub || '')}</small></span></div><span class="kc-st">${esc(stageName(stage))}</span></div>
    <div class="ks-w"><table class="ks-tb"><tr><th>${ks('item')}</th><th class="n">${ks('toGive')}</th><th class="n">${ks('given')}</th><th class="n">${ks('due')}</th><th class="n">${ks('back')}</th><th class="n">${ks('him')}</th></tr>${body}${totRows}</table></div></div>`;
}
/** the numbers on top of an opened karigar: Given · Due to him · Back · With him, over all his lots (each unit on its own) */
export function karTopHtml(list) {
  const t = {}; list.forEach(([b, karigar, stage]) => karRows(b, karigar, stage).forEach((r) => { const x = (t[r.uom] = t[r.uom] || { given: 0, due: 0, back: 0, him: 0 }); x.given += r.given; x.due += r.due; x.back += r.back; x.him += r.him; }));
  const us = Object.keys(t).sort(); if (!us.length) return '';
  const cell = (k, lbl, cls) => `<div><small>${lbl}</small>${us.filter((uo) => t[uo][k] > 0 || us.length === 1).map((uo) => `<b class="${cls && t[uo][k] > 0 ? cls : ''}">${fmtNum(r3(t[uo][k]))} <i>${esc(unitText(uo))}</i></b>`).join('') || '<b>0</b>'}</div>`;
  return `<div class="ks-top" data-ks-top>${cell('given', ks('given'))}${cell('due', ks('dueTo'), 'ks-due')}${cell('back', ks('back'))}${cell('him', ks('him'))}</div>`;
}
export const KS_CSS = `.ks-w{overflow-x:auto}.ks-tb{width:100%;border-collapse:collapse;font-size:13px;margin-top:6px}.ks-tb th{font-size:11px;font-weight:600;color:var(--muted,var(--mute));text-align:left;padding:4px 3px}.ks-tb td{padding:5px 3px;border-top:1px solid var(--sand,var(--edge-soft))}
.ks-tb .n{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}.ks-c td{background:var(--ivory);border-top:0}.ks-l td{border-top:0;padding:0 3px 6px;font-size:12px;color:var(--muted,var(--mute))}.ks-l span{margin-right:3px}
.ks-t td{font-weight:700;border-top:2px solid var(--ink,var(--ink))}.ks-due{color:var(--red,var(--red-2));font-weight:700}
.ks-top{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin:6px 0 8px}.ks-top div{background:var(--card);border:1px solid var(--sand,var(--edge));border-radius:12px;padding:6px 4px;text-align:center}.ks-top small{display:block;font-size:11px;color:var(--muted,var(--mute))}.ks-top b{display:block;font-size:15px}.ks-top i{font-style:normal;font-size:11px;font-weight:400;color:var(--muted,var(--mute))}`;
export function karigarLotCard(b, karigar, stage, meta = {}) {
  const x = gbsBlocks(b, karigar).find((y) => y.stage === stage); if (!x) return '';
  const lot = (b.cols || []).reduce((a, c) => a + (Number(c.lot) || 0), 0), u = esc(unitText(x.uom)), pct = x.g > 0 ? Math.min(100, Math.round(100 * x.b / x.g)) : 0;
  return `<div class="kc${meta.late ? ' late' : ''}" data-cn="karigar"><div class="kc-h"><div class="kc-t">${meta.photo || ''}<span><button class="jz kc-jc" data-go="job" data-j="${esc(b.job.no)}"><b>${esc(meta.design || '')}</b><span class="kc-go" aria-hidden="true">›</span></button><small>${esc(meta.sub || '')}</small></span></div><span class="kc-st">${esc(stageName(stage))}</span></div>
    <div class="kc-pl"><small>${N('returned')} <b>${fmtNum(x.b)}</b> / ${fmtNum(x.g)} ${u}${lot ? ` · ${N('lotTot')} ${fmtNum(lot)} ${esc(unitText('PCS'))}` : ''}</small><b class="${x.o ? 'a' : 'g'}">${x.o ? `${fmtNum(x.o)} ${u} ${N('him')}` : `✓ ${N('done')}`}</b></div>
    <div class="kc-bar"><i style="width:${Math.max(pct, x.b ? 4 : 0)}%"></i></div>
    ${x.cols.map((c) => `<div class="kc-c"><div class="kc-c1"><b>${dot(c.c)}${esc(fmtName(c.c))}</b><b class="kc-big ${c.o ? 'a' : 'g'}">${c.o ? (c.op != null ? `${fmtNum(c.op)} <small>${esc(unitText('PCS'))}</small>` : `${fmtNum(c.o)} <small>${u}</small>`) : '0 ✓'}</b></div>
      <div class="kc-c2"><small>${N('given')} ${fmtNum(c.g)} · ${N('back')} ${fmtNum(c.b)}${c.bp ? ` (${fmtNum(c.bp)} ${esc(unitText('PCS'))})` : ''}</small>${c.lot ? `<span class="kc-pill" data-kc-lot>${KL('lot')} ${fmtNum(c.lot)} ${esc(unitText('PCS'))}</span>` : ''}</div>
      ${c.lumps.length > 1 ? `<div class="kc-lm" data-kc-lumps><small>${c.lumps.length} ${KL('lumps')}</small>${c.lumps.map((p) => `<span class="kc-pill">${esc(p)}</span>`).join('')}</div>` : ''}</div>`).join('')}
    <div class="kc-f"><small>${N('total')} · ${N('given')} ${fmtNum(x.g)} · ${N('back')} ${fmtNum(x.b)}</small><b>${fmtNum(x.o)} <small>${u} ${N('him')}</small></b></div>${partFlowHtml(b)}</div>`;
}
/** Karigar card, one lot at one stage: lot total, Returned, Still with him, colour-wise */
export function karigarNumsHtml(b, karigar, stage) {
  const x = gbsBlocks(b, karigar).find((y) => y.stage === stage); if (!x) return '';
  const lot = (b.cols || []).reduce((a, c) => a + (Number(c.lot) || 0), 0);
  return `<div class="cn" data-cn="karigar"><div class="cn-l"><span>${N('lotTot')}</span><b>${lot ? fmtNum(lot) : '—'} ${esc(unitText('PCS'))}</b></div>
    ${tilesHtml(N('returned'), x.b, N('stillHim'), x.o, x.uom)}${gbsTable(x, true)}</div>`;
}
export const CN_CSS = `.kc{border:1px solid var(--sand,var(--edge));border-radius:14px;background:var(--card);margin:10px 0;overflow:hidden}.kc.late{border-color:var(--red-soft)}
.kc-h{display:flex;justify-content:space-between;align-items:flex-start;gap:10px;padding:14px 14px 0}.kc-t{display:flex;gap:10px;align-items:center;min-width:0}.kc-t span{display:grid;min-width:0}.kc-t b{font-size:20px;line-height:1.15}
.kc-t small{font-size:12px;color:var(--muted,var(--mute));overflow-wrap:anywhere}.kc-st{flex:none;font-size:12px;background:var(--red-soft);color:var(--maroon);border-radius:999px;padding:3px 12px;font-weight:600}
.kc-pl{display:flex;justify-content:space-between;align-items:baseline;gap:8px;padding:12px 14px 0;flex-wrap:wrap}.kc-pl small{font-size:12px;color:var(--muted,var(--mute))}.kc-pl small b{color:var(--ink,var(--ink));font-size:13px}
.kc-pl>b{font-size:14px}.kc .a{color:var(--gold-ink)}.kc .g{color:var(--green)}.kc-bar{height:6px;border-radius:999px;background:var(--edge-soft);margin:6px 14px 12px;overflow:hidden}.kc-bar i{display:block;height:100%;background:var(--green);border-radius:999px}
.kc-c{padding:10px 14px;border-top:1px solid var(--gold-soft);display:grid;gap:5px}.kc-c1,.kc-c2,.kc-f{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.kc-c1>b:first-child{font-size:15px;min-width:0;overflow-wrap:anywhere}
.kc-big{font-size:18px;white-space:nowrap;font-variant-numeric:tabular-nums}.kc-big small,.kc-f b small{font-size:12px;font-weight:500}.kc-c2 small{font-size:12px;color:var(--muted,var(--mute));font-variant-numeric:tabular-nums}
.kc-dot{display:inline-block;width:10px;height:10px;border-radius:50%;margin-right:8px;border:1px solid rgba(0,0,0,.12)}.kc-pill{display:inline-block;border:1px solid var(--edge);border-radius:999px;padding:0 9px;font-size:12px;color:var(--ink-2);background:var(--ivory);font-variant-numeric:tabular-nums;white-space:nowrap}
.kc-lm{display:flex;flex-wrap:wrap;gap:4px 5px;align-items:center}.kc-lm small{font-size:12px;color:var(--muted,var(--mute))}.kc-f{background:var(--ivory);padding:10px 14px;border-top:1px solid var(--edge-soft)}.kc-f small{font-size:12px;color:var(--muted,var(--mute))}.kc-f b{font-size:17px;font-variant-numeric:tabular-nums}
.cn{display:grid;gap:8px}.cn-l{display:flex;justify-content:space-between;align-items:baseline;font-size:13px}.cn-l span{color:var(--muted,var(--mute))}.cn-l b{font-size:16px}
.cn-tiles{display:grid;grid-template-columns:1fr 1fr;gap:8px}.cn-t{border-radius:10px;padding:8px 10px;min-width:0}.cn-t small{display:block;font-size:11px;font-weight:600;color:var(--ink-2)}
.cn-t b{font-size:17px;font-weight:800}.cn-t.g{background:var(--green-soft)}.cn-t.g b{color:var(--green)}.cn-t.a{background:var(--gold-tint)}.cn-t.a b{color:var(--amber)}
.cn-b{border-top:1px solid var(--sand,var(--edge-soft));padding-top:8px;display:grid;gap:4px}.cn-bh{display:flex;justify-content:space-between;gap:8px;align-items:baseline;font-size:14px}
.cn-bh span{font-size:12px;font-weight:700;white-space:nowrap}.cn .a{color:var(--amber)}.cn .g{color:var(--green)}.cn .m{color:var(--muted,var(--mute))}
.cn-r{display:grid;grid-template-columns:minmax(0,1fr) 58px 58px 70px;gap:6px;font-size:13.5px;padding:4px 0;border-top:1px solid var(--gold-tint);font-variant-numeric:tabular-nums}
.cn-r.h{font-size:11px;color:var(--muted,var(--mute));border-top:0;padding:2px 0}.cn-r.t{font-weight:800;border-top:2px solid var(--sand,var(--edge-soft))}.cn-n{text-align:right;white-space:nowrap}.cn-sh{display:grid;gap:2px;background:var(--tint);border-radius:10px;padding:8px 10px;margin-top:8px;font-size:13px}.cn-sh>b{font-size:15px}.cn-n.a,.cn-n.g{font-weight:600}
.kc-jc{display:inline-flex;align-items:center;gap:6px;background:none;border:0;padding:0;margin:0;cursor:pointer;color:inherit;text-align:left;max-width:100%;font:inherit}
.kc-jc>b{text-decoration:underline;text-decoration-color:#d8c3a8;text-underline-offset:3px}
.kc-go{flex:none;color:var(--brand,var(--maroon));font-weight:800;font-size:18px;line-height:1}`;
