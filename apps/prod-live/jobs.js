// Production — Jobs tab (rulebook b "Jobs"): every job card (lot) with search, filter chips, sort and problem chips;
// one job card opens: colours with lot size (PO lot + reason), each stage per colour / part (given · received · with karigars · to give),
// red flags, every entry (history, cancel for the Super Admin), close / reopen, print / PDF with the Ruh logo.
// Job cards are read only: they are made and changed by slips (Give / Receive). Every number comes from the live engine.
import { pick } from '../../shared/words.js';
import { fmtDay, fmtNum, fmtQty, fmtName, unitText } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { statusChip, dots, listCard } from '../../shared/clean.js';
import { printPaper } from '../../shared/ui.js';
import { jcNo, jcShow } from './jobcard.js';
import { jcPageHtml, jcNames, JP_CSS } from './jc_page.js';

const W = {
  en: { filter: 'Filter', jobs: 'Jobs', running: 'Running', done: 'Done', closed: 'Closed', problems: 'Problems', all: 'All', newest: 'Newest', oldest: 'Oldest', pend: 'Most pending', late: 'Most late',
    lot: 'lot', ready: 'ready', withK: 'with karigars', stage: 'Stage', given: 'Given', back: 'Received', out: 'With karigars', toGive: 'To give', poLot: 'PO lot', none: 'No job cards.', noPo: 'No PO lot yet. It is filled when giving a new lot.',
    print: 'Print / PDF', readOnly: 'Read only. Use Give / Receive.', flags: 'Red flags', st: { Open: 'Open', 'In Progress': 'In progress', Completed: 'Done', 'Force Closed': 'Force closed', Cancelled: 'Cancelled' },
    fl: { excess: 'Excess received', short: 'Short received', reject: 'Rejected', extra: 'Extra fabric given', hold: 'On hold', stock: 'Stock short' }, csv: 'Export CSV', days: 'days late', job: 'Job card', design: 'Design', date: 'Date', karigars: 'Karigars', noSlips: 'No slips today.', stock: 'Stock', sizes: 'Sizes', noAct: 'Activity could not be read.' },
  hi: { filter: 'फ़िल्टर', jobs: 'जॉब', running: 'चालू', done: 'पूरे', closed: 'बंद', problems: 'खराबी', all: 'सब', newest: 'नए पहले', oldest: 'पुराने पहले', pend: 'सबसे ज़्यादा बाकी', late: 'सबसे ज़्यादा देर',
    lot: 'लॉट', ready: 'तैयार', withK: 'कारीगरों के पास', stage: 'स्टेज', given: 'दिया', back: 'प्राप्त', out: 'कारीगरों के पास', toGive: 'देना है', poLot: 'PO लॉट', none: 'कोई जॉब कार्ड नहीं।', noPo: 'अभी किसी लॉट में PO लॉट नहीं है। नया लॉट देते समय भरा जाता है।',
    print: 'प्रिंट / PDF', readOnly: 'सिर्फ़ देखें। देना / प्राप्त करें से भरें।', flags: 'लाल निशान', st: { Open: 'खुला', 'In Progress': 'चालू', Completed: 'पूरा', 'Force Closed': 'ज़बरदस्ती बंद', Cancelled: 'रद्द' },
    fl: { excess: 'ज़्यादा आया', short: 'कम आया', reject: 'रिजेक्ट', extra: 'ज़्यादा कपड़ा दिया', hold: 'रोके गए', stock: 'स्टॉक कम' }, csv: 'CSV डाउनलोड', days: 'दिन देर', job: 'जॉब कार्ड', design: 'डिज़ाइन', date: 'तारीख', karigars: 'कारीगर', noSlips: 'आज कोई स्लिप नहीं।', stock: 'स्टॉक', sizes: 'साइज़', noAct: 'गतिविधि पढ़ी नहीं जा सकी।' },
  bn: { filter: 'ফিল্টার', jobs: 'জব', running: 'চলছে', done: 'শেষ', closed: 'বন্ধ', problems: 'সমস্যা', all: 'সব', newest: 'নতুন আগে', oldest: 'পুরোনো আগে', pend: 'সবচেয়ে বেশি বাকি', late: 'সবচেয়ে বেশি দেরি',
    lot: 'লট', ready: 'তৈরি', withK: 'কারিগরদের কাছে', stage: 'স্টেজ', given: 'দেওয়া', back: 'গ্রহণ', out: 'কারিগরদের কাছে', toGive: 'দিতে হবে', poLot: 'PO লট', none: 'কোনো জব কার্ড নেই।', noPo: 'এখনও কোনো লটে PO লট নেই। নতুন লট দেওয়ার সময় ভরা হয়।',
    print: 'প্রিন্ট / PDF', readOnly: 'শুধু দেখা। দেওয়া / গ্রহণ দিয়ে লিখুন।', flags: 'লাল চিহ্ন', st: { Open: 'খোলা', 'In Progress': 'চলছে', Completed: 'শেষ', 'Force Closed': 'জোর করে বন্ধ', Cancelled: 'বাতিল' },
    fl: { excess: 'বেশি এসেছে', short: 'কম এসেছে', reject: 'বাতিল', extra: 'বেশি কাপড় দেওয়া', hold: 'আটকে', stock: 'স্টক কম' }, csv: 'CSV ডাউনলোড', days: 'দিন দেরি', job: 'জব কার্ড', design: 'ডিজাইন', date: 'তারিখ', karigars: 'কারিগর', noSlips: 'আজ কোনো স্লিপ নেই।', stock: 'স্টক', sizes: 'সাইজ', noAct: 'কার্যকলাপ পড়া যায়নি।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const r3 = (v) => Math.round(v * 1000) / 1000;
const PROB = ['excess', 'short', 'reject', 'extra', 'hold', 'stock'];
const RUN = ['Open', 'In Progress'], SHUT = ['Force Closed', 'Cancelled'];

/** T1 P27 (Google Jobs "Export CSV"): the job cards on screen as a CSV file (opens in Excel / Google Sheets) */
export function jobsCsv(list, f) {
  const q = (f.q || '').trim().toLowerCase(), st = L('st'), fl = L('fl');
  const fk = q ? 'all' : f.filter || 'run';
  const rows = list.filter((j) => !q || String(j.no).toLowerCase().includes(q) || String(j.design).toLowerCase().includes(q) || jcNo(j.no, j.design).toLowerCase().includes(q))
    .filter((j) => fk.startsWith('f:') ? (j.fl[fk.slice(2)] || 0) > 0 : fk === 'run' ? RUN.includes(j.status) : fk === 'done' ? j.status === 'Completed' : fk === 'shut' ? SHUT.includes(j.status) : fk === 'prob' ? Object.keys(j.fl).length : true);
  const cell = (v) => { let t = String(v ?? ''); if (/^\s*[=+\-@]/.test(t) && isNaN(Number(t))) t = "'" + t;   // audit #15: text that starts like a formula stays text in Excel
    return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
  const head = ['Job no', 'Design', 'Date', 'Status', 'Lot pcs', 'Ready pcs', 'With karigars', 'To give', 'Days late', 'Problems'];
  const body = rows.map((j) => [j.no, j.design, j.date, st[j.status] || j.status, j.lot, j.ready, qtys(j.out), qtys(j.give), j.late || '',
    Object.keys(j.fl).map((k) => `${fl[k] || k} ${j.fl[k]}`).join('; ')].map(cell).join(','));
  return '\ufeff' + [head.join(',')].concat(body).join('\r\n');
}
/** numbers of one job card from the engine result (worked out once per data version by the caller's memo) */
export function jobSummary(b) {
  const U = b.res.units, out = {}, give = {};
  let late = b.res.late || 0;
  (b.res.order || []).forEach((k) => { const u = U[k]; if (u.closed) return;
    const unit = u.lid ? (u.uom || 'PCS') : 'PCS';
    if (u.pend > 0) out[unit] = r3((out[unit] || 0) + u.pend);
    if (u.toIssue > 0) give[unit] = r3((give[unit] || 0) + u.toIssue); });
  const lot = b.cols.reduce((a, c) => a + (c.lot || 0), 0), ready = b.cols.reduce((a, c) => a + ((b.res.cols[c.id] || {}).ready || 0), 0);
  const fl = {}; (b.res.flags || []).forEach((f) => { if (PROB.includes(f.t)) fl[f.t] = (fl[f.t] || 0) + (Number(f.q) || 0); });
  const pend = Object.values(out).reduce((a, v) => a + v, 0);
  return { no: b.job.no, design: b.job.design, date: b.job.date, status: b.res.status, lot, ready: r3(ready), out, give, pend, late, fl };
}

const tone = (s) => (s === 'Completed' ? 'green' : SHUT.includes(s) ? '' : 'amber');
const qtys = (o) => Object.keys(o).map((u) => fmtQty(o[u], u)).join(' · ');

/** the list (filter: run | done | shut | prob | all; sort: new | old | pend | late) */
export function jobsHtml(list, f, photo) {
  const st = L('st'), fl = L('fl');
  const q = (f.q || '').trim().toLowerCase();
  const base = list.filter((j) => !q || String(j.no).toLowerCase().includes(q) || String(j.design).toLowerCase().includes(q) || jcNo(j.no, j.design).toLowerCase().includes(q));   // 10 Dec: the new number JC/<design>/<lot> searches too
  const isF = (j, k) => k.startsWith('f:') ? (j.fl[k.slice(2)] || 0) > 0 : null;   // T1 P27: one chip per problem (Excess / Short / Reject / Extra fabric)
  const count = (k) => base.filter((j) => k.startsWith('f:') ? isF(j, k) : k === 'run' ? RUN.includes(j.status) : k === 'done' ? j.status === 'Completed' : k === 'shut' ? SHUT.includes(j.status) : k === 'prob' ? Object.keys(j.fl).length : true).length;
  const fk = q ? 'all' : f.filter || 'run';   // T1 13:40: while searching, "All" is picked so its count = the cards shown
  // T1 13:05: a search looks through every job card (a finished or closed lot was hidden behind "Running" → "No job cards")
  const rows = base.filter((j) => fk.startsWith('f:') ? isF(j, fk) : fk === 'run' ? RUN.includes(j.status) : fk === 'done' ? j.status === 'Completed' : fk === 'shut' ? SHUT.includes(j.status) : fk === 'prob' ? Object.keys(j.fl).length : true);
  const so = f.sort || 'new';
  rows.sort((a, c) => so === 'old' ? String(a.date).localeCompare(String(c.date)) || String(a.no).localeCompare(String(c.no))
    : so === 'pend' ? c.pend - a.pend : so === 'late' ? c.late - a.late
    : String(c.date).localeCompare(String(a.date)) || String(c.no).localeCompare(String(a.no)));
  const chip = (k, label) => `<button class="chip ${fk === k ? 'on' : ''}" data-jf="${k}">${esc(label)} · ${fmtNum(count(k))}</button>`;
  // look spec: filters closed by default — one "Filter" button shows what is picked; open = one row of chips + sort
  const fname = fk.startsWith('f:') ? (L('fl') || {})[fk.slice(2)] || fk : { run: L('running'), prob: L('problems'), done: L('done'), shut: L('closed'), all: L('all') }[fk];
  const flc = ['excess', 'short', 'reject', 'extra'].filter((t) => count('f:' + t) > 0).map((t) => chip('f:' + t, (L('fl') || {})[t] || t)).join('');
  const head = `<details class="pr-flt"${f.fo ? ' open' : ''}><summary>${L('filter')} · <b>${esc(fname)} ${fmtNum(count(fk))}</b></summary><div class="bar" style="flex-wrap:wrap">${chip('run', L('running'))}${chip('prob', L('problems'))}${chip('done', L('done'))}${chip('shut', L('closed'))}${chip('all', L('all'))}${flc}
    <button type="button" class="chip" data-jcsv="1">${esc(L('csv'))}</button>
    <select id="jso" style="width:auto;margin-left:auto">${[['new', L('newest')], ['old', L('oldest')], ['pend', L('pend')], ['late', L('late')]].map(([v, t]) => `<option value="${v}" ${so === v ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></div></details>`;
  if (!rows.length) return head + `<p>${L('none')}</p>`;
  return head + rows.slice(0, f.more || 60).map((j) => listCard({
    attr: ` data-jo="${esc(j.no)}"`,
    title: `${photo(j.design)}<button class="jz lc-t" data-j="${esc(j.no)}"><b>${esc(jcShow(j.no, j.design))}</b>${jcNo(j.no, j.design) ? '' : ' · ' + esc(j.design)}</button>`,
    status: statusChip(st[j.status] || j.status, tone(j.status)) + (j.late ? statusChip(`${j.late} ${L('days')}`, 'red') : ''),
    sub: dots(fmtDay(j.date), `${L('lot')} ${fmtNum(j.lot)}`, j.ready ? `${fmtNum(j.ready)} ${L('ready')}` : '', Object.keys(j.out).length ? `${qtys(j.out)} ${L('withK')}` : '',
      Object.keys(j.fl).map((k) => `<b style="color:var(--red)">${esc(fl[k])} ${fmtNum(j.fl[k])}</b>`).join(' · ')),
    extra: f.open === j.no ? `<div class="jv">${f.view(j.no)}</div>` : '' })).join('')
    + (rows.length > (f.more || 60) ? `<button id="jmore" class="big" style="width:100%">+ ${fmtNum(rows.length - (f.more || 60))}</button>` : '');
}

/** one job card: colours, stage table, flags (the caller adds entries + close / reopen) */
export function jobCardHtml(b) {
  const U = b.res.units, col = {}, part = {};
  b.cols.forEach((c) => { col[c.id] = c; }); b.lines.forEach((l) => { part[l.id] = l; });
  const kg = {}; b.moves.forEach((m) => { if (m.k && m.qty > 0) kg[fmtName(m.k)] = 1; });
  const colours = b.cols.map((c) => { const r = b.res.cols[c.id] || {};
    return `<div>${esc(fmtName(c.name))} · ${L('lot')} <b>${fmtNum(c.lot)}</b>${c.poLot && c.poLot !== c.lot ? ` <small class="muted">(${L('poLot')} ${fmtNum(c.poLot)})</small>` : ''}${r.ready ? ` · <b>${fmtNum(r.ready)}</b> ${L('ready')}` : ''}${c.status && c.status !== 'Open' ? ' · ' + esc(c.status) : ''}</div>`; }).join('');
  const rows = (b.res.order || []).map((k) => U[k]).filter((u) => u && (u.I || u.G || u.toIssue || u.pend)).map((u) => {
    const unit = unitText(u.lid ? (u.uom || 'PCS') : 'PCS');
    return `<tr${u.closed ? ' style="opacity:.6"' : ''}><td>${esc(stageName(u.stage))}</td><td>${esc(fmtName((col[u.cid] || {}).name))}${u.lid ? ' · ' + esc(fmtName((part[u.lid] || {}).part)) : ''}</td>
      <td class="n">${u.I ? fmtNum(u.I) : '–'}</td><td class="n">${u.G ? fmtNum(u.G) : '–'}</td><td class="n">${u.pend ? `<b>${fmtNum(u.pend)}</b>` : '–'}</td><td class="n">${u.toIssue ? `${fmtNum(u.toIssue)} <small>${esc(unit)}</small>` : '–'}</td></tr>`; }).join('');
  const flags = (b.res.flags || []).filter((f) => PROB.includes(f.t) || f.t === 'closed');
  return `<div class="jcard" data-jc="${esc(b.job.no)}" style="display:grid;gap:8px;border-top:1px solid var(--sand);padding-top:8px">
    <small class="muted">${dots(`${L('job')} ${esc(b.job.no)}`, fmtDay(b.job.date), Object.keys(kg).length ? `${L('karigars')}: ${esc(Object.keys(kg).join(', '))}` : '')}</small>
    ${colours}${lotStripHtml(b)}
    ${rows ? `<div style="overflow-x:auto"><table style="border-collapse:separate;border-spacing:10px 4px;margin-left:-10px"><tr><th>${L('stage')}</th><th></th><th class="n">${L('given')}</th><th class="n">${L('back')}</th><th class="n">${L('out')}</th><th class="n">${L('toGive')}</th></tr>${rows}</table></div>` : ''}
    ${flags.length ? `<div style="background:var(--red-soft);border-radius:8px;padding:8px"><b>${L('flags')}</b>${flags.map((f) => `<div><small>${esc(f.msg)}</small></div>`).join('')}</div>` : ''}
    <small class="muted">${L('readOnly')}</small>
    <button class="big noprint" data-jp="${esc(b.job.no)}">${L('print')}</button></div>`;
}

/** the job card PAGE (27 Dec 2026: PO to sold, jc_page.js) with what the old card also showed: the lot strip, the PO lot of each colour, the red flags */
export function jobPageHtml(b, o = {}) {
  const lotNote = b.cols.filter((c) => c.poLot && c.poLot !== c.lot).map((c) => `<small class="muted">${esc(fmtName(c.name))}: ${L('poLot')} ${fmtNum(c.poLot)}</small>`).join(' ');
  const fl = (b.res.flags || []).filter((f) => PROB.includes(f.t) || f.t === 'closed');
  const flags = fl.length ? `<div style="background:var(--red-soft);border-radius:8px;padding:8px"><b>${L('flags')}</b>${fl.map((f) => `<div><small>${esc(f.msg)}</small></div>`).join('')}</div>` : '';
  return jcPageHtml(b, { ...o, strip: lotStripHtml(b), lotNote, flags });
}
/** print / PDF of one job card (shared paper: Ruh logo on top) */
export function printJob(b, today = new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10)) {
  // 27 Dec 2026: the paper is the same page as the screen (PO to sold), under the lot's full number
  const nm = jcNames(b);
  printPaper(`${L('job')} ${nm.full}`, `<style>${JP_CSS}</style>` + jobPageHtml(b, { today, print: true }), `Ruh ${nm.full.replace(/\//g, '-')} job card`);
}

/** Today's slips (rulebook: Manager+, evening check): every ISS / RCV of the day, one card per slip number, never a rate.
 *  A wrong line is fixed through its job card (Cancel → request to the Super Admin). */
export function todayHtml(bundles, day, check, entries) {
  const by = {};
  bundles.forEach((b) => { const col = {}, part = {}; b.cols.forEach((c) => { col[c.id] = c.name; }); b.lines.forEach((l) => { part[l.id] = l; });
    b.moves.filter((m) => m.date === day && m.q0 > 0).forEach((m) => {
      const k = m.doc || m.id, g = (by[k] = by[k] || { doc: k, type: m.type, stage: m.stage, k: m.k, slip: [m.stype, m.slip].filter(Boolean).join(' '), lines: [] });
      g.lines.push({ job: b.job.no, design: b.job.design, colour: col[m.cid] || '', part: m.lid ? (part[m.lid] || {}).part || '' : '', qty: m.qty, uom: m.lid ? (part[m.lid] || {}).uom || 'PCS' : 'PCS', cancelled: m.status === 'Cancelled' }); }); });
  const list = Object.values(by).sort((a, c) => String(c.doc).localeCompare(String(a.doc)));
  if (!list.length) return `<p>${L('noSlips')}</p>`;
  return list.map((g) => listCard({
    title: `<span class="lc-t"><b>${esc(g.doc)}</b> · ${esc(g.type === 'R' ? L('back') : L('given'))}</span>`,
    main: check ? check(g.doc, (g.lines[0] || {}).job || '') : '',
    sub: dots(esc(stageName(g.stage)), esc(fmtName(g.k)), esc(g.slip)),
    extra: g.lines.map((l) => `<div style="border-top:1px solid var(--sand);padding:6px 0;${l.cancelled ? 'opacity:.55;text-decoration:line-through' : ''}">
      <button class="jz" data-j="${esc(l.job)}" data-go="job" style="all:unset;cursor:pointer"><b>${esc(String(l.job).split('/').pop())}</b> · ${esc(l.design)}</button>
      · ${esc(fmtName(l.colour))}${l.part ? ' · ' + esc(fmtName(l.part)) : ''} · <b>${esc(fmtQty(l.qty, l.uom))}</b></div>`).join('') + (entries ? entries(g.doc) : '') })).join('');
}

/** Lot vs PO (rulebook b Jobs, Manager+): every colour lot that came from a PO — PO lot, actual lot, difference and the reason */
export function lotVsPoHtml(bundles, q) {
  const rows = [];
  bundles.forEach((b) => b.cols.forEach((c) => { if (!(c.poLot > 0)) return;
    if (q && !String(b.job.no).toLowerCase().includes(q) && !String(b.job.design).toLowerCase().includes(q)) return;
    rows.push({ no: b.job.no, design: b.job.design, date: b.job.date, colour: c.name, po: c.poLot, lot: c.lot, why: c.why }); }));
  rows.sort((a, c) => Math.abs(c.lot - c.po) - Math.abs(a.lot - a.po) || String(c.date).localeCompare(String(a.date)));
  if (!rows.length) return `<p>${L(q ? 'none' : 'noPo')}</p>`;
  return `<div style="overflow-x:auto"><table style="border-collapse:separate;border-spacing:10px 4px;margin-left:-10px"><tr><th>${L('job')}</th><th>${L('design')}</th><th></th><th class="n">${L('poLot')}</th><th class="n">${L('lot')}</th><th class="n">±</th><th></th></tr>
    ${rows.map((r) => { const d = r.lot - r.po; return `<tr><td>${esc(String(r.no).split('/').pop())}</td><td>${esc(r.design)}</td><td>${esc(fmtName(r.colour))}</td>
      <td class="n">${fmtNum(r.po)}</td><td class="n">${fmtNum(r.lot)}</td><td class="n" style="${d ? 'color:var(--red)' : ''}">${d ? (d > 0 ? '+' : '') + fmtNum(d) : '–'}</td>
      <td><small class="muted">${esc(r.why || '')}</small></td></tr>`; }).join('')}</table></div>`;
}

/** Job card: one strip for the lot (rulebook b): every stage of the lot with a dot — green done, yellow now, red late (lot late
 *  and still at this stage), grey not started — the karigars who have goods there, and the Stitch size split from the receive slips. */
export function lotStripHtml(b) {
  const U = b.res.units, st = {};
  (b.res.order || []).forEach((k) => { const u = U[k]; if (!u || u.closed) return;
    const s = (st[u.stage] = st[u.stage] || { I: 0, done: true, pend: 0, kg: {} });
    s.I += u.I || 0; if (!u.done) s.done = false; s.pend += u.pend || 0;
    Object.keys(u.K || {}).forEach((n) => { const p = Math.max(0, Number(u.K[n].P) || 0); if (p > 0) s.kg[fmtName(n)] = 1; }); });
  const stages = (b.job.stages && b.job.stages.length ? b.job.stages : Object.keys(st)).filter((x) => st[x]);
  const late = (b.res.late || 0) > 0;
  const dot = (s) => !s.I ? '#DCD9CA' : s.done ? 'var(--green)' : late ? 'var(--red)' : 'var(--gold)';
  const sizes = {}; b.moves.filter((m) => m.type === 'R' && m.sizes && m.status !== 'Cancelled').forEach((m) => String(m.sizes).split(',').forEach((x) => {
    const [z, n] = x.split(':').map((y) => y.trim()); if (z && Number(n)) sizes[z] = (sizes[z] || 0) + Number(n); }));
  const SZ = ['M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'], zs = Object.keys(sizes).sort((a, c) => (SZ.indexOf(a) + 1 || 99) - (SZ.indexOf(c) + 1 || 99));
  return `<div class="strip" style="display:flex;flex-wrap:wrap;gap:4px 10px;margin:6px 0">${stages.map((x) => { const s = st[x];
    return `<span style="white-space:nowrap"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${dot(s)};margin-right:4px"></i>${esc(fmtName(x))}${!s.done && Object.keys(s.kg).length ? ` <small class="muted">(${esc(Object.keys(s.kg).join(', '))})</small>` : ''}</span>`; }).join('')}
    ${b.res.status === 'Completed' ? `<span><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--green);margin-right:4px"></i>${esc(L('stock'))}</span>` : ''}</div>
    ${zs.length ? `<small class="muted">${esc(L('sizes'))}: ${zs.map((z) => `${z} ${fmtNum(sizes[z])}`).join(' · ')}</small>` : ''}`;
}

/** Activity (Super Admin): the newest changes in Production — Google Activity Log rows + server changes (rulebook "Activity Log") */
// T1 02:35: plain words, never table names ("Ankit archived slip RCV/26-27/0012 · Musaraf · 24 pcs")
const ACTW = {
  en: { INSERT: 'saved', UPDATE: 'changed', ARCHIVE: 'archived', RESTORE: 'restored', entry: 'entry',
    t: { movements: 'slip', samples: 'sample', job_cards: 'job card', job_colours: 'job card', job_parts: 'job card', quality_holds: 'quality case', qc_checks: 'QC check', team_log: 'My day', fabric_per_piece: 'fabric per piece', opening_balances: 'opening balance' } },
  hi: { INSERT: 'ने सेव किया', UPDATE: 'ने बदला', ARCHIVE: 'ने आर्काइव किया', RESTORE: 'ने वापस लाया', entry: 'एंट्री',
    t: { movements: 'स्लिप', samples: 'सैंपल', job_cards: 'जॉब कार्ड', job_colours: 'जॉब कार्ड', job_parts: 'जॉब कार्ड', quality_holds: 'क्वालिटी केस', qc_checks: 'QC जाँच', team_log: 'मेरा दिन', fabric_per_piece: 'कपड़ा प्रति पीस', opening_balances: 'ओपनिंग बैलेंस' } },
  bn: { INSERT: 'সেভ করেছেন', UPDATE: 'বদলেছেন', ARCHIVE: 'আর্কাইভ করেছেন', RESTORE: 'ফিরিয়ে এনেছেন', entry: 'এন্ট্রি',
    t: { movements: 'স্লিপ', samples: 'স্যাম্পল', job_cards: 'জব কার্ড', job_colours: 'জব কার্ড', job_parts: 'জব কার্ড', quality_holds: 'কোয়ালিটি কেস', qc_checks: 'QC যাচাই', team_log: 'আমার দিন', fabric_per_piece: 'কাপড় প্রতি পিস', opening_balances: 'ওপেনিং ব্যালেন্স' } },
};
/** look(table, ref) → { doc, text } from the data on the phone (slip number, karigar, qty), or null */
export function activityHtml(rows, look) {
  if (rows === null) return '<p>…</p>';
  if (!rows || rows.err) return `<p>${L('noAct')}</p>`;
  if (!rows.length) return `<p>${L('none')}</p>`;
  const A = pick(ACTW);
  const tm = (v) => { const ms = Date.parse(v); if (!isFinite(ms)) return String(v || '');   // audit #15: an empty or odd time never breaks the list
    const d = new Date(ms + 5.5 * 3600e3).toISOString(); return `${fmtDay(d.slice(0, 10))} ${d.slice(11, 16)}`; };
  return rows.map((a) => {
    if (!a.table) return listCard({ title: `<span class="lc-t"><b>${esc(fmtName(a.who || ''))}</b> · ${esc(a.action || '')}</span>`,
      sub: dots(esc(tm(a.at)), esc(a.ref || ''), esc(a.detail || '')) });
    const tb = String(a.table).replace(/^[a-z_]+\./, ''), info = (look && look(tb, a.ref)) || {};
    const what = (A('t') || {})[tb] || A('entry'), verb = A(String(a.action || '').toUpperCase()) || String(a.action || '').toLowerCase();
    const no = info.doc || (a.ref && !/^(M|SM|C|L)[0-9A-F]{10,}$/i.test(a.ref) ? a.ref : '');
    return listCard({ title: `<span class="lc-t"><b>${esc(fmtName(a.who || ''))}</b> ${esc(verb)} ${esc(what)}${no ? ' <b>' + esc(no) + '</b>' : ''}</span>`,
      sub: dots(esc(tm(a.at)), esc(info.text || ''), esc(a.detail || '')) }); }).join('');
}
