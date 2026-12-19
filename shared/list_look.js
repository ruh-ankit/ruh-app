// List-screen look (Ruh Look Spec, 1 Dec 2026; made by L7 for Sales + Collections, any app may use it). Screen only.
// Colours, fonts, buttons, cards and chips come from the shared shell (web/shared/ruh.css, owned by L1); this file only
// lays them out: one screen head (title left, one main button right on PC / sticky at the bottom on the phone),
// list rows (name + one grey line + one chip + action), empty lines, light skeletons, a closed "Filter" and a phone
// bottom bar with at most 5 tabs (extra tabs under "More"). No data, no saves, no logic.
import { esc } from './core.js';
import { icon } from './dash.js';

const CSS = `
.sl { width: 100%; max-width: 1100px; margin: 0 auto; padding: 16px 20px 24px; display: grid; gap: 12px; align-content: start; }
.sl-head { display: flex; align-items: center; gap: 10px; min-height: 44px; }
.sl-head h2 { font-size: 20px; line-height: 1.3; font-weight: 600; flex: 1; min-width: 0; overflow-wrap: anywhere; }
.sl-head h2 small { font-size: 13px; font-weight: 400; color: var(--mute); margin-left: 6px; }
.sl-head .sl-act { display: flex; align-items: center; gap: 6px; flex: none; }
.sl-back { padding: 0 10px 0 4px; color: var(--mute); display: inline-flex; align-items: center; gap: 4px; min-height: 40px; flex: none; }
.sl-sec { font-size: 13px; color: var(--mute); font-weight: 500; margin: 6px 2px -4px; display: flex; align-items: center; gap: 8px; }
.sl-sec > span:first-child { flex: 1; }
.sl-list { display: grid; gap: 8px; }
.sl-row { background: #fff; border-radius: 12px; box-shadow: var(--shadow); padding: 12px 14px 12px 16px; display: flex; align-items: center; gap: 10px; min-width: 0; }
.sl-row > .sl-tx { flex: 1; min-width: 0; display: grid; gap: 2px; text-align: left; padding: 0; min-height: 0; border-radius: 0; background: none; color: var(--ink); }
.sl-row > button.sl-tx:hover { background: none; }
.sl-nm { font-size: 15px; font-weight: 500; color: var(--ink); overflow-wrap: anywhere; display: block; }
.sl-sub { font-size: 13px; color: var(--mute); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
.sl-sub .bad { color: var(--red); }
.sl-amt { font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; flex: none; }
.sl-row .st { flex: none; }
.sl-row .rmenu { flex: none; }
.sl-soft, a.sl-soft { min-height: 40px; padding: 0 16px; border-radius: 999px; background: var(--gold-soft); color: var(--maroon); font-weight: 600; font-size: 14px;
  display: inline-flex; align-items: center; justify-content: center; gap: 6px; text-decoration: none; white-space: nowrap; flex: none; }
.sl-soft:hover { background: #EBDCC4; }
.sl-empty { background: #fff; border-radius: 12px; box-shadow: var(--shadow); padding: 22px 16px; display: grid; gap: 12px; justify-items: center; text-align: center; color: var(--mute); }
.sl-skel { height: 64px; border-radius: 12px; background: linear-gradient(90deg, #F3EEE7 25%, #FAF6F0 50%, #F3EEE7 75%); background-size: 200% 100%; animation: sl-sh 1.2s linear infinite; }
@keyframes sl-sh { from { background-position: 200% 0; } to { background-position: -200% 0; } }
.sl-card { background: #fff; border-radius: 12px; box-shadow: var(--shadow); padding: 18px; display: grid; gap: 12px; min-width: 0; }
.sl-card h3 { font-size: 15px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
.sl-card h3 > span:first-child { flex: 1; }
.sl-card h3 small { font-weight: 400; color: var(--mute); font-size: 13px; }
.sl-li { display: flex; gap: 10px; align-items: center; padding: 10px 0; border-top: 1px solid var(--line); min-width: 0; font-size: 14px; }
.sl-li:first-of-type { border-top: 0; padding-top: 0; }
.sl-li > span:first-child { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.sl-li small { color: var(--mute); font-size: 13px; }
.sl-li .n { white-space: nowrap; font-variant-numeric: tabular-nums; color: var(--mute); font-size: 13px; }
.sl-big { font-size: 20px; font-weight: 600; overflow-wrap: anywhere; }
.sl-stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 12px 20px; }
.sl-stats > div { display: grid; gap: 2px; min-width: 0; }
.sl-stats span { font-size: 13px; color: var(--mute); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.sl-stats b { font-size: 18px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap; }
.sl-stats b small { font-size: 13px; font-weight: 400; color: var(--mute); margin-left: 3px; }
.sl-stats b.bad { color: var(--red); }
.sl .stats .stat b small { margin-left: 3px; }
.sl-acts { display: flex; flex-wrap: wrap; gap: 8px; }
.sl-acts > * { flex: 0 1 auto; }
.sl-pick { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
.sl-pick button { min-height: 60px; border-radius: 12px; background: #fff; border: 1px solid var(--sand); color: var(--ink); font-size: 15px; font-weight: 500; padding: 8px 12px; }
.sl-pick button:hover { border-color: var(--maroon); background: #fff; }
.sl-pick button.on { border-color: var(--maroon); background: var(--maroon); color: #fff; }
.sl-form { display: grid; grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)); gap: 12px 16px; }
.sl-form label, .sl-card > label { display: grid; gap: 4px; font-size: 13px; color: var(--mute); min-width: 0; }
.sl-chips { display: flex; flex-wrap: wrap; gap: 8px; }
.sl-chips .chip { min-height: 40px; }
.sl-warn { background: #FBE9E9; color: #A3302B; border-radius: 12px; padding: 12px 14px; display: grid; gap: 10px; }
.sl-seg { display: inline-flex; background: var(--gold-soft); border-radius: 999px; padding: 3px; gap: 2px; }
.sl-seg button { min-height: 34px; padding: 0 14px; font-size: 13px; color: var(--ink); }
.sl-seg button.on { background: #fff; color: var(--maroon); font-weight: 600; box-shadow: 0 1px 3px rgba(0,0,0,.08); }
.sl-flt > summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center; gap: 6px; min-height: 40px; padding: 0 14px; border-radius: 999px; color: var(--maroon); font-weight: 500; }
.sl-flt > summary::-webkit-details-marker { display: none; }
.sl-flt[open] > summary, .sl-flt > summary:hover { background: var(--gold-soft); }
.sl-flt { position: relative; }
.sl-flt > div { position: absolute; right: 0; top: calc(100% + 4px); z-index: 4; background: #fff; border-radius: 12px; box-shadow: var(--shadow), 0 0 0 1px var(--line); padding: 10px; display: grid; gap: 8px; width: 260px; max-width: calc(100vw - 24px); }
.sl-tbl { width: 100%; border-collapse: collapse; font-size: 14px; }
.sl-tbl td { padding: 10px 6px; border-top: 1px solid var(--line); font-variant-numeric: tabular-nums; }
.sl-tbl tr:first-child td { border-top: 0; }
.sl-tbl td.n { text-align: right; white-space: nowrap; }
.sl-tbl td.m { color: var(--mute); white-space: nowrap; }
.sl-thumb { width: 52px; height: 66px; border-radius: 10px; object-fit: cover; background: var(--gold-soft); flex: none; }
.sl-search { width: 100%; }
.sl-ck { width: 22px; min-height: 22px; height: 22px; flex: none; accent-color: var(--maroon); }
.sl-link { min-height: 0; padding: 0; border-radius: 0; background: none; color: var(--maroon); font: inherit; }
.sl-link:hover { background: none; text-decoration: underline; }
.rmenu > div > a { min-height: 38px; border-radius: 8px; color: var(--ink); padding: 0 12px; display: flex; align-items: center; justify-content: flex-start !important; text-decoration: none; white-space: nowrap; background: none; box-shadow: none; font-weight: 400; }
.rmenu > div > a:hover { background: var(--gold-soft); }
.sl-sticky { display: contents; }
.rh-nav .sl-more { display: none; }
.rh-nav .sl-div { display: none; }
@media (min-width: 900px) { .rh-nav .sl-div { display: block; width: auto; height: 1px; margin: 10px 14px; border: 0; background: var(--sand); } .rh-nav .sl-pc { opacity: .78; } .rh-nav .sl-pc.on, .rh-nav .sl-pc:hover { opacity: 1; } }
.sl-moremenu { position: fixed; right: 10px; bottom: calc(78px + env(safe-area-inset-bottom)); z-index: 7; background: #fff; border-radius: 12px; box-shadow: var(--shadow), 0 0 0 1px var(--line); padding: 6px; display: grid; min-width: 200px; }
.sl-moremenu button { justify-content: flex-start; display: flex; align-items: center; gap: 10px; color: var(--ink); border-radius: 8px; }
@media (min-width: 900px) { .sl-moremenu { display: none; } }
@media (max-width: 899px) {
  .rh-nav .sl-pc { display: none; } .rh-nav .sl-more { display: grid; }
  .sl { padding: 12px 12px 24px; }
  .sl-head .sl-act .sl-main { position: fixed; left: 12px; right: 12px; bottom: calc(72px + env(safe-area-inset-bottom)); z-index: 5; min-height: 48px; font-size: 15px; }
  body:has(.sl-head .sl-main) .sl { padding-bottom: 150px; }
  .sl-nonav .sl-head .sl-act .sl-main { bottom: calc(12px + env(safe-area-inset-bottom)); }
  .sl-nonav .sl { padding-bottom: 90px; }
  .sl-row { padding: 12px; gap: 8px; }
  .sl-back span { display: none; } .sl-back { padding: 0 6px 0 0; }
  .sl-head h2 { font-size: 18px; }
  .sl-stats { grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px 12px; } .sl-stats b { font-size: 16px; }
  .sl-soft, a.sl-soft { padding: 0 12px; }
}
@media (max-width: 600px) {
  .sl-row { display: grid; grid-template-columns: auto minmax(0, 1fr) auto auto; grid-template-areas: "lead tx chip chip" "lead tx act menu"; column-gap: 8px; row-gap: 6px; }
  .sl-row > .sl-ck { grid-area: lead; } .sl-row > .sl-tx { grid-area: tx; align-self: center; }
  .sl-row > .st { grid-area: chip; justify-self: end; } .sl-row > .sl-amt { grid-area: act; justify-self: end; }
  .sl-row > a, .sl-row > button:not(.sl-tx) { grid-area: act; justify-self: end; } .sl-row > .rmenu { grid-area: menu; }
}
`;
/** put the style block in the page once */
export function useLook() {
  if (typeof document === 'undefined' || document.getElementById('sl-css')) return;
  const s = document.createElement('style'); s.id = 'sl-css'; s.textContent = CSS; document.head.appendChild(s);
}
/** screen head: [back] title (+ small grey note) … [extra] [main button]; back = attr of the back button */
export const head = (o) => `<div class="sl-head">${o.back ? `<button class="sl-back" ${o.back}>${icon('receive', 18)}<span>${esc(o.backText || '')}</span></button>` : ''}
  <h2>${o.title}${o.note ? `<small>${o.note}</small>` : ''}</h2><span class="sl-act">${o.extra || ''}${o.main || ''}</span></div>`;
/** one list row: text (name + one grey line) on the left, then chip, amount, action, ⋯ */
export const row = (o) => `<div class="sl-row"${o.attr || ''}>${o.lead || ''}${o.open ? `<button class="sl-tx" ${o.open}>` : o.label ? '<label class="sl-tx">' : '<div class="sl-tx">'}
  <span class="sl-nm">${o.name}</span>${o.sub ? `<span class="sl-sub">${o.sub}</span>` : ''}${o.open ? '</button>' : o.label ? '</label>' : '</div>'}
  ${o.chip || ''}${o.amt ? `<span class="sl-amt">${o.amt}</span>` : ''}${o.act || ''}${o.menu || ''}</div>`;
/** empty: one short line + the screen's main button (if any) */
export const empty = (text, btn = '') => `<div class="sl-empty"><span>${esc(text)}</span>${btn}</div>`;
/** light skeleton rows while loading */
export const skel = (n = 3) => `<div class="sl-list">${'<div class="sl-skel"></div>'.repeat(n)}</div>`;
/** a closed "Filter" button that opens the filter boxes */
export const filter = (label, body) => `<details class="sl-flt"><summary>${icon('search', 16)}${esc(label)}</summary><div>${body}</div></details>`;
/** small numbers: [{ label, v (html), bad }] */
export const nums = (list) => `<div class="sl-stats">${list.filter(Boolean).map((x) => `<div><span>${esc(x.label)}</span><b class="${x.bad ? 'bad' : ''}">${x.v}</b></div>`).join('')}</div>`;
/** app navigation like the shared one (same classes, so the shared rail / bottom bar look applies), but the phone shows
 *  at most 4 tabs + "More" (spec: max 5 in the bottom bar); the PC rail shows them all. */
export const nav = (items, current, moreName, moreOpen) => {
  const list = items.filter(Boolean), many = list.length > 5, onMore = many && list.slice(4).some((x) => x.key === current);
  const b = (x, cls = '') => `<button data-tab="${esc(x.key)}" class="${x.key === current ? 'on' : ''}${cls}" title="${esc(x.name)}">${icon(x.ic, 22)}<span>${esc(x.name)}</span>${x.n ? `<i>${x.n > 99 ? '99+' : x.n}</i>` : ''}</button>`;
  return `<nav class="rh-nav noprint" aria-label="Menu">${list.map((x, i) => (many && i === 4 ? '<hr class="sl-div" aria-hidden="true">' : '') + b(x, many && i >= 4 ? ' sl-pc' : '')).join('')}
    ${many ? `<button class="sl-more${onMore ? ' on' : ''}" data-slmore title="${esc(moreName)}">${icon('more', 22)}<span>${esc(moreName)}</span></button>` : ''}</nav>
    ${many && moreOpen ? `<div class="sl-moremenu noprint">${list.slice(4).map((x) => `<button data-tab="${esc(x.key)}">${icon(x.ic, 20)}<span>${esc(x.name)}</span>${x.n ? ` <small class="muted">${x.n}</small>` : ''}</button>`).join('')}</div>` : ''}`;
};
