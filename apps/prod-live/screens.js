// Production app (step 5a) — screen 1: Due list (who has what, oldest first). Read only for now.
// Opens from saved data at once, then loads the server copy; every 20 s it asks "anything changed?" and redraws only then.
// Every number comes from the live engine (engine.js), so it is the same as the live app.
import { computeAll, dueList, monthlyOutput } from './data.js';
import { rpc } from '../../shared/auth.js';
import { PROD_MODE, showTest } from '../../shared/config.js';
import { lang, pick } from '../../shared/words.js';
import { openSlip } from './slip_screen.js';
import { karigarCards } from './sheets.js';
import { qualityList, qualityHtml, bindQuality } from './quality.js';
import { entriesHtml, requestsHtml, bindCancel } from './cancel.js';
import { closeHtml, bindClose } from './close.js';
import { setTitle } from '../../shared/title.js';
import { fmtDay, fmtMonth, fmtNum, fmtQty, unitText, fmtName, plural } from '../../shared/format.js';
import { topBar, wireMenus, statusChip, dots } from '../../shared/clean.js';
import { dupsHtml, loadDups, wireDups, dupCount } from '../../shared/dups.js';
import { lightbox } from '../../shared/photo.js';
import { jobSummary, jobsHtml, jobCardHtml, printJob, todayHtml, lotVsPoHtml, lotStripHtml, activityHtml } from './jobs.js';
import { qcHtml, bindQc, loadQc, qcFormOpen } from './qc.js';
import { fabricHtml, bindFabric, loadFabric, fabricFormOpen } from './fabric.js';
import { pickNames } from './sheets.js';
import { teamHtml, bindTeam, loadTeam, teamFormOpen, slipCheckHtml, lateOf } from './team.js';
// design photos (PO, Photo Upload and Drive photos; key DESIGN or DESIGN|COLOUR) — shown small, tap = big
let PH = {}; try { PH = JSON.parse(localStorage.getItem('ruh.prod.ph') || '{}') || {}; } catch { PH = {}; }
const phOf = (d, c) => { const k = String(d || '').toUpperCase(); return PH[k + '|' + String(c || '').toUpperCase()] || PH[k] || (Object.keys(PH).find((x) => x.startsWith(k + '|')) ? PH[Object.keys(PH).find((x) => x.startsWith(k + '|'))] : ''); };
const phImg = (d, c, w = 40) => { const u = phOf(d, c); return u ? `<img class="pz" loading="lazy" src="${esc(u)}" alt="" onerror="this.remove()" style="width:${w}px;height:${Math.round(w * 4 / 3)}px;object-fit:cover;border-radius:6px;vertical-align:middle;margin-right:6px">` : ''; };

const W = {
  en: { qcChk: 'QC check', today: "Today's slips", lvp: 'Lot vs PO', more: 'More', fab: 'Fabric', day: 'My day', act: 'Activity', kGive: 'Give', kBack: 'Receive', jobs: 'Jobs', made: 'Made each month (pcs)', reqs: 'Requests', quality: 'Quality', kg: { due: 'Due', complete: 'All given ✓', lot1: 'lot with him', lots: 'lots with him', pcs: 'pcs', fab: 'fabric with him', avg: 'avg days', on: 'on time', rej: 'rejected', rank: 'rank', of: 'of', done: 'done', stage: 'Stage', from: 'since' }, slip: 'Give / Receive', designs: 'Designs', lotOpen1: 'open lot', lotsOpen: 'open lots', lotPcs: 'lot', withK: 'with karigars', status: { Open: 'Open', 'In Progress': 'In progress', Completed: 'Done', 'Force Closed': 'Force closed', Cancelled: 'Cancelled' },  title: 'Production', due: 'Due list', karigars: 'Karigars', inHand: 'in hand', late: 'late', days: 'days', given: 'Given', back: 'Received',
    since: 'Given on', dueBack: 'Receive by', search: 'Search name or design', none: 'Nothing pending.', all: 'All', lateOnly: 'Late only',
    job: 'Job', loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Production. Ask Ankit.', home: 'Home', dups: 'Duplicates', lines: 'lots', line1: 'lot' },
  hi: { qcChk: 'QC जाँच', today: 'आज की स्लिप', lvp: 'लॉट बनाम PO', more: 'और', fab: 'कपड़ा', day: 'मेरा दिन', act: 'गतिविधि', kGive: 'देना', kBack: 'प्राप्त करें', jobs: 'जॉब', made: 'हर महीने बने (पीस)', reqs: 'अनुरोध', quality: 'क्वालिटी', kg: { due: 'बाकी', complete: 'सब दिया ✓', lots: 'लॉट उसके पास', pcs: 'पीस', fab: 'उसके पास कपड़ा', avg: 'औसत दिन', on: 'समय पर', rej: 'रिजेक्ट', rank: 'रैंक', of: 'में से', done: 'पूरे', stage: 'स्टेज', from: 'से' }, slip: 'देना / प्राप्त करें', designs: 'डिज़ाइन', lotOpen1: 'खुला लॉट', lotsOpen: 'खुले लॉट', lotPcs: 'लॉट', withK: 'कारीगरों के पास', status: { Open: 'खुला', 'In Progress': 'चालू', Completed: 'पूरा', 'Force Closed': 'ज़बरदस्ती बंद', Cancelled: 'रद्द' },  title: 'प्रोडक्शन', due: 'बाकी सूची', karigars: 'कारीगर', inHand: 'हाथ में', late: 'देर', days: 'दिन', given: 'दिया', back: 'प्राप्त हुआ',
    since: 'दिया', dueBack: 'प्राप्ति की तारीख', search: 'नाम या डिज़ाइन खोजें', none: 'कुछ बाकी नहीं।', all: 'सब', lateOnly: 'सिर्फ़ देर वाले',
    job: 'जॉब', loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास प्रोडक्शन नहीं है। अंकित से पूछें।', home: 'होम', dups: 'दोहरी एंट्री', lines: 'लॉट', line1: 'लॉट' },
  bn: { qcChk: 'QC যাচাই', today: 'আজকের স্লিপ', lvp: 'লট বনাম PO', more: 'আরও', fab: 'কাপড়', day: 'আমার দিন', act: 'কার্যকলাপ', kGive: 'দেওয়া', kBack: 'গ্রহণ', jobs: 'জব', made: 'প্রতি মাসে তৈরি (পিস)', reqs: 'অনুরোধ', quality: 'কোয়ালিটি', kg: { due: 'বাকি', complete: 'সব দেওয়া ✓', lots: 'লট তার কাছে', pcs: 'পিস', fab: 'তার কাছে কাপড়', avg: 'গড় দিন', on: 'সময়ে', rej: 'বাতিল', rank: 'র‍্যাংক', of: 'এর মধ্যে', done: 'শেষ', stage: 'স্টেজ', from: 'থেকে' }, slip: 'দেওয়া / গ্রহণ', designs: 'ডিজাইন', lotOpen1: 'খোলা লট', lotsOpen: 'খোলা লট', lotPcs: 'লট', withK: 'কারিগরদের কাছে', status: { Open: 'খোলা', 'In Progress': 'চলছে', Completed: 'শেষ', 'Force Closed': 'জোর করে বন্ধ', Cancelled: 'বাতিল' },  title: 'প্রোডাকশন', due: 'বাকি তালিকা', karigars: 'কারিগর', inHand: 'হাতে', late: 'দেরি', days: 'দিন', given: 'দেওয়া', back: 'গ্রহণ হয়েছে',
    since: 'দেওয়া হয়েছে', dueBack: 'গ্রহণের তারিখ', search: 'নাম বা ডিজাইন খুঁজুন', none: 'কিছু বাকি নেই।', all: 'সব', lateOnly: 'শুধু দেরি',
    job: 'জব', loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার প্রোডাকশন নেই। অঙ্কিতকে জিজ্ঞেস করুন।', home: 'হোম', dups: 'দুবার এন্ট্রি', lines: 'লট', line1: 'লট' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const dm = (d) => fmtDay(d);
const qty = (n, u) => esc(fmtQty(n, u));

let state = { d: null, ver: '', q: '', late: false, open: '', msg: '', tab: 'due', jf: { filter: 'run', sort: 'new', more: 60 } }, timer = null, root = null, onHome = null, me = null;

let memo = { d: null, all: null };
// T1 02:25: a TEST login on LIVE Production sees real + its TEST lots (TEST-9001 …); the server keeps its saves TEST (production.real_on)
const testLogin = () => /^test/i.test(String((me && (me.username || me.name)) || ''));
// Super Admin on LIVE: "TEST lots" chip shows the TEST-JC lots next to the real ones (saves on a TEST- lot stay TEST on the server)
const tlOn = () => LS.get('ruh.prod.tl') === '1';
const overlay = () => showTest(PROD_MODE) || testLogin() || (tlOn() && (!state.d || state.d.level === 'Super Admin'));
/** Activity (T1 02:35): slip number, karigar and qty of a movement / sample the phone already has */
function actLook(tb, ref) {
  if (!state.d || !ref) return null;
  if (!actLook.m || actLook.v !== state.ver) { actLook.m = {}; actLook.v = state.ver;
    bundles().forEach((b) => { const uom = {}; b.lines.forEach((l) => { uom[l.id] = l.uom; });
      b.moves.forEach((m) => { actLook.m[m.id] = { doc: m.doc, text: [fmtName(m.k), m.qty > 0 ? fmtQty(m.qty, (m.lid && uom[m.lid]) || 'PCS') : '', b.job.no].filter(Boolean).join(' · ') }; }); }); }
  return actLook.m[ref] || null;
}
const isSA = () => !!(state.d && state.d.level === 'Super Admin');
const MORE = ['day', 'fab', 'qcc', 'tdy', 'lvp', 'qc', 'dup', 'act'];
let ACT = null;   // Activity rows, read only when the Super Admin opens the tab   // rulebook: extra tabs under "More ▾"
const isMgr = () => !!(state.d && ['Manager', 'Admin', 'Super Admin'].includes(state.d.level));
let qmemo = { d: null, n: 0 };
const qcCount = () => { if (qmemo.d !== state.d) qmemo = { d: state.d, n: qualityList(state.d).length + ((state.d && state.d.reqs) || []).length }; return qmemo.n; };
const bundleOf = (no) => bundles().find((b) => b.job.no === no);
let kmemo = { d: null, out: null };
const kards = () => { if (kmemo.d !== state.d) kmemo = { d: state.d, out: state.d ? karigarCards(state.d, todayIST()) : { list: [] } }; return kmemo.out; };
let jmemo = { d: null, list: [] };
const jobList = () => { if (jmemo.d !== state.d) jmemo = { d: state.d, list: bundles().map(jobSummary) }; return jmemo.list; };
function jobsTab(q) {
  return jobsHtml(jobList(), { ...state.jf, q, open: state.open.startsWith('J|') ? state.open.slice(2) : '',
    view: (no) => { const b = bundleOf(no); return b ? jobCardHtml(b) + entriesHtml(b, isSA()) + closeHtml(b, isSA(), state.d.level !== 'Viewer', isMgr()) : ''; } }, (d) => phImg(d, '', 36));
}
const bundles = () => { if (memo.d !== state.d) memo = { d: state.d, all: state.d ? computeAll(state.d, todayIST()) : [] }; return memo.all; };
function build() {
  if (!state.d) return [];
  return dueList(bundles(), todayIST());
}
/** Design tab (live designView): one card per design — its open lots (status, lot pcs per colour, days late) and what is with karigars */
function designCards(q) {
  const due = build(), by = {};
  bundles().forEach((b) => {
    // closed lots (force closed / cancelled) show greyed at the end so they can be reopened; a design with only closed lots shows when searched
    const shut = ['Force Closed', 'Cancelled'].includes(b.res.status);
    const g = (by[b.job.design] = by[b.job.design] || { design: b.job.design, lots: [], late: 0, hand: {}, open: 0 });
    const pcs = b.cols.reduce((a, c) => a + (c.lot || 0), 0);
    g.lots.push({ no: b.job.no, date: b.job.date, status: b.res.status, late: shut ? 0 : b.res.late || 0, pcs, shut, cols: b.cols.map((c) => `${c.name} ${c.lot || 0}`).join(', ') });
    if (!shut) g.open++;
    if (b.res.late && !shut) g.late++;
  });
  due.forEach((r) => { const g = by[r.design]; if (g) g.hand[r.uom] = (g.hand[r.uom] || 0) + r.pending; });
  Object.values(by).forEach((g) => g.lots.sort((a, c) => a.shut - c.shut));
  return Object.values(by).filter((g) => (q ? String(g.design).toLowerCase().includes(q) : g.open > 0))
    .sort((a, b) => b.late - a.late || String(a.design).localeCompare(String(b.design), undefined, { numeric: true }));
}
function draw() {
  if (!root) return;
  setTitle('Production', { due: 'Due list', des: 'Designs', kar: 'Karigars', job: 'Jobs', qcc: 'QC check', tdy: "Today's slips", lvp: 'Lot vs PO', fab: 'Fabric', day: 'My day', act: 'Activity', qc: 'Quality', dup: 'Possible duplicates' }[state.tab]);
  // Common Points §7 (27 Nov 23:15): a refresh never disturbs what a person is typing
  const f = document.activeElement && document.activeElement.id === 'pq' ? document.activeElement.selectionStart : null;
  const rows = build(), q = state.q.trim().toLowerCase();
  const shown = rows.filter((r) => (!state.late || r.late) && (!q || r.karigar.toLowerCase().includes(q) || String(r.design).toLowerCase().includes(q)));
  const by = {};
  shown.forEach((r) => { (by[r.karigar] = by[r.karigar] || { name: r.karigar, rows: [], late: 0, pcs: {} }).rows.push(r);
    const g = by[r.karigar]; if (r.late) g.late++; g.pcs[r.uom] = (g.pcs[r.uom] || 0) + r.pending; });
  const groups = Object.values(by).sort((a, b) => b.late - a.late || b.rows.length - a.rows.length);
  root.innerHTML = `${topBar({ title: L('title'), me: (me && me.name) || '', live: !state.off, homeId: 'ph', bell: isSA() ? 'data-bell="qc"' : '', n: isSA() ? qcCount() : 0 })}${overlay() && !showTest(PROD_MODE) ? `<div class="testband" data-tl>${esc(({ hi: 'TEST लॉट दिख रहे हैं · TEST लॉट की एंट्री TEST रहती है', bn: 'TEST লট দেখানো হচ্ছে · TEST লটের এন্ট্রি TEST থাকে' })[document.documentElement.lang] || 'TEST lots shown · entries on TEST lots stay TEST')}</div>` : ''}
    <main style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">
      
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      <div class="bar"><button class="chip ${state.tab === 'due' ? 'on' : ''}" data-tab="due">${L('due')}</button>
        <button class="chip ${state.tab === 'des' ? 'on' : ''}" data-tab="des">${L('designs')}</button>
        <button class="chip ${state.tab === 'kar' ? 'on' : ''}" data-tab="kar">${L('karigars')}</button>
        <button class="chip ${state.tab === 'job' ? 'on' : ''}" data-tab="job">${L('jobs')}</button>
        <button class="chip ${MORE.includes(state.tab) ? 'on' : ''}" data-more="1">${L('more')} ${state.more || MORE.includes(state.tab) ? '▴' : '▾'}</button></div>
      ${state.more || MORE.includes(state.tab) ? `<div class="bar"><button class="chip ${state.tab === 'day' ? 'on' : ''}" data-tab="day">${L('day')}</button>
        <button class="chip ${state.tab === 'fab' ? 'on' : ''}" data-tab="fab">${L('fab')}</button>
        <button class="chip ${state.tab === 'qcc' ? 'on' : ''}" data-tab="qcc">${L('qcChk')}</button>
        ${isMgr() ? `<button class="chip ${state.tab === 'tdy' ? 'on' : ''}" data-tab="tdy">${L('today')}</button>
        <button class="chip ${state.tab === 'lvp' ? 'on' : ''}" data-tab="lvp">${L('lvp')}</button>` : ''}
        ${isSA() ? `<button class="chip ${state.tab === 'qc' ? 'on' : ''}" data-tab="qc">${L('quality')}${qcCount() ? ' · ' + qcCount() : ''}</button>
        <button class="chip ${state.tab === 'dup' ? 'on' : ''}" data-tab="dup">${L('dups')}${dupCount() ? ' · ' + dupCount() : ''}</button>
        <button class="chip ${state.tab === 'act' ? 'on' : ''}" data-tab="act">${L('act')}</button>
        ${PROD_MODE === 'live' ? `<button class="chip ${tlOn() ? 'on' : ''}" data-tlsw="1">TEST ${tlOn() ? '✓' : ''}</button>` : ''}` : ''}</div>` : ''}
      <div class="bar"><input id="pq" style="flex:1 1 220px;width:auto" placeholder="${L('search')}" value="${esc(state.q)}">
        ${state.d && state.d.level !== 'Viewer' ? `<button id="pg" class="btn-main">${L('slip')}</button>` : ''}</div>
      ${['qc', 'job', 'qcc', 'tdy', 'lvp', 'fab', 'day', 'act'].includes(state.tab) ? '' : `<div class="langs" style="justify-content:flex-start"><button class="chip ${state.late ? '' : 'on'}" data-l="0">${L('all')}</button>
        <button class="chip ${state.late ? 'on' : ''}" data-l="1">${L('lateOnly')}</button></div>`}
      ${state.tab === 'dup' ? dupsHtml() : state.tab === 'qc' && state.d ? (((state.d.reqs || []).length ? `<b>${L('reqs')}</b>` + requestsHtml(state.d, true) + `<b>${L('quality')}</b>` : '') + qualityHtml(state.d, q)) : state.tab === 'kar' && state.d ? karigarHtml(q) : state.tab === 'job' && state.d ? jobsTab(q) : state.tab === 'act' && state.d && isSA() ? activityHtml(ACT, actLook) : state.tab === 'day' && state.d ? teamHtml(kards(), jobList().filter((j) => j.status === 'Open' || j.status === 'In Progress'), (d) => phImg(d, '', 32)) : state.tab === 'tdy' && state.d && isMgr() ? todayHtml(bundles(), todayIST(), slipCheckHtml) : state.tab === 'lvp' && state.d && isMgr() ? lotVsPoHtml(bundles(), q) : state.tab === 'fab' && state.d ? fabricHtml(bundles(), pickNames(state.d), q) : state.tab === 'qcc' && state.d ? qcHtml(bundles(), isSA(), (d) => phImg(d, '', 36)) : state.tab === 'des' && state.d ? designHtml(q) : !state.d ? `<p>${L('loading')}</p>` : groups.length ? groups.map((g) => `
        <div class="lc"><div class="lc-1"><button class="kr lc-t" data-k="${esc(g.name)}"><b>${esc(fmtName(g.name))}</b></button>
          ${g.late ? statusChip(`${g.late} ${L('late')}`, 'red') : ''}</div>
          <div class="lc-2">${dots(plural(g.rows.length, L('line1'), L('lines')), Object.keys(g.pcs).map((u) => qty(g.pcs[u], u)).join(' · '))}</div>
          ${state.open === g.name ? g.rows.map((r) => `<div style="border-top:1px solid var(--sand);padding:8px 0;${r.late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}">
            ${phImg(r.design, r.colour, 32)}<b>${esc(r.design)}</b> · ${esc(fmtName(r.colour))}${r.part ? ' · ' + esc(fmtName(r.part)) : ''} · ${esc(fmtName(r.stage))}<br>
            <b>${qty(r.pending, r.uom)}</b> ${L('inHand')} <span class="label">(${L('given')} ${qty(r.given, r.uom)} · ${L('back')} ${qty(r.back, r.uom)})</span><br>
            <small class="muted">${L('job')} ${esc(r.job)} · ${L('since')} ${dm(r.since)} · ${r.days} ${L('days')}${r.dueBack ? ' · ' + L('dueBack') + ' ' + dm(r.dueBack) : ''}</small></div>`).join('') : ''}
        </div>`).join('') : `<p>${L('none')}</p>`}
    </main>`;
  const qi = root.querySelector('#pq');
  if (f !== null) { qi.focus(); qi.setSelectionRange(f, f); }
  qi.oninput = () => { state.q = qi.value; draw(); };
  root.querySelectorAll('[data-tlsw]').forEach((b) => b.onclick = () => { LS.set('ruh.prod.tl', tlOn() ? '0' : '1'); LS.set('ruh.prod', 'null'); state.d = null; state.ver = ''; draw(); load(); });   // T1 02:57: load() draws when the data comes (load(true) never drew)
  root.querySelectorAll('[data-more]').forEach((b) => b.onclick = () => { state.more = !(state.more || MORE.includes(state.tab)); if (!state.more && MORE.includes(state.tab)) state.tab = 'due'; draw(); });
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { if (!MORE.includes(b.dataset.tab)) state.more = false; if (b.dataset.tab !== state.tab) state.q = '';   // T1: a search never follows to another tab
 state.tab = b.dataset.tab; state.open = ''; draw(); if (state.tab === 'dup') loadDups('Production', draw); if (state.tab === 'qcc') loadQc(draw); if (state.tab === 'fab') loadFabric(draw); if (state.tab === 'day' || state.tab === 'tdy') loadTeam(draw);
    if (state.tab === 'act') { ACT = null; rpc('ruh_prod_activity', { p_q: '', p_sync: false, p_limit: 200 }).then((r) => { ACT = Array.isArray(r) ? r : { err: true }; draw(); }).catch(() => { ACT = { err: true }; draw(); }); } });
  if (state.tab === 'day' || state.tab === 'tdy') bindTeam(root, draw, () => lateOf(kards()));
  if (state.tab === 'fab') bindFabric(root, draw);
  if (state.tab === 'qcc') bindQc(root, draw, bundles);
  if (state.tab === 'dup') wireDups(root, draw);
  root.querySelectorAll('.kz').forEach((b) => b.onclick = () => { state.open = state.open === 'K|' + b.dataset.k ? '' : 'K|' + b.dataset.k; draw(); });
  root.querySelectorAll('img.pz').forEach((i) => i.onclick = (e) => { e.stopPropagation(); lightbox(i.src.replace(/=w\d+$/, '=w1200')); });
  root.querySelectorAll('.dz').forEach((b) => b.onclick = () => { state.open = state.open === 'D|' + b.dataset.d ? '' : 'D|' + b.dataset.d; draw(); });
  root.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { state.late = b.dataset.l === '1'; draw(); });
  root.querySelectorAll('.kr').forEach((b) => b.onclick = () => { state.open = state.open === b.dataset.k ? '' : b.dataset.k; draw(); });
  if (state.tab === 'qc') bindQuality(root, draw, () => load());
  if (state.tab === 'qc' || state.tab === 'des' || state.tab === 'job') bindCancel(root, draw, () => load());
  if (state.tab === 'des' || state.tab === 'job') bindClose(root, draw, () => load());
  root.querySelectorAll('.jz').forEach((b) => b.onclick = () => { if (b.dataset.go === 'job') { state.tab = 'job'; state.jf = { ...state.jf, filter: 'all' }; state.open = 'J|' + b.dataset.j; draw(); return; }
    state.open = state.open === 'J|' + b.dataset.j ? '' : 'J|' + b.dataset.j; draw(); });
  root.querySelectorAll('[data-jf]').forEach((b) => b.onclick = () => { state.jf = { ...state.jf, filter: b.dataset.jf, more: 60 }; state.open = ''; draw(); });
  const jso = root.querySelector('#jso'); if (jso) jso.onchange = () => { state.jf = { ...state.jf, sort: jso.value }; draw(); };
  const jm = root.querySelector('#jmore'); if (jm) jm.onclick = () => { state.jf = { ...state.jf, more: (state.jf.more || 60) + 60 }; draw(); };
  root.querySelectorAll('[data-jp]').forEach((b) => b.onclick = () => { const x = bundleOf(b.dataset.jp); if (x) printJob(x); });
  root.querySelector('#ph').onclick = () => { stop(); onHome && onHome(); };
  wireMenus(root, draw);
  root.querySelectorAll('[data-bell]').forEach((b) => b.onclick = () => { state.tab = b.dataset.bell; state.open = ''; draw(); });
  root.querySelectorAll('.kgo').forEach((b) => b.onclick = () => { stop(); openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true), { type: b.dataset.kt, karigar: b.dataset.kn }); });
  const pg = root.querySelector('#pg');
  if (pg) pg.onclick = () => { stop(); openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true)); };
}
/** Give / Receive shortcuts on a karigar card (the slip opens with this karigar picked) */
const kgButtons = (n) => state.d && state.d.level !== 'Viewer' ? `<div class="row2" style="margin:6px 0"><button class="kgo" data-kt="I" data-kn="${esc(n)}">${L('kGive')}</button><button class="kgo" data-kt="R" data-kn="${esc(n)}">${L('kBack')}</button></div>` : '';
/** Karigar tab (live karigarView / kgBuild_, run word for word on the phone): busiest first, late lots in red, open a card for his lots and stages */
function karigarHtml(q) {
  const K = L('kg'), out = kards(), u = (o) => { const p = {}; Object.keys(o || {}).forEach((x) => { const k = x === 'SETS' ? 'PCS' : x; p[k] = (p[k] || 0) + o[x]; }); return Object.keys(p).map((x) => qty(p[x], x)).join(' · '); };
  const list = out.list.filter((k) => (!state.late || k.late) && (!q || k.n.toLowerCase().includes(q) || k.lots.some((x) => String(x.d).toLowerCase().includes(q))));
  if (!list.length) return `<p>${L('none')}</p>`;
  return list.map((k) => `<div class="lc"><div class="lc-1"><button class="kz lc-t" data-k="${esc(k.n)}"><b>${esc(fmtName(k.n))}</b></button>
      ${k.late ? statusChip(`${k.late} ${L('late')}`, 'red') : ''}</div>
      <div class="lc-2">${dots(plural(k.inHand, K.lot1 || K.lots, K.lots), k.pcs ? fmtQty(k.pcs, 'pcs') : '', Object.keys(k.fab).length ? u(k.fab) : '',
        k.avg !== null ? k.avg + ' ' + K.avg : '', k.on !== null ? k.on + '% ' + K.on : '', (Number(k.rejPct) || 0) + '% ' + K.rej)}</div>
    ${state.open === 'K|' + k.n ? kgButtons(k.n) + k.lots.map((x) => `<div style="border-top:1px solid var(--sand);padding:8px 0;${x.late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}">
        ${phImg(x.d, '', 32)}<b>${esc(x.d)}</b> · ${esc(fmtName(x.stage))} · <b>${u(x.out)}</b> ${L('inHand')}${x.due === 0 ? ' ' + statusChip(K.complete, 'green') : x.due ? ' ' + statusChip(`${K.due} ${fmtQty(x.due, 'PCS')}`, 'amber') : ''}<br>
        <small>${L('job')} ${esc(x.job)} · ${K.from} ${dm(x.from)} · ${x.days} ${L('days')}${x.cols && x.cols.some((c) => c.out || c.due) ? ' · ' + x.cols.filter((c) => c.out || c.due).map((c) => esc(fmtName(c.c)) + ' ' + c.out + '/' + c.lot + (c.due ? ` (${K.due} ${c.due})` : '')).join(', ') : ''}</small></div>`).join('')
      + (Object.keys(k.st).length ? `<div style="border-top:1px solid var(--sand);padding:8px 0"><small>${Object.keys(k.st).filter((s) => k.st[s].done).map((s) => { const S = k.st[s];
        return `<b>${esc(s)}</b>: ${S.done} ${K.done}, ${S.avg} ${K.avg}, ${S.on ?? 0}% ${K.on}, ${Number(S.rejPct) || 0}% ${K.rej}${S.rank ? `, ${K.rank} ${S.rank} ${K.of} ${S.of}` : ''}`; }).join('<br>')}</small></div>` : '') : ''}</div>`).join('');
}
/** Monthly output strip (live monthlyOutput_): pieces finished at the last stage, last 6 months; worked out again only when the data changes */
let outMemo = { ver: null, res: null };
function outputHtml() {
  if (outMemo.ver !== state.ver || !outMemo.res) outMemo = { ver: state.ver, res: monthlyOutput(state.d) };
  const m = Object.keys(outMemo.res); if (!m.length) return '';
  const max = Math.max(...m.map((k) => outMemo.res[k])) || 1;
  const name = (k) => fmtMonth(k);
  return `<div class="card" id="pout"><small class="label">${L('made')}</small><div style="display:flex;gap:6px;align-items:flex-end;margin-top:6px">${m.map((k) => `
    <div style="flex:1;text-align:center"><b>${fmtNum(Math.round(outMemo.res[k]))}</b><div style="height:${Math.max(4, Math.round(36 * outMemo.res[k] / max))}px;background:var(--gold,#B08D57);border-radius:4px 4px 0 0;margin:3px 4px 0"></div><small>${esc(name(k))}</small></div>`).join('')}</div></div>`;
}
function designHtml(q) {
  const st = (x) => (L('status') || {})[x] || x;
  const cards = designCards(q);
  const mine = (q ? '' : outputHtml()) + (isSA() ? '' : requestsHtml(state.d, false));
  if (!cards.length) return mine + `<p>${L('none')}</p>`;
  return mine + cards.map((g) => `<div class="lc"><div class="lc-1">${phImg(g.design, '', 44)}<button class="dz lc-t" data-d="${esc(g.design)}"><b>${esc(g.design)}</b></button>
      ${g.late ? statusChip(`${g.late} ${L('late')}`, 'red') : ''}</div>
      <div class="lc-2">${dots(plural(g.open, L('lotOpen1'), L('lotsOpen')), Object.keys(g.hand).length ? Object.keys(g.hand).map((u) => qty(g.hand[u], u)).join(' · ') + ' ' + L('withK') : '')}</div>
    ${state.open === 'D|' + g.design ? g.lots.map((l) => `<div style="border-top:1px solid var(--sand);padding:8px 0;${l.late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}${l.shut ? 'opacity:.75' : ''}">
      <b>${esc(l.no)}</b> · ${dm(l.date)} · ${esc(st(l.status))}${l.late ? ` · <b style="color:var(--red)">${l.late} ${L('days')} ${L('late')}</b>` : ''}<br>
      <small>${L('lotPcs')}: ${esc(l.cols)}</small>${bundleOf(l.no) ? lotStripHtml(bundleOf(l.no)) : ''}${l.shut ? '' : entriesHtml(bundleOf(l.no), isSA())}${closeHtml(bundleOf(l.no), isSA(), state.d.level !== 'Viewer', isMgr())}</div>`).join('') : ''}</div>`).join('');
}
async function load(quiet) {
  try {
    const d = await rpc(overlay() ? 'ruh_prod_test_data' : 'ruh_prod_data');
    state.d = d; state.ver = d.ver; state.msg = ''; state.off = false;
    LS.set('ruh.prod', JSON.stringify(d));
  } catch (e) {
    state.off = true;
    state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline');
  }
  if (!quiet) draw();     // quiet = another screen is open (e.g. after a slip is saved): only the data is refreshed
  return state.d;
}
async function poll() {
  if (document.hidden || qcFormOpen() || fabricFormOpen() || teamFormOpen()) return;   // never refresh while a form is being filled
  try { const v = await rpc('ruh_prod_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
}
function stop() { clearInterval(timer); timer = null; }

export function openProduction(el, goHome, person) {
  root = el; onHome = goHome; me = person || me;
  try { state.d = JSON.parse(LS.get('ruh.prod') || 'null'); state.ver = state.d ? state.d.ver : ''; } catch { state.d = null; }
  draw();       // saved data at once
  load();       // then the server copy
  rpc('ruh_prod_photos').then((x) => { if (x && typeof x === 'object' && !Array.isArray(x)) { PH = x; try { localStorage.setItem('ruh.prod.ph', JSON.stringify(x)); } catch { /* full */ } if (root.querySelector('[data-tab]')) draw(); } }).catch(() => {});
  stop(); timer = setInterval(poll, 20000);
}
