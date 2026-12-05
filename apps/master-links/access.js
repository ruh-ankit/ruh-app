// Master Links → People → Access (Ankit 5 Dec 2026). ONE place for all power:
//   1. Who gets what: people down, apps across, one level in each cell (No access · Viewer · Staff · Admin · Super Admin).
//   2. What each level can do: pick an app (or tap its name in the grid) and tick the powers of Viewer / Staff / Admin.
// Department and position are tags only. Owners of the system (locked) have everything. Only owners open this tab.
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { howTo } from '../../shared/clean.js';
import { skel, empty } from './look.js';
import { save } from '../../shared/save.js';
import { fmtName, fmtDate } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { toast } from '../../shared/ui.js';
import { lang } from '../../shared/words.js';

const W = {
  en: { how: 'Tap a person. Then pick a level for each app.', howPw: 'Pick an app. Tick what each level can do in it.', back: 'Back', log: 'Changes', logNone: 'No changes yet', rates: 'Can see cost rates', ratesHow: 'Given person by person. A level never shows rates.', tag: 'tag only', viewAs: 'View as', every: 'Everything', lvOnly: 'Open and use the app', who: 'People', what: 'Level powers', search: 'Search a person', person: 'Person',
    none: 'No access', owner: 'Owner · everything', choose: 'choose', power: 'Power', all: 'Super Admin always has everything.', noPw: 'This app has no power list yet. The level alone decides.',
    old: 'Old level. Pick Staff or Admin.', app: 'App' },
  hi: { how: 'व्यक्ति पर टैप करें। फिर हर ऐप का लेवल चुनें।', howPw: 'ऐप चुनें। हर लेवल क्या कर सकता है, टिक करें।', back: 'वापस', log: 'बदलाव', logNone: 'अभी कोई बदलाव नहीं', rates: 'लागत रेट देख सकते हैं', ratesHow: 'हर व्यक्ति को अलग से दिया जाता है। लेवल से रेट नहीं दिखते।', tag: 'सिर्फ़ टैग', viewAs: 'इनकी तरह देखें', every: 'सब कुछ', lvOnly: 'ऐप खोलना और चलाना', who: 'लोग', what: 'लेवल की पावर', search: 'व्यक्ति खोजें', person: 'व्यक्ति',
    none: 'ऐक्सेस नहीं', owner: 'मालिक · सब कुछ', choose: 'चुनें', power: 'पावर', all: 'सुपर एडमिन के पास हमेशा सब कुछ है।', noPw: 'इस ऐप की पावर सूची अभी नहीं है। सिर्फ़ लेवल तय करता है।',
    old: 'पुराना लेवल। स्टाफ या एडमिन चुनें।', app: 'ऐप' },
  bn: { how: 'ব্যক্তিতে ট্যাপ করুন। তারপর প্রতিটি অ্যাপের লেভেল বাছুন।', howPw: 'অ্যাপ বাছুন। প্রতিটি লেভেল কী পারে, টিক দিন।', back: 'পিছনে', log: 'বদল', logNone: 'এখনও কোনো বদল নেই', rates: 'খরচের রেট দেখতে পারেন', ratesHow: 'প্রতি জনকে আলাদা করে দেওয়া হয়। লেভেল থেকে রেট দেখা যায় না।', tag: 'শুধু ট্যাগ', viewAs: 'তাঁর মতো দেখুন', every: 'সব কিছু', lvOnly: 'অ্যাপ খোলা ও চালানো', who: 'লোক', what: 'লেভেলের ক্ষমতা', search: 'ব্যক্তি খুঁজুন', person: 'ব্যক্তি',
    none: 'অ্যাক্সেস নেই', owner: 'মালিক · সব কিছু', choose: 'বাছুন', power: 'ক্ষমতা', all: 'সুপার অ্যাডমিনের সবসময় সব আছে।', noPw: 'এই অ্যাপের ক্ষমতার তালিকা এখনও নেই। শুধু লেভেল ঠিক করে।',
    old: 'পুরনো লেভেল। স্টাফ বা অ্যাডমিন বাছুন।', app: 'অ্যাপ' },
};
const L = pick(W);
const A = { d: null, pg: null, app: '', q: '', u: '', part: 'who', va: null };
const LV = ['Viewer', 'Staff', 'Admin', 'Super Admin'], CL = { Viewer: 'vw', Staff: 'st', Admin: 'ad', 'Super Admin': 'sa', 'Department Head': 'old' };
const PWL = ['Viewer', 'Staff', 'Admin'], PWK = { Viewer: 'Viewer', Staff: 'Staff', Admin: 'General Manager' };   // the grid keeps Admin under its standard name
const nice = (k) => { const s = String(k || '').replace(/_/g, ' ').trim(); return s ? s[0].toUpperCase() + s.slice(1) : s; };
export const ACCESS_CSS = `.ac-wrap{overflow-x:auto;background:#fff;border-radius:16px;box-shadow:var(--shadow);margin:8px 0 6px}.ac-t{border-collapse:collapse;min-width:100%;font-size:13px}
.ac-t th,.ac-t td{padding:8px 6px;border-bottom:1px solid var(--sand);text-align:center;white-space:nowrap}.ac-t thead th{font-size:12.5px;font-weight:600}
.ac-t .who{position:sticky;left:0;background:#fff;text-align:left;padding-left:12px;min-width:132px;z-index:1}.ac-t .who b{display:block;font-size:14px}.ac-t .who small{color:var(--muted,#8A7F76);font-size:11.5px;white-space:normal}
.ac-ah{background:none;border:0;border-bottom:1px dashed #B08D57;border-radius:0;padding:2px 0;font:inherit;color:#6B1E2E;font-weight:600;min-height:0;box-shadow:none}.ac-ah.on{border-bottom:2px solid #6B1E2E}
.ac-s{appearance:none;-webkit-appearance:none;border-radius:99px;padding:7px 12px;font:inherit;font-size:12px;font-weight:600;text-align:center;text-align-last:center;min-width:104px;min-height:34px;border:1px solid transparent;cursor:pointer}
.ac-s.sa{background:#6B1E2E;color:#fff}.ac-s.ad{background:#EBD9C0;color:#5A3D12}.ac-s.st{background:#F3E9DF;color:#6B1E2E}.ac-s.vw{background:#fff;color:#6B6159;border-color:#E3D9CB}.ac-s.no{background:transparent;color:#B5AAA0;font-weight:400}
.ac-s.old{background:#FBE7B9;color:#7A5A1E;border-color:#E0B64F}.ac-own{color:#6B1E2E;font-weight:600;text-align:left!important;padding-left:14px!important}
.ac-h{font-weight:600;margin:16px 0 4px;display:flex;align-items:center;gap:8px}.ac-n{display:inline-grid;place-items:center;width:24px;height:24px;border-radius:50%;background:#B08D57;color:#fff;font-size:13px}
.ac-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}.ac-bar select,.ac-bar input{flex:1 1 200px;min-width:0}.ac-p td:first-child,.ac-p th:first-child{text-align:left;padding-left:12px;white-space:normal;min-width:150px}
.ac-two{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:4px 0 6px}.ac-two button{min-height:52px;border-radius:14px;background:#fff;color:#6B1E2E;font-weight:600;box-shadow:var(--shadow);border:1px solid transparent}.ac-two button.on{background:#6B1E2E;color:#fff}
.ac-row{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;text-align:left;background:#fff;border-radius:14px;box-shadow:var(--shadow);padding:12px 14px;margin:8px 0;border:0;color:inherit;min-height:0}
.ac-row span{display:grid;gap:2px;min-width:0}.ac-row b{font-size:15px}.ac-row small{color:#8A7F76;font-size:12px}.ac-row em{font-style:normal;font-size:12.5px;color:#6B1E2E;white-space:pre-wrap;overflow-wrap:anywhere}.ac-row em.old{color:#7A5A1E}.ac-row i{font-style:normal;font-size:22px;color:#B08D57}
.ac-card{display:grid;gap:0;margin-top:10px}.ac-top{display:flex;justify-content:space-between;align-items:center;gap:10px;padding-bottom:10px;border-bottom:1px solid var(--sand)}.ac-top span{display:grid}.ac-nm{font-size:18px}.ac-top small{color:#8A7F76;font-size:12px}
.ac-line{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:9px 0;border-bottom:1px solid #F4EFE8}.ac-line span{display:grid;font-weight:500}.ac-line small.old{color:#7A5A1E;font-weight:400;font-size:12px}.ac-line span{min-width:0}.ac-line .ac-s{flex:0 0 150px;width:150px;max-width:150px;min-width:0}
.ac-va{display:grid;gap:2px;padding:9px 0;border-bottom:1px solid #F4EFE8}.ac-va span{color:#5C534B;font-size:13px}.ac-card .ac-own{padding:14px 0 4px}
.ac-p thead th{white-space:normal;padding:8px 3px}.ac-p td{padding:8px 3px}
.ac-line small{display:block;color:#8A7F76;font-weight:400;font-size:12px}.ac-rt{background:#FAF6F0;border-radius:12px;padding:10px 12px;margin:10px 0 4px;border-bottom:0}
.ac-sw{flex:0 0 54px;width:54px;height:32px;min-height:32px;border-radius:99px;background:#D9CFC3;border:0;padding:3px;box-shadow:none;display:flex}.ac-sw i{width:26px;height:26px;border-radius:50%;background:#fff;transition:transform .15s}.ac-sw.on{background:#6B1E2E}.ac-sw.on i{transform:translateX(22px)}
.ac-log{background:#fff;border-radius:14px;box-shadow:var(--shadow);padding:12px 14px;margin-top:14px}.ac-log summary{font-weight:600;color:#6B1E2E;cursor:pointer}
.ac-k{width:34px;height:34px;min-height:34px;border-radius:10px;border:1px solid #E3D9CB;background:#fff;color:#fff;padding:0;box-shadow:none}.ac-k.on{background:#6B1E2E;border-color:#6B1E2E}.ac-k[disabled]{opacity:.45}`;

// Simple layout (Ankit 5 Dec 10:26): two big choices on top — People | Level powers. People = a list; tap a person = one row per app with one picker.
const sumOf = (p) => p.owner ? L('owner') : (p.rates ? `₹ ${L('rates')}   ` : '') + (Object.entries(p.a || {}).sort().map(([a, l]) => `${a} · ${l}`).join('   ') || L('none'));
function listHtml() {
  const d = A.d, k = A.q.trim().toLowerCase(), ppl = d.people.filter((p) => !k || `${p.n} ${p.u} ${p.dep || ''}`.toLowerCase().includes(k));
  return `<div class="ac-bar"><input id="acq" type="search" placeholder="${esc(L('search'))}" value="${esc(A.q)}"></div><div data-aclist>${ppl.map((p) =>
    `<button type="button" class="ac-row keepcase" data-acopen="${esc(p.u)}"><span><b>${esc(fmtName(p.n))}</b><small>${esc([p.dep, p.pos].filter(Boolean).join(' · '))}</small><em${Object.values(p.a || {}).includes('Department Head') ? ' class="old"' : ''}>${esc(sumOf(p))}</em></span><i aria-hidden="true">›</i></button>`).join('') || empty(L('none'))}</div>`;
}
function personHtml(p) {
  const d = A.d;
  return `<button type="button" data-acback>← ${esc(L('back'))}</button><section class="card ac-card"><div class="ac-top"><span><b class="ac-nm">${esc(fmtName(p.n))}</b><small>${esc([p.dep, p.pos].filter(Boolean).join(' · '))} · ${esc(L('tag'))}</small></span>${p.owner ? '' : `<button type="button" data-acview="${esc(p.u)}">${esc(L('viewAs'))}</button>`}</div>
    ${p.owner ? '' : `<div class="ac-line ac-rt"><span>${esc(L('rates'))}<small>${esc(L('ratesHow'))}</small></span><button type="button" class="ac-sw${p.rates ? ' on' : ''}" data-acrates="${esc(p.u)}" role="switch" aria-checked="${!!p.rates}" aria-label="${esc(L('rates'))}"><i></i></button></div>`}
    ${p.owner ? `<div class="ac-own" data-acowner="${esc(p.u)}">${esc(L('owner'))}</div>` : d.apps.map((a) => { const cur = (p.a || {})[a] || 'None', old = cur === 'Department Head';
      return `<div class="ac-line"><span>${esc(a)}${old ? `<small class="old">${esc(L('old'))}</small>` : ''}</span><select class="ac-s keepcase ${cur === 'None' ? 'no' : CL[cur] || 'old'}" data-acu="${esc(p.u)}" data-aca="${esc(a)}" data-was="${esc(cur)}"><option value="None"${cur === 'None' ? ' selected' : ''}>${esc(L('none'))}</option>${
        LV.map((l) => `<option value="${l}"${cur === l ? ' selected' : ''}>${l}</option>`).join('')}${LV.includes(cur) || cur === 'None' ? '' : `<option value="${esc(cur)}" selected>${esc(cur)} · ${esc(L('choose'))}</option>`}</select></div>`; }).join('')}</section>
    ${A.va && A.va.u === p.u ? `<section class="card ac-card" data-acva><b>${esc(L('viewAs'))} · ${esc(fmtName(p.n))}</b>${(A.va.apps || []).length ? A.va.apps.map((x) => `<div class="ac-va"><b>${esc(x.app)} · ${esc(x.level)}</b><span>${(x.can || []).length ? esc(x.can.map(nice).join(' · ')) : esc(x.level === 'Super Admin' ? L('every') : L('lvOnly'))}</span></div>`).join('') : empty(L('none'))}</section>` : ''}`;
}
// every change of access: who changed whose level in which app, from what to what (owners only)
function logHtml() {
  return `<details class="ac-log" data-aclog${A.logOpen ? ' open' : ''}><summary>${esc(L('log'))}</summary>${!A.logOpen ? '' : !A.log ? skel() : A.log.length ? A.log.map((x) =>
    `<div class="ac-va"><b>${esc(fmtName(x.u || ''))} · ${esc(x.app === 'rates' ? L('rates') : x.app || '')}</b><span>${esc(x.was || L('none'))} → ${esc(x.now === 'None' ? L('none') : x.now || '')} · ${esc(fmtName(x.by || ''))} · ${esc(fmtDate(String(x.at || '').slice(0, 10)))}</span></div>`).join('') : empty(L('logNone'))}</details>`;
}
function powersHtml() {
  const d = A.d, app = A.app || d.apps[0], rows = ((A.pg || {})[app] || []).filter((r) => !/^(see_)?(rates?|cost)$/i.test(r.a));
  return `<div class="ac-bar"><select id="acapp" class="keepcase" aria-label="${esc(L('app'))}">${d.apps.map((a) => `<option${a === app ? ' selected' : ''}>${esc(a)}</option>`).join('')}</select></div>
    ${!A.pg ? skel() : !rows.length ? empty(L('noPw')) : `<div class="ac-wrap"><table class="ac-t ac-p" data-acpw="${esc(app)}"><thead><tr><th>${esc(L('power'))}</th>${PWL.map((l) => `<th>${l}</th>`).join('')}<th>Super Admin</th></tr></thead><tbody>${
      rows.map((r) => `<tr><td>${esc(nice(r.a))}</td>${PWL.map((l) => { const on = !!(r.d || {})[PWK[l]];
        return `<td><button type="button" class="ac-k${on ? ' on' : ''}" data-ack="${esc(r.a)}" data-acl="${l}" aria-pressed="${on}">✓</button></td>`; }).join('')}<td><button type="button" class="ac-k on" disabled>✓</button></td></tr>`).join('')
    }</tbody></table></div><div class="muted" style="font-size:12.5px">${esc(L('all'))}</div>`}`;
}
export function accessView() {
  if (!A.d) return `<style>${ACCESS_CSS}</style>${skel()}`;
  const p = A.u && A.d.people.find((x) => x.u === A.u);
  if (p) return `<style>${ACCESS_CSS}</style>${personHtml(p)}`;
  return `<style>${ACCESS_CSS}</style><div class="ac-two"><button type="button" class="${A.part !== 'pw' ? 'on' : ''}" data-acpart="who">${esc(L('who'))}</button><button type="button" class="${A.part === 'pw' ? 'on' : ''}" data-acpart="pw">${esc(L('what'))}</button></div>
    ${A.part === 'pw' ? howTo(esc(L('howPw'))) + powersHtml() : howTo(esc(L('how'))) + listHtml() + logHtml()}`;
}
export async function loadAccess() { A.d = await rpc('ruh_ml_access'); if (!A.app) A.app = (A.d.apps || [])[0] || ''; return A.d; }
export const accessBusy = () => !!A.u;
export function wireAccess(root, redraw) {
  if (!A.d) { loadAccess().then(redraw).catch(() => { A.d = { apps: [], people: [] }; redraw(); }); return; }
  if (!A.pg && A.part === 'pw') rpc('ruh_ml_powers').then((g) => { A.pg = g || {}; redraw(); }).catch(() => { A.pg = {}; redraw(); });
  const q = root.querySelector('#acq');
  if (q) q.oninput = () => { A.q = q.value; redraw(); const n = root.querySelector('#acq'); if (n) { n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } } };
  const lg = root.querySelector('[data-aclog]'); if (lg) lg.ontoggle = () => { if (lg.open === !!A.logOpen) return; A.logOpen = lg.open; if (lg.open) { A.log = null; rpc('ruh_ml_access_log').then((l) => { A.log = l || []; redraw(); }).catch(() => { A.log = []; redraw(); }); } redraw(); };
  root.querySelectorAll('[data-acpart]').forEach((b) => b.onclick = () => { A.part = b.dataset.acpart; redraw(); });
  root.querySelectorAll('[data-acopen]').forEach((b) => b.onclick = () => { A.u = b.dataset.acopen; A.va = null; redraw(); window.scrollTo(0, 0); });
  const bk = root.querySelector('[data-acback]'); if (bk) bk.onclick = () => { A.u = ''; A.va = null; redraw(); };
  const vw = root.querySelector('[data-acview]'); if (vw) vw.onclick = async () => { try { A.va = await rpc('ruh_ml_view_as', { p_u: vw.dataset.acview }); } catch (x) { toast(String(x.message || x), true); } redraw(); const e = root.querySelector('[data-acva]'); if (e && e.scrollIntoView) e.scrollIntoView({ block: 'start' }); };
  const rt = root.querySelector('[data-acrates]'); if (rt) rt.onclick = async () => { const u = rt.dataset.acrates, on = !rt.classList.contains('on'), p = A.d.people.find((x) => x.u === u);
    let r = null; try { r = await save('ruh_ml_rates_set', { p_user: u, p_on: on }, rt); } catch (x) { toast(String(x.message || x), true); }
    if (r && r.ok === false) toast(r['msg_' + lang()] || r.msg || 'Error', true); else if (r && p) { p.rates = on; toast('✓'); }
    redraw(); };
  const ap = root.querySelector('#acapp'); if (ap) ap.onchange = (e) => { e.stopPropagation(); A.app = ap.value; redraw(); };
  root.querySelectorAll('select[data-acu]').forEach((s) => { ['input', 'keydown', 'keyup'].forEach((t) => s.addEventListener(t, (e) => e.stopPropagation()));
    s.onchange = async (e) => { e.stopPropagation(); const u = s.dataset.acu, a = s.dataset.aca, was = s.dataset.was, lv = s.value; if (lv === was) return;
      let r = null; try { r = await save('ruh_ml_access_set', { p_user: u, p_app: a, p_level: lv }, s); } catch (x) { toast(String(x.message || x), true); }
      if (r && r.ok === false) toast(r['msg_' + lang()] || r.msg || 'Error', true); else if (r) toast('✓');
      const p = A.d.people.find((x) => x.u === u);
      if (r && r.ok !== false && p) { p.a = { ...(p.a || {}) }; if (lv === 'None') delete p.a[a]; else p.a[a] = lv; A.va = null; }
      redraw(); }; });
  root.querySelectorAll('[data-ack]').forEach((b) => b.onclick = async () => { const app = A.app || A.d.apps[0], on = !b.classList.contains('on'), row = ((A.pg || {})[app] || []).find((x) => x.a === b.dataset.ack);
    let r = null; try { r = await save('ruh_ml_level_power_save', { p_app: app, p_power: b.dataset.ack, p_level: b.dataset.acl, p_on: on }, b); } catch (x) { toast(String(x.message || x), true); }
    if (r && r.ok === false) toast(r['msg_' + lang()] || r.msg || 'Error', true);
    if (r && r.ok !== false && row) row.d = { ...(row.d || {}), [PWK[b.dataset.acl]]: r.can !== undefined ? !!r.can : on };
    redraw(); });
}
export const accessReset = () => { A.d = null; A.pg = null; };
