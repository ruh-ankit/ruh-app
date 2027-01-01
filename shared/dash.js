// RUH SHELL — dashboard blocks for every app's home (Ankit 30 Nov 2026 10:50: Expand-style layout, Ruh look).
// A home is a grid of small cards; each card is one topic with a line icon and a title. Numbers come first and large,
// and every number is a button that opens the exact list behind it (data-go="<what>", the app decides where it leads).
// Which cards a person sees: the app gives each card a lowest level; the Super Admin can hide cards with the
// Layer-3 setting "Home Cards" (ids to show, comma separated; empty = all).
import { esc } from './core.js';
import { setting } from './settings.js';
import { fmtNum } from './format.js';

const P = {   // 24 px line icons, stroke only
  plus: 'M12 5v14M5 12h14', inbox: 'M4 13h4l2 3h4l2-3h4M5 6h14l1 7v5H4v-5z', clock: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z',
  flag: 'M5 21V4m0 0h11l-2 4 2 4H5', check: 'M5 12l4 4 10-10', list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  box: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', truck: 'M3 6h11v9H3zM14 9h4l3 3v3h-7M7 18a1.5 1.5 0 1 0 0-.01M17 18a1.5 1.5 0 1 0 0-.01',
  user: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6', file: 'M7 3h7l5 5v13H7zM14 3v5h5', edit: 'M4 20h4L19 9l-4-4L4 16zM13 7l4 4',
  x: 'M6 6l12 12M18 6L6 18', alert: 'M12 4l9 16H3zM12 10v4M12 17h.01', home: 'M4 11l8-7 8 7v9h-5v-6H9v6H4z', archive: 'M4 5h16v4H4zM5 9v10h14V9M10 13h4',
  chart: 'M4 20V10M10 20V4M16 20v-7M22 20H2', search: 'M11 18a7 7 0 1 1 0-14 7 7 0 0 1 0 14zM21 21l-5-5', bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19 12l2-1-1-3-2 .2-1.4-1.4.2-2-3-1-1 2h-2l-1-2-3 1 .2 2L6.6 7.2 4.6 7 3.6 10l2 1v2l-2 1 1 3 2-.2 1.4 1.4-.2 2 3 1 1-2h2l1 2 3-1-.2-2 1.4-1.4 2 .2 1-3-2-1z',
  users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-3.5 3.5-5.5 7-5.5s6.2 2 7 5.5M16 3.5a4 4 0 0 1 0 7.5M18 15.5c2 .7 3.4 2.6 4 5.5',
  rupee: 'M6 4h12M6 9h12M6 4c6 0 8 2 8 5s-2 5-8 5l8 6', scissors: 'M6 9a3 3 0 1 0 0-.01M6 21a3 3 0 1 0 0-.01M8.5 7.5L20 18M8.5 16.5L20 6',
  give: 'M4 12h12M12 6l6 6-6 6', receive: 'M20 12H8M12 6l-6 6 6 6', more: 'M5 12h.01M12 12h.01M19 12h.01', camera: 'M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.5 3.5 0 1 0 0-.01',
};
export const icon = (k, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${P[k] || P.list}"/></svg>`;

const LEVEL = { Viewer: 1, Employee: 2, Staff: 2, Manager: 3, 'Department Head': 3, Admin: 4, Owner: 4, 'General Manager': 4, 'Super Admin': 5 };
/** cards this person may see, in order; card = { id, min: 'Manager', html } */
export function visibleCards(cards, level) {
  const want = String(setting('Home Cards', '') || '').split(',').map((x) => x.trim()).filter(Boolean);
  const lv = LEVEL[level] || 1;
  return cards.filter((c) => c && c.html && lv >= (LEVEL[c.min] || 1) && (!want.length || want.includes(c.id)));
}
/** one card: line icon + title, then the body */
export const card = (id, ic, title, body, extra = '') => ({ id, html: `<section class="dcard" data-card="${esc(id)}"${extra}><h4>${icon(ic, 18)}<span>${esc(title)}</span></h4>${body}</section>` });
/** the grid (3 columns on PC, 2 on tablet, 1 on phone) */
export const grid = (cards) => `<div class="dash">${cards.map((c) => c.html).join('')}</div>`;
/** quick access: 4–6 tiles, icon + one word; t = { ic, word, go, main } */
export const quick = (tiles) => `<div class="dquick">${tiles.filter(Boolean).map((t) => `<button class="dq${t.main ? ' main' : ''}" ${t.attr || `data-go="${esc(t.go)}"`}>${icon(t.ic, 22)}<span>${esc(t.word)}</span></button>`).join('')}</div>`;
/** overview chips with a number on a muted tint; c = { n, label, tone: 'rose'|'sand'|'sage'|'mist', go, on (a filter that is switched on) } */
export const tints = (chips) => `<div class="dtints">${chips.map((c) => `<button class="dt ${c.tone || 'sand'}${c.on ? ' on' : ''}" data-go="${esc(c.go)}"${c.on !== undefined ? ` aria-pressed="${!!c.on}"` : ''}><b>${fmt(c.n)}</b><span>${esc(c.label)}</span></button>`).join('')}</div>`;
/** "number – what" rows; r = { n, label, go, tone } (rows with 0 stay, quiet) */
export const rows = (list, empty = '—') => list.length ? `<div class="drows">${list.map((r) => `<button class="dr${r.n ? '' : ' zero'}${r.tone ? ' ' + r.tone : ''}" data-go="${esc(r.go)}"><b>${fmt(r.n)}</b><span>${esc(r.label)}</span></button>`).join('')}</div>` : `<p class="muted">${esc(empty)}</p>`;
/** small tabs inside a card: tabs = [{ key, name, html }]; the first one is open */
export const tabs = (id, list) => `<div class="dtabs" data-dtabs="${esc(id)}">${list.map((t, i) => `<button class="${i ? '' : 'on'}" data-dtab="${esc(t.key)}">${esc(t.name)}</button>`).join('')}</div>
  ${list.map((t, i) => `<div class="dtab-body" data-dbody="${esc(t.key)}"${i ? ' hidden' : ''}>${t.html}</div>`).join('')}`;
const fmt = (n) => (typeof n === 'number' ? fmtNum(n) : esc(n ?? '—'));
/** wire the card tabs and every data-go number; onGo(what) opens the list behind it */
export function wireDash(root, onGo) {
  root.querySelectorAll('[data-dtabs]').forEach((bar) => bar.querySelectorAll('[data-dtab]').forEach((b) => b.onclick = () => {
    const box = bar.parentElement; bar.querySelectorAll('[data-dtab]').forEach((x) => x.classList.toggle('on', x === b));
    box.querySelectorAll('[data-dbody]').forEach((x) => { x.hidden = x.dataset.dbody !== b.dataset.dtab; }); }));
  root.querySelectorAll('.dash [data-go]').forEach((b) => b.onclick = () => onGo(b.dataset.go));
}

/** THE ONE MENU of every app (common point 53, Ankit 1 Jan 2027): down the left side on a computer, a bar at the bottom on a phone.
 *  items = [{ key, name, ic, n }]; buttons carry data-tab=key so the app's own click handlers work.
 *  With moreName given and more than five places, the phone shows the first four and "More" (button [data-slmore]; the app keeps
 *  moreOpen and redraws); the computer shows them all, the later ones after a thin line. */
export const navHtml = (items, current, moreName, moreOpen) => {
  const list = items.filter(Boolean), many = !!moreName && list.length > 5, onMore = many && list.slice(4).some((x) => x.key === current);
  const b = (x, cls = '') => `<button data-tab="${esc(x.key)}" class="${x.key === current ? 'on' : ''}${cls}" title="${esc(x.name)}">
  ${icon(x.ic, 22)}<span>${esc(x.name)}</span>${x.n ? `<i>${x.n > 99 ? '99+' : x.n}</i>` : ''}</button>`;
  return `<nav class="rh-nav noprint" aria-label="Menu">${list.map((x, i) => (many && i === 4 ? '<hr class="sl-div" aria-hidden="true">' : '') + b(x, many && i >= 4 ? ' sl-pc' : '')).join('')}${many ? `<button class="sl-more${onMore ? ' on' : ''}" data-slmore title="${esc(moreName)}">${icon('more', 22)}<span>${esc(moreName)}</span></button>` : ''}</nav>${many && moreOpen ? `<div class="sl-moremenu noprint">${list.slice(4).map((x) => `<button data-tab="${esc(x.key)}">${icon(x.ic, 20)}<span>${esc(x.name)}</span>${x.n ? ` <small class="muted">${x.n}</small>` : ''}</button>`).join('')}</div>` : ''}`;
};
