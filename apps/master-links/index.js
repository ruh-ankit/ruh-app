// Ruh Master Links (Ruh home) — server build from "Rulebook – Master Links", part 1 (30 Nov 2026): Home cards, Apps, Approvals, Training.
// One read call (public.ruh_ml_data): only the links, approvals and training this person may see — the server leaves the rest out.
// Read-only during the parallel run: the Google Master Links stays the real system. Saved data first, then every 20 s "anything new?".
import { rpc } from '../../shared/auth.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus, menu, listCard, statusChip, dots, howTo } from '../../shared/clean.js';
import { card, grid, rows, quick, navHtml, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtName, fmtDate } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { liveData } from '../../shared/live.js';

const W = {
  en: { title: 'Ruh home', home: 'Home', apps: 'Apps', appr: 'Approvals', train: 'Training', wait: 'Waiting for you', mine: 'My requests',
    open: 'Open', sheet: 'Sheet', noLink: 'No link yet', search: 'Search', all: 'All', myApps: 'My apps', docs: 'Docs & links', none: 'Nothing here',
    loading: 'Loading…', offline: 'No connection. Saved data.', Pending: 'Waiting', Approved: 'Approved', Rejected: 'Rejected', Info: 'For your information',
    howApps: 'Tap Open. The app opens in a new tab.', howAppr: 'Decide in the Google app for now.', reason: 'Reason',
    people: 'People', team: 'Team', role: 'My role', help: 'Help', dept: 'Department', heads: 'Heads', apps2: 'Apps', kpi: 'KPI', Checklist: 'Checklist', SOP: 'SOP', target: 'Target', reports: 'Reports to', off: 'Switched off', changeIn: 'Change people in the Google app for now.' },
  hi: { title: 'रूह होम', home: 'होम', apps: 'ऐप', appr: 'मंज़ूरी', train: 'ट्रेनिंग', wait: 'आपके लिए बाकी', mine: 'मेरी रिक्वेस्ट',
    open: 'खोलें', sheet: 'शीट', noLink: 'लिंक अभी नहीं', search: 'खोजें', all: 'सब', myApps: 'मेरे ऐप', docs: 'डॉक और लिंक', none: 'यहाँ कुछ नहीं',
    loading: 'लोड हो रहा है…', offline: 'कनेक्शन नहीं। सेव डेटा।', Pending: 'बाकी', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर', Info: 'आपकी जानकारी के लिए',
    howApps: 'खोलें दबाएँ। ऐप नए टैब में खुलेगा।', howAppr: 'अभी फ़ैसला Google ऐप में करें।', reason: 'कारण',
    people: 'लोग', team: 'टीम', role: 'मेरा काम', help: 'मदद', dept: 'विभाग', heads: 'हेड', apps2: 'ऐप', kpi: 'KPI', Checklist: 'चेकलिस्ट', SOP: 'SOP', target: 'लक्ष्य', reports: 'किसको रिपोर्ट', off: 'बंद', changeIn: 'अभी लोगों में बदलाव Google ऐप में करें।' },
  bn: { title: 'রুহ হোম', home: 'হোম', apps: 'অ্যাপ', appr: 'অনুমোদন', train: 'ট্রেনিং', wait: 'আপনার জন্য বাকি', mine: 'আমার অনুরোধ',
    open: 'খুলুন', sheet: 'শিট', noLink: 'লিংক এখনও নেই', search: 'খুঁজুন', all: 'সব', myApps: 'আমার অ্যাপ', docs: 'ডক ও লিংক', none: 'এখানে কিছু নেই',
    loading: 'লোড হচ্ছে…', offline: 'সংযোগ নেই। সেভ করা ডেটা।', Pending: 'বাকি', Approved: 'অনুমোদিত', Rejected: 'বাতিল', Info: 'আপনার জানার জন্য',
    howApps: 'খুলুন চাপুন। অ্যাপ নতুন ট্যাবে খুলবে।', howAppr: 'এখন সিদ্ধান্ত Google অ্যাপে নিন।', reason: 'কারণ',
    people: 'লোক', team: 'টিম', role: 'আমার কাজ', help: 'সাহায্য', dept: 'বিভাগ', heads: 'হেড', apps2: 'অ্যাপ', kpi: 'KPI', Checklist: 'চেকলিস্ট', SOP: 'SOP', target: 'লক্ষ্য', reports: 'কাকে রিপোর্ট', off: 'বন্ধ', changeIn: 'এখন লোকের বদল Google অ্যাপে করুন।' },
};
const L = pick(W);
const TONE = { Pending: 'amber', Approved: 'green', Rejected: 'red' };
const S = { d: null, m: null, tab: 'home', sub: 'wait', chip: 'all', q: '', hq: '', off: false };
let root = null, onHome = null, live = null;

/** links for the Apps tab: chip all | mine (my apps) | docs (Doc / Folder / Link rows); search on name and "what it does" */
export function appList(d, chip = 'all', q = '') {
  const k = q.trim().toLowerCase();
  return (d.apps || []).filter((a) => (chip === 'all' || (chip === 'mine' && a.mine) || (chip === 'docs' && a.type !== 'App'))
    && (!k || `${a.name} ${a.what || ''}`.toLowerCase().includes(k)));
}
const trainName = (t) => (lang() === 'hi' && t.hi) || (lang() === 'bn' && t.bn) || t.card;
const trainUrl = (t) => (lang() === 'hi' && t.hi_url) || (lang() === 'bn' && t.bn_url) || t.en_url;
const openBtn = (url) => (url ? `<button class="btn-main" data-url="${esc(url)}">${L('open')}</button>` : statusChip(L('noLink')));

function homeView(d) {
  const st = (s) => d.mine.filter((m) => m.status === s).length;
  const tiles = (d.apps || []).filter((a) => a.mine && a.url).slice(0, 6);
  return grid([
    card('wait', 'bell', L('wait'), rows([{ n: d.waiting.length, label: L('appr'), go: 'appr:wait', tone: d.waiting.length ? 'rose' : '' }])),
    card('mine', 'inbox', L('mine'), rows([{ n: st('Pending'), label: L('Pending'), go: 'appr:mine' }, { n: st('Approved'), label: L('Approved'), go: 'appr:mine' },
      { n: st('Rejected'), label: L('Rejected'), go: 'appr:mine' }])),
    card('apps', 'list', L('apps'), (tiles.length ? `<div class="dquick">${tiles.map((a) => `<button class="dq" data-url="${esc(a.url)}"><span>${esc(fmtName(a.name))}</span></button>`).join('')}</div>` : '')
      + rows([{ n: d.apps.length, label: L('apps'), go: 'apps' }])),
    d.training.length ? card('train', 'file', L('train'), rows([{ n: d.training.length, label: L('train'), go: 'train' }])) : null,
  ].filter(Boolean));
}
function appsView(d) {
  const list = appList(d, S.chip, S.q);
  const chips = [['all', L('all')], ['mine', L('myApps')], ['docs', L('docs')]];
  return `<input id="mq" type="search" placeholder="${L('search')}" value="${esc(S.q)}">
    <div class="chips">${chips.map(([k, n]) => `<button class="chip${S.chip === k ? ' on' : ''}" data-chip="${k}">${esc(n)}</button>`).join('')}</div>
    ${howTo(L('howApps'))}
    <div class="list" data-list>${list.map((a) => listCard({ title: `<b>${esc(fmtName(a.name))}</b>`, sub: esc(a.what || ''), main: openBtn(a.url),
      menu: a.sheet ? menu('ml:' + a.name, [{ label: L('sheet'), attr: `data-url="${esc(a.sheet)}"` }]) : '' })).join('') || `<p class="muted">${L('none')}</p>`}</div>`;
}
function apprView(d) {
  const list = S.sub === 'wait' ? d.waiting : d.mine;
  return `<div class="chips"><button class="chip${S.sub === 'wait' ? ' on' : ''}" data-sub="wait">${L('wait')} ${d.waiting.length}</button>
      <button class="chip${S.sub === 'mine' ? ' on' : ''}" data-sub="mine">${L('mine')} ${d.mine.length}</button></div>
    ${howTo(L('howAppr'))}
    <div class="list">${list.map((a) => listCard({ title: `<b>${esc(fmtName(a.app || ''))}</b> · ${esc(a.what || '')}`,
      status: statusChip(L(a.status || 'Pending') || a.status, TONE[a.status || 'Pending'] || ''),
      sub: esc(dots(a.by ? fmtName(a.by) : '', fmtDate(a.at), a.reason ? `${L('reason')}: ${a.reason}` : '', a.note || '')) })).join('') || `<p class="muted">${L('none')}</p>`}</div>`;
}
function trainView(d) {
  return `<div class="list">${d.training.map((t) => listCard({ title: `<b>${esc(trainName(t))}</b>`, main: openBtn(trainUrl(t)) })).join('') || `<p class="muted">${L('none')}</p>`}</div>`;
}

const itemText = (r) => (lang() === 'hi' && r.hi) || (lang() === 'bn' && r.bn) || r.item;
function peopleView() {
  const m = S.m; if (!m) return `<p class="muted">${L('loading')}</p>`;
  return `${howTo(esc(L('changeIn')))}<div class="list">${m.people.map((p) => listCard({ title: `<b>${esc(fmtName(p.n))}</b>`,
    status: (p.active ? '' : statusChip(L('off'), 'red')) + statusChip(p.level || ''),
    sub: esc(dots(p.dept || '', p.job || '', p.heads.length ? `${L('heads')}: ${p.heads.join(', ')}` : '')),
    extra: p.apps ? `<div class="lc-2 muted">${esc(Object.entries(p.apps).map(([a, l]) => `${a}: ${l}`).join(' · '))}</div>` : '' })).join('') || `<p class="muted">${L('none')}</p>`}</div>`;
}
function teamView() {
  const m = S.m; if (!m) return `<p class="muted">${L('loading')}</p>`;
  const by = {}; m.positions.forEach((x) => (by[x.dept || '—'] = by[x.dept || '—'] || []).push(x));
  return Object.keys(by).sort().map((k) => `<section class="card"><h3>${esc(k)}</h3>${by[k].map((x) =>
    `<div class="ag-todo"><b>${esc(x.title)}</b> · ${esc(dots(x.person ? fmtName(x.person) : '—', x.level || '', x.reports_to ? `${L('reports')} ${x.reports_to}` : ''))}</div>`).join('')}</section>`).join('')
    + `<section class="card"><h3>${L('dept')}</h3>${m.departments.map((d) => `<div class="ag-todo"><b>${esc(d.name)}</b>${d.apps ? ' · ' + esc(String(d.apps)) : ''}</div>`).join('')}</section>`;
}
function roleView() {
  const m = S.m; if (!m) return `<p class="muted">${L('loading')}</p>`;
  const by = {}; m.role.forEach((r) => (by[r.kind || 'SOP'] = by[r.kind || 'SOP'] || []).push(r));
  return Object.keys(by).map((k) => `<section class="card"><h3>${esc(L(k) || k)}</h3>${by[k].map((r) =>
    `<div class="ag-todo">${esc(itemText(r))}<div class="muted">${esc(dots(r.dept || '', r.staff ? fmtName(r.staff) : '', r.when || '', r.target ? `${L('target')} ${r.target}` : ''))}</div></div>`).join('')}</section>`).join('')
    || `<p class="muted">${L('none')}</p>`;
}
function whoView() {
  const sub = S.who || 'role';
  return `<div class="chips">${[['role', L('role')], ['people', L('people')], ['team', L('team')]].map(([k, n]) => `<button class="chip${sub === k ? ' on' : ''}" data-who="${k}">${esc(n)}</button>`).join('')}</div>
    ${{ role: roleView, people: peopleView, team: teamView }[sub]()}`;
}
function helpView() {
  const m = S.m; if (!m) return `<p class="muted">${L('loading')}</p>`;
  const k = S.hq.trim().toLowerCase();
  const list = m.help.filter((h) => !k || `${h.q} ${h.a} ${h.k || ''} ${h.app || ''}`.toLowerCase().includes(k)).slice(0, 60);
  return `<input id="hq" type="search" placeholder="${L('search')}" value="${esc(S.hq)}"><div class="list" data-hlist>${list.map((h) =>
    `<details class="card"><summary><b>${esc(h.q)}</b> <span class="muted">${esc(h.app || '')}</span></summary><p>${esc((lang() === 'hi' && h.hi) || (lang() === 'bn' && h.bn) || h.a)}</p></details>`).join('') || `<p class="muted">${L('none')}</p>`}</div>`;
}

function draw() {
  if (!root) return;
  const d = S.d;
  setTitle('Ruh home', { home: 'Home', apps: 'Apps', appr: 'Approvals', train: 'Training', people: 'People', team: 'Team', role: 'My role', help: 'Help' }[S.tab]);
  const nav = [{ key: 'home', name: L('home'), ic: 'home' }, { key: 'apps', name: L('apps'), ic: 'list' },
    { key: 'appr', name: L('appr'), ic: 'check', n: d ? d.waiting.length : 0 }, d && d.training.length ? { key: 'train', name: L('train'), ic: 'file' } : null,
    { key: 'people', name: L('people'), ic: 'users' }, { key: 'help', name: L('help'), ic: 'search' }].filter(Boolean);
  const body = !d ? `<p class="muted">${L('loading')}</p>` : { home: homeView, apps: appsView, appr: apprView, train: trainView, people: whoView, help: helpView }[S.tab](d);
  root.innerHTML = `${topBar({ title: L('title'), me: d ? d.me.name : '', live: !S.off, bell: 'data-bell="1"', n: d ? d.waiting.length : 0 })}
    <main style="padding:16px;max-width:1180px;margin:0 auto;display:grid;gap:var(--gap)">
      ${S.off ? `<div class="msg">${L('offline')}</div>` : ''}${navHtml(nav, S.tab)}${body}</main>`;
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { S.tab = b.dataset.tab; draw();
    if (['people', 'help'].includes(S.tab) && !S.m) rpc('ruh_ml_more').then((m) => { S.m = m; draw(); }).catch(() => {}); });
  root.querySelectorAll('[data-who]').forEach((b) => b.onclick = () => { S.who = b.dataset.who; draw(); });
  const hq = root.querySelector('#hq');
  if (hq) hq.oninput = () => { S.hq = hq.value; const tmp = document.createElement('div'); tmp.innerHTML = helpView(); root.querySelector('[data-hlist]').replaceWith(tmp.querySelector('[data-hlist]')); };
  root.querySelectorAll('[data-chip]').forEach((b) => b.onclick = () => { S.chip = b.dataset.chip; draw(); });
  root.querySelectorAll('[data-sub]').forEach((b) => b.onclick = () => { S.sub = b.dataset.sub; draw(); });
  root.querySelectorAll('[data-bell]').forEach((b) => b.onclick = () => { S.tab = 'appr'; S.sub = 'wait'; draw(); });
  root.onclick = (e) => { const b = e.target.closest('[data-url]'); if (b) window.open(b.dataset.url, '_blank', 'noopener'); };   // links open in a new tab
  const q = root.querySelector('#mq');
  if (q) q.oninput = () => { S.q = q.value; const tmp = document.createElement('div'); tmp.innerHTML = appsView(S.d); root.querySelector('[data-list]').replaceWith(tmp.querySelector('[data-list]')); };
  wireDash(root, (g) => { const [tab, sub] = g.split(':'); S.tab = tab; if (sub) S.sub = sub; draw(); });
  wireMenus(root, draw);
  const oh = root.querySelector('#oh'); if (oh) oh.onclick = () => { live && live.stop(); onHome && onHome(); };
}

/** Opens Ruh home (Master Links) inside el; goHome goes back to the app list. */
export function openMasterLinks(el, goHome) {
  root = el; onHome = goHome;
  draw();
  live && live.stop();
  live = liveData({ key: 'ruh.ml.data', load: () => rpc('ruh_ml_data'), version: () => rpc('ruh_ml_ver'),
    onData: (d) => { S.d = d; S.off = false; draw(); }, onLive: (ok) => { if (S.off === ok) { S.off = !ok; draw(); } }, busy: () => !!(root.querySelector('#mq') === document.activeElement) });
  return live;
}
