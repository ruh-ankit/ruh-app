// Ruh Master Links (Ruh home) — server build from "Rulebook – Master Links" (30 Nov 2026).
// Home: the server apps this person may open (PO, Production, Price List, Photo Upload, Accounts first) + cards; Apps (Google links);
// Approvals (decide, Approve all, "for your information" Seen); bell list; Training; People (people.js); Lists (lists.js); Help.
// One read call (public.ruh_ml_data): only what this person may see. Saved data first, then every 20 s "anything new?".
// Parallel run: every decision / change made here is a TEST row (schema masterlinks); the Google Master Links stays the real one.
import { rpc } from '../../shared/auth.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus, menu, listCard, statusChip, dots, howTo } from '../../shared/clean.js';
import { card, grid, rows, icon, navHtml, wireDash } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtName, fmtDate, fmtTime } from '../../shared/format.js';
import { esc, LS } from '../../shared/core.js';
import { liveData } from '../../shared/live.js';
import { save } from '../../shared/save.js';
import { toast, sure } from '../../shared/ui.js';
import { viewReal } from '../../shared/config.js';
import { peopleView, wirePeople, peopleBusy } from './people.js';
import { listsView, wireLists, listsBusy } from './lists.js';

const W = {
  en: { title: 'Ruh home', home: 'Home', apps: 'Apps', appr: 'Approvals', train: 'Training', wait: 'Waiting for you', mine: 'My requests',
    open: 'Open', sheet: 'Sheet', noLink: 'No link yet', search: 'Search', all: 'All', myApps: 'My apps', docs: 'Docs & links', none: 'Nothing here',
    loading: 'Loading…', offline: 'No connection. Saved data.', Pending: 'Waiting', Approved: 'Approved', Rejected: 'Rejected', Info: 'For your information',
    'Passed on': 'Passed on', Seen: 'Seen', howApps: 'Tap Open. The app opens in a new tab.', reason: 'Reason', people: 'People', help: 'Help', lists: 'Lists',
    approve: 'Approve', reject: 'Reject', pass: 'Pass on', undo: 'Undo', seen: 'Seen', allBtn: 'Approve all', upTo: 'Up to', count: 'requests', yes: 'Yes',
    back: 'Back', test: 'TEST', saved: 'Saved · TEST', typeReason: 'Type the reason', serverApps: 'Ruh apps', googleApps: 'Google apps',
    bell: 'Notifications', answered: 'Answered', news: 'New', sureAll: 'Approve these requests?', howAppr: 'Decisions here are TEST. Decide in the Google app too.',
    po: 'Purchase Order', production: 'Production', pricelist: 'Price List', photo: 'Photo Upload', accounts: 'Accounts', tasks: 'Tasks', parcels: 'Parcels',
    sales: 'Sales', ba: 'Business Analysis', customer: 'Customer App', vendor: 'Vendor App' },
  hi: { title: 'रूह होम', home: 'होम', apps: 'ऐप', appr: 'मंज़ूरी', train: 'ट्रेनिंग', wait: 'आपके लिए बाकी', mine: 'मेरी रिक्वेस्ट',
    open: 'खोलें', sheet: 'शीट', noLink: 'लिंक अभी नहीं', search: 'खोजें', all: 'सब', myApps: 'मेरे ऐप', docs: 'डॉक और लिंक', none: 'यहाँ कुछ नहीं',
    loading: 'लोड हो रहा है…', offline: 'कनेक्शन नहीं। सेव डेटा।', Pending: 'बाकी', Approved: 'मंज़ूर', Rejected: 'नामंज़ूर', Info: 'आपकी जानकारी के लिए',
    'Passed on': 'आगे भेजा', Seen: 'देखा', howApps: 'खोलें दबाएँ। ऐप नए टैब में खुलेगा।', reason: 'कारण', people: 'लोग', help: 'मदद', lists: 'लिस्ट',
    approve: 'मंज़ूर', reject: 'नामंज़ूर', pass: 'आगे भेजें', undo: 'वापस', seen: 'देखा', allBtn: 'सब मंज़ूर', upTo: 'तक', count: 'रिक्वेस्ट', yes: 'हाँ',
    back: 'वापस', test: 'टेस्ट', saved: 'सेव · टेस्ट', typeReason: 'कारण लिखें', serverApps: 'रूह ऐप', googleApps: 'Google ऐप',
    bell: 'सूचनाएँ', answered: 'जवाब आया', news: 'नया', sureAll: 'ये रिक्वेस्ट मंज़ूर करें?', howAppr: 'यहाँ फ़ैसले टेस्ट हैं। Google ऐप में भी करें।',
    po: 'परचेज़ ऑर्डर', production: 'प्रोडक्शन', pricelist: 'प्राइस लिस्ट', photo: 'फोटो अपलोड', accounts: 'अकाउंट्स', tasks: 'काम', parcels: 'पार्सल',
    sales: 'सेल्स', ba: 'बिज़नेस एनालिसिस', customer: 'कस्टमर ऐप', vendor: 'वेंडर ऐप' },
  bn: { title: 'রুহ হোম', home: 'হোম', apps: 'অ্যাপ', appr: 'অনুমোদন', train: 'ট্রেনিং', wait: 'আপনার জন্য বাকি', mine: 'আমার অনুরোধ',
    open: 'খুলুন', sheet: 'শিট', noLink: 'লিংক এখনও নেই', search: 'খুঁজুন', all: 'সব', myApps: 'আমার অ্যাপ', docs: 'ডক ও লিংক', none: 'এখানে কিছু নেই',
    loading: 'লোড হচ্ছে…', offline: 'সংযোগ নেই। সেভ করা ডেটা।', Pending: 'বাকি', Approved: 'অনুমোদিত', Rejected: 'বাতিল', Info: 'আপনার জানার জন্য',
    'Passed on': 'এগিয়ে দেওয়া', Seen: 'দেখা', howApps: 'খুলুন চাপুন। অ্যাপ নতুন ট্যাবে খুলবে।', reason: 'কারণ', people: 'লোক', help: 'সাহায্য', lists: 'তালিকা',
    approve: 'অনুমোদন', reject: 'বাতিল', pass: 'এগিয়ে দিন', undo: 'ফেরান', seen: 'দেখা', allBtn: 'সব অনুমোদন', upTo: 'পর্যন্ত', count: 'অনুরোধ', yes: 'হ্যাঁ',
    back: 'ফিরে যান', test: 'টেস্ট', saved: 'সেভ · টেস্ট', typeReason: 'কারণ লিখুন', serverApps: 'রুহ অ্যাপ', googleApps: 'Google অ্যাপ',
    bell: 'নোটিফিকেশন', answered: 'উত্তর এসেছে', news: 'নতুন', sureAll: 'এই অনুরোধগুলো অনুমোদন করবেন?', howAppr: 'এখানের সিদ্ধান্ত টেস্ট। Google অ্যাপেও করুন।',
    po: 'পারচেজ অর্ডার', production: 'প্রোডাকশন', pricelist: 'প্রাইস লিস্ট', photo: 'ছবি আপলোড', accounts: 'অ্যাকাউন্টস', tasks: 'কাজ', parcels: 'পার্সেল',
    sales: 'সেলস', ba: 'ব্যবসা বিশ্লেষণ', customer: 'কাস্টমার অ্যাপ', vendor: 'ভেন্ডর অ্যাপ' },
};
const L = pick(W);
const TONE = { Pending: 'amber', Approved: 'green', Rejected: 'red', 'Passed on': 'amber', Seen: 'green' };
// server apps on the home, in this order (target 1 Dec: the first five); [ruh_me app name, word, icon, Home button id in main.js]
export const SERVER_APPS = [['Purchase Order', 'po', 'file', 'a-po'], ['Production', 'production', 'scissors', 'a-prod'], ['Price List', 'pricelist', 'rupee', 'a-pl'],
  ['Photo Upload', 'photo', 'camera', 'a-photo'], ['Accounts', 'accounts', 'chart', 'a-acc'], ['Tasks', 'tasks', 'check', 'a-tasks'], ['Parcels', 'parcels', 'box', 'a-parcels'],
  ['Sales', 'sales', 'users', 'a-sales'], ['Business Analysis', 'ba', 'chart', 'a-ba'], ['Customer App', 'customer', 'user', 'a-cust'], ['Vendor App', 'vendor', 'truck', 'a-vend']];
const S = { d: null, m: null, tab: 'home', sub: 'wait', chip: 'all', q: '', hq: '', off: false, rej: null, all: false };
let root = null, onHome = null, live = null;

const meLocal = () => { try { return JSON.parse(LS.get('ruh.me') || 'null') || {}; } catch { return {}; } };
/** the server apps this person may open (from ruh_me: apps with a level), in the home order */
export function myServerApps(me = meLocal()) { const a = me.apps || {}; return SERVER_APPS.filter(([n]) => a[n] && a[n] !== 'None'); }
/** links for the Apps tab: chip all | mine (my apps) | docs (Doc / Folder / Link rows); search on name and "what it does" */
export function appList(d, chip = 'all', q = '') {
  const k = q.trim().toLowerCase();
  return (d.apps || []).filter((a) => (chip === 'all' || (chip === 'mine' && a.mine) || (chip === 'docs' && a.type !== 'App'))
    && (!k || `${a.name} ${a.what || ''}`.toLowerCase().includes(k)));
}
/** a waiting request with its TEST decision (none in "Real only") */
const td = (a) => (viewReal() ? null : a.td);
/** waiting requests still open for me (TEST-decided ones are no longer counted) */
export const openWaiting = (d) => (d.waiting || []).filter((a) => !td(a));
/** the bell: open waiting + answers to my requests of the last 7 days + unseen "for your information" (Super Admin) */
export function bellItems(d, now = Date.now()) {
  const week = now - 7 * 864e5;
  return [...openWaiting(d).map((a) => ({ kind: 'wait', a })),
    ...(d.mine || []).filter((a) => a.status !== 'Pending' && Date.parse(a.dat || a.at) > week).map((a) => ({ kind: 'answer', a })),
    ...(d.info || []).filter((a) => !a.seen && !td(a)).map((a) => ({ kind: 'info', a }))];
}
const trainName = (t) => (lang() === 'hi' && t.hi) || (lang() === 'bn' && t.bn) || t.card;
const trainUrl = (t) => (lang() === 'hi' && t.hi_url) || (lang() === 'bn' && t.bn_url) || t.en_url;
const openBtn = (url) => (url ? `<button class="btn-main" data-url="${esc(url)}">${L('open')}</button>` : statusChip(L('noLink')));
const change = (a) => (a.field ? `${a.field}: ${a.old ?? '—'} → ${a.new ?? '—'}` : '');

function homeView(d) {
  const st = (s) => d.mine.filter((m) => m.status === s).length;
  const mine = myServerApps();
  const tiles = (d.apps || []).filter((a) => a.mine && a.url).slice(0, 6);
  return grid([
    mine.length ? card('ruh', 'home', L('serverApps'), `<div class="dquick">${mine.map(([n, w, ic]) =>
      `<button class="dq main" data-app="${esc(n)}">${icon(ic, 22)}<span>${esc(L(w))}</span></button>`).join('')}</div>`) : null,
    card('wait', 'bell', L('wait'), rows([{ n: openWaiting(d).length, label: L('appr'), go: 'appr:wait', tone: openWaiting(d).length ? 'rose' : '' }])),
    card('mine', 'inbox', L('mine'), rows([{ n: st('Pending'), label: L('Pending'), go: 'appr:mine' }, { n: st('Approved'), label: L('Approved'), go: 'appr:mine' },
      { n: st('Rejected'), label: L('Rejected'), go: 'appr:mine' }])),
    card('apps', 'list', L('googleApps'), (tiles.length ? `<div class="dquick">${tiles.map((a) => `<button class="dq" data-url="${esc(a.url)}"><span>${esc(fmtName(a.name))}</span></button>`).join('')}</div>` : '')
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
function waitCard(a, sup) {
  const t = td(a);
  return listCard({ title: `<b>${esc(fmtName(a.app || ''))}</b> · ${esc(a.what || '')}`,
    status: t ? statusChip(`${L('test')} · ${L(t.d)}`, TONE[t.d] || 'amber') : (a.test ? statusChip(L('test'), 'amber') : ''),
    main: t ? '' : `<button class="btn-main" data-dec="Approved" data-id="${esc(a.id)}">${L('approve')}</button>`,
    menu: menu('ap:' + a.id, t ? [sup ? { label: L('undo'), attr: `data-dec="Undo" data-id="${esc(a.id)}"` } : null]
      : [{ label: L('reject'), attr: `data-rej="${esc(a.id)}"`, bad: true }, sup ? null : { label: L('pass'), attr: `data-dec="Passed on" data-id="${esc(a.id)}"` }]),
    sub: esc(dots(a.by ? fmtName(a.by) : '', fmtDate(a.at), change(a), a.reason ? `${L('reason')}: ${a.reason}` : '', t && t.note ? t.note : '')) });
}
function rejectView(d) {
  const a = d.waiting.find((x) => x.id === S.rej) || {};
  return `<section class="card" style="display:grid;gap:12px"><div class="row2"><button data-rback>← ${L('back')}</button><b style="align-self:center">${L('reject')}</b></div>
    <div>${esc(dots(fmtName(a.app || ''), a.what || '', change(a)))}</div>
    <input id="rr" placeholder="${L('typeReason')}" autocomplete="off"><button class="btn-main big" data-rsave>${L('reject')}</button></section>`;
}
function allView(d) {
  const cut = S.allAt || new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 16);
  const lim = Date.parse(cut + ':00+05:30'), n = openWaiting(d).filter((a) => !a.test && Date.parse(a.at) <= lim).slice(0, 50).length;
  return `<section class="card" style="display:grid;gap:12px"><div class="row2"><button data-aback>← ${L('back')}</button><b style="align-self:center">${L('allBtn')}</b></div>
    <label style="display:grid;gap:4px"><span class="label">${L('upTo')}</span><input id="acut" type="datetime-local" value="${esc(cut)}"></label>
    <p><b>${n}</b> ${L('count')}</p><button class="btn-main big" data-asave ${n ? '' : 'disabled'}>${L('allBtn')}</button></section>`;
}
function apprView(d) {
  if (S.rej) return rejectView(d);
  if (S.all) return allView(d);
  const sup = d.me.super;
  const subs = [['wait', `${L('wait')} ${openWaiting(d).length}`], ['mine', `${L('mine')} ${d.mine.length}`], sup ? ['info', `${L('Info')} ${(d.info || []).filter((a) => !a.seen && !td(a)).length}`] : null].filter(Boolean);
  const body = S.sub === 'wait' ? d.waiting.map((a) => waitCard(a, sup)).join('')
    : S.sub === 'info' ? (d.info || []).map((a) => { const t = td(a); return listCard({ title: `<b>${esc(fmtName(a.app || ''))}</b> · ${esc(a.what || '')}`,
        status: a.seen ? statusChip(L('Seen'), 'green') : t ? statusChip(`${L('test')} · ${L('Seen')}`, 'green') : statusChip(L('news'), 'red'),
        main: a.seen || t ? '' : `<button class="btn-main" data-dec="Seen" data-id="${esc(a.id)}">${L('seen')}</button>`,
        sub: esc(dots(a.by ? fmtName(a.by) : '', fmtDate(a.at), change(a))) }); }).join('')
    : d.mine.map((a) => listCard({ title: `<b>${esc(fmtName(a.app || ''))}</b> · ${esc(a.what || '')}`,
        status: statusChip(L(a.status || 'Pending') || a.status, TONE[a.status || 'Pending'] || ''),
        sub: esc(dots(a.by ? fmtName(a.by) : '', fmtDate(a.at), a.note || '')) })).join('');
  return `<div class="chips">${subs.map(([k, n]) => `<button class="chip${S.sub === k ? ' on' : ''}" data-sub="${k}">${esc(n)}</button>`).join('')}
      ${sup && S.sub === 'wait' && openWaiting(d).length ? `<button class="chip" data-all>${L('allBtn')}</button>` : ''}</div>
    ${howTo(L('howAppr'))}<div class="list">${body || `<p class="muted">${L('none')}</p>`}</div>`;
}
function bellView(d) {
  const items = bellItems(d);
  return `<div class="list">${items.map(({ kind, a }) => listCard({ title: `<b>${esc(fmtName(a.app || ''))}</b> · ${esc(a.what || '')}`,
    status: kind === 'wait' ? statusChip(L('wait'), 'amber') : kind === 'info' ? statusChip(L('Info'), 'red') : statusChip(L(a.status) || a.status, TONE[a.status] || ''),
    main: `<button class="btn-main" data-goto="${kind === 'wait' ? 'wait' : kind === 'info' ? 'info' : 'mine'}">${L('open')}</button>`,
    sub: esc(dots(fmtDate(a.dat || a.at), fmtTime(a.dat || a.at))) })).join('') || `<p class="muted">${L('none')}</p>`}</div>`;
}
function trainView(d) {
  return `<div class="list">${d.training.map((t) => listCard({ title: `<b>${esc(trainName(t))}</b>`, main: openBtn(trainUrl(t)) })).join('') || `<p class="muted">${L('none')}</p>`}</div>`;
}
function helpView() {
  const m = S.m; if (!m) return `<p class="muted">${L('loading')}</p>`;
  const k = S.hq.trim().toLowerCase();
  const list = m.help.filter((h) => !k || `${h.q} ${h.a} ${h.hi || ''} ${h.bn || ''} ${h.k || ''} ${h.app || ''}`.toLowerCase().includes(k)).slice(0, 60);
  return `<input id="hq" type="search" placeholder="${L('search')}" value="${esc(S.hq)}"><div class="list" data-hlist>${list.map((h) =>
    `<details class="card"><summary><b>${esc(h.q)}</b> <span class="muted">${esc(h.app || '')}</span></summary><p>${esc((lang() === 'hi' && h.hi) || (lang() === 'bn' && h.bn) || h.a)}</p></details>`).join('') || `<p class="muted">${L('none')}</p>`}</div>`;
}

const loadMore = () => rpc('ruh_ml_more').then((m) => { S.m = m; draw(); }).catch(() => {});
async function decide(id, decision, note, btn) {
  try {
    const r = await save('ruh_ml_decide', { p_id: id, p_decision: decision, p_note: note || null }, btn);
    if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
    toast(L('saved')); S.rej = null; S.d = await rpc('ruh_ml_data'); draw();
  } catch (e) { toast(String(e.message || e), true); }
}
/** opens a server app from the home: back to the Ruh app list (main.js), then the same tap as its Home button */
function openApp(name) {
  const a = SERVER_APPS.find(([n]) => n === name); if (!a) return;
  live && live.stop(); onHome && onHome();
  const b = document.getElementById(a[3]); if (b) b.click();
}

function draw() {
  if (!root) return;
  const d = S.d, sup = !!(d && d.me.super);
  setTitle('Ruh home', { home: 'Home', apps: 'Apps', appr: 'Approvals', train: 'Training', people: 'People', lists: 'Lists', help: 'Help', bell: 'Notifications' }[S.tab]);
  const nav = [{ key: 'home', name: L('home'), ic: 'home' }, { key: 'apps', name: L('apps'), ic: 'list' },
    { key: 'appr', name: L('appr'), ic: 'check', n: d ? openWaiting(d).length : 0 }, d && d.training.length ? { key: 'train', name: L('train'), ic: 'file' } : null,
    { key: 'people', name: L('people'), ic: 'users' }, sup ? { key: 'lists', name: L('lists'), ic: 'archive' } : null, { key: 'help', name: L('help'), ic: 'search' }].filter(Boolean);
  const views = { home: homeView, apps: appsView, appr: apprView, train: trainView, bell: bellView, help: helpView,
    people: () => peopleView(S.m, sup), lists: () => (sup ? listsView() : '') };
  const body = !d ? `<p class="muted">${L('loading')}</p>` : (views[S.tab] || homeView)(d);
  const n = d ? bellItems(d).length : 0;
  root.innerHTML = `${topBar({ title: L('title'), me: d ? d.me.name : '', live: !S.off, bell: 'data-bell="1"', n })}
    <main style="padding:16px;max-width:1180px;margin:0 auto;display:grid;gap:var(--gap)">
      ${S.off ? `<div class="msg">${L('offline')}</div>` : ''}${navHtml(nav, S.tab === 'bell' ? '' : S.tab)}${body}</main>`;
  root.querySelectorAll('[data-tab]').forEach((b) => b.onclick = () => { S.tab = b.dataset.tab; S.rej = null; S.all = false; draw();
    if (['people', 'help'].includes(S.tab) && !S.m) loadMore(); });
  const hq = root.querySelector('#hq');
  if (hq) hq.oninput = () => { S.hq = hq.value; const tmp = document.createElement('div'); tmp.innerHTML = helpView(); root.querySelector('[data-hlist]').replaceWith(tmp.querySelector('[data-hlist]')); };
  root.querySelectorAll('[data-chip]').forEach((b) => b.onclick = () => { S.chip = b.dataset.chip; draw(); });
  root.querySelectorAll('[data-sub]').forEach((b) => b.onclick = () => { S.sub = b.dataset.sub; draw(); });
  root.querySelectorAll('[data-bell]').forEach((b) => b.onclick = () => { S.tab = 'bell'; draw(); });
  root.querySelectorAll('[data-goto]').forEach((b) => b.onclick = () => { S.tab = 'appr'; S.sub = b.dataset.goto; draw(); });
  root.querySelectorAll('[data-app]').forEach((b) => b.onclick = () => openApp(b.dataset.app));
  root.querySelectorAll('[data-dec]').forEach((b) => b.onclick = () => decide(b.dataset.id, b.dataset.dec, null, b));
  root.querySelectorAll('[data-rej]').forEach((b) => b.onclick = () => { S.rej = b.dataset.rej; draw(); });
  const rb = root.querySelector('[data-rback]'); if (rb) rb.onclick = () => { S.rej = null; draw(); };
  const rs = root.querySelector('[data-rsave]'); if (rs) rs.onclick = () => decide(S.rej, 'Rejected', root.querySelector('#rr').value, rs);
  const al = root.querySelector('[data-all]'); if (al) al.onclick = () => { S.all = true; S.allAt = null; draw(); };
  const ab = root.querySelector('[data-aback]'); if (ab) ab.onclick = () => { S.all = false; draw(); };
  const ac = root.querySelector('#acut'); if (ac) ac.onchange = () => { S.allAt = ac.value; draw(); };
  const as = root.querySelector('[data-asave]');
  if (as) as.onclick = async () => {
    if (!(await sure(L('sureAll')))) return;
    try {
      const r = await save('ruh_ml_approve_all', { p_before: new Date(Date.parse((S.allAt || root.querySelector('#acut').value) + ':00+05:30')).toISOString() }, as);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(`${L('saved')} · ${r.n}`); S.all = false; S.d = await rpc('ruh_ml_data'); draw();
    } catch (e) { toast(String(e.message || e), true); }
  };
  root.onclick = (e) => { const b = e.target.closest('[data-url]'); if (b) window.open(b.dataset.url, '_blank', 'noopener'); };   // links open in a new tab
  const q = root.querySelector('#mq');
  if (q) q.oninput = () => { S.q = q.value; const tmp = document.createElement('div'); tmp.innerHTML = appsView(S.d); root.querySelector('[data-list]').replaceWith(tmp.querySelector('[data-list]')); };
  if (S.tab === 'people') wirePeople(root, sup, draw);
  if (S.tab === 'lists' && sup) wireLists(root, draw);
  wireDash(root, (g) => { const [tab, sub] = g.split(':'); S.tab = tab; if (sub) S.sub = sub; draw(); });
  wireMenus(root, draw);
  const oh = root.querySelector('#oh'); if (oh) oh.onclick = () => { live && live.stop(); onHome && onHome(); };
}

/** Opens Ruh home (Master Links) inside el; goHome goes back to the app list. */
export function openMasterLinks(el, goHome) {
  root = el; onHome = goHome;
  draw();
  live && live.stop();
  const typing = () => { const a = document.activeElement; return !!(a && root.contains(a) && /^(INPUT|SELECT|TEXTAREA)$/.test(a.tagName)); };
  live = liveData({ key: 'ruh.ml.data', load: () => rpc('ruh_ml_data'), version: () => rpc('ruh_ml_ver'),
    onData: (d) => { S.d = d; S.off = false; draw(); }, onLive: (ok) => { if (S.off === ok) { S.off = !ok; draw(); } },
    busy: () => typing() || !!S.rej || S.all || peopleBusy() || listsBusy() });
  return live;
}
