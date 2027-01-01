// Ruh home — Setup (Super Admin, Rulebook – Master Links b): Sheet (links table), Departments, KPI & Checklists (+ Make public),
// Archive (apps, departments, people, KPI lines) with Restore. Parallel run: every change is a TEST copy over the real row
// (masterlinks.test_edits); Undo drops only the TEST copy. The Google Master Links stays the real one.
import { rpc } from '../../shared/auth.js';
import { softly } from '../../shared/soft.js';
import { pick, lang } from '../../shared/words.js';
import { menu, listCard, statusChip, dots, howTo } from '../../shared/clean.js';
import { skel, empty, seg, filterBox, ic, typeIc } from './look.js';
import { save } from '../../shared/save.js';
import { toast, sure, printPaper } from '../../shared/ui.js';
import { xlsxBlob } from '../../shared/xlsx_write.js';
import { saveBlob, fileName } from '../../shared/share.js';
import { appColoursView } from './app_colours.js';
import { viewReal } from '../../shared/config.js';
import { fmtName, fmtDate, fmtNum } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { listsView, wireLists, listsBusy } from './lists.js';
import { dlBar, wireDl } from './export.js';

const W = {
  en: { designs: 'Designs', howDesigns: 'Add design makes a new design card. Archive hides a design. Restore brings it back. Nothing is deleted.', savedReal: 'Saved', sheet: 'Sheet', lists: 'Lists', depts: 'Departments', kpi: 'KPI & Checklists', arch: 'Archive', add: 'Add', edit: 'Edit', save: 'Save', back: 'Back', undo: 'Undo TEST',
    archive: 'Archive', restore: 'Restore', none: 'Nothing here', loading: 'Loading…', test: 'TEST', saved: 'Saved · TEST', name: 'Name', type: 'Type',
    what: 'What it does', url: 'Web link', sheetUrl: 'Sheet link', script: 'Script link', images: 'Image folder', phone: 'Works on phone', yes: 'Yes', no: 'No',
    apps: 'Apps', allApps: 'All apps', allLinks: 'All links', kind: 'Kind', dept: 'Department', staff: 'Staff', when: 'When', item: 'Line', hi: 'Hindi', bn: 'Bengali',
    target: 'Target', points: 'Points', public: 'Make public', on: 'On', off: 'Off', people: 'People', all: 'All', total: 'Total points',
    kpiL: 'KPI', checklist: 'Checklist', sop: 'SOP', sureArch: 'Move to Archive?', pwHow: 'Tap a box to give ✓ or take ✕ a power. Super Admin always has all. Saves at once.', pwNone: 'No powers for this app yet.', lvWork: 'Work', howSetup: 'Changes are TEST copies. The Google app stays the real one.',
    levels: 'Levels', check: 'Nightly check', work: 'Work', powers: 'Powers', allGood: 'All good — nothing to look at.', c_twice: 'App listed twice', c_nolink: 'No web link yet', c_nodept: 'No valid department', c_old: 'Waiting more than 7 days', c_nosa: 'There is no active Super Admin', checked: 'Checked', howCheck: 'Same checks as the 2 am Google check. Nothing is changed.' },
  hi: { designs: 'डिज़ाइन', howDesigns: 'डिज़ाइन जोड़ें से नया डिज़ाइन कार्ड बनता है। आर्काइव से डिज़ाइन छिपता है। वापस लाएँ से लौटता है। कुछ मिटता नहीं।', savedReal: 'सेव', sheet: 'शीट', lists: 'लिस्ट', depts: 'विभाग', kpi: 'KPI और चेकलिस्ट', arch: 'आर्काइव', add: 'जोड़ें', edit: 'बदलें', save: 'सेव', back: 'वापस', undo: 'टेस्ट हटाएँ',
    archive: 'आर्काइव', restore: 'वापस लाएँ', none: 'यहाँ कुछ नहीं', loading: 'लोड हो रहा है…', test: 'टेस्ट', saved: 'सेव · टेस्ट', name: 'नाम', type: 'टाइप',
    what: 'क्या करता है', url: 'वेब लिंक', sheetUrl: 'शीट लिंक', script: 'स्क्रिप्ट लिंक', images: 'फोटो फ़ोल्डर', phone: 'फ़ोन पर चलता है', yes: 'हाँ', no: 'नहीं',
    apps: 'ऐप', allApps: 'सभी ऐप', allLinks: 'सभी लिंक', kind: 'किस्म', dept: 'विभाग', staff: 'स्टाफ़', when: 'कब', item: 'लाइन', hi: 'हिंदी', bn: 'बांग्ला',
    target: 'लक्ष्य', points: 'पॉइंट', public: 'सबको दिखाएँ', on: 'चालू', off: 'बंद', people: 'लोग', all: 'सब', total: 'कुल पॉइंट',
    kpiL: 'KPI', checklist: 'चेकलिस्ट', sop: 'SOP', sureArch: 'आर्काइव करें?', pwHow: 'अधिकार देने ✓ या हटाने ✕ के लिए बॉक्स छुएँ। सुपर एडमिन के पास सब है। तुरंत सेव।', pwNone: 'इस ऐप के अधिकार अभी नहीं हैं।', lvWork: 'काम', howSetup: 'बदलाव टेस्ट कॉपी हैं। असली Google ऐप ही है।',
    levels: 'लेवल', check: 'रात की जाँच', work: 'काम', powers: 'अधिकार', allGood: 'सब ठीक — देखने को कुछ नहीं।', c_twice: 'ऐप दो बार लिखा है', c_nolink: 'वेब लिंक नहीं है', c_nodept: 'सही विभाग नहीं', c_old: '7 दिन से ज़्यादा से बाकी', c_nosa: 'कोई चालू सुपर एडमिन नहीं', checked: 'जाँचा', howCheck: 'रात 2 बजे की Google जाँच जैसी। कुछ बदलता नहीं।' },
  bn: { designs: 'ডিজাইন', howDesigns: 'ডিজাইন যোগ দিলে নতুন ডিজাইন কার্ড হয়। আর্কাইভে ডিজাইন লুকায়। ফিরিয়ে আনুন দিলে ফেরে। কিছু মোছে না।', savedReal: 'সেভ', sheet: 'শিট', lists: 'তালিকা', depts: 'বিভাগ', kpi: 'KPI ও চেকলিস্ট', arch: 'আর্কাইভ', add: 'যোগ', edit: 'বদলান', save: 'সেভ', back: 'ফিরে যান', undo: 'টেস্ট সরান',
    archive: 'আর্কাইভ', restore: 'ফিরিয়ে আনুন', none: 'এখানে কিছু নেই', loading: 'লোড হচ্ছে…', test: 'টেস্ট', saved: 'সেভ · টেস্ট', name: 'নাম', type: 'টাইপ',
    what: 'কী করে', url: 'ওয়েব লিংক', sheetUrl: 'শিট লিংক', script: 'স্ক্রিপ্ট লিংক', images: 'ছবির ফোল্ডার', phone: 'ফোনে চলে', yes: 'হ্যাঁ', no: 'না',
    apps: 'অ্যাপ', allApps: 'সব অ্যাপ', allLinks: 'সব লিংক', kind: 'ধরন', dept: 'বিভাগ', staff: 'স্টাফ', when: 'কখন', item: 'লাইন', hi: 'হিন্দি', bn: 'বাংলা',
    target: 'লক্ষ্য', points: 'পয়েন্ট', public: 'সবাইকে দেখান', on: 'চালু', off: 'বন্ধ', people: 'লোক', all: 'সব', total: 'মোট পয়েন্ট',
    kpiL: 'KPI', checklist: 'চেকলিস্ট', sop: 'SOP', sureArch: 'আর্কাইভ করবেন?', pwHow: 'ক্ষমতা দিতে ✓ বা সরাতে ✕ বাক্স ছুঁন। সুপার অ্যাডমিনের সব আছে। সঙ্গে সঙ্গে সেভ।', pwNone: 'এই অ্যাপের ক্ষমতা এখনো নেই।', lvWork: 'কাজ', howSetup: 'বদল টেস্ট কপি। আসল Google অ্যাপই।',
    levels: 'লেভেল', check: 'রাতের যাচাই', work: 'কাজ', powers: 'ক্ষমতা', allGood: 'সব ঠিক — দেখার কিছু নেই।', c_twice: 'অ্যাপ দুবার লেখা', c_nolink: 'ওয়েব লিংক নেই', c_nodept: 'সঠিক বিভাগ নেই', c_old: '৭ দিনের বেশি বাকি', c_nosa: 'কোনো চালু সুপার অ্যাডমিন নেই', checked: 'যাচাই', howCheck: 'রাত ২টার Google যাচাইয়ের মতো। কিছু বদলায় না।' },
};
const L = pick(W);
const TYPES = ['App', 'Doc', 'Folder', 'Link', 'Background'];
const KINDS = ['kpi', 'checklist', 'sop'];
const S = { sub: 'lists', d: null, form: null, dept: '', dz: null, dq: '', darch: false, la: null };

/** the rows of one kind with their TEST copies laid over (and new TEST rows added); "Real only" = the real rows */
export function rowsOf(d, kind) {
  const src = { link: d.links, dept: d.depts, role: d.role }[kind] || [];
  const ed = viewReal() ? [] : (d.edits || []).filter((e) => e.kind === kind);
  const by = Object.fromEntries(ed.map((e) => [e.key, e]));
  const real = src.map((r) => { const e = by[r.id]; return e ? { ...r, ...e.data, archived: e.archived ?? r.archived, test: true } : r; });
  const fresh = ed.filter((e) => e.new).map((e) => ({ id: e.key, ...e.data, archived: !!e.archived, test: true, new: true }));
  return [...real, ...fresh];
}
const field = (label, html) => `<label style="display:grid;gap:4px"><span class="label">${esc(label)}</span>${html}</label>`;
const opt = (list, cur, blank, name = (x) => x) => (blank ? `<option value="">—</option>` : '') + list.map((x) => `<option value="${esc(x)}"${x === cur ? ' selected' : ''}>${esc(name(x))}</option>`).join('');
const inp = (n, v, t = 'text') => `<input name="${n}" type="${t}" value="${esc(v ?? '')}" autocomplete="off">`;
const yn = (n, v) => `<select name="${n}"><option value="true"${v ? ' selected' : ''}>${L('yes')}</option><option value="false"${v ? '' : ' selected'}>${L('no')}</option></select>`;
const kindName = (k) => L({ kpi: 'kpiL', checklist: 'checklist', sop: 'sop' }[k] || k);
const rowMenu = (kind, r) => menu(`ad:${kind}:${r.id}`, [{ label: L('edit'), attr: `data-aed="${esc(r.id)}"` },
  r.archived ? { label: L('restore'), attr: `data-aarch="0" data-key="${esc(r.id)}" data-kind="${kind}"` } : { label: L('archive'), attr: `data-aarch="1" data-key="${esc(r.id)}" data-kind="${kind}"`, bad: true },
  r.test ? { label: L('undo'), attr: `data-aundo="${esc(r.id)}" data-kind="${kind}"` } : null]);
const testChip = (r) => (r.test ? statusChip(L('test'), 'amber') : '');

function sheetList(d) {
  const l = rowsOf(d, 'link').filter((r) => !r.archived);
  return `<div class="ml-bar"><button class="btn-main" data-aadd="link">+ ${L('add')}</button></div><div class="list">${l.map((r) => listCard({ title: `${typeIc(r.type || 'App')}<b>${esc(fmtName(r.name || ''))}</b>`,
    status: testChip(r) + statusChip(r.type || 'App'), menu: rowMenu('link', r),
    sub: esc(dots(r.what || '', r.url ? r.url.replace(/^https:\/\//, '').slice(0, 40) + '…' : '')) })).join('')}</div>${l.length ? '' : empty(L('none'))}`;
}
function deptList(d) {
  const l = rowsOf(d, 'dept').filter((r) => !r.archived);
  return `<div class="ml-bar"><button class="btn-main" data-aadd="dept">+ ${L('add')}</button></div><div class="list">${l.map((r) => listCard({ title: `${ic('users')}<b>${esc(r.name || '')}</b>`,
    status: testChip(r) + (r.all_apps ? statusChip(L('allApps')) : '') + (r.all_links ? statusChip(L('allLinks')) : ''), menu: rowMenu('dept', r),
    sub: esc((r.apps || []).join(' · ')) })).join('')}</div>${l.length ? '' : empty(L('none'))}`;
}
function kpiList(d) {
  const all = rowsOf(d, 'role').filter((r) => !r.archived);
  const depts = [...new Set(all.map((r) => r.dept || ''))].sort();
  const l = all.filter((r) => !S.dept || (r.dept || '') === S.dept);
  const pts = l.filter((r) => r.kind === 'kpi').reduce((s, r) => s + (Number(r.points) || 0), 0);
  const pub = viewReal() ? false : d.kpi_public;
  return `<div class="ml-bar">${filterBox(`<div class="chips"><button class="chip${S.dept ? '' : ' on'}" data-adept="">${L('all')}</button>${depts.filter(Boolean).map((x) => `<button class="chip${S.dept === x ? ' on' : ''}" data-adept="${esc(x)}">${esc(x)}</button>`).join('')}</div>`, !!S.dept)}
    <button class="chip${pub ? ' on' : ''}" data-apub="${pub ? 0 : 1}">${L('public')}: ${pub ? L('on') : L('off')}</button><button class="btn-main" data-aadd="role">+ ${L('add')}</button></div>
    ${pts ? `<p class="muted">${L('total')}: <b>${fmtNum(pts)}</b></p>` : ''}
    ${KINDS.map((k) => { const g = l.filter((r) => r.kind === k); return g.length ? `<section class="card"><h3 class="keepcase">${esc(kindName(k))}</h3><div class="list">${g.map((r) => listCard({
      title: ic(r.kind === 'kpi' ? 'chart' : r.kind === 'checklist' ? 'check' : 'file') + `<span class="lc-t">${esc((lang() === 'hi' && r.hi) || (lang() === 'bn' && r.bn) || r.item || '')}</span>`, status: testChip(r) + (r.points ? statusChip(`${fmtNum(r.points)} ${lang() === 'en' ? 'points' : L('points')}`) : ''),
      menu: rowMenu('role', r), sub: esc(dots(r.dept || '', r.staff ? fmtName(r.staff) : '', r.when || '', r.target ? `${L('target')} ${r.target}` : '')) })).join('')}</div></section>` : ''; }).join('')
    || empty(L('none'))}`;
}
function archList(d) {
  const grp = (title, kind, list, name) => (list.length ? `<section class="card"><h3>${esc(title)}</h3><div class="list">${list.map((r) => listCard({ title: `${ic('archive')}<b>${esc(name(r))}</b>`,
    status: testChip(r), main: `<button class="btn-main" data-aarch="0" data-key="${esc(r.id || r.u)}" data-kind="${kind}">${L('restore')}</button>`,
    sub: esc(dots(r.at ? fmtDate(r.at) : '', r.by ? fmtName(r.by) : '')) })).join('')}</div></section>` : '');
  const out = grp(L('apps'), 'link', rowsOf(d, 'link').filter((r) => r.archived), (r) => fmtName(r.name || ''))
    + grp(L('depts'), 'dept', rowsOf(d, 'dept').filter((r) => r.archived), (r) => r.name || '')
    + grp(L('kpi'), 'role', rowsOf(d, 'role').filter((r) => r.archived), (r) => r.item || '')
    + grp(L('people'), 'person', d.people || [], (r) => fmtName(r.n || r.u))
    + grp(L('lists'), 'list', (S.la || []).filter((r) => viewReal() || !r.t).map((r) => ({ ...r, id: r.kind + '|' + r.v })), (r) => `${fmtName(r.v)} · ${r.kind}`);
  return out || empty(L('none'));
}
function form(d) {
  const { kind, id } = S.form, r = id ? rowsOf(d, kind).find((x) => x.id === id) || {} : {};
  const head = `<div class="ml-head"><button data-aback aria-label="${L('back')}">←</button><b>${esc(id ? L('edit') : L('add'))}</b></div>`;
  let body = '';
  if (kind === 'link') body = field(L('name'), inp('name', r.name)) + field(L('type'), `<select name="type">${opt(TYPES, r.type || 'App')}</select>`)
    + field(L('what'), inp('what', r.what)) + field(L('url'), inp('url', r.url, 'url')) + field(L('sheetUrl'), inp('sheet', r.sheet, 'url'))
    + field(L('script'), inp('script', r.script, 'url')) + field(L('images'), inp('images', r.images, 'url')) + field(L('phone'), yn('phone', /yes|true|y/i.test(String(r.phone ?? 'yes'))));
  if (kind === 'dept') body = field(L('name'), inp('name', r.name)) + field(L('apps'), `<div class="chips" data-set="apps">${(d.apps || []).map((a) =>
    `<button type="button" class="chip${(r.apps || []).includes(a) ? ' on' : ''}" data-v="${esc(a)}">${esc(a)}</button>`).join('')}</div>`)
    + field(L('allApps'), yn('all_apps', !!r.all_apps)) + field(L('allLinks'), yn('all_links', !!r.all_links));
  if (kind === 'role') body = field(L('kind'), `<select name="kind">${opt(KINDS, r.kind || 'checklist', false, kindName)}</select>`)
    + field(L('dept'), `<select name="dept">${opt(rowsOf(d, 'dept').filter((x) => !x.archived).map((x) => x.name), r.dept || S.dept, true)}</select>`)
    + field(L('item'), inp('item', r.item)) + field(L('hi'), inp('hi', r.hi)) + field(L('bn'), inp('bn', r.bn))
    + field(L('staff'), inp('staff', r.staff)) + field(L('when'), inp('when', r.when)) + field(L('target'), inp('target', r.target))
    + field(L('points'), `<input name="points" inputmode="decimal" value="${esc(r.points ?? '')}" autocomplete="off">`);
  return `<section class="card" data-aform style="display:grid;gap:12px">${head}${body}<button class="btn-main big" data-asave>${L('save')}</button></section>`;
}
function readForm(root) {
  const f = root.querySelector('[data-aform]'), data = {};
  f.querySelectorAll('[name]').forEach((x) => { data[x.name] = x.value === 'true' ? true : x.value === 'false' ? false : x.value; });
  f.querySelectorAll('[data-set]').forEach((s) => { data[s.dataset.set] = [...s.querySelectorAll('.chip.on')].map((b) => b.dataset.v); });
  if (S.form.kind === 'link') data.phone = data.phone ? 'Yes' : 'No';
  return data;
}

// Designs (one design list): search, Archive / Restore — real when Master Links is LIVE, TEST otherwise; never deleted
function designList() {
  const z = S.dz, shown = (r) => (!viewReal() && r.t ? r.t.archived : r.archived);
  const rows = z ? z.rows.filter((r) => shown(r) === S.darch) : [];
  const SW = { en: ['Search design', 'Sort', 'Small to big', 'Big to small', 'Newest first', 'Oldest first'], hi: ['डिज़ाइन खोजें', 'क्रम', 'छोटे से बड़ा', 'बड़े से छोटा', 'सबसे नया पहले', 'सबसे पुराना पहले'], bn: ['ডিজাইন খুঁজুন', 'ক্রম', 'ছোট থেকে বড়', 'বড় থেকে ছোট', 'নতুন আগে', 'পুরনো আগে'] }[lang()] || [];
  const AW = { en: ['Add design', 'Design number', 'Name (optional)', 'Design added'], hi: ['डिज़ाइन जोड़ें', 'डिज़ाइन नंबर', 'नाम (ज़रूरी नहीं)', 'डिज़ाइन जुड़ गया'], bn: ['ডিজাইন যোগ', 'ডিজাইন নম্বর', 'নাম (ঐচ্ছিক)', 'ডিজাইন যোগ হয়েছে'] }[lang()] || [];
  const addBox = S.darch ? '' : S.dadd
    ? `<div class="card" data-dform style="display:grid;gap:10px;margin:0 0 12px"><label>${esc(AW[1] || 'Design number')}<input id="dno" autocomplete="off" maxlength="30"></label><label>${esc(AW[2] || 'Name (optional)')}<input id="dnm" autocomplete="off" maxlength="80"></label><div style="display:flex;gap:8px"><button class="btn-main" id="dsave" data-ok="${esc(AW[3] || 'Design added')}" style="flex:1">${L('save')}</button><button id="dcancel">${L('back')}</button></div></div>`
    : `<div class="ml-bar"><button class="btn-main" id="dadd">+ ${esc(AW[0] || 'Add design')}</button></div>`;
  return `${addBox}<div class="ml-bar"><input id="dq" type="search" placeholder="${esc(SW[0] || 'Search design')}" value="${esc(S.dq)}"><select id="dsort" aria-label="${esc(SW[1] || 'Sort')}" style="flex:none;width:auto">${['az', 'za', 'new', 'old'].map((k, i) => `<option value="${k}"${(S.dsort || 'az') === k ? ' selected' : ''}>${esc(SW[1] || 'Sort')}: ${esc(SW[i + 2] || k)}</option>`).join('')}</select>${S.only ? '' : seg('darch', [['0', L('designs')], ['1', L('arch')]], S.darch ? '1' : '0')}</div>
    <div class="ml-bar">${dlBar('dx')}</div>
    ${!z ? skel() : `<p class="muted">${fmtNum(rows.length)}${z.rows.length >= 200 ? '+' : ''} / ${fmtNum(z.total)}</p><div class="list" data-dlist>${rows.map((r) => S.dedit === r.id ? dEditForm(r) : listCard({
      title: `${ic('box')}<b>${esc(r.no)}</b>${r.name ? ` <span class="muted">${esc(r.name)}</span>` : ''}`, status: r.t && !viewReal() ? statusChip(L('test'), 'amber') : '',
      main: S.only ? '' : `${S.darch ? '' : `<button data-dedit="${esc(r.id)}">${esc(edw(0))}</button>`}<button class="${S.darch ? 'btn-main' : ''}" data-dset="${esc(r.id)}" data-a="${S.darch ? 0 : 1}">${L(S.darch ? 'restore' : 'archive')}</button>`,
      sub: esc(dots(r.cat || '', r.fabric || '', r.status || '', r.at ? fmtDate(r.at) : '')) })).join('') || empty(L('none'))}</div>`}`;
}
// Download of the designs on screen (Ankit 16 Dec): number, name, category, fabric, status, added — the current search / view.
const DEW = { en: ['Design', 'Name', 'Category', 'Fabric', 'Status', 'Added', '(The first 200 are shown — search to narrow for the rest)'],
  hi: ['डिज़ाइन', 'नाम', 'कैटेगरी', 'कपड़ा', 'स्थिति', 'जोड़ा', '(पहले 200 दिख रहे हैं — बाकी के लिए खोजें)'],
  bn: ['ডিজাইন', 'নাম', 'ক্যাটাগরি', 'কাপড়', 'স্থিতি', 'যোগ', '(প্রথম ২০০ দেখানো হচ্ছে — বাকির জন্য খুঁজুন)'] };
function designsExport() {
  const z = S.dz, dw = DEW[lang()] || DEW.en, shown = (r) => (!viewReal() && r.t ? r.t.archived : r.archived);
  const rows = z ? z.rows.filter((r) => shown(r) === S.darch) : [];
  return { title: `Ruh ${L('designs')}`, head: dw.slice(0, 6), note: z && z.rows.length >= 200 ? dw[6] : '',
    rows: rows.map((r) => [r.no, r.name || '', r.cat || '', r.fabric || '', r.status || '', r.at ? fmtDate(r.at) : '']) };
}
// Edit a design (name / category / fabric) — Ankit 16 Dec
const EDW = { en: ['Edit', 'Name', 'Category', 'Fabric'], hi: ['बदलें', 'नाम', 'कैटेगरी', 'कपड़ा'], bn: ['বদলান', 'নাম', 'ক্যাটাগরি', 'কাপড়'] };
const edw = (i) => (EDW[lang()] || EDW.en)[i];
const dEditForm = (r) => `<div class="card" data-deform style="display:grid;gap:10px;margin:0 0 8px"><b class="keepcase">${esc(r.no)}</b>
  <label>${esc(edw(1))}<input id="de_nm" autocomplete="off" maxlength="80" value="${esc(r.name || '')}"></label>
  <label>${esc(edw(2))}<input id="de_cat" autocomplete="off" maxlength="40" value="${esc(r.cat || '')}"></label>
  <label>${esc(edw(3))}<input id="de_fab" autocomplete="off" maxlength="40" value="${esc(r.fabric || '')}"></label>
  <div style="display:flex;gap:8px"><button class="btn-main" id="de_save" data-id="${esc(r.id)}" style="flex:1">${L('save')}</button><button id="de_cancel">${L('back')}</button></div></div>`;
const loadDesigns = (redraw) => rpc('ruh_ml_designs2', { p_q: S.dq, p_arch: S.darch, p_sort: S.dsort || 'az' }).then((z) => { S.dz = z; softly('#dq', redraw);
  const q = document.getElementById('dq'); if (q && S.dq && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }).catch(() => {});   // typing keeps going

/* Google parity (Ankit 09:43): Roles & powers (what each level does; Super Admin edits the work line, TEST) and the nightly check */
function levelsView() {
  if (!S.lv) return skel();
  return `<div class="list">${S.lv.map((x) => { const t = !viewReal() && x.t, wk = t ? x.t.work : x.work;
    return listCard({ title: `${ic('users')}<b>${esc(x.level)}</b>`, status: t ? statusChip(L('test'), 'amber') : '',
      main: S.lvEdit === x.level ? `<button class="btn-main" data-lvsave="${esc(x.level)}">${L('save')}</button>` : `<button data-lved="${esc(x.level)}">${L('edit')}</button>`,
      sub: S.lvEdit === x.level ? `<input data-lvwork value="${esc(wk || '')}" maxlength="300" autocomplete="off" style="width:100%">` : esc(dots(wk || '', x.powers || '')) }); }).join('')}</div>`;
}
function checkView() {
  if (!S.ck) return skel();
  const it = S.ck.items || [];
  return `<p class="muted">${L('checked')} ${esc(fmtDate(S.ck.at))}</p>${it.length ? `<div class="list">${it.map((x) => listCard({ title: `${ic('alert')}<b>${esc(L('c_' + x.w))}</b>`, sub: esc(fmtName(x.n || '')) })).join('')}</div>` : empty(L('allGood'))}`;
}
/* Powers editor (Ankit 20:01): app chips, tick grid power × level, one set of level names. Super Admin column is always ✓. Each tap saves (logged). */
function powersGrid() {
  if (!S.pg) return skel();
  const apps = Object.keys(S.pg).sort(), app = S.pgApp && S.pg[S.pgApp] ? S.pgApp : apps[0], rows = S.pg[app] || [], lv = (S.lv || []).map((x) => x.level);
  return `${seg('pgapp', apps.map((a) => [a, a]), app)}${rows.length ? `<div class="ml-pg"><table><thead><tr><th></th>${lv.map((l) => `<th>${esc(l)}</th>`).join('')}</tr></thead><tbody>${
    rows.map((r) => `<tr><th>${esc(r.a)}</th>${lv.map((l) => { const on = l === 'Super Admin' || (r.d || {})[l];
      return `<td><button class="pg-t${on ? ' on' : ''}" data-pgt="${esc(r.a)}" data-pgl="${esc(l)}"${l === 'Super Admin' ? ' disabled' : ''} aria-pressed="${on ? 'true' : 'false'}">${on ? '✓' : '✕'}</button></td>`; }).join('')}</tr>`).join('')
  }</tbody></table></div>` : empty(L('pwNone'))}`;
}
export const adminBusy = () => !!S.form || !!S.lvEdit || !!S.cedit || !!S.kedit || !!S.dedit || !!S.kadd || !!S.crename || (S.sub === 'lists' && listsBusy());
/** Ruh Central → Masters / More: open Setup straight at one part */
export const adminGo = (sub) => { S.sub = sub; S.form = null; };
/** which part of Setup is open, and where it belongs in Ruh Central: the lists sit under Masters, departments and KPIs under People, the rest under More › Setup (Ankit 19 Dec 2026) */
export const adminSub = () => S.sub;
export const SETUP_HOME = { lists: 'masters', designs: 'masters', colours: 'masters', skus: 'masters', depts: 'people', kpi: 'people', sheet: 'more', appcol: 'more', check: 'more', arch: 'more', levels: 'more' };
export function adminView() {
  S.only = false;
  if (S.sub === 'levels' || !SETUP_HOME[S.sub]) S.sub = 'sheet';
  const all = [['lists', L('lists')], ['designs', L('designs')], ['colours', cw(0)], ['skus', kw(0)], ['sheet', { en: 'App links', hi: 'ऐप लिंक', bn: 'অ্যাপ লিংক' }[lang()] || 'App links'], ['appcol', { en: 'App colours', hi: 'ऐप के रंग', bn: 'অ্যাপের রং' }[lang()] || 'App colours'], ['depts', L('depts')], ['kpi', L('kpi')], ['check', L('check')], ['arch', L('arch')]];
  const home = SETUP_HOME[S.sub], subs = all.filter(([k]) => SETUP_HOME[k] === home);
  const chips = home === 'masters' ? '' : home === 'more' ? (['check', 'arch'].includes(S.sub) ? seg('asub', subs.filter(([k]) => ['check', 'arch'].includes(k)), S.sub) : '') : seg('asub', subs, S.sub);   // App settings has its own tab row above (index.js); only Nightly check / Archive keep a small row   // a Masters list is opened by its own tile, so it shows no tab row
  if (S.sub === 'levels') return chips + seg('lvsub', [['work', L('lvWork')], ['powers', L('powers')]], S.lvSub || 'powers') + (S.lvSub === 'work' ? howTo(esc(L('howSetup'))) + levelsView() : howTo(esc(L('pwHow'))) + (S.lv ? powersGrid() : skel()));
  if (S.sub === 'appcol') return chips + appColoursView();   // App settings › App colours: the one list of colours, view only
  if (S.sub === 'check') return chips + howTo(esc(L('howCheck'))) + checkView();
  if (S.sub === 'lists') return chips + listsView();
  if (S.sub === 'designs') return chips + howTo(esc(L('howDesigns'))) + designList();
  if (S.sub === 'colours') return chips + coloursView(true);
  if (S.sub === 'skus') return chips + skusView();
  if (!S.d) return chips + skel();
  if (S.form) return form(S.d);
  return `${chips}${howTo(esc(L('howSetup')))}${{ sheet: sheetList, depts: deptList, kpi: kpiList, arch: archList }[S.sub](S.d)}`;
}
export async function loadAdmin() { S.d = await rpc('ruh_ml_admin'); return S.d; }
function wireDesignTab(root, redraw) {
  if (!S.dz) return loadDesigns(redraw);
  wireDl(root, designsExport, 'dx');
  const q = root.querySelector('#dq'); let tm;
  if (q) q.oninput = () => { S.dq = q.value; clearTimeout(tm); tm = setTimeout(() => loadDesigns(redraw), 350); };
  const dso = root.querySelector('#dsort'); if (dso) dso.onchange = () => { S.dsort = dso.value; loadDesigns(redraw); };
  root.querySelectorAll('[data-darch]').forEach((b) => b.onclick = () => { S.darch = b.dataset.darch === '1'; S.dz = null; redraw(); });
  const da = root.querySelector('#dadd'); if (da) da.onclick = () => { S.dadd = true; redraw(); const i = document.getElementById('dno'); if (i) i.focus(); };
  const dc = root.querySelector('#dcancel'); if (dc) dc.onclick = () => { S.dadd = false; redraw(); };
  const dsv = root.querySelector('#dsave'); if (dsv) dsv.onclick = async () => {
    const no = root.querySelector('#dno').value.trim(), nm = root.querySelector('#dnm').value.trim();
    if (!no) return root.querySelector('#dno').focus();
    try { const r = await save('ruh_ml_design_add', { p_no: no, p_name: nm }, dsv);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(dsv.dataset.ok + ' · ' + (r.no || no)); S.dadd = false; S.dq = r.no || no; loadDesigns(redraw);
    } catch (e) { toast(String(e.message || e), true); } };
  root.querySelectorAll('[data-dedit]').forEach((b) => b.onclick = () => { S.dedit = b.dataset.dedit; redraw(); const i = document.getElementById('de_nm'); if (i) i.focus(); });
  const dec = root.querySelector('#de_cancel'); if (dec) dec.onclick = () => { S.dedit = null; redraw(); };
  const des = root.querySelector('#de_save'); if (des) des.onclick = async () => {
    try { const r = await save('ruh_ml_design_edit', { p_id: des.dataset.id, p_name: root.querySelector('#de_nm').value.trim(), p_category: root.querySelector('#de_cat').value.trim(), p_fabric: root.querySelector('#de_fab').value.trim() }, des);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(r.msg || L('saved')); S.dedit = null; loadDesigns(redraw);
    } catch (e) { toast(String(e.message || e), true); } };
  root.querySelectorAll('[data-dset]').forEach((b) => b.onclick = async () => {
    const on = b.dataset.a === '1'; if (on && !(await sure(L('sureArch')))) return;
    try { const r = await save('ruh_ml_design_set', { p_id: b.dataset.dset, p_archive: on }, b);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(r.real ? L('savedReal') : L('saved')); loadDesigns(redraw);
    } catch (e) { toast(String(e.message || e), true); } });
}
/** people with the "Add designs" tick (not Super Admin): the design list with search and Add only */
export function designsOnlyView(me = {}) { S.only = true; S.darch = false; if (!S.osub || (S.osub === 'designs' && !me.designs) || (S.osub === 'colours' && !me.colours)) S.osub = me.designs ? 'designs' : 'colours';
  const sg = seg('osub', [me.designs ? ['designs', L('designs')] : null, me.colours ? ['colours', cw(0)] : null, ['skus', kw(0)]], S.osub || 'designs');
  if (S.osub === 'skus') return sg + skusView();
  if ((S.osub || 'designs') === 'colours') return sg + coloursView(false);
  return sg + howTo(esc({ en: 'Add design makes a new design card. Search first to check.', hi: 'डिज़ाइन जोड़ें से नया डिज़ाइन कार्ड बनता है। जोड़ने से पहले खोजकर देखें।', bn: 'ডিজাইন যোগ দিলে নতুন ডিজাইন কার্ড হয়। যোগ করার আগে খুঁজে দেখুন।' }[lang()] || '')) + designList(); }
export const wireDesignsOnly = (root, redraw) => { root.querySelectorAll('[data-osub]').forEach((b) => b.onclick = () => { S.osub = b.dataset.osub; S.cedit = ''; redraw(); });
  return S.osub === 'skus' ? wireSkuTab(root, redraw) : (S.osub || 'designs') === 'colours' ? wireColourTab(root, redraw) : wireDesignTab(root, redraw); };
// Colours with their ERP code (Ankit 4 Dec): the code makes the SKU (RUH + design + code + size), so it is never guessed.
// Super Admin, or a person with the "Add colours" tick. A colour with no code shows first as "Code needed".
const CW = { en: ['Colours', 'Add colour', 'Colour name', 'Code from the ERP', 'Code needed', 'Add code', 'Change code', 'SKUs', 'POs', 'The code must be the same as in the ERP. SKUs are made by themselves once the code is saved.', 'Use', 'Codes in the stock file with no colour yet', 'Use all suggested codes', 'SKUs in stock', 'Suggested from the stock file. Check it is the ERP code, then tap.'],
  hi: ['रंग', 'रंग जोड़ें', 'रंग का नाम', 'ERP वाला कोड', 'कोड चाहिए', 'कोड जोड़ें', 'कोड बदलें', 'SKU', 'PO', 'कोड वही हो जो ERP में है। कोड सेव होते ही SKU अपने आप बनते हैं।', 'लगाएँ', 'स्टॉक फ़ाइल के कोड जिनका रंग अभी नहीं है', 'सारे सुझाए कोड लगाएँ', 'SKU स्टॉक में', 'स्टॉक फ़ाइल से सुझाव। ERP कोड से मिलाएँ, फिर टैप करें।'],
  bn: ['রং', 'রং যোগ', 'রঙের নাম', 'ERP-র কোড', 'কোড দরকার', 'কোড যোগ', 'কোড বদলান', 'SKU', 'PO', 'কোড ERP-র মতোই হতে হবে। কোড সেভ হলেই SKU নিজে থেকে তৈরি হয়।', 'বসান', 'স্টক ফাইলের কোড যার রং এখনও নেই', 'সব প্রস্তাবিত কোড বসান', 'SKU স্টকে', 'স্টক ফাইল থেকে প্রস্তাব। ERP কোডের সাথে মিলিয়ে ট্যাপ করুন।'] };
const cw = (i) => (CW[lang()] || CW.en)[i];
const cEditName = () => ({ en: 'Edit name', hi: 'नाम बदलें', bn: 'নাম বদলান' }[lang()] || 'Edit name');
const cRenameForm = (name) => `<div class="card" data-crform style="display:grid;gap:10px;margin:0 0 12px"><label>${esc(cw(2))}<input id="crn" autocomplete="off" maxlength="40" value="${esc(fmtName(name))}"></label><div style="display:flex;gap:8px"><button class="btn-main" id="crsave" data-old="${esc(name)}" style="flex:1">${L('save')}</button><button id="crcancel">${L('back')}</button></div></div>`;
function coloursView(sup) { const z = S.cz, ed = S.cedit, hint = (S.ch && S.ch.hint) || {}, free = (S.ch && S.ch.free) || [], nh = (z || []).filter((r) => !r.code && hint[r.name]).length;
  const form = (name) => `<div class="card" data-cform style="display:grid;gap:10px;margin:0 0 12px">${name === '+' ? `<label>${esc(cw(2))}<input id="cnm" autocomplete="off" maxlength="40"></label>` : `<b>${esc(fmtName(name))}</b>`}
    <label>${esc(cw(3))}<input id="ccd" autocomplete="off" autocapitalize="characters" maxlength="3" style="max-width:120px"></label><div style="display:flex;gap:8px"><button class="btn-main" id="csave" style="flex:1">${L('save')}</button><button id="ccancel">${L('back')}</button></div></div>`;
  return `${howTo(esc(cw(9)))}${ed === '+' ? form('+') : `<div class="ml-bar"><button class="btn-main" id="cadd">+ ${esc(cw(1))}</button>${dlBar('cx')}</div>`}
    ${nh && !ed ? `<div class="card" data-chints style="display:grid;gap:8px;margin:0 0 12px"><span class="muted">${esc(cw(14))}</span><button id="cuseall">${esc(cw(12))} · ${fmtNum(nh)}</button></div>` : ''}
    ${!z ? skel() : `<p class="muted">${fmtNum(z.filter((r) => !r.code).length)} ${esc(cw(4))} · ${fmtNum(z.length)}</p><div class="list" data-clist>${z.map((r) => ed === r.name ? form(r.name) : S.crename === r.name ? cRenameForm(r.name) : listCard({
      title: `${(S.pal || {})[String(r.name || '').toUpperCase()] ? `<i data-cshade style="flex:none;width:28px;height:28px;border-radius:50%;background:${esc(S.pal[String(r.name).toUpperCase()])};box-shadow:inset 0 0 0 1px rgba(0,0,0,.12)"></i>` : ic('box')}<b>${esc(fmtName(r.name))}</b>`, status: r.code ? statusChip(r.code) : statusChip(cw(4), 'amber'),
      main: !r.code ? `${hint[r.name] ? `<button class="btn-main" data-cuse="${esc(r.name)}" data-code="${esc(hint[r.name].code)}">${esc(cw(10))} ${esc(hint[r.name].code)}</button>` : ''}<button ${hint[r.name] ? '' : 'class="btn-main" '}data-ccode="${esc(r.name)}">${esc(cw(5))}</button>` : sup ? `<button data-ccode="${esc(r.name)}">${esc(cw(6))}</button>` : '',
      menu: sup ? menu('cm:' + r.name, [{ label: cEditName(), attr: `data-crename="${esc(r.name)}"` }, { label: L('archive'), attr: `data-carch="${esc(r.name)}"`, bad: true }]) : '',
      sub: esc(dots(!r.code && hint[r.name] ? `${hint[r.name].code} · ${fmtNum(hint[r.name].skus)} ${cw(13)}` : '', r.pos ? `${fmtNum(r.pos)} ${cw(8)}` : '', r.skus ? `${fmtNum(r.skus)} ${cw(7)}` : '')) })).join('') || empty(L('none'))}</div>
      ${free.length ? `<div class="card" data-cfree style="display:grid;gap:8px;margin-top:12px"><b>${esc(cw(11))} · ${fmtNum(free.length)}</b><div style="display:flex;flex-wrap:wrap;gap:6px">${free.map((f) => `<span class="chip keepcase">${esc(f.code)} · ${fmtNum(f.skus)}</span>`).join('')}</div></div>` : ''}`}`; }
const loadColours = (redraw) => { if (S.cLoading) return; S.cLoading = true;   // one load at a time: hints redraws before colours resolves, and wireColourTab re-fires loadColours on every redraw while S.cz is null — without this guard that spawned an endless storm of ruh_ml_colours calls (22 Dec). finally → redraw so an error also clears the skeleton.
  rpc('ruh_ml_colour_hints').then((h) => { S.ch = h || {}; redraw(); }).catch(() => { S.ch = S.ch || {}; });
  return rpc('ruh_ml_colours').then((z) => { S.cz = Array.isArray(z) ? z : []; }).catch(() => { S.cz = S.cz || []; }).finally(() => { S.cLoading = false; redraw(); }); };
function wireColourTab(root, redraw) {
  if (!S.cz) return loadColours(redraw);
  wireDl(root, () => ({ title: `Ruh ${cw(0)}`, head: [cw(2), cw(3), cw(13), cw(8)], rows: (S.cz || []).map((r) => [fmtName(r.name), r.code || '', Number(r.skus || 0), Number(r.pos || 0)]) }), 'cx');
  if (!S.pal && !S.palAsk) { S.palAsk = 1; rpc('ruh_colour_palette').then((l) => { S.pal = {}; (Array.isArray(l) ? l : []).forEach((c) => { S.pal[String(c.n || '').toUpperCase()] = c.hex; }); redraw(); }).catch(() => { S.pal = {}; }); }   // the shade beside each colour (Ankit 5 Dec, neat look)
  const ca = root.querySelector('#cadd'); if (ca) ca.onclick = () => { S.cedit = '+'; redraw(); const i = document.getElementById('cnm'); if (i) i.focus(); };
  root.querySelectorAll('[data-ccode]').forEach((b) => b.onclick = () => { S.cedit = b.dataset.ccode; redraw(); const i = document.getElementById('ccd'); if (i) i.focus(); });
  root.querySelectorAll('[data-crename]').forEach((b) => b.onclick = () => { S.crename = b.dataset.crename; redraw(); const i = document.getElementById('crn'); if (i) { i.focus(); i.select(); } });
  const crc = root.querySelector('#crcancel'); if (crc) crc.onclick = () => { S.crename = null; redraw(); };
  const crs = root.querySelector('#crsave'); if (crs) crs.onclick = async () => { const nn = root.querySelector('#crn').value.trim(); if (!nn) return root.querySelector('#crn').focus();
    try { const r = await save('ruh_ml_list_set', { p: { kind: 'colours', v: crs.dataset.old, a: 'Rename', to: nn } }, crs);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true); toast(r.real ? L('savedReal') : L('saved')); S.crename = null; loadColours(redraw);
    } catch (e) { toast(String(e.message || e), true); } };
  root.querySelectorAll('[data-carch]').forEach((b) => b.onclick = async () => { if (!(await sure(L('sureArch')))) return;
    try { const r = await save('ruh_ml_list_set', { p: { kind: 'colours', v: b.dataset.carch, a: 'Archived' } }, b);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true); toast(r.real ? L('savedReal') : L('saved')); loadColours(redraw);
    } catch (e) { toast(String(e.message || e), true); } });
  const useOne = async (name, code, b) => { const r = await save('ruh_ml_colour_save', { p_name: name, p_code: code }, b); if (!r || r.ok === false) { toast((r && (r['msg_' + lang()] || r.msg)) || 'Error', true); return false; } return true; };
  root.querySelectorAll('[data-cuse]').forEach((b) => b.onclick = async () => { try { if (await useOne(b.dataset.cuse, b.dataset.code, b)) { toast(`${fmtName(b.dataset.cuse)} · ${b.dataset.code}`); loadColours(redraw); } } catch (e) { toast(String(e.message || e), true); } });
  const ua = root.querySelector('#cuseall'); if (ua) ua.onclick = async () => { const h = (S.ch && S.ch.hint) || {}; let n = 0; ua.disabled = true;
    try { for (const r of (S.cz || []).filter((x) => !x.code && h[x.name])) { if (await useOne(r.name, h[r.name].code, null)) n++; } } catch (e) { toast(String(e.message || e), true); }
    toast(`✓ ${fmtNum(n)}`); loadColours(redraw); };
  const cc = root.querySelector('#ccancel'); if (cc) cc.onclick = () => { S.cedit = ''; redraw(); };
  const cs = root.querySelector('#csave'); if (cs) cs.onclick = async () => { const nmI = root.querySelector('#cnm'), name = S.cedit === '+' ? (nmI ? nmI.value.trim() : '') : S.cedit, code = root.querySelector('#ccd').value.trim().toUpperCase();
    if (!name) return nmI && nmI.focus(); if (!/^[A-Z]{1,3}$/.test(code)) return root.querySelector('#ccd').focus();
    try { const r = await save('ruh_ml_colour_save', { p_name: name, p_code: code }, cs);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(`${fmtName(name)} · ${code}${r.skus ? ` · ${fmtNum(r.skus)} ${cw(7)}` : ''}`); S.cedit = ''; loadColours(redraw);
    } catch (e) { toast(String(e.message || e), true); } };
}
export const coloursBusy = () => !!S.cedit || !!S.kedit || !!S.crename;
// SKU list (Ankit 4 Dec): every SKU — made from POs and from the stock file — with search, Excel and PDF. Super Admin and the
// colours tick can correct or archive a PO-made SKU; SKUs from the stock file are changed in the ERP.
const KW = { en: ['SKUs', 'Search SKU, design or colour', 'All', 'From POs', 'From stock', 'Excel', 'PDF', 'Edit', 'in stock', 'SKU list', 'Design', 'Colour', 'Code', 'Size', 'From', 'Stock', 'First PO', 'PDF has the first 1,000 rows. Use Excel for all.'],
  hi: ['SKU', 'SKU, डिज़ाइन या रंग खोजें', 'सभी', 'PO से', 'स्टॉक से', 'एक्सेल', 'PDF', 'बदलें', 'स्टॉक में', 'SKU लिस्ट', 'डिज़ाइन', 'रंग', 'कोड', 'साइज़', 'कहाँ से', 'स्टॉक', 'पहला PO', 'PDF में पहली 1,000 लाइनें हैं। पूरी लिस्ट के लिए एक्सेल लें।'],
  bn: ['SKU', 'SKU, ডিজাইন বা রং খুঁজুন', 'সব', 'PO থেকে', 'স্টক থেকে', 'এক্সেল', 'PDF', 'বদলান', 'স্টকে', 'SKU তালিকা', 'ডিজাইন', 'রং', 'কোড', 'সাইজ', 'কোথা থেকে', 'স্টক', 'প্রথম PO', 'PDF-এ প্রথম ১,০০০ লাইন। সবের জন্য এক্সেল নিন।'] };
const kw = (i) => (KW[lang()] || KW.en)[i];
// SKUs by design (Ankit 11 Dec 23:07): one row per design with its colour codes; tick designs → one Print sticker for all of them
const KS = { en: { byD: 'By design', byS: 'By size', print: 'Print sticker', pick: 'Tick the designs to print', printed: 'Printed' },
  hi: { byD: 'डिज़ाइन अनुसार', byS: 'साइज़ अनुसार', print: 'स्टिकर प्रिंट करें', pick: 'प्रिंट के लिए डिज़ाइन चुनें', printed: 'प्रिंट हुआ' },
  bn: { byD: 'ডিজাইন অনুযায়ী', byS: 'সাইজ অনুযায়ী', print: 'স্টিকার প্রিন্ট', pick: 'প্রিন্টের জন্য ডিজাইন বাছুন', printed: 'প্রিন্ট হয়েছে' } };
const ks = (k) => (KS[lang()] || KS.en)[k];
const kvSeg = () => seg('kv', [['design', ks('byD')], ['size', ks('byS')]], S.kv || 'design');
const kSel = () => (S.ksel = S.ksel || new Map());
const kBtn = () => `🏷 ${esc(ks('print'))}${kSel().size ? ` · ${fmtNum(kSel().size)}` : ''}`;
function skuDesignsView() { const z = S.kdz, sel = kSel();
  return `${kvSeg()}<div class="ml-bar"><input id="kq" type="search" placeholder="${esc(kw(1))}" value="${esc(S.kq || '')}"></div>
    <div class="ml-bar"><button id="kstk" class="btn-main" style="flex:1;min-height:48px">${kBtn()}</button></div>
    ${!z ? skel() : `<p class="muted" data-kdcount>${fmtNum(z.rows.length)}${z.total > z.rows.length ? '+' : ''} / ${fmtNum(z.total)}</p><div class="list" data-kdlist>${z.rows.map((r) => `<label class="card" style="display:flex;gap:12px;align-items:center;min-height:56px;cursor:pointer">
      <input type="checkbox" data-kd="${esc(r.d)}" ${sel.has(r.d) ? 'checked' : ''} style="width:24px;height:24px;flex:none">
      <span style="flex:1;min-width:0"><b class="num">${esc(r.d)}</b><br><small class="muted">${esc((r.codes || []).map((c) => c.slice(3 + String(r.d).length) || c).join(' · '))}</small></span>
      <span style="text-align:right;display:grid">${r.po ? `<small class="muted">${esc(r.po)}</small>` : ''}${r.printed ? `<small class="green" data-kdp>${esc(ks('printed'))} ${fmtNum(r.printed)}× · ${esc(fmtDate(r.last))}</small>` : ''}</span></label>`).join('') || empty(L('none'))}</div>`}`; }
const loadSkuDesigns = (redraw) => rpc('ruh_sku_designs', { p_q: S.kq || '', p_limit: 200 }).then((z) => { S.kdz = z; softly('#kq', redraw);
  const q = document.getElementById('kq'); if (q && S.kq && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }).catch(() => { S.kdz = S.kdz || { rows: [], total: 0 }; redraw(); });
function wireSkuDesigns(root, redraw) {
  if (!S.kdz) return loadSkuDesigns(redraw);
  const q = root.querySelector('#kq'); let tm; if (q) q.oninput = () => { S.kq = q.value; clearTimeout(tm); tm = setTimeout(() => loadSkuDesigns(redraw), 350); };
  const btn = root.querySelector('#kstk');
  root.querySelectorAll('[data-kd]').forEach((c) => c.onchange = () => { const r = (S.kdz.rows || []).find((x) => x.d === c.dataset.kd);
    if (c.checked && r) kSel().set(r.d, r.codes || []); else kSel().delete(c.dataset.kd); if (btn) btn.innerHTML = kBtn(); });
  if (btn) btn.onclick = () => { if (!kSel().size) return toast(ks('pick'), true); const bl = [...kSel()].map(([d, codes]) => ({ d, codes })); import('../../shared/sku_sticker.js').then((m) => m.openSkuSticker(bl, 0, { source: 'Masters' })); };
}
// Manual SKU add (Ankit 16 Dec): a SKU is normally auto-made from design+colour+size; this lets the owner add one by hand too.
const SKA = { en: ['Add SKU', 'Design number', 'Colour name', 'Size', 'Manual'], hi: ['SKU जोड़ें', 'डिज़ाइन नंबर', 'रंग का नाम', 'साइज़', 'हाथ से'], bn: ['SKU যোগ', 'ডিজাইন নম্বর', 'রঙের নাম', 'সাইজ', 'হাতে'] };
const ska = (i) => (SKA[lang()] || SKA.en)[i];
const SKU_SIZES = ['S', 'M', 'L', 'XL', '2XL', '3XL', '4XL', '5XL'];
const skuAddForm = () => `<div class="card" data-kaform style="display:grid;gap:10px;margin:0 0 12px">
    <label>${esc(ska(1))}<input id="ka_d" autocomplete="off" maxlength="30"></label>
    <label>${esc(ska(2))}<input id="ka_c" autocomplete="off" autocapitalize="characters" maxlength="40"></label>
    <label>${esc(ska(3))}<select id="ka_z">${SKU_SIZES.map((s) => `<option value="${s}">${s}</option>`).join('')}</select></label>
    <div style="display:flex;gap:8px"><button class="btn-main" id="ka_save" style="flex:1">${L('save')}</button><button id="ka_cancel">${L('back')}</button></div></div>`;
function skusView() { if ((S.kv || 'design') === 'design') return skuDesignsView(); const z = S.kz, src = S.ksrc || 'all', ed = (r) => z && z.can && r.src !== 'Stock';
  return `${kvSeg()}<div class="ml-bar"><input id="kq" type="search" placeholder="${esc(kw(1))}" value="${esc(S.kq || '')}">${seg('ksrc', [['all', kw(2)], ['po', kw(3)], ['stock', kw(4)]], src)}</div>
    ${S.kadd ? skuAddForm() : `<div class="ml-bar"><button class="btn-main" id="kadd">+ ${esc(ska(0))}</button></div>`}
    <div class="ml-bar"><button id="kxl" class="btn-main">${esc(kw(5))}</button><button id="kpdf">${esc(kw(6))}</button>${seg('karch', [['0', kw(0)], ['1', L('arch')]], S.karch ? '1' : '0')}</div>
    ${!z ? skel() : `<p class="muted" data-kcount>${fmtNum(z.rows.length)}${z.total > z.rows.length ? '+' : ''} / ${fmtNum(z.total)} · ${esc(kw(3))} ${fmtNum(z.po)} · ${esc(kw(4))} ${fmtNum(z.stock)}</p><div class="list" data-klist>${z.rows.map((r) => S.kedit === r.sku
      ? `<div class="card" data-kform style="display:grid;gap:10px"><label>SKU<input id="knew" autocomplete="off" autocapitalize="characters" maxlength="40" value="${esc(r.sku)}"></label><div style="display:flex;gap:8px"><button class="btn-main" id="ksave" style="flex:1">${L('save')}</button><button id="kcancel">${L('back')}</button></div></div>`
      : listCard({ title: `<b class="num">${esc(r.sku)}</b>`, status: r.src === 'PO' ? statusChip('PO') : r.src === 'manual' ? statusChip(ska(4), 'green') : statusChip(kw(15), 'green'),
        menu: menu('sku:' + r.sku, S.karch ? [ed(r) ? { label: L('restore'), attr: `data-karc="${esc(r.sku)}" data-a="0"` } : null] : [ed(r) ? { label: kw(7), attr: `data-kedit="${esc(r.sku)}"` } : null, ed(r) ? { label: L('archive'), attr: `data-karc="${esc(r.sku)}" data-a="1"` } : null]),
        sub: esc(dots(r.d, r.c ? fmtName(r.c) : r.cc, r.z, r.qty != null ? `${fmtNum(r.qty)} ${kw(8)}` : '', r.po || '')) })).join('') || empty(L('none'))}</div>`}`; }
const loadSkus = (redraw) => rpc('ruh_ml_skus', { p_q: S.kq || '', p_src: S.ksrc || 'all', p_arch: !!S.karch, p_limit: 200 }).then((z) => { S.kz = z; softly('#kq', redraw);
  const q = document.getElementById('kq'); if (q && S.kq && document.activeElement !== q) { q.focus(); q.setSelectionRange(q.value.length, q.value.length); } }).catch(() => { S.kz = S.kz || { rows: [], total: 0, po: 0, stock: 0 }; });
const skuAll = (n) => rpc('ruh_ml_skus', { p_q: S.kq || '', p_src: S.ksrc || 'all', p_arch: !!S.karch, p_limit: n });
function wireSkuTab(root, redraw) {
  root.querySelectorAll('[data-kv]').forEach((b) => b.onclick = () => { S.kv = b.dataset.kv; redraw(); });
  if ((S.kv || 'design') === 'design') return wireSkuDesigns(root, redraw);
  if (!S.kz) return loadSkus(redraw);
  const q = root.querySelector('#kq'); let tm; if (q) q.oninput = () => { S.kq = q.value; clearTimeout(tm); tm = setTimeout(() => loadSkus(redraw), 350); };
  root.querySelectorAll('[data-ksrc]').forEach((b) => b.onclick = () => { S.ksrc = b.dataset.ksrc; S.kz = null; redraw(); });
  root.querySelectorAll('[data-karch]').forEach((b) => b.onclick = () => { S.karch = b.dataset.karch === '1'; S.kz = null; redraw(); });
  const kadd = root.querySelector('#kadd'); if (kadd) kadd.onclick = () => { S.kadd = true; redraw(); const i = document.getElementById('ka_d'); if (i) i.focus(); };
  const kac = root.querySelector('#ka_cancel'); if (kac) kac.onclick = () => { S.kadd = false; redraw(); };
  const kas = root.querySelector('#ka_save'); if (kas) kas.onclick = async () => {
    try { const r = await save('ruh_ml_sku_add', { p_design: root.querySelector('#ka_d').value.trim(), p_colour: root.querySelector('#ka_c').value.trim(), p_size: root.querySelector('#ka_z').value }, kas);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast((r.msg || L('saved')) + (r.sku ? ' · ' + r.sku : '')); S.kadd = false; S.kq = r.sku || S.kq; loadSkus(redraw);
    } catch (e) { toast(String(e.message || e), true); } };
  const head = ['SKU', kw(10), kw(11), kw(12), kw(13), kw(14), kw(15), kw(16)], line = (r) => [r.sku, String(r.d || ''), r.c ? fmtName(r.c) : '', r.cc || '', r.z || '', r.src, r.qty == null ? '' : Number(r.qty), r.po || ''];
  const xl = root.querySelector('#kxl'); if (xl) xl.onclick = async () => { xl.disabled = true; try { const z = await skuAll(30000); saveBlob(xlsxBlob([head, ...z.rows.map(line)], 'SKUs'), fileName('Ruh SKU list', 'xlsx')); toast(`${kw(5)} ✓ ${fmtNum(z.rows.length)}`); } catch (e) { toast(String(e.message || e), true); } xl.disabled = false; };
  const pdf = root.querySelector('#kpdf'); if (pdf) pdf.onclick = async () => { pdf.disabled = true; try { const z = await skuAll(1000);
      printPaper(kw(9), `${z.total > z.rows.length ? `<p style="color:var(--mute);font-size:12px">${esc(kw(17))}</p>` : ''}<table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr>${head.map((h) => `<th style="text-align:left;padding:4px;border-bottom:1px solid var(--sand);color:var(--mute)">${esc(h)}</th>`).join('')}</tr></thead><tbody>${z.rows.map((r) => `<tr>${line(r).map((v) => `<td style="padding:4px;border-bottom:1px solid var(--tint)">${esc(v)}</td>`).join('')}</tr>`).join('')}</tbody></table>`, 'Ruh SKU list');
    } catch (e) { toast(String(e.message || e), true); } pdf.disabled = false; };
  root.querySelectorAll('[data-kedit]').forEach((b) => b.onclick = () => { S.kedit = b.dataset.kedit; redraw(); const i = document.getElementById('knew'); if (i) i.focus(); });
  const kc = root.querySelector('#kcancel'); if (kc) kc.onclick = () => { S.kedit = ''; redraw(); };
  const act = async (args, btn) => { try { const r = await save('ruh_ml_sku_set', args, btn); if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true); toast(r.msg || L('saved')); S.kedit = ''; loadSkus(redraw); } catch (e) { toast(String(e.message || e), true); } };
  const ks = root.querySelector('#ksave'); if (ks) ks.onclick = () => act({ p_sku: S.kedit, p_new: root.querySelector('#knew').value.trim().toUpperCase() }, ks);
  root.querySelectorAll('[data-karc]').forEach((b) => b.onclick = async () => { const on = b.dataset.a === '1'; if (on && !(await sure(L('sureArch')))) return; act({ p_sku: b.dataset.karc, p_archive: on }, b); });
}
export function wireAdmin(root, redraw) {
  root.querySelectorAll('[data-asub]').forEach((b) => b.onclick = () => { S.sub = b.dataset.asub; redraw(); });
  if (S.sub === 'lists') return wireLists(root, redraw);
  if (S.sub === 'check') { if (!S.ck) rpc('ruh_ml_checks').then((c) => { S.ck = c; redraw(); }).catch(() => { S.ck = { items: [] }; }); return; }
  if (S.sub === 'levels') {
    if (!S.lv) { rpc('ruh_ml_levels').then((l) => { S.lv = l; redraw(); }).catch(() => { S.lv = []; }); return; }
    root.querySelectorAll('[data-lvsub]').forEach((b) => b.onclick = () => { S.lvSub = b.dataset.lvsub; redraw(); });
    if ((S.lvSub || 'powers') === 'powers') {
      if (!S.pg) { rpc('ruh_ml_powers').then((g) => { S.pg = g; redraw(); }).catch(() => { S.pg = {}; redraw(); }); return; }
      root.querySelectorAll('[data-pgapp]').forEach((b) => b.onclick = () => { S.pgApp = b.dataset.pgapp; redraw(); });
      root.querySelectorAll('[data-pgt]').forEach((b) => b.onclick = async () => {
        const app = S.pgApp && S.pg[S.pgApp] ? S.pgApp : Object.keys(S.pg).sort()[0], on = b.getAttribute('aria-pressed') !== 'true';
        try { const r = await save('ruh_ml_level_power_save', { p_app: app, p_power: b.dataset.pgt, p_level: b.dataset.pgl, p_on: on }, b);
          if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
          const row = (S.pg[app] || []).find((x) => x.a === b.dataset.pgt); if (row) (row.d = row.d || {})[b.dataset.pgl] = !!r.can;
          toast(L('savedReal')); redraw(); } catch (e) { toast(String(e.message || e), true); } });
      return;
    }
    root.querySelectorAll('[data-lved]').forEach((b) => b.onclick = () => { S.lvEdit = b.dataset.lved; redraw(); });
    root.querySelectorAll('[data-lvsave]').forEach((b) => b.onclick = async () => {
      try { const r = await save('ruh_ml_level_work', { p_level: b.dataset.lvsave, p_work: root.querySelector('[data-lvwork]').value }, b);
        if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
        toast(L('saved')); S.lvEdit = null; S.lv = await rpc('ruh_ml_levels'); redraw(); } catch (e) { toast(String(e.message || e), true); } });
    return;
  }
  if (S.sub === 'designs') return wireDesignTab(root, redraw);
  if (S.sub === 'colours') return wireColourTab(root, redraw);
  if (S.sub === 'skus') return wireSkuTab(root, redraw);
  if (!S.d) { loadAdmin().then(redraw).catch(() => {}); return; }
  if (S.sub === 'arch' && !S.la) { rpc('ruh_ml_lists_archived').then((l) => { S.la = l; redraw(); }).catch(() => { S.la = []; }); }
  const send = async (fn, args, btn) => {
    try {
      const r = await save(fn, args, btn);
      if (!r || r.ok === false) return toast((r && r.msg) || 'Error', true);
      toast(r.real ? L('savedReal') : L('saved')); S.form = null; S.la = null; await loadAdmin(); redraw();   // links, departments, KPI stay TEST
    } catch (e) { toast(String(e.message || e), true); }
  };
  const kindOf = { sheet: 'link', depts: 'dept', kpi: 'role' };
  root.querySelectorAll('[data-adept]').forEach((b) => b.onclick = () => { S.dept = b.dataset.adept; redraw(); });
  root.querySelectorAll('[data-aadd]').forEach((b) => b.onclick = () => { S.form = { kind: b.dataset.aadd }; redraw(); scrollTo(0, 0); });
  root.querySelectorAll('[data-aed]').forEach((b) => b.onclick = () => { S.form = { kind: kindOf[S.sub], id: b.dataset.aed }; redraw(); scrollTo(0, 0); });
  const bk = root.querySelector('[data-aback]'); if (bk) bk.onclick = () => { S.form = null; redraw(); };
  root.querySelectorAll('[data-aform] [data-set] .chip').forEach((b) => b.onclick = () => b.classList.toggle('on'));
  const sv = root.querySelector('[data-asave]');
  if (sv) sv.onclick = () => send('ruh_ml_edit_save', { p: { kind: S.form.kind, key: S.form.id || '', data: readForm(root) } }, sv);
  root.querySelectorAll('[data-aarch]').forEach((b) => b.onclick = async () => {
    const on = b.dataset.aarch === '1';
    if (on && !(await sure(L('sureArch')))) return;
    if (b.dataset.kind === 'person') return send('ruh_ml_person_act', { p_u: b.dataset.key, p_act: 'restore' }, b);
    if (b.dataset.kind === 'list') { const [k, ...v] = b.dataset.key.split('|'); return send('ruh_ml_list_restore', { p_kind: k, p_value: v.join('|') }, b); }
    send('ruh_ml_edit_save', { p: { kind: b.dataset.kind, key: b.dataset.key, archived: on } }, b);
  });
  root.querySelectorAll('[data-aundo]').forEach((b) => b.onclick = () => send('ruh_ml_edit_save', { p: { kind: b.dataset.kind, key: b.dataset.aundo, undo: 'true' } }, b));
  const pb = root.querySelector('[data-apub]');
  if (pb) pb.onclick = () => send('ruh_ml_edit_save', { p: { kind: 'setting', key: 'kpi_public', data: { on: pb.dataset.apub === '1' } } }, pb);
}
