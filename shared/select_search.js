// Every drop-down in every app can be scrolled OR searched (Ankit 11 Dec 2026 20:22).
// Tapping any <select> opens one simple sheet: a search box on top and the full list below (big rows, the chosen one marked).
// Typing filters the list (letters anywhere in the name, spaces and case ignored); tapping a row picks it, sets the select's
// value and fires 'input' + 'change' exactly like the phone's own picker, so no app code changes. Installed once for the whole
// page (clean.js → tidyOptions). A select can opt out with data-native; multi-selects and disabled selects keep the phone's picker.
import { lang } from './words.js';
import { codeOf } from './item_codes.js';

const W = {
  en: { find: 'Type to search', none: 'Nothing found', close: 'Close' },
  hi: { find: 'खोजने के लिए लिखें', none: 'कुछ नहीं मिला', close: 'बंद करें' },
  bn: { find: 'খুঁজতে লিখুন', none: 'কিছু পাওয়া যায়নি', close: 'বন্ধ করুন' },
};
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
const key = (s) => String(s || '').toLowerCase().replace(/\s+/g, '');
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

const STYLE = `.ss-bg{position:fixed;inset:0;z-index:9999;background:rgba(20,10,10,.45);display:flex;align-items:flex-end;justify-content:center}
.ss-box{background:#fff;width:100%;max-width:520px;max-height:82vh;display:flex;flex-direction:column;border-radius:18px 18px 0 0;box-shadow:0 -6px 24px rgba(0,0,0,.2)}
@media(min-width:700px){.ss-bg{align-items:center}.ss-box{border-radius:16px}}
.ss-hd{display:flex;gap:8px;align-items:center;padding:12px 12px 8px}.ss-hd b{flex:1;font-size:16px;color:var(--maroon,#0F3B33)}
.ss-x{min-width:44px;min-height:44px;border:0;background:#F6F2E8;border-radius:12px;font-size:18px}
.ss-q{margin:0 12px 8px;min-height:48px;font-size:17px;padding:0 14px;border:2px solid var(--maroon,#0F3B33);border-radius:12px}
.ss-l{overflow:auto;padding:0 6px 12px;-webkit-overflow-scrolling:touch}
.ss-o{display:block;width:100%;text-align:left;min-height:50px;padding:10px 12px;border:0;border-bottom:1px solid #F1EDE2;background:#fff;font-size:16px;border-radius:0}
.ss-o.on{background:#E6EFE9;font-weight:700;color:var(--maroon,#0F3B33)}.ss-o[disabled]{color:#A9B2AD}
.ss-g{padding:10px 12px 4px;font-size:13px;font-weight:700;color:#56645F}.ss-n{padding:16px;color:#56645F}`;

let open = null, lastOpen = 0, lastSel = null;

function label(sel) {
  const a = sel.getAttribute('aria-label') || sel.title;
  if (a) return a;
  const lb = sel.id && document.querySelector(`label[for="${CSS_ESC(sel.id)}"]`);
  if (lb) return lb.textContent.trim();
  const wrap = sel.closest('label');
  if (wrap) return wrap.textContent.replace(sel.textContent, '').trim();
  const prev = sel.previousElementSibling;
  return prev && /^(LABEL|SPAN|B|SMALL|DIV)$/.test(prev.tagName) && prev.textContent.length < 40 ? prev.textContent.trim() : '';
}
const CSS_ESC = (s) => (window.CSS && window.CSS.escape ? window.CSS.escape(s) : String(s).replace(/"/g, '\\"'));

function rows(sel) {
  const out = [];
  [...sel.children].forEach((c) => {
    if (c.tagName === 'OPTGROUP') { out.push({ g: c.label }); [...c.children].forEach((o) => out.push({ o })); }
    else if (c.tagName === 'OPTION') out.push({ o: c });
  });
  return out.filter((r) => r.g !== undefined || !r.o.hidden);
}

function close() {
  if (!open) return;
  const { bg, sel, onKey } = open; open = null;
  document.removeEventListener('keydown', onKey, true);
  bg.remove();
  try { sel.focus({ preventScroll: true }); } catch { /* ignore */ }
}

function pick(sel, i) {
  const o = sel.options[i];
  if (!o || o.disabled) return;
  const changed = sel.selectedIndex !== i;
  sel.selectedIndex = i;
  close();
  if (changed) { sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); }
}

function show(sel) {
  if (open || (sel === lastSel && Date.now() - lastOpen < 400)) return;   // one tap fires touch + mouse: open once
  lastOpen = Date.now(); lastSel = sel;
  if (!document.getElementById('ss-css')) { const s = document.createElement('style'); s.id = 'ss-css'; s.textContent = STYLE; document.head.appendChild(s); }
  const all = rows(sel), many = sel.options.length > 6;
  const bg = document.createElement('div');
  bg.className = 'ss-bg'; bg.setAttribute('role', 'dialog');
  bg.innerHTML = `<div class="ss-box"><div class="ss-hd"><b>${esc(label(sel))}</b><button type="button" class="ss-x" aria-label="${esc(L('close'))}">✕</button></div>
    <input class="ss-q" type="search" autocomplete="off" placeholder="🔍 ${esc(L('find'))}" aria-label="${esc(L('find'))}"><div class="ss-l" role="listbox"></div></div>`;
  const list = bg.querySelector('.ss-l'), q = bg.querySelector('.ss-q');
  const draw = () => {
    const k = key(q.value);
    let h = '', any = false, pendingG = null;
    all.forEach((r) => {
      if (r.g !== undefined) { pendingG = r.g; return; }
      const o = r.o, t = o.textContent.trim(), c = codeOf(o.value) || codeOf(t);   // item code (DY01…) shows first and can be typed
      if (k && !key(t).includes(k) && !key(o.value).includes(k) && !key(c).includes(k)) return;
      if (pendingG !== null) { h += `<div class="ss-g">${esc(pendingG)}</div>`; pendingG = null; }
      any = true;
      h += `<button type="button" class="ss-o${o.index === sel.selectedIndex ? ' on' : ''}" role="option" data-i="${o.index}"${o.disabled ? ' disabled' : ''}>${c ? `<small style="color:#56645F;font-weight:700">${esc(c)}</small> · ` : ''}${esc(t || '—')}</button>`;
    });
    list.innerHTML = any ? h : `<div class="ss-n">${esc(L('none'))}</div>`;
  };
  draw();
  q.addEventListener('input', draw);
  q.addEventListener('keydown', (e) => { if (e.key === 'Enter') { const b = list.querySelector('.ss-o:not([disabled])'); if (b) pick(sel, Number(b.dataset.i)); e.preventDefault(); } });
  list.addEventListener('click', (e) => { const b = e.target.closest('.ss-o'); if (b) pick(sel, Number(b.dataset.i)); });
  bg.querySelector('.ss-x').addEventListener('click', close);
  bg.addEventListener('click', (e) => { if (e.target === bg) close(); });
  const onKey = (e) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  document.addEventListener('keydown', onKey, true);
  document.body.appendChild(bg);
  open = { bg, sel, onKey };
  const cur = list.querySelector('.ss-o.on'); if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'center' });
  // on a computer the cursor goes straight into the search box; on a phone the list shows first (scroll), tap the box to type
  if (many && window.matchMedia && window.matchMedia('(hover: hover) and (pointer: fine)').matches) q.focus();
}

const target = (e) => {
  const sel = e.target && e.target.closest && e.target.closest('select');
  if (!sel || sel.multiple || sel.disabled || sel.hasAttribute('data-native') || sel.closest('[data-native]')) return null;
  return sel;
};

let installed = false;
export function installSelectSearch() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  // stop the phone's own picker, open ours instead (touch, mouse and keyboard)
  document.addEventListener('touchend', (e) => { const s = target(e); if (s) { e.preventDefault(); show(s); } }, { capture: true, passive: false });
  document.addEventListener('mousedown', (e) => { const s = target(e); if (s && e.button === 0) { e.preventDefault(); show(s); } }, true);
  document.addEventListener('click', (e) => { if (target(e)) e.preventDefault(); }, true);
  document.addEventListener('keydown', (e) => {
    const s = target(e); if (!s) return;
    if (e.key === 'Enter' || e.key === ' ' || (e.altKey && e.key === 'ArrowDown') || e.key === 'F4') { e.preventDefault(); show(s); }
  }, true);
}
