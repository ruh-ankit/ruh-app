// Ruh — ONE share helper for every app (Ankit 1 Dec: "share option" — Production first, PO / others reuse it).
// Share on WhatsApp: tap → PDF or Image → the file is made on the phone from the document as it looks on screen
// (Ruh logo, slip layout) → the phone's share sheet opens (navigator.share with the file) and the person picks
// WhatsApp and the karigar. PC / no file sharing: the file is downloaded and WhatsApp Web opens with a short text.
// Nothing is ever sent by itself.
//
//   (in an app) bring in shareChooser from the shared share.js, then:
//   shareChooser(btn, { el, name: 'Ruh JC-26-27-0145 give slip', text: 'Give slip ISS/26-27/0047 · Ajijul' });
//
// Also exported for apps that draw their own canvas (PO): pdfFromJpegs, canvasPdf, saveBlob, shareFile.
import { lang } from './words.js';

const W = {
  en: { share: 'Share on WhatsApp', pdf: 'PDF', image: 'Image', making: 'Making the file…', saved: 'File saved. Attach it in WhatsApp.', fail: 'Could not make the file. Use Print.', cancel: 'Close' },
  hi: { share: 'WhatsApp पर भेजें', pdf: 'PDF', image: 'फ़ोटो', making: 'फ़ाइल बन रही है…', saved: 'फ़ाइल सेव हो गई। WhatsApp में जोड़ें।', fail: 'फ़ाइल नहीं बनी। प्रिंट करें।', cancel: 'बंद करें' },
  bn: { share: 'WhatsApp-এ পাঠান', pdf: 'PDF', image: 'ছবি', making: 'ফাইল তৈরি হচ্ছে…', saved: 'ফাইল সেভ হয়েছে। WhatsApp-এ যোগ করুন।', fail: 'ফাইল তৈরি হয়নি। প্রিন্ট করুন।', cancel: 'বন্ধ' },
};
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** a safe file name: "Ruh JC-26-27-0145 give slip.pdf" */
export function fileName(base, ext) { return String(base || 'Ruh').replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ').trim().slice(0, 90) + '.' + ext; }

export function saveBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/** PDF writer: one JPEG image per page (same as the PO app's, now shared) */
export function pdfFromJpegs(pages, pw, ph, m, iw) {
  const enc = new TextEncoder(), parts = [], offs = []; let len = 0;
  const put = (x) => { const b = typeof x === 'string' ? enc.encode(x) : x; parts.push(b); len += b.length; };
  const obj = (n, body) => { offs[n] = len; put(`${n} 0 obj\n`); body(); put('\nendobj\n'); };
  const N = pages.length, kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ');
  put('%PDF-1.4\n%\xe2\xe3\xcf\xd3\n');
  obj(1, () => put('<< /Type /Catalog /Pages 2 0 R >>'));
  obj(2, () => put(`<< /Type /Pages /Kids [${kids}] /Count ${N} >>`));
  pages.forEach((p, i) => {
    const pg = 3 + i * 3, im = pg + 1, ct = pg + 2, cs = `q ${iw.toFixed(2)} 0 0 ${p.dh.toFixed(2)} ${m} ${(ph - m - p.dh).toFixed(2)} cm /Im0 Do Q`;
    obj(pg, () => put(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${pw} ${ph}] /Resources << /XObject << /Im0 ${im} 0 R >> >> /Contents ${ct} 0 R >>`));
    obj(im, () => { put(`<< /Type /XObject /Subtype /Image /Width ${p.w} /Height ${p.h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpg.length} >>\nstream\n`); put(p.jpg); put('\nendstream'); });
    obj(ct, () => put(`<< /Length ${cs.length} >>\nstream\n${cs}\nendstream`));
  });
  const xref = len, n = 3 + N * 3;
  put(`xref\n0 ${n}\n0000000000 65535 f \n` + offs.slice(1, n).map((o) => String(o).padStart(10, '0') + ' 00000 n \n').join(''));
  put(`trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`);
  return new Blob(parts, { type: 'application/pdf' });
}
const jpegBytes = (c) => { const b = atob(c.toDataURL('image/jpeg', 0.9).split(',')[1]); const u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
/** a tall canvas → A4 PDF pages (portrait, 24 pt margin) */
export function canvasPdf(c) {
  const pw = 595.28, ph = 841.89, m = 24, iw = pw - 2 * m, pagePx = Math.floor((c.width * (ph - 2 * m)) / iw), pages = [];
  for (let y = 0; y < c.height; y += pagePx) {
    const hh = Math.min(pagePx, c.height - y), p = document.createElement('canvas'); p.width = c.width; p.height = hh;
    const g = p.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, p.width, hh); g.drawImage(c, 0, y, c.width, hh, 0, 0, c.width, hh);
    pages.push({ jpg: jpegBytes(p), w: p.width, h: hh, dh: (hh * iw) / c.width });
  }
  return pdfFromJpegs(pages, pw, ph, m, iw);
}

const dataUrl = (blob) => new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = no; r.readAsDataURL(blob); });
/** the page's own styles (same-site sheets + <style> tags), so the file looks like the screen */
function pageCss() {
  return Array.from(document.styleSheets).map((s) => { try { return Array.from(s.cssRules).map((r) => r.cssText).join('\n'); } catch (_) { return ''; } }).join('\n');
}
/** B4 'auto': only the page rules that can touch this document (a rule whose selector matches nothing inside it can't change how it
 *  looks), plus :root variables, @font-face and anything we can't test. Same look as the whole page CSS, a fraction of the size. */
const PSEUDO_EL = /::?(before|after|marker|placeholder|selection|first-line|first-letter|backdrop|file-selector-button|-webkit-[\w-]+|-moz-[\w-]+)/gi;
function hits(root, sel) {
  if (/:root|^\s*\*\s*$/.test(sel)) return true;
  const s = sel.replace(PSEUDO_EL, '').trim() || '*';
  try { return root.matches(s) || !!root.querySelector(s) || root.closest(s) != null; } catch (_) { return true; }   // a selector the browser can't test: keep it
}
function keepRules(root, rules) {
  let out = '';
  for (const r of Array.from(rules)) {
    if (r.type === 1) { if (r.selectorText.split(',').some((x) => hits(root, x))) out += r.cssText + '\n'; }
    else if (r.cssRules && (r.type === 4 || r.type === 12)) { const inner = keepRules(root, r.cssRules); if (inner) out += r.cssText.slice(0, r.cssText.indexOf('{') + 1) + inner + '}\n'; }
    else if (r.type === 7) continue;   // @keyframes: nothing moves in a file
    else out += r.cssText + '\n';
  }
  return out;
}
export function usedCss(root) {
  return Array.from(document.styleSheets).map((s) => { try { return keepRules(root, s.cssRules); } catch (_) { return ''; } }).join('');
}
/** a document element → canvas, drawn as it looks (SVG foreignObject; pictures from other sites are left out so the file can be made)
 *  B4: a caller may pass `css` = just its own document's styles (e.g. SLIP_CSS). Then the SVG carries only that small sheet
 *  instead of every page stylesheet (hundreds of KB) → the file is made far faster and more reliably. No `css` → the whole
 *  page CSS as before (unchanged for callers that have not been moved over). css 'auto' = only the page rules this document uses. */
export async function htmlCanvas(el, { width = 760, scale = 2, css = null } = {}) {
  const box = el.cloneNode(true);
  box.querySelectorAll('.noprint, button, select, input, [data-noshare]').forEach((x) => x.remove());
  for (const img of Array.from(box.querySelectorAll('img'))) {
    const src = img.getAttribute('src') || '';
    try {
      const u = new URL(src, document.baseURI);   // follows <base href>: a screen with its own address (/purchase/all/po/…) must still find ./ruh-logo.png
      if (u.origin !== location.origin && !src.startsWith('data:')) { img.remove(); continue; }
      if (!src.startsWith('data:')) img.setAttribute('src', await dataUrl(await (await fetch(u.href)).blob()));
    } catch (_) { img.remove(); }
  }
  const host = document.createElement('div');
  host.style.cssText = `position:fixed;left:-10000px;top:0;width:${width}px;background:#fff;padding:20px;box-sizing:border-box`;
  host.className = 'rh-share-host'; host.appendChild(box); document.body.appendChild(host);
  const h = Math.ceil(host.getBoundingClientRect().height) + 40;
  const auto = css === 'auto', sheet = auto ? usedCss(host) : (css != null ? css : pageCss()), frame = css != null && !auto;   // B4: 'auto' = only the rules this document uses
  document.body.removeChild(host);
  const xhtml = new XMLSerializer().serializeToString(host);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${h}"><foreignObject x="0" y="0" width="100%" height="100%">`
    + `<div xmlns="http://www.w3.org/1999/xhtml"><style><![CDATA[${sheet.replace(/<\/style/gi, '').replace(/\]\]>/g, ']] >')}\n${frame ? '.slip,.paper{background:#fff;color:#14211E;border-radius:14px;padding:20px}.slip table,.paper table{width:100%;border-collapse:collapse;font-size:13px}.slip th,.slip td{border-bottom:1px solid #F1EDE2;padding:8px 4px;text-align:left}.slip td.n,.slip th.n{text-align:right}' : ''}\n.rh-share-host{position:static!important;left:0!important;font-family:Inter,'Noto Sans Devanagari','Noto Sans Bengali',Arial,sans-serif;color:#14211E}]]></style>${xhtml}</div></foreignObject></svg>`;   // B4: when a caller passes its own css, also keep the shared .slip/.paper frame (padding, table basics) so the file matches the screen. BUG-07: CDATA-wrap so CSS with > or & doesn't break strict SVG XML parsing.
  const img = new Image(); img.decoding = 'sync';
  await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error('render')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
  const c = document.createElement('canvas'); c.width = width * scale; c.height = h * scale;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(scale, scale); g.drawImage(img, 0, 0);
  c.toDataURL('image/png');   // throws if the browser could not draw it safely → the caller falls back to Print
  return c;
}
/** the document as a file: kind 'pdf' or 'image' (PNG) */
export async function makeFile(el, kind, base, css = null) {
  const c = await htmlCanvas(el, { css });
  if (kind === 'image') { const blob = await new Promise((ok) => c.toBlob(ok, 'image/png')); return { blob, name: fileName(base, 'png') }; }
  return { blob: canvasPdf(c), name: fileName(base, 'pdf') };
}
/** phone: share sheet with the file → 'shared' / 'cancelled'; PC / no file sharing: download + WhatsApp Web with the text → 'saved' */
export async function shareFile(f, title, text) {
  const file = new File([f.blob], f.name, { type: f.blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title, text }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  saveBlob(f.blob, f.name);
  try { window.open('https://web.whatsapp.com/send?text=' + encodeURIComponent(text || title || ''), '_blank', 'noopener'); } catch (_) { /* pop-up blocked: the file is saved */ }
  return 'saved';
}
/** make + share in one go; returns the result word, or 'fail' (the person uses Print) */
export async function shareDoc({ el, kind = 'pdf', name, title, text, css = null }) {
  try { const f = await makeFile(el, kind, name, css); return await shareFile(f, title || name, text); } catch (_) { return 'fail'; }
}

/** the big main button (apps put it first, Print after it) */
export function shareButtonHtml(attrs = '') {
  return `<button class="big btn-main rh-share" ${attrs}><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="vertical-align:-4px;margin-right:6px"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/></svg>${esc(L('share'))}</button>`;
}
/** tap on the Share button → a small PDF / Image choice right under it → file → share sheet. opts: { el | getEl, name, title, text } */
export function shareChooser(btn, opts) {
  const old = btn.parentElement && btn.parentElement.querySelector('.rh-share-pick'); if (old) { old.remove(); return; }
  const box = document.createElement('div'); box.className = 'rh-share-pick noprint';
  box.style.cssText = 'display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px';
  box.innerHTML = `<button class="big" data-k="pdf" style="flex:1">${esc(L('pdf'))}</button><button class="big" data-k="image" style="flex:1">${esc(L('image'))}</button><small class="rh-share-msg" style="flex-basis:100%"></small>`;
  btn.insertAdjacentElement('afterend', box);
  box.onclick = async (e) => {
    const b = e.target.closest('button[data-k]'); if (!b) return;
    const msg = box.querySelector('.rh-share-msg'); msg.textContent = L('making'); box.querySelectorAll('button').forEach((x) => { x.disabled = true; });
    const el = opts.getEl ? opts.getEl() : opts.el;
    const r = await shareDoc({ el, kind: b.dataset.k, name: opts.name, title: opts.title, text: opts.text, css: opts.css || null });
    box.querySelectorAll('button').forEach((x) => { x.disabled = false; });
    msg.textContent = r === 'saved' ? L('saved') : r === 'fail' ? L('fail') : '';
    if (r === 'shared') box.remove();
  };
}
