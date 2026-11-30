// RUH SHELL — clean screens (common points §5, 30 Nov 2026 13:00). Every app draws its summary cards, "⋯" menus,
// list cards and header with these, so one change here changes every app. Look only: no data, no logic.
//   stats([{ label, q: { PCS: 360, MTR: 32872 } | 12, tone, hideZero }])  → one row of small equal cards
//   menu('po:SH/512', [{ label, attr: 'data-doc="…"', bad }])                → "⋯" with everything except the main button
//   listCard({ title, sub, status, tone, main, menu, extra, attr })          → line 1 + line 2
//   topBar({ title, n, me, live, test })                                     → logo + app name + Live dot + bell + name menu
import { esc } from './core.js';
import { fmtNum, unitText, fmtName } from './format.js';
import { lang, setLang } from './words.js';
import { icon } from './dash.js';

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
    if (d.dataset.m === openKey) d.open = true;
    d.ontoggle = () => { if (d.open) { openKey = d.dataset.m; root.querySelectorAll('details.rmenu[open]').forEach((x) => { if (x !== d) x.open = false; }); } else if (openKey === d.dataset.m) openKey = ''; };
    d.querySelectorAll('div > button').forEach((b) => b.addEventListener('click', () => { openKey = ''; d.open = false; }));
  });
  root.querySelectorAll('[data-rlang]').forEach((b) => b.onclick = () => { setLang(b.dataset.rlang); try { localStorage.setItem('ruh.lang', b.dataset.rlang); } catch { }
    openKey = ''; redraw && redraw(); });
  if (typeof document !== 'undefined' && !document.__rmenu) {
    document.__rmenu = 1;
    document.addEventListener('click', (e) => { if (!e.target.closest || e.target.closest('details.rmenu')) return;
      document.querySelectorAll('details.rmenu[open]').forEach((x) => { x.open = false; }); openKey = ''; });
  }
}
const W = { en: { live: 'Live', off: 'Offline', apps: 'All apps', bell: 'Waiting for you', how: 'How to do this' }, hi: { live: 'लाइव', off: 'ऑफ़लाइन', apps: 'सभी ऐप', bell: 'आपके लिए बाकी', how: 'कैसे करें' },
  bn: { live: 'লাইভ', off: 'অফলাইন', apps: 'সব অ্যাপ', bell: 'আপনার জন্য বাকি', how: 'কীভাবে করবেন' } };
const w = (k) => (W[lang()] || W.en)[k];
/** header for every app: logo + app name, then Live dot + bell (n waiting, opens bellAttr) + name menu (All apps, languages).
 *  No "Home" link: Home is in the sidebar / bottom bar. homeId keeps the app's own id for "All apps". */
// L1 (Ankit 02:36): the Ruh logo goes Home, and a small apps-grid button next to the bell opens Home (= the app switcher with every
// app the person has, Master Links included). Both press the app's own "All apps" item, so each app closes itself the usual way.
export const topBar = (o) => `<header class="top"><button class="rh-home" data-gohome="${esc(o.homeId || 'oh')}" aria-label="${w('apps')}" title="${w('apps')}"><img src="./ruh-logo.png" alt="Ruh" style="height:28px"></button><span class="ttl rh-ttl" data-gohome="${esc(o.homeId || 'oh')}">${esc(o.title)}</span>
  <span class="rh-right"><span class="rh-live"><i class="dot${o.live === false ? ' off' : ''}"></i>${w(o.live === false ? 'off' : 'live')}</span>
  <button class="rh-grid" data-gohome="${esc(o.homeId || 'oh')}" title="${w('apps')}" aria-label="${w('apps')}"><svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg></button>
  ${o.bell ? `<button class="rh-bell" ${o.bell} title="${w('bell')}" aria-label="${w('bell')}">${icon('bell', 20)}${o.n ? `<i>${o.n > 99 ? '99+' : o.n}</i>` : ''}</button>` : ''}
  ${menu('rh-me', [{ html: `<span><b>${esc(o.me || '')}</b></span>` }, { label: w('apps'), attr: `id="${esc(o.homeId || 'oh')}"` },
    { html: `<span class="rh-langs">${[['en', 'English'], ['hi', 'हिंदी'], ['bn', 'বাংলা']].map(([k, n]) => `<button class="chip${lang() === k ? ' on' : ''}" data-rlang="${k}">${n}</button>`).join('')}</span>` }],
    `<span class="rh-me" style="display:grid;place-items:center">${esc((o.me || 'R').trim().slice(0, 1).toUpperCase())}</span>`)}</span></header>`;

/** names in normal case in every pick list (rule 1): an <option> with its own value shows "Test Karigar" for "TEST KARIGAR" and
 *  "mtr" for "MTR"; the value that is saved never changes. Installed once for the whole app (main.js). */
const UNITS = /^(PCS|PC|MTR|MTRS|METER|SET|SETS|KG|KGS|GM|ROLL|ROLLS|PAIR|PAIRS|YDS|NOS|NO UOM)$/;
export function tidyOptions(root) {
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
// any other screen header with the Ruh logo (sub-screens with their own header): the logo still goes Home
try { document.addEventListener('click', (e) => { const i = e.target.closest && e.target.closest('header.top > img[alt="Ruh"]'); if (!i || i.closest('[data-home]')) return;
  location.assign(location.pathname); }); } catch { }
