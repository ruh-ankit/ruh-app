// Ruh PWA entry. Step 4: one sign-in for every app.
// Screens: Sign in (username + password) · Team phone (name tiles → PIN pad) · Home.
// Order on open: show the saved person at once, then check with the server quietly.
import { t, setLang, lang } from './shared/words.js';
import { loadCan } from './shared/can.js';
import { installPicRetry } from './shared/design_card.js';
import { installBack } from './shared/back.js';
import './shared/askchange.js';  // delegated 'Ask for a change' → approvals inbox
import './shared/mic.js';  // delegated 🎤 speak-to-text on text fields
import { installPull } from './shared/pull.js';
import { installCalc } from './shared/calc.js';   // type a sum in any number box: 120*1.5 → 180, and keep the formula (Ankit 19 Dec)
import { HOME_SKIN } from './shared/home_skin.js';   // owner-only opt-in Home "new look" skin (off by default)
import { LOOK_SKIN } from './shared/look_skin.js';   // owner-only "new look" palette for the staff apps (off by default)
try { if (typeof document !== 'undefined' && !document.getElementById('look-skin')) document.head.insertAdjacentHTML('beforeend', LOOK_SKIN); } catch { /* no-op */ }
const LOOK_APPS = new Set(['pricelist', 'sales', 'customer', 'collect', 'preorders', 'agent', 'agents', 'vendor', 'photos', 'tasks', 'parcels', 'health', 'production', 'po', 'accounts', 'staffacc', 'pettycash', 'links']);   // premium "new look" available on every app (owner toggle ruh.home.newlook, off by default); Owner's Desk/BA has its own (ruh.ba.newlook)
installPull();        // pull down = the screen's own refresh, never a full reload (6 Dec)
installBack();        // Back the same everywhere (6 Dec): swipe = the screen's own Back button; unsaved work asks Save / Don't save / Stay
installPicRetry();   // photo guard, every app (5 Dec): a photo that fails is asked for again from every place, else a calm NA tile
installCalc();       // calculator in every number box (19 Dec): math signs survive while typing, the sum is worked out on blur
try { window.__ruhCan = loadCan; } catch { }
import { signIn, pinIn, tiles, signOut, rpc, kind, token } from './shared/auth.js';
// A3 (FLOW-01): app modules load only when opened — each tile dynamically imports its ./apps/<name> chunk on click — so a
// phone never downloads the apps the person does not open. The browser caches each module after its first import. Shell
// files (shared/*) stay statically imported above.
import { openSalesOne } from './shared/sales_one.js';   // shell: the merged Sales+Customer side (its app fns are passed in on open)
import { openWaiting } from './shared/waiting.js';       // shell: the Home approvals count (moved out of master-links)
import { setTitle } from './shared/title.js';
import { fmtNum, fmtMoney, fmtDate } from './shared/format.js';
import { loadConfig } from './shared/settings.js';
import { tidyOptions, tidyCaps, topBar, wireMenus, markServerOk } from './shared/clean.js';
import { installProblemButton, openProblems, problemCount, where } from './shared/problem.js';
import { RUN_MODE, viewReal, isLive, appKey, modeKey, liveApps, canSeeMasterLinks, routeName, routeKey, pathParts } from './shared/config.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
tidyOptions(app);   // pick lists show names in normal case (values unchanged)
tidyCaps(app);      // ALL-CAPS words from data shown in normal case (codes kept)
const signedIn = () => !!LS_get('ruh.me') && !document.querySelector('#app .login');
function LS_get(k) { try { return localStorage.getItem(k); } catch { return null; } }
// BLEED-01 (10 Dec 2026): on sign-out, clear every ruh.* business key (ruh.me, ruh.po, ruh.parcels, ruh.photo,
// ruh.home.sum, ruh.prod, ruh.master, ruh.view.*, …) so nothing is left in localStorage on a shared factory tablet.
// Keep only ruh.lang (language), ruh.session (signOut() clears it) and ruh.device (team-tablet marker, needed for the tiles screen).
function wipeBiz() { try { for (const s of [localStorage, sessionStorage]) Object.keys(s).filter((k) => /^ruh\./.test(k) && !/^ruh\.(lang|session|device)$/.test(k)).forEach((k) => s.removeItem(k)); } catch { /* private mode */ } }
// Parallel run (Ankit 30 Nov 2026 18:20): ONE red TEST bar on every screen while the Google apps are the real system;
// Super Admin can switch between "Real + test" and "Real only". Plus the ⚑ Report problem button on every screen.
const isSuper = () => { try { const m = JSON.parse(LS_get('ruh.me') || 'null'); return !!m && (m.owner !== undefined ? !!m.owner : m.level === 'Super Admin'); } catch { return false; } };   // owner switch only (5 Dec)
const VW = { en: ['Real + test', 'Real only'], hi: ['असली + टेस्ट', 'सिर्फ़ असली'], bn: ['আসল + টেস্ট', 'শুধু আসল'] };
function shell() {
  let bar = document.getElementById('rh-testbar');
  const lv = liveApps(), k = modeKey();
  const live = k ? isLive(k) : Object.values(lv).some(Boolean);   // Home: no bar once any app is live
  if (RUN_MODE === 'test' && signedIn() && !live) {
    if (!bar) { bar = document.createElement('div'); bar.id = 'rh-testbar'; bar.className = 'testband rh-testbar noprint'; document.body.insertBefore(bar, app);
      // app headers stick just under the sticky TEST bar
      try { new ResizeObserver(() => document.documentElement.style.setProperty('--tbh', bar.offsetHeight + 'px')).observe(bar); } catch { /* old phone: header may slide under */ } }
    const v = VW[lang()] || VW.en;
    const html = esc(t('test')) + (isSuper() ? ` <select id="rh-view" aria-label="View"><option value="mix">${esc(v[0])}</option><option value="real" ${viewReal() ? 'selected' : ''}>${esc(v[1])}</option></select>` : '');
    if (bar.dataset.h !== html) { bar.dataset.h = html; bar.innerHTML = `<span>${html}</span>`;
      const sel = bar.querySelector('#rh-view'); if (sel) sel.onchange = () => { LS.set(modeKey() ? 'ruh.view.' + modeKey() : 'ruh.view', sel.value); location.reload(); }; }
  } else if (bar) { bar.remove(); document.documentElement.style.removeProperty('--tbh'); }
  installProblemButton(signedIn, document.getElementById('rh-testbar'));
}
let shellQ = 0;   // the ⚑ lives in each screen's header now, so watch the whole screen (one run per frame)
new MutationObserver(() => { if (shellQ) return; shellQ = requestAnimationFrame(() => { shellQ = 0; shell(); routeSync(); }); }).observe(app, { childList: true, subtree: true });

// ---------- Address = the exact screen (Ankit 13:21: "refreshing takes us to the previous page") ----------
// #<app>/<tab>/<item…>  e.g. #pricelist/designs/4005, #production/designs/4072. The tab is read from the app's own menu
// (.rh-nav button.on[data-tab]); an open item comes from the screen's [data-route="design/4005"] (apps add it on their detail
// screens and listen for the 'ruh:route' event to open one). Every screen change writes the address (a new history step, so the
// phone's Back goes back one screen); refresh / reopening the app opens that same screen — never the previous one or another app.
const routeParts = () => { const p = pathParts(); return p.length ? [routeKey(p[0]), ...p.slice(1)] : []; };
let routeOpen = '', routePend = null;
window.__ruhOpen = () => routeOpen;   // SPA-01 (audit): a screen's background refresh asks this before it draws, so it never paints over Home or another app   // the app now open (go / back) · a screen still to restore after a refresh or Back
function routeSync() {
  const k = routeOpen;
  if (!k || k === 'production-new' || app.querySelector('[data-home]') || app.querySelector('.login')) return;
  if (routePend) {
    if (Date.now() > routePend.until || (routePend.sent && Date.now() > routePend.t0 + (routePend.subWait ? 6500 : 3000))) routePend = null;   // a link to an inner part waits a little longer for its screen to be drawn
    else {
      const p = routePend;
      const nav = app.querySelector('.rh-nav'); if (!nav && !app.querySelector('[data-route-bare]') && Date.now() < p.t0 + 2500) return;   /* data-route-bare: an app that has no menu at all (Collections, Staff account) is not waited for */   // menu not drawn yet (data loading)
      const b = p.tab && p.tab !== '-' && nav ? app.querySelector(`.rh-nav [data-tab="${CSS.escape(p.tab)}"]`) : null;   // a tab this person does not have: skip it
      if (b) { const on = app.querySelector('.rh-nav button.on[data-tab]'); if ((!on && !p.sent) || (on && on.dataset.tab !== p.tab)) {   // no 'on' after the item opened = the item screen: leave it
        if ((p.clicked || 0) < 3) { p.clicked = (p.clicked || 0) + 1; b.click(); } return; } }
  // Home job button: one tap on the screen's own button, once it is drawn; if fresh data redraws the list over it within 4 s, one more tap
      if (p.item && p.item.indexOf('s') > -1 && p.item[p.item.indexOf('s') + 1] && p.sent && (p.subN || 0) < 3) {   // a link to an inner part: tap it once it is drawn (a part this person does not have is skipped after 3 s)
        const sx = String(p.item[p.item.indexOf('s') + 1]), i = sx.indexOf('.'), sk = sx.slice(0, i), sv = sx.slice(i + 1);
        const el = i > 0 && /^[a-zA-Z][a-zA-Z0-9]*$/.test(sk) ? [...app.querySelectorAll('main button')].find((x) => x.dataset[sk] === sv && x.offsetParent) : null;
        if (el) { p.subWait = 0; if (!el.classList.contains('on')) { p.subN = (p.subN || 0) + 1; el.click(); } }   // tapped again (3 times at most) if the app put its first part back when its data came
        else if (Date.now() < p.t0 + 6000) { p.subWait = 1; return; } else { p.subN = 3; p.subWait = 0; }
      }
      if (!p.sent) { p.sent = 1; p.sentAt = Date.now(); dispatchEvent(new CustomEvent('ruh:route', { detail: { app: k, tab: p.tab, item: p.item } })); }
      else { const bare = app.querySelector('[data-route-bare]');   /* an app with no menu is asked again (3 times at most) while its screen is not yet the one in the address — the first ask can land before the app is ready */
        if (bare && (p.resent || 0) < 3 && Date.now() > p.sentAt + 700 && String(bare.dataset.route || '').split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } }).join('/') !== (p.item || []).join('/')) { p.resent = (p.resent || 0) + 1; p.sentAt = Date.now(); dispatchEvent(new CustomEvent('ruh:route', { detail: { app: k, tab: p.tab, item: p.item } })); } }   // apps open (or close) the item
      if (Date.now() < p.t0 + 3000) return;   // an app that jumps to its own first tab once its data arrives is put back (first 3 s)
      routePend = null;
      return;
    }
  }
  const on = app.querySelector('.rh-nav button.on[data-tab]'), r = app.querySelector('[data-route]'); if (!on && !r) return;
  const item = r ? String(r.dataset.route || '').split('/').filter(Boolean).map((x) => { try { return decodeURIComponent(x); } catch { return x; } }) : [];
  const cur0 = routeParts(), tab = on ? on.dataset.tab : (cur0[0] === k && cur0[1]) || '-';   // an open item hides the menu's "on": keep the tab
  // EVERY SCREEN HAS ITS OWN LINK (Ankit 27 Dec 2026): a screen with inner parts (Warehouse: Fabric / In house / With karigar; Job card
  // centre's six lists …) and no address mark of its own gets /<app>/<tab>/s/<key>.<value> for the part now chosen. The part the tab
  // opens on by itself keeps the plain address. Opening such a link taps that part once the screen is drawn (routeSync above).
  if (!r || r.hasAttribute('data-route-sub')) { const sp = subPick(); if (sp) {   /* data-route-sub: a screen with its own address mark that also wants its inner part in the link (Ruh Central > Ruh Team) */ const dk = k + '/' + tab + '/' + sp.key, sv = sp.key + '.' + sp.val, fromLink = cur0[0] === k && cur0[1] === tab && cur0.indexOf('s') > 1 && String(cur0[cur0.indexOf('s') + 1] || '').startsWith(sp.key + '.');
      if (!(dk in subDef) && !fromLink && !subTouch[dk]) subDef[dk] = sp.val;   // learnt only while the person has not yet tapped a part of this tab
      if (subDef[dk] !== sp.val) item.push('s', sv); } }
  const h = '/' + [routeName(k), tab, ...item].map(encodeURIComponent).join('/');
  if (h === location.pathname) return;
  const cur = routeParts();
  const partOnly = cur[0] === k && cur[1] === tab && (item.includes('s') || cur.indexOf('s') > 1) && h.split('/s/')[0] === location.pathname.split('/s/')[0];   // moving between a tab's inner parts: the address follows, but it is not a new Back step (Back still leaves the screen in one go)
  if (cur[0] === k && cur.length > 1 && routeTap > routeWrote && !partOnly) history.pushState(null, '', h); else history.replaceState(null, '', h);   // first screen of an app / the app moving by itself: no extra step
  routeWrote = Date.now();
}
const subTouch = {};   // tab + mark of an inner part the person has tapped
const subDef = {};   // the part each tab opens on by itself, learnt the first time the tab is seen (never from a link)
/** the first group of inner parts on the screen: 2+ sibling buttons carrying the same data mark, one of them chosen (.on) */
function subPick() {
  const m = [...app.querySelectorAll('main')].find((x) => x.offsetParent) || app.querySelector('main'); if (!m) return null;   /* the main on screen: the joined Sales app holds three, two of them hidden */
  for (const b of m.querySelectorAll('button.on')) {
    if (!b.offsetParent || b.closest('.rh-nav, form, dialog, details, .rpf, .rh-paper')) continue;
    const key = Object.keys(b.dataset).find((x) => x !== 'tab' && /^[a-zA-Z][a-zA-Z0-9]*$/.test(x) && /^[\w.-]{1,40}$/.test(b.dataset[x])); if (!key) continue;   // data-tab buttons are tabs of the app itself: they have their own address
    if ([...b.parentElement.children].filter((x) => x.tagName === 'BUTTON' && x.dataset[key] != null).length < 2) continue;
    return { key, val: b.dataset[key] };
  }
  return null;
}
let routeTap = 0, routeWrote = 0;   // a screen change right after the person's own tap = a new Back step; the app moving by itself (data arrived) = same step
addEventListener('click', (e) => { if (!e.isTrusted) return; routeTap = Date.now(); { const sb = e.target.closest && e.target.closest('main button'), rp = routeParts(); if (sb && rp[1]) Object.keys(sb.dataset).forEach((x) => { subTouch[rp[0] + '/' + rp[1] + '/' + x] = 1; }); } if (e.target.closest && e.target.closest('.rh-nav, [data-tab], [data-open], button')) routePend = null; }, true);   // the person's own tap wins
const routeRestore = () => { const p = routeParts(); routePend = p[1] ? { tab: p[1], item: p.slice(2), t0: Date.now(), until: Date.now() + 8000 } : null;  routeKick(); };
// a link to an inner part is tapped once its screen is drawn; a screen that is already still gives no further change to wake the check, so a short timer does (27 Dec)
let routeTick = 0;
const routeKick = () => { if (routeTick) return; routeTick = setInterval(() => { if (!routePend) { clearInterval(routeTick); routeTick = 0; return; } if ((routePend.sent && routePend.item && routePend.item.indexOf('s') > -1) || (!routePend.sent && !app.querySelector('.rh-nav')) || app.querySelector('[data-route-bare]')) routeSync();   /* an app with no menu (Collections) waits 2.5 s for one, then opens its item */ }, 300); };
// (clean-URL routing: no hash is ever written, so there is no hashchange listener — the test bar is refreshed by the #app MutationObserver below, and Back/forward by the popstate handler.)
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
setLang(LS.get('ruh.lang') || 'en');

const logo = (h = 64) => `<img src="./ruh-logo.png" alt="Ruh" style="height:${h}px">`;
// E3 (crash-proof render boundary): if an app fails to open (chunk load error, or the screen throws while building),
// show a calm recovery tile with Try again / Home instead of a blank or half-broken #app — one bad row can't brick a phone.
// Best-effort logs the crash to core.problems. Success path is untouched (only runs on an error).
// An old saved file after an update ("failed to fetch module" / "does not provide an export") is not a problem to report:
// load the fresh files once, quietly. If it fails again within a minute it is real: the card shows and the report is made.
const MOD_ERR = /dynamically imported module|does not provide an export|module script failed|error loading dynamically/i;
function screenError(h, f, e) {
  try { console.error('[screen]', h, e); } catch { }
  try { if (MOD_ERR.test(String((e && e.message) || e)) && Date.now() - Number(sessionStorage.getItem('ruh.modreload') || 0) > 60000) {
    sessionStorage.setItem('ruh.modreload', String(Date.now())); location.reload(); return; } } catch { }
  try {
    const W = { en: ['This screen didn’t open.', 'Try again', 'Home'], hi: ['यह स्क्रीन नहीं खुली।', 'फिर कोशिश करें', 'होम'], bn: ['এই স্ক্রিন খোলেনি।', 'আবার চেষ্টা করুন', 'হোম'] };
    const w = W[lang()] || W.en;
    app.innerHTML = `<div class="card" style="max-width:420px;margin:48px auto;text-align:center">${logo(40)}<p style="font-size:16px;margin:14px 0">${esc(w[0])}</p><div class="row2"><button class="big" data-se-home>${esc(w[2])}</button><button class="big btn-main" data-se-retry>${esc(w[1])}</button></div></div>`;
    const rt = app.querySelector('[data-se-retry]'); if (rt) rt.onclick = () => { try { const r = f(); if (r && typeof r.catch === 'function') r.catch((e2) => screenError(h, f, e2)); } catch (e2) { screenError(h, f, e2); } };
    const hm = app.querySelector('[data-se-home]'); if (hm) hm.onclick = () => { routeOpen = ''; routePend = null; location.href = '/'; };
  } catch { }
  try { const here = where(); rpc('ruh_problem_add', { p: { app: here.app || h, screen: here.screen || h, reason: 'Screen did not open', note: String((e && e.message) || e).slice(0, 200) } }).catch(() => { }); } catch { }
}
const LANG_NAMES = [['en', 'English'], ['hi', 'हिंदी'], ['bn', 'বাংলা']];
const langBar = () => `<div class="langs" role="group" aria-label="${esc(t('language'))}">${LANG_NAMES.map(([k, n]) =>
  `<button type="button" class="${lang() === k ? 'on' : ''}" data-lang="${k}" aria-pressed="${lang() === k}">${n}</button>`).join('')}</div>`;
function errText(j) {
  if (j.code === 'wrong') return (kind() === 'pin' || j.pin ? t('e_wrongPin') : t('e_wrong')) + (j.left ? ` ${j.left} ${t('e_left')}` : '');
  return t('e_' + (j.code || 'server'));
}
function wireLang(again) {
  app.querySelectorAll('[data-lang]').forEach((b) => b.onclick = () => { setLang(b.dataset.lang); LS.set('ruh.lang', b.dataset.lang); again(); });
}

// ---------- Sign in ----------
// Look (L1, 1 Dec): cream page, one white card in the middle, full logo with room around it, labels above the boxes,
// a maroon tick for "Keep me signed in", ONE maroon Sign in button (the word is not repeated as a heading),
// a quiet language switch under the card and a small footer. Ids #u #p #eye #k #go stay the same (tests, password managers).
function showSignIn(msg = '') {
  const u0 = LS.get('ruh.lastUser') || '';
  app.innerHTML = `<div class="signin">
    <form class="card login" id="lf" novalidate>
      <img class="login-logo" src="./ruh-logo.png" alt="Ruh">
      <label class="fld"><span>${esc(t('username'))}</span><input id="u" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(u0)}"></label>
      <div class="fld"><label for="p">${esc(t('password'))}</label>
        <div class="pw"><input id="p" type="password" autocomplete="current-password"><button type="button" id="eye" class="eye" aria-label="show">${EYE[0]}</button></div></div>
      <label class="keep"><input id="k" type="checkbox" checked><span>${esc(t('keepSignedIn'))}</span></label>
      <div class="msg" role="alert">${esc(msg)}</div>
      <button id="go" type="submit" class="btn-main big">${esc(t('signIn'))}</button>
    </form>
    ${langBar()}
    <footer class="login-foot">© ${new Date().getFullYear()} Ruh</footer>
  </div>`;
  wireLang(() => showSignIn());
  const go = async () => {
    const u = $('#u').value.trim(), p = $('#p').value;
    if (!u || !p) return showMsg(t('e_empty'));
    $('#go').disabled = true;
    const j = await signIn(u, p, $('#k').checked);
    if (!j.ok) { $('#go').disabled = false; $('#p').value = ''; return showMsg(errText(j)); }
    LS.set('ruh.lastUser', u); LS.set('ruh.device', 'staff');
    home();
  };
  $('#eye').onclick = () => { const p = $('#p'); const show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#eye').innerHTML = EYE[show ? 1 : 0]; $('#eye').setAttribute('aria-label', show ? 'hide' : 'show'); };
  $('#lf').onsubmit = (e) => { e.preventDefault(); if (!$('#go').disabled) go(); };
  (u0 ? $('#p') : $('#u')).focus({ preventScroll: true });
}
const EYE = ['<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
  '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4.1M6.6 6.6C3.7 8.4 2 12 2 12s3.5 7 10 7a9.6 9.6 0 0 0 4.4-1.1M9.9 9.9a3 3 0 0 0 4.2 4.2"/></svg>'];
const showMsg = (m) => { const el = $('.msg'); if (el) el.textContent = m; };

// ---------- Team phone: name tiles → PIN ----------
async function showTiles(msg = '') {
  const cached = JSON.parse(LS.get('ruh.tiles') || '[]');   // names show at once; the list updates quietly
  const draw = (list) => {
    app.innerHTML = `<div class="card login wide">${logo(48)}${langBar()}
      <div class="tiles">${list.map((x) => `<button class="tile" data-u="${esc(x.username)}">
        <span class="face">${esc((x.name || '?').slice(0, 1))}</span><b>${esc(x.name)}</b><small>${esc(x.job || '')}</small></button>`).join('')}</div>
      <div class="msg">${esc(msg)}</div>
      <button id="back" class="big">${t('back')}</button></div>`;
    wireLang(() => showTiles());
    app.querySelectorAll('.tile').forEach((b) => b.onclick = () => showPin(list.find((x) => x.username === b.dataset.u)));
    $('#back').onclick = () => { LS.set('ruh.device', 'staff'); showSignIn(); };
  };
  draw(cached);
  const j = await tiles();
  if (j.ok) { LS.set('ruh.tiles', JSON.stringify(j.tiles)); if (JSON.stringify(j.tiles) !== JSON.stringify(cached)) draw(j.tiles); }
}
function showPin(person, msg = '') {
  let pin = '';
  app.innerHTML = `<div class="card login">${logo(40)}
    <h2>${esc(person.name)}</h2><div class="label">${t('typePin')}</div>
    <div class="dots">${'<i></i>'.repeat(4)}</div><div class="msg">${esc(msg)}</div>
    <div class="pad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, '⌫', 0, '✓'].map((d) => `<button data-d="${d}">${d}</button>`).join('')}</div>
    <button id="back" class="big">${t('back')}</button></div>`;
  const dots = () => app.querySelectorAll('.dots i').forEach((d, i) => d.classList.toggle('on', i < pin.length));
  const send = async () => {
    if (pin.length !== 4) return;
    const j = await pinIn(person.username, pin);
    if (j.ok) return home();
    showPin(person, errText({ ...j, pin: true }));
  };
  app.querySelectorAll('.pad button').forEach((b) => b.onclick = () => {
    const d = b.dataset.d;
    if (d === '⌫') pin = pin.slice(0, -1); else if (d === '✓') return send(); else if (pin.length < 4) pin += d;
    dots(); if (pin.length === 4) send();
  });
  $('#back').onclick = () => showTiles();
}

// ---------- Home (app launcher) ----------
// Look L1 v2 (Ankit 02:41 "very basic" → premium): no big white box; a greeting band with today's date, a "Today" strip of
// a few soft summary cards (each opens its app), then app tiles on the cream page in three quiet groups. Each tile: tinted
// line icon, name, ONE live grey line, and a small maroon count when something needs action. Problems = the flag in the header.
// Numbers come only from data the apps already read (their saved copy on this phone) plus two small existing reads
// (ruh_ml_data for approvals, ruh_collect_card for dues). Nothing is saved. Button ids (#a-…) unchanged.
const HW = {
  en: { morning: 'Good morning', afternoon: 'Good afternoon', evening: 'Good evening', today: 'Today', daily: 'Daily work', sales: 'Sales & customers', office: 'Office',
    acc: 'Accounts', sacc: 'Staff account', d_sacc: 'Hours, expenses, advances', pc: 'Office cash', d_pc: 'Cash expenses', photo: 'Photo Upload', tasks: 'Tasks', parcels: 'Parcels', ba: 'Business Analysis', salesApp: 'Sales', cust: 'Customer App', vend: 'Vendor App',
    hc: 'Health Check', hcOk: 'All OK', hcLook: '{n} to look at', agent: 'My parties', agents: 'Agents', collect: 'Collections', pre: 'Pre-orders', ml: 'Ruh Central', probs: 'Problems', newLook: 'New look',
    d_prod: 'Lots, slips and karigars', d_po: 'Orders and goods in', d_photo: 'Design photos', d_acc: 'Bills, expenses and pay', d_pl: 'Prices and stock',
    d_salesApp: 'Calls and follow-ups', d_collect: 'Customer dues', d_pre: 'Advance orders', d_cust: 'Shops and orders', d_agents: 'Agents and parties',
    d_agent: 'Your parties', d_tasks: 'Work and calendar', d_parcels: 'Send and receive', d_ba: 'Reports and trends', d_hc: 'App and data checks',
    d_ml: 'Lists, people and approvals', d_vend: 'Supplier view',
    openPos: '{n} open POs', late: 'Late PO lines', due7: 'PO lines due this week', wait: 'Waiting approval', toApprove: '{n} to approve', photoWait: 'Photos to approve',
    dues: 'Dues to collect', netFy: 'Net sales (no GST)', mineReq: 'My requests', mPend: 'waiting', mOk: 'approved', mNo: 'rejected', over90: '{n} over 90 days', due: '{n} due', onWay: '{n} on the way', parcelsWay: 'Parcels on the way', lateN: '{n} late', custChoose: '{n} to choose', custAsk: '{n} asks', custSee: '{n} edited', bkBad: 'Backup missed', bkSetup: 'Backup copy not set up', apprWait: 'approvals waiting', review: 'Review' },
  hi: { morning: 'सुप्रभात', afternoon: 'नमस्ते', evening: 'शुभ संध्या', today: 'आज', daily: 'रोज़ का काम', sales: 'सेल्स और ग्राहक', office: 'ऑफ़िस',
    acc: 'अकाउंट्स', sacc: 'स्टाफ खाता', d_sacc: 'घंटे, खर्च, एडवांस', pc: 'ऑफिस कैश', d_pc: 'कैश खर्च', photo: 'फोटो अपलोड', tasks: 'काम', parcels: 'पार्सल', ba: 'बिज़नेस एनालिसिस', salesApp: 'सेल्स', cust: 'कस्टमर ऐप', vend: 'वेंडर ऐप',
    hc: 'हेल्थ चेक', hcOk: 'सब ठीक', hcLook: '{n} देखने हैं', agent: 'मेरी पार्टियाँ', agents: 'एजेंट', collect: 'वसूली', pre: 'प्री-ऑर्डर', ml: 'रूह सेंट्रल', probs: 'समस्याएँ', newLook: 'नया रूप',
    d_prod: 'लॉट, स्लिप और कारीगर', d_po: 'ऑर्डर और आया माल', d_photo: 'डिज़ाइन फोटो', d_acc: 'बिल, खर्च और भुगतान', d_pl: 'दाम और स्टॉक',
    d_salesApp: 'कॉल और फॉलो-अप', d_collect: 'ग्राहकों का बकाया', d_pre: 'एडवांस ऑर्डर', d_cust: 'दुकानें और ऑर्डर', d_agents: 'एजेंट और पार्टियाँ',
    d_agent: 'आपकी पार्टियाँ', d_tasks: 'काम और कैलेंडर', d_parcels: 'भेजना और पाना', d_ba: 'रिपोर्ट और रुझान', d_hc: 'ऐप और डेटा जाँच',
    d_ml: 'सूचियाँ, लोग और मंज़ूरी', d_vend: 'सप्लायर व्यू',
    openPos: '{n} खुले PO', late: 'देर वाली PO लाइनें', due7: 'इस हफ़्ते आने वाली लाइनें', wait: 'मंज़ूरी बाकी', toApprove: '{n} मंज़ूरी बाकी', photoWait: 'फोटो मंज़ूरी बाकी',
    dues: 'वसूली बाकी', netFy: 'शुद्ध बिक्री (बिना GST)', mineReq: 'मेरी अर्ज़ियाँ', mPend: 'बाकी', mOk: 'मंज़ूर', mNo: 'नामंज़ूर', over90: '{n} 90 दिन से ज़्यादा', due: '{n} बाकी', onWay: '{n} रास्ते में', parcelsWay: 'पार्सल रास्ते में', lateN: '{n} देर से', custChoose: '{n} चुनने हैं', custAsk: '{n} सवाल', custSee: '{n} बदले', bkBad: 'बैकअप नहीं हुआ', bkSetup: 'बैकअप कॉपी चालू नहीं', apprWait: 'मंज़ूरी बाकी', review: 'देखें' },
  bn: { morning: 'সুপ্রভাত', afternoon: 'নমস্কার', evening: 'শুভ সন্ধ্যা', today: 'আজ', daily: 'রোজের কাজ', sales: 'সেলস ও গ্রাহক', office: 'অফিস',
    acc: 'অ্যাকাউন্টস', sacc: 'স্টাফ খাতা', d_sacc: 'ঘণ্টা, খরচ, অগ্রিম', pc: 'অফিস ক্যাশ', d_pc: 'ক্যাশ খরচ', photo: 'ছবি আপলোড', tasks: 'কাজ', parcels: 'পার্সেল', ba: 'ব্যবসা বিশ্লেষণ', salesApp: 'সেলস', cust: 'কাস্টমার অ্যাপ', vend: 'ভেন্ডর অ্যাপ',
    hc: 'হেলথ চেক', hcOk: 'সব ঠিক', hcLook: '{n} দেখতে হবে', agent: 'আমার পার্টি', agents: 'এজেন্ট', collect: 'আদায়', pre: 'প্রি-অর্ডার', ml: 'রুহ সেন্ট্রাল', probs: 'সমস্যা', newLook: 'নতুন রূপ',
    d_prod: 'লট, স্লিপ ও কারিগর', d_po: 'অর্ডার ও আসা মাল', d_photo: 'ডিজাইনের ছবি', d_acc: 'বিল, খরচ ও পেমেন্ট', d_pl: 'দাম ও স্টক',
    d_salesApp: 'কল ও ফলো-আপ', d_collect: 'গ্রাহকের বকেয়া', d_pre: 'অগ্রিম অর্ডার', d_cust: 'দোকান ও অর্ডার', d_agents: 'এজেন্ট ও পার্টি',
    d_agent: 'আপনার পার্টি', d_tasks: 'কাজ ও ক্যালেন্ডার', d_parcels: 'পাঠানো ও পাওয়া', d_ba: 'রিপোর্ট ও প্রবণতা', d_hc: 'অ্যাপ ও ডেটা যাচাই',
    d_ml: 'তালিকা, লোক ও অনুমোদন', d_vend: 'সাপ্লায়ার ভিউ',
    openPos: '{n} খোলা PO', late: 'দেরির PO লাইন', due7: 'এই সপ্তাহে আসার লাইন', wait: 'অনুমোদন বাকি', toApprove: '{n} অনুমোদন বাকি', photoWait: 'ছবি অনুমোদন বাকি',
    dues: 'আদায় বাকি', netFy: 'নেট বিক্রি (GST ছাড়া)', mineReq: 'আমার অনুরোধ', mPend: 'বাকি', mOk: 'মঞ্জুর', mNo: 'নামঞ্জুর', over90: '{n} ৯০ দিনের বেশি', due: '{n} বাকি', onWay: '{n} পথে', parcelsWay: 'পার্সেল পথে', lateN: '{n} দেরি', custChoose: '{n} বাছতে হবে', custAsk: '{n} প্রশ্ন', custSee: '{n} বদলানো', bkBad: 'ব্যাকআপ হয়নি', bkSetup: 'ব্যাকআপ কপি চালু নেই', apprWait: 'অনুমোদন বাকি', review: 'দেখুন' },
};
const hw = (k, n) => String((HW[lang()] || HW.en)[k] ?? HW.en[k] ?? k).replace('{n}', typeof n === 'number' ? fmtNum(n) : (n ?? ''));
const DAYS = { en: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'], hi: ['रविवार', 'सोमवार', 'मंगलवार', 'बुधवार', 'गुरुवार', 'शुक्रवार', 'शनिवार'],
  bn: ['রবিবার', 'সোমবার', 'মঙ্গলবার', 'বুধবার', 'বৃহস্পতিবার', 'শুক্রবার', 'শনিবার'] };
const LEVEL_W = { hi: { Staff: 'स्टाफ', Employee: 'कर्मचारी', Manager: 'मैनेजर', Admin: 'एडमिन', 'Super Admin': 'सुपर एडमिन', Viewer: 'देखने वाला', 'Dept Head': 'विभाग प्रमुख' }, bn: { Staff: 'স্টাফ', Employee: 'কর্মী', Manager: 'ম্যানেজার', Admin: 'অ্যাডমিন', 'Super Admin': 'সুপার অ্যাডমিন', Viewer: 'দর্শক', 'Dept Head': 'বিভাগ প্রধান' } };
// Lucide line icons (ISC licence), drawn in maroon on a soft rose square
const IC = Object.fromEntries([   // [key, svg inside] (pairs, so the word-count check does not read path data as words)
  ['prod', '<circle cx="6" cy="6" r="3"/><path d="M8.12 8.12 12 12"/><path d="M20 4 8.12 15.88"/><circle cx="6" cy="18" r="3"/><path d="M14.8 14.8 20 20"/>'],
  ['po', '<rect width="8" height="4" x="8" y="2" rx="1"/><path d="M16 4h2a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2h2"/><path d="M12 11h4"/><path d="M12 16h4"/><path d="M8 11h.01"/><path d="M8 16h.01"/>'],
  ['acc', '<path d="M19 7V4a1 1 0 0 0-1-1H5a2 2 0 0 0 0 4h15a1 1 0 0 1 1 1v4h-3a2 2 0 0 0 0 4h3a1 1 0 0 0 1-1v-2a1 1 0 0 0-1-1"/><path d="M3 5v14a2 2 0 0 0 2 2h15a1 1 0 0 0 1-1v-4"/>'],
  ['sacc', '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/><path d="M9.5 15.5h5"/>'],
  ['pc', '<rect x="3" y="6" width="18" height="12" rx="2"/><circle cx="12" cy="12" r="2.6"/><path d="M6.5 9.5h.01M17.5 14.5h.01"/>'],
  ['photo', '<path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3l-2.5-3z"/><circle cx="12" cy="13" r="3"/>'],
  ['pl', '<path d="M12.586 2.586A2 2 0 0 0 11.172 2H4a2 2 0 0 0-2 2v7.172a2 2 0 0 0 .586 1.414l8.704 8.704a2.426 2.426 0 0 0 3.42 0l6.58-6.58a2.426 2.426 0 0 0 0-3.42z"/><circle cx="7.5" cy="7.5" r="1"/>'],
  ['salesApp', '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"/>'],
  ['collect', '<path d="M6 3h12"/><path d="M6 8h12"/><path d="m6 13 8.5 8"/><path d="M6 13h3"/><path d="M9 13c6.667 0 6.667-10 0-10"/>'],
  ['pre', '<path d="M21 7.5V6a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h3.5"/><path d="M16 2v4"/><path d="M8 2v4"/><path d="M3 10h5"/><path d="M17.5 17.5 16 16.3V14"/><circle cx="16" cy="16" r="6"/>'],
  ['cust', '<path d="m2 7 4.41-4.41A2 2 0 0 1 7.83 2h8.34a2 2 0 0 1 1.42.59L22 7"/><path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8"/><path d="M15 22v-4a2 2 0 0 0-2-2h-2a2 2 0 0 0-2 2v4"/><path d="M2 7h20"/><path d="M22 7v3a2 2 0 0 1-2 2 2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 16 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 12 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 8 12a2.7 2.7 0 0 1-1.59-.63.7.7 0 0 0-.82 0A2.7 2.7 0 0 1 4 12a2 2 0 0 1-2-2V7"/>'],
  ['agents', '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>'],
  ['agent', '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>'],
  ['tasks', '<path d="m3 17 2 2 4-4"/><path d="m3 7 2 2 4-4"/><path d="M13 6h8"/><path d="M13 12h8"/><path d="M13 18h8"/>'],
  ['parcels', '<path d="M11 21.73a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73z"/><path d="M12 22V12"/><path d="m3.3 7 7.703 4.734a2 2 0 0 0 1.994 0L20.7 7"/><path d="m7.5 4.27 9 5.15"/>'],
  ['ba', '<path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>'],
  ['hc', '<path d="M22 12h-2.48a2 2 0 0 0-1.93 1.46l-2.35 8.36a.25.25 0 0 1-.48 0L9.24 2.18a.25.25 0 0 0-.48 0l-2.35 8.36A2 2 0 0 1 4.49 12H2"/>'],
  ['ml', '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>'],
  ['vend', '<path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/>'],
  ['flag', '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>'],
  ['out', '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5"/><path d="M21 12H9"/>'],
]);
const svg = (k, s = 22) => `<svg width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[k]}</svg>`;
const J = (k) => { try { return JSON.parse(LS.get(k) || 'null'); } catch { return null; } };
const todayIso = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
/** numbers for the tiles and the Today strip, from what the apps already keep on this phone + 2 small reads (kept in ruh.home.sum) */
function homeNumbers() {
  const N = {}, t0 = todayIso(), wk = new Date(Date.parse(t0) + 7 * 864e5).toISOString().slice(0, 10);
  const po = J('ruh.po');
  if (po && Array.isArray(po.lines)) { const open = po.lines.filter((l) => Number(l.pend) > 0);
    N.poOpen = new Set(open.map((l) => l.po)).size; N.poLate = open.filter((l) => l.exp && l.exp < t0).length;
    N.poDue = open.filter((l) => l.exp && l.exp >= t0 && l.exp <= wk).length; }
  const ph = J('ruh.photo');
  if (ph && Array.isArray(ph.requests)) N.photoWait = ph.requests.filter((r) => r.can).length;
  const pc = J('ruh.parcels');
  if (pc && Array.isArray(pc.parcels)) N.parcelsWay = pc.parcels.filter((p) => !p.test && !p.done && /way/i.test(p.status || '')).length;
  const sum = J('ruh.home.sum') || {};
  if (sum.wait != null) N.wait = sum.wait;
  if (Array.isArray(sum.mine)) N.mine = sum.mine;
  if (sum.dues != null) { N.dues = sum.dues; N.over90 = sum.over90; }
  if (sum.cust) N.cust = sum.cust;
  if (sum.bk) N.bk = sum.bk;
  if (sum.hc) N.hc = sum.hc;   // owners only: last night's backup and its copies outside the server   // Customer App to-do: open lines to choose (late after 24 hours), dispatch asks, edited orders to check
  if (sum.netfy && sum.netfy.net != null) N.netfy = sum.netfy;   // owner-only: net sales (no GST) this FY so far
  return N;
}
async function refreshNumbers(me, canCollect) {
  const sum = J('ruh.home.sum') || {}, before = JSON.stringify(sum);
  await Promise.all([
    rpc('ruh_ml_data').then((d) => { if (d && Array.isArray(d.waiting)) sum.wait = openWaiting(d).length;   // one count rule: the same as Master Links → Approvals
      if (d && Array.isArray(d.mine)) sum.mine = ['Pending', 'Approved', 'Rejected'].map((k) => d.mine.filter((m) => m.status === k).length); }).catch(() => {}),
    me && me.apps && me.apps['Customer App'] && me.apps['Customer App'] !== 'None' ? rpc('ruh_cust_todo').then((c) => { if (c && c.choose != null) sum.cust = c; }).catch(() => {}) : null,
    me && me.owner ? rpc('ruh_backup_alert').then((b) => { if (b && b.ok !== undefined) sum.bk = b; }).catch(() => {}) : null,
    !isSuper() ? rpc('ruh_sa_me').then((r) => { sum.sacc = !!(r && r.on); }).catch(() => {}) : null,   // does this person have a staff account (shows the tile)
    !isSuper() ? rpc('ruh_pc_me').then((r) => { sum.pc = !!(r && r.keeper); }).catch(() => {}) : null,   // is this person the office cash keeper (shows the Office cash tile)
    isSuper() ? rpc('ruh_hc_dot').then((h) => { if (h && h.ok) sum.hc = { dot: h.dot, red: h.red, amber: h.amber }; }).catch(() => {}) : null,
    me && String(me.username || '').toLowerCase() === 'ankit'
      ? rpc('ruh_home_netsales').then((r) => { if (r && r.ok && r.net != null) sum.netfy = { net: Number(r.net) || 0, last: r.last }; else delete sum.netfy; }).catch(() => {})
      : (delete sum.netfy, null),   // Ankit-only (22 Dec): net sales (no GST) this FY; anyone else clears any cached figure
    canCollect ? rpc('ruh_collect_card').then((c) => { if (c && c.total != null) { sum.dues = Number(c.total) || 0; sum.over90 = Number(c.over90) || 0; } }).catch(() => {}) : null,
  ]);
  if (JSON.stringify(sum) !== before) { LS.set('ruh.home.sum', JSON.stringify(sum)); const h = app.querySelector('[data-home]'); if (h) drawHome(me, true); }
}
// Home layout (Ankit 4 Dec): each person pins their own apps; the Super Admin sets the groups for everyone. Shown at once from this phone.
const AW = { en: ['Arrange', 'Pinned', 'Done', 'New group', 'Group name', 'Arrange apps', 'Pin', 'Group'], hi: ['जमाएँ', 'पिन किए', 'हो गया', 'नया ग्रुप', 'ग्रुप का नाम', 'ऐप जमाएँ', 'पिन', 'ग्रुप'],
  bn: ['সাজান', 'পিন করা', 'হয়ে গেছে', 'নতুন গ্রুপ', 'গ্রুপের নাম', 'অ্যাপ সাজান', 'পিন', 'গ্রুপ'] };
const aw = (i) => (AW[lang()] || AW.en)[i] || AW.en[i];
const BASE_G = ['buy', 'make', 'sell', 'money', 'office', 'owner'];   // six departments (Ankit 19 Dec 23:44); before: daily, sales, office
const DEPT_OF = { 'a-po': 'buy', 'a-vend': 'buy', 'a-prod': 'make', 'a-photo': 'make', 'a-sales': 'sell', 'a-collect': 'sell', 'a-pre': 'sell', 'a-pl': 'sell', 'a-agent': 'sell', 'a-agents': 'sell',
  'a-acc': 'money', 'a-sacc': 'money', 'a-pc': 'money', 'a-tasks': 'office', 'a-parcels': 'office', 'a-ba': 'owner', 'a-hc': 'owner', 'a-ml': 'owner' };
let HA = null;   // Arrange mode: { lay } being edited
const homeLay = () => { let l = null; try { l = JSON.parse(LS.get('ruh.home.lay') || 'null'); } catch { }
  l = l && typeof l === 'object' ? l : {}; return { pins: Array.isArray(l.pins) ? l.pins : [], order: Array.isArray(l.order) ? l.order : [], names: l.names || {}, map: l.map || {}, scuts: Array.isArray(l.scuts) ? l.scuts : null }; };
// ---------- Home shortcuts: each person keeps a small strip of one-tap links to the screens they use most (Ankit 13 Dec: "everyone should have this") ----------
// A shortcut opens an app, and for Business Analysis it lands straight on a sub-screen (tab/sub). Saved per person on the server (ruh_home_save p_scuts).
const SCUTS = [
  { key: 'appr', ic: 'ml', ml: 'appr:wait', show: (me) => canSeeMasterLinks(me), count: 'wait' },
  { key: 'ba_tgrid', ic: 'ba', app: 'Business Analysis', tile: 'a-ba', deep: { tab: 'plan', sub: 'tg' } },
  { key: 'ba_plan', ic: 'ba', app: 'Business Analysis', tile: 'a-ba', deep: { tab: 'plan', sub: '' } },
  { key: 'ba_sales', ic: 'ba', app: 'Business Analysis', tile: 'a-ba', deep: { tab: 'sal', sub: '' } },
  { key: 'prod', ic: 'prod', app: 'Production', tile: 'a-prod' },
  { key: 'po', ic: 'po', app: 'Purchase Order', tile: 'a-po' },
  { key: 'photo', ic: 'photo', app: 'Photo Upload', tile: 'a-photo' },
  { key: 'tasks', ic: 'tasks', app: 'Tasks', tile: 'a-tasks' },
  { key: 'parcels', ic: 'parcels', app: 'Parcels', tile: 'a-parcels' },
  { key: 'sacc', ic: 'sacc', tile: 'a-sacc', show: (me, sa) => sa || (J('ruh.home.sum') || {}).sacc },
];
const SCW = {
  en: { scuts: 'Shortcuts', edit: 'Edit', done: 'Done', pick: 'Choose shortcuts', empty: 'Add your most-used screens', addSome: 'Add shortcuts',
    ba_tgrid: 'Customer targets', ba_plan: 'Sales plan', ba_sales: 'Sales report', appr: 'Approvals' },
  hi: { scuts: 'शॉर्टकट', edit: 'बदलें', done: 'हो गया', pick: 'शॉर्टकट चुनें', empty: 'अपने सबसे ज़्यादा इस्तेमाल होने वाले स्क्रीन जोड़ें', addSome: 'शॉर्टकट जोड़ें',
    ba_tgrid: 'ग्राहक टारगेट', ba_plan: 'बिक्री प्लान', ba_sales: 'बिक्री रिपोर्ट', appr: 'मंज़ूरी' },
  bn: { scuts: 'শর্টকাট', edit: 'বদলান', done: 'হয়ে গেছে', pick: 'শর্টকাট বাছুন', empty: 'আপনার সবচেয়ে বেশি ব্যবহারের স্ক্রিন যোগ করুন', addSome: 'শর্টকাট যোগ করুন',
    ba_tgrid: 'গ্রাহক টার্গেট', ba_plan: 'বিক্রির প্ল্যান', ba_sales: 'বিক্রির রিপোর্ট', appr: 'অনুমোদন' },
};
const scw = (k) => String((SCW[lang()] || SCW.en)[k] ?? SCW.en[k] ?? k);
const scLabel = (d) => (SCW.en[d.key] !== undefined ? scw(d.key) : { prod: t('app_production'), po: t('app_po'), photo: hw('photo'), tasks: hw('tasks'), parcels: hw('parcels'), sacc: hw('sacc') }[d.key] || d.key);
const scShow = (d, me, A, sa) => (d.show ? !!d.show(me, sa) : !!(d.app && A[d.app] && A[d.app] !== 'None'));
const scAvail = (me) => { const A = me.apps || {}, sa = isSuper(); return SCUTS.filter((d) => scShow(d, me, A, sa)); };
function scDefault(me) { const A = me.apps || {}, sa = isSuper(), want = [];
  if (canSeeMasterLinks(me)) want.push('appr'); if (A['Business Analysis']) want.push('ba_tgrid');
  if (A.Production) want.push('prod'); if (A['Purchase Order']) want.push('po');
  if (A.Tasks && A.Tasks !== 'None') want.push('tasks');   // Ankit 18 Dec: Tasks shortcut on everyone's strip by default
  if (!want.length && (sa || (J('ruh.home.sum') || {}).sacc)) want.push('sacc'); return want.slice(0, 5); }
const scList = (me) => { const avail = scAvail(me).map((d) => d.key), lay = homeLay();
  return (Array.isArray(lay.scuts) ? lay.scuts : scDefault(me)).filter((k) => avail.includes(k)); };
// ---------- Home by person (Ankit 19 Dec 23:02): a Staff-level person sees job buttons first; the apps sit behind "All my apps" ----------
// Each button opens a screen that already exists: the app's tile, then its tab, then one tap on that screen's own button. A button saves nothing.
const JOBS_LIVE = true;   // Ankit 19 Dec 23:44: on for Staff level. false = only the Super Admin's preview (Home menu, Staff Home)
const useOf = (A, k) => !!(A[k] && A[k] !== 'None'), writeOf = (A, k) => useOf(A, k) && A[k] !== 'Viewer';
const JOBS = [
  { key: 'slip', ic: 'prod', tile: 'a-prod', tab: 'hom', tap: '#pg', can: (A) => writeOf(A, 'Production') },
  { key: 'duel', ic: 'prod', tile: 'a-prod', tab: 'due', can: (A) => useOf(A, 'Production') },
  { key: 'jobc', ic: 'prod', tile: 'a-prod', tab: 'job', can: (A) => useOf(A, 'Production') },
  { key: 'rcv', ic: 'po', tile: 'a-po', tap: '.rh-nav [data-tab="rcv"]', can: (A) => writeOf(A, 'Purchase Order') },
  { key: 'newpo', ic: 'po', tile: 'a-po', tab: 'home', tap: '#on', can: (A) => writeOf(A, 'Purchase Order') },
  { key: 'book', ic: 'salesApp', tile: 'a-sales', tab: 'book', can: (A) => writeOf(A, 'Customer App') },
  { key: 'calls', ic: 'salesApp', tile: 'a-sales', tab: 'today', can: (A) => useOf(A, 'Sales') },
  { key: 'myord', ic: 'salesApp', tile: 'a-sales', tab: 'orders', can: (A) => useOf(A, 'Customer App') },
  { key: 'jdues', ic: 'collect', tile: 'a-collect', can: (A) => useOf(A, 'Collections') },
  { key: 'jphoto', ic: 'photo', tile: 'a-photo', can: (A) => writeOf(A, 'Photo Upload') },
];
// the browser tests open apps by clicking Home tiles as a Staff person, so an automated browser keeps the tile Home unless the test asks for the job Home
const jobsOn = () => JOBS_LIVE && !(navigator.webdriver && LS.get('ruh.home.jobs') !== '1');
const JOB_MAX = 6;   // at most six buttons per person; the rest stay behind "All my apps"
const JW = {
  en: { slip: 'Give or receive', duel: 'Due list', jobc: 'Job cards', rcv: 'Receive goods', newpo: 'New PO', book: 'Book order', calls: 'Call customers', myord: 'My orders', jdues: 'Dues to collect', jphoto: 'Upload photos',
    work: 'My work', myTasks: 'My tasks', allApps: 'All my apps', hideApps: 'Hide apps', prev: 'Staff Home', pvT: 'This is what staff see.', pvClose: 'Close', findD: 'Find a design', dno: 'Design number', dopen: 'Open',
    g_buy: 'Buy', g_make: 'Make', g_sell: 'Sell', g_money: 'Money', g_office: 'Office', g_owner: 'Owner' },
  hi: { slip: 'देना या लेना', duel: 'बाकी सूची', jobc: 'जॉब कार्ड', rcv: 'माल लेना', newpo: 'नया PO', book: 'ऑर्डर बुक करें', calls: 'ग्राहकों को कॉल', myord: 'मेरे ऑर्डर', jdues: 'बकाया वसूली', jphoto: 'फोटो अपलोड',
    work: 'मेरा काम', myTasks: 'मेरे टास्क', allApps: 'मेरे सभी ऐप', hideApps: 'ऐप छिपाएँ', prev: 'स्टाफ होम', pvT: 'स्टाफ को यह दिखता है।', pvClose: 'बंद करें', findD: 'डिज़ाइन खोजें', dno: 'डिज़ाइन नंबर', dopen: 'खोलें',
    g_buy: 'खरीद', g_make: 'बनाना', g_sell: 'बिक्री', g_money: 'पैसा', g_office: 'ऑफिस', g_owner: 'मालिक' },
  bn: { slip: 'দেওয়া বা নেওয়া', duel: 'বাকি তালিকা', jobc: 'জব কার্ড', rcv: 'মাল নেওয়া', newpo: 'নতুন PO', book: 'অর্ডার বুক করুন', calls: 'গ্রাহককে কল', myord: 'আমার অর্ডার', jdues: 'বকেয়া আদায়', jphoto: 'ফটো আপলোড',
    work: 'আমার কাজ', myTasks: 'আমার টাস্ক', allApps: 'আমার সব অ্যাপ', hideApps: 'অ্যাপ লুকান', prev: 'স্টাফ হোম', pvT: 'স্টাফ এটি দেখে।', pvClose: 'বন্ধ করুন', findD: 'ডিজাইন খুঁজুন', dno: 'ডিজাইন নম্বর', dopen: 'খুলুন',
    g_buy: 'কেনা', g_make: 'তৈরি', g_sell: 'বিক্রি', g_money: 'টাকা', g_office: 'অফিস', g_owner: 'মালিক' },
};
const jw = (k) => String((JW[lang()] || JW.en)[k] ?? JW.en[k] ?? k);
const PV_APPS = {   // the preview's pretend access, one per department seen in real use
  prod: { Production: 'Staff', Tasks: 'Staff' }, sales: { Sales: 'Staff', 'Customer App': 'Staff', Collections: 'Staff', Tasks: 'Staff' }, po: { 'Purchase Order': 'Staff', Tasks: 'Staff' } };
const jobList = (A) => JOBS.filter((j) => j.can(A || {})).slice(0, JOB_MAX);
// One tap on a screen's own button for a Home job button. It waits until the screen has stopped redrawing (fresh data draws the list again),
// and taps once more only if the button went away and came back within 4 seconds (the list was drawn over the form).
function jobTap(sel) { const t0 = Date.now(); let last = t0, taps = 0, gone = false, tapAt = 0;
  const mo = new MutationObserver(() => { last = Date.now(); }); mo.observe(app, { childList: true, subtree: true });
  const tick = () => { const now = Date.now(), tb = app.querySelector(sel);
    if (now > t0 + 10000 || (now > t0 + 1500 && app.querySelector('[data-home]')) || (taps && now > tapAt + 4000)) return mo.disconnect();
    if (taps && !tb) gone = true;
    if (tb && now - last > 600 && now > t0 + 800 && (!taps || (gone && taps < 2))) { taps++; tapAt = now; gone = false; tb.click(); }
    setTimeout(tick, 150); };
  setTimeout(tick, 300); }
let HP = '', JA = false;   // HP = the Super Admin's preview ('prod' | 'sales' | 'po'); JA = "All my apps" is open
let SE = null, pendingDeep = null;   // SE = shortcuts-edit mode { sel }; pendingDeep is read once by the next openBA
const takeDeep = () => { const d = pendingDeep; pendingDeep = null; return d; };
function homeBody(me) {
  const A = me.apps || {}, sa = isSuper(), N = homeNumbers(), canCollect = sa || !!(A.Collections && A.Collections !== 'None');   // Collections needs its own access (Ankit 4 Dec): Sales or Accounts access is not enough
  // [id, icon/word key, name, live grey line, count badge (needs action)]
  const line = (k, live) => live || hw('d_' + k);
  const T = (id, k, name, live, badge, dot) => ({ id, k, name, line: line(k, live), badge, dot });
  const groups = [
    ['daily', [
      A.Production && T('a-prod', 'prod', t('app_production')),
      A['Purchase Order'] && T('a-po', 'po', t('app_po'), N.poOpen != null ? hw('openPos', N.poOpen) + (N.poLate ? ' · ' + hw('lateN', N.poLate) : '') : '', N.poLate),
      A['Photo Upload'] && T('a-photo', 'photo', hw('photo'), N.photoWait ? hw('toApprove', N.photoWait) : '', N.photoWait),
      A.Accounts && T('a-acc', 'acc', hw('acc')),
      (sa || (J('ruh.home.sum') || {}).sacc) && T('a-sacc', 'sacc', hw('sacc')),   // Staff account (12 Dec): the Super Admin + each person who has one
      A['Price List'] && T('a-pl', 'pl', t('app_pl')),
    ]],
    ['sales', [
      // ONE tile for the sales team (Ankit 5 Dec 21:49: "remove customer app from everywhere"): Sales. The old staff "Customer App" tile is gone;
      // its screens live inside Sales. Someone with Customer App access only still gets the order screens — from this same Sales tile.
      (A.Sales || A['Customer App']) && T('a-sales', 'salesApp', hw('salesApp'), A['Customer App'] && N.cust ? [N.cust.choose ? hw('custChoose', N.cust.choose) : '', N.cust.late ? hw('lateN', N.cust.late) : '', N.cust.asks ? hw('custAsk', N.cust.asks) : '', N.cust.edited ? hw('custSee', N.cust.edited) : ''].filter(Boolean).join(' · ') : '', A['Customer App'] && N.cust ? (N.cust.late || N.cust.asks || N.cust.edited || 0) : 0),
      canCollect && T('a-collect', 'collect', hw('collect'), N.dues != null ? hw('due', fmtMoney(N.dues, { short: true })) : ''),
      sa && T('a-pre', 'pre', hw('pre')),
      A.Agent && T('a-agent', 'agent', hw('agent')),
      sa && !(A.Sales && A['Customer App']) && T('a-agents', 'agents', hw('agents')),
    ]],
    ['office', [
      A.Tasks && T('a-tasks', 'tasks', hw('tasks')),
      A.Parcels && T('a-parcels', 'parcels', hw('parcels'), N.parcelsWay ? hw('onWay', N.parcelsWay) : ''),
      A['Business Analysis'] && T('a-ba', 'ba', hw('ba')),
      sa && T('a-hc', 'hc', hw('hc'), N.hc ? (N.hc.dot === 'green' ? hw('hcOk') : hw('hcLook', (N.hc.red || 0) + (N.hc.amber || 0))) : '', 0, N.hc && N.hc.dot),
      (sa || (J('ruh.home.sum') || {}).pc) && T('a-pc', 'pc', hw('pc')),   // Office Petty Cash (16 Dec): the Super Admin + the office cash keeper (Abhijit)
      (sa || A['Vendor App']) && T('a-vend', 'vend', hw('vend')),
      canSeeMasterLinks(me) && T('a-ml', 'ml', hw('ml'), N.wait ? hw('toApprove', N.wait) : '', N.wait),   // Ankit 09:25: SA / Owner / GM only
    ]],
  ];
  const tile = (x) => `<button id="${x.id}" class="hm-tile"><span class="hm-ic">${svg(x.k)}</span>${x.badge ? `<i class="hm-badge">${fmtNum(x.badge)}</i>` : ''}${x.dot ? `<i class="hm-sdot" style="position:absolute;top:10px;right:10px;width:11px;height:11px;border-radius:50%;background:${x.dot === 'red' ? '#D14343' : x.dot === 'amber' ? '#E0A200' : '#2E9E5B'};box-shadow:0 0 0 2px #fff"></i>` : ''}
      <span class="hm-nm">${esc(x.name)}</span><span class="hm-ln">${esc(x.line)}</span></button>`;
  // Today: up to 4 numbers that need someone, each opens its app
  const has = (id) => groups.some(([, l]) => l.some((x) => x && x.id === id));
  const today0 = [
    N.bk && N.bk.ok === false && { go: '', n: '!', l: hw((N.bk.bad || []).length === 1 && N.bk.bad[0] === 'nocopy' ? 'bkSetup' : 'bkBad'), tone: 'rose' },
    has('a-po') && N.poLate != null && { go: 'a-po|st:Overdue', n: fmtNum(N.poLate), l: hw('late'), tone: N.poLate ? 'rose' : '' },
    N.wait != null && { go: 'ml:appr:wait', n: fmtNum(N.wait), l: hw('wait'), tone: N.wait ? 'rose' : '' },
    has('a-collect') && N.dues != null && { go: 'a-collect', n: fmtMoney(N.dues, { short: true }), l: hw('dues') },
    has('a-po') && N.poDue != null && { go: 'a-po|st:Due7', n: fmtNum(N.poDue), l: hw('due7') },
    has('a-photo') && N.photoWait != null && { go: 'a-photo', n: fmtNum(N.photoWait), l: hw('photoWait'), tone: N.photoWait ? 'rose' : '' },
    has('a-parcels') && N.parcelsWay != null && { go: 'a-parcels', n: fmtNum(N.parcelsWay), l: hw('parcelsWay') },
  ].filter(Boolean);
  // Ankit-only: net sales (no GST) this FY so far, shown first next to Total outstanding (Ankit 20 Dec; 22 Dec restricted to Ankit)
  if (String(me.username || '').toLowerCase() === 'ankit' && N.netfy && N.netfy.net != null) today0.unshift({ go: 'a-ba', n: fmtMoney(N.netfy.net, { short: true }), l: hw('netFy') });
  const today = today0.slice(0, 4);
  const h = new Date(Date.now() + 5.5 * 3600e3).getUTCHours(), hi = h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
  const d = new Date(Date.parse(todayIso())), dayName = (DAYS[lang()] || DAYS.en)[d.getUTCDay()];
  const anyApp = groups.some(([, l]) => l.filter(Boolean).some((x) => x.id !== 'a-ml'));
  const lay = HA ? HA.lay : homeLay(), all = groups.flatMap(([g, l]) => l.filter(Boolean).map((x) => ({ ...x, g0: DEPT_OF[x.id] || 'office' })));
  const order = [...new Set([...lay.order.filter((g) => g !== 'daily' && g !== 'sales'), ...BASE_G])], gname = (g) => lay.names[g] || (BASE_G.includes(g) ? jw('g_' + g) : '');
  const gOf = (x) => (lay.map[x.id] && order.includes(lay.map[x.id]) ? lay.map[x.id] : x.g0), pins = lay.pins.filter((id) => all.some((x) => x.id === id));
  const cols = (n) => (n <= 5 ? 5 : n === 6 ? 6 : 4), sec = (label, v, attr = '') => `<section class="hm-grp"${attr}><h2 class="hm-lbl">${label}</h2><div class="hm-grid" style="--cols:${cols(v.length)}">${v.join('')}</div></section>`;
  const arrTile = (x) => `<div class="hm-tile hm-at"><button type="button" class="hm-star${pins.includes(x.id) ? ' on' : ''}" data-pin="${x.id}" aria-pressed="${pins.includes(x.id)}" aria-label="${esc(aw(6))}">${pins.includes(x.id) ? '★' : '☆'}</button>
      <span class="hm-ic">${svg(x.k)}</span><span class="hm-nm">${esc(x.name)}</span>${sa ? `<select data-mv="${x.id}" aria-label="${esc(aw(7))}">${order.map((g) => `<option value="${esc(g)}"${gOf(x) === g ? ' selected' : ''}>${esc(gname(g) || aw(3))}</option>`).join('')}</select>` : ''}</div>`;
  const tilesHtml = HA
    ? order.map((g) => { const v = all.filter((x) => gOf(x) === g); return v.length || (sa && !BASE_G.includes(g)) ? sec(sa ? `<input data-gn="${esc(g)}" value="${esc(gname(g))}" placeholder="${esc(aw(4))}" maxlength="30" aria-label="${esc(aw(4))}">` : esc(gname(g)), v.map(arrTile)) : ''; }).join('')
    : (pins.length ? sec('★ ' + esc(aw(1)), pins.map((id) => tile(all.find((x) => x.id === id))), ' data-pinned') : '')
      + order.map((g) => { const v = all.filter((x) => gOf(x) === g && !pins.includes(x.id)); return v.length ? sec(esc(gname(g) || aw(3)), v.map(tile)) : ''; }).join('');
  if (HA) return `<section class="hm-band hm-ab"><h1 class="hm-hi">${esc(aw(5))}</h1><span class="hm-abtn">${sa ? `<button type="button" id="hm-newg">+ ${esc(aw(3))}</button>` : ''}<button type="button" id="hm-done" class="btn-main">${esc(aw(2))}</button></span></section>${tilesHtml}`;
  // Home by person: job buttons first (Staff level once switched on; the Super Admin's preview now). No job button for this person = the Home as before.
  // one box on Home: type a design number, the Price List opens that design's card (only for people who have the Price List)
  const findBox = has('a-pl') ? `<form class="hm-find" data-jfind><label class="hm-lbl" for="hm-dno">${esc(jw('findD'))}</label><div class="hm-find-row"><input id="hm-dno" inputmode="numeric" data-nocalc autocomplete="off" maxlength="12" placeholder="${esc(jw('dno'))}"><button type="submit" class="btn-main">${esc(jw('dopen'))}</button></div></form>` : '';
  const pvBar = sa && HP ? `<section class="hm-pv" data-jpv><p>${esc(jw('pvT'))}</p><div class="hm-pv-row">${[['prod', t('app_production')], ['sales', hw('salesApp')], ['po', t('app_po')]].map(([k, n]) => `<button type="button" class="${k === HP ? 'on' : ''}" data-jpvk="${k}">${esc(n)}</button>`).join('')}<button type="button" data-jpvk="">${esc(jw('pvClose'))}</button></div></section>` : '';
  const pv = sa && HP ? HP : '', jA = pv ? PV_APPS[pv] || {} : A, jl = pv || (jobsOn() && me.level === 'Staff' && !sa) ? jobList(jA) : [];
  if (jl.length) {
    const jb = (j) => `<button type="button" class="hm-job" data-job="${j.key}"><span class="hm-job-ic">${svg(j.ic, 26)}</span><span class="hm-job-nm">${esc(jw(j.key))}</span></button>`;
    return `<section class="hm-band"><div class="hm-date">${esc(dayName)}, ${esc(fmtDate(todayIso()))}</div><h1 class="hm-hi">${esc(hw(hi))}, ${esc((me.name || '').split(' ')[0])}</h1></section>
    ${pvBar}
    ${findBox}
    <section class="hm-jobs"><h2 class="hm-lbl">${esc(jw('work'))}</h2><div class="hm-jgrid">${jl.map(jb).join('')}</div></section>
    ${useOf(jA, 'Tasks') && has('a-tasks') ? `<button type="button" class="hm-req hm-jrow" data-job="tasks"><span>${esc(jw('myTasks'))}</span><span class="hm-appr-go">›</span></button>` : ''}
    ${N.mine && N.mine.some(Boolean) ? `<button class="hm-req" data-go="ml:appr:mine"><span>${esc(hw('mineReq'))}</span>
      <span class="hm-req-n"><b>${fmtNum(N.mine[0])}</b> ${esc(hw('mPend'))} · <b>${fmtNum(N.mine[1])}</b> ${esc(hw('mOk'))} · <b>${fmtNum(N.mine[2])}</b> ${esc(hw('mNo'))}</span></button>` : ''}
    <button type="button" class="hm-jall" data-japps aria-expanded="${JA}">${esc(jw(JA ? 'hideApps' : 'allApps'))}</button>
    <div data-jtiles${JA ? '' : ' hidden'}>${tilesHtml}</div>`;
  }
  // shortcuts strip (each person's own one-tap links) + its edit sheet
  const scChosen = scList(me), scAv = scAvail(me);
  const scCard = (d) => { const cnt = d.count ? N[d.count] : 0;
    return `<button class="hm-sc" data-sc="${d.key}"><span class="hm-sc-ic">${svg(d.ic, 20)}</span><span class="hm-sc-nm">${esc(scLabel(d))}</span>${cnt ? `<i class="hm-sc-b">${fmtNum(cnt)}</i>` : ''}<span class="hm-sc-go">›</span></button>`; };
  const scStrip = scAv.length ? `<section class="hm-scs"><div class="hm-sc-hd"><h2 class="hm-lbl">${esc(scw('scuts'))}</h2><button type="button" class="hm-sc-ed" data-scedit>${scChosen.length ? esc(scw('edit')) : '+ ' + esc(scw('addSome'))}</button></div>${scChosen.length ? `<div class="hm-sc-row">${scChosen.map((k) => scCard(scAv.find((d) => d.key === k))).join('')}</div>` : `<p class="hm-sc-mt">${esc(scw('empty'))}</p>`}</section>` : '';
  const scSheet = SE ? `<div class="hm-ov" data-scov><div class="hm-sheet"><div class="hm-sh-top"><b>${esc(scw('pick'))}</b><button type="button" class="hm-sh-x" data-scclose aria-label="${esc(scw('done'))}">✕</button></div>
      <div class="hm-sh-list">${scAv.map((d) => { const on = SE.sel.includes(d.key); return `<button type="button" class="hm-sh-row${on ? ' on' : ''}" data-sctoggle="${d.key}" aria-pressed="${on}"><span class="hm-sc-ic">${svg(d.ic, 20)}</span><span class="hm-sh-nm">${esc(scLabel(d))}</span><span class="hm-sh-k">${on ? '✓' : '+'}</span></button>`; }).join('')}</div>
      <div class="hm-sh-bot"><button type="button" class="btn-main" data-scdone>${esc(scw('done'))}</button></div></div></div>` : '';
  return `<section class="hm-band"><div class="hm-date">${esc(dayName)}, ${esc(fmtDate(todayIso()))}</div>
      <h1 class="hm-hi">${esc(hw(hi))}, ${esc((me.name || '').split(' ')[0])}</h1>${all.length > 1 ? `<button type="button" id="hm-arr" class="hm-arrb">${esc(aw(0))}</button>` : ''}</section>
    ${canSeeMasterLinks(me) && N.wait ? `<button class="hm-appr" data-go="ml:appr:wait"><span class="hm-appr-l"><b>${fmtNum(N.wait)}</b> ${esc(hw('apprWait'))}</span><span class="hm-appr-go">${esc(hw('review'))} ›</span></button>` : ''}
    ${findBox}
    ${scStrip}${scSheet}
    ${today.length ? `<section class="hm-today" aria-label="${esc(hw('today'))}"><h2 class="hm-lbl">${esc(hw('today'))}</h2><div class="hm-strip">${today.map((c) =>
      `<button class="hm-sum ${c.tone || ''}" data-go="${c.go}"><b>${esc(c.n)}</b><span>${esc(c.l)}</span></button>`).join('')}</div></section>` : ''}
    ${tilesHtml}
    ${N.mine && N.mine.some(Boolean) ? `<button class="hm-req" data-go="ml:appr:mine"><span>${esc(hw('mineReq'))}</span>
      <span class="hm-req-n"><b>${fmtNum(N.mine[0])}</b> ${esc(hw('mPend'))} · <b>${fmtNum(N.mine[1])}</b> ${esc(hw('mOk'))} · <b>${fmtNum(N.mine[2])}</b> ${esc(hw('mNo'))}</span></button>` : ''}
    ${anyApp ? '' : `<p class="hm-none">${esc(t('notYet'))}</p>`}
    ${A.Production === 'Super Admin' ? `<button id="a-prodnew" hidden>${t('app_production')} · NEW</button>` : ''}`;
}
let homeTimer = null;
function openMLAt(tab) {   // Master Links straight at a tab (Approvals / My requests / Apps); its Home = this Ruh home
  const me = JSON.parse(LS.get('ruh.me') || 'null') || {};
  if (appKey() !== 'links') history.pushState(null, '', '/' + routeName('links')); routeOpen = 'links'; routePend = null; loadConfig('links');
  try { document.body.classList.remove('ruh-newlook'); } catch { /* no-op */ }
  import('./apps/master-links/index.js').then((m) => m.openMasterLinks(app, () => { routeOpen = ''; if (location.pathname !== '/') history.replaceState(null, '', '/'); drawHome(JSON.parse(LS.get('ruh.me') || 'null') || me); }, tab));
}
try { window.__ruhOpenML = openMLAt; } catch { }
// the shared bell in any app header (data-gbell) opens Master Links → Approvals, like the Home bell
document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-gbell]'); if (b) { e.preventDefault(); openMLAt('appr:wait'); } }, true);   // tests: open a Master Links tab directly
function drawHome(me, quiet) {
  setTitle();
  const lv = (LEVEL_W[lang()] || {})[me.level] || me.level || '', sa = isSuper(), A = me.apps || {};
  const nl = sa && LS.get('ruh.home.newlook') === '1';   // owner-only premium "new look", off by default
  const ini = String(me.name || '?').trim().split(/\s+/).map((x) => x[0]).slice(0, 2).join('').toUpperCase();
  const N0 = homeNumbers();
  app.innerHTML = `${nl ? HOME_SKIN : ''}${topBar({ title: 'Ruh', me: me.name || '', level: lv, homeId: 'hm-top', practice: false, bell: 'data-hbell="1"', n: N0.wait || 0,
      more: [sa && { label: (nl ? '\u2713 ' : '') + hw('newLook'), attr: 'id="hm-newlook"' }, sa && { label: hw('probs'), attr: 'id="a-probs"' }, sa && { label: jw('prev'), attr: 'id="a-shome"' }, { label: t('signOut'), attr: 'id="out"' }].filter(Boolean) }).replace('class="top rh-top"', 'class="top rh-top hm-top"')}
    <main class="hm" data-home>${homeBody(me)}</main>`;
  app.classList.toggle('hm-newlook', !!nl);
  try { document.body.classList.remove('ruh-newlook'); } catch { /* no-op */ }
  app.querySelectorAll('.hm-sum[data-go], .hm-req[data-go], .hm-appr[data-go]').forEach((b) => b.onclick = () => { const g = b.dataset.go;
    if (g.startsWith('ml:')) return openMLAt(g.slice(3));
    const [id, inner] = g.split('|'), x = document.getElementById(id); if (!x) return; x.click();
    if (inner) { let n = 0; const t0 = setInterval(() => { const e = app.querySelector(`[data-go="${CSS.escape(inner)}"]`); if (e || ++n > 40) { clearInterval(t0); if (e) e.click(); } }, 100); } });   // e.g. PO → late lines (CSS-01: escape the selector value)
  const hbell = app.querySelector('[data-hbell]'); if (hbell) hbell.onclick = () => openMLAt('appr:wait');
  const again = () => drawHome(JSON.parse(LS.get('ruh.me') || 'null') || me, true);
  const shb = $('#a-shome'); if (shb) shb.onclick = () => { HP = HP || 'prod'; HA = null; again(); };
  const nlb = $('#hm-newlook'); if (nlb) nlb.onclick = () => { LS.set('ruh.home.newlook', nl ? '0' : '1'); drawHome(me); scrollTo(0, 0); };
  app.querySelectorAll('[data-jpvk]').forEach((b) => b.onclick = () => { HP = b.dataset.jpvk; JA = false; again(); });
  const jf = app.querySelector('[data-jfind]'); if (jf) jf.onsubmit = (e) => { e.preventDefault(); const v = String(jf.querySelector('input').value || '').trim(), el = document.getElementById('a-pl'); if (!v || !el) return;
    el.click(); routePend = { tab: '-', item: ['design', v], t0: Date.now(), until: Date.now() + 8000 }; };
  const jab = app.querySelector('[data-japps]'); if (jab) jab.onclick = () => { JA = !JA; again(); };
  // a job button: open the app's own tile, then ask the router for the tab and the one tap (set after the click — opening an app clears the old request)
  app.querySelectorAll('[data-job]').forEach((b) => b.onclick = () => { const j = b.dataset.job === 'tasks' ? { tile: 'a-tasks' } : JOBS.find((x) => x.key === b.dataset.job), el = j && document.getElementById(j.tile); if (!el) return;
    el.click(); if (j.tab) routePend = { tab: j.tab, item: [], t0: Date.now(), until: Date.now() + 8000 }; if (j.tap) jobTap(j.tap); });
  const arb = $('#hm-arr'); if (arb) arb.onclick = () => { HA = { lay: JSON.parse(JSON.stringify(homeLay())) }; again(); };
  if (HA) {
    const L0 = HA.lay;
    app.querySelectorAll('[data-pin]').forEach((b) => b.onclick = () => { const id = b.dataset.pin; L0.pins = L0.pins.includes(id) ? L0.pins.filter((x) => x !== id) : [...L0.pins, id]; again(); });
    app.querySelectorAll('[data-mv]').forEach((x) => x.onchange = () => { L0.map[x.dataset.mv] = x.value; again(); });
    app.querySelectorAll('[data-gn]').forEach((x) => x.oninput = () => { L0.names[x.dataset.gn] = x.value; });
    const ng = $('#hm-newg'); if (ng) ng.onclick = () => { const id = 'g' + Date.now().toString(36); L0.order = [...new Set([...L0.order, ...BASE_G])]; L0.order.push(id); L0.names[id] = ''; again();
      const i = app.querySelector(`[data-gn="${id}"]`); if (i) i.focus(); };
    const dn = $('#hm-done'); if (dn) dn.onclick = () => {
      Object.keys(L0.names).forEach((g) => { L0.names[g] = String(L0.names[g] || '').trim(); if (!L0.names[g]) delete L0.names[g]; });
      const used = new Set(Object.values(L0.map)); L0.order = L0.order.filter((g) => BASE_G.includes(g) || (L0.names[g] && used.has(g)));
      Object.keys(L0.map).forEach((id) => { if (!L0.order.includes(L0.map[id])) delete L0.map[id]; });
      LS.set('ruh.home.lay', JSON.stringify(L0)); HA = null; again();
      rpc('ruh_home_save', { p_pins: L0.pins, p_groups: sa ? { order: L0.order, names: L0.names, map: L0.map } : null }).catch(() => {}); };
  }
  app.querySelectorAll('[data-sc]').forEach((b) => b.onclick = () => { const d = SCUTS.find((x) => x.key === b.dataset.sc); if (!d) return;
    if (d.ml) return openMLAt(d.ml); if (d.deep) pendingDeep = d.deep; const el = document.getElementById(d.tile); if (el) el.click(); });
  const sce = app.querySelector('[data-scedit]'); if (sce) sce.onclick = () => { SE = { sel: scList(me).slice() }; again(); };
  if (SE) { const L1 = SE;
    app.querySelectorAll('[data-sctoggle]').forEach((b) => b.onclick = () => { const k = b.dataset.sctoggle; L1.sel = L1.sel.includes(k) ? L1.sel.filter((x) => x !== k) : [...L1.sel, k]; again(); });
    const cl = app.querySelector('[data-scclose]'); if (cl) cl.onclick = () => { SE = null; again(); };
    const ov = app.querySelector('[data-scov]'); if (ov) ov.onclick = (e) => { if (e.target === ov) { SE = null; again(); } };
    const dn = app.querySelector('[data-scdone]'); if (dn) dn.onclick = () => { const lay = homeLay(); lay.scuts = L1.sel; LS.set('ruh.home.lay', JSON.stringify(lay)); SE = null; again(); rpc('ruh_home_scuts', { p_scuts: L1.sel }).catch(() => {}); }; }
  if (!quiet && !HA && !SE) rpc('ruh_home_layout').then((l) => { if (!l || typeof l !== 'object' || HA || SE) return; const nx = JSON.stringify({ pins: l.pins || [], order: l.order || [], names: l.names || {}, map: l.map || {}, scuts: Array.isArray(l.scuts) ? l.scuts : null });
    if (nx !== JSON.stringify(homeLay())) { LS.set('ruh.home.lay', nx); if (app.querySelector('[data-home]')) again(); } }).catch(() => {});
  const ht = $('#hm-top'); if (ht) ht.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });
  wireMenus(app, () => drawHome(JSON.parse(LS.get('ruh.me') || 'null') || me, true));
  if (!quiet) { clearInterval(homeTimer); refreshNumbers(me, sa || !!(A.Collections && A.Collections !== 'None'));
    homeTimer = setInterval(() => { if (!app.querySelector('[data-home]')) return clearInterval(homeTimer); if (!document.hidden) refreshNumbers(me, sa || !!(A.Collections && A.Collections !== 'None')); }, 60000); }
  // The open app is kept in the address (#production / #po / #pricelist): a refresh opens the same app again,
  // and the phone's Back button returns to Home.
  const back = () => { routeOpen = ''; routePend = null; if (location.pathname !== '/') history.replaceState(null, '', '/'); drawHome(JSON.parse(LS.get('ruh.me') || 'null') || me); };
  const go = (h, f) => () => { if (appKey() !== h) { routePend = null; history.pushState(null, '', '/' + routeName(h)); } routeOpen = h; loadConfig(h);
    try { document.body.classList.toggle('ruh-newlook', LS.get('ruh.home.newlook') === '1' && LOOK_APPS.has(h)); } catch { /* no-op */ }
    try { const r = f(); if (r && typeof r.catch === 'function') r.catch((e) => screenError(h, f, e)); } catch (e) { screenError(h, f, e); } };   // #po/arc stays #po/arc on a refresh (E3: open wrapped in a crash boundary)
  const pb = $('#a-prod'); if (pb) pb.onclick = go('production', () => import('./apps/prod-live/screens.js').then((m) => m.openProduction(app, back, me)));
  const ob = $('#a-po'); if (ob) ob.onclick = go('po', () => import('./apps/po/screens.js').then((m) => m.openPO(app, back)));
  const lb = $('#a-pl'); if (lb) lb.onclick = go('pricelist', () => import('./apps/pricelist/screens.js').then((m) => m.openPriceList(app, back)));
  const mb = $('#a-ml'); if (mb) mb.onclick = go('links', () => import('./apps/master-links/index.js').then((m) => m.openMasterLinks(app, back, 'apps')));   // Ruh home is the one home: the Master Links tile opens its Apps tab
  const qb = $('#a-probs');
  if (qb) { problemCount().then((n) => { const i = qb.querySelector('[data-pn]'); if (qb.isConnected && i && n) { i.textContent = n > 99 ? '99+' : fmtNum(n); i.hidden = false; } });
    qb.onclick = go('problems', () => (setTitle('Problems'), openProblems(app, back))); }
  const gb = $('#a-agent'); if (gb) gb.onclick = go('agent', () => import('./apps/agent/screens.js').then((m) => m.openAgent(app, back, me)));
  const sb = $('#a-agents'); if (sb) sb.onclick = go('agents', () => import('./apps/agent/screens.js').then((m) => m.openAgents(app, back, me)));
  const cb = $('#a-collect'); if (cb) cb.onclick = go('collect', () => import('./apps/collect/screens.js').then((m) => m.openCollections(app, back, me)));
  const tb = $('#a-tasks'); if (tb) tb.onclick = go('tasks', () => import('./apps/tasks/screens.js').then((m) => m.openTasks(app, back, me)));
  const hb = $('#a-photo'); if (hb) hb.onclick = go('photos', () => import('./apps/photo/screens.js').then((m) => m.openPhotos(app, back, me)));
  const ab = $('#a-ba'); if (ab) ab.onclick = go('ba', () => { const deep = takeDeep(); return import('./apps/ba/screens.js').then((m) => m.openBA(app, back, me, deep)); });
  const kb = $('#a-hc'); if (kb) kb.onclick = go('health', () => import('./apps/health/screens.js').then((m) => m.openHealth(app, back, me)));
  const vb = $('#a-vend'); if (vb) vb.onclick = go('vendor', () => import('./apps/vendor/screens.js').then((m) => m.openVendor(app, back, me)));
  const lsb = $('#a-sales'); if (lsb) { const A2 = me.apps || {};   // Sales + Customer App access = the one merged app; Sales only = Sales; Customer App only = the order screens
    lsb.onclick = A2.Sales && A2['Customer App']
      ? go('sales', () => Promise.all([import('./apps/sales/screens.js'), import('./apps/customer/screens.js'), import('./apps/customer/card.js'), ...(sa ? [import('./apps/agent/screens.js')] : [])]).then(([s, c, cc, ag]) => openSalesOne(app, back, me, { openSales: s.openSales, openCustomer: c.openCustomer, openCard: cc.openCard, ...(sa && ag ? { openAgents: ag.openAgents } : {}) })))
      : A2.Sales ? go('sales', () => import('./apps/sales/screens.js').then((m) => m.openSales(app, back, me)))
      : go('customer', () => import('./apps/customer/screens.js').then((m) => m.openCustomer(app, back, me))); }
  const acb = $('#a-acc'); if (acb) acb.onclick = go('accounts', () => import('./apps/accounts/screens.js').then((m) => m.openAccounts(app, back, me)));
  const scb = $('#a-sacc'); if (scb) scb.onclick = go('staffacc', () => import('./apps/staffacc/screens.js').then((m) => m.openStaffAcc(app, back, me)));
  const pccb = $('#a-pc'); if (pccb) pccb.onclick = go('pettycash', () => import('./apps/pettycash/screens.js').then((m) => m.openPettyCash(app, back, me)));
  const pcb = $('#a-parcels'); if (pcb) pcb.onclick = go('parcels', () => import('./apps/parcels/screens.js').then((m) => m.openParcels(app, back, me)));
  const rb = $('#a-pre'); if (rb) rb.onclick = go('preorders', () => import('./apps/preorder/screens.js').then((m) => m.openPreorders(app, back, me)));
  const nb = $('#a-prodnew'); if (nb) nb.onclick = () => (setTitle('Production'), import('./apps/production/index.js').then((m) => m.openProductionNew(app, me, back, () => { signOut(); wipeBiz(); showSignIn(); })));
  $('#out').onclick = () => { signOut(); wipeBiz(); LS.get('ruh.device') === 'team' ? showTiles() : showSignIn(); };   // set before an app opens itself below (a refresh on #po opened PO first and this line then failed)
  const want = appKey() === 'production-new' ? nb : { production: pb, po: ob, pricelist: lb, problems: qb, links: mb, agent: gb, agents: sb, collect: cb, preorders: rb, tasks: tb, photos: hb, ba: ab, health: kb, customer: lsb, vendor: vb, sales: lsb, accounts: acb, staffacc: scb, pettycash: pccb, parcels: pcb }[appKey()];
  if (want) { routeRestore(); want.click(); }
  else if (appKey() && appKey() !== 'production-new') history.replaceState(null, '', '/');   // an app this person cannot open (e.g. /central below GM): stay on Home, never another app
  else if (me.apps && Object.keys(me.apps).length === 1 && !sessionStorage.getItem('ruh.homeSeen')) {   // one app only → straight into it (Master Links rule)
    sessionStorage.setItem('ruh.homeSeen', '1');
    const only = { Agent: gb, Production: pb, 'Purchase Order': ob, 'Price List': lb, Tasks: tb, 'Photo Upload': hb, 'Business Analysis': ab, 'Customer App': lsb, Sales: lsb, Accounts: acb, Parcels: pcb }[Object.keys(me.apps)[0]]; if (only) only.click(); }
  else if (me.team && me.apps && me.apps.Production && LS.get('ruh.device') === 'team' && pb) pb.click();   // team phone goes straight to Production
}
// REAL MODE switch per app (C1 cutover): read from the server on open and every 30 s; redraw the bar only if it changed
async function liveSync() { try { const m = await rpc('ruh_live'); if (m && typeof m === 'object') { markServerOk(); const j = JSON.stringify(m);
  if (j !== LS.get('ruh.live')) { LS.set('ruh.live', j); shell(); } } } catch { } }
// Ankit's rule (1 Dec 09:10): a change in Master Links (apps / levels / ticks) shows on the next refresh, within 30 s.
// Apps added → Home redraws; an app taken away while the person is inside an app → back to Home (its server doors refuse anyway).
async function meSync() {
  try {
    const me = await rpc('ruh_me'); if (!me || typeof me !== 'object') return;
    const was = JSON.parse(LS.get('ruh.me') || 'null'); const j = JSON.stringify(me);
    if (was && JSON.stringify(was) === j) return;
    LS.set('ruh.me', j);
    const lost = was && was.apps ? Object.keys(was.apps).filter((a) => !(me.apps || {})[a]) : [];
    if (app.querySelector('[data-home]')) drawHome(me);
    else if (lost.length && !isSuper()) { history.replaceState(null, '', '/'); home(); }
  } catch { }
}
setInterval(() => { if (signedIn()) { liveSync(); meSync(); } }, 30000);
// top-bar clock tap = refresh now (server switches, my apps, and the open screen's own refresh)
try { window.__ruhRefreshNow = () => { liveSync(); meSync(); dispatchEvent(new Event('ruh-refresh')); }; } catch { }
if (signedIn()) liveSync();
// presence heartbeat: every signed-in app pings ruh_seen so Ruh Central's Staff screen can show active/idle (8 Dec 2026)
// it also sends which version this phone is running, so the Health app can spot a phone stuck on an old version
let __hb, __ver = '';
function appVer() {
  if (__ver) return Promise.resolve(__ver);
  try {
    if (typeof caches === 'undefined') return Promise.resolve('');
    return caches.keys().then((ks) => { const k = ks.filter((x) => /^ruh-app-v\d+$/.test(x)).sort((a, b) => Number(b.slice(9)) - Number(a.slice(9)))[0]; __ver = k ? k.slice(9) : ''; return __ver; }).catch(() => '');
  } catch { return Promise.resolve(''); }
}
function startHeartbeat() {
  if (__hb) return;
  const ping = () => { try { if (token() && !document.hidden) appVer().then((v) => rpc('ruh_seen', { p_app: appKey() || '', p_ver: v || null }).catch(() => {})); } catch { } };
  ping(); __hb = setInterval(ping, 60000);
  addEventListener('visibilitychange', () => { if (!document.hidden) ping(); });
}

async function home() {
  startHeartbeat();
  liveSync();
  const saved = JSON.parse(LS.get('ruh.me') || 'null');
  if (saved) drawHome(saved);
  try {
    const me = await rpc('ruh_me');
    if (!me) { signOut(); return showSignIn(t('e_nouser')); }
    // go-live switches: an app that changed PRACTICE <-> LIVE reloads once so every screen uses the new mode
    rpc('ruh_app_live').then((lv) => { if (!lv || typeof lv !== 'object') return; const was = LS.get('ruh.master') || '{}', now = JSON.stringify(lv);
      LS.set('ruh.master', now); if (was !== now) location.reload(); shell(); }).catch(() => {});   // SPA-02: also reload on the first sign-in (was '{}') so PROD_MODE/PO_MODE, frozen to 'test' at boot, pick up live mode (no loop: after reload was===now)
    if (me.language && !LS.get('ruh.lang')) setLang({ Hindi: 'hi', Bengali: 'bn' }[me.language] || 'en');
    const same = saved && JSON.stringify(saved) === JSON.stringify(me);
    LS.set('ruh.me', JSON.stringify(me));
    // redraw only if something changed AND the person is still on Home (never pull them out of an app they already opened)
    if (!saved || (!same && app.querySelector('[data-home]'))) drawHome(me);
  } catch (e) {
    if (String(e.message) === 'signed-out') return LS.get('ruh.device') === 'team' ? showTiles() : showSignIn();
    if (!saved) showSignIn(t('e_server'));
  }
}

// Phone Back button: from an app back to Home (signed in only)
// Phone Back / forward: one screen at a time. Empty address → Home; same app → its tab / item; another app → open that app.
addEventListener('popstate', () => { const me = JSON.parse(LS.get('ruh.me') || 'null'); if (!me) return;
  const k = appKey();
  if (!k) { routeOpen = ''; routePend = null; if (!app.querySelector('[data-home]')) drawHome(me); return; }
  if (k === routeOpen && !app.querySelector('[data-home]')) { routeRestore(); if (!routePend) { const f = app.querySelector('.rh-nav button[data-tab]'); if (f && !f.classList.contains('on')) f.click(); } routeSync(); return; }
  if (!k.startsWith('production-new')) { routeOpen = ''; drawHome(me); }   // drawHome opens the app named in the address and restores its screen
});

// A PIN sign-in on the team phone locks itself after 10 minutes with no use.
['pointerdown', 'keydown'].forEach((ev) => addEventListener(ev, () => { if (kind() === 'pin') token(); }, { passive: true }));
setInterval(async () => { if (kind() === 'pin' && !(await token())) showTiles(); }, 30000);

document.getElementById('boot')?.remove();
(async () => {
  if (await token()) home();
  else { LS.set('ruh.device', 'staff'); showSignIn(); }   // team phone (name tiles + PIN) removed 29 Nov (Production rulebook)
})();

// Keep the app files on the phone (web/sw.js). Not on file:// or old browsers; never blocks the first screen.
// new version on the next open, no "clear cache" (Ankit 30 Nov 2026 15:43): sw.js is never read from the HTTP cache, the app asks for
// a new version on open and whenever it comes back to the front, and when a new version takes over it reloads once by itself —
// unless something is being typed, then a small "Updated · tap to refresh" bar waits for the tap.
try { if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  const had = !!navigator.serviceWorker.controller; let done = false;
  // T4 03:31: a deploy closed an open Problem box. Reload by itself ONLY on Home with nothing open and nothing typed;
  // anywhere else show the pill and wait until the person is back on Home (checked every 5 s).
  const idle = () => !!app.querySelector('[data-home]') && !document.querySelector('dialog[open],.sheet,.rp-box,.rp-sheet,input:focus,textarea:focus,select:focus');
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || done) return; done = true;
    if (idle()) { location.reload(); return; }
    const wait = setInterval(() => { if (idle()) { clearInterval(wait); location.reload(); } }, 5000);
    const b = document.createElement('button'); b.className = 'rh-moved'; b.textContent = '↻ ' + ({ hi: 'नया वर्ज़न · छूकर खोलें', bn: 'নতুন ভার্সন · ছুঁয়ে খুলুন' }[document.documentElement.lang] || 'Updated · tap to refresh');
    b.style.cssText = 'position:fixed;top:auto;right:auto;display:inline-flex;align-items:center;left:50%;transform:translateX(-50%);bottom:84px;z-index:99;width:auto;max-width:92vw;min-height:44px;height:44px;padding:0 20px;border-radius:22px;white-space:nowrap;box-shadow:0 6px 16px rgba(0,0,0,.18)'; /* small pill, never a full-screen oval (T1, 1 Dec) */ b.onclick = () => location.reload(); document.body.appendChild(b); });
  addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((reg) => {
    reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') reg.update().catch(() => {}); });
  }).catch(() => {}));
} } catch { }
// Ruh moved to https://app.ruh.org.in (30 Nov 2026). Anyone still on the old GitHub address (an old home-screen app) sees this once
// per day until they open the new one: remove the old app, add the new address to the home screen.
const NEW_HOME = 'https://app.ruh.org.in/';
if (/github\.io$/.test(location.hostname) && LS.get('ruh.moved') !== new Date().toISOString().slice(0, 10)) {
  const b = document.createElement('a'); b.href = NEW_HOME; b.className = 'rh-moved';
  b.textContent = { en: 'Ruh has moved – tap to open the new app', hi: 'रूह नई जगह पर है – नया ऐप खोलने के लिए दबाएँ', bn: 'রুহ নতুন ঠিকানায় – নতুন অ্যাপ খুলতে চাপুন' }[lang()] || 'Ruh has moved – tap to open the new app';
  b.onclick = () => LS.set('ruh.moved', new Date().toISOString().slice(0, 10));
  document.body.prepend(b);
}
