// Ruh home — People (Rulebook – Master Links b/c). Everyone: My role, Team, People (read-only, server filters who you see).
// Super Admin: the person editor (name, level, departments, heads, ticks, language, email, note, app levels), Add, Reset password,
// Ask for own password, Switch off / on, Archive / Restore. Parallel run: every change is a TEST copy on the server
// (masterlinks.test_*); the Google Master Links stays the real one. Passwords and PINs are never shown — only Reset.
import { rpc } from '../../shared/auth.js';
import { pick, lang, t as w } from '../../shared/words.js';
import { menu, listCard, statusChip, dots, howTo, wireMenus } from '../../shared/clean.js';
import { skel, empty, seg, ic, av } from './look.js';
import { save } from '../../shared/save.js';
import { toast, sure } from '../../shared/ui.js';
import { viewReal } from '../../shared/config.js';
import { fmtName, fmtDate } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { accessView, wireAccess, accessBusy } from './access.js';
import { loginsView, wireLogins, loginsBusy, LOGINS_TITLE } from './logins.js';

const W = {
  en: { mgTitle: 'Managing people', mgCan: 'Can manage people', mgHow: 'ON = may manage people below, inside the scope.', mgScope: 'Scope', mgAll: 'All departments', mgOwn: 'Own department', mgJob: 'Title', pinBtn: 'Reset PIN / Set new PIN', pinNew: 'New PIN (6 or more). Empty = make one', pinSet: 'Set PIN', pinDone: 'New PIN is working now', pinTell: 'Tell the person yourself. Nothing is sent.', pinOnce: 'Shown once', pinClose: 'Done', people: 'People', team: 'Team', role: 'My role', heads: 'Heads', reports: 'Reports to', off: 'Switched off', arch: 'Archived', target: 'Target',
    Checklist: 'Checklist', SOP: 'SOP', kpi: 'KPI', checklist: 'Checklist', sop: 'SOP', dept: 'Department', none: 'Nothing here', loading: 'Loading…', changeIn: 'Change people in the Google app for now.',
    edit: 'Edit', add: 'Add person', search: 'Search', save: 'Save', back: 'Back', name: 'Name', user: 'Username', level: 'Position (tag only)', more: 'More departments',
    ticks: 'Ticks', lang: 'Language', email: 'Email', phone: 'Phone', note: 'Work note', apps: 'App levels', reset: 'Reset password', remove: 'Remove access', powers: 'Powers', byLevel: 'from the level', pwHelp: 'Tap: ✓ yes · ✕ no · tap again = from the level (·).', viewAs: 'View as', openOnly: 'Open only', noApps: 'No apps',  noAnswer: 'No answer from the server. Check the internet and tap Save again.', own: 'Ask for own password',
    swOff: 'Switch off', swOn: 'Switch on', archive: 'Archive', restore: 'Restore', saved: 'Saved · TEST', test: 'TEST', last: 'Last sign-in',
    sureReset: 'Reset the password?', sureOwn: 'Ask for own password at next sign-in?', sureOff: 'Switch this person off?', sureArch: 'Move this person to Archive?',
    showArch: 'Archived', howPeople: 'Changes are TEST copies. The Google app stays the real one.', noneLvl: '—' },
  hi: { mgTitle: 'लोगों को सँभालना', mgCan: 'लोगों को सँभाल सकते हैं', mgHow: 'चालू = अपने से नीचे और दायरे के लोगों को सँभाल सकते हैं।', mgScope: 'दायरा', mgAll: 'सभी विभाग', mgOwn: 'अपना विभाग', mgJob: 'पद', pinBtn: 'पिन रीसेट / नया पिन', pinNew: 'नया पिन (6 या ज़्यादा)। खाली = अपने आप बनेगा', pinSet: 'पिन सेट करें', pinDone: 'नया पिन अब चालू है', pinTell: 'व्यक्ति को खुद बताएँ। कुछ भेजा नहीं जाता।', pinOnce: 'एक बार दिखेगा', pinClose: 'हो गया', people: 'लोग', team: 'टीम', role: 'मेरा काम', heads: 'हेड', reports: 'किसको रिपोर्ट', off: 'बंद', arch: 'आर्काइव', target: 'लक्ष्य',
    Checklist: 'चेकलिस्ट', SOP: 'SOP', kpi: 'KPI', checklist: 'चेकलिस्ट', sop: 'SOP', dept: 'विभाग', none: 'यहाँ कुछ नहीं', loading: 'लोड हो रहा है…', changeIn: 'अभी लोगों में बदलाव Google ऐप में करें।',
    edit: 'बदलें', add: 'व्यक्ति जोड़ें', search: 'खोजें', save: 'सेव', back: 'वापस', name: 'नाम', user: 'यूज़रनेम', level: 'पद (सिर्फ़ टैग)', more: 'और विभाग',
    ticks: 'टिक', lang: 'भाषा', email: 'ईमेल', phone: 'फ़ोन', note: 'काम का नोट', apps: 'ऐप लेवल', reset: 'पासवर्ड रीसेट', remove: 'ऐक्सेस हटाएँ', powers: 'अधिकार', byLevel: 'लेवल से', pwHelp: 'छुएँ: ✓ हाँ · ✕ नहीं · फिर छुएँ = लेवल से (·)।', viewAs: 'उसकी नज़र से देखें', openOnly: 'सिर्फ़ खोलना', noApps: 'कोई ऐप नहीं',  noAnswer: 'सर्वर से जवाब नहीं आया। इंटरनेट देखें और फिर से सेव दबाएँ।', own: 'खुद पासवर्ड बनवाएँ',
    swOff: 'बंद करें', swOn: 'चालू करें', archive: 'आर्काइव', restore: 'वापस लाएँ', saved: 'सेव · टेस्ट', test: 'टेस्ट', last: 'आखिरी लॉगिन',
    sureReset: 'पासवर्ड रीसेट करें?', sureOwn: 'अगली बार खुद पासवर्ड बनवाएँ?', sureOff: 'इस व्यक्ति को बंद करें?', sureArch: 'इस व्यक्ति को आर्काइव करें?',
    showArch: 'आर्काइव', howPeople: 'बदलाव टेस्ट कॉपी हैं। असली Google ऐप ही है।', noneLvl: '—' },
  bn: { mgTitle: 'লোক পরিচালনা', mgCan: 'লোক পরিচালনা করতে পারেন', mgHow: 'চালু = নিজের নিচের ও আওতার লোকদের পরিচালনা করতে পারেন।', mgScope: 'আওতা', mgAll: 'সব বিভাগ', mgOwn: 'নিজের বিভাগ', mgJob: 'পদ', pinBtn: 'পিন রিসেট / নতুন পিন', pinNew: 'নতুন পিন (৬ বা বেশি)। ফাঁকা = নিজে তৈরি হবে', pinSet: 'পিন সেট করুন', pinDone: 'নতুন পিন এখন চালু', pinTell: 'ব্যক্তিকে নিজে জানান। কিছু পাঠানো হয় না।', pinOnce: 'একবার দেখাবে', pinClose: 'হয়ে গেছে', people: 'লোক', team: 'টিম', role: 'আমার কাজ', heads: 'হেড', reports: 'কাকে রিপোর্ট', off: 'বন্ধ', arch: 'আর্কাইভ', target: 'লক্ষ্য',
    Checklist: 'চেকলিস্ট', SOP: 'SOP', kpi: 'KPI', checklist: 'চেকলিস্ট', sop: 'SOP', dept: 'বিভাগ', none: 'এখানে কিছু নেই', loading: 'লোড হচ্ছে…', changeIn: 'এখন লোকের বদল Google অ্যাপে করুন।',
    edit: 'বদলান', add: 'লোক যোগ', search: 'খুঁজুন', save: 'সেভ', back: 'ফিরে যান', name: 'নাম', user: 'ইউজারনেম', level: 'পদ (শুধু ট্যাগ)', more: 'আরও বিভাগ',
    ticks: 'টিক', lang: 'ভাষা', email: 'ইমেল', phone: 'ফোন', note: 'কাজের নোট', apps: 'অ্যাপ লেভেল', reset: 'পাসওয়ার্ড রিসেট', remove: 'অ্যাক্সেস সরান', powers: 'অধিকার', byLevel: 'লেভেল থেকে', pwHelp: 'ছুঁন: ✓ হ্যাঁ · ✕ না · আবার ছুঁলে = লেভেল থেকে (·)।', viewAs: 'তার চোখে দেখুন', openOnly: 'শুধু খোলা', noApps: 'কোনো অ্যাপ নেই',  noAnswer: 'সার্ভার থেকে উত্তর আসেনি। ইন্টারনেট দেখে আবার সেভ চাপুন।', own: 'নিজে পাসওয়ার্ড বানাতে বলুন',
    swOff: 'বন্ধ করুন', swOn: 'চালু করুন', archive: 'আর্কাইভ', restore: 'ফিরিয়ে আনুন', saved: 'সেভ · টেস্ট', test: 'টেস্ট', last: 'শেষ লগইন',
    sureReset: 'পাসওয়ার্ড রিসেট করবেন?', sureOwn: 'পরের বার নিজে পাসওয়ার্ড বানাতে বলবেন?', sureOff: 'এই লোককে বন্ধ করবেন?', sureArch: 'এই লোককে আর্কাইভ করবেন?',
    showArch: 'আর্কাইভ', howPeople: 'বদল টেস্ট কপি। আসল Google অ্যাপই।', noneLvl: '—' },
};
export const L = pick(W);
// Ruh Team extras (Ankit 22 Dec 2026): the area is "Ruh Team"; two new sub-tabs — Logins (logins.js) and Powers & Terms.
const T2 = { en: { powt: 'Powers & Terms', powLevels: 'Level powers', powLevelsSub: 'What each level can do across the apps', powDeal: 'Deal terms', powDealSub: "Owners only — set on each party's card" },
  hi: { powt: 'अधिकार और शर्तें', powLevels: 'लेवल के अधिकार', powLevelsSub: 'हर लेवल ऐप में क्या कर सकता है', powDeal: 'डील की शर्तें', powDealSub: 'सिर्फ़ मालिक — हर पार्टी के कार्ड पर' },
  bn: { powt: 'অধিকার ও শর্ত', powLevels: 'লেভেলের অধিকার', powLevelsSub: 'প্রতিটি লেভেল অ্যাপে কী করতে পারে', powDeal: 'ডিলের শর্ত', powDealSub: 'শুধু মালিক — প্রতিটি পার্টির কার্ডে' } };
const L2 = (k) => (T2[lang()] || T2.en)[k] || T2.en[k];
const LANGS = ['English', 'Hindi', 'Bengali'];
/** screen version: the server refuses saves from a screen older than masterlinks.config min_cv, and index.js updates an old screen on open */
export const ML_CV = 4;
const APP_LEVELS = ['None', 'Super Admin', 'Owner', 'General Manager', 'Department Head', 'Staff', 'Viewer'];
const P = { who: 'role', q: '', arch: false, edit: null, d: null, opened: 0, pwList: null, pw: null, pwEdit: {}, pwOpen: '', view: null };

/** a person as shown: the TEST copy over the real row ("Real only" view = the real row) */
export function shown(p) {
  if (!p.test || viewReal()) return { ...p, isTest: false };
  const t = p.test;
  return { ...p, n: t.name ?? p.n, level: t.level ?? p.level, dept: t.dept !== undefined ? t.dept : p.dept, more: t.more ?? p.more, heads: t.heads ?? p.heads,
    ticks: t.ticks ?? p.ticks, lang: t.lang ?? p.lang, email: t.email !== undefined ? t.email : p.email, phone: t.phone !== undefined ? t.phone : p.phone, note: t.note !== undefined ? t.note : p.note,
    apps: t.apps ?? p.apps, active: t.active ?? p.active, archived: t.archived ?? p.archived, isTest: true };
}
/** the people list for the Super Admin: search on name / username / department; archived only when asked */
export function peopleList(list, q = '', arch = false) {
  const k = q.trim().toLowerCase();
  return list.map(shown).filter((p) => (arch ? p.archived : !p.archived) && (!p.new || !viewReal())
    && (!k || `${p.n || ''} ${p.u} ${p.dept || ''} ${p.level || ''}`.toLowerCase().includes(k)));
}
// tick names in Hindi / Bengali when the list has none (core.ticks has English only — T4 02:46); English from the list
const TICK = { hi: { aiphoto: 'AI कैटलॉग फोटो बनाएँ', check: 'सुधार रिक्वेस्ट जाँचें', download: 'रिपोर्ट डाउनलोड', edit: 'सेव डेटा बदलें', hub: 'रूह होम दिखाएँ',
    other: 'दूसरे विभाग में काम', rates: 'रेट और पैसे देखें', upload: 'Excel फ़ाइल अपलोड', vendors: 'वेंडर के नाम और जानकारी देखें', qc: 'QC जाँच करें' },
  bn: { aiphoto: 'AI ক্যাটালগ ছবি বানান', check: 'সংশোধনের অনুরোধ দেখুন', download: 'রিপোর্ট ডাউনলোড', edit: 'সেভ ডেটা বদলান', hub: 'রুহ হোম দেখান',
    other: 'অন্য বিভাগে কাজ', rates: 'রেট ও টাকা দেখুন', upload: 'Excel ফাইল আপলোড', vendors: 'ভেন্ডরের নাম ও তথ্য দেখুন', qc: 'QC চেক করুন' } };
const tickName = (d, id) => { const t = (d.ticks || []).find((x) => x.id === id), l = lang();
  return (t && ((l === 'hi' && t.hi) || (l === 'bn' && t.bn))) || (TICK[l] && TICK[l][id]) || (t && t.en) || id; };
const itemText = (r) => (lang() === 'hi' && r.hi) || (lang() === 'bn' && r.bn) || r.item;

// ---------- read-only views (everyone) ----------
function readPeople(m) {
  return `${howTo(esc(L('changeIn')))}<div class="list">${m.people.map((p) => listCard({ title: `${av(fmtName(p.n))}<b>${esc(fmtName(p.n))}</b>`,
    status: (p.active ? '' : statusChip(L('off'), 'red')) + statusChip(p.level || ''),
    sub: esc(dots(p.dept || '', p.job || '', p.heads.length ? `${L('heads')}: ${p.heads.join(', ')}` : '')),
    extra: p.apps ? `<div class="lc-2 muted">${esc(Object.entries(p.apps).map(([a, l]) => `${a}: ${l}`).join(' · '))}</div>` : '' })).join('')}</div>${m.people.length ? '' : empty(L('none'))}`;
}
function teamView(m) {
  const by = {}; m.positions.forEach((x) => (by[x.dept || '—'] = by[x.dept || '—'] || []).push(x));
  return Object.keys(by).sort().map((k) => `<section class="card"><h3 class="ml-h3">${ic('users')}${esc(k)}</h3>${by[k].map((x) =>
    `<div class="ag-todo"><b>${esc(x.title)}</b> · ${esc(dots(x.person ? fmtName(x.person) : '—', x.level || '', x.reports_to ? `${L('reports')} ${x.reports_to}` : ''))}</div>`).join('')}</section>`).join('')
    + `<section class="card"><h3 class="ml-h3">${ic('home')}${L('dept')}</h3>${m.departments.map((d) => `<div class="ag-todo"><b>${esc(d.name)}</b>${d.apps ? ' · ' + esc(String(d.apps)) : ''}</div>`).join('')}</section>`;
}
function roleView(m) {
  const by = {}; m.role.forEach((r) => (by[r.kind || 'SOP'] = by[r.kind || 'SOP'] || []).push(r));
  return Object.keys(by).map((k) => `<section class="card"><h3 class="keepcase ml-h3">${ic(/kpi/i.test(k) ? 'chart' : /check/i.test(k) ? 'check' : 'file')}${esc(L(k) || k)}</h3>${by[k].map((r) =>
    `<div class="ag-todo">${esc(itemText(r))}<div class="muted">${esc(dots(r.dept || '', r.staff_name || (r.staff ? fmtName(r.staff) : ''), r.when || '', r.target ? `${L('target')} ${r.target}` : ''))}</div></div>`).join('')}</section>`).join('')
    || empty(L('none'));
}

// ---------- Super Admin: list + editor ----------
function superList(d) {
  const list = peopleList(d.people, P.q, P.arch);
  return `<div class="ml-bar"><input id="pq" type="search" placeholder="${L('search')}" value="${esc(P.q)}"><button class="chip${P.arch ? ' on' : ''}" data-parch>${L('showArch')}</button>${howTo(esc(L('howPeople')))}<button class="btn-main" data-padd>+ ${L('add')}</button></div>
    <div class="list" data-plist>${list.map((p) => listCard({ title: `${av(fmtName(p.n || p.u))}<b>${esc(fmtName(p.n || p.u))}</b>`,
      status: (p.isTest ? statusChip(L('test'), 'amber') : '') + (p.active ? '' : statusChip(L('off'), 'red')) + (p.archived ? statusChip(L('arch'), 'red') : '') + statusChip(p.level || ''),
      main: `<button class="btn-main" data-pedit="${esc(p.u)}">${L('edit')}</button>`,
      menu: menu('pp:' + p.u, [{ label: L('reset'), attr: `data-pact="reset" data-u="${esc(p.u)}"` }, { label: L('own'), attr: `data-pact="own" data-u="${esc(p.u)}"` },
        p.active ? { label: L('swOff'), attr: `data-pact="off" data-u="${esc(p.u)}"`, bad: true } : { label: L('swOn'), attr: `data-pact="on" data-u="${esc(p.u)}"` },
        p.archived ? { label: L('restore'), attr: `data-pact="restore" data-u="${esc(p.u)}"` } : { label: L('archive'), attr: `data-pact="archive" data-u="${esc(p.u)}"`, bad: true }]),
      sub: esc(dots(p.u, p.dept || '', p.last ? `${L('last')} ${fmtDate(p.last)}` : '', p.note || '')) })).join('') || empty(L('none'))}</div>`;
}
const chipSet = (name, all, on, label = (x) => x) => `<div class="chips" data-set="${name}">${all.map((x) =>
  `<button type="button" class="chip${on.includes(x) ? ' on' : ''}" data-v="${esc(x)}" aria-pressed="${on.includes(x)}">${esc(label(x))}</button>`).join('')}</div>`;
const opt = (list, cur, blank) => (blank ? `<option value="">—</option>` : '') + list.map((x) => `<option value="${esc(x)}"${x === cur ? ' selected' : ''}>${esc(x)}</option>`).join('');
const field = (label, html) => `<label style="display:grid;gap:4px"><span class="label">${esc(label)}</span>${html}</label>`;
/** app level choices: the six levels, plus the person's saved level when it is an old name (Employee, Manager, Admin) — the
 *  select must always show what is saved, never fall back to "None" (C1 03:43: synced people showed None everywhere) */
export const levelOpts = (cur) => opt(APP_LEVELS.includes(cur) ? APP_LEVELS : [...APP_LEVELS, cur], cur);
// ---------- Powers per app (Ankit's allot rule 09:10) ----------
// Each app's powers (core.app_powers) can be Yes / No for this person, or follow the level (default). Saved in
// core.app_access.extra.ticks — what core.can() and the screens (shared/can.js) read. Old level names map to the six.
const OLDLV = { Employee: 'Staff', Manager: 'Department Head', Admin: 'General Manager' };
const pwName = (a) => String(a || '').replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const pwState = (app, a) => { const e = P.pwEdit[app]; if (e && a in e) return e[a];
  const src = (!viewReal() && P.pw && P.pw.test[app]) || (P.pw && P.pw.real[app]) || {}; return src[a] || ''; };
function powersBox(app, level) {
  const list = (P.pwList || {})[app]; if (!list || !list.length || !level || level === 'None') return '';
  const lv = OLDLV[level] || level;
  return `<details class="ml-pw" data-pwapp="${esc(app)}"${P.pwOpen === app ? ' open' : ''}><summary>${L('powers')} · ${list.length}</summary><div class="chips">${list.map((x) => {
    const st = pwState(app, x.a), def = !!(x.d || {})[lv], on = st === 'yes' || (st === '' && def);
    return `<button type="button" class="chip${on ? ' on' : ''}${st ? '' : ' def'}" data-pw="${esc(x.a)}" data-app2="${esc(app)}" title="${st ? '' : L('byLevel')}">${on ? '✓' : '✕'} ${esc(pwName(x.a))}${st ? '' : ' ·'}</button>`; }).join('')}</div>
    <p class="muted">${L('pwHelp')}</p></details>`;
}
function viewAs() {
  const v = P.view;
  const head = `<div class="ml-head"><button data-vback aria-label="${L('back')}">←</button><b>${L('viewAs')}: ${esc(v ? fmtName(v.n) : '')}</b></div>`;
  if (!v) return `<section class="card">${head}${skel()}</section>`;
  return `<section class="card" style="display:grid;gap:10px">${head}${v.active ? '' : statusChip(L('off'), 'red')}
    ${v.apps.length ? v.apps.map((a) => `<div class="ag-todo"><b>${esc(a.app)}</b> · ${esc(a.level)}<div class="chips">${(a.can || []).map((c) => `<span class="chip on">${esc(pwName(c))}</span>`).join('') || `<span class="muted">${L('openOnly')}</span>`}</div></div>`).join('') : empty(L('noApps'))}</section>`;
}
/** Ankit 2 Dec 08:36: Level (above) + Scope + 'Can manage people'. Each tap saves at once; the server checks ladder + scope. */
function manageBox(d, p) {
  const sc = p.scope || [], all = sc.includes('*'), allOk = !!d.super || (d.my_scope || []).includes('*');
  return `<div class="card" data-mg style="display:grid;gap:8px;background:var(--cream, #fbf9f5)"><b>${L('mgTitle')}</b>${p.job ? `<small class="muted">${L('mgJob')}: <b>${esc(p.job)}</b></small>` : ''}
    <label style="display:flex;gap:10px;align-items:center;min-height:44px;font-weight:600"><input type="checkbox" data-mgcan ${p.can_manage ? 'checked' : ''} style="width:26px;height:26px"> ${L('mgCan')}</label>
    <small class="muted">${L('mgHow')}</small><span class="label">${L('mgScope')}</span>
    <div class="chips">${allOk || all ? `<button type="button" class="chip${all ? ' on' : ''}" data-mgsc="*" ${allOk ? '' : 'disabled'}>${L('mgAll')}</button>` : ''}
      ${(d.depts || []).map((x) => `<button type="button" class="chip${!all && sc.includes(x) ? ' on' : ''}" data-mgsc="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    ${!all && !sc.length ? `<small class="muted">${L('mgOwn')}: ${esc(p.dept || '—')}</small>` : ''}</div>`;
}
function editor(d) {
  const p0 = P.edit === '+' ? { u: '', n: '', level: 'Staff', dept: '', more: [], heads: [], ticks: [], lang: 'English', email: '', phone: '', note: '', apps: {}, new: true }
    : shown(d.people.find((x) => x.u === P.edit) || {});
  const k = P.keep && P.keep.u === P.edit ? P.keep.t : null;   // values typed / picked before a redraw inside the editor
  const p = k ? { ...p0, u: p0.new ? k.u : p0.u, n: k.name, level: k.level, dept: k.dept, more: k.more, heads: k.heads, ticks: k.ticks, lang: k.lang, email: k.email, phone: k.phone, note: k.note, apps: k.apps } : p0;
  const apps = [...new Set([...(d.apps || []), ...Object.keys(p.apps || {})])].sort();
  return `<section class="card" data-ped style="display:grid;gap:12px">
    <div class="ml-head"><button data-pback aria-label="${L('back')}">←</button><b>${esc(p.new ? L('add') : fmtName(p.n || p.u))}</b>${p.new ? '' : `<button data-viewas="${esc(p.u)}">${L('viewAs')}</button>`}</div>
    ${field(L('name'), `<input name="name" value="${esc(p.n || '')}" autocomplete="off">`)}
    ${field(L('user'), `<input name="u" value="${esc(p.u)}" autocomplete="off" ${p.new ? '' : 'readonly'}>`)}
    ${field(L('level'), `<select name="level">${opt(d.levels || [], p.level)}</select>`)}
    ${field(L('dept'), `<select name="dept">${opt(d.depts || [], p.dept, true)}</select>`)}
    <details data-padv><summary>${L('more')} · ${L('heads')}</summary>${field(L('more'), chipSet('more', d.depts || [], p.more || []))}
    ${field(L('heads'), chipSet('heads', d.depts || [], p.heads || []))}</details>
    <div hidden>${chipSet('ticks', (d.ticks || []).map((t) => t.id), p.ticks || [], (id) => tickName(d, id))}</div>
    ${field(L('lang'), `<select name="lang">${opt(LANGS, p.lang || 'English')}</select>`)}
    ${field(L('email'), `<input name="email" type="email" value="${esc(p.email || '')}" autocomplete="off">`)}
    ${field(L('phone'), `<input name="phone" inputmode="tel" value="${esc(p.phone || '')}" autocomplete="off">`)}
    ${field(L('note'), `<input name="note" value="${esc(p.note || '')}" autocomplete="off">`)}
    <small class="muted" data-pedacc>${esc(ACW[lang()] || ACW.en)}: ${esc(ACH[lang()] || ACH.en)}</small>
    ${P.edit && P.edit !== '+' ? `<button class="chip" style="width:100%;min-height:48px;justify-content:center;font-weight:600" data-pact="reset" data-u="${esc(P.edit)}">${L('pinBtn')}</button>` : ''}
    <button class="btn-main big" data-psave>${L('save')}</button></section>`;
}
function readForm(root, isNew) {
  const f = root.querySelector('[data-ped]'); const v = (n) => f.querySelector(`[name="${n}"]`).value;
  const set = (n) => [...f.querySelectorAll(`[data-set="${n}"] .chip.on`)].map((b) => b.dataset.v);
  // send an app only when it has a level now or had one before ("None" after a level = remove that app); None → None is left out
  const apps = {}; f.querySelectorAll('select[data-lvl]').forEach((s) => { if (s.value !== 'None' || s.dataset.was !== 'None') apps[s.dataset.lvl] = s.value; });
  return { u: v('u').trim(), name: v('name'), level: v('level'), dept: v('dept'), more: set('more'), heads: set('heads'), ticks: set('ticks'),
    lang: v('lang'), email: v('email'), phone: v('phone'), note: v('note'), apps, new: !!isNew, cv: ML_CV, t: P.opened };   // cv = screen version: the server refuses access removals from an old screen (C1 05:05)
}

/** a save that never answers must not leave Save dead (Ankit 08:53, "edit not happening"): after 20 s the person gets a plain
 *  message and the next tap can try again. Each opening of the editor is its own entry (t), so one stuck save never blocks the next. */
const NO_ANSWER = 20000;
function within(p) { let tm; return Promise.race([p, new Promise((_, no) => { tm = setTimeout(() => no(new Error(L('noAnswer'))), NO_ANSWER); })]).finally(() => clearTimeout(tm)); }

/** People tab. me.super decides editor or read-only. redraw = draw the whole screen again. */
const ACW = { en: 'Access', hi: 'ऐक्सेस', bn: 'অ্যাক্সেস' };
const ACH = { en: 'apps and levels are set in People > Access.', hi: 'ऐप और लेवल People > Access में तय होते हैं।', bn: 'অ্যাপ ও লেভেল People > Access-এ ঠিক হয়।' };
// Powers & Terms: links to the existing screens (level powers under Setup; deal terms on each party's card) — no data moved
function powTermsView(isSuper) {
  const row = (go, t, s) => `<button type="button" data-rc="${esc(go)}" style="display:block;width:100%;text-align:left;background:#fff;border:1px solid var(--line,#eee);border-radius:12px;padding:14px;margin:0 0 10px;min-height:56px;font:inherit;color:inherit"><b>${esc(t)}</b><br><small class="muted">${esc(s)}</small></button>`;
  return `<div style="margin-top:10px">${isSuper ? row('setup:levels', L2('powLevels'), L2('powLevelsSub')) : ''}${row('tab:directory', L2('powDeal'), L2('powDealSub'))}</div>`;
}
export function peopleView(m, isSuper, owner) {
  if (isSuper && P.view !== null && P.edit) return viewAs();
  if (isSuper && P.d && P.edit) return editor(P.d);
  const tabs = [['role', L('role')], ['people', isSuper ? ({ en: 'Role cards', hi: 'रोल कार्ड', bn: 'রোল কার্ড' }[lang()] || 'Role cards') : L('people')], ['team', L('team')],
    owner ? ['access', ACW[lang()] || ACW.en] : null, owner ? ['logins', LOGINS_TITLE()] : null, owner ? ['powterms', L2('powt')] : null];
  if (['access', 'logins', 'powterms'].includes(P.who) && !owner) P.who = 'people';
  const chips = seg('who', tabs, P.who);
  if (P.who === 'access') return (accessBusy() ? '' : chips) + accessView();
  if (P.who === 'logins') return (loginsBusy() ? '' : chips) + loginsView();
  if (P.who === 'powterms') return chips + powTermsView(isSuper);
  if (P.who === 'people' && isSuper) return chips + (P.d ? superList(P.d) : skel());
  if (!m) return chips + skel();
  return chips + { role: roleView, people: readPeople, team: teamView }[P.who](m);
}
async function loadPowers(u, redraw) {
  try {
    if (!P.pwList) P.pwList = await rpc('ruh_ml_powers');
    P.pw = u ? await rpc('ruh_ml_person_powers', { p_u: u }) : { real: {}, test: {} };
    if (P.edit) { keepForm(document); redraw(); }
  } catch { P.pwList = P.pwList || {}; P.pw = P.pw || { real: {}, test: {} }; }
}
// a redraw inside the editor (power chips, View as) must not lose what was typed / picked: keep the form values
function keepForm(root) {
  const f = root.querySelector('[data-ped]'); if (!f || !P.d) return;
  const x = readForm(root, P.edit === '+');
  const t = { u: x.u, name: x.name, level: x.level, dept: x.dept, more: x.more, heads: x.heads, ticks: x.ticks, lang: x.lang, email: x.email, phone: x.phone, note: x.note };
  const apps = {}; f.querySelectorAll('select[data-lvl]').forEach((s) => { if (s.value !== 'None') apps[s.dataset.lvl] = s.value; });
  P.keep = { u: P.edit, t: { ...t, apps } };
}
export async function loadPeople() { P.d = await rpc('ruh_ml_people'); return P.d; }

/** wires the People tab after it is drawn */
export function wirePeople(root, isSuper, redraw, owner) {
  // the Edit form is a closed box: no change / key / input event from a level picker ever reaches the shell or the Home tiles (09:40)
  const ped = root.querySelector('[data-ped]');
  if (ped) ['change', 'input', 'keydown', 'keyup'].forEach((t) => ped.addEventListener(t, (e) => { if (e.target.matches('select, input')) e.stopPropagation(); }));
  root.querySelectorAll('[data-who]').forEach((b) => b.onclick = () => { P.who = b.dataset.who; redraw();
    if (P.who === 'people' && isSuper && !P.d) loadPeople().then(redraw).catch(() => {}); });
  if (owner && P.who === 'access') return wireAccess(root, redraw);
  if (owner && P.who === 'logins') return wireLogins(root, redraw);
  if (!isSuper) return;
  const q = root.querySelector('#pq');
  if (q) q.oninput = () => { P.q = q.value; const tmp = document.createElement('div'); tmp.innerHTML = superList(P.d); root.querySelector('[data-plist]').replaceWith(tmp.querySelector('[data-plist]'));
    wirePeople(root, isSuper, redraw); wireMenus(root, redraw); };   // the new rows need their Edit / ⋯ taps again (Ankit 08:53: Edit did nothing after a search)
  const ar = root.querySelector('[data-parch]'); if (ar) ar.onclick = () => { P.arch = !P.arch; redraw(); };
  const ad = root.querySelector('[data-padd]'); if (ad) ad.onclick = () => { P.edit = '+'; P.opened = Date.now(); P.pw = { real: {}, test: {} }; P.pwEdit = {}; P.view = null; P.keep = null; loadPowers(null, redraw); redraw(); scrollTo(0, 0); };
  root.querySelectorAll('[data-pedit]').forEach((b) => b.onclick = () => { P.edit = b.dataset.pedit; P.opened = Date.now(); P.pw = null; P.pwEdit = {}; P.view = null; P.pwOpen = ''; P.keep = null; loadPowers(P.edit, redraw); redraw(); scrollTo(0, 0); });
  const bk = root.querySelector('[data-pback]'); if (bk) bk.onclick = () => { P.edit = null; P.view = null; P.keep = null; redraw(); };
  root.querySelectorAll('[data-pw]').forEach((b) => b.onclick = () => {   // tap: level default → Yes → No → level default
    const app = b.dataset.app2, a = b.dataset.pw, st = pwState(app, a), next = st === '' ? 'yes' : st === 'yes' ? 'no' : '';
    P.pwEdit[app] = { ...(P.pwEdit[app] || {}), [a]: next }; P.pwOpen = app; keepForm(root); redraw(); });
  root.querySelectorAll('[data-pwapp]').forEach((d) => d.ontoggle = () => { if (d.open) P.pwOpen = d.dataset.pwapp; });
  const va = root.querySelector('[data-viewas]');
  if (va) va.onclick = () => { keepForm(root); P.view = undefined; redraw(); rpc('ruh_ml_view_as', { p_u: va.dataset.viewas }).then((v) => { if (P.view === undefined) { P.view = v; redraw(); } }).catch(() => {}); };
  const vb = root.querySelector('[data-vback]'); if (vb) vb.onclick = () => { P.view = null; redraw(); };
  root.querySelectorAll('[data-set] .chip').forEach((b) => b.onclick = () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); });
  const mg = root.querySelector('[data-mg]');
  if (mg) { const person = () => (P.d.people || []).find((x) => x.u === P.edit) || {};
    const put = async (can, scope) => { try { const r = await rpc('ruh_ml_manage_set', { p_u: P.edit, p_can: can, p_scope: scope });
        if (!r || r.ok === false) { toast((r && r.msg) || 'Error', true); return redraw(); }
        const x = person(); x.can_manage = can; x.scope = scope; toast(w('saved')); keepForm(root); redraw(); } catch (e) { toast(String(e.message || e), true); redraw(); } };
    const cb = mg.querySelector('[data-mgcan]'); if (cb) cb.onchange = () => put(cb.checked, person().scope || []);
    mg.querySelectorAll('[data-mgsc]').forEach((b) => b.onclick = () => { const x = person(), cur = x.scope || [], v = b.dataset.mgsc;
      const next = v === '*' ? (cur.includes('*') ? [] : ['*']) : (cur.includes(v) ? cur.filter((y) => y !== v) : [...cur.filter((y) => y !== '*'), v]);
      put(!!x.can_manage, next); }); }
  const sv = root.querySelector('[data-psave]');
  if (sv) sv.onclick = async () => {
    try {
      const form = readForm(root, P.edit === '+'), gone = Object.entries(form.apps).filter(([a, l]) => l === 'None').map(([a]) => a);
      if (gone.length && !(await sure(`${L('remove')}: ${gone.join(', ')}?`))) return;   // removing access always asks once, naming the apps
      const r = await within(save('ruh_ml_person_save', { p: form }, sv));
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      for (const [app, ed] of Object.entries(P.pwEdit)) {   // powers of each changed app: the full set for that app (yes / no; default left out)
        if (!form.apps[app] || form.apps[app] === 'None') continue;
        const ticks = {}; (P.pwList[app] || []).forEach((x) => { const st = x.a in ed ? ed[x.a] : pwState(app, x.a); if (st) ticks[x.a] = st; });
        const r2 = await within(save('ruh_ml_powers_save', { p_u: form.u, p_app: app, p_ticks: ticks }));
        if (!r2 || r2.ok === false) return toast(`${app}: ${(r2 && r2.msg) || 'Error'}`, true);
      }
      P.pwEdit = {}; P.keep = null;
      toast(r.real ? w('saved') : L('saved')); P.edit = null; await loadPeople(); redraw();
    } catch (e) { P.opened = Date.now(); if (sv.isConnected) { sv.disabled = false; sv.removeAttribute('aria-busy'); sv.textContent = L('save'); } toast(String(e.message || e), true); }   // never a silent Save: the reason shows, the next tap is a fresh try
  };
  root.querySelectorAll('[data-pact]').forEach((b) => b.onclick = async () => {
    const act = b.dataset.pact, ask = { reset: 'sureReset', own: 'sureOwn', off: 'sureOff', archive: 'sureArch' }[act];
    // Ankit 1 Dec 16:48: the real password reset is not live yet (PR #239 after 18:00) — say so, never a false "Saved"
    if (act === 'reset') return pinBox(b.dataset.u);
    if (act === 'own') return toast(({ hi: 'जल्द आ रहा है', bn: 'শীঘ্রই আসছে' })[lang()] || 'Coming soon');
    if (ask && !(await sure(L(ask)))) return;
    try {
      const r = await within(save('ruh_ml_person_act', { p_u: b.dataset.u, p_act: act }));
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(r.real ? w('saved') : L('saved')); await loadPeople(); redraw();
    } catch (e) { toast(String(e.message || e), true); }
  });
}
export const peopleBusy = () => !!P.edit || (P.who === 'access' && accessBusy()) || (P.who === 'logins' && loginsBusy());

/** Ankit 2 Dec 08:04: Super Admin sets or resets any staff PIN. Works at once. The PIN goes straight to the server (never through the save log),
 *  a made PIN shows once on this screen only, and nothing is sent to the person — the Super Admin tells them himself. */
function pinBox(u) {
  const el = document.createElement('div'); el.className = 'ml-pin';
  el.style.cssText = 'position:fixed;inset:0;z-index:80;background:rgba(31,26,23,.55);display:grid;place-items:center;padding:16px';
  const draw = (r) => { el.innerHTML = `<div class="card" style="max-width:360px;width:100%;display:grid;gap:10px"><b>${esc(L('pinBtn'))} · ${esc(fmtName(u))}</b>${r
    ? `<div>✓ ${esc(L('pinDone'))}</div>${r.pin ? `<b data-pinshow style="font-size:32px;text-align:center">${esc(r.pin)}</b><small>${esc(L('pinOnce'))}</small>` : ''}<small>${esc(L('pinTell'))}</small><button class="btn-main big" data-pinx>${esc(L('pinClose'))}</button>`
    : `<input data-pinin type="text" autocomplete="off" autocapitalize="off" maxlength="60" placeholder="${esc(L('pinNew'))}" style="min-height:48px;font-size:16px">
       <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="big" data-pinx>${esc(L('pinClose'))}</button><button class="btn-main big" data-pingo>${esc(L('pinSet'))}</button></div>`}</div>`; };
  el.onclick = async (e) => { const b = e.target.closest('button'); if (!b) return;
    if (b.hasAttribute('data-pinx')) return el.remove();
    if (b.hasAttribute('data-pingo')) { b.disabled = true; const v = el.querySelector('[data-pinin]').value.trim();
      try { const r = await rpc('ruh_ml_pw_set', { p_u: u, p_new: v || null });
        if (!r || r.ok === false) { b.disabled = false; return toast((r && r.msg) || 'Error', true); } draw(r); }
      catch (err) { b.disabled = false; toast(String(err.message || err), true); } } };
  draw(null); document.body.appendChild(el);
}
