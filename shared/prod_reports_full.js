// web/shared/prod_reports_full.js
// Production Reports screen (stage 1) — the reports the live Production data already supports.
// READ-ONLY. Data: rpc('ruh_prod_report_ops') -> { as_of, lots, parts, moves, holds, ... }.
// One pending line = one job + colour + stage + karigar + part: Given - Back = Still out.
// Look and print rules are shared with the PO reports screen (.rpf styles).
// Labels through t() (PD keyed by the English string); help text in HELP, 3 languages.

import { lang } from './words.js';
import { todayIST } from './core.js';
import { fmtNum, fmtDate } from './format.js';
import { injectRpfCss } from './po_reports_full.js';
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
  mount(root, ALL || {}, opts.today || todayIST());
}
export function _mountForTest(root, ALL, today) { injectRpfCss(); mount(root, ALL || {}, today || '2026-12-23'); }

function mount(root, ALL, TODAY) {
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
  const MOVES = (ALL.moves || []).map(m => ({ iss: m.type === 'Issue', job: m.job_no, design: (JOB[m.job_no] || {}).design || '—', stage: m.stage || '—', kar: m.karigar || '—', colour: m.colour || '—', part: m.part || '—', q: +m.qty || 0, u: String(m.uom || '').toUpperCase().startsWith('M') ? 'MTR' : 'PCS', d: String(m.date || m.slip_date || '').slice(0, 10), due: m.due_back ? String(m.due_back).slice(0, 10) : '', slip: m.slip_type || '', by: m.by || '—' })).filter(m => m.d);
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
  let UNIT = 'PCS', VIEW = 'con', SORT = 'urgent', FS = '', FK = '', Q = '', FROM = '', TO = '', CUR = 'ov', GRP = 0, WIPBY = 'stage', SELD = '', SELK = '';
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
  const tbl = (heads, body, n) => `<div class="scrollx"><table class="tbl"><thead><tr>${heads.map(h => h[0] === '#' ? `<th class="n">${t(h.slice(1))}</th>` : `<th>${t(h)}</th>`).join('')}</tr></thead><tbody>${body || none(heads.length)}</tbody></table></div>`;
  const dl = d => `<span class="lk" data-des="${esc(d)}">#${esc(d)}</span>`;
  const kl = k => `<span class="lk" data-kar="${esc(k)}">${esc(k)}</span>`;
  const latePill = b => b.out <= 0 ? `<span class="pill pg">${t('all back')}</span>` : b.late ? `<span class="pill pb">${b.lateDays}${t('d late')}</span>` : `<span class="pill pg">${t('on time')}</span>`;
  const cut = (a, n) => det() || a.length <= n ? [a, ''] : [a.slice(0, n), `<p class="note">${n} / ${a.length} · ${t('Switch to Detailed for all.')}</p>`];
  const balRow = (b, by) => `<tr><td class="b">${dl(b.design)}</td><td>${esc(b.colour)}</td><td>${esc(b.part.slice(0, 34))}</td><td>${by === 'kar' ? esc(b.stage) : kl(b.kar)}</td><td class="n">${NUM(b.given)}</td><td class="n">${NUM(b.back)}</td><td class="n b" style="color:var(--accent)">${NUM(b.out)}</td><td>${fD(b.first)}</td><td>${latePill(b)}</td></tr>`;
  const balTbl = (a, by) => tbl(['Design', 'Colour', 'Item', by === 'kar' ? 'Stage' : 'Karigar', '#Given', '#Back', '#Still out', 'Given on', 'Status'], a.map(b => balRow(b, by)).join(''));

  // ---- reports ----
  function ov() {
    const p = pend(), late = p.filter(b => b.late), mv = moves(), wk = mv.filter(m => T0 - dn(m.d) < 7);
    const jobsOpen = new Set(p.map(b => b.job)).size;
    const bs = STAGES.map(s => [s, sum(p.filter(b => b.stage === s), b => b.out)]), bk = Object.entries(grp(p, b => b.kar)).map(([k, l]) => [k, sum(l, b => b.out), l.some(b => b.late)]).sort((a, b) => b[1] - a[1]).slice(0, 7);
    let h = sh(t('Floor overview'), TODAY ? fD(TODAY) : '') + `<div class="kpis">${kpi(t('Lots in work'), jobsOpen, new Set(p.map(b => b.design)).size + ' ' + t('designs'))}${kpi(t('With karigars'), NUM(sum(p, b => b.out)), uw())}${kpi(t('Late'), NUM(sum(late, b => b.out)), late.length + ' ' + t('lines'), 'bad')}${kpi(t('Given, 7 days'), NUM(sum(wk.filter(m => m.iss), m => m.q)), uw())}${kpi(t('Back, 7 days'), NUM(sum(wk.filter(m => !m.iss), m => m.q)), uw())}${kpi(t('On hold'), HOLDS.filter(x => /hold|open/i.test(x.status || '')).length, t('quality holds'), 'warn')}</div><div class="grid3"><div class="card"><h3>${t('Still out, by stage')}</h3>${bs.map(x => bar(x[0], x[1], Math.max(...bs.map(y => y[1])))).join('')}</div><div class="card"><h3>${t('Still out, by karigar')}</h3>${bk.map(x => bar(x[0], x[1], bk[0] ? bk[0][1] : 1, x[2] ? 'var(--bad)' : 'var(--gold)')).join('')}</div></div>`;
    if (det()) h += sh2(t('By stage'), '') + tbl(['Stage', '#Lots', '#Given', '#Back', '#Still out', '#Late lines'], STAGES.map(s => { const l = bals().filter(b => b.stage === s); return `<tr><td class="b">${esc(s)}</td><td class="n">${new Set(l.filter(b => b.out > 0).map(b => b.job)).size}</td><td class="n">${NUM(sum(l, b => b.given))}</td><td class="n">${NUM(sum(l, b => b.back))}</td><td class="n b">${NUM(sum(l, b => b.out))}</td><td class="n">${l.filter(b => b.late).length || '—'}</td></tr>`; }).join(''));
    return h;
  }
  function attn() {
    const p = pend(), items = [];
    p.filter(b => b.late && b.back > 0).forEach(b => items.push([b.lateDays + 100, 'pb', t('Late'), b.design, `${esc(b.stage)} · ${NUM(b.out)} ${uw()} · ${b.lateDays}${t('d late')}`, b.kar]));
    p.filter(b => b.late && b.back === 0).forEach(b => items.push([b.lateDays + 100, 'pw', t('No receive entered'), b.design, `${esc(b.stage)} · ${NUM(b.out)} ${uw()} · ${b.lateDays}${t('d late')}`, b.kar]));
    HOLDS.filter(x => /hold|open/i.test(x.status || '') && (!FK || x.karigar === FK) && (!FS || x.stage === FS)).forEach(x => items.push([90, 'pa', t('On hold'), (JOB[x.job_no] || {}).design || '—', `${esc(x.stage || '')} · ${NUM(x.qty)} · ${esc(x.issue || '')}`, x.karigar || '—']));
    items.sort((a, b) => b[0] - a[0]);
    const c = k => items.filter(i => i[1] === k).length; const [show, note] = cut(items, 20);
    return sh(t('Needs attention'), items.length + ' ' + t('to act on')) + `<div class="kpis">${kpi(t('Late'), c('pb'), t('lines'), 'bad')}${kpi(t('No receive entered'), c('pw'), t('lines'), 'warn')}${kpi(t('On hold'), c('pa'), t('quality holds'), 'warn')}</div><div style="margin-top:14px">${tbl(['Type', 'Design', 'Details', 'Karigar'], show.map(r => `<tr><td><span class="pill ${r[1]}">${r[2]}</span></td><td class="b">${dl(r[3])}</td><td>${r[4]}</td><td>${kl(r[5])}</td></tr>`).join(''))}</div>${note}`;
  }
  function pipe() {
    const p = pend(); const rows = STAGES.map(s => { const l = p.filter(b => b.stage === s); return [s, l, sum(l, b => b.out)]; }); const mx = Math.max(1, ...rows.map(r => r[2]));
    return sh(t('Where is everything'), t('still out at each stage') + ' · ' + uw()) + `<div class="card">${rows.map(r => bar(r[0], r[2], mx, 'var(--accent)', new Set(r[1].map(b => b.job)).size + ' ' + t('lots') + ' · ' + NUM(r[2]))).join('')}</div>` + (det() ? rows.map(r => r[1].length ? sh2(esc(r[0]), r[1].length + ' ' + t('lines')) + balTbl(srt(r[1])) : '').join('') : '');
  }
  function grid() {
    const p = pend(); const ks = Object.entries(grp(p, b => b.kar)).map(([k, l]) => [k, sum(l, b => b.out)]).sort((a, b) => b[1] - a[1]).slice(0, det() ? 40 : 10).map(x => x[0]);
    const cell = (k, s) => sum(p.filter(b => b.kar === k && b.stage === s), b => b.out); let mx = 1; ks.forEach(k => STAGES.forEach(s => { mx = Math.max(mx, cell(k, s)); }));
    const shd = v => { if (!v) return 'var(--card)'; const x = v / mx; return x > .75 ? 'var(--h4)' : x > .5 ? 'var(--h3)' : x > .3 ? 'var(--h2)' : x > .12 ? 'var(--h1)' : 'var(--h0)'; };
    return sh(t('Stage × Karigar'), t('who holds how much') + ' · ' + uw()) + `<div class="scrollx"><table class="hm"><thead><tr><th>${t('Karigar')}</th>${STAGES.map(s => `<th>${esc(s)}</th>`).join('')}<th>${t('Total')}</th></tr></thead><tbody>${ks.map(k => `<tr><th>${kl(k)}</th>${STAGES.map(s => { const v = cell(k, s); return `<td class="${v ? '' : 'z'}" style="background:${shd(v)}">${v ? NUM(v) : '—'}</td>`; }).join('')}<td class="b">${NUM(sum(STAGES, s => cell(k, s)))}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function wip() {
    const p = pend(), by = WIPBY, key = b => by === 'stage' ? b.stage : b.kar;
    const tg = `<div class="controls" style="margin-top:0"><div class="seg" id="wipby"><button data-w="stage" class="${by === 'stage' ? 'on' : ''}">${t('By stage')}</button><button data-w="kar" class="${by === 'kar' ? 'on' : ''}">${t('By karigar')}</button></div><span class="cl">${NUM(sum(p, b => b.out))} ${uw()} · ${p.length} ${t('lines')}</span></div>`;
    const g = Object.entries(grp(p, key)).map(([k, l]) => ({ k, l, out: sum(l, b => b.out), late: l.filter(b => b.late).length, worst: Math.max(0, ...l.map(b => b.lateDays)) })).sort((a, b) => SORT === 'name' || SORT === 'design' ? a.k.localeCompare(b.k) : SORT === 'pending' ? b.out - a.out : (b.late - a.late) || (b.out - a.out));
    const head = sh(t('Pending by stage & karigar'), t('which design is pending, where, and with whom')) + tg;
    if (!det()) return head + tbl([by === 'stage' ? 'Stage' : 'Karigar', '#Lots', '#Designs', by === 'stage' ? '#Karigars' : '#Stages', '#Still out', '#Late lines', 'Worst'], g.map(x => `<tr><td class="b">${by === 'stage' ? esc(x.k) : kl(x.k)}</td><td class="n">${new Set(x.l.map(b => b.job)).size}</td><td class="n">${new Set(x.l.map(b => b.design)).size}</td><td class="n">${new Set(x.l.map(b => by === 'stage' ? b.kar : b.stage)).size}</td><td class="n b" style="color:var(--accent)">${NUM(x.out)}</td><td class="n">${x.late || '—'}</td><td>${x.worst ? `<span class="pill pb">${x.worst}${t('d late')}</span>` : `<span class="pill pg">${t('on time')}</span>`}</td></tr>`).join(''));
    return head + g.map(x => sh2(esc(x.k), `${x.l.length} ${t('lines')} · ${NUM(x.out)} ${uw()}`) + balTbl(srt(x.l), by === 'stage' ? 'stage' : 'kar')).join('');
  }
  function open() {
    const g = Object.entries(grp(pend(), b => b.job)).map(([j, l]) => ({ j, l, design: l[0].design, out: sum(l, b => b.out), lateDays: Math.max(0, ...l.map(b => b.lateDays)), kar: l[0].kar })).sort((a, b) => SORT === 'design' ? a.design.localeCompare(b.design, undefined, { numeric: true }) : SORT === 'pending' ? b.out - a.out : SORT === 'name' ? a.kar.localeCompare(b.kar) : (b.lateDays - a.lateDays) || (b.out - a.out));
    const head = sh(t('Open lots'), g.length + ' ' + t('lots in work'));
    if (det()) return head + g.map(x => sh2(`${dl(x.design)} <span style="color:var(--mut);font-size:12px;font-weight:400">${esc(x.j)}</span>`, `${NUM(x.out)} ${uw()}`) + balTbl(srt(x.l))).join('');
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
    const a = srt(pend().filter(b => b.late)); const [show, note] = cut(a, 25);
    return sh(t('Stuck / late'), `${a.length} ${t('lines')} · ${NUM(sum(a, b => b.out))} ${uw()}`) + balTbl(show) + note;
  }
  function kdue() {
    const g = Object.entries(grp(bals(), b => det() ? b.kar + '|' + b.stage : b.kar)).map(([k, l]) => ({ kar: l[0].kar, stage: l[0].stage, l, given: sum(l, b => b.given), back: sum(l, b => b.back), out: sum(l, b => b.out), late: l.filter(b => b.late).length, lateDays: Math.max(0, ...l.map(b => b.lateDays)) })).filter(x => x.out > 0 || det());
    const a = g.sort((x, y) => SORT === 'name' || SORT === 'design' ? x.kar.localeCompare(y.kar) : SORT === 'pending' ? y.out - x.out : (y.lateDays - x.lateDays) || (y.out - x.out));
    return sh(t('Karigar dues'), t('Given − Back = Still out') + ' · ' + uw()) + tbl(['Karigar'].concat(det() ? ['Stage'] : []).concat(['#Given', '#Back', '#Still out', '#Late lines', 'Status']), a.map(x => `<tr><td class="b">${kl(x.kar)}</td>${det() ? `<td>${esc(x.stage)}</td>` : ''}<td class="n">${NUM(x.given)}</td><td class="n">${NUM(x.back)}</td><td class="n b" style="color:var(--accent)">${NUM(x.out)}</td><td class="n">${x.late || '—'}</td><td>${x.out <= 0 ? `<span class="pill pg">${t('all back')}</span>` : x.lateDays > 0 ? `<span class="pill pb">${x.lateDays}${t('d late')}</span>` : `<span class="pill pg">${t('on time')}</span>`}</td></tr>`).join(''));
  }
  const karPick = id => { const k = (SELK && KSET[SELK]) ? SELK : (FK || (Object.entries(grp(BAL.filter(b => b.out > 0), b => b.kar)).sort((a, b) => b[1].length - a[1].length)[0] || [KARS[0]])[0]); return [k, `<div class="controls" style="margin-top:0"><select id="${id}" class="sel">${KARS.map(x => `<option value="${esc(x)}"${x === k ? ' selected' : ''}>${esc(x)}</option>`).join('')}</select></div>`]; };
  function kledger() {
    const [k, pick] = karPick('kPick'); const mv = MOVES.filter(m => m.kar === k && m.u === UNIT && (!FS || m.stage === FS) && (!FROM || m.d >= FROM) && (!TO || m.d <= TO)).sort((a, b) => b.d.localeCompare(a.d)); const [show, note] = cut(mv, 30);
    return sh(t('Karigar ledger'), t('every slip, newest first')) + pick + `<div class="kpis">${kpi(t('Given'), NUM(sum(mv.filter(m => m.iss), m => m.q)), uw())}${kpi(t('Back'), NUM(sum(mv.filter(m => !m.iss), m => m.q)), uw())}${kpi(t('Still out'), NUM(sum(BAL.filter(b => b.kar === k && b.u === UNIT), b => b.out)), uw(), 'accent')}</div><div style="margin-top:14px">${tbl(['Date', 'Slip', 'Type', 'Design', 'Colour', 'Item', 'Stage', '#Qty'], show.map(m => `<tr><td>${fD(m.d)}</td><td>${esc(m.slip)}</td><td><span class="pill ${m.iss ? 'pn' : 'pg'}">${m.iss ? t('Given') : t('Back')}</span></td><td class="b">${dl(m.design)}</td><td>${esc(m.colour)}</td><td>${esc(m.part.slice(0, 30))}</td><td>${esc(m.stage)}</td><td class="n">${NUM(m.q)}</td></tr>`).join(''))}</div>${note}`;
  }
  function kstmt() {
    const [k, pick] = karPick('kPick'); const l = BAL.filter(b => b.kar === k && b.u === UNIT && b.out > 0).sort((a, b) => b.lateDays - a.lateDays);
    return sh(t('Karigar statement'), t('one page per karigar')) + pick + `<div class="card"><div style="display:flex;align-items:center;gap:10px;border-bottom:1px solid var(--line);padding-bottom:10px;margin-bottom:10px;flex-wrap:wrap"><img src="./ruh-logo.png" alt="Ruh" style="width:34px;height:34px;border-radius:8px;object-fit:cover"><div><b style="font-size:16px">${esc(k)}</b><div style="color:var(--mut);font-size:12px">${t('Pending statement')} · ${fD(TODAY)}</div></div><span style="margin-left:auto;text-align:right"><b>${NUM(sum(l, b => b.out))} ${uw()} ${t('still out')}</b><div style="color:var(--bad);font-size:12px">${NUM(sum(l.filter(b => b.late), b => b.out))} ${t('late')}</div></span></div>${tbl(['Design', 'Colour', 'Item', 'Stage', '#Still out', 'Given on', 'Status'], l.map(b => `<tr><td class="b">${dl(b.design)}</td><td>${esc(b.colour)}</td><td>${esc(b.part.slice(0, 32))}</td><td>${esc(b.stage)}</td><td class="n b">${NUM(b.out)}</td><td>${fD(b.first)}</td><td>${latePill(b)}</td></tr>`).join(''))}</div>`;
  }
  function kload() {
    const a = KARS.filter(k => !FK || k === FK).map(k => { const out = sum(BAL.filter(b => b.kar === k && b.u === UNIT), b => b.out); const wk = sum(MOVES.filter(m => m.kar === k && m.u === UNIT && !m.iss && T0 - dn(m.d) < 28), m => m.q) / 4; return { k, out, wk, w: wk ? out / wk : null }; }).filter(x => x.out > 0 || x.wk > 0).sort((x, y) => (y.w == null ? 1e9 : y.w) - (x.w == null ? 1e9 : x.w));
    return sh(t('Karigar load'), t('work in hand against his usual weekly return')) + tbl(['Karigar', '#Still out', '#Back per week', '#Weeks of work', 'Load'], a.map(x => `<tr><td class="b">${kl(x.k)}</td><td class="n">${NUM(x.out)}</td><td class="n">${x.wk ? NUM(x.wk) : '—'}</td><td class="n b">${x.w == null ? '—' : NUM(x.w)}</td><td>${x.w == null ? `<span class="pill pw">${t('nothing back yet')}</span>` : x.w > 2.5 ? `<span class="pill pb">${t('overloaded')}</span>` : x.w < 1 ? `<span class="pill pg">${t('free')}</span>` : `<span class="pill pn">${t('busy')}</span>`}</td></tr>`).join('')) + `<p class="note">${t('Back per week = average of the last 4 weeks.')}</p>`;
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
    return sh(t('Design card'), t('one design, everything in one place')) + pick + `<div class="kpis">${kpi(t('Design'), '#' + esc(d), js.length + ' ' + t('lots'))}${kpi(t('Colours'), Object.keys(cols).length, Object.keys(cols).map(esc).join(', '))}${kpi(t('Lot pcs'), sum(Object.values(cols), x => x) ? NUM(sum(Object.values(cols), x => x)) : '—', '')}${kpi(t('Given'), NUM(sum(bl, b => b.given)), uw())}${kpi(t('Back'), NUM(sum(bl, b => b.back)), uw())}${kpi(t('Still out'), NUM(sum(bl, b => b.out)), [...new Set(bl.filter(b => b.out > 0).map(b => esc(b.kar)))].join(', '), bl.some(b => b.late) ? 'bad' : '')}</div>` + sh2(t('Where it is now'), '') + balTbl(bl.slice().sort((a, b) => (b.out > 0) - (a.out > 0) || b.lateDays - a.lateDays));
  }
  function dhist() {
    const [d, pick] = desPick(); const mv = MOVES.filter(m => m.design === d).sort((a, b) => b.d.localeCompare(a.d)); const [show, note] = cut(mv, 30);
    return sh(t('Design history'), mv.length + ' ' + t('entries')) + pick + tbl(['Date', 'Type', 'Stage', 'Karigar', 'Colour', 'Item', '#Qty', 'Unit'], show.map(m => `<tr><td>${fD(m.d)}</td><td><span class="pill ${m.iss ? 'pn' : 'pg'}">${m.iss ? t('Given') : t('Back')}</span></td><td>${esc(m.stage)}</td><td>${kl(m.kar)}</td><td>${esc(m.colour)}</td><td>${esc(m.part.slice(0, 30))}</td><td class="n">${NUM(m.q)}</td><td>${m.u === 'MTR' ? t('metres') : t('pcs')}</td></tr>`).join('')) + note;
  }
  function dcolour() {
    const g = Object.entries(grp(Object.values(JOB), j => j.design)).map(([d, js]) => { const c = {}; js.forEach(j => j.cols.forEach(x => { c[x.colour] = (c[x.colour] || 0) + x.lot; })); return { d, c, tot: sum(Object.values(c), x => x) }; }).filter(x => x.tot > 0 && (!Q || x.d.toLowerCase().includes(Q))).sort((a, b) => b.tot - a.tot).slice(0, det() ? 60 : 12);
    const cc = {}; g.forEach(x => Object.entries(x.c).forEach(([k, v]) => { cc[k] = (cc[k] || 0) + v; })); const cs = Object.keys(cc).sort((a, b) => cc[b] - cc[a]).slice(0, det() ? 14 : 8); let mx = 1; g.forEach(x => cs.forEach(c => { mx = Math.max(mx, x.c[c] || 0); }));
    const shd = v => { if (!v) return 'var(--card)'; const x = v / mx; return x > .75 ? 'var(--h4)' : x > .5 ? 'var(--h3)' : x > .3 ? 'var(--h2)' : x > .12 ? 'var(--h1)' : 'var(--h0)'; };
    return sh(t('Design × colour'), t('lot pieces planned in each colour')) + `<div class="scrollx"><table class="hm"><thead><tr><th>${t('Design')}</th>${cs.map(c => `<th>${esc(c)}</th>`).join('')}<th>${t('Total')}</th></tr></thead><tbody>${g.map(x => `<tr><th>${dl(x.d)}</th>${cs.map(c => { const v = x.c[c] || 0; return `<td class="${v ? '' : 'z'}" style="background:${shd(v)}">${v ? NUM(v) : '—'}</td>`; }).join('')}<td class="b">${NUM(x.tot)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  function holds() {
    const a = HOLDS.filter(x => (!FK || x.karigar === FK) && (!FS || x.stage === FS));
    return sh(t('Quality holds'), a.length + ' ' + t('entries')) + tbl(['Design', 'Lot', 'Stage', 'Karigar', '#Qty', 'Problem', 'Status'], a.map(x => `<tr><td class="b">${dl((JOB[x.job_no] || {}).design || '—')}</td><td>${esc(x.job_no)}</td><td>${esc(x.stage || '')}</td><td>${kl(x.karigar || '—')}</td><td class="n">${NUM(x.qty)}</td><td>${esc(x.issue || '')}${x.what && x.what !== x.issue ? ' · ' + esc(x.what) : ''}</td><td><span class="pill ${/hold|open/i.test(x.status || '') ? 'pb' : 'pn'}">${esc(x.status || '')}</span></td></tr>`).join(''));
  }
  function missing() {
    const a = srt(pend().filter(b => b.back === 0 && b.days > LATE_AFTER)); const [show, note] = cut(a, 25);
    return sh(t('Missing entries'), `${a.length} ${t('lines')} · ${t('given 12+ days ago, nothing entered back')}`) + balTbl(show) + note;
  }
  function staff() {
    const g = Object.entries(grp(MOVES.filter(m => (!FROM || m.d >= FROM) && (!TO || m.d <= TO)), m => m.by)).map(([k, l]) => ({ k, l })).sort((a, b) => b.l.length - a.l.length);
    return sh(t('Entry by staff'), t('who entered the slips')) + tbl(['Person', '#Give entries', '#Receive entries', '#Days worked', 'Last entry'], g.map(x => `<tr><td class="b">${esc(x.k)}</td><td class="n">${x.l.filter(m => m.iss).length}</td><td class="n">${x.l.filter(m => !m.iss).length}</td><td class="n">${new Set(x.l.map(m => m.d)).size}</td><td>${fD(x.l.map(m => m.d).sort().pop())}</td></tr>`).join(''));
  }
  function log() {
    const mv = moves().sort((a, b) => b.d.localeCompare(a.d)); const [show, note] = cut(mv, 40);
    return sh(t('Daily movement log'), mv.length + ' ' + t('entries') + ' · ' + uw()) + tbl(['Date', 'Slip', 'Type', 'Design', 'Colour', 'Item', 'Stage', 'Karigar', '#Qty', 'By'], show.map(m => `<tr><td>${fD(m.d)}</td><td>${esc(m.slip)}</td><td><span class="pill ${m.iss ? 'pn' : 'pg'}">${m.iss ? t('Given') : t('Back')}</span></td><td class="b">${dl(m.design)}</td><td>${esc(m.colour)}</td><td>${esc(m.part.slice(0, 28))}</td><td>${esc(m.stage)}</td><td>${kl(m.kar)}</td><td class="n">${NUM(m.q)}</td><td>${esc(m.by)}</td></tr>`).join('')) + note;
  }
  function gaps() {
    const noLot = LOTS.filter(l => !(+l.lot_pcs > 0)), noDue = MOVES.filter(m => m.iss && !m.due).length;
    const [show, note] = cut(noLot, 25);
    return sh(t('Entries to complete'), t('missing details make the reports weaker')) + `<div class="kpis">${kpi(t('Lot size missing'), noLot.length, t('lots'), noLot.length ? 'warn' : '')}${kpi(t('No return date'), noDue, t('give entries'), noDue ? 'warn' : '')}</div><div style="margin-top:14px">${tbl(['Design', 'Lot', 'Colour', 'Started'], show.map(l => `<tr><td class="b">${dl(String(l.design))}</td><td>${esc(l.job_no)}</td><td>${esc(l.colour || '—')}</td><td>${fD(l.job_date)}</td></tr>`).join(''))}</div>${note}`;
  }

  const R = { ov, attn, pipe, grid, dcard, dhist, dcolour, wip, open, bydes, stuck, kdue, kledger, kstmt, kload, bottle, cmp, holds, missing, staff, log, gaps };
  const GROUPS = [[t('Overview'), ['ov', 'attn', 'pipe', 'grid']], [t('Design'), ['dcard', 'dhist', 'dcolour']], [t('Lots'), ['wip', 'open', 'bydes', 'stuck']], [t('Karigars'), ['kdue', 'kledger', 'kstmt', 'kload']], [t('Planning'), ['bottle', 'cmp']], [t('Quality'), ['holds']], [t('Activity'), ['log', 'staff', 'missing', 'gaps']]];
  const LBL = { ov: 'Floor overview', attn: 'Needs attention', pipe: 'Where is everything', grid: 'Stage × Karigar', dcard: 'Design card', dhist: 'Design history', dcolour: 'Design × colour', wip: 'Pending by stage & karigar', open: 'Open lots', bydes: 'Lots by design', stuck: 'Stuck / late', kdue: 'Karigar dues', kledger: 'Karigar ledger', kstmt: 'Karigar statement', kload: 'Karigar load', bottle: 'Bottleneck & ageing', cmp: 'Compare periods', holds: 'Quality holds', missing: 'Missing entries', staff: 'Entry by staff', log: 'Daily movement log', gaps: 'Entries to complete' };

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
      </div>
      ${Object.keys(R).map((k, i) => `<section id="s_${k}"${i ? '' : ' class="on"'}></section>`).join('')}
      <div class="foot"><span>${t('Ruh · SHREE BALAJI — Production Reports.')}</span></div>
    </div>
    <div class="toast" id="toast"></div>
  </div>`;
  const $ = s => root.querySelector(s), $$ = s => root.querySelectorAll(s);

  function render() {
    const sec = $('#s_' + CUR); sec.innerHTML = R[CUR]();
    const h = HELP[CUR]; if (h) { const x = h[lang()] || h.en; sec.insertAdjacentHTML('beforeend', `<details class="how"><summary>? ${t('How to read this')}</summary><ul><li><b>${t('What it shows')}:</b> ${x[0]}</li><li><b>${t('How to read it')}:</b> ${x[1]}</li><li><b>${t('What to do with it')}:</b> ${x[2]}</li></ul></details>`); }
    const wb = $('#wipby'); if (wb) wb.querySelectorAll('button').forEach(b => b.onclick = () => { WIPBY = b.dataset.w; render(); });
    const kp = $('#kPick'); if (kp) kp.onchange = () => { SELK = kp.value; render(); };
    const dp = $('#dPick'); if (dp) dp.onchange = () => { SELD = dp.value; render(); };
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
  root.addEventListener('click', ev => { const e = ev.target.closest('.lk'); if (!e || !root.contains(e)) return; if (e.dataset.des != null) { SELD = e.dataset.des; selectTab('dcard'); } else if (e.dataset.kar != null) { SELK = e.dataset.kar; selectTab('kledger'); } });

  function toast(m) { const el = $('#toast'); el.textContent = m; el.classList.add('on'); setTimeout(() => el.classList.remove('on'), 2200); }
  $('#rpfPdf').onclick = () => { try { window.print(); } catch (e) { toast(t('Use your browser’s print to save a PDF.')); } };
  $('#rpfExcel').onclick = () => {
    const tbls = $('#s_' + CUR).querySelectorAll('table');
    if (!tbls.length) { toast(t('This view has no table to export')); return; }
    const csv = []; tbls.forEach(tb => { tb.querySelectorAll('tr').forEach(tr => { csv.push([...tr.cells].map(c => '"' + (c.innerText || c.textContent || '').replace(/"/g, '""').trim() + '"').join(',')); }); csv.push(''); });
    try { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob(['\ufeff' + csv.join('\n')], { type: 'text/csv;charset=utf-8' })); a.download = 'Ruh_Production_' + CUR + '.csv'; a.click(); toast(t('Excel (CSV) downloaded')); } catch (e) { toast(t('Export ready — saves as CSV (opens in Excel)')); }
  };

  buildGroups(); buildSub(); render();
}
