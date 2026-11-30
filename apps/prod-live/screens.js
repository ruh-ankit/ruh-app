// Production app (step 5a) — screen 1: Due list (who has what, oldest first). Read only for now.
// Opens from saved data at once, then loads the server copy; every 20 s it asks "anything changed?" and redraws only then.
// Every number comes from the live engine (engine.js), so it is the same as the live app.
import { computeAll, dueList, monthlyOutput } from './data.js';
import { rpc } from '../../shared/auth.js';
import { PROD_MODE } from '../../shared/config.js';
import { lang, pick } from '../../shared/words.js';
import { openSlip } from './slip_screen.js';
import { karigarCards } from './sheets.js';
import { qualityList, qualityHtml, bindQuality } from './quality.js';
import { entriesHtml, requestsHtml, bindCancel } from './cancel.js';
import { closeHtml, bindClose } from './close.js';
import { setTitle } from '../../shared/title.js';

const W = {
  en: { made: 'Made each month (pcs)', reqs: 'Requests', quality: 'Quality', kg: { lots: 'lots with him', pcs: 'pcs', fab: 'fabric with him', avg: 'avg days', on: 'on time', rej: 'rejected', rank: 'rank', of: 'of', done: 'done', stage: 'Stage', from: 'since' }, slip: 'Give / Receive', designs: 'Designs', lotsOpen: 'open lots', lotPcs: 'lot', withK: 'with karigars', status: { Open: 'Open', 'In Progress': 'In progress', Completed: 'Done', 'Force Closed': 'Force closed', Cancelled: 'Cancelled' },  title: 'Production', due: 'Due list', karigars: 'Karigars', inHand: 'in hand', late: 'late', days: 'days', given: 'Given', back: 'Received',
    since: 'Given on', dueBack: 'Receive by', search: 'Search name or design', none: 'Nothing pending.', all: 'All', lateOnly: 'Late only',
    job: 'Job', loading: 'Loading…', offline: 'Showing saved data. No connection.', noAccess: 'You do not have Production. Ask Ankit.', home: 'Home', lines: 'lots', test: 'TEST — practice only. The live app is still the real one.' },
  hi: { made: 'हर महीने बने (पीस)', reqs: 'अनुरोध', quality: 'क्वालिटी', kg: { lots: 'लॉट उसके पास', pcs: 'पीस', fab: 'उसके पास कपड़ा', avg: 'औसत दिन', on: 'समय पर', rej: 'रिजेक्ट', rank: 'रैंक', of: 'में से', done: 'पूरे', stage: 'स्टेज', from: 'से' }, slip: 'देना / प्राप्त करें', designs: 'डिज़ाइन', lotsOpen: 'खुले लॉट', lotPcs: 'लॉट', withK: 'कारीगरों के पास', status: { Open: 'खुला', 'In Progress': 'चालू', Completed: 'पूरा', 'Force Closed': 'ज़बरदस्ती बंद', Cancelled: 'रद्द' },  title: 'प्रोडक्शन', due: 'बाकी सूची', karigars: 'कारीगर', inHand: 'हाथ में', late: 'देर', days: 'दिन', given: 'दिया', back: 'प्राप्त हुआ',
    since: 'दिया', dueBack: 'प्राप्ति की तारीख', search: 'नाम या डिज़ाइन खोजें', none: 'कुछ बाकी नहीं।', all: 'सब', lateOnly: 'सिर्फ़ देर वाले',
    job: 'जॉब', loading: 'लोड हो रहा है…', offline: 'सेव डेटा दिख रहा है। कनेक्शन नहीं।', noAccess: 'आपके पास प्रोडक्शन नहीं है। अंकित से पूछें।', home: 'होम', lines: 'लॉट', test: 'टेस्ट — सिर्फ़ अभ्यास। असली काम अभी पुराने ऐप में।' },
  bn: { made: 'প্রতি মাসে তৈরি (পিস)', reqs: 'অনুরোধ', quality: 'কোয়ালিটি', kg: { lots: 'লট তার কাছে', pcs: 'পিস', fab: 'তার কাছে কাপড়', avg: 'গড় দিন', on: 'সময়ে', rej: 'বাতিল', rank: 'র‍্যাংক', of: 'এর মধ্যে', done: 'শেষ', stage: 'স্টেজ', from: 'থেকে' }, slip: 'দেওয়া / গ্রহণ', designs: 'ডিজাইন', lotsOpen: 'খোলা লট', lotPcs: 'লট', withK: 'কারিগরদের কাছে', status: { Open: 'খোলা', 'In Progress': 'চলছে', Completed: 'শেষ', 'Force Closed': 'জোর করে বন্ধ', Cancelled: 'বাতিল' },  title: 'প্রোডাকশন', due: 'বাকি তালিকা', karigars: 'কারিগর', inHand: 'হাতে', late: 'দেরি', days: 'দিন', given: 'দেওয়া', back: 'গ্রহণ হয়েছে',
    since: 'দেওয়া হয়েছে', dueBack: 'গ্রহণের তারিখ', search: 'নাম বা ডিজাইন খুঁজুন', none: 'কিছু বাকি নেই।', all: 'সব', lateOnly: 'শুধু দেরি',
    job: 'জব', loading: 'লোড হচ্ছে…', offline: 'সেভ করা ডেটা দেখাচ্ছে। সংযোগ নেই।', noAccess: 'আপনার প্রোডাকশন নেই। অঙ্কিতকে জিজ্ঞেস করুন।', home: 'হোম', lines: 'লট', test: 'টেস্ট — শুধু অনুশীলন। আসল কাজ এখনও পুরনো অ্যাপে।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
const dm = (d) => (d ? d.slice(8, 10) + '/' + d.slice(5, 7) : '');
const qty = (n, u) => `${Math.round(n * 100) / 100} ${esc(u)}`;

let state = { d: null, ver: '', q: '', late: false, open: '', msg: '', tab: 'due' }, timer = null, root = null, onHome = null, me = null;

let memo = { d: null, all: null };
const isSA = () => !!(state.d && state.d.level === 'Super Admin');
let qmemo = { d: null, n: 0 };
const qcCount = () => { if (qmemo.d !== state.d) qmemo = { d: state.d, n: qualityList(state.d).length + ((state.d && state.d.reqs) || []).length }; return qmemo.n; };
const bundleOf = (no) => bundles().find((b) => b.job.no === no);
let kmemo = { d: null, out: null };
const kards = () => { if (kmemo.d !== state.d) kmemo = { d: state.d, out: state.d ? karigarCards(state.d, todayIST()) : { list: [] } }; return kmemo.out; };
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
  setTitle('Production', { due: 'Due list', des: 'Designs', kar: 'Karigars', qc: 'Quality' }[state.tab]);
  // Common Points §7 (27 Nov 23:15): a refresh never disturbs what a person is typing
  const f = document.activeElement && document.activeElement.id === 'pq' ? document.activeElement.selectionStart : null;
  const rows = build(), q = state.q.trim().toLowerCase();
  const shown = rows.filter((r) => (!state.late || r.late) && (!q || r.karigar.toLowerCase().includes(q) || String(r.design).toLowerCase().includes(q)));
  const by = {};
  shown.forEach((r) => { (by[r.karigar] = by[r.karigar] || { name: r.karigar, rows: [], late: 0, pcs: {} }).rows.push(r);
    const g = by[r.karigar]; if (r.late) g.late++; g.pcs[r.uom] = (g.pcs[r.uom] || 0) + r.pending; });
  const groups = Object.values(by).sort((a, b) => b.late - a.late || b.rows.length - a.rows.length);
  root.innerHTML = `<header class="top"><img src="./ruh-logo.png" alt="Ruh" style="height:30px"><span class="serif">${L('title')} · ${L('due')}</span>
      <button id="ph">${L('home')}</button></header>
    <main style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:10px">
      ${state.d && state.d.test ? `<div class="testband">${L('test')}</div>` : ''}
      ${state.msg ? `<div class="msg">${esc(state.msg)}</div>` : ''}
      ${state.d && state.d.level !== 'Viewer' ? `<button id="pg" class="btn-main big" style="width:100%">${L('slip')}</button>` : ''}
      <div class="langs" style="justify-content:flex-start"><button class="chip ${state.tab === 'due' ? 'on' : ''}" data-tab="due">${L('due')}</button>
        <button class="chip ${state.tab === 'des' ? 'on' : ''}" data-tab="des">${L('designs')}</button>
        <button class="chip ${state.tab === 'kar' ? 'on' : ''}" data-tab="kar">${L('karigars')}</button>
        ${isSA() ? `<button class="chip ${state.tab === 'qc' ? 'on' : ''}" data-tab="qc">${L('quality')}${qcCount() ? ' · ' + qcCount() : ''}</button>` : ''}</div>
      <input id="pq" placeholder="${L('search')}" value="${esc(state.q)}">
      ${state.tab === 'qc' ? '' : `<div class="langs" style="justify-content:flex-start"><button class="chip ${state.late ? '' : 'on'}" data-l="0">${L('all')}</button>
        <button class="chip ${state.late ? 'on' : ''}" data-l="1">${L('lateOnly')}</button></div>`}
      ${state.tab === 'qc' && state.d ? (((state.d.reqs || []).length ? `<b>${L('reqs')}</b>` + requestsHtml(state.d, true) + `<b>${L('quality')}</b>` : '') + qualityHtml(state.d, q)) : state.tab === 'kar' && state.d ? karigarHtml(q) : state.tab === 'des' && state.d ? designHtml(q) : !state.d ? `<p>${L('loading')}</p>` : groups.length ? groups.map((g) => `
        <div class="card"><button class="kr" data-k="${esc(g.name)}" style="width:100%;height:auto;min-height:52px;border:0;padding:0;display:flex;gap:8px;align-items:center;text-align:left">
          <b style="flex:1;font-size:17px">${esc(g.name)}</b>
          ${g.late ? `<span class="chip" style="height:auto;background:#FDECEC;color:var(--red)">${g.late} ${L('late')}</span>` : ''}
          <span class="label">${g.rows.length} ${L('lines')} · ${Object.keys(g.pcs).map((u) => qty(g.pcs[u], u)).join(' · ')}</span></button>
          ${state.open === g.name ? g.rows.map((r) => `<div style="border-top:1px solid var(--sand);padding:8px 0;${r.late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}">
            <b>${esc(r.design)}</b> · ${esc(r.colour)}${r.part ? ' · ' + esc(r.part) : ''} · ${esc(r.stage)}<br>
            <b style="font-size:18px">${qty(r.pending, r.uom)}</b> ${L('inHand')} <span class="label">(${L('given')} ${qty(r.given, r.uom)} · ${L('back')} ${qty(r.back, r.uom)})</span><br>
            <small>${L('job')} ${esc(r.job)} · ${L('since')} ${dm(r.since)} · ${r.days} ${L('days')}${r.dueBack ? ' · ' + L('dueBack') + ' ' + dm(r.dueBack) : ''}</small></div>`).join('') : ''}
        </div>`).join('') : `<p>${L('none')}</p>`}
    </main>`;
  const qi = root.querySelector('#pq');
  if (f !== null) { qi.focus(); qi.setSelectionRange(f, f); }
  qi.oninput = () => { state.q = qi.value; draw(); };
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { state.tab = b.dataset.tab; state.open = ''; draw(); });
  root.querySelectorAll('.kz').forEach((b) => b.onclick = () => { state.open = state.open === 'K|' + b.dataset.k ? '' : 'K|' + b.dataset.k; draw(); });
  root.querySelectorAll('.dz').forEach((b) => b.onclick = () => { state.open = state.open === 'D|' + b.dataset.d ? '' : 'D|' + b.dataset.d; draw(); });
  root.querySelectorAll('[data-l]').forEach((b) => b.onclick = () => { state.late = b.dataset.l === '1'; draw(); });
  root.querySelectorAll('.kr').forEach((b) => b.onclick = () => { state.open = state.open === b.dataset.k ? '' : b.dataset.k; draw(); });
  if (state.tab === 'qc') bindQuality(root, draw, () => load());
  if (state.tab === 'qc' || state.tab === 'des') bindCancel(root, draw, () => load());
  if (state.tab === 'des') bindClose(root, draw, () => load());
  root.querySelector('#ph').onclick = () => { stop(); onHome && onHome(); };
  const pg = root.querySelector('#pg');
  if (pg) pg.onclick = () => { stop(); openSlip(root, state.d, { ...(me || {}), level: state.d.level }, () => openProduction(root, onHome, me), () => load(true)); };
}
/** Karigar tab (live karigarView / kgBuild_, run word for word on the phone): busiest first, late lots in red, open a card for his lots and stages */
function karigarHtml(q) {
  const K = L('kg'), out = kards(), u = (o) => Object.keys(o || {}).map((x) => qty(o[x], x)).join(' · ');
  const list = out.list.filter((k) => (!state.late || k.late) && (!q || k.n.toLowerCase().includes(q) || k.lots.some((x) => String(x.d).toLowerCase().includes(q))));
  if (!list.length) return `<p>${L('none')}</p>`;
  return list.map((k) => `<div class="card"><button class="kz" data-k="${esc(k.n)}" style="width:100%;height:auto;min-height:52px;border:0;padding:0;display:flex;gap:8px;align-items:center;text-align:left;flex-wrap:wrap">
      <b style="flex:1;font-size:17px">${esc(k.n)}</b>
      ${k.late ? `<span class="chip" style="height:auto;background:#FDECEC;color:var(--red)">${k.late} ${L('late')}</span>` : ''}
      <span class="label">${k.inHand} ${K.lots}${k.pcs ? ' · ' + k.pcs + ' ' + K.pcs : ''}${Object.keys(k.fab).length ? ' · ' + u(k.fab) : ''}</span>
      <span class="label" style="width:100%">${k.avg !== null ? k.avg + ' ' + K.avg + ' · ' : ''}${k.on !== null ? k.on + '% ' + K.on + ' · ' : ''}${k.rejPct}% ${K.rej}</span></button>
    ${state.open === 'K|' + k.n ? k.lots.map((x) => `<div style="border-top:1px solid var(--sand);padding:8px 0;${x.late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}">
        <b>${esc(x.d)}</b> · ${esc(x.stage)} · <b style="font-size:18px">${u(x.out)}</b> ${L('inHand')}<br>
        <small>${L('job')} ${esc(x.job)} · ${K.from} ${dm(x.from)} · ${x.days} ${L('days')}${x.cols && x.cols.some((c) => c.out) ? ' · ' + x.cols.filter((c) => c.out).map((c) => esc(c.c) + ' ' + c.out + '/' + c.lot).join(', ') : ''}</small></div>`).join('')
      + (Object.keys(k.st).length ? `<div style="border-top:1px solid var(--sand);padding:8px 0"><small>${Object.keys(k.st).filter((s) => k.st[s].done).map((s) => { const S = k.st[s];
        return `<b>${esc(s)}</b>: ${S.done} ${K.done}, ${S.avg} ${K.avg}, ${S.on}% ${K.on}, ${S.rejPct}% ${K.rej}${S.rank ? `, ${K.rank} ${S.rank} ${K.of} ${S.of}` : ''}`; }).join('<br>')}</small></div>` : '') : ''}</div>`).join('');
}
/** Monthly output strip (live monthlyOutput_): pieces finished at the last stage, last 6 months; worked out again only when the data changes */
let outMemo = { ver: null, res: null };
function outputHtml() {
  if (outMemo.ver !== state.ver || !outMemo.res) outMemo = { ver: state.ver, res: monthlyOutput(state.d) };
  const m = Object.keys(outMemo.res); if (!m.length) return '';
  const loc = { hi: 'hi-IN', bn: 'bn-IN' }[lang()] || 'en-IN', max = Math.max(...m.map((k) => outMemo.res[k])) || 1;
  const name = (k) => new Date(k + '-15T00:00:00').toLocaleString(loc, { month: 'short' });
  return `<div class="card" id="pout"><small class="label">${L('made')}</small><div style="display:flex;gap:6px;align-items:flex-end;margin-top:6px">${m.map((k) => `
    <div style="flex:1;text-align:center"><b>${Math.round(outMemo.res[k]).toLocaleString('en-IN')}</b><div style="height:${Math.max(4, Math.round(36 * outMemo.res[k] / max))}px;background:var(--gold,#B08D57);border-radius:4px 4px 0 0;margin:3px 4px 0"></div><small>${esc(name(k))}</small></div>`).join('')}</div></div>`;
}
function designHtml(q) {
  const st = (x) => (L('status') || {})[x] || x;
  const cards = designCards(q);
  const mine = (q ? '' : outputHtml()) + (isSA() ? '' : requestsHtml(state.d, false));
  if (!cards.length) return mine + `<p>${L('none')}</p>`;
  return mine + cards.map((g) => `<div class="card"><button class="dz" data-d="${esc(g.design)}" style="width:100%;height:auto;min-height:52px;border:0;padding:0;display:flex;gap:8px;align-items:center;text-align:left">
      <b style="flex:1;font-size:17px">${esc(g.design)}</b>
      ${g.late ? `<span class="chip" style="height:auto;background:#FDECEC;color:var(--red)">${g.late} ${L('late')}</span>` : ''}
      <span class="label">${g.open} ${L('lotsOpen')}${Object.keys(g.hand).length ? ' · ' + Object.keys(g.hand).map((u) => qty(g.hand[u], u)).join(' · ') + ' ' + L('withK') : ''}</span></button>
    ${state.open === 'D|' + g.design ? g.lots.map((l) => `<div style="border-top:1px solid var(--sand);padding:8px 0;${l.late ? 'background:#FDECEC;border-radius:8px;padding:8px' : ''}${l.shut ? 'opacity:.75' : ''}">
      <b>${esc(l.no)}</b> · ${dm(l.date)} · ${esc(st(l.status))}${l.late ? ` · <b style="color:var(--red)">${l.late} ${L('days')} ${L('late')}</b>` : ''}<br>
      <small>${L('lotPcs')}: ${esc(l.cols)}</small>${l.shut ? '' : entriesHtml(bundleOf(l.no), isSA())}${closeHtml(bundleOf(l.no), isSA(), state.d.level !== 'Viewer')}</div>`).join('') : ''}</div>`).join('');
}
async function load(quiet) {
  try {
    const d = await rpc(PROD_MODE === 'test' ? 'ruh_prod_test_data' : 'ruh_prod_data');
    state.d = d; state.ver = d.ver; state.msg = '';
    LS.set('ruh.prod', JSON.stringify(d));
  } catch (e) {
    state.msg = String(e.message) === 'server' && !state.d ? L('noAccess') : L('offline');
  }
  if (!quiet) draw();     // quiet = another screen is open (e.g. after a slip is saved): only the data is refreshed
  return state.d;
}
async function poll() {
  if (document.hidden) return;
  try { const v = await rpc('ruh_prod_ver'); if (v && v !== state.ver) await load(); } catch { /* keep showing saved data */ }
}
function stop() { clearInterval(timer); timer = null; }

export function openProduction(el, goHome, person) {
  root = el; onHome = goHome; me = person || me;
  try { state.d = JSON.parse(LS.get('ruh.prod') || 'null'); state.ver = state.d ? state.d.ver : ''; } catch { state.d = null; }
  draw();       // saved data at once
  load();       // then the server copy
  stop(); timer = setInterval(poll, 20000);
}
