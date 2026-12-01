// Ruh — chip picker: a row of small tappable choices under a dropdown (Ankit 1 Dec: "small tabs under dropdown to tap and select").
// The dropdown stays for every other choice. Tapping a chip sets the dropdown and fires its normal "change", so the app's own
// handler runs exactly as if the person had picked from the list. At most `max` chips (about 2 rows on a phone), then "+ more"
// opens the dropdown. One helper for every app (Production first; PO and others can reuse it).
//
//   html:  `<select id="st">…</select>${chipRow('#st', [{ v: 'DYE', t: 'Dye' }, …], current)}`
//   after drawing:  bindChips(root)
import { lang } from './words.js';

const MORE = { en: '+ more', hi: '+ और', bn: '+ আরও' };
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** sel = CSS selector of the dropdown it belongs to; opts = [{ v, t }] or plain strings (most likely first); cur = the picked value */
export function chipRow(sel, opts, cur, { max = 8 } = {}) {
  const list = (opts || []).map((o) => (typeof o === 'object' ? o : { v: o, t: o })).filter((o) => o.v !== '' && o.v != null);
  const seen = new Set(), uniq = list.filter((o) => { const k = String(o.v).toLowerCase(); if (seen.has(k)) return false; seen.add(k); return true; });
  if (!uniq.length) return '';
  const shown = uniq.slice(0, max);
  // the picked value always shows as a chip, even when it is not one of the most likely
  if (cur && !shown.some((o) => String(o.v) === String(cur))) { const o = uniq.find((x) => String(x.v) === String(cur)); if (o) shown[shown.length - 1] = o; }
  return `<div class="rh-chips" data-for="${esc(sel)}">${shown.map((o) => `<button type="button" class="chip${String(o.v) === String(cur ?? '') ? ' on' : ''}" data-cv="${esc(o.v)}">${esc(o.t)}</button>`).join('')}`
    + (uniq.length > shown.length ? `<button type="button" class="chip rh-more" data-more-of="${esc(sel)}">${esc(MORE[lang()] || MORE.en)}</button>` : '') + '</div>';
}
/** wire every chip row inside root (call after each draw) */
export function bindChips(root) {
  root.querySelectorAll('.rh-chips').forEach((row) => {
    const sel = root.querySelector(row.dataset.for); if (!sel) return;
    row.querySelectorAll('[data-cv]').forEach((b) => b.onclick = () => {
      if (sel.disabled) return;
      sel.value = b.dataset.cv;
      if (sel.value !== b.dataset.cv) { const o = document.createElement('option'); o.value = o.textContent = b.dataset.cv; sel.appendChild(o); sel.value = b.dataset.cv; }
      row.querySelectorAll('[data-cv]').forEach((x) => x.classList.toggle('on', x === b));
      sel.dispatchEvent(new Event('change', { bubbles: true }));
    });
    row.querySelectorAll('[data-more-of]').forEach((b) => b.onclick = () => { sel.focus(); try { if (sel.showPicker) sel.showPicker(); } catch (_) { /* older browsers: the focused list is enough */ } });
  });
}
/** look (same as the Lot / Sample chips; wraps, small gap) */
export const CHIPS_CSS = `.rh-chips{display:flex;flex-wrap:wrap;gap:6px;margin:6px 0 2px}.rh-chips .chip{height:36px;padding:0 12px;font-size:13px}.rh-chips .rh-more{background:none;border-style:dashed}`;
