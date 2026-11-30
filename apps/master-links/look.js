// Master Links look (L10, 1 Dec 2026, Ruh Look Spec). Screen only: no data, saves or access rules here.
// Lists = one white card with thin lines between rows (name + one grey line, chip and quiet button on the right),
// one solid maroon button per screen, filters closed behind one "Filter" button, light skeletons while loading,
// empty = one short line (+ the main button). Uses only the shared colours from ruh.css.
import { esc } from '../../shared/core.js';
import { lang } from '../../shared/words.js';

export const ML_CSS = `<style>
.ml{display:grid;grid-template-columns:minmax(0,1fr);gap:var(--gap);padding:16px;max-width:1100px;margin:0 auto}
.ml>*{min-width:0}
.ml .list{display:grid;gap:0;background:#fff;border-radius:var(--r);box-shadow:var(--shadow);overflow:hidden}
.ml .list:empty{display:none}
.ml .list>.lc{box-shadow:none;border-radius:0;padding:12px 16px;background:transparent}
.ml .list>.lc+.lc,.ml .list>h4+.lc{border-top:1px solid var(--sand)}
.ml .list>h4.label{margin:0;padding:12px 16px 4px;background:var(--ivory)}
.ml .list>.lc:hover{background:#FDFBF8}
.ml .lc-1{flex-wrap:nowrap}
.ml .lc-t{flex:1;min-width:0}.ml .lc-t b:first-child{color:var(--ink)}
.ml .lc-1>:is(.st,.btn-main,details.rmenu,button):not(:is(.st,.btn-main,details.rmenu,button)~*){margin-left:auto}
.ml .lc-1 .btn-main{background:transparent;color:var(--maroon);box-shadow:inset 0 0 0 1px var(--sand);font-weight:500}
.ml .lc-1 .btn-main:hover{background:var(--gold-soft)}
.ml .card .list,.ml .dcard .list{box-shadow:none;border-radius:0}
.ml .list .ag-todo,.ml .card .ag-todo{padding:8px 0;border-top:1px solid var(--sand)}
.ml .card h3+.ag-todo{border-top:0}
.ml-bar{display:flex;gap:8px;align-items:center;flex-wrap:wrap}
.ml-bar>input[type=search],.ml-bar>.ml-grow{flex:1 1 240px;min-width:0}
.ml-bar>.btn-main{margin-left:auto}
.ml-bar>.ml-seg{flex:0 1 auto;min-width:0}
.ml-seg{display:flex;gap:4px;padding:4px;background:#fff;border-radius:999px;box-shadow:inset 0 0 0 1px var(--sand);overflow-x:auto;scrollbar-width:none;max-width:100%}
.ml-seg::-webkit-scrollbar{display:none}
.ml-seg>button{flex:none;min-height:36px;padding:0 14px;border-radius:999px;background:transparent;color:var(--mute);font-size:13px;font-weight:500;white-space:nowrap}
.ml-seg>button.on{background:var(--gold-soft);color:var(--maroon)}
.ml-seg>button b{font-weight:600;margin-left:4px}
.ml-filter>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:999px;background:#fff;
  box-shadow:inset 0 0 0 1px var(--sand);font-size:13px;font-weight:500;color:var(--ink)}
.ml-filter>summary::-webkit-details-marker{display:none}
.ml-filter[open]{flex-basis:100%}
.ml-filter[open]>summary,.ml-filter.on>summary{color:var(--maroon);box-shadow:inset 0 0 0 1px var(--maroon)}
.ml-filter>div{display:grid;gap:10px;margin-top:10px;padding:14px 16px;background:#fff;border-radius:var(--r);box-shadow:var(--shadow)}
.ml-empty{margin:0;padding:28px 16px;text-align:center;color:var(--mute);background:#fff;border-radius:var(--r);box-shadow:var(--shadow);display:grid;gap:12px;justify-items:center}
.ml-skel{display:grid;gap:0;background:#fff;border-radius:var(--r);box-shadow:var(--shadow);overflow:hidden}
.ml-skel>i{display:block;height:56px;border-top:1px solid var(--sand);background:linear-gradient(90deg,#fff 0,#F6F1EA 40%,#fff 80%) 0 0/300% 100%;animation:mlsk 1.2s linear infinite}
.ml-skel>i:first-child{border-top:0}
@keyframes mlsk{to{background-position:-300% 0}}
.ml .dq.main{background:var(--ivory);color:var(--ink);box-shadow:none}.ml .dq.main .ic{color:var(--maroon)}.ml .dq.main:hover{background:var(--gold-soft)}
.ml .dq span{line-height:1.25;text-align:center;overflow-wrap:anywhere}
.ml-head{display:flex;gap:8px;align-items:center;min-height:40px}
.ml-head>b{font-size:16px}
.ml form.card,.ml section.card[data-ped],.ml section.card[data-aform],.ml section.card[data-lform]{max-width:640px;width:100%;justify-self:center}
.ml details.card>summary{cursor:pointer;list-style:none;display:flex;gap:8px;align-items:baseline;min-height:32px}
.ml details.card>summary::-webkit-details-marker{display:none}
.ml-help{display:grid;gap:0;background:#fff;border-radius:var(--r);box-shadow:var(--shadow);overflow:hidden}
.ml-help>details.card{box-shadow:none;border-radius:0;padding:10px 16px;margin:0}
.ml-help>details.card+details.card{border-top:1px solid var(--sand)}
.ml-help>details.card p{margin:6px 0 4px;color:var(--ink)}
.ml>.st,.ml>.howto{justify-self:start}
.ml>.st+.howto{margin-top:-8px}
@media (max-width:640px){
  .ml{padding:12px 12px 96px}
  .ml-bar>.btn-main{position:fixed;left:12px;right:12px;bottom:calc(72px + env(safe-area-inset-bottom));z-index:5;min-height:48px;margin:0;box-shadow:0 8px 24px rgba(107,30,46,.25)}
  .ml .lc-1 .btn-main{padding:0 10px}
}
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
