// Ruh shared screen blocks for every fresh app: header with the Ruh logo, tabs (+ More ▾ when there is no room), TEST band,
// own address per screen (refresh and the phone's Back keep the person where they were), pick lists, number boxes,
// a small message, "Sure?" sheet and print / PDF with the logo.
import { shareButtonHtml, shareChooser } from './share.js';
import { esc, $, $$, todayIST } from './core.js';
import { t, lang, setLang, LANGS } from './words.js';
import { fmtDay as dayMonth, fmtTime, fmtName } from './format.js';
import { routeName, routeKey, pathParts } from './config.js';

export const LOGO = './ruh-logo.png';
const phone = () => matchMedia('(max-width: 760px)').matches;

/** Address of a screen: /<app>/<tab>[/<item>] (clean path, no '#'). The app part comes back as its key. */
export const route = () => { const p = pathParts(); return p.length ? [routeKey(p[0]), ...p.slice(1)] : []; };
export function go(app, tab, item, replace) {
  const h = '/' + [routeName(app), tab, item].filter((x) => x !== undefined && x !== '').map(encodeURIComponent).join('/');
  if (location.pathname === h) return;
  replace ? history.replaceState(null, '', h) : history.pushState(null, '', h);
}

/**
 * Draws the frame of an app and returns {view, setLive, draw}.
 * opts: {root, app:'production', title, me, tabs:[{id, label, show?}], tab, onTab(id), onHome(), onSignOut(), test}
 * Phones: at most 4 tabs in the bar (3 under 380 px), the rest under More ▾ (it shows the open tab's name). Same tabs on phone and computer (no duplicates).
 */
export function shell(o) {
  const tabs = o.tabs.filter((x) => x.show !== false);
  const fit = (typeof innerWidth === 'number' && innerWidth < 380) ? 3 : phone() ? 4 : 7;   // 360 px phones: 2 tabs + More (H18)
  const main = tabs.length > fit ? tabs.slice(0, fit - 1) : tabs, extra = tabs.length > fit ? tabs.slice(fit - 1) : [];
  const ini = (o.me && o.me.name ? o.me.name : '?').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();
  o.root.innerHTML = `<header class="rh">
      <button class="rh-logo" data-home aria-label="${esc(t('home'))}"><img src="${LOGO}" alt="Ruh"><span>${esc(o.title)}</span></button>
      <nav class="rh-tabs">${main.map((x) => `<button class="rh-tab${x.id === o.tab ? ' on' : ''}" data-tab="${x.id}">${esc(x.label)}</button>`).join('')}
        ${extra.length ? `<button class="rh-tab${extra.some((x) => x.id === o.tab) ? ' on' : ''}" data-more>${esc((extra.find((x) => x.id === o.tab) || {}).label || t('more'))} ▾</button>` : ''}</nav>
      <span class="rh-when"><b>${esc(dayMonth(todayIST()))}</b><small><i class="dot" data-live></i> <span data-livet>${esc(t('live'))}</span></small></span>
      <button class="rh-rf" data-rrefresh aria-label="Refresh" title="Refresh">↻</button>
      <button class="rh-me" data-me aria-label="${esc(o.me ? o.me.name : '')}">${esc(ini)}</button>
    </header>
    <div class="rh-menu" data-menu hidden></div>
    
    <main class="rh-view" data-view></main>`;
  const menu = $('[data-menu]', o.root);
  const openMenu = (html) => { menu.innerHTML = html; menu.hidden = false; };
  o.root.addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b) { if (!e.target.closest('[data-menu]')) menu.hidden = true; return; }
    if (b.dataset.tab) { menu.hidden = true; o.onTab(b.dataset.tab); return; }
    if (b.hasAttribute('data-home')) { menu.hidden = true; o.onHome(); return; }
    if (b.hasAttribute('data-more')) { menu.hidden ? openMenu(extra.map((x) => `<button class="rh-item${x.id === o.tab ? ' on' : ''}" data-tab="${x.id}">${esc(x.label)}</button>`).join('')) : (menu.hidden = true); return; }
    if (b.hasAttribute('data-me')) {
      menu.hidden ? openMenu(`<div class="rh-who"><b>${esc(o.me && o.me.name)}</b><small>${esc(o.me && o.me.level)}</small></div>
        <div class="rh-langs">${LANGS.map(([k, n]) => `<button class="chip${lang() === k ? ' on' : ''}" data-setlang="${k}">${n}</button>`).join('')}</div>
        <button class="rh-item" data-out>${esc(t('signOut'))}</button>`) : (menu.hidden = true);
      return;
    }
    if (b.dataset.setlang) { setLang(b.dataset.setlang); menu.hidden = true; o.onLang && o.onLang(); return; }
    if (b.hasAttribute('data-out')) { menu.hidden = true; o.onSignOut(); }
  });
  return {
    view: $('[data-view]', o.root),
    setLive(ok) { const d = $('[data-live]', o.root), x = $('[data-livet]', o.root); if (d) d.classList.toggle('off', !ok); if (x) x.textContent = ok ? t('live') : t('offline'); },
  };
}

/** Big-button pick list with search (no typing of names). items: [{value, label, sub?, dot?, badge?, red?}] */
export function pickList(el, items, onPick, { search = items.length > 8, placeholder } = {}) {
  const draw = (q) => {
    const k = (q || '').toLowerCase().trim();
    const list = k ? items.filter((x) => (x.label + ' ' + (x.sub || '')).toLowerCase().includes(k)) : items;
    $('[data-list]', el).innerHTML = list.length ? list.map((x, i) => `<button class="pick${x.red ? ' red' : ''}" data-i="${items.indexOf(x)}">
        ${x.dot ? `<i class="cdot" style="background:${esc(x.dot)}"></i>` : ''}<span><b>${esc(x.label)}</b>${x.sub ? `<small>${esc(x.sub)}</small>` : ''}</span>
        ${x.badge !== undefined ? `<em>${esc(x.badge)}</em>` : ''}</button>`).join('') : `<p class="muted">${esc(t('none'))}</p>`;
  };
  el.innerHTML = `${search ? `<input class="pick-q" type="search" placeholder="${esc(placeholder || t('search'))}">` : ''}<div class="picks" data-list></div>`;
  draw('');
  const q = $('.pick-q', el); if (q) q.oninput = () => draw(q.value);
  el.onclick = (e) => { const b = e.target.closest('[data-i]'); if (b) onPick(items[+b.dataset.i]); };
}

/** Number box: only numbers can be typed (phone shows the number pad). */
export const numBox = (name, value = '', { decimals = true, max } = {}) =>
  `<input class="num" name="${esc(name)}" inputmode="${decimals ? 'decimal' : 'numeric'}" pattern="[0-9.]*" autocomplete="off" value="${esc(value)}"${max !== undefined ? ` data-max="${max}"` : ''}>`;
export function wireNumbers(root) {
  root.addEventListener('input', (e) => {
    const i = e.target; if (!i.classList || !i.classList.contains('num')) return;
    const dec = i.inputMode === 'decimal';
    let v = i.value.replace(dec ? /[^0-9.]/g : /[^0-9]/g, ''); if (dec) v = v.replace(/(\..*)\./g, '$1');
    if (v !== i.value) i.value = v;
  });
}

/** A short message at the bottom for 3 seconds. */
export function toast(msg, bad) {
  let el = $('#rh-toast'); if (!el) { el = document.createElement('div'); el.id = 'rh-toast'; document.body.appendChild(el); }
  el.textContent = msg; el.className = bad ? 'bad on' : 'on'; clearTimeout(el._t); el._t = setTimeout(() => { el.className = ''; }, 3000);
}
/** Back on a half-filled form (common point, 10 Dec): asks once before what was typed is lost. dirty = something was typed. Resolves true = leave. */
export const sureLeave = (dirty) => (dirty ? sure({ hi: 'अभी सेव नहीं हुआ। बिना सेव किए वापस जाएँ?', bn: 'এখনও সেভ হয়নি। সেভ না করে ফিরে যাবেন?' }[lang()] || 'Not saved yet. Go back without saving?') : Promise.resolve(true));
/** "Sure?" sheet with two big buttons. Resolves true / false. */
let sureOpen = false;   // a second tap while a "Sure?" sheet is open is ignored (answers No) — no stacked sheets (T3, 1 Dec)
export function sure(text) {
  if (sureOpen && document.querySelector('.rh-sheet')) return Promise.resolve(false);   // BUG-07: if navigation removed the sheet without a tap, don't stay stuck auto-rejecting every confirm
  sureOpen = true;
  return new Promise((res) => {
    const el = document.createElement('div'); el.className = 'rh-sheet';
    el.innerHTML = `<div class="card"><p>${esc(text || t('sure'))}</p><div class="row2"><button class="big" data-n>${esc(t('no'))}</button><button class="big btn-main" data-y>${esc(t('yes'))}</button></div></div>`;
    document.body.appendChild(el);
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; el.remove(); sureOpen = false; res(b.hasAttribute('data-y')); };
  });
}
/** Column headings every app's paper can use (three languages), so no printed table goes out without headings. */
const PAPER_W = {
  en: { date: 'Date', entry: 'Entry', bill: 'Bill', due: 'Due date', amount: 'Amount', days: 'Days', pcs: 'Pieces', order: 'Order no.', status: 'Status', total: 'Total', design: 'Design' },
  hi: { date: 'तारीख़', entry: 'एंट्री', bill: 'बिल', due: 'देय तारीख़', amount: 'रकम', days: 'दिन', pcs: 'पीस', order: 'ऑर्डर नं.', status: 'स्थिति', total: 'कुल', design: 'डिज़ाइन' },
  bn: { date: 'তারিখ', entry: 'এন্ট্রি', bill: 'বিল', due: 'দেয় তারিখ', amount: 'টাকা', days: 'দিন', pcs: 'পিস', order: 'অর্ডার নং', status: 'অবস্থা', total: 'মোট', design: 'ডিজাইন' },
};
export const paperWord = (k) => (PAPER_W[lang()] || PAPER_W.en)[k] || PAPER_W.en[k] || k;
/** The saved file's name: only letters, digits, spaces and . _ -  (a report gets today's date; a paper with its own name keeps it). */
export function paperFileName(title, fileBase) {
  const clean = (x) => String(x || '').replace(/[·–—|/]/g, ' - ').replace(/&/g, ' and ').replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').replace(/( - )+/g, ' - ').trim();
  if (fileBase) return String(fileBase).replace(/\//g, '-').replace(/[^\p{L}\p{N} ._-]/gu, ' ').replace(/\s+/g, ' ').trim();   // a paper with its own name (job card, slip): slashes become dashes, as before
  const d = new Date(Date.now() + 5.5 * 3600e3), M = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `Ruh ${clean(title)} - ${d.getUTCDate()} ${M[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}
/** Print the open paper from a clean isolated iframe (30 Dec common point: no browser URL/title/date line on ANY document).
 *  Same proven method as the PO print (printPoDoc): a hidden frame with @page margin:0 so Chrome adds no header/footer line,
 *  the page's own styles copied in (with a <base> so ./shared/ruh.css resolves), body padding so nothing clips. The in-paper
 *  stamp (date + who) is shown as the footer instead of a page-margin footer (page margins are what carry Chrome's own line). */
/** ONE print footer for every print in the app (common points 14–17, Ankit 1 Jan 2027): bottom left "Printed by name · date, time",
 *  bottom right corner "Page 1 of 3", on every page, in the page margin; the top boxes are named so the browser adds no title or
 *  web-address line. o: who, stamp (both worked out here when not given), size ('A4'), margin, mid (small text in the middle of the
 *  footer, e.g. the report's name), name (a named page). Returns { ok, page, boxes, who, stamp }: page = the whole @page rule,
 *  boxes = only the footer part (to put inside a page rule of your own). ok is false on a browser that cannot draw the page
 *  margin (Chrome below 131, iPhone) — there, keep the paper's own way. */
export function printFoot(o = {}) {
  let who = o.who; if (who == null) { try { const m = JSON.parse(localStorage.getItem('ruh.me') || 'null'); who = m ? fmtName(m.name || m.username || '') : ''; } catch { who = ''; } }
  const stamp = o.stamp || `${dayMonth(todayIST())} ${todayIST().slice(0, 4)}, ${fmtTime()}`;
  const q = (x) => String(x || '').replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/[\r\n]+/g, ' ');
  const PF = { en: ['Printed by', 'Printed', 'Page', 'of'], hi: ['प्रिंट किया', 'प्रिंट', 'पेज', '/'], bn: ['প্রিন্ট করেছেন', 'প্রিন্ট', 'পাতা', '/'] }[lang()] || ['Printed by', 'Printed', 'Page', 'of'];
  let ok = false; try { const m = /Chrome\/(\d+)/.exec(navigator.userAgent); ok = !!m && Number(m[1]) >= 131 && !/iPhone|iPad/.test(navigator.userAgent); } catch (_) { ok = false; }
  const foot = 'font:8pt Inter,Arial,sans-serif;color:#666';
  const boxes = '@top-left{content:" "}@top-center{content:" "}@top-right{content:" "}'
    + '@bottom-left{content:"' + q(who ? PF[0] + ' ' + who + ' · ' + stamp : PF[1] + ' ' + stamp) + '";' + foot + '}'
    + '@bottom-center{content:"' + (q(o.mid) || ' ') + '";' + foot + '}'
    + '@bottom-right{content:"' + q(PF[2]) + ' " counter(page) " ' + q(PF[3]) + ' " counter(pages);' + foot + '}';
  return { ok, who, stamp, boxes, page: '@page' + (o.name ? ' ' + o.name : '') + '{size:' + (o.size || 'A4') + ';margin:' + (o.margin || '12mm 12mm 15mm 12mm') + ';' + boxes + '}' };
}
/** Print the page that is on screen (a screen with its own print styles) with the one print footer. o as in printFoot. */
export function printPage(o = {}) {
  const pf = printFoot(o);
  let st = document.getElementById('rh-printfoot'); if (!st) { st = document.createElement('style'); st.id = 'rh-printfoot'; document.head.appendChild(st); }
  st.textContent = '@media print{' + pf.page + '}';   // a browser that cannot draw the footer just leaves it out
  window.print();
  return pf;
}
function paperPrint(title, fileBase, stamp, who) {
  const name = paperFileName(title, fileBase);
  const paper = document.querySelector('.rh-paper .paper');
  if (!paper) {   // fallback: no isolated paper on screen — keep the old behaviour so a print never fails outright
    const old = document.title, back = () => { document.title = old; window.removeEventListener('afterprint', back); };
    document.title = name; window.addEventListener('afterprint', back); window.print(); return;
  }
  const topTitle = document.title;   // Chrome names the saved PDF from the TOP page title (not the iframe's)
  // the one print footer (printFoot); a browser that cannot draw it keeps the earlier way: no margin, the "Printed …" line once at the end
  const pf = printFoot({ who, stamp });
  const pageRule = pf.ok
    ? pf.page + '#pw{box-sizing:border-box}.paper-stamp{display:none!important}'
    : '@page{size:A4;margin:0}#pw{box-sizing:border-box;padding:12mm}.paper-stamp{display:block!important;margin-top:10mm;color:#666;font-size:8pt}';
  const base = '<base href="' + String(document.baseURI).replace(/"/g, '&quot;') + '">';   // so ./shared/ruh.css and relative images resolve in the frame
  const headCss = Array.from(document.querySelectorAll('style, link[rel="stylesheet"]')).map((n) => n.outerHTML).join('');
  const fr = document.createElement('iframe');
  fr.setAttribute('aria-hidden', 'true');
  fr.style.cssText = 'position:fixed;right:0;bottom:0;width:210mm;height:10mm;border:0;visibility:hidden';
  document.body.appendChild(fr);
  const idoc = fr.contentDocument; idoc.open();
  idoc.write('<!doctype html><html><head><meta charset="utf-8"><title>' + String(name).replace(/[<>&]/g, '') + '</title>' + base + headCss +
    '<style>html,body{margin:0;background:#fff}' + pageRule + '.noprint{display:none!important}</style></head><body><div id="pw">' +
    paper.outerHTML + '</div></body></html>');
  idoc.close();
  let fired = false;
  const go = () => {
    if (fired) return; fired = true;
    try { document.title = name; } catch (_) {}
    try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (_) {}
    setTimeout(() => { try { fr.remove(); } catch (_) {} try { document.title = topTitle; } catch (_) {} }, 1500);
  };
  const imgs = Array.from(idoc.images || []); let pending = imgs.length;
  if (!pending) return go();
  const fin = () => { if (--pending <= 0) go(); };
  imgs.forEach((im) => { if (im.complete) fin(); else { im.onload = fin; im.onerror = fin; } });
  setTimeout(go, 1500);   // safety: print even if an image never loads
}
/** Print / save as PDF: the page shows only this paper, with the Ruh logo on top. */
/** fileBase (optional): the shared file's name in English, e.g. 'Ruh JC-26-27-0145 job card' */
export function printPaper(title, bodyHtml, fileBase) {
  const el = document.createElement('div'); el.className = 'rh-paper';
  // Ankit 5 Dec: every paper carries its time stamp and the login it was made from — on every PDF, slip, report and label, in every app
  let who = ''; try { const m = JSON.parse(localStorage.getItem('ruh.me') || 'null'); who = m ? fmtName(m.name || m.username || '') : ''; } catch { who = ''; }
  const PW = { en: ['Printed', 'by'], hi: ['प्रिंट', 'द्वारा'], bn: ['প্রিন্ট', 'করেছেন'] }[lang()] || ['Printed', 'by'];
  const stamp = `${dayMonth(todayIST())} ${todayIST().slice(0, 4)}, ${fmtTime()}`;
  // Ankit 1 Dec: every paper can be shared on WhatsApp (PDF / image, made on the phone) — Share first, then Print
  el.innerHTML = `<div class="paper"><div class="paper-head"><img src="${LOGO}" alt="Ruh"><div><b>${esc(title)}</b><small>${esc(stamp)}</small></div></div>${bodyHtml}<div class="paper-stamp" data-stamp>${esc(PW[0])}: ${esc(stamp)}${who ? ` · ${esc(PW[1])} ${esc(who)}` : ''}</div></div>
    <div class="noprint">${shareButtonHtml('data-sh style="width:100%"')}</div>
    <div class="row2 noprint"><button class="big" data-x>${esc(t('close'))}</button><button class="big" data-p>${esc(t('print'))}</button></div>`;
  document.body.appendChild(el); document.body.classList.add('papering');
  el.onclick = (e) => { const b = e.target.closest('button'); if (!b || b.closest('.rh-share-pick')) return;
    if (b.hasAttribute('data-sh')) shareChooser(b, { getEl: () => el.querySelector('.paper'), name: paperFileName(title, fileBase), title, text: 'Ruh · ' + title, css: 'auto' });   // B4: only the rules this paper uses
    else if (b.hasAttribute('data-p')) paperPrint(title, fileBase, stamp, who); else { el.remove(); document.body.classList.remove('papering'); } };
}
export { $, $$ };
