// web/shared/prod_reports_full.js
// Production Reports screen (stage 1) — the reports the live Production data already supports.
// READ-ONLY. Data: rpc('ruh_prod_report_ops') -> { as_of, lots, parts, moves, holds, ... }.
// One pending line = one job + colour + stage + karigar + part: Given - Back = Still out.
// Look and print rules are shared with the PO reports screen (.rpf styles).
// Labels through t() (PD keyed by the English string); help text in HELP, 3 languages.

import { lang } from './words.js';
import { todayIST } from './core.js';
import { fmtNum, fmtDate } from './format.js';
import { injectRpfCss, rpfPrint, rpfFileName } from './po_reports_full.js';
import { PD, HELP } from './prod_reports_words.js';

const esc = s => (s == null ? '' : String(s)).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const tG = s => { const d = PD[lang()]; return (d && d[s] != null) ? d[s] : s; };

export async function openProdReportsFull(root, opts) {
  opts = opts || {};
  injectRpfCss();
  root.innerHTML = `<div class="rpf"><div class="rpf-load">${esc(tG('Loading reports…'))}</div></div>`;
  if (!opts.rpc) { root.innerHTML = `<div class="rpf"><div class="rpf-load">${esc(tG('No data connection.'))}</div></div>`; return; }
  let ALL;
  try { ALL = await opts.rpc('ruh_prod_report_ops'); }
  catch (e) { root.innerHTML = `<div class="rpf"><div class="rpf-load">${esc(tG('Could not load reports.'))} ${esc(String((e && e.message) || e || ''))}</div></div>`; return; }
  const soft = (fn, a) => Promise.resolve().then(() => opts.rpc(fn, a)).catch(() => null);
  const [fab, po] = await Promise.all([soft('ruh_po_fabric_ledger', { p_item: null }), soft('ruh_po_report_ops', { p_from: null, p_to: null })]);   // fabric stock: needs Purchase access; without it the report shows a note
  mount(root, Object.assign({}, ALL || {}, { fab, po }), opts.today || todayIST(), opts.me || '');
}
export function _mountForTest(root, ALL, today, me) { injectRpfCss(); mount(root, ALL || {}, today || '2026-12-23', me || ''); }

function mount(root, ALL, TODAY, ME) {
  const t = tG;
  const NUM = n => fmtNum(Math.round((+n || 0) * 10) / 10);
  const dn = s => Math.round(Date.parse(String(s).slice(0, 10) + 'T00:00:00Z') / 86400000);
  const T0 = dn(TODAY);
  const fD = s => s ? fmtDate(String(s).slice(0, 10)) : '—';
  const sum = (a, f) => a.reduce((s, x) => s + (+f(x) || 0), 0);
  const grp = (a, f) => { const m = {}; a.forEach(x => { const k = f(x); (m[k] = m[k] || []).push(x); }); return m; };
  const LATE_AFTER = 12;   // a karigar has 12 days after being given the work

  // ---- data ----
  const LOTS = (ALL.lots || []).filter(l => l.status !== 'Cancelled');
  const HOLDS = ALL.holds || [];
  const JOB = {};
  LOTS.forEach(l => { const j = (JOB[l.job_no] = JOB[l.job_no] || { job: l.job_no, design: String(l.design || '—'), date: l.job_date, cols: [] }); j.cols.push({ colour: l.colour || '—', lot: +l.lot_pcs || 0 }); });
  const MOVES = (ALL.moves || []).map(m => ({ iss: m.type === 'Issue', job: m.job_no, design: (JOB[m.job_no] || {}).design || '—', stage: m.stage || '—', kar: m.karigar || '—', colour: m.colour || '—', part: m.part || '—', q: +m.qty || 0, u: String(m.uom || '').toUpperCase().startsWith('M') ? 'MTR' : 'PCS', d: String(m.date || m.slip_date || '').slice(0, 10), due: m.due_back ? String(m.due_back).slice(0, 10) : '', slip: m.slip_type || '', sn: m.slip_no || '', by: m.by || '—' })).filter(m => m.d);
  { const run = {}; MOVES.map((m, i) => [m, i]).sort((a, b) => a[0].d.localeCompare(b[0].d) || a[1] - b[1]).forEach(([m], n) => { m.seq = n; const k = m.kar + '|' + m.u; run[k] = Math.round(((run[k] || 0) + (m.iss ? m.q : -m.q)) * 100) / 100; m.bal = run[k]; }); }   // balance with that karigar (same unit) after this entry
  const BAL = Object.values(grp(MOVES, m => [m.job, m.colour, m.stage, m.kar, m.part, m.u].join('|'))).map(ms => {
    const f = ms[0], is = ms.filter(m => m.iss), rc = ms.filter(m => !m.iss);
    const b = { job: f.job, design: f.design, colour: f.colour, stage: f.stage, kar: f.kar, part: f.part, u: f.u, given: sum(is, m => m.q), back: sum(rc, m => m.q) };
    b.out = Math.max(0, Math.round((b.given - b.back) * 100) / 100);
    b.first = is.length ? is.map(m => m.d).sort()[0] : ms.map(m => m.d).sort()[0];
    b.lastBack = rc.length ? rc.map(m => m.d).sort().pop() : '';
    b.due = is.map(m => m.due).filter(Boolean).sort().pop() || '';
    b.days = T0 - dn(b.first);
    b.lateDays = b.out > 0 ? (b.due ? T0 - dn(b.due) : b.days - LATE_AFTER) : 0;
    b.late = b.out > 0 && b.lateDays > 0;
    return b;
  });
  const STAGES = [...new Set(MOVES.map(m => m.stage))].sort((a, b) => ['DYE', 'HAND EMB', 'MACHINE EMB', 'COMPUTER EMB', 'KATHA', 'STITCH'].indexOf(a) - ['DYE', 'HAND EMB', 'MACHINE EMB', 'COMPUTER EMB', 'KATHA', 'STITCH'].indexOf(b));
  const KARS = [...new Set(MOVES.map(m => m.kar))].sort();
  const DSET = {}; LOTS.forEach(l => { DSET[String(l.design)] = 1; }); const KSET = {}; KARS.forEach(k => { KSET[k] = 1; });

  // ---- state ----
  let UNIT = 'PCS', VIEW = 'con', SORT = 'urgent', FS = '', FK = '', Q = '', FROM = '', TO = '', CUR = 'ov', GRP = 0, WIPBY = 'stage', STK = 'all', SELD = '', SELK = '', KGRP = 'kar', KOPEN = null, KSIG = '';
  const det = () => VIEW === 'det';
  const uw = () => UNIT === 'MTR' ? t('metres') : t('pcs');
  const hit = (x, d) => (!FS || x.stage === FS) && (!FK || x.kar === FK) && (!FROM || d >= FROM) && (!TO || d <= TO) && (!Q || [x.design, x.colour, x.part, x.kar, x.job].join(' ').toLowerCase().includes(Q));
  const bals = () => BAL.filter(b => b.u === UNIT && hit(b, b.first));
  const pend = () => bals().filter(b => b.out > 0);
  const moves = () => MOVES.filter(m => m.u === UNIT && hit(m, m.d));
  const srt = (a, nameF) => a.slice().sort((x, y) => SORT === 'design' ? ('' + x.design).localeCompare('' + y.design, undefined, { numeric: true }) : SORT === 'name' ? ('' + (nameF ? nameF(x) : x.kar)).localeCompare('' + (nameF ? nameF(y) : y.kar)) : SORT === 'pending' ? y.out - x.out : (y.lateDays - x.lateDays) || (y.out - x.out));

  // ---- small builders ----
  const sh = (a, b) => `<div class="sh"><h2>${a}</h2><span>${b || ''}</span></div>`;
  const sh2 = (a, b) => `<div class="sh" style="margin-top:18px"><h2 style="font-size:16px">${a}</h2><span>${b || ''}</span></div>`;
  const kpi = (k, v, s, c) => `<div class="kpi"><div class="k">${k}</div><div class="v"${c ? ` style="color:var(--${c})"` : ''}>${v}</div><div class="s">${s || ''}</div></div>`;
  const bar = (lab, v, mx, col, txt) => `<div class="bar2"><span class="lab">${esc(lab)}</span><div class="track"><div class="fill" style="width:${Math.max(2, v / (mx || 1) * 100)}%;background:${col || 'var(--accent2)'}"></div></div><span class="num" style="width:130px">${txt || NUM(v)}</span></div>`;
  const none = n => `<tr><td colspan="${n}">${t('Nothing here for this filter.')}</td></tr>`;
  const tbl = (heads, body, n) => `<div class="scrollx"><table class="tbl"><thead><tr>${heads.map(h => h[0] === '#' ? `<th class="n">${/ [↑↓]$/.test(h) ? esc(h.slice(1)) : t(h.slice(1))}</th>` : `<th>${t(h)}</th>`).join('')}</tr></thead><tbody>${body || none(heads.length)}</tbody></table></div>`;
  const dl = d => `<span class="lk" data-des="${esc(d)}">#${esc(d)}</span>`;
  const kl = k => `<span class="lk" data-kar="${esc(k)}">${esc(k)}</span>`;
  const latePill = b => b.out <= 0 ? `<span class="pill pg">${t('all back')}</span>` : b.late ? `<b style="color:var(--bad)">${b.lateDays}</b>` : `<span class="pill pg">${t('on time')}</span>`;
  const lateRule = () => `<p class="note">${t('Late = more than 12 days with the karigar, or past the return date on the slip.')}</p>`;
  const cut = (a, n) => det() || a.length <= n ? [a, ''] : [a.slice(0, n), `<p class="note">${n} / ${a.length} · ${t('Switch to Detailed for all.')}</p>`];
  const balRow = (b, by) => `<tr><td class="b">${dl(b.design)}</td><td>${esc(b.colour)}</td><td>${esc(b.part.slice(0, 34))}</td><td>${by === 'kar' ? esc(b.stage) : kl(b.kar)}</td><td class="n">${NUM(b.given)}</td><td class="n">${NUM(b.back)}</td><td class="n b" style="color:var(--accent)">${NUM(b.out)}</td><td>${fD(b.first)}</td><td>${latePill(b)}</td></tr>`;
  const balTbl = (a, by) => tbl(['Design', 'Colour', 'Item', by === 'kar' ? 'Stage' : 'Karigar', '#Given', '#Back', '#Still out', 'Given on', 'Days late'], a.map(b => balRow(b, by)).join(''));

  // ---- reports ----
  function ov() {
    const p = pend(), late = p.filter(b => b.late), mv = moves(), wk = mv.filter(m => T0 - dn(m.d) < 7);
    const jobsOpen = new Set(p.map(b => b.job)).size;
    const bs = STAGES.map(s => [s, sum(p.filter(b => b.stage === s), b => b.out)]), bk = Object.entries(grp(p, b => b.kar)).map(([k, l]) => [k, sum(l, b => b.out), l.some(b => b.late)]).sort((a, b) => b[1] - a[1]).slice(0, 7);
    let h = sh(t('Floor overview'), TODAY ? fD(TODAY) : '') + `<div class="kpis">${kpi(t('Lots in work'), jobsOpen, new Set(p.map(b => b.design)).size + ' ' + t('designs'))}${kpi(t('With karigars'), NUM(sum(p, b => b.out)), uw())}${kpi(t('Late'), NUM(sum(late, b => b.out)), late.length + ' ' + t('lines'), 'bad')}${kpi(t('Given, 7 days'), NUM(sum(wk.filter(m => m.iss), m => m.q)), uw())}${kpi(t('Back, 7 days'), NUM(sum(wk.filter(m => !m.iss), m => m.q)), uw())}${kpi(t('On hold'), HOLDS.filter(x => /hold|open/i.test(x.status || '')).length, t('quality holds'), 'warn')}</div><div class="grid3"><div class="card"><h3>${t('Still out, by stage')}</h3>${bs.map(x => bar(x[0], x[1], Math.max(...bs.map(y => y[1])))).join('')}</div><div class="card"><h3>${t('Still out, by karigar')}</h3>${bk.map(x => bar(x[0], x[1], bk[0] ? bk[0][1] : 1, x[2] ? 'var(--bad)' : 'var(--gold)')).join('')}</div></div>`;
    h += sh2(t('By stage'), uw()) + tbl(['Stage', '#Lots', '#Given', '#Back', '#Still out', '#Late lines', '#Lots late', '#Late', '#Oldest, days'], STAGES.map(s => { const l = bals().filter(b => b.stage === s), lt = l.filter(b => b.late); return `<tr><td class="b">${esc(s)}</td><td class="n">${new Set(l.filter(b => b.out > 0).map(b => b.job)).size}</td><td class="n">${NUM(sum(l, b => b.given))}</td><td class="n">${NUM(sum(l, b => b.back))}</td><td class="n b">${NUM(sum(l, b => b.out))}</td><td class="n">${lt.length || ''}</td><td class="n">${new Set(lt.map(b => b.job)).size || ''}</td><td class="n"${lt.length ? ' style="color:var(--bad)"' : ''}>${lt.length ? NUM(sum(lt, b => b.out)) : ''}</td><td class="n">${lt.length ? Math.max(...lt.map(b => b.lateDays)) : ''}</td></tr>`; }).join(''));
    h += sh2(t('Stage × Karigar'), t('who holds how much') + ' · ' + uw()) + gridHtml() + `<p class="note">${t('Red = that karigar has late work at that stage.')}</p>` + lateRule();
    return h;
  }
  function attn() {
    const p = pend(), items = [];
    p.filter(b => b.late && b.back > 0).forEach(b => items.push([b.lateDays + 100, 'pb', t('Late'), b.design, esc(b.stage), NUM(b.out), b.lateDays, b.kar]));
    p.filter(b => b.late && b.back === 0).forEach(b => items.push([b.lateDays + 100, 'pw', t('No receive entered'), b.design, esc(b.stage), NUM(b.out), b.lateDays, b.kar]));
    HOLDS.filter(x => /hold|open/i.test(x.status || '') && (!FK || x.karigar === FK) && (!FS || x.stage === FS)).forEach(x => items.push([90, 'pa', t('On hold'), (JOB[x.job_no] || {}).design || '—', esc(x.stage || '') + (x.issue ? ' · ' + esc(x.issue) : ''), NUM(x.qty), '', x.karigar || '—']));
    items.sort((a, b) => b[0] - a[0]);
    const c = k => items.filter(i => i[1] === k).length; const [show, note] = cut(items, 20);
    return sh(t('Needs attention'), items.length + ' ' + t('to act on')) + `<div class="kpis">${kpi(t('Late'), c('pb'), t('lines'), 'bad')}${kpi(t('No receive entered'), c('pw'), t('lines'), 'warn')}${kpi(t('On hold'), c('pa'), t('quality holds'), 'warn')}</div><div style="margin-top:14px">${tbl(['Type', 'Design', 'Stage', '#Still out', '#Days late', 'Karigar'], show.map(r => `<tr><td><span class="pill ${r[1]}">${r[2]}</span></td><td class="b">${dl(r[3])}</td><td>${r[4]}</td><td class="n">${r[5]}</td><td class="n b" style="color:var(--bad)">${r[6]}</td><td>${kl(r[7])}</td></tr>`).join(''))}</div>${note}${lateRule()}`;
  }
  function gridHtml() {
    const p = pend(); const ks = Object.entries(grp(p, b => b.kar)).map(([k, l]) => [k, sum(l, b => b.out)]).sort((a, b) => b[1] - a[1]).slice(0, det() ? 40 : 10).map(x => x[0]);
    const cell = (k, s) => sum(p.filter(b => b.kar === k && b.stage === s), b => b.out); let mx = 1; ks.forEach(k => STAGES.forEach(s => { mx = Math.max(mx, cell(k, s)); }));
    const shd = v => { if (!v) return 'var(--card)'; const x = v / mx; return x > .75 ? 'var(--h4)' : x > .5 ? 'var(--h3)' : x > .3 ? 'var(--h2)' : x > .12 ? 'var(--h1)' : 'var(--h0)'; };
    const lt = (k, s) => p.some(b => b.kar === k && b.stage === s && b.late);
    return `<div class="scrollx"><table class="hm"><thead><tr><th>${t('Karigar')}</th>${STAGES.map(s => `<th>${esc(s)}</th>`).join('')}<th>${t('Total')}</th></tr></thead><tbody>${ks.map(k => `<tr><th>${kl(k)}</th>${STAGES.map(s => { const v = cell(k, s); return `<td class="${v ? '' : 'z'}" style="background:${shd(v)}${v && lt(k, s) ? ';color:var(--bad);font-weight:800' : ''}">${v ? NUM(v) : ''}</td>`; }).join('')}<td class="b">${NUM(sum(STAGES, s => cell(k, s)))}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function wip() {
    const p = pend(), by = WIPBY, key = b => by === 'stage' ? b.stage : by === 'des' ? b.design : b.kar;
    const tg = `<div class="controls" style="margin-top:0"><div class="seg" id="wipby"><button data-w="stage" class="${by === 'stage' ? 'on' : ''}">${t('By stage')}</button><button data-w="kar" class="${by === 'kar' ? 'on' : ''}">${t('By karigar')}</button><button data-w="des" class="${by === 'des' ? 'on' : ''}">${t('By design')}</button></div><span class="cl">${NUM(sum(p, b => b.out))} ${uw()} · ${p.length} ${t('lines')}</span></div>`;
    const g = Object.entries(grp(p, key)).map(([k, l]) => ({ k, l, out: sum(l, b => b.out), late: l.filter(b => b.late).length, worst: Math.max(0, ...l.map(b => b.lateDays)) })).sort((a, b) => SORT === 'name' || SORT === 'design' ? a.k.localeCompare(b.k, undefined, { numeric: true }) : SORT === 'pending' ? b.out - a.out : (b.late - a.late) || (b.out - a.out));
    const head = sh(t('Pending by stage & karigar'), t('which design is pending, where, and with whom')) + tg;
    if (!det()) return head + tbl([by === 'stage' ? 'Stage' : by === 'des' ? 'Design' : 'Karigar', '#Lots', by === 'des' ? '#Colours' : '#Designs', by === 'stage' ? '#Karigars' : '#Stages', '#Still out', '#Late lines', '#Days late'], g.map(x => `<tr><td class="b">${by === 'stage' ? esc(x.k) : by === 'des' ? dl(x.k) : kl(x.k)}</td><td class="n">${new Set(x.l.map(b => b.job)).size}</td><td class="n">${new Set(x.l.map(b => by === 'des' ? b.colour : b.design)).size}</td><td class="n">${new Set(x.l.map(b => by === 'stage' ? b.kar : b.stage)).size}</td><td class="n b" style="color:var(--accent)">${NUM(x.out)}</td><td class="n">${x.late || ''}</td><td class="n b" style="color:var(--bad)">${x.worst || ''}</td></tr>`).join('')) + lateRule();
    return head + g.map(x => sh2(by === 'des' ? dl(x.k) : esc(x.k), `${x.l.length} ${t('lines')} · ${NUM(x.out)} ${uw()}`) + balTbl(srt(x.l), by === 'kar' ? 'kar' : 'stage')).join('') + lateRule();
  }
  function open() {
    const g = Object.entries(grp(pend(), b => b.job)).map(([j, l]) => ({ j, l, design: l[0].design, out: sum(l, b => b.out), lateDays: Math.max(0, ...l.map(b => b.lateDays)), kar: l[0].kar })).sort((a, b) => SORT === 'design' ? a.design.localeCompare(b.design, undefined, { numeric: true }) : SORT === 'pending' ? b.out - a.out : SORT === 'name' ? a.kar.localeCompare(b.kar) : (b.lateDays - a.lateDays) || (b.out - a.out));
    const head = sh(t('Open lots'), g.length + ' ' + t('lots in work'));
    if (det()) return head + tbl(['Design', 'Colour', 'Item', 'Karigar', '#Given', '#Back', '#Still out', 'Given on', 'Days late'], g.map(x => `<tr style="background:#fbf7f1"><td colspan="9"><b>${esc(x.j)}</b> · ${dl(x.design)} · ${[...new Set(x.l.map(b => esc(b.stage)))].join(', ')} · ${Math.max(...x.l.map(b => b.days))} ${t('days open')} · <b>${NUM(x.out)} ${uw()}</b></td></tr>` + srt(x.l).map(b => balRow(b)).join('')).join('')) + lateRule();
    const [show, note] = cut(g, 40);
    return head + tbl(['Design', 'Lot', 'Stage', 'Karigar', '#Colours', '#Still out', 'Started', 'Status'], show.map(x => `<tr><td class="b">${dl(x.design)}</td><td>${esc(x.j)}</td><td>${[...new Set(x.l.map(b => esc(b.stage)))].join(', ')}</td><td>${[...new Set(x.l.map(b => b.kar))].map(kl).join(', ')}</td><td class="n">${new Set(x.l.map(b => b.colour)).size}</td><td class="n b" style="color:var(--accent)">${NUM(x.out)}</td><td>${fD((JOB[x.j] || {}).date)}</td><td>${x.lateDays > 0 ? `<span class="pill pb">${x.lateDays}${t('d late')}</span>` : `<span class="pill pg">${t('on time')}</span>`}</td></tr>`).join('')) + note;
  }
  function bydes() {
    const ok = d => !Q || d.toLowerCase().includes(Q);
    const g = Object.entries(grp(Object.values(JOB).filter(j => ok(j.design)), j => j.design)).map(([d, js]) => ({ d, js, lot: sum(js, j => sum(j.cols, c => c.lot)), out: sum(BAL.filter(b => b.design === d && b.u === UNIT), b => b.out) })).sort((a, b) => SORT === 'pending' ? b.out - a.out : b.js.length - a.js.length || a.d.localeCompare(b.d, undefined, { numeric: true }));
    const [show, note] = cut(g, 30);
    return sh(t('Lots by design'), g.length + ' ' + t('designs')) + tbl(['Design', '#Lots', '#Colours', '#Lot pcs', '#Still out', 'First lot'], show.map(x => `<tr><td class="b">${dl(x.d)}</td><td class="n">${x.js.length}</td><td class="n">${sum(x.js, j => j.cols.length)}</td><td class="n">${x.lot ? NUM(x.lot) : '—'}</td><td class="n b">${x.out ? NUM(x.out) : '—'}</td><td>${fD(x.js.map(j => j.date).filter(Boolean).sort()[0])}</td></tr>`).join('')) + note;
  }
  function stuck() {
    const all = pend().filter(b => b.late), nb = pend().filter(b => b.back === 0 && b.days > LATE_AFTER);
    const a = srt(STK === 'nb' ? nb : all); const [show, note] = cut(a, 25);
    const chips = `<div class="controls" style="margin-top:0"><div class="seg" id="stk"><button data-k="all" class="${STK === 'all' ? 'on' : ''}">${t('All late')} · ${all.length}</button><button data-k="nb" class="${STK === 'nb' ? 'on' : ''}">${t('Nothing back')} · ${nb.length}</button></div></div>`;
    return sh(t('Stuck / late'), `${a.length} ${t('lines')} · ${NUM(sum(a, b => b.out))} ${uw()}`) + chips + `<div class="kpis">${kpi(t('Late'), NUM(sum(all, b => b.out)), all.length + ' ' + t('lines'), 'bad')}${kpi(t('Oldest, days'), all.length ? Math.max(...all.map(b => b.lateDays)) : 0, t('days late'))}${kpi(t('Karigars'), new Set(all.map(b => b.kar)).size, t('with late work'))}${kpi(t('Nothing back'), nb.length, t('given 12+ days ago, nothing entered back'), nb.length ? 'warn' : '')}</div><div style="margin-top:14px">${balTbl(show)}</div>` + note + lateRule();
  }
  // PENDING LIST in the standard report format (Ankit 27 Dec 2026: the same format as the Purchase Pending list, karigar-wise):
  // number boxes, one block per karigar (or design, or stage) that opens and closes, design and colour written once, block total.
  // Every unit on one screen: pieces and metres are shown side by side and never added together.
  function kpend() {
    const a = BAL.filter(b => b.out > 0 && hit(b, b.first));
    const q2 = l => { const p = sum(l.filter(b => b.u === 'PCS'), b => b.out), m = sum(l.filter(b => b.u === 'MTR'), b => b.out); return [p ? NUM(p) + ' ' + t('pcs') : '', m ? NUM(m) + ' ' + t('metres') : ''].filter(Boolean).join(' + ') || '0'; };
    const late = a.filter(b => b.late), oldest = Math.max(0, ...late.map(b => b.lateDays));
    const keyF = KGRP === 'design' ? (b => b.design) : KGRP === 'stage' ? (b => b.stage) : (b => b.kar);
    const cmpN = (x, y) => ('' + x).localeCompare('' + y, undefined, { numeric: true });
    const groups = Object.entries(grp(a, keyF)).map(([k, l]) => ({ k, l, late: l.filter(b => b.late).length, ld: Math.max(0, ...l.map(b => b.lateDays)), out: sum(l, b => b.out) }))
      .sort((x, y) => SORT === 'name' || SORT === 'design' ? cmpN(x.k, y.k) : SORT === 'pending' ? y.out - x.out : (y.ld - x.ld) || (y.out - x.out));
    const sig = [KGRP, Q, FS, FK, FROM, TO].join('|'); if (sig !== KSIG) { KSIG = sig; KOPEN = null; }
    const open = KOPEN != null ? KOPEN : !!(Q || FS || FK || groups.length <= 3);
    const c1 = b => KGRP === 'kar' ? b.design : b.kar, c2 = b => KGRP === 'stage' ? '#' + b.design + ' ' + b.colour : b.colour, c4 = b => KGRP === 'stage' ? b.job : b.stage;
    const H = KGRP === 'kar' ? ['Design', 'Colour', 'Item', 'Stage'] : KGRP === 'design' ? ['Karigar', 'Colour', 'Item', 'Stage'] : ['Karigar', 'Design', 'Item', 'Job'];
    const block = g => { const l = g.l.slice().sort((x, y) => cmpN(c1(x), c1(y)) || cmpN(c2(x), c2(y)) || (y.lateDays - x.lateDays));
      const rows = l.map((b, i) => { const f1 = !i || c1(l[i - 1]) !== c1(b), f2 = f1 || c2(l[i - 1]) !== c2(b);
        let n1 = 0, n2 = 0; if (f1) { n1 = 1; while (i + n1 < l.length && c1(l[i + n1]) === c1(b)) n1++; } if (f2) { n2 = 1; while (i + n2 < l.length && c1(l[i + n2]) === c1(b) && c2(l[i + n2]) === c2(b)) n2++; }
        return `<tr class="${f1 ? 'f' : f2 ? 'c' : ''}">${f1 ? `<td class="d" rowspan="${n1}">${KGRP === 'kar' ? dl(b.design) : kl(b.kar)}</td>` : ''}${f2 ? `<td class="dp-c" rowspan="${n2}">${esc(c2(b))}</td>` : ''}<td>${esc(b.part.slice(0, 40))}</td><td class="x-h">${esc(c4(b))}</td><td class="n x-h">${NUM(b.given)}</td><td class="n x-h">${NUM(b.back)}</td><td class="n du">${NUM(b.out)} <small>${b.u === 'MTR' ? t('metres') : t('pcs')}</small></td><td class="x-h">${fD(b.first)}</td><td>${b.late ? `<span class="pill pb dp-p">${b.lateDays} ${t('days late')}</span>` : `<span class="pill pg dp-p">${t('on time')}</span>`}</td></tr>`; }).join('');
      return `<details class="dpa"${open ? ' open' : ''}><summary class="dp-v"><b>${KGRP === 'design' ? '#' : ''}${esc(g.k)}</b><span>${g.l.length} ${t(g.l.length === 1 ? 'line' : 'lines')}${g.late ? ' · ' + g.late + ' ' + t('late') + ' · ' + t('oldest') + ' ' + g.ld + ' ' + t('days') : ''}</span><em>${q2(g.l)}</em></summary>
        ${KGRP === 'kar' ? `<div class="controls noprint" style="margin:6px 8px 0;justify-content:flex-end"><button class="btn kpWa" data-k="${esc(g.k)}">${t('Send on WhatsApp')}</button></div>` : ''}
        <table class="dp-t"><thead><tr>${H.map((h, i) => `<th${i === 3 ? ' class="x-h"' : ''}>${t(h)}</th>`).join('')}<th class="n x-h">${t('Given')}</th><th class="n x-h">${t('Back')}</th><th class="n">${t('Still out')}</th><th class="x-h">${t('Given on')}</th><th>${t('Days late')}</th></tr></thead><tbody>${rows}<tr class="tt"><td colspan="3">${esc(g.k)} ${t('total')}</td><td class="x-h"></td><td class="x-h"></td><td class="x-h"></td><td class="n">${q2(g.l)}</td><td class="x-h"></td><td></td></tr></tbody></table></details>`; };
    const nK = new Set(a.map(b => b.kar)).size, nD = new Set(a.map(b => b.design)).size;
    return sh(t('Pending list'), t('Given − Back = Still out') + ' · ' + t('every unit in one list')) +
      `<div class="kpis">${kpi(t('Pieces out'), NUM(sum(a.filter(b => b.u === 'PCS'), b => b.out)), a.filter(b => b.u === 'PCS').length + ' ' + t('lines'))}${kpi(t('Metres out'), NUM(sum(a.filter(b => b.u === 'MTR'), b => b.out)), a.filter(b => b.u === 'MTR').length + ' ' + t('lines'))}${kpi(t('Late lines'), late.length, late.length ? t('oldest') + ' ' + oldest + ' ' + t('days') : '', late.length ? 'bad' : '')}${kpi(t('Karigars'), nK, nD + ' ' + t('designs'))}</div>` +
      `<div class="duea prt"><div class="controls noprint" style="margin:8px 0"><div class="seg" id="kpGrp"><button data-g="kar"${KGRP === 'kar' ? ' class="on"' : ''}>${t('By karigar')}</button><button data-g="design"${KGRP === 'design' ? ' class="on"' : ''}>${t('By design')}</button><button data-g="stage"${KGRP === 'stage' ? ' class="on"' : ''}>${t('By stage')}</button></div><button class="btn" id="kpAll">${open ? t('Close all') : t('Open all')}</button></div>
      ${groups.length ? groups.map(block).join('') : `<p class="note">${t('Nothing here for this filter.')}</p>`}</div>` + lateRule();
  }
  function kdue() {
    const g = Object.entries(grp(bals(), b => det() ? b.kar + '|' + b.stage : b.kar)).map(([k, l]) => ({ kar: l[0].kar, stage: l[0].stage, l, given: sum(l, b => b.given), back: sum(l, b => b.back), out: sum(l, b => b.out), late: l.filter(b => b.late).length, lateDays: Math.max(0, ...l.map(b => b.lateDays)) })).filter(x => x.out > 0 || det());
    const a = g.sort((x, y) => SORT === 'name' || SORT === 'design' ? x.kar.localeCompare(y.kar) : SORT === 'pending' ? y.out - x.out : (y.lateDays - x.lateDays) || (y.out - x.out));
    const wkOf = k => sum(MOVES.filter(m => m.kar === k && m.u === UNIT && !m.iss && T0 - dn(m.d) < 28), m => m.q) / 4, outOf = k => sum(BAL.filter(b => b.kar === k && b.u === UNIT), b => b.out);
    const load = k => { const wk = wkOf(k), w = wk ? outOf(k) / wk : null; return `<td class="n">${wk ? NUM(wk) : ''}</td><td class="n b">${w == null ? '' : NUM(w)}</td><td>${w == null ? `<span class="pill pw">${t('nothing back yet')}</span>` : w > 2.5 ? `<span class="pill pb">${t('overloaded')}</span>` : w < 1 ? `<span class="pill pg">${t('free')}</span>` : `<span class="pill pn">${t('busy')}</span>`}</td>`; };
    const old = l => { const d = l.filter(b => b.out > 0).map(b => b.first).sort()[0]; return d ? fD(d) : ''; };
    return sh(t('Karigar balance'), t('Given − Back = Still out') + ' · ' + uw()) + tbl(['Karigar'].concat(det() ? ['Stage'] : []).concat(['#Given', '#Back', '#Still out', '#Late lines', '#Days late', 'Oldest given']).concat(det() ? [] : ['#Back per week', '#Weeks of work', 'Load']), a.map(x => `<tr><td class="b">${kl(x.kar)}</td>${det() ? `<td>${esc(x.stage)}</td>` : ''}<td class="n">${NUM(x.given)}</td><td class="n">${NUM(x.back)}</td><td class="n b" style="color:var(--accent)">${NUM(x.out)}</td><td class="n">${x.late || ''}</td><td class="n b" style="color:var(--bad)">${x.out > 0 && x.lateDays > 0 ? x.lateDays : ''}</td><td>${old(x.l)}</td>${det() ? '' : load(x.kar)}</tr>`).join('')) + `<p class="note">${t('Back per week = average of the last 4 weeks.')}</p>` + lateRule();
  }
  const karPick = id => { const k = (SELK && KSET[SELK]) ? SELK : (FK || (Object.entries(grp(BAL.filter(b => b.out > 0), b => b.kar)).sort((a, b) => b[1].length - a[1].length)[0] || [KARS[0]])[0]); return [k, `<div class="controls" style="margin-top:0"><select id="${id}" class="sel">${KARS.map(x => `<option value="${esc(x)}"${x === k ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>`]; };
  function kstmt() {
    const [k, pick] = karPick('kPick'); const l = BAL.filter(b => b.kar === k && b.u === UNIT && b.out > 0).sort((a, b) => b.lateDays - a.lateDays);
    return sh(t('Karigar statement'), t('one page per karigar')) + pick.replace('</select></div>', `</select><button class="btn" id="ksWa">${t('Share on WhatsApp')}</button></div>`) + `<div class="card"><div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:10px;flex-wrap:wrap"><img src="./ruh-logo.png" alt="Ruh" style="width:34px;height:34px;border-radius:8px;object-fit:cover"><div><b style="font-size:16px">${esc(k)}</b><div style="color:var(--mut);font-size:12px">${t('Pending statement')} · ${fD(TODAY)}</div></div><span style="margin-left:auto;text-align:right"><b>${NUM(sum(l, b => b.out))} ${uw()} ${t('still out')}</b><div style="color:var(--bad);font-size:12px">${NUM(sum(l.filter(b => b.late), b => b.out))} ${t('late')}</div></span></div>${tbl(['Design', 'Colour', 'Item', 'Stage', '#Still out', 'Given on', 'Status'], l.map(b => `<tr><td class="b">${dl(b.design)}</td><td>${esc(b.colour)}</td><td>${esc(b.part.slice(0, 32))}</td><td>${esc(b.stage)}</td><td class="n b">${NUM(b.out)}</td><td>${fD(b.first)}</td><td>${latePill(b)}</td></tr>`).join(''))}</div>`;
  }
  function bottle() {
    const done = bals().filter(b => b.back > 0 && b.lastBack).map(b => ({ ...b, turn: Math.max(0, dn(b.lastBack) - dn(b.first)) }));
    const avg = l => l.length ? Math.round(sum(l, b => b.turn) / l.length) : null;
    const st = STAGES.map(s => { const l = done.filter(b => b.stage === s), o = pend().filter(b => b.stage === s); return { s, a: avg(l), n: l.length, wait: o.length ? Math.round(sum(o, b => b.days) / o.length) : null }; });
    const mx = Math.max(1, ...st.map(x => x.a || 0));
    let h = sh(t('Bottleneck & ageing'), t('days from given to back')) + `<div class="card">${st.map(x => bar(x.s, x.a || 0, mx, (x.a || 0) > LATE_AFTER ? 'var(--bad)' : 'var(--accent2)', x.a == null ? '—' : x.a + ' ' + t('days') + ' · ' + x.n + ' ' + t('lines'))).join('')}</div>` + sh2(t('Still out — days waiting'), '') + tbl(['Stage', '#Lines out', '#Avg days out'], st.map(x => `<tr><td class="b">${esc(x.s)}</td><td class="n">${pend().filter(b => b.stage === x.s).length}</td><td class="n">${x.wait == null ? '—' : x.wait}</td></tr>`).join(''));
    if (det()) h += sh2(t('By karigar'), '') + tbl(['Karigar', '#Lines back', '#Avg days', 'Status'], Object.entries(grp(done, b => b.kar)).map(([k, l]) => [k, l, avg(l)]).sort((a, b) => b[2] - a[2]).map(x => `<tr><td class="b">${kl(x[0])}</td><td class="n">${x[1].length}</td><td class="n">${x[2]}</td><td>${x[2] > LATE_AFTER ? `<span class="pill pb">${t('slow')}</span>` : `<span class="pill pg">${t('within 12 days')}</span>`}</td></tr>`).join(''));
    return h;
  }
  function cmp() {
    const A = TODAY.slice(0, 7), pd = new Date(Date.UTC(+TODAY.slice(0, 4), +TODAY.slice(5, 7) - 2, 1)), B = pd.toISOString().slice(0, 7);
    const mv = MOVES.filter(m => (!FS || m.stage === FS) && (!FK || m.kar === FK));
    const f = m => { const l = mv.filter(x => x.d.slice(0, 7) === m); return [l.filter(x => x.iss).length, l.filter(x => !x.iss).length, sum(l.filter(x => x.iss && x.u === 'PCS'), x => x.q), sum(l.filter(x => !x.iss && x.u === 'PCS'), x => x.q), sum(l.filter(x => x.iss && x.u === 'MTR'), x => x.q), sum(l.filter(x => !x.iss && x.u === 'MTR'), x => x.q), new Set(l.map(x => x.kar)).size]; };
    const x = f(A), y = f(B), lab = ['Give entries', 'Receive entries', 'Pieces given', 'Pieces back', 'Metres given', 'Metres back', 'Karigars active'];
    const chg = (p, q) => { const d = q ? Math.round((p - q) / q * 100) : 0; return `<span class="pill ${d > 0 ? 'pg' : d < 0 ? 'pw' : 'pn'}">${d > 0 ? '+' : ''}${d}%</span>`; };
    return sh(t('Compare periods'), t('This month') + ' / ' + t('Last month')) + tbl(['Measure', '#This month', '#Last month', 'Change'], lab.map((l, i) => `<tr><td class="b">${t(l)}</td><td class="n b">${NUM(x[i])}</td><td class="n">${NUM(y[i])}</td><td>${chg(x[i], y[i])}</td></tr>`).join(''));
  }
  const desPick = () => { const ds = Object.keys(DSET).sort((a, b) => a.localeCompare(b, undefined, { numeric: true })); const d = (SELD && DSET[SELD]) ? SELD : (Object.entries(grp(BAL.filter(b => b.out > 0), b => b.design)).sort((a, b) => b[1].length - a[1].length)[0] || [ds[0]])[0]; return [d, `<div class="controls" style="margin-top:0"><select id="dPick" class="sel">${ds.map(x => `<option value="${esc(x)}"${x === d ? ' selected' : ''}>#${esc(x)}</option>`).join('')}</select></div>`]; };
  function dcard() {
    const [d, pick] = desPick(); const js = Object.values(JOB).filter(j => j.design === d), bl = BAL.filter(b => b.design === d && b.u === UNIT), cols = {}; js.forEach(j => j.cols.forEach(c => { cols[c.colour] = (cols[c.colour] || 0) + c.lot; }));
    return sh(t('Design card'), t('one design, everything in one place')) + pick + `<div class="kpis">${kpi(t('Design'), '#' + esc(d), js.length + ' ' + t('lots'))}${kpi(t('Colours'), Object.keys(cols).length, Object.keys(cols).map(esc).join(', '))}${kpi(t('Lot pcs'), sum(Object.values(cols), x => x) ? NUM(sum(Object.values(cols), x => x)) : '—', '')}${kpi(t('Given'), NUM(sum(bl, b => b.given)), uw())}${kpi(t('Back'), NUM(sum(bl, b => b.back)), uw())}${kpi(t('Still out'), NUM(sum(bl, b => b.out)), [...new Set(bl.filter(b => b.out > 0).map(b => esc(b.kar)))].join(', '), bl.some(b => b.late) ? 'bad' : '')}</div>` + buying(d) + sh2(t('Where it is now'), '') + balTbl(bl.slice().sort((a, b) => (b.out > 0) - (a.out > 0) || b.lateDays - a.lateDays));
  }
  function buying(d) {
    const P = ALL.po; if (!P || !P.lines) return sh2(t('Buying'), '') + `<p class="note">${t('Needs Purchase access to show this.')}</p>`;
    const l = P.lines.filter(x => String(x.design) === String(d) && !x.cancelled).sort((a, b) => ('' + a.colour).localeCompare('' + b.colour) || ('' + a.item).localeCompare('' + b.item));
    const lateOf = x => (+x.pending > 0 && x.expected_delivery) ? T0 - dn(x.expected_delivery) : 0;
    return sh2(t('Buying'), l.length + ' ' + t('lines')) + tbl(['Colour', 'Item', 'PO', 'Vendor', 'UOM', '#Ordered', '#Received', '#Pending', 'Expected', '#Days late'], l.map(x => `<tr><td>${esc(x.colour || '')}</td><td>${esc(x.item || '')}</td><td>${esc(x.po_no)}</td><td>${esc(x.vendor || '')}</td><td>${String(x.uom || '').toUpperCase().startsWith('M') ? t('metres') : t('pcs')}</td><td class="n">${NUM(x.qty)}</td><td class="n">${NUM(x.received)}</td><td class="n b">${NUM(x.pending)}</td><td>${fD(x.expected_delivery)}</td><td class="n b" style="color:var(--bad)">${lateOf(x) > 0 ? lateOf(x) : ''}</td></tr>`).join(''));
  }
  function dhist() {
    const [d, pick] = desPick(); const mv = MOVES.filter(m => m.design === d).sort((a, b) => b.d.localeCompare(a.d)); const [show, note] = cut(mv, 30);
    return sh(t('Design history'), mv.length + ' ' + t('entries')) + pick + tbl(['Date', 'Type', 'Stage', 'Karigar', 'Colour', 'Item', '#Qty', 'Unit'], show.map(m => `<tr><td>${fD(m.d)}</td><td><span class="pill ${m.iss ? 'pn' : 'pg'}">${m.iss ? t('Given') : t('Back')}</span></td><td>${esc(m.stage)}</td><td>${kl(m.kar)}</td><td>${esc(m.colour)}</td><td>${esc(m.part.slice(0, 30))}</td><td class="n">${NUM(m.q)}</td><td>${m.u === 'MTR' ? t('metres') : t('pcs')}</td></tr>`).join('')) + note;
  }
  function dcolour() {
    const g = Object.entries(grp(Object.values(JOB), j => j.design)).map(([d, js]) => { const c = {}; js.forEach(j => j.cols.forEach(x => { c[x.colour] = (c[x.colour] || 0) + x.lot; })); return { d, c, tot: sum(Object.values(c), x => x) }; }).filter(x => x.tot > 0 && (!Q || x.d.toLowerCase().includes(Q))).sort((a, b) => b.tot - a.tot).slice(0, det() ? 60 : 12);
    const cc = {}; g.forEach(x => Object.entries(x.c).forEach(([k, v]) => { cc[k] = (cc[k] || 0) + v; })); const cs = Object.keys(cc).sort((a, b) => cc[b] - cc[a]).slice(0, det() ? 14 : 8); let mx = 1; g.forEach(x => cs.forEach(c => { mx = Math.max(mx, x.c[c] || 0); }));
    const shd = v => { if (!v) return 'var(--card)'; const x = v / mx; return x > .75 ? 'var(--h4)' : x > .5 ? 'var(--h3)' : x > .3 ? 'var(--h2)' : x > .12 ? 'var(--h1)' : 'var(--h0)'; };
    if (!det()) return sh(t('Design × colour'), t('lot pieces planned in each colour')) + tbl(['Design', '#Colours', 'Lot pieces by colour', '#Total'], g.map(x => { const e = Object.entries(x.c).filter(y => y[1] > 0).sort((a, b) => b[1] - a[1]); return `<tr><td class="b">${dl(x.d)}</td><td class="n">${e.length}</td><td>${e.map(y => esc(y[0]) + ' ' + NUM(y[1])).join(' · ')}</td><td class="n b">${NUM(x.tot)}</td></tr>`; }).join('')) + `<p class="note">${t('The full grid is in Detailed.')}</p>`;
    return sh(t('Design × colour'), t('lot pieces planned in each colour')) + `<div class="scrollx"><table class="hm"><thead><tr><th>${t('Design')}</th>${cs.map(c => `<th>${esc(c)}</th>`).join('')}<th>${t('Total')}</th></tr></thead><tbody>${g.map(x => `<tr><th>${dl(x.d)}</th>${cs.map(c => { const v = x.c[c] || 0; return `<td class="${v ? '' : 'z'}" style="background:${shd(v)}">${v ? NUM(v) : '—'}</td>`; }).join('')}<td class="b">${NUM(x.tot)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function holds() {
    const a = HOLDS.filter(x => (!FK || x.karigar === FK) && (!FS || x.stage === FS));
    return sh(t('Quality holds'), a.length + ' ' + t('entries')) + tbl(['Design', 'Lot', 'Stage', 'Karigar', '#Qty', 'Problem', 'Status'], a.map(x => `<tr><td class="b">${dl((JOB[x.job_no] || {}).design || '—')}</td><td>${esc(x.job_no)}</td><td>${esc(x.stage || '')}</td><td>${kl(x.karigar || '—')}</td><td class="n">${NUM(x.qty)}</td><td>${esc(x.issue || '')}${x.what && x.what !== x.issue ? ' · ' + esc(x.what) : ''}</td><td><span class="pill ${/hold|open/i.test(x.status || '') ? 'pb' : 'pn'}">${esc(x.status || '')}</span></td></tr>`).join(''));
  }
  function staff() {
    const g = Object.entries(grp(MOVES.filter(m => (!FROM || m.d >= FROM) && (!TO || m.d <= TO)), m => m.by)).map(([k, l]) => ({ k, l })).sort((a, b) => b.l.length - a.l.length);
    return sh(t('Staff work'), t('who entered the slips')) + tbl(['Person', '#Give entries', '#Receive entries', '#Days worked', 'Last entry'], g.map(x => `<tr><td class="b">${esc(x.k)}</td><td class="n">${x.l.filter(m => m.iss).length}</td><td class="n">${x.l.filter(m => !m.iss).length}</td><td class="n">${new Set(x.l.map(m => m.d)).size}</td><td>${fD(x.l.map(m => m.d).sort().pop())}</td></tr>`).join('')) + poStaff();
  }
  function poStaff() {
    const P = ALL.po; if (!P || !P.lines) return '';
    const nm = x => String(x || '—').toLowerCase().replace(/\b\w/g, c => c.toUpperCase()), g = Object.entries(grp(P.lines.filter(x => { const d = String(x.po_date || '').slice(0, 10); return (!FROM || d >= FROM) && (!TO || d <= TO); }), x => nm(x.creator))).sort((a, b) => b[1].length - a[1].length);
    return sh2(t('Purchase'), t('who entered the POs')) + tbl(['Person', '#POs', '#Lines', '#Designs', 'Last entry'], g.map(([k, l]) => `<tr><td class="b">${esc(k)}</td><td class="n">${new Set(l.map(x => x.po_no)).size}</td><td class="n">${l.length}</td><td class="n">${new Set(l.map(x => x.design)).size}</td><td>${fD(l.map(x => String(x.po_date || '').slice(0, 10)).sort().pop())}</td></tr>`).join(''));
  }
  function log() {
    const mv = moves().sort((a, b) => b.d.localeCompare(a.d) || b.seq - a.seq); const [show, note] = cut(mv, 40);
    const byDay = grp(mv, m => m.d); let last = '';
    const body = show.map(m => { let band = ''; if (m.d !== last) { last = m.d; const l = byDay[m.d]; band = `<tr style="background:#fbf7f1"><td colspan="11"><b>${fD(m.d)}</b> · ${t('Given')} ${NUM(sum(l.filter(x => x.iss), x => x.q))} · ${t('Back')} ${NUM(sum(l.filter(x => !x.iss), x => x.q))} ${uw()}</td></tr>`; }
      return band + `<tr><td>${fD(m.d)}</td><td>${esc(m.slip)}${m.sn ? ' ' + esc(m.sn) : ''}</td><td><span class="pill ${m.iss ? 'pn' : 'pg'}">${m.iss ? t('Given') : t('Back')}</span></td><td class="b">${dl(m.design)}</td><td>${esc(m.colour)}</td><td>${esc(m.part)}</td><td>${esc(m.stage)}</td><td>${kl(m.kar)}</td><td class="n">${NUM(m.q)}</td><td class="n" style="color:var(--mut)">${NUM(m.bal)}</td><td>${esc(m.by)}</td></tr>`; }).join('');
    return sh(t('Movement log'), mv.length + ' ' + t('entries') + ' · ' + uw()) + tbl(['Date', 'Slip', 'Type', 'Design', 'Colour', 'Item', 'Stage', 'Karigar', '#Qty', '#Balance with karigar', 'By'], body) + note + `<p class="note">${t('Balance = what that karigar holds after the entry. Pick a karigar at the top to read it as his ledger.')}</p>`;
  }
  function gaps() {
    const noLot = LOTS.filter(l => !(+l.lot_pcs > 0)), noDue = MOVES.filter(m => m.iss && !m.due).length;
    const [show, note] = cut(noLot, 25);
    return sh(t('To fix'), t('missing details make the reports weaker')) + `<div class="kpis">${kpi(t('Lot size missing'), noLot.length, t('lots'), noLot.length ? 'warn' : '')}${kpi(t('No return date'), noDue, t('give entries'), noDue ? 'warn' : '')}</div><div style="margin-top:14px">${tbl(['Design', 'Lot', 'Colour', 'Started'], show.map(l => `<tr><td class="b">${dl(String(l.design))}</td><td>${esc(l.job_no)}</td><td>${esc(l.colour || '—')}</td><td>${fD(l.job_date)}</td></tr>`).join(''))}</div>${note}`;
  }

  function danal() {
    const g = Object.entries(grp(bals(), b => b.design)).map(([d, l]) => { const done = l.filter(b => b.back > 0 && b.lastBack); return { design: d, l, kar: d, lots: new Set(l.map(b => b.job)).size, cols: new Set(l.map(b => b.colour)).size, given: sum(l, b => b.given), back: sum(l, b => b.back), out: sum(l, b => b.out), late: l.filter(b => b.late).length, lateDays: Math.max(0, ...l.map(b => b.lateDays)), turn: done.length ? Math.round(sum(done, b => Math.max(0, dn(b.lastBack) - dn(b.first))) / done.length) : null }; });
    const a = srt(g, x => x.design); const [show, note] = cut(a, 25);
    return sh(t('Design-wise analysis'), a.length + ' ' + t('designs') + ' · ' + uw()) + tbl(['Design', '#Lots', '#Colours', '#Given', '#Back', '#Still out', '#Back %', '#Avg days', '#Late lines'].concat(det() ? STAGES.map(x => '#' + x) : []), show.map(x => `<tr><td class="b">${dl(x.design)}</td><td class="n">${x.lots}</td><td class="n">${x.cols}</td><td class="n">${NUM(x.given)}</td><td class="n">${NUM(x.back)}</td><td class="n b" style="color:var(--accent)">${NUM(x.out)}</td><td class="n">${x.given ? Math.round(x.back / x.given * 100) + '%' : '—'}</td><td class="n">${x.turn == null ? '—' : x.turn}</td><td class="n">${x.late || '—'}</td>${det() ? STAGES.map(st => { const v = sum(x.l.filter(b => b.stage === st), b => b.out); return `<td class="n">${v ? NUM(v) : '—'}</td>`; }).join('') : ''}</tr>`).join('')) + note;
  }
  function drepeat() {
    const g = Object.entries(grp(Object.values(JOB).filter(j => !Q || j.design.toLowerCase().includes(Q)), j => j.design)).map(([d, js]) => { const ds = js.map(j => j.date).filter(Boolean).sort(); return { d, n: js.length, pcs: sum(js, j => sum(j.cols, c => c.lot)), first: ds[0], last: ds[ds.length - 1], gap: ds.length > 1 ? Math.round((dn(ds[ds.length - 1]) - dn(ds[0])) / (ds.length - 1)) : null }; }).filter(x => x.n > 1).sort((a, b) => b.n - a.n || b.pcs - a.pcs);
    const [show, note] = cut(g, 25);
    return sh(t('Repeat designs'), g.length + ' ' + t('designs made more than once')) + tbl(['Design', '#Lots', '#Lot pcs', 'First lot', 'Last lot', '#Days between lots'], show.map(x => `<tr><td class="b">${dl(x.d)}</td><td class="n b">${x.n}</td><td class="n">${x.pcs ? NUM(x.pcs) : '—'}</td><td>${fD(x.first)}</td><td>${fD(x.last)}</td><td class="n">${x.gap == null ? '—' : x.gap}</td></tr>`).join('')) + note;
  }
  function dlead() {
    const g = Object.entries(grp(BAL.filter(b => hit(b, b.first)), b => b.design)).map(([d, l]) => { const first = l.map(b => b.first).sort()[0], open = l.some(b => b.out > 0), lb = l.map(b => b.lastBack).filter(Boolean).sort().pop(); return { design: d, kar: d, first, open, lb, days: open || !lb ? T0 - dn(first) : dn(lb) - dn(first), st: [...new Set(l.map(b => b.stage))], out: l.filter(b => b.out > 0).length, lateDays: 0 }; });
    const a = g.sort((x, y) => SORT === 'design' || SORT === 'name' ? x.design.localeCompare(y.design, undefined, { numeric: true }) : y.days - x.days); const [show, note] = cut(a, 25);
    const avg = a.filter(x => !x.open).length ? Math.round(sum(a.filter(x => !x.open), x => x.days) / a.filter(x => !x.open).length) : null;
    return sh(t('Design lead time'), t('days from first give to last receive')) + `<div class="kpis">${kpi(t('In work'), a.filter(x => x.open).length, t('designs'))}${kpi(t('All back'), a.filter(x => !x.open).length, t('designs'))}${kpi(t('Avg days'), avg == null ? '—' : avg, t('for designs fully back'))}</div><div style="margin-top:14px">${tbl(['Design', 'First given', 'Last back', '#Days', 'Stages', 'Status'], show.map(x => `<tr><td class="b">${dl(x.design)}</td><td>${fD(x.first)}</td><td>${fD(x.lb)}</td><td class="n b">${x.days}</td><td>${x.st.map(esc).join(', ')}</td><td>${x.open ? `<span class="pill pn">${t('in work')}</span>` : `<span class="pill pg">${t('all back')}</span>`}</td></tr>`).join(''))}</div>${note}`;
  }
  function fabh() {
    const head = sh(t('Fabric stock'), t('received on PO minus given to production'));
    const F = ALL.fab; if (!F || !F.items) return head + `<p class="note">${t('Needs Purchase access to show this.')}</p>`;
    const l = F.items.filter(x => (UNIT === 'MTR' ? x.uom === 'MTR' : x.uom !== 'MTR') && (!Q || ((x.code || '') + ' ' + x.name).toLowerCase().includes(Q))).sort((a, b) => SORT === 'name' || SORT === 'design' ? a.name.localeCompare(b.name) : (a.left < 0 ? 0 : 1) - (b.left < 0 ? 0 : 1) || b.left - a.left);
    const [show, note] = cut(l, 25);
    return head + `<div class="kpis">${kpi(t('In hand'), NUM(sum(l.filter(x => x.left > 0), x => x.left)), uw())}${kpi(t('On order'), NUM(sum(l, x => x.onOrder)), uw())}${kpi(t('Check entries'), l.filter(x => x.left < 0).length, t('given more than received'), l.some(x => x.left < 0) ? 'bad' : '')}</div><div style="margin-top:14px">${tbl(['Fabric', '#Received', '#Given', '#In hand', '#On order', '#Lots', 'Status'], show.map(x => `<tr><td class="b">${x.code ? esc(x.code) + ' · ' : ''}${esc(x.name)}</td><td class="n">${NUM(x.rec - x.ret)}</td><td class="n">${NUM(x.used)}</td><td class="n b"${x.left < 0 ? ' style="color:var(--bad)"' : ''}>${NUM(x.left)}</td><td class="n">${x.onOrder ? NUM(x.onOrder) : '—'}</td><td class="n">${x.lots || '—'}</td><td>${x.left < 0 ? `<span class="pill pb">${t('check entries')}</span>` : x.left > 0 ? `<span class="pill pg">${t('in hand')}</span>` : `<span class="pill pn">${t('nil')}</span>`}</td></tr>`).join(''))}</div>${note}`;
  }
  // ---- new reports (24 Dec) ----
  const LASTST = {}; LOTS.forEach(l => { const a = String(l.stages || '').split(/[>,]/).map(x => x.trim().toUpperCase()).filter(Boolean); if (a.length) LASTST[l.job_no] = a[a.length - 1]; });
  // one line for a lot + colour that has 2 or more parts (pieces only): a part is READY when it is back from the lot's last stage
  const setRows = () => { const g = {}; MOVES.filter(m => m.u === 'PCS' && (!Q || [m.design, m.colour, m.part, m.job].join(' ').toLowerCase().includes(Q))).forEach(m => { const k = m.job + '|' + m.colour, o = (g[k] = g[k] || { job: m.job, colour: m.colour, design: m.design, parts: {} }), pt = (o.parts[m.part] = o.parts[m.part] || { st: {}, back: 0, out: 0, kar: {} }), x = (pt.st[m.stage] = pt.st[m.stage] || [0, 0]); x[m.iss ? 0 : 1] += m.q; if (!m.iss) pt.back += m.q; pt.out += m.iss ? m.q : -m.q; if (m.iss) pt.kar[m.kar] = Math.min(pt.kar[m.kar] || 1e9, dn(m.d)); });
    return Object.values(g).filter(o => Object.keys(o.parts).length >= 2).map(o => { const last = LASTST[o.job] || '', ps = Object.entries(o.parts), rd = ps.map(([n, v]) => [n, last && v.st[last] ? v.st[last][1] : 0]).sort((a, b) => a[1] - b[1]); const bk = ps.map(([n, v]) => [n, v.back, Math.max(0, v.out), v]).sort((a, b) => a[1] - b[1]);
      return { ...o, last, n: ps.length, ready: rd[0][1], most: rd[rd.length - 1][1], hold: rd[0][0], out: sum(ps, x => Math.max(0, x[1].out)), oos: bk[bk.length - 1][1] > 0 && bk[0][1] === 0, backPart: bk[bk.length - 1][0], backQty: bk[bk.length - 1][1], missPart: bk[0][0], missOut: bk[0][2], missKar: Object.keys(bk[0][3].kar)[0] || '', missDays: Object.keys(bk[0][3].kar).length ? T0 - Math.min(...Object.values(bk[0][3].kar)) : 0 }; }); };
  const pcsOnly = () => UNIT === 'MTR' ? `<p class="note">${t('This report counts pieces only.')}</p>` : '';
  function sets() {
    const a = setRows().sort((x, y) => SORT === 'design' ? x.design.localeCompare(y.design, undefined, { numeric: true }) : y.out - x.out || y.ready - x.ready); const [show, note] = cut(a, 25);
    return sh(t('Set completeness'), t('lots with 2 or more parts') + ' · ' + t('pcs')) + pcsOnly() + `<div class="kpis">${kpi(t('Lots with 2+ parts'), a.length, t('lot colours'))}${kpi(t('Full sets ready'), NUM(sum(a, x => x.ready)), t('pcs'), 'good')}${kpi(t('Still out'), NUM(sum(a, x => x.out)), t('pcs'), 'accent')}</div><div style="margin-top:14px">${tbl(['Design', 'Colour', 'Lot', 'Last stage', '#Parts', '#Full sets ready', '#Most ready part', 'Part holding it back', '#Still out'], show.map(x => `<tr><td class="b">${dl(x.design)}</td><td>${esc(x.colour)}</td><td>${esc(x.job)}</td><td>${esc(x.last || '—')}</td><td class="n">${x.n}</td><td class="n b">${NUM(x.ready)}</td><td class="n">${NUM(x.most)}</td><td>${esc(x.hold)}</td><td class="n b" style="color:var(--accent)">${NUM(x.out)}</td></tr>`).join(''))}</div>${note}<p class="note">${t('Rule: a part is ready when it is back from the last stage of its lot. Full sets = the lowest ready count among the parts. To be confirmed on real lots.')}</p>`;
  }
  function oos() {
    const a = setRows().filter(x => x.oos).sort((x, y) => y.missDays - x.missDays || y.backQty - x.backQty); const [show, note] = cut(a, 25);
    return sh(t('Parts out of step'), t('one part is back, another has not come back at all')) + pcsOnly() + `<div class="kpis">${kpi(t('Out of step'), a.length, t('lot colours'), a.length ? 'warn' : '')}${kpi(t('Still out'), NUM(sum(a, x => x.missOut)), t('pcs'), 'accent')}</div><div style="margin-top:14px">${tbl(['Design', 'Colour', 'Lot', 'Part that is back', '#Back', 'Part not back at all', '#Still out', 'Karigar', '#Days out'], show.map(x => `<tr><td class="b">${dl(x.design)}</td><td>${esc(x.colour)}</td><td>${esc(x.job)}</td><td>${esc(x.backPart)}</td><td class="n">${NUM(x.backQty)}</td><td class="b">${esc(x.missPart)}</td><td class="n b" style="color:var(--accent)">${NUM(x.missOut)}</td><td>${x.missKar ? kl(x.missKar) : ''}</td><td class="n">${x.missDays || ''}</td></tr>`).join(''))}</div>${note}<p class="note">${t('These sets cannot be finished until the missing part comes back.')}</p>`;
  }
  function daily() {
    const mv = moves(), by = {}; mv.forEach(m => { const o = (by[m.d] = by[m.d] || {}), x = (o[m.stage] = o[m.stage] || [0, 0]); x[m.iss ? 0 : 1] += m.q; });
    const ds = Object.keys(by).sort(); if (!ds.length) return sh(t('Daily production sheet'), uw()) + tbl(['Date'], '');
    const lastD = ds[ds.length - 1], firstD = ds[0], all = []; for (let n = dn(lastD); n >= dn(firstD) && all.length < 400; n--) { const d = new Date(n * 86400000).toISOString().slice(0, 10); if (new Date(n * 86400000).getUTCDay() === 0 && !by[d]) continue; all.push(d); }   // every day Monday to Saturday, so a day with no entry is seen
    const [show, note] = cut(all, 14), tot = (d, i) => sum(STAGES, x => ((by[d] || {})[x] || [0, 0])[i]), gap = T0 - dn(lastD);
    return sh(t('Daily production sheet'), t('given and back, by stage') + ' · ' + uw()) + `<div class="kpis">${kpi(t('Last entry'), fD(lastD), gap > 0 ? gap + ' ' + t('days ago') : t('today'), gap > 1 ? 'warn' : '')}${kpi(t('Days with entries'), ds.length, '')}${kpi(t('Given'), NUM(sum(ds, d => tot(d, 0))), uw())}${kpi(t('Back'), NUM(sum(ds, d => tot(d, 1))), uw())}</div><div style="margin-top:14px">${tbl(['Date'].concat(...STAGES.map(x => ['#' + x + ' ↑', '#' + x + ' ↓'])).concat(['#Given', '#Back']), show.map(d => by[d] ? `<tr><td class="b">${fD(d)}</td>${STAGES.map(x => { const v = by[d][x] || [0, 0]; return `<td class="n">${v[0] ? NUM(v[0]) : ''}</td><td class="n">${v[1] ? NUM(v[1]) : ''}</td>`; }).join('')}<td class="n b">${NUM(tot(d, 0))}</td><td class="n b">${NUM(tot(d, 1))}</td></tr>` : `<tr><td class="b">${fD(d)}</td><td colspan="${STAGES.length * 2 + 2}" style="color:var(--bad)">${t('no entry')}</td></tr>`).join(''))}</div>${note}<p class="note">${t('↑ given to the karigar · ↓ back from him. Sundays with no entry are left out.')}</p>`;
  }
  const R = { kpend, sets, oos, daily, danal, drepeat, dlead, fabh, ov, attn, dcard, dhist, dcolour, wip, open, bydes, stuck, kdue, kstmt, bottle, cmp, holds, staff, log, gaps };
  const GROUPS = [[t('Overview'), ['ov', 'attn']], [t('Design'), ['dcard', 'dhist', 'danal', 'drepeat', 'dcolour', 'dlead']], [t('Lots'), ['wip', 'open', 'bydes', 'stuck', 'sets', 'oos']], [t('Karigars'), ['kpend', 'kdue', 'kstmt']], [t('Planning'), ['bottle', 'cmp']], [t('Quality'), ['holds']], [t('Fabric'), ['fabh']], [t('Activity'), ['daily', 'log', 'staff', 'gaps']]];
  const LBL = { kpend: 'Pending list', sets: 'Set completeness', oos: 'Parts out of step', daily: 'Daily production sheet', danal: 'Design-wise analysis', drepeat: 'Repeat designs', dlead: 'Design lead time', fabh: 'Fabric stock', ov: 'Floor overview', attn: 'Needs attention', dcard: 'Design card', dhist: 'Design history', dcolour: 'Design × colour', wip: 'Pending by stage & karigar', open: 'Open lots', bydes: 'Lots by design', stuck: 'Stuck / late', kdue: 'Karigar balance', kstmt: 'Karigar statement', bottle: 'Bottleneck & ageing', cmp: 'Compare periods', holds: 'Quality holds', staff: 'Staff work', log: 'Movement log', gaps: 'To fix' };

  // ---- scaffold ----
  root.innerHTML = `<div class="rpf">
    <div class="bar"><div class="in">
      <div class="brand"><img src="./ruh-logo.png" alt="Ruh" style="width:30px;height:30px;border-radius:7px;object-fit:cover;display:block"><div><b>${t('Ruh · Production')}</b><small>${t('Reports')}</small></div></div>
      <div class="actions"><button class="btn" id="rpfExcel">⬇ <span class="lbl">${t('Excel')}</span></button><button class="btn p" id="rpfPdf">⎙ <span class="lbl">${t('PDF')}</span></button></div>
    </div></div>
    <div class="wrap">
      <div class="hero"><h1 class="rhead">${t('Production Reports')}</h1><p>${LOTS.length} ${t('lots')} · ${MOVES.length} ${t('entries')} · ${KARS.length} ${t('karigars')} · ${fD(TODAY)}</p></div>
      <div class="controls">
        <div class="seg" id="segUnit"><button data-u="PCS" class="on">${t('Pieces')}</button><button data-u="MTR">${t('Metres')}</button></div>
        <div class="seg" id="segView"><button data-v="con" class="on">${t('Concentrated')}</button><button data-v="det">${t('Detailed')}</button></div>
      </div>
      <div class="tabs" id="groups"></div>
      <div class="subtabs" id="subtabs"></div>
      <div class="controls" id="filterbar">
        <select id="fStage" class="sel"><option value="">${t('All stages')}</option>${STAGES.map(s => `<option>${esc(s)}</option>`).join('')}</select>
        <select id="fKar" class="sel"><option value="">${t('All karigars')}</option>${KARS.map(k => `<option>${esc(k)}</option>`).join('')}</select>
        <span class="cl">${t('Given on')}</span><input type="date" id="fFrom" class="sel dt"><span class="cl">${t('to')}</span><input type="date" id="fTo" class="sel dt">
        <input id="fSearch" class="inp" placeholder="${t('Search design / colour / item / karigar')}">
        <select id="fSort" class="sel"><option value="urgent">${t('Sort: Most late')}</option><option value="pending">${t('Sort: Most pending')}</option><option value="design">${t('Sort: Design no.')}</option><option value="name">${t('Sort: Name')}</option></select>
        <button class="btn" id="fMonth">${t('This month')}</button><button class="btn" id="fClear">${t('Clear')}</button>
        <select id="svPick" class="sel"></select><button class="btn" id="svSave">★ ${t('Save this view')}</button><button class="btn" id="svDel" title="${t('Remove saved view')}">✕</button>
        <span id="svNew" style="display:none"><input id="svName" class="inp" maxlength="30" placeholder="${t('Name of this view')}"><button class="btn p" id="svOk">${t('Save')}</button></span>
      </div>
      ${Object.keys(R).map(k => `<section id="s_${k}"${k === CUR ? ' class="on"' : ''}></section>`).join('')}
      <div class="foot"><span>${t('Ruh · SHREE BALAJI — Production Reports.')}</span></div>
    </div>
    <div class="toast" id="toast"></div>
  </div>`;
  const $ = s => root.querySelector(s), $$ = s => root.querySelectorAll(s);

  function render() {
    const sec = $('#s_' + CUR); sec.innerHTML = R[CUR]();
    const h = HELP[CUR]; if (h) { const x = h[lang()] || h.en; sec.insertAdjacentHTML('beforeend', `<details class="how"><summary>? ${t('How to read this')}</summary><ul><li><b>${t('What it shows')}:</b> ${x[0]}</li><li><b>${t('How to read it')}:</b> ${x[1]}</li><li><b>${t('What to do with it')}:</b> ${x[2]}</li></ul></details>`); }
    const sk = sec.querySelector('#stk'); if (sk) sk.querySelectorAll('button').forEach(b => b.onclick = () => { STK = b.dataset.k; render(); });
    const wb = sec.querySelector('#wipby'); if (wb) wb.querySelectorAll('button').forEach(b => b.onclick = () => { WIPBY = b.dataset.w; render(); });
    const kp = sec.querySelector('#kPick'); if (kp) kp.onchange = () => { SELK = kp.value; render(); };
    const kg = sec.querySelector('#kpGrp'); if (kg) kg.querySelectorAll('button').forEach(b => b.onclick = () => { KGRP = b.dataset.g; render(); });
    const ka = sec.querySelector('#kpAll'); if (ka) ka.onclick = () => { KOPEN = !sec.querySelector('.duea details[open]'); render(); };
    sec.querySelectorAll('.kpWa').forEach(wb2 => wb2.onclick = () => { const k = wb2.dataset.k, l = BAL.filter(b => b.kar === k && b.out > 0).sort((x, y) => y.lateDays - x.lateDays), uo = u => sum(l.filter(b => b.u === u), b => b.out);
      const txt = ['*Ruh · SHREE BALAJI*', `${t('Pending statement')} — ${k}`, fD(TODAY), ''].concat(l.map(b => `#${b.design} ${b.colour} · ${b.part.slice(0, 28)} · ${b.stage} · ${NUM(b.out)} ${b.u === 'MTR' ? t('metres') : t('pcs')} · ${fD(b.first)}${b.late ? ' · ' + b.lateDays + t('d late') : ''}`)).concat(['', `${t('Total')}: ${[uo('PCS') ? NUM(uo('PCS')) + ' ' + t('pcs') : '', uo('MTR') ? NUM(uo('MTR')) + ' ' + t('metres') : ''].filter(Boolean).join(' + ')}`]).join('\n');
      try { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); } catch (e) { toast(t('Could not open WhatsApp')); } });
    const dp = sec.querySelector('#dPick'); if (dp) dp.onchange = () => { SELD = dp.value; render(); };
    const wa = sec.querySelector('#ksWa'); if (wa) wa.onclick = () => { const k = sec.querySelector('#kPick').value, l = BAL.filter(b => b.kar === k && b.u === UNIT && b.out > 0).sort((a, b) => b.lateDays - a.lateDays); const txt = ['*Ruh · SHREE BALAJI*', `${t('Pending statement')} — ${k}`, fD(TODAY), ''].concat(l.map(b => `#${b.design} ${b.colour} · ${b.part.slice(0, 28)} · ${b.stage} · ${NUM(b.out)} ${uw()} · ${fD(b.first)}${b.late ? ' · ' + b.lateDays + t('d late') : ''}`)).concat(['', `${t('Total')}: ${NUM(sum(l, b => b.out))} ${uw()} ${t('still out')}`]).join('\n'); try { window.open('https://wa.me/?text=' + encodeURIComponent(txt), '_blank'); } catch (e) { toast(t('Could not open WhatsApp.')); } };
  }
  function buildGroups() { const g = $('#groups'); g.innerHTML = GROUPS.map((x, i) => `<button data-g="${i}" class="${i === GRP ? 'on' : ''}">${x[0]}</button>`).join(''); g.querySelectorAll('button').forEach(b => b.onclick = () => { GRP = +b.dataset.g; selectTab(GROUPS[GRP][1][0]); }); }
  function buildSub() { const s = $('#subtabs'); s.innerHTML = GROUPS[GRP][1].map(k => `<button data-s="${k}" class="${k === CUR ? 'on' : ''}">${t(LBL[k])}</button>`).join(''); s.querySelectorAll('button').forEach(b => b.onclick = () => selectTab(b.dataset.s)); }
  function selectTab(key) { CUR = key; const gi = GROUPS.findIndex(x => x[1].includes(key)); if (gi >= 0) GRP = gi; buildGroups(); buildSub(); $$('section').forEach(s => s.classList.remove('on')); $('#s_' + key).classList.add('on'); render(); }

  const seg = (id, set) => $(id).querySelectorAll('button').forEach(b => b.onclick = () => { $$(id + ' button').forEach(x => x.classList.remove('on')); b.classList.add('on'); set(b); render(); });
  seg('#segUnit', b => { UNIT = b.dataset.u; }); seg('#segView', b => { VIEW = b.dataset.v; });
  const fS = $('#fStage'), fK = $('#fKar'), fF = $('#fFrom'), fT = $('#fTo'), fQ = $('#fSearch'), fO = $('#fSort');
  fS.onchange = () => { FS = fS.value; render(); }; fK.onchange = () => { FK = fK.value; SELK = ''; render(); };
  fF.onchange = () => { FROM = fF.value; render(); }; fT.onchange = () => { TO = fT.value; render(); };
  fQ.oninput = () => { Q = fQ.value.trim().toLowerCase(); render(); }; fO.onchange = () => { SORT = fO.value; render(); };
  $('#fMonth').onclick = () => { FROM = TODAY.slice(0, 8) + '01'; TO = TODAY; fF.value = FROM; fT.value = TO; render(); };
  $('#fClear').onclick = () => { FS = FK = Q = FROM = TO = ''; SORT = 'urgent'; fS.value = fK.value = fF.value = fT.value = fQ.value = ''; fO.value = 'urgent'; render(); };
  root.addEventListener('click', ev => { const e = ev.target.closest('.lk'); if (!e || !root.contains(e)) return; if (e.dataset.des != null) { SELD = e.dataset.des; selectTab('dcard'); } else if (e.dataset.kar != null) { FK = e.dataset.kar; SELK = ''; fK.value = FK; selectTab('log'); } });   // a karigar's ledger = the Movement log filtered to him

  // saved views (this device only)
  const SVKEY = 'ruh_prod_rep_views';
  const svRead = () => { try { return JSON.parse(window.localStorage.getItem(SVKEY) || '{}') || {}; } catch (e) { return {}; } };
  const svWrite = o => { try { window.localStorage.setItem(SVKEY, JSON.stringify(o)); return true; } catch (e) { return false; } };
  const svP = $('#svPick'), svFill = sel => { const o = svRead(); svP.innerHTML = `<option value="">${t('Saved views')}</option>` + Object.keys(o).sort().map(k => `<option${k === sel ? ' selected' : ''}>${esc(k)}</option>`).join(''); };
  svFill('');
  $('#svSave').onclick = () => { const b = $('#svNew'); b.style.display = b.style.display === 'none' ? '' : 'none'; if (b.style.display === '') $('#svName').focus(); };
  $('#svOk').onclick = () => { const n = $('#svName').value.trim(); if (!n) return; const o = svRead(); o[n] = { u: UNIT, v: VIEW, fs: FS, fk: FK, q: Q, s: SORT, a: FROM, b: TO, tab: CUR }; if (svWrite(o)) { svFill(n); toast(t('View saved')); } $('#svName').value = ''; $('#svNew').style.display = 'none'; };
  $('#svDel').onclick = () => { const n = svP.value; if (!n) return; const o = svRead(); delete o[n]; svWrite(o); svFill(''); toast(t('Saved view removed')); };
  svP.onchange = () => { const x = svRead()[svP.value]; if (!x) return; UNIT = x.u || 'PCS'; VIEW = x.v || 'con'; $$('#segUnit button').forEach(b => b.classList.toggle('on', b.dataset.u === UNIT)); $$('#segView button').forEach(b => b.classList.toggle('on', b.dataset.v === VIEW)); FS = x.fs || ''; FK = x.fk || ''; Q = x.q || ''; SORT = x.s || 'urgent'; FROM = x.a || ''; TO = x.b || ''; fS.value = FS; fK.value = FK; fQ.value = Q; fO.value = SORT; fF.value = FROM; fT.value = TO; selectTab(R[x.tab] ? x.tab : CUR); };
  function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2200); }
  const filt = () => [FK, FS, CUR === 'kstmt' ? ((root.querySelector('#s_kstmt #kPick') || {}).value || '') : '', CUR === 'dcard' && SELD ? SELD : ''].filter(Boolean).join(' ');
  $('#rpfPdf').onclick = () => { try { $$('#s_' + CUR + ' .duea.prt details').forEach(d => { d.open = true; }); try { addEventListener('afterprint', () => render(), { once: true }); } catch (e) { /* no window */ } rpfPrint('Production', LBL[CUR], ME, filt()); } catch (e) { toast(t('Use your browser’s print to save a PDF.')); } };
  $('#rpfExcel').onclick = () => {
    const tbls = $('#s_' + CUR).querySelectorAll('table');
    if (!tbls.length) { toast(t('This view has no table to export')); return; }
    // a value written once on screen (design, colour) is filled in on every row of the file; the block's name is written before its rows
    const cellTxt = c => (c.innerText || c.textContent || '').replace(/\s+/g, ' ').trim();
    const grid = tb => { const carry = {}; return [...tb.rows].map(tr => { const out = [], cells = [...tr.cells]; let ci = 0, k = 0; while (k < cells.length || carry[ci]) { if (carry[ci]) { out.push(carry[ci].v); if (--carry[ci].n === 0) delete carry[ci]; ci++; continue; } const c = cells[k++], v = cellTxt(c); for (let j = 0; j < (c.colSpan || 1); j++) { out.push(j ? '' : v); if (c.rowSpan > 1) carry[ci] = { v: j ? '' : v, n: c.rowSpan - 1 }; ci++; } } return out; }); };
    const csv = ['"Ruh · SHREE BALAJI — ' + String(t(LBL[CUR])).replace(/"/g, '""') + '"', filt() ? '"' + t('Filters') + ': ' + filt().replace(/"/g, '""') + '"' : null, ''].filter(x => x != null);
    tbls.forEach(tb => { const dv = tb.closest('.dpa'), vb = dv && dv.querySelector('.dp-v b'); if (vb) csv.push('"' + cellTxt(vb).replace(/"/g, '""') + '"'); grid(tb).forEach(r => csv.push(r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(','))); csv.push(''); });
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv.join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = rpfFileName('Production', LBL[CUR], filt(), 'csv'); a.click(); toast(t('Excel (CSV) downloaded')); } catch (e) { toast(t('Export ready — saves as CSV (opens in Excel)')); }
  };

  // TIDY FRAME (the same page frame as the Purchase reports): one title row with Excel / PDF, tabs on one sliding row,
  // filter row = Search + Filters (+ Clear); stage, karigar, dates, sort, saved views, unit and view sit inside Filters.
  (function tidyFrame() {
    const fb = $('#filterbar'), hero = $('.hero'), act = $('.bar .actions'), ctl = $('.wrap > .controls:not(#filterbar)'); if (!fb) return;
    const fm = document.createElement('div'); fm.id = 'fMore'; fm.className = 'controls'; fm.style.display = 'none';
    const row = (label, els) => { const e = els.filter(Boolean); if (!e.length) return; const d = document.createElement('div'); d.className = 'frow'; if (label) { const l = document.createElement('span'); l.className = 'cl flab'; l.textContent = label; d.appendChild(l); } e.forEach(x => d.appendChild(x)); fm.appendChild(d); };
    const kids = [...fb.children], id = x => kids.find(k => k.id === x), dates = kids.filter(x => x.id === 'fFrom' || x.id === 'fTo' || x.id === 'fMonth' || (x.classList.contains('cl') && !x.id));
    row(t('Stage / karigar'), [id('fStage'), id('fKar'), id('fSort')]); row('', dates); row(t('Saved views'), [id('svPick'), id('svSave'), id('svDel'), id('svNew')]); row(t('View'), ctl ? [...ctl.children] : []); if (ctl) ctl.remove();
    const hp = hero && hero.querySelector('p'); if (hp) { hp.className = 'cl'; fm.appendChild(hp); }
    const mb = document.createElement('button'); mb.className = 'btn'; mb.id = 'fMoreBtn'; mb.textContent = '☰ ' + t('Filters'); mb.onclick = () => { fm.style.display = fm.style.display === 'none' ? 'flex' : 'none'; };
    const fq = id('fSearch'), fc = id('fClear'); fb.textContent = ''; [fq, mb, fc, fm].filter(Boolean).forEach(x => fb.appendChild(x));
    if (hero && act) { act.classList.add('noprint'); hero.appendChild(act); }
    if (hero && !hero.querySelector('.plogo')) { const im = document.createElement('img'); im.className = 'plogo'; im.src = './ruh-logo.png'; im.alt = 'Ruh'; hero.insertBefore(im, hero.firstChild); }   // Ruh logo on every printed report
    $('.rpf').classList.add('tidy');
  })();
  buildGroups(); buildSub(); render();
}
