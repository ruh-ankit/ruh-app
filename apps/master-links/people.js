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

const W = {
  en: { people: 'People', team: 'Team', role: 'My role', heads: 'Heads', reports: 'Reports to', off: 'Switched off', arch: 'Archived', target: 'Target',
    Checklist: 'Checklist', SOP: 'SOP', kpi: 'KPI', checklist: 'Checklist', sop: 'SOP', dept: 'Department', none: 'Nothing here', loading: 'Loading…', changeIn: 'Change people in the Google app for now.',
    edit: 'Edit', add: 'Add person', search: 'Search', save: 'Save', back: 'Back', name: 'Name', user: 'Username', level: 'Level', more: 'More departments',
    ticks: 'Ticks', lang: 'Language', email: 'Email', note: 'Work note', apps: 'App levels', reset: 'Reset password', remove: 'Remove access', noAnswer: 'No answer from the server. Check the internet and tap Save again.', own: 'Ask for own password',
    swOff: 'Switch off', swOn: 'Switch on', archive: 'Archive', restore: 'Restore', saved: 'Saved · TEST', test: 'TEST', last: 'Last sign-in',
    sureReset: 'Reset the password?', sureOwn: 'Ask for own password at next sign-in?', sureOff: 'Switch this person off?', sureArch: 'Move this person to Archive?',
    showArch: 'Archived', howPeople: 'Changes are TEST copies. The Google app stays the real one.', noneLvl: '—' },
  hi: { people: 'लोग', team: 'टीम', role: 'मेरा काम', heads: 'हेड', reports: 'किसको रिपोर्ट', off: 'बंद', arch: 'आर्काइव', target: 'लक्ष्य',
    Checklist: 'चेकलिस्ट', SOP: 'SOP', kpi: 'KPI', checklist: 'चेकलिस्ट', sop: 'SOP', dept: 'विभाग', none: 'यहाँ कुछ नहीं', loading: 'लोड हो रहा है…', changeIn: 'अभी लोगों में बदलाव Google ऐप में करें।',
    edit: 'बदलें', add: 'व्यक्ति जोड़ें', search: 'खोजें', save: 'सेव', back: 'वापस', name: 'नाम', user: 'यूज़रनेम', level: 'लेवल', more: 'और विभाग',
    ticks: 'टिक', lang: 'भाषा', email: 'ईमेल', note: 'काम का नोट', apps: 'ऐप लेवल', reset: 'पासवर्ड रीसेट', remove: 'ऐक्सेस हटाएँ', noAnswer: 'सर्वर से जवाब नहीं आया। इंटरनेट देखें और फिर से सेव दबाएँ।', own: 'खुद पासवर्ड बनवाएँ',
    swOff: 'बंद करें', swOn: 'चालू करें', archive: 'आर्काइव', restore: 'वापस लाएँ', saved: 'सेव · टेस्ट', test: 'टेस्ट', last: 'आखिरी लॉगिन',
    sureReset: 'पासवर्ड रीसेट करें?', sureOwn: 'अगली बार खुद पासवर्ड बनवाएँ?', sureOff: 'इस व्यक्ति को बंद करें?', sureArch: 'इस व्यक्ति को आर्काइव करें?',
    showArch: 'आर्काइव', howPeople: 'बदलाव टेस्ट कॉपी हैं। असली Google ऐप ही है।', noneLvl: '—' },
  bn: { people: 'লোক', team: 'টিম', role: 'আমার কাজ', heads: 'হেড', reports: 'কাকে রিপোর্ট', off: 'বন্ধ', arch: 'আর্কাইভ', target: 'লক্ষ্য',
    Checklist: 'চেকলিস্ট', SOP: 'SOP', kpi: 'KPI', checklist: 'চেকলিস্ট', sop: 'SOP', dept: 'বিভাগ', none: 'এখানে কিছু নেই', loading: 'লোড হচ্ছে…', changeIn: 'এখন লোকের বদল Google অ্যাপে করুন।',
    edit: 'বদলান', add: 'লোক যোগ', search: 'খুঁজুন', save: 'সেভ', back: 'ফিরে যান', name: 'নাম', user: 'ইউজারনেম', level: 'লেভেল', more: 'আরও বিভাগ',
    ticks: 'টিক', lang: 'ভাষা', email: 'ইমেল', note: 'কাজের নোট', apps: 'অ্যাপ লেভেল', reset: 'পাসওয়ার্ড রিসেট', remove: 'অ্যাক্সেস সরান', noAnswer: 'সার্ভার থেকে উত্তর আসেনি। ইন্টারনেট দেখে আবার সেভ চাপুন।', own: 'নিজে পাসওয়ার্ড বানাতে বলুন',
    swOff: 'বন্ধ করুন', swOn: 'চালু করুন', archive: 'আর্কাইভ', restore: 'ফিরিয়ে আনুন', saved: 'সেভ · টেস্ট', test: 'টেস্ট', last: 'শেষ লগইন',
    sureReset: 'পাসওয়ার্ড রিসেট করবেন?', sureOwn: 'পরের বার নিজে পাসওয়ার্ড বানাতে বলবেন?', sureOff: 'এই লোককে বন্ধ করবেন?', sureArch: 'এই লোককে আর্কাইভ করবেন?',
    showArch: 'আর্কাইভ', howPeople: 'বদল টেস্ট কপি। আসল Google অ্যাপই।', noneLvl: '—' },
};
export const L = pick(W);
const LANGS = ['English', 'Hindi', 'Bengali'];
/** screen version: the server refuses saves from a screen older than masterlinks.config min_cv, and index.js updates an old screen on open */
export const ML_CV = 4;
const APP_LEVELS = ['None', 'Super Admin', 'Owner', 'General Manager', 'Department Head', 'Staff', 'Viewer'];
const P = { who: 'role', q: '', arch: false, edit: null, d: null, opened: 0 };

/** a person as shown: the TEST copy over the real row ("Real only" view = the real row) */
export function shown(p) {
  if (!p.test || viewReal()) return { ...p, isTest: false };
  const t = p.test;
  return { ...p, n: t.name ?? p.n, level: t.level ?? p.level, dept: t.dept !== undefined ? t.dept : p.dept, more: t.more ?? p.more, heads: t.heads ?? p.heads,
    ticks: t.ticks ?? p.ticks, lang: t.lang ?? p.lang, email: t.email !== undefined ? t.email : p.email, note: t.note !== undefined ? t.note : p.note,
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
function editor(d) {
  const p = P.edit === '+' ? { u: '', n: '', level: 'Staff', dept: '', more: [], heads: [], ticks: [], lang: 'English', email: '', note: '', apps: {}, new: true }
    : shown(d.people.find((x) => x.u === P.edit) || {});
  const apps = [...new Set([...(d.apps || []), ...Object.keys(p.apps || {})])].sort();
  return `<section class="card" data-ped style="display:grid;gap:12px">
    <div class="ml-head"><button data-pback aria-label="${L('back')}">←</button><b>${esc(p.new ? L('add') : fmtName(p.n || p.u))}</b></div>
    ${field(L('name'), `<input name="name" value="${esc(p.n || '')}" autocomplete="off">`)}
    ${field(L('user'), `<input name="u" value="${esc(p.u)}" autocomplete="off" ${p.new ? '' : 'readonly'}>`)}
    ${field(L('level'), `<select name="level">${opt(d.levels || [], p.level)}</select>`)}
    ${field(L('dept'), `<select name="dept">${opt(d.depts || [], p.dept, true)}</select>`)}
    ${field(L('more'), chipSet('more', d.depts || [], p.more || []))}
    ${field(L('heads'), chipSet('heads', d.depts || [], p.heads || []))}
    ${field(L('ticks'), chipSet('ticks', (d.ticks || []).map((t) => t.id), p.ticks || [], (id) => tickName(d, id)))}
    ${field(L('lang'), `<select name="lang">${opt(LANGS, p.lang || 'English')}</select>`)}
    ${field(L('email'), `<input name="email" type="email" value="${esc(p.email || '')}" autocomplete="off">`)}
    ${field(L('note'), `<input name="note" value="${esc(p.note || '')}" autocomplete="off">`)}
    <div style="display:grid;gap:6px"><span class="label">${L('apps')}</span>${apps.map((a) =>
      `<div class="row2"><span style="align-self:center">${esc(a)}</span><select data-app="${esc(a)}" data-was="${esc((p.apps || {})[a] || 'None')}">${levelOpts((p.apps || {})[a] || 'None')}</select></div>`).join('')}</div>
    <button class="btn-main big" data-psave>${L('save')}</button></section>`;
}
function readForm(root, isNew) {
  const f = root.querySelector('[data-ped]'); const v = (n) => f.querySelector(`[name="${n}"]`).value;
  const set = (n) => [...f.querySelectorAll(`[data-set="${n}"] .chip.on`)].map((b) => b.dataset.v);
  // send an app only when it has a level now or had one before ("None" after a level = remove that app); None → None is left out
  const apps = {}; f.querySelectorAll('[data-app]').forEach((s) => { if (s.value !== 'None' || s.dataset.was !== 'None') apps[s.dataset.app] = s.value; });
  return { u: v('u').trim(), name: v('name'), level: v('level'), dept: v('dept'), more: set('more'), heads: set('heads'), ticks: set('ticks'),
    lang: v('lang'), email: v('email'), note: v('note'), apps, new: !!isNew, cv: ML_CV, t: P.opened };   // cv = screen version: the server refuses access removals from an old screen (C1 05:05)
}

/** a save that never answers must not leave Save dead (Ankit 08:53, "edit not happening"): after 20 s the person gets a plain
 *  message and the next tap can try again. Each opening of the editor is its own entry (t), so one stuck save never blocks the next. */
const NO_ANSWER = 20000;
function within(p) { let tm; return Promise.race([p, new Promise((_, no) => { tm = setTimeout(() => no(new Error(L('noAnswer'))), NO_ANSWER); })]).finally(() => clearTimeout(tm)); }

/** People tab. me.super decides editor or read-only. redraw = draw the whole screen again. */
export function peopleView(m, isSuper) {
  if (isSuper && P.d && P.edit) return editor(P.d);
  const tabs = [['role', L('role')], ['people', L('people')], ['team', L('team')]];
  const chips = seg('who', tabs, P.who);
  if (P.who === 'people' && isSuper) return chips + (P.d ? superList(P.d) : skel());
  if (!m) return chips + skel();
  return chips + { role: roleView, people: readPeople, team: teamView }[P.who](m);
}
export async function loadPeople() { P.d = await rpc('ruh_ml_people'); return P.d; }

/** wires the People tab after it is drawn */
export function wirePeople(root, isSuper, redraw) {
  root.querySelectorAll('[data-who]').forEach((b) => b.onclick = () => { P.who = b.dataset.who; redraw();
    if (P.who === 'people' && isSuper && !P.d) loadPeople().then(redraw).catch(() => {}); });
  if (!isSuper) return;
  const q = root.querySelector('#pq');
  if (q) q.oninput = () => { P.q = q.value; const tmp = document.createElement('div'); tmp.innerHTML = superList(P.d); root.querySelector('[data-plist]').replaceWith(tmp.querySelector('[data-plist]'));
    wirePeople(root, isSuper, redraw); wireMenus(root, redraw); };   // the new rows need their Edit / ⋯ taps again (Ankit 08:53: Edit did nothing after a search)
  const ar = root.querySelector('[data-parch]'); if (ar) ar.onclick = () => { P.arch = !P.arch; redraw(); };
  const ad = root.querySelector('[data-padd]'); if (ad) ad.onclick = () => { P.edit = '+'; P.opened = Date.now(); redraw(); scrollTo(0, 0); };
  root.querySelectorAll('[data-pedit]').forEach((b) => b.onclick = () => { P.edit = b.dataset.pedit; P.opened = Date.now(); redraw(); scrollTo(0, 0); });
  const bk = root.querySelector('[data-pback]'); if (bk) bk.onclick = () => { P.edit = null; redraw(); };
  root.querySelectorAll('[data-set] .chip').forEach((b) => b.onclick = () => { b.classList.toggle('on'); b.setAttribute('aria-pressed', b.classList.contains('on')); });
  const sv = root.querySelector('[data-psave]');
  if (sv) sv.onclick = async () => {
    try {
      const form = readForm(root, P.edit === '+'), gone = Object.entries(form.apps).filter(([a, l]) => l === 'None').map(([a]) => a);
      if (gone.length && !(await sure(`${L('remove')}: ${gone.join(', ')}?`))) return;   // removing access always asks once, naming the apps
      const r = await within(save('ruh_ml_person_save', { p: form }, sv));
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(r.real ? w('saved') : L('saved')); P.edit = null; await loadPeople(); redraw();
    } catch (e) { P.opened = Date.now(); if (sv.isConnected) { sv.disabled = false; sv.removeAttribute('aria-busy'); sv.textContent = L('save'); } toast(String(e.message || e), true); }   // never a silent Save: the reason shows, the next tap is a fresh try
  };
  root.querySelectorAll('[data-pact]').forEach((b) => b.onclick = async () => {
    const act = b.dataset.pact, ask = { reset: 'sureReset', own: 'sureOwn', off: 'sureOff', archive: 'sureArch' }[act];
    if (ask && !(await sure(L(ask)))) return;
    try {
      const r = await within(save('ruh_ml_person_act', { p_u: b.dataset.u, p_act: act }));
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(r.real ? w('saved') : L('saved')); await loadPeople(); redraw();
    } catch (e) { toast(String(e.message || e), true); }
  });
}
export const peopleBusy = () => !!P.edit;
