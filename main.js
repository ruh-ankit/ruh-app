// Ruh PWA entry. Step 4: one sign-in for every app.
// Screens: Sign in (username + password) · Team phone (name tiles → PIN pad) · Home.
// Order on open: show the saved person at once, then check with the server quietly.
import { t, setLang, lang } from './shared/words.js';
import { signIn, pinIn, tiles, signOut, rpc, kind, token } from './shared/auth.js';
import { openProduction } from './apps/prod-live/screens.js';
import { openPO } from './apps/po/screens.js';
import { openPriceList } from './apps/pricelist/screens.js';
import { openProductionNew } from './apps/production/index.js';
import { openMasterLinks } from './apps/master-links/index.js';
import { openAgent, openAgents } from './apps/agent/screens.js';
import { openCollections } from './apps/collect/screens.js';
import { openTasks } from './apps/tasks/screens.js';
import { openPhotos } from './apps/photo/screens.js';
import { openBA } from './apps/ba/screens.js';
import { openHealth } from './apps/health/screens.js';
import { openCustomer } from './apps/customer/screens.js';
import { openVendor } from './apps/vendor/screens.js';
import { openSales } from './apps/sales/screens.js';
import { openAccounts } from './apps/accounts/screens.js';
import { openParcels } from './apps/parcels/screens.js';
import { openPreorders } from './apps/preorder/screens.js';
import { setTitle } from './shared/title.js';
import { loadConfig } from './shared/settings.js';
import { tidyOptions, tidyCaps } from './shared/clean.js';
import { installProblemButton, openProblems, problemCount } from './shared/problem.js';
import { RUN_MODE, viewReal, isLive, appKey, liveApps } from './shared/config.js';

const $ = (s) => document.querySelector(s);
const app = $('#app');
tidyOptions(app);   // pick lists show names in normal case (values unchanged)
tidyCaps(app);      // ALL-CAPS words from data shown in normal case (codes kept)
const signedIn = () => !!LS_get('ruh.me') && !document.querySelector('#app .login');
function LS_get(k) { try { return localStorage.getItem(k); } catch { return null; } }
// Parallel run (Ankit 30 Nov 2026 18:20): ONE red TEST bar on every screen while the Google apps are the real system;
// Super Admin can switch between "Real + test" and "Real only". Plus the ⚑ Report problem button on every screen.
const isSuper = () => { try { const m = JSON.parse(LS_get('ruh.me') || 'null'); return !!m && (m.level === 'Super Admin' || Object.values(m.apps || {}).includes('Super Admin')); } catch { return false; } };
const VW = { en: ['Real + test', 'Real only'], hi: ['असली + टेस्ट', 'सिर्फ़ असली'], bn: ['আসল + টেস্ট', 'শুধু আসল'] };
function shell() {
  let bar = document.getElementById('rh-testbar');
  const lv = liveApps(), k = appKey();
  const live = k ? isLive(k) : Object.values(lv).some(Boolean);   // Home: no bar once any app is live
  if (RUN_MODE === 'test' && signedIn() && !live) {
    if (!bar) { bar = document.createElement('div'); bar.id = 'rh-testbar'; bar.className = 'testband rh-testbar noprint'; document.body.insertBefore(bar, app);
      // app headers stick just under the sticky TEST bar
      try { new ResizeObserver(() => document.documentElement.style.setProperty('--tbh', bar.offsetHeight + 'px')).observe(bar); } catch { /* old phone: header may slide under */ } }
    const v = VW[lang()] || VW.en;
    const html = esc(t('test')) + (isSuper() ? ` <select id="rh-view" aria-label="View"><option value="mix">${esc(v[0])}</option><option value="real" ${viewReal() ? 'selected' : ''}>${esc(v[1])}</option></select>` : '');
    if (bar.dataset.h !== html) { bar.dataset.h = html; bar.innerHTML = `<span>${html}</span>`;
      const sel = bar.querySelector('#rh-view'); if (sel) sel.onchange = () => { LS.set(appKey() ? 'ruh.view.' + appKey() : 'ruh.view', sel.value); location.reload(); }; }
  } else if (bar) { bar.remove(); document.documentElement.style.removeProperty('--tbh'); }
  installProblemButton(signedIn, document.getElementById('rh-testbar'));
}
new MutationObserver(() => shell()).observe(app, { childList: true });
addEventListener('hashchange', () => shell());
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return localStorage.getItem(k); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, v); } catch { } } };
setLang(LS.get('ruh.lang') || 'en');

const logo = (h = 64) => `<img src="./ruh-logo.png" alt="Ruh" style="height:${h}px">`;
const langBar = () => `<div class="langs">${[['en', 'English'], ['hi', 'हिंदी'], ['bn', 'বাংলা']].map(([k, n]) =>
  `<button class="chip ${lang() === k ? 'on' : ''}" data-lang="${k}">${n}</button>`).join('')}</div>`;
function errText(j) {
  if (j.code === 'wrong') return (kind() === 'pin' || j.pin ? t('e_wrongPin') : t('e_wrong')) + (j.left ? ` ${j.left} ${t('e_left')}` : '');
  return t('e_' + (j.code || 'server'));
}
function wireLang(again) {
  app.querySelectorAll('[data-lang]').forEach((b) => b.onclick = () => { setLang(b.dataset.lang); LS.set('ruh.lang', b.dataset.lang); again(); });
}

// ---------- Sign in ----------
function showSignIn(msg = '') {
  app.innerHTML = `<div class="card login">
    ${logo()}${langBar()}
    <h1>${t('signIn')}</h1>
    <input id="u" autocomplete="username" placeholder="${t('username')}" value="${esc(LS.get('ruh.lastUser') || '')}">
    <div class="pw"><input id="p" type="password" autocomplete="current-password" placeholder="${t('password')}"><button type="button" id="eye" class="eye" aria-label="show">👁</button></div>
    <label class="keep"><input id="k" type="checkbox" checked> ${t('keepSignedIn')}</label>
    <div class="msg">${esc(msg)}</div>
    <button id="go" class="btn-main big">${t('signIn')}</button>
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
  $('#eye').onclick = () => { const p = $('#p'); const show = p.type === 'password'; p.type = show ? 'text' : 'password'; $('#eye').textContent = show ? '🙈' : '👁'; };
  $('#go').onclick = go; $('#p').onkeydown = (e) => { if (e.key === 'Enter') go(); };
}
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

// ---------- Home (each app module plugs in here in step 5) ----------
function drawHome(me) {
  setTitle();
  app.innerHTML = `<header class="top">${logo(30)}<span class="ttl">${esc(me.name || '')}</span>
      <span class="label">${esc(({ hi: { Staff: 'स्टाफ', Employee: 'कर्मचारी', Manager: 'मैनेजर', Admin: 'एडमिन', 'Super Admin': 'सुपर एडमिन', Viewer: 'देखने वाला', 'Dept Head': 'विभाग प्रमुख' }, bn: { Staff: 'স্টাফ', Employee: 'কর্মী', Manager: 'ম্যানেজার', Admin: 'অ্যাডমিন', 'Super Admin': 'সুপার অ্যাডমিন', Viewer: 'দর্শক', 'Dept Head': 'বিভাগ প্রধান' } }[lang()] || {})[me.level] || me.level || '')}</span><button id="out">${t('signOut')}</button></header>
    <main class="card" data-home style="margin:16px"><h2>${t('hello')}, ${esc(me.name || '')}</h2>
      <button id="a-ml" class="big" style="width:100%;margin-bottom:10px">${{ hi: 'रूह होम · लिंक', bn: 'রুহ হোম · লিংক' }[lang()] || 'Ruh home · Links'}</button>
      ${me.apps && me.apps.Production ? `<button id="a-prod" class="btn-main big" style="width:100%">${t('app_production')}</button>` : ''}
      ${me.apps && me.apps['Purchase Order'] ? `<button id="a-po" class="btn-main big" style="width:100%;margin-top:10px">${t('app_po')}</button>` : ''}
      ${me.apps && me.apps['Price List'] ? `<button id="a-pl" class="btn-main big" style="width:100%;margin-top:10px">${t('app_pl')}</button>` : ''}
      ${me.apps && me.apps.Production === 'Super Admin' ? `<button id="a-prodnew" hidden>${t('app_production')} · NEW</button>` : ''}${'' /* hidden from Home (Ankit 02:27: two Production buttons); #production-new still opens it */}
      ${me.apps && me.apps.Tasks ? `<button id="a-tasks" class="btn-main big" style="width:100%;margin-top:10px">${{ en: 'Tasks', hi: 'काम', bn: 'কাজ' }[lang()] || 'Tasks'}</button>` : ''}
      ${me.apps && me.apps.Accounts ? `<button id="a-acc" class="btn-main big" style="width:100%;margin-top:10px">${{ en: 'Accounts', hi: 'अकाउंट्स', bn: 'অ্যাকাউন্টস' }[lang()] || 'Accounts'}</button>` : ''}
      ${me.apps && me.apps.Parcels ? `<button id="a-parcels" class="btn-main big" style="width:100%;margin-top:10px">${{ en: 'Parcels', hi: 'पार्सल', bn: 'পার্সেল' }[lang()] || 'Parcels'}</button>` : ''}
      ${me.apps && me.apps['Photo Upload'] ? `<button id="a-photo" class="btn-main big" style="width:100%;margin-top:10px">${{ en: 'Photo Upload', hi: 'फोटो अपलोड', bn: 'ছবি আপলোড' }[lang()] || 'Photo Upload'}</button>` : ''}
      ${me.apps && me.apps['Business Analysis'] ? `<button id="a-ba" class="btn-main big" style="width:100%;margin-top:10px">${{ en: 'Business Analysis', hi: 'बिज़नेस एनालिसिस', bn: 'ব্যবসা বিশ্লেষণ' }[lang()] || 'Business Analysis'}</button>` : ''}
      ${me.apps && me.apps.Sales ? `<button id="a-sales" class="btn-main big" style="width:100%;margin-top:10px">${{ en: 'Sales', hi: 'सेल्स', bn: 'সেলস' }[lang()] || 'Sales'}</button>` : ''}
      ${me.apps && me.apps['Customer App'] ? `<button id="a-cust" class="btn-main big" style="width:100%;margin-top:10px">${{ en: 'Customer App', hi: 'कस्टमर ऐप', bn: 'কাস্টমার অ্যাপ' }[lang()] || 'Customer App'}</button>` : ''}
      ${isSuper() || (me.apps && me.apps['Vendor App']) ? `<button id="a-vend" class="big" style="width:100%;margin-top:10px">${{ en: 'Vendor App', hi: 'वेंडर ऐप', bn: 'ভেন্ডর অ্যাপ' }[lang()] || 'Vendor App'}</button>` : ''}
      ${isSuper() ? `<button id="a-hc" class="big" style="width:100%;margin-top:10px">${{ en: 'Health Check', hi: 'हेल्थ चेक', bn: 'হেলথ চেক' }[lang()] || 'Health Check'}</button>` : ''}
      ${me.apps && me.apps.Agent ? `<button id="a-agent" class="btn-main big" style="width:100%;margin-top:10px">${{ en: 'My parties', hi: 'मेरी पार्टियाँ', bn: 'আমার পার্টি' }[lang()] || 'My parties'}</button>` : ''}
      ${isSuper() ? `<button id="a-agents" class="big" style="width:100%;margin-top:10px">${{ en: 'Agents', hi: 'एजेंट', bn: 'এজেন্ট' }[lang()] || 'Agents'}</button>` : ''}
      ${isSuper() || (me.apps && (me.apps.Sales || me.apps.Accounts)) ? `<button id="a-collect" class="big" style="width:100%;margin-top:10px">${{ en: 'Collections', hi: 'वसूली', bn: 'আদায়' }[lang()] || 'Collections'}</button>` : ''}
      ${isSuper() ? `<button id="a-pre" class="big" style="width:100%;margin-top:10px">${{ en: 'Pre-orders', hi: 'प्री-ऑर्डर', bn: 'প্রি-অর্ডার' }[lang()] || 'Pre-orders'}</button>` : ''}
      ${me.apps && (me.apps.Production || me.apps['Purchase Order'] || me.apps['Price List'] || me.apps.Agent || me.apps.Tasks || me.apps['Photo Upload'] || me.apps['Business Analysis'] || me.apps['Customer App'] || me.apps.Sales || me.apps.Accounts || me.apps.Parcels) ? '' : `<p>${t('notYet')}</p>`}
      ${isSuper() ? `<button id="a-probs" class="big" style="width:100%;margin-top:10px">⚑ <span data-pn></span></button>` : ''}</main>`;
  // The open app is kept in the address (#production / #po / #pricelist): a refresh opens the same app again,
  // and the phone's Back button returns to Home.
  const back = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); drawHome(JSON.parse(LS.get('ruh.me') || 'null') || me); };
  const go = (h, f) => () => { if (location.hash !== '#' + h) history.pushState(null, '', '#' + h); loadConfig(h); f(); };
  const pb = $('#a-prod'); if (pb) pb.onclick = go('production', () => openProduction(app, back, me));
  const ob = $('#a-po'); if (ob) ob.onclick = go('po', () => openPO(app, back));
  const lb = $('#a-pl'); if (lb) lb.onclick = go('pricelist', () => openPriceList(app, back));
  const mb = $('#a-ml'); if (mb) mb.onclick = go('links', () => openMasterLinks(app, back));
  const qb = $('#a-probs');
  if (qb) { const pn = { en: 'Problems', hi: 'समस्याएँ', bn: 'সমস্যা' }[lang()] || 'Problems'; qb.querySelector('[data-pn]').textContent = pn;
    problemCount().then((n) => { if (qb.isConnected) qb.querySelector('[data-pn]').textContent = pn + (n ? ` · ${n}` : ''); });
    qb.onclick = go('problems', () => (setTitle('Problems'), openProblems(app, back))); }
  const gb = $('#a-agent'); if (gb) gb.onclick = go('agent', () => openAgent(app, back, me));
  const sb = $('#a-agents'); if (sb) sb.onclick = go('agents', () => openAgents(app, back, me));
  const cb = $('#a-collect'); if (cb) cb.onclick = go('collect', () => openCollections(app, back, me));
  const tb = $('#a-tasks'); if (tb) tb.onclick = go('tasks', () => openTasks(app, back, me));
  const hb = $('#a-photo'); if (hb) hb.onclick = go('photos', () => openPhotos(app, back, me));
  const ab = $('#a-ba'); if (ab) ab.onclick = go('ba', () => openBA(app, back, me));
  const kb = $('#a-hc'); if (kb) kb.onclick = go('health', () => openHealth(app, back, me));
  const ub = $('#a-cust'); if (ub) ub.onclick = go('customer', () => openCustomer(app, back, me));
  const vb = $('#a-vend'); if (vb) vb.onclick = go('vendor', () => openVendor(app, back, me));
  const lsb = $('#a-sales'); if (lsb) lsb.onclick = go('sales', () => openSales(app, back, me));
  const acb = $('#a-acc'); if (acb) acb.onclick = go('accounts', () => openAccounts(app, back, me));
  const pcb = $('#a-parcels'); if (pcb) pcb.onclick = go('parcels', () => openParcels(app, back, me));
  const rb = $('#a-pre'); if (rb) rb.onclick = go('preorders', () => openPreorders(app, back, me));
  const nb = $('#a-prodnew'); if (nb) nb.onclick = () => (setTitle('Production'), openProductionNew(app, me, back, () => { signOut(); LS.set('ruh.me', ''); showSignIn(); }));
  $('#out').onclick = () => { signOut(); LS.set('ruh.me', ''); LS.get('ruh.device') === 'team' ? showTiles() : showSignIn(); };   // set before an app opens itself below (a refresh on #po opened PO first and this line then failed)
  const want = location.hash.startsWith('#production-new') ? nb : { '#production': pb, '#po': ob, '#pricelist': lb, '#problems': qb, '#links': mb, '#agent': gb, '#agents': sb, '#collect': cb, '#preorders': rb, '#tasks': tb, '#photos': hb, '#ba': ab, '#health': kb, '#customer': ub, '#vendor': vb, '#sales': lsb, '#accounts': acb, '#parcels': pcb }[location.hash];
  if (want) want.click();
  else if (me.apps && Object.keys(me.apps).length === 1 && !sessionStorage.getItem('ruh.homeSeen')) {   // one app only → straight into it (Master Links rule)
    sessionStorage.setItem('ruh.homeSeen', '1');
    const only = { Agent: gb, Production: pb, 'Purchase Order': ob, 'Price List': lb, Tasks: tb, 'Photo Upload': hb, 'Business Analysis': ab, 'Customer App': ub, Sales: lsb, Accounts: acb, Parcels: pcb }[Object.keys(me.apps)[0]]; if (only) only.click(); }
  else if (me.team && me.apps && me.apps.Production && LS.get('ruh.device') === 'team' && pb) pb.click();   // team phone goes straight to Production
}
// REAL MODE switch per app (C1 cutover): read from the server on open and every 30 s; redraw the bar only if it changed
async function liveSync() { try { const m = await rpc('ruh_live'); if (m && typeof m === 'object') { const j = JSON.stringify(m);
  if (j !== LS.get('ruh.live')) { LS.set('ruh.live', j); shell(); } } } catch { } }
setInterval(() => { if (signedIn()) liveSync(); }, 30000);
async function home() {
  liveSync();
  const saved = JSON.parse(LS.get('ruh.me') || 'null');
  if (saved) drawHome(saved);
  try {
    const me = await rpc('ruh_me');
    if (!me) { signOut(); return showSignIn(t('e_nouser')); }
    // go-live switches: an app that changed PRACTICE <-> LIVE reloads once so every screen uses the new mode
    rpc('ruh_app_live').then((lv) => { if (!lv || typeof lv !== 'object') return; const was = LS.get('ruh.master') || '{}', now = JSON.stringify(lv);
      LS.set('ruh.master', now); if (was !== now && was !== '{}') location.reload(); shell(); }).catch(() => {});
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
addEventListener('popstate', () => { const me = JSON.parse(LS.get('ruh.me') || 'null'); if (me && !location.hash && !app.querySelector('[data-home]')) drawHome(me); });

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
