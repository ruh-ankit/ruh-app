// RUH SHELL — clean screens (common points §5, 30 Nov 2026 13:00). Every app draws its summary cards, "⋯" menus,
// list cards and header with these, so one change here changes every app. Look only: no data, no logic.
//   stats([{ label, q: { PCS: 360, MTR: 32872 } | 12, tone, hideZero }])  → one row of small equal cards
//   menu('po:SH/512', [{ label, attr: 'data-doc="…"', bad }])                → "⋯" with everything except the main button
//   listCard({ title, sub, status, tone, main, menu, extra, attr })          → line 1 + line 2
//   topBar({ title, n, me, live, test })                                     → logo + app name + Live dot + bell + name menu
import { installSelectSearch } from './select_search.js';
import { esc } from './core.js';
import { fmtNum, unitText, fmtName, fmtClock } from './format.js';
import { lang, setLang } from './words.js';
import { icon } from './dash.js';
import { RUN_MODE, isLive, appKey } from './config.js';
import { signOut } from './auth.js';

/** { PCS: 360, MTR: 32872 } → big "360 pcs" + small "+ 32,872 mtr" (pcs first, then the biggest); a plain number stays one number */
export function qtyBlock(q) {
  if (typeof q === 'number' || typeof q === 'string') return { big: `${esc(typeof q === 'number' ? fmtNum(q) : q)}`, more: '', key: String(q) };
  const o = {}; Object.entries(q || {}).forEach(([u, v]) => { const k = unitText(u), n = Number(v) || 0; if (n) o[k] = (o[k] || 0) + n; });
  const ks = Object.keys(o).sort((a, b) => (a === 'pcs' ? -1 : b === 'pcs' ? 1 : a === 'others' ? 1 : b === 'others' ? -1 : o[b] - o[a]));
  if (!ks.length) return { big: '–', more: '', key: '0' };
  const [f, ...r] = ks;
  return { big: `${fmtNum(o[f])} <small>${esc(f)}</small>`, more: r.map((k) => `+ ${fmtNum(o[k])} ${esc(k)}`).join(' · '), key: ks.map((k) => k + o[k]).join('|') };
}
const isZero = (q) => (typeof q === 'number' ? !q : !Object.values(q || {}).some((v) => Number(v)));
/** one row of small equal cards; never stacks numbers, hides "hideZero" cards at 0 and never repeats the same figure twice */
export function stats(items, cls = '') {
  const seen = new Set();
  const html = items.filter(Boolean).filter((x) => !(x.hideZero && isZero(x.q))).map((x) => {
    const b = qtyBlock(x.q), k = b.key + '|' + (x.kind || '');
    if (x.dedupe !== false && !isZero(x.q) && typeof x.q === 'object' && seen.has(k)) return '';
    seen.add(k);
    return `<${x.go ? `button data-go="${esc(x.go)}"` : 'div'} class="stat ${x.tone || ''}"><span>${esc(x.label)}</span><b>${b.big}</b>${b.more ? `<i>${b.more}</i>` : ''}</${x.go ? 'button' : 'div'}>`;
  }).join('');
  return `<div class="stats ${cls}">${html}</div>`;
}
/** "⋯" menu: items = [{ label, attr, bad }] (attr keeps the app's own data-* so its click handlers still work) */
export const menu = (key, items, label = '⋯') => { const l = items.filter(Boolean); if (!l.length) return '';
  return `<details class="rmenu" data-m="${esc(key)}"><summary aria-label="More">${label}</summary><div>${l.map((x) => x.html
    || `<button ${x.attr || ''}${x.bad ? ' class="bad"' : ''}>${esc(x.label)}</button>`).join('')}</div></details>`; };
/** a status as a small chip; tone = red | green | amber */
export const statusChip = (txt, tone = '') => `<span class="st ${tone}">${esc(txt)}</span>`;
/** list card: line 1 = title (number · name) + status + main button + ⋯; line 2 = small grey details; extra = flags / opened lines */
export const listCard = (o) => `<div class="lc"${o.attr || ''}><div class="lc-1">${o.title}${o.status || ''}${o.main || ''}${o.menu || ''}</div>
  ${o.sub ? `<div class="lc-2">${o.sub}</div>` : ''}${o.extra || ''}</div>`;
/** "a · b · c" from the parts that are not empty */
export const dots = (...p) => p.filter((x) => x !== '' && x != null && x !== false).join(' · ');

let openKey = '';
/** close other "⋯" menus when one opens, close on a tap outside, language buttons in the name menu, Cancel always asks */
export function wireMenus(root, redraw) {
  root.querySelectorAll('details.rmenu').forEach((d) => {
    const place = () => { const box = d.querySelector(':scope > div'); if (!box || !d.open) return; d.classList.remove('up', 'lft');
      if (box.getBoundingClientRect().left < 8) d.classList.add('lft');   // a ⋯ near the left edge (6 Dec): the list opens to the right, never off the screen
      const r = box.getBoundingClientRect(), room = innerHeight - (document.querySelector('.rh-nav') && innerWidth < 900 ? 80 : 8); if (r.bottom > room && r.height < d.getBoundingClientRect().top - 60) d.classList.add('up'); };
    if (d.dataset.m === openKey) { d.open = true; place(); }
    d.ontoggle = () => { place(); if (d.open) { openKey = d.dataset.m; root.querySelectorAll('details.rmenu[open]').forEach((x) => { if (x !== d) x.open = false; }); } else if (openKey === d.dataset.m) openKey = ''; };
    d.querySelectorAll('div > button').forEach((b) => b.addEventListener('click', () => { openKey = ''; d.open = false; }));
  });
  try { const vs = root.querySelectorAll('[data-ver]'); if (vs.length && typeof caches !== 'undefined') caches.keys().then((ks) => { const k = ks.filter((x) => /^ruh-app-v\d+$/.test(x)).sort((x, y) => Number(y.slice(9)) - Number(x.slice(9)))[0]; const w = ({ hi: 'वर्ज़न', bn: 'ভার্সন' })[lang()] || 'Version'; vs.forEach((v) => { v.textContent = k ? `${w} ${k.slice(9)}` : ''; }); }).catch(() => {}); } catch { }
  root.querySelectorAll('[data-rlang]').forEach((b) => b.onclick = () => { setLang(b.dataset.rlang); try { localStorage.setItem('ruh.lang', b.dataset.rlang); } catch { }
    openKey = ''; redraw && redraw(); });
  if (typeof document !== 'undefined' && !document.__rmenu) {
    document.__rmenu = 1;
    document.addEventListener('click', (e) => { if (!e.target.closest || e.target.closest('details.rmenu')) return;
      document.querySelectorAll('details.rmenu[open]').forEach((x) => { x.open = false; }); openKey = ''; });
  }
}
const W = { en: { live: 'Live', off: 'Offline', practice: 'Practice', report: 'Report a problem', apps: 'All apps', bell: 'Waiting for you', how: 'How to do this', out: 'Log out', back: 'Back', nonet: 'No internet' }, hi: { live: 'लाइव', off: 'ऑफ़लाइन', practice: 'अभ्यास', report: 'समस्या बताएँ', apps: 'सभी ऐप', bell: 'आपके लिए बाकी', how: 'कैसे करें', out: 'लॉग आउट', back: 'वापस', nonet: 'इंटरनेट नहीं है' },
  bn: { live: 'লাইভ', off: 'অফলাইন', practice: 'অনুশীলন', report: 'সমস্যা জানান', apps: 'সব অ্যাপ', bell: 'আপনার জন্য বাকি', how: 'কীভাবে করবেন', out: 'লগ আউট', back: 'ফিরে যান', nonet: 'ইন্টারনেট নেই' } };
const w = (k) => (W[lang()] || W.en)[k];
/** ONE header for every app and Home (lead 03:40): logo + app name (both go Home) | bell | avatar menu.
 *  Menu: name, All apps (homeId — the app's own way back), Report a problem, o.more items, languages. A small "Practice" chip under
 *  the name only while the app is in practice; "Offline" the same way when there is no connection. No "?" and no Live pill. */
// one shared bell (coordinator 05:22; L1 08:40: staff too, also where the app passed bell: ''): every staff app header shows Home's Approvals count; tap opens Master Links → Approvals
const gbellN = () => { try { return Number((JSON.parse(localStorage.getItem('ruh.home.sum') || '{}') || {}).wait) || 0; } catch { return 0; } };
const gbellOk = () => { try { const m = JSON.parse(localStorage.getItem('ruh.me') || 'null'); return !!(m && m.apps && Object.keys(m.apps).length); } catch { return false; } };   // staff only (never customers / vendors / agents)
const meLS = () => { try { return JSON.parse(localStorage.getItem('ruh.me') || 'null') || {}; } catch { return {}; } };
const iniOf = (n) => String(n || 'R').trim().split(/\s+/).map((x) => x[0] || '').slice(0, 2).join('').toUpperCase() || 'R';
const who2 = () => { const u = meLS().username; return u ? `<small>${esc(u)}</small>` : ''; };   // login name in the profile card
const OUT_IC = '<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l5-5-5-5"/><path d="M15 12H4"/></svg>';
const pill = (name) => `<span class="rh-pill"><span class="rh-me" style="display:grid;place-items:center">${esc(iniOf(name))}</span><b>${esc(String(name || '').trim().split(/\s+/)[0] || '')}</b><i aria-hidden="true">▾</i></span>`;
/** THE COMMON TOP BAR — one piece for every screen of every app (Ankit 1 Jan 2027, approved mock). A screen never draws a header of
 *  its own; it only says what is its own: title (or titleHtml), its menu items (more), its bell, and — an inner screen — its own Back
 *  (back = that button's attributes, so the screen's handler keeps working) and tools for the light band.
 *  Maroon band: logo (first page with all apps) · screen name · bell · profile button (card: name, level, login name, All apps, the
 *  screen's items, Report a problem, Log out, languages, version) · Log out. Light band: date + time + refresh · tools · Back under Log out. */
export const topBar = (o) => { const inner = !!o.back, hid = esc(o.homeId || 'oh'), practice = o.practice ?? (RUN_MODE === 'test' && !isLive());
  const me = inner ? meLS() : { name: o.me, level: o.level }, homeAttr = inner ? 'data-rhome' : `data-gohome="${hid}"`, first = hid === 'hm-top' && !inner;
  o = inner || !gbellOk() || (o.bell !== undefined && ['vendor', 'customer', 'agent', 'links'].includes(appKey())) ? o : { ...o, bell: 'data-gbell="1"', n: gbellN() };
  const items = inner ? [{ label: w('apps'), attr: 'data-rhome' }, { label: w('out'), attr: 'data-rlogout' }]
    : [{ label: w('apps'), attr: `id="${hid}"` }, ...(o.more || []), { label: w('report'), attr: 'data-report' }, !(o.more || []).some((x) => x && /id="out"/.test(x.attr || '')) && { label: w('out'), attr: 'data-rlogout' },
      { html: `<span class="rh-langs">${[['en', 'English'], ['hi', 'हिंदी'], ['bn', 'বাংলা']].map(([k, n]) => `<button class="chip${lang() === k ? ' on' : ''}" data-rlang="${k}">${n}</button>`).join('')}</span>` }];
  return `<header class="top rh-top"><div class="rh-strip nonet" data-rnonet${typeof navigator !== 'undefined' && navigator.onLine === false ? '' : ' hidden'}>${w('nonet')}</div>
  <div class="rh-a"><button class="rh-home" ${homeAttr} aria-label="${w('apps')}" title="${w('apps')}"><img src="./ruh-logo.png" alt="Ruh"></button>
  <span class="rh-name"${inner ? '' : ` data-gohome="${hid}"`}><span class="ttl rh-ttl">${o.titleHtml || esc(o.title)}</span></span>
  <span class="rh-right">${o.bell ? `<button class="rh-bell" ${o.bell} title="${w('bell')}" aria-label="${w('bell')}">${icon('bell', 20)}${o.n ? `<i>${o.n > 99 ? '99+' : o.n}</i>` : ''}</button>` : ''}
  ${menu('rh-me', [{ html: `<span class="rh-who"><b>${esc(me.name || '')}</b>${me.level ? `<small>${esc(me.level)}</small>` : ''}${who2()}</span>` }, ...items,
    // which version this phone is running, so anyone can check that an update has reached them (Ankit 5 Dec: "I see no changes")
    { html: `<span class="muted" data-ver style="font-size:12px;min-height:28px"></span>` }], pill(me.name))}<button class="rh-out" data-rlogout title="${w('out')}">${OUT_IC}<span>${w('out')}</span></button></span></div>
  <div class="rh-b"><button class="rh-clock" data-rclock data-st="${clockState()}" aria-label="refresh"><i class="rh-dot"></i><span class="rh-ct">${fmtClock(lang())}</span></button><button class="rh-rf" data-rrefresh title="${RFW()[0]}" aria-label="${RFW()[0]}">↻</button>${o.live === false ? `<small class="rh-chip off">${w('off')}</small>` : practice && !inner ? `<small class="rh-chip">${w('practice')}</small>` : inner && o.practice === true ? `<small class="rh-chip" data-rpractice style="color:var(--red);background:var(--red-soft);font-weight:700">TEST · ${w('practice')}</small>` : ''}<span class="rh-tools">${o.tools || ''}</span>${inner ? `<button class="rh-bk" ${o.back}>‹ ${o.backLabel || w('back')}</button>` : first ? '' : `<button class="rh-bk" data-rprev>‹ ${w('back')}</button>`}</div></header>`; };
// Log out from any screen, and the logo of an inner screen (back.js asks the save question first when an entry is open)
const baseHome = () => { const m = /^\/(c|a|v)(\/|$)/.exec(location.pathname); return m ? `/${m[1]}/` : '/'; };
if (typeof document !== 'undefined' && !window.__ruhBar) { window.__ruhBar = 1;
  const logOut = () => { signOut();
    try { for (const s of [localStorage, sessionStorage]) Object.keys(s).filter((k) => /^ruh\./.test(k) && !/^ruh\.(lang|session|device)$/.test(k)).forEach((k) => s.removeItem(k)); } catch { /* private mode */ }
    location.assign(baseHome()); };
  document.addEventListener('click', (e) => { const t = e.target.closest ? e.target : null; if (!t) return;
    const out = t.closest('[data-rlogout]'), hm = t.closest('[data-rhome]'); if (!out && !hm) return; e.preventDefault();
    const go = out ? logOut : () => location.assign(baseHome());
    // an inner screen with its own Back: leave it through that Back first, so its own "not saved" question is asked; carry on only once the screen has closed
    const hd = t.closest('header.rh-top'), own = e.isTrusted && hd ? hd.querySelector('.rh-bk:not([data-rprev])') : null;
    if (!own) return go();
    const mark = 'rleave' + Date.now(); own.dataset.rleave = mark; own.click(); let n = 0;
    const t0 = setInterval(() => { if (!document.querySelector(`[data-rleave="${mark}"]`)) { clearInterval(t0); go(); }
      else if (!document.querySelector('.rh-sheet, dialog[open]') && ++n > 4) { clearInterval(t0); delete own.dataset.rleave; } else if (document.querySelector('.rh-sheet, dialog[open]')) n = 0; }, 200); });
  const net = () => document.querySelectorAll('[data-rnonet]').forEach((x) => { x.hidden = navigator.onLine !== false; });
  addEventListener('online', net); addEventListener('offline', net); }

// Refresh button on every app's top bar (Ankit 5 Dec 15:41): one tap picks up a new version of the app if there is one, then opens the
// page again so every list comes fresh from the server. If something is being typed it asks first, so no entry is lost by mistake.
const RFW = () => ({ en: ['Refresh', 'Refreshing…', 'Refresh now? What you typed here will be lost.', 'Refresh', 'Stay'], hi: ['रिफ़्रेश', 'रिफ़्रेश हो रहा है…', 'अभी रिफ़्रेश करें? यहाँ लिखा हुआ हट जाएगा।', 'रिफ़्रेश', 'रुकें'],
  bn: ['রিফ্রেশ', 'রিফ্রেশ হচ্ছে…', 'এখন রিফ্রেশ করবেন? এখানে লেখা মুছে যাবে।', 'রিফ্রেশ', 'থাকুন'] }[lang()] || ['Refresh', 'Refreshing…', 'Refresh now? What you typed here will be lost.', 'Refresh', 'Stay']);
const typing = () => [...document.querySelectorAll('input:not([type=search]):not([type=checkbox]):not([type=radio]):not([type=hidden]),textarea')].some((i) => i.offsetParent && String(i.value || '') !== String(i.defaultValue || ''));
const askRefresh = (R) => new Promise((res) => { const el = document.createElement('div'); el.className = 'rh-sheet'; el.dataset.rfask = '1';
  el.innerHTML = `<div class="card"><p>${esc(R[2])}</p><div class="row2"><button class="big" data-n>${esc(R[4])}</button><button class="big btn-main" data-y>${esc(R[3])}</button></div></div>`;
  document.body.appendChild(el); el.onclick = (e) => { const b = e.target.closest('button'); if (!b && e.target !== el) return; el.remove(); res(!!(b && b.hasAttribute('data-y'))); }; });
export async function refreshAll(btn) {
  const R = RFW(); if (window.__ruhRefreshing) return; if (typing() && !(await askRefresh(R))) return;
  window.__ruhRefreshing = 1; if (btn) { btn.disabled = true; btn.classList.add('spin'); btn.title = R[1]; }
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  try { const reg = 'serviceWorker' in navigator ? await navigator.serviceWorker.getRegistration() : null;
    if (reg) { await Promise.race([reg.update(), wait(5000)]); const nw = reg.installing || reg.waiting;   // a new version: wait until it has taken over, so the reload opens the new one
      if (nw) await Promise.race([new Promise((r) => { nw.addEventListener('statechange', () => { if (nw.state === 'activated' || nw.state === 'redundant') r(); }); }), wait(12000)]); } } catch { /* offline: just reload */ }
  location.reload();
}
if (typeof document !== 'undefined' && !window.__ruhRf) { window.__ruhRf = 1;
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-rrefresh]'); if (!b) return; e.preventDefault(); e.stopPropagation(); refreshAll(b); }, true); }

/** names in normal case in every pick list (rule 1): an <option> with its own value shows "Test Karigar" for "TEST KARIGAR" and
 *  "mtr" for "MTR"; the value that is saved never changes. Installed once for the whole app (main.js). */
const UNITS = /^(PCS|PC|MTR|MTRS|METER|SET|SETS|KG|KGS|GM|ROLL|ROLLS|PAIR|PAIRS|YDS|NOS|NO UOM)$/;
export function tidyOptions(root) {
  installSelectSearch();   // every drop-down can be scrolled or searched (Ankit 11 Dec 2026)
  const fix = (o) => { if (!o.hasAttribute('value') || o.dataset.t) return; const t = o.textContent; if (!/[A-Z]{2}/.test(t) || /[a-z]/.test(t)) return;
    o.dataset.t = '1'; o.textContent = UNITS.test(t.trim()) ? unitText(t) : fmtName(t); };
  const run = () => root.querySelectorAll('option').forEach(fix);
  run(); if (typeof MutationObserver !== 'undefined') new MutationObserver(run).observe(root, { childList: true, subtree: true });
}

/** names in normal case for every text on screen (rule 1, safety net for data text like "Cancel 20 LACE" or "STITCH"):
 *  an ALL-CAPS word of 3+ letters becomes "Lace"; codes stay (TEST-SH/512, GRN, BKC, 2XL, words next to - / or digits).
 *  Only what is shown changes; inputs, saved data and printed papers keep their own text. Installed once (main.js). */
const KEEPW = new Set(['TEST', 'GRN', 'GST', 'GSTIN', 'HSN', 'LLP', 'PDF', 'CSV', 'BKC', 'SKC', 'RUH', 'QC', 'MIS', 'SMS', 'UPI', 'NEFT', 'RTGS', 'IFSC', 'PAN', 'MRP', 'SKU', 'FBSD', 'BNS', 'XXL', 'OG']);
const WORD = /(^|[\s(,·:–—])([A-Z]{3,}(?:'S)?)(?=$|[\s),.·:;!?–—])/g;
export function tidyCapsText(t) {
  if (!/[A-Z]{3}/.test(t)) return t;
  return t.replace(WORD, (m, pre, w) => (KEEPW.has(w) ? m : pre + w.charAt(0) + w.slice(1).toLowerCase()));
}
export function tidyCaps(root) {
  const skip = (n) => { const p = n.parentElement; return !p || p.closest('input,textarea,select,option,script,style,[contenteditable],.po-doc,.paper,.slip,code,.keepcase'); };
  const fix = (n) => { if (n.nodeType !== 3 || skip(n)) return; const v = tidyCapsText(n.nodeValue); if (v !== n.nodeValue) n.nodeValue = v; };
  const walk = (el) => { if (el.nodeType === 3) return fix(el); const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) fix(n); };
  walk(root);
  if (typeof MutationObserver !== 'undefined') new MutationObserver((ms) => ms.forEach((m) => { if (m.type === 'characterData') fix(m.target); else m.addedNodes.forEach(walk); }))
    .observe(root, { childList: true, subtree: true, characterData: true });
}

/** fewer words (common points §5, 30 Nov 2026 15:35): help and explanations live ONLY behind "? How to do this" — closed until
 *  tapped, so screens show just headings, numbers and buttons. text = one or more short lines (already escaped by the caller). */
export const howTo = (...lines) => { const l = lines.filter(Boolean); return l.length ? `<details class="howto noprint"><summary>? ${w('how')}</summary><div class="help">${l.join('<br>')}</div></details>` : ''; };

// one listener for every app header: [data-gohome] presses that app's own "All apps" item (main.js draws Home)
try { document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-gohome]'); if (!b) return;
  const h = document.getElementById(b.dataset.gohome); if (h && h !== b) { e.preventDefault(); h.click(); } }); } catch { }
// Date + time + status at the top right of every screen (Ankit 1 Dec 16:16). Green 'Live' = the last server check worked in the last
// 60 s; amber 'Idle' = tab hidden or the last check is older; red 'Offline' = no network. Tap = refresh now. Updates every 15 s.
const STW = { en: { live: 'Live', idle: 'Idle', off: 'Offline' }, hi: { live: 'चालू', idle: 'रुका', off: 'नेट नहीं' }, bn: { live: 'চালু', idle: 'থেমে', off: 'নেট নেই' } };
export function markServerOk() { try { window.__ruhLastOk = Date.now(); } catch { } }
function clockState() {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return 'off';
  const ok = (typeof window !== 'undefined' && window.__ruhLastOk) || 0;
  return document.visibilityState === 'visible' && Date.now() - ok < 60000 ? 'live' : 'idle';
}
function paintClocks() {
  const st = clockState(), word = (STW[lang()] || STW.en)[st];
  document.querySelectorAll('[data-rclock]').forEach((b) => { b.dataset.st = st; b.title = word;
    const ct = b.querySelector('.rh-ct'); if (ct) ct.innerHTML = fmtClock(lang()); });
}
if (typeof document !== 'undefined' && !window.__ruhClock) { window.__ruhClock = 1;
  setInterval(paintClocks, 15000); addEventListener('online', paintClocks); addEventListener('offline', paintClocks);
  document.addEventListener('visibilitychange', paintClocks);
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-rclock]'); if (!b) return;
    e.preventDefault(); try { (window.__ruhRefreshNow || (() => {}))(); } catch { } setTimeout(paintClocks, 1500); }, true); }
