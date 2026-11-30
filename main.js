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
import { RUN_MODE, viewReal, isLive, appKey, liveApps, masterMap } from './shared/config.js';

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
// Look (L1, 1 Dec): header = logo left, name + Sign out right; a centred grid of app tiles (line icon + short name),
// 2 per row on a phone, 4–5 on a PC; every app drawn the same way. Two quiet groups: Live (server is master) and
// View only. Things being built or for checking (new Production, Agents, Pre-orders, Problems) show only to the
// Super Admin, under a small "More". Each person sees only the apps they have (same rules as before; button ids unchanged).
const HW = {
  en: { live: 'Live', view: 'View only', more: 'More', links: 'Links', tasks: 'Tasks', acc: 'Accounts', parcels: 'Parcels', photo: 'Photo Upload', ba: 'Business Analysis', sales: 'Sales', cust: 'Customer App', vend: 'Vendor App', hc: 'Health Check', agent: 'My parties', agents: 'Agents', collect: 'Collections', pre: 'Pre-orders', probs: 'Problems', prodnew: 'Production (new)' },
  hi: { live: 'लाइव', view: 'सिर्फ़ देखने के लिए', more: 'और', links: 'लिंक', tasks: 'काम', acc: 'अकाउंट्स', parcels: 'पार्सल', photo: 'फोटो अपलोड', ba: 'बिज़नेस एनालिसिस', sales: 'सेल्स', cust: 'कस्टमर ऐप', vend: 'वेंडर ऐप', hc: 'हेल्थ चेक', agent: 'मेरी पार्टियाँ', agents: 'एजेंट', collect: 'वसूली', pre: 'प्री-ऑर्डर', probs: 'समस्याएँ', prodnew: 'प्रोडक्शन (नया)' },
  bn: { live: 'লাইভ', view: 'শুধু দেখার জন্য', more: 'আরও', links: 'লিংক', tasks: 'কাজ', acc: 'অ্যাকাউন্টস', parcels: 'পার্সেল', photo: 'ছবি আপলোড', ba: 'ব্যবসা বিশ্লেষণ', sales: 'সেলস', cust: 'কাস্টমার অ্যাপ', vend: 'ভেন্ডর অ্যাপ', hc: 'হেলথ চেক', agent: 'আমার পার্টি', agents: 'এজেন্ট', collect: 'আদায়', pre: 'প্রি-অর্ডার', probs: 'সমস্যা', prodnew: 'প্রোডাকশন (নতুন)' },
};
const hw = (k) => (HW[lang()] || HW.en)[k] || HW.en[k];
const LEVEL_W = { hi: { Staff: 'स्टाफ', Employee: 'कर्मचारी', Manager: 'मैनेजर', Admin: 'एडमिन', 'Super Admin': 'सुपर एडमिन', Viewer: 'देखने वाला', 'Dept Head': 'विभाग प्रमुख' }, bn: { Staff: 'স্টাফ', Employee: 'কর্মী', Manager: 'ম্যানেজার', Admin: 'অ্যাডমিন', 'Super Admin': 'সুপার অ্যাডমিন', Viewer: 'দর্শক', 'Dept Head': 'বিভাগ প্রধান' } };
const IC = {   // 24 px line icons, stroke only (Ruh style)
  prod: 'M6 9a3 3 0 1 0 0-.01M6 21a3 3 0 1 0 0-.01M8.5 7.5L20 18M8.5 16.5L20 6', po: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4',
  acc: 'M6 4h12M6 9h12M6 4c6 0 8 2 8 5s-2 5-8 5l8 6', photo: 'M4 8h4l2-3h4l2 3h4v11H4zM12 17a3.5 3.5 0 1 0 0-.01',
  pl: 'M3 12V4h8l10 10-8 8zM7.5 8.5h.01', tasks: 'M9 6h11M9 12h11M9 18h11M4 6l1 1 2-2M4 12l1 1 2-2M4 18l1 1 2-2',
  parcels: 'M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8', sales: 'M5 4h4l2 5-3 2a11 11 0 0 0 5 5l2-3 5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2',
  collect: 'M3 7h18v12H3zM3 11h18M7 15h3', cust: 'M4 9l1-5h14l1 5M4 9v11h16V9M4 9h16M9 20v-6h6v6', vend: 'M3 6h11v9H3zM14 9h4l3 3v3h-7M7 18a1.5 1.5 0 1 0 0-.01M17 18a1.5 1.5 0 1 0 0-.01',
  ba: 'M4 20V10M10 20V4M16 20v-7M22 20H2', links: 'M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  hc: 'M3 12h4l2-5 4 10 2-5h6', agent: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  agents: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21c.8-3.5 3.5-5.5 7-5.5s6.2 2 7 5.5M16 3.5a4 4 0 0 1 0 7.5M18 15.5c2 .7 3.4 2.6 4 5.5',
  pre: 'M12 7v5l3 2M12 21a9 9 0 1 1 0-18 9 9 0 0 1 0 18z', probs: 'M5 21V4m0 0h11l-2 4 2 4H5', prodnew: 'M12 5v14M5 12h14',
};
const svg = (k) => `<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${IC[k]}"/></svg>`;
const LIVE_NOW = ['Production', 'Purchase Order', 'Accounts', 'Photo Upload'];   // until the server's own list (ruh_app_live) has been read once
function homeTiles(me) {
  const A = me.apps || {}, sa = isSuper(), mm = masterMap(), known = Object.keys(mm).length > 0;
  const isLiveName = (n) => (known ? !!mm[n] : LIVE_NOW.includes(n));
  // [id, icon, name, Master Links app name (decides Live / View only), shown to this person?]
  const apps = [
    ['a-prod', 'prod', t('app_production'), 'Production', !!A.Production],
    ['a-po', 'po', t('app_po'), 'Purchase Order', !!A['Purchase Order']],
    ['a-acc', 'acc', hw('acc'), 'Accounts', !!A.Accounts],
    ['a-photo', 'photo', hw('photo'), 'Photo Upload', !!A['Photo Upload']],
    ['a-pl', 'pl', t('app_pl'), 'Price List', !!A['Price List']],
    ['a-tasks', 'tasks', hw('tasks'), 'Tasks', !!A.Tasks],
    ['a-parcels', 'parcels', hw('parcels'), 'Parcels', !!A.Parcels],
    ['a-sales', 'sales', hw('sales'), 'Sales', !!A.Sales],
    ['a-collect', 'collect', hw('collect'), 'Collections', sa || !!(A.Sales || A.Accounts)],
    ['a-cust', 'cust', hw('cust'), 'Customer App', !!A['Customer App']],
    ['a-vend', 'vend', hw('vend'), 'Vendor App', sa || !!A['Vendor App']],
    ['a-agent', 'agent', hw('agent'), 'Agent', !!A.Agent],
    ['a-ba', 'ba', hw('ba'), 'Business Analysis', !!A['Business Analysis']],
    ['a-hc', 'hc', hw('hc'), 'Health Check', sa],
    ['a-ml', 'links', hw('links'), 'Master Links', true],
  ].filter((x) => x[4]);
  // being built / for checking: Super Admin only, under "More"
  const more = sa ? [
    A.Production === 'Super Admin' ? ['a-prodnew', 'prodnew', hw('prodnew')] : null,
    ['a-agents', 'agents', hw('agents')], ['a-pre', 'pre', hw('pre')], ['a-probs', 'probs', hw('probs')],
  ].filter(Boolean) : [];
  const tile = ([id, ic, name]) => `<button id="${id}" class="hm-tile"><span class="hm-ic">${svg(ic)}</span><span class="hm-nm"${id === 'a-probs' ? ' data-pn' : ''}>${esc(name)}</span></button>`;
  const group = (label, list) => list.length ? `<section class="hm-grp"><h2 class="hm-lbl">${esc(label)}</h2><div class="hm-grid">${list.map(tile).join('')}</div></section>` : '';
  const live = apps.filter((x) => isLiveName(x[3])), view = apps.filter((x) => !isLiveName(x[3]));
  const only = apps.length === 1;   // only Links: nothing of their own yet
  return group(hw('live'), live) + group(hw('view'), view) + (only ? `<p class="hm-none">${esc(t('notYet'))}</p>` : '')
    + (more.length ? `<details class="hm-more"><summary>${esc(hw('more'))}</summary><div class="hm-grid">${more.map(tile).join('')}</div></details>` : '');
}
function drawHome(me) {
  setTitle();
  const lv = (LEVEL_W[lang()] || {})[me.level] || me.level || '';
  app.innerHTML = `<header class="top hm-top">${logo(32)}
      <span class="rh-right"><span class="hm-who"><b>${esc(me.name || '')}</b>${lv ? `<small>${esc(lv)}</small>` : ''}</span><button id="out" class="hm-out">${esc(t('signOut'))}</button></span></header>
    <main class="hm" data-home>
      <h1 class="hm-hi">${esc(t('hello'))}, ${esc(me.name || '')}</h1>
      ${homeTiles(me)}
    </main>`;
  // The open app is kept in the address (#production / #po / #pricelist): a refresh opens the same app again,
  // and the phone's Back button returns to Home.
  const back = () => { if (location.hash) history.replaceState(null, '', location.pathname + location.search); drawHome(JSON.parse(LS.get('ruh.me') || 'null') || me); };
  const go = (h, f) => () => { if (location.hash !== '#' + h) history.pushState(null, '', '#' + h); loadConfig(h); f(); };
  const pb = $('#a-prod'); if (pb) pb.onclick = go('production', () => openProduction(app, back, me));
  const ob = $('#a-po'); if (ob) ob.onclick = go('po', () => openPO(app, back));
  const lb = $('#a-pl'); if (lb) lb.onclick = go('pricelist', () => openPriceList(app, back));
  const mb = $('#a-ml'); if (mb) mb.onclick = go('links', () => openMasterLinks(app, back));
  const qb = $('#a-probs');
  if (qb) { const pn = hw('probs');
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
      LS.set('ruh.master', now); if (was !== now && was !== '{}') location.reload();
      else if (was !== now && app.querySelector('[data-home]')) drawHome(JSON.parse(LS.get('ruh.me') || 'null') || me);   // first read: put tiles in Live / View only
      shell(); }).catch(() => {});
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
