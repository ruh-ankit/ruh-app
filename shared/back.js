// BACK, the same everywhere (Ankit 6 Dec 2026):
//   1. The phone's Back (button or swipe) does exactly what the Back button on the screen does: one page back, to the page just before.
//      When no Back button is on the screen, the address decides as before (previous tab → Home).
//   2. Leaving a page with typed, unsaved work (Back, swipe, or another tab) first asks: Save · Don't save · Stay here.
// How: while a Back button is on the screen one extra history step (a "trap", state {rb:1}, same address) sits on top. A swipe pops it;
// we then press the screen's own Back button, so every app keeps its own way of going back and no app needs new code.
// Installed once per page (staff app, customer door, agent door).
import { esc } from './core.js';
import { lang } from './words.js';

const W = {
  en: { q: 'This is not saved', save: 'Save', drop: 'Don’t save', stay: 'Stay here' },
  hi: { q: 'यह सेव नहीं हुआ है', save: 'सेव करें', drop: 'सेव न करें', stay: 'यहीं रहें' },
  bn: { q: 'এটি সেভ হয়নি', save: 'সেভ করুন', drop: 'সেভ করবেন না', stay: 'এখানেই থাকুন' },
};
const L = (k) => (W[lang()] || W.en)[k];
const SAVE_RX = /^\s*(save|send|update|सेव|भेज|अपडेट|সেভ|পাঠা|আপডেট)/i;   // the button that keeps the typed work (Add / Place order are not: lists and carts keep themselves)
const vis = (el) => !!el && el.isConnected && el.getClientRects().length > 0 && !el.closest('[hidden]');   // (offsetParent is null for a fixed button)

/** the Back control of the page on screen (a sheet's own close comes first) */
export function backBtn(root = document) {
  let back = null, close = null, sheet = null;
  for (const el of root.querySelectorAll('button, a, [role="button"]')) {
    if (el.closest('[data-rbsheet]') || !vis(el)) continue;
    const cls = typeof el.className === 'string' ? el.className : '';
    let kind = /(^|\s)[a-z]+-back(\s|$)/.test(cls) ? 'back' : '';
    if (!kind) for (const a of el.attributes) { const n = a.name;
      if (!n.startsWith('data-')) continue;
      if (/^data-[a-z-]*(back|unsee|exitas)$/.test(n)) { kind = 'back'; break; }
      if (/^data-[a-z-]*close$/.test(n) && a.value === '') kind = 'close'; }
    if (!kind) continue;
    if (el.closest('.rh-sheet, dialog[open]')) { sheet = sheet || el; continue; }
    if (kind === 'back') back = back || el; else close = close || el;
  }
  const no = root.querySelector('.rh-sheet:not([data-rbsheet]) [data-n]');
  return (vis(no) ? no : null) || sheet || close || back;   // an open sheet / popup closes first, then the page goes back
}
const saveBtn = () => [...document.querySelectorAll('#app button.btn-main, #app button[class*="-main"]')].find((b) => vis(b) && SAVE_RX.test(b.textContent || '')) || null;

let dirty = false, skip = 0, clicking = 0, chain = 0, chainAt = 0, href = '', asking = null, timer = 0;
// the first Production screens keep their own full Back (every page has its own address and their Back button uses history)
const ownBack = () => location.pathname.startsWith('/production-new');
const busyPop = () => { try { return typeof window.__ruhPopBusy === 'function' && window.__ruhPopBusy(); } catch { return false; } };
const isTrap = () => !!(history.state && history.state.rb);
const note = () => { href = location.href; };

/** keep one trap step on top while a Back control is on the screen; step off a trap that is no longer needed */
function sync() {
  if (Date.now() - clicking < 350) return later();
  if (asking || busyPop() || ownBack()) return;
  if (dirty && !saveBtn()) dirty = false;   // the form is gone
  const b = backBtn(document.getElementById('app') || document);
  if (b && !isTrap()) { try { history.pushState({ rb: 1 }, '', location.href); } catch { /* old phone */ } }
  else if (!b && isTrap()) { skip++; try { history.back(); } catch { skip--; } }
  note();
}
const later = () => { clearTimeout(timer); timer = setTimeout(sync, 220); };

/** Save · Don't save · Stay here. Resolves 'save' | 'drop' | 'stay'. */
function ask() {
  if (asking) return asking;
  const sb = saveBtn(), can = sb && !sb.disabled;
  asking = new Promise((res) => {
    const el = document.createElement('div'); el.className = 'rh-sheet'; el.setAttribute('data-rbsheet', '');
    el.innerHTML = `<div class="card"><p style="font-weight:600;font-size:16px">${esc(L('q'))}</p><div style="display:grid;gap:8px">
      ${can ? `<button class="big btn-main" data-rb="save">${esc(((sb.textContent || '').trim().length <= 22 && (sb.textContent || '').trim()) || L('save'))}</button>` : ''}<button class="big" data-rb="drop" style="color:var(--red)">${esc(L('drop'))}</button><button class="big" data-rb="stay">${esc(L('stay'))}</button></div></div>`;
    document.body.appendChild(el);
    const fin = (v) => { el.remove(); asking = null; res(v); };
    el.addEventListener('click', (e) => { const b = e.target.closest('[data-rb]'); if (b) fin(b.dataset.rb); else if (e.target === el) fin('stay'); });
    el.__fin = fin;
  });
  return asking;
}
const unsaved = () => (dirty || (typeof document !== 'undefined' && document.body.dataset.saving === '1')) && !!saveBtn();   // CONC-06: a save in flight (save.js sets body.dataset.saving) counts as unsaved so Back can't destroy the form mid-save
const press = (el) => { clicking = Date.now(); try { el.click(); } catch { /* gone */ } };
/** leave the page through `how` (a function that presses a control) — after asking when work is unsaved */
async function leave(how) {
  if (!unsaved()) { dirty = false; how(); return later(); }
  const a = await ask();
  if (a === 'save') { const sb = saveBtn(); if (sb) press(sb); }   // CONC-06: do NOT clear dirty optimistically — the form closing (saveBtn gone) marks success; a rejected save keeps the form, so Back still asks   // the app saves and closes the form itself
  else if (a === 'drop') { dirty = false; how(); }
  later();
}

export function installBack() {
  if (typeof window === 'undefined' || window.__ruhBack) return; window.__ruhBack = 1;
  // other code writes the address with a null state: keep our trap mark on the step it sits on
  const rs = history.replaceState.bind(history);
  history.replaceState = (st, t, u) => { rs(st == null && isTrap() ? { rb: 1 } : st, t, u); note(); };
  const ps = history.pushState.bind(history);
  history.pushState = (st, t, u) => { ps(st, t, u); note(); };
  note();

  addEventListener('popstate', (e) => {
    if (skip) { skip--; e.stopImmediatePropagation(); return note(); }
    if (busyPop() || ownBack()) return note();                                                   // a popup of the order screens handles its own Back
    if (asking) { e.stopImmediatePropagation(); const s = document.querySelector('[data-rbsheet]'); if (s && s.__fin) s.__fin('stay'); return later(); }   // Back on the question = stay
    if (Date.now() - clicking < 350) return note();                          // the app's own Back button used history itself
    const before = href, b = backBtn(document.getElementById('app') || document);
    if (b) { e.stopImmediatePropagation(); chain = 0; leave(() => press(b)); return; }
    if (isTrap()) { e.stopImmediatePropagation(); try { history.back(); } catch { /* first page */ } return; }   // an old trap with no page behind it: pass through (the step under it is handled as usual)
    // two steps with the same address in a row would be a Back that changes nothing: go one more
    if (location.href === before && (Date.now() - chainAt > 2000 || chain < 3)) { chain = Date.now() - chainAt > 2000 ? 1 : chain + 1; chainAt = Date.now(); e.stopImmediatePropagation(); try { history.back(); } catch { /* first page */ } return; }
    note();
  }, true);

  // typed work = unsaved (search boxes and filters do not count; only a page with a Save button ever asks)
  const typed = (e) => { const t = e.target; if (!t || !t.matches || !t.matches('input, textarea, select')) return;
    if (t.type === 'search' || t.closest('.rh-nav, .rh-top, [data-rbsheet], [class*="chips"], [data-noguard]')) return; if (saveBtn()) dirty = true; };
  addEventListener('input', typed, true); addEventListener('change', typed, true);

  addEventListener('click', (e) => {
    const t = e.target && e.target.closest ? e.target : null; if (!t) return;
    if (e.isTrusted && !t.closest('[data-rbsheet]')) {
      const sb = saveBtn();
      if (sb && sb.contains(t)) { dirty = false; setTimeout(() => { if (vis(sb)) dirty = true; }, 2500); }   // still on the form after Save = it did not save
      else if (unsaved()) { const nav = t.closest('.rh-nav [data-tab]'), b = backBtn(document.getElementById('app') || document), el = nav || (b && b.contains(t) ? b : null);
        if (el) { e.preventDefault(); e.stopImmediatePropagation(); leave(() => { const again = el.isConnected ? el : nav ? document.querySelector(`.rh-nav [data-tab="${CSS.escape(nav.dataset.tab)}"]`) : backBtn(); if (again) press(again); }); return; } }
    }
    later(); setTimeout(sync, 900);
  }, true);
  try { const app = document.getElementById('app'); if (app) new MutationObserver(later).observe(app, { childList: true, subtree: true }); } catch { /* old phone */ }
  later();
}
