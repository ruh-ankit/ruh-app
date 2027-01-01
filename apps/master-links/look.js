// Master Links look (L10, 1 Dec 2026, Ruh Look Spec). Screen only: no data, saves or access rules here.
// Lists = one white card with thin lines between rows (name + one grey line, chip and quiet button on the right),
// one solid maroon button per screen, filters closed behind one "Filter" button, light skeletons while loading,
// empty = one short line (+ the main button). Uses only the shared colours from ruh.css.
import { esc } from '../../shared/core.js';
import { lang } from '../../shared/words.js';
import { icon } from '../../shared/dash.js';
import { fmtNum } from '../../shared/format.js';

export const ML_CSS = `<style>
.ml{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--gap);padding:16px;max-width:1100px;margin:0 auto}
.ml .chip.def{opacity:.75;border-style:dashed} .ml-dot{display:inline-block;width:14px;height:14px;border-radius:50%;border:1px solid rgba(0,0,0,.15);vertical-align:middle;margin-right:6px} .ml-pw{margin:-2px 0 6px} .ml-pw summary{cursor:pointer;font-size:13px;color:var(--muted,var(--mute));padding:4px 0} .ml-pw .chips{margin:6px 0} .ml-bellsum{margin:0 0 8px;color:var(--muted,var(--mute))} .ml-old{display:grid;gap:12px;place-items:center;padding:48px 16px;text-align:center}
.ml>*{min-width:0}
.ml .list{display:grid;gap:8px}
.ml .list:empty{display:none}
.ml .list>.lc{border-radius:12px;padding:12px 16px}
.ml .list>h4.label{margin:6px 2px -2px;font-size:13px}
.ml .lc-1{flex-wrap:nowrap}
.ml .lc-t{flex:1;min-width:0}.ml .lc-t b:first-child{color:var(--ink)}
.ml .lc-1>:is(.st,.btn-main,details.rmenu,button):not(:is(.st,.btn-main,details.rmenu,button)~*){margin-left:auto}
.ml .lc-1 .btn-main{background:var(--gold-soft);color:var(--maroon);box-shadow:none;font-weight:600;min-height:40px;padding:0 16px}
.ml .lc-1 .btn-main:hover{background:var(--edge)}
.ml .card .list>.lc,.ml .dcard .list>.lc{box-shadow:none;border-top:1px solid var(--line);border-radius:0;padding-left:0;padding-right:0}.ml .card .list,.ml .dcard .list{gap:0}
.ml .card .list>.lc:has(.ml-ic),.ml .dcard .list>.lc:has(.ml-ic){padding-left:56px}.ml .card .lc .ml-ic,.ml .dcard .lc .ml-ic{left:0}
.ml .list .ag-todo,.ml .card .ag-todo{padding:8px 0;border-top:1px solid var(--sand)}
.ml .card h3+.ag-todo{border-top:0}
.ml-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ml-bar>input[type=search],.ml-bar>.ml-grow{flex:1 1 240px;min-width:0}
.ml-bar>.btn-main{margin-left:auto}
.ml-bar>.ml-seg{flex:0 1 auto;min-width:0}
.ml-seg{display:flex;gap:4px;padding:4px;background:var(--card);border-radius:999px;box-shadow:inset 0 0 0 1px var(--sand);overflow-x:auto;scrollbar-width:none;max-width:100%}
.ml-seg::-webkit-scrollbar{display:none}
.ml-pg{overflow-x:auto;margin-top:8px}.ml-pg table{border-collapse:collapse;min-width:100%}.ml-pg th,.ml-pg td{padding:6px 4px;border-bottom:1px solid var(--sand);text-align:center;font-size:13px}.ml-pg tbody th{text-align:left;font-weight:500;min-width:140px}.ml-pg .pg-t{min-width:44px;min-height:44px;border-radius:10px;font-size:18px;color:var(--maroon);background:var(--card)}.ml-pg .pg-t.on{color:var(--on-brand);background:var(--maroon)}.ml-pg .pg-t:disabled{opacity:.6}
.ml-seg>button{flex:none;min-height:36px;padding:0 14px;border-radius:999px;background:transparent;color:var(--mute);font-size:13px;font-weight:500;white-space:nowrap}
.ml-seg>button.on{background:var(--gold-soft);color:var(--maroon)}
.ml-seg>button b{font-weight:600;margin-left:4px}
.ml-filter>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:12px;background:var(--card);
  box-shadow:inset 0 0 0 1px var(--sand);font-size:13px;font-weight:500;color:var(--ink)}
.ml-filter>summary::-webkit-details-marker{display:none}
.ml-filter[open]{flex-basis:100%}
.ml-filter[open]>summary,.ml-filter.on>summary{color:var(--maroon);box-shadow:inset 0 0 0 1px var(--maroon)}
.ml-filter>div{display:grid;gap:10px;margin-top:8px;padding:14px 16px;background:var(--card);border-radius:12px;box-shadow:var(--shadow)}
.ml-empty{margin:0;padding:28px 16px;text-align:center;color:var(--mute);background:var(--card);border-radius:12px;box-shadow:var(--shadow);display:grid;gap:12px;justify-items:center}
.ml-skel{display:grid;gap:8px}
.ml-skel>i{display:block;height:64px;border-radius:12px;box-shadow:var(--shadow);background:linear-gradient(90deg,var(--card) 0,var(--tint) 40%,var(--card) 80%) 0 0/300% 100%;animation:mlsk 1.2s linear infinite}
@keyframes mlsk{to{background-position:-300% 0}}
.ml .dq.main{background:var(--ivory);color:var(--ink);box-shadow:none}.ml .dq.main .ic{color:var(--maroon)}.ml .dq.main:hover{background:var(--gold-soft)}
.ml .dq span{line-height:1.25;text-align:center;overflow-wrap:anywhere}
.ml-head{display:flex;gap:8px;align-items:center;min-height:40px}
.ml-head>b{font-size:16px}
.ml form.card,.ml section.card[data-ped],.ml section.card[data-aform],.ml section.card[data-lform]{max-width:640px;width:100%;justify-self:center}
.ml details.card>summary{cursor:pointer;list-style:none;display:flex;gap:8px;align-items:baseline;min-height:32px}
.ml details.card>summary::-webkit-details-marker{display:none}
.ml-help{display:grid;gap:8px}
.ml-help>details.card{border-radius:12px;padding:12px 16px;margin:0}
.ml-help>details.card p{margin:6px 0 4px;color:var(--ink)}
.ml>.st,.ml>.howto{justify-self:start}
.ml>.st+.howto{margin-top:-8px}
@media (max-width:640px){
  .ml{padding:12px 12px 24px}
  .ml-bar>.btn-main{min-height:44px;white-space:nowrap}
  .ml .lc-1 .btn-main{padding:0 12px}
  .ml .lc-1{flex-wrap:wrap;row-gap:6px}
  .ml .lc-1>.lc-t{flex:1 1 auto;white-space:normal;overflow-wrap:break-word}
}
.ml-top{display:grid;gap:12px;margin-bottom:4px}
.ml-top h1{font-size:20px;font-weight:600;margin:0;flex:1;min-width:0}
.ml-hrow{display:flex;align-items:center;gap:8px}
.ml-q{width:36px;height:36px;min-height:36px;padding:0;border-radius:50%;background:var(--card);box-shadow:inset 0 0 0 1px var(--sand);color:var(--maroon);font-weight:600}
@media (max-width:899px){.rh-nav:has(button:nth-child(6)) [data-tab=help]{display:none}}
.ml-strip{display:flex;gap:10px;flex-wrap:wrap}
.ml-strip>*{flex:1 1 120px;text-align:left;color:var(--ink);min-width:0;background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:14px 16px;display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-height:84px;justify-content:center}
.ml-strip b{font-size:24px;font-weight:600;font-variant-numeric:tabular-nums;line-height:1.1}
.ml-strip span{font-size:13px;color:var(--mute);line-height:1.25}
.ml-strip>.hot{background:var(--tint);box-shadow:none}.ml-strip>.hot b{color:var(--maroon)}
.ml-strip>button:hover{box-shadow:0 1px 2px rgba(60,30,20,.05),0 14px 36px rgba(60,30,20,.11)}
.ml-ic{width:40px;height:40px;border-radius:12px;background:var(--maroon-soft);color:var(--maroon);display:grid;place-items:center;flex:none}
.ml-ic.av{border-radius:50%;font-weight:600;font-size:15px}
.ml .lc:has(.ml-ic){position:relative;padding-left:72px;min-height:68px;align-content:center}
.ml .lc .ml-ic{position:absolute;left:16px;top:50%;transform:translateY(-50%)}
.ml-h3{display:flex;align-items:center;gap:10px;margin-bottom:6px}.ml-h3 .ml-ic{width:32px;height:32px;border-radius:10px}
.ml-gold{height:1px;background:linear-gradient(90deg,var(--gold),rgba(176,141,87,0));opacity:.5;margin:2px 0}
@media (max-width:640px){.ml-strip{flex-wrap:nowrap;gap:8px}.ml-strip>*{flex:1 1 0;gap:2px;padding:10px 12px;min-height:72px}.ml-strip b{font-size:20px}.ml-strip span{font-size:12px}.ml-top h1{font-size:18px}}
</style>`;

/** Rows of the skeleton while loading */
export const skel = (n = 4) => `<div class="ml-skel" aria-busy="true">${'<i></i>'.repeat(n)}</div>`;
/** Empty: one short line (+ the screen's main button) */
export const empty = (line, btn = '') => `<div class="ml-empty"><span>${esc(line)}</span>${btn}</div>`;
/** One row of segment tabs (never two rows). list = [[key, name, count?]] ; attr = data attribute name */
export const seg = (attr, list, on) => `<div class="ml-seg" role="tablist">${list.filter(Boolean).map(([k, n, c]) =>
  `<button type="button" role="tab" class="keepcase${on === k ? " on" : ""}" aria-selected="${on === k}" data-${attr}="${esc(k)}">${esc(n)}${c ? `<b>${esc(c)}</b>` : ''}</button>`).join('')}</div>`;
/** Filters closed by default behind one "Filter" button; open when something other than the default is picked */
export const filterBox = (html, active) => `<details class="ml-filter${active ? ' on' : ''}"${active ? ' open' : ''}><summary>${filterIc}${esc(FILTER[lang()] || FILTER.en)}</summary><div>${html}</div></details>`;
const filterIc = '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16l-6 8v6l-4-2v-4z"/></svg>';
export const FILTER = { en: 'Filter', hi: 'फ़िल्टर', bn: 'ফিল্টার' };

/** one strong title, then one strip of key numbers: nums = [[n, label, hot?]] */
export const top = (title, nums = [], help = '') => `<div class="ml-top"><div class="ml-hrow"><h1>${esc(title)}</h1>${help ? `<button type="button" class="ml-q" data-tab="help" aria-label="${esc(help)}" title="${esc(help)}">?</button>` : ''}</div>${nums.length ? `<div class="ml-strip">${nums.filter(Boolean).map(([n, l, hot, go]) =>
  `<${go ? 'button type="button"' : 'div'} class="${hot && n ? 'hot' : ''}"${go ? ` data-go="${esc(go)}"` : ''}><b>${typeof n === 'number' ? fmtNum(n) : esc(n)}</b><span>${esc(l)}</span></${go ? 'button' : 'div'}>`).join('')}</div>` : ''}<div class="ml-gold"></div></div>`;
/** maroon-tinted rounded icon at the start of a row (k = line icon name) or a round initial for a person */
export const ic = (k) => `<span class="ml-ic">${icon(k, 20)}</span>`;
export const av = (name) => `<span class="ml-ic av">${esc(String(name || '?').trim().charAt(0).toUpperCase() || '?')}</span>`;
/** line icon of a Ruh app by its name */
const APP_IC = { 'Purchase Order': 'file', Production: 'scissors', 'Price List': 'rupee', 'Photo Upload': 'camera', Accounts: 'chart', Tasks: 'check',
  Parcels: 'box', Sales: 'users', 'Master Links': 'list', 'Customer App': 'user', 'Vendor App': 'truck', Collections: 'rupee', 'Business Analysis': 'chart', 'Health Check': 'alert' };
export const appIc = (name) => ic(APP_IC[name] || 'inbox');
/** line icon of a Google link by its type */
export const typeIc = (type) => ic({ App: 'home', Doc: 'file', Sheet: 'list', Folder: 'archive', Form: 'edit' }[type] || 'file');
const LW = { en: { opens: 'opens', q: 'Questions', depts: 'Departments' }, hi: { opens: 'बार खोला', q: 'सवाल', depts: 'विभाग' }, bn: { opens: 'বার খোলা', q: 'প্রশ্ন', depts: 'বিভাগ' } };
export const lw = (k) => (LW[lang()] || LW.en)[k];
