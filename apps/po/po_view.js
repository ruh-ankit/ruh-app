// View PO actions (live viewPO / sharePO / downloadImage / downloadPdf / openMail), written fresh and without outside libraries:
// the PO page (po_doc.js) → picture (the page drawn into a canvas through an SVG) → Share on the phone, save as image (PNG),
// or save as PDF (A4, written here: one JPEG per page). Light: nothing extra is downloaded.
import { poDocHtml, PO_DOC_CSS } from './po_doc.js';

export const fileName = (po, ext) => 'Ruh PO ' + String(po).replace(/[\\/:*?"<>|]+/g, '-') + '.' + ext;
const WIDTH = 820, SCALE = 2;

/** every picture inside the page as a data: address (a picture from another site that cannot be read is left out) */
async function inlineImages(box) {
  await Promise.all([...box.querySelectorAll('img')].map(async (i) => {
    const src = i.getAttribute('src') || '';
    if (src.startsWith('data:')) return;
    try {
      const r = await fetch(new URL(src, document.baseURI).href, { mode: 'cors', credentials: 'omit' }); if (!r.ok) throw 0;
      const b = await r.blob();
      i.setAttribute('src', await new Promise((ok) => { const f = new FileReader(); f.onload = () => ok(f.result); f.readAsDataURL(b); }));
    } catch { i.removeAttribute('src'); i.style.background = '#F1EDE2'; }
  }));
}
/** any page (html + its own css) as a canvas: 820 px wide, drawn at 2× (like the live app); sel = the element that must be there */
export async function htmlCanvas(html, css, sel) {
  const box = document.createElement('div');
  box.style.cssText = `position:fixed;left:-10000px;top:0;width:${WIDTH}px;background:#fff`;
  box.innerHTML = `<style>${css}</style>` + html;
  document.body.appendChild(box);
  try {
    if (sel && !box.querySelector(sel)) throw new Error('page not found');
    await inlineImages(box);
    const h = Math.ceil(box.getBoundingClientRect().height);
    const page = document.createElement('div');                          // the same page without the off-screen position
    page.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml'); page.style.cssText = `width:${WIDTH}px;background:#fff`; page.innerHTML = box.innerHTML;
    const xml = new XMLSerializer().serializeToString(page).replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '');   // audit #43: a stray control letter in a remark must not stop the picture
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${WIDTH}" height="${h}"><foreignObject width="100%" height="100%">${xml}</foreignObject></svg>`;
    const img = new Image();
    await new Promise((ok, bad) => { img.onload = ok; img.onerror = () => bad(new Error('drawing failed')); img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg); });
    const sc = Math.min(SCALE, Math.sqrt(16e6 / (WIDTH * Math.max(1, h))));   // audit #41: iPhones refuse a picture above ~16.7 million dots — a very long PO is drawn a little less sharp instead of blank
    const c = document.createElement('canvas'); c.width = Math.floor(WIDTH * sc); c.height = Math.floor(h * sc);
    const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.scale(sc, sc); g.drawImage(img, 0, 0);
    return c;
  } finally { box.remove(); }
}
/** the PO as a canvas */
export function poCanvas(d, po) {
  return htmlCanvas(poDocHtml(d, po), PO_DOC_CSS + '.po-doc{overflow:visible!important;border-radius:0}', '.po-doc');
}
export async function poImage(d, po) {
  const c = await poCanvas(d, po);
  const blob = await new Promise((r) => c.toBlob(r, 'image/png'));
  if (!blob) throw new Error('empty image');
  return { blob, name: fileName(po, 'png') };
}
/** a small PDF (A4 portrait): the picture cut into page-high pieces, one JPEG per page */
export async function canvasPdf(c) {
  const pw = 595.28, ph = 841.89, m = 28, iw = pw - 2 * m, ih = ph - 2 * m;     // points; 10 mm margin
  const sliceH = Math.floor((c.width * ih) / iw), pages = [];
  // audit #42: a page ends on an empty strip (between two rows) when one is found near the bottom, not through a line of text or a photo
  const cutAt = (y) => { const band = Math.min(Math.floor(sliceH * 0.18), sliceH - 1); if (y + sliceH >= c.height || band < 4) return Math.min(sliceH, c.height - y);
    try { const x0 = Math.floor(c.width * 0.08), w = Math.floor(c.width * 0.84), px = c.getContext('2d').getImageData(x0, y + sliceH - band, w, band).data;
      for (let r = band - 1; r >= 0; r--) { const o = r * w * 4; let same = true;
        for (let x = 8; x < w && same; x += 8) { const i = o + x * 4; if (Math.abs(px[i] - px[o]) + Math.abs(px[i + 1] - px[o + 1]) + Math.abs(px[i + 2] - px[o + 2]) > 24) same = false; }
        if (same) return sliceH - band + r + 1; }
    } catch { /* picture can't be read: cut at the page height */ }
    return sliceH; };
  for (let y = 0, hh; y < c.height; y += hh) {
    hh = cutAt(y); const p = document.createElement('canvas'); p.width = c.width; p.height = hh;
    const g = p.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, p.width, hh); g.drawImage(c, 0, y, c.width, hh, 0, 0, c.width, hh);
    const jb = await new Promise((r) => p.toBlob(r, 'image/jpeg', 0.9)); if (!jb) throw new Error('drawing failed');   // audit #46
    const jpg = new Uint8Array(await jb.arrayBuffer());
    pages.push({ jpg, w: p.width, h: hh, dh: (hh * iw) / c.width });
  }
  return pdfFromJpegs(pages, pw, ph, m, iw);
}
export async function poPdf(d, po) {
  return { blob: await canvasPdf(await poCanvas(d, po)), name: fileName(po, 'pdf') };
}
/** PDF writer: catalog, pages, one image XObject per page (DCTDecode) */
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
export function saveBlob(blob, name) {
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
  document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}
/** phone share sheet with the file; where sharing is not possible the file is saved instead ('saved') */
export async function shareFile(f, title, text) {
  const file = new File([f.blob], f.name, { type: f.blob.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title, text }); return 'shared'; }
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  saveBlob(f.blob, f.name); return 'saved';
}
/** live sharePO text: "Purchase Order X – Supplier · Expected delivery dd/mm/yyyy" */
export function shareText(d, po) {
  const l = (d.lines || []).find((x) => x.po === po) || {}, dmy = (s) => (s ? s.slice(8, 10) + '/' + s.slice(5, 7) + '/' + s.slice(0, 4) : '');
  return `Purchase Order ${po}${l.sup && l.sup !== '—' ? ' – ' + l.sup : ''}${l.exp ? ' · Expected delivery ' + dmy(l.exp) : ''}`;
}
/** supplier email from the supplier details (live getSupplierInfo) */
export function supplierEmail(d, po) {
  const l = (d.lines || []).find((x) => x.po === po); if (!l) return '';
  const i = (d.supplierInfo || []).find((s) => String(s.name).toUpperCase() === String(l.sup).toUpperCase());
  return (i && i.email) || '';
}
/** Email PO: the server cannot send mail from the person's own Google account, so the PDF goes through the phone's
 *  share sheet (Gmail etc.); on a PC the PDF is saved and the mail app opens with To / Cc / subject / message filled. */
export async function emailPo(d, po, { to, cc, msg }) {
  const f = await poPdf(d, po), subject = 'Purchase Order ' + po, body = (msg ? msg + '\n\n' : '') + shareText(d, po);
  const file = new File([f.blob], f.name, { type: 'application/pdf' });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: subject, text: (to ? 'To: ' + to + (cc ? '\nCc: ' + cc : '') + '\n\n' : '') + body }); return 'shared'; }   // audit #45: the typed email ids travel with the shared PO
    catch (e) { if (e && e.name === 'AbortError') return 'cancelled'; }
  }
  saveBlob(f.blob, f.name);
  const q = [cc ? 'cc=' + encodeURIComponent(cc) : '', 'subject=' + encodeURIComponent(subject), 'body=' + encodeURIComponent(body)].filter(Boolean).join('&');
  location.href = 'mailto:' + encodeURIComponent(to || '').replace(/%40/g, '@').replace(/%2C/g, ',') + '?' + q;
  return 'mail';
}

// ── Share on WhatsApp (Ankit 1 Dec 08:48): PDF or Image → phone share sheet (pick WhatsApp + vendor yourself).
// Nothing is sent by itself. PC / no file share: the file is saved and WhatsApp opens with a short text.
const SW = { en: ['Share on WhatsApp', 'PDF', 'Image', 'Cancel', 'File ready – tap to share', 'Share'],
  hi: ['WhatsApp पर भेजें', 'PDF', 'फोटो', 'रहने दें', 'फ़ाइल तैयार – भेजने के लिए दबाएँ', 'भेजें'],
  bn: ['WhatsApp-এ পাঠান', 'PDF', 'ছবি', 'বাদ দিন', 'ফাইল তৈরি – পাঠাতে চাপুন', 'পাঠান'] };
export const swWords = (lg) => SW[lg] || SW.en;
function sheet(html, pickFn) {
  return new Promise((res) => {
    const el = document.createElement('div'); el.className = 'rh-sheet'; el.innerHTML = `<div class="card" style="display:grid;gap:10px">${html}</div>`;
    document.body.appendChild(el);
    el.onclick = (e) => { const b = e.target.closest('button'); if (!b && e.target !== el) return; el.remove(); res(pickFn(b)); };
  });
}
/** asks PDF or Image; returns 'pdf' | 'img' | null */
export const askKind = (lg) => { const w = swWords(lg);
  return sheet(`<b>${w[0]}</b><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="big btn-main" data-k="pdf">${w[1]}</button><button class="big btn-main" data-k="img">${w[2]}</button></div><button class="big" data-k="">${w[3]}</button>`,
    (b) => (b && b.dataset.k) || null); };
export const waName = (po, ext) => 'Ruh PO ' + String(po).replace(/[\\/:*?"<>|]+/g, '-') + '.' + ext;
export const waText = (po) => `Ruh PO ${po} - please find attached`;
/** make the file, then the share sheet; returns 'shared' | 'cancelled' | 'saved' */
export async function shareWhatsApp(d, po, kind, lg) {
  const f = kind === 'pdf' ? await poPdf(d, po) : await poImage(d, po), name = waName(po, kind === 'pdf' ? 'pdf' : 'png');
  const file = new File([f.blob], name, { type: f.blob.type }), text = waText(po), data = { files: [file], title: 'Ruh PO ' + po, text };
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share(data); return 'shared'; } catch (e) {
      if (e && e.name === 'AbortError') return 'cancelled';
      if (e && e.name === 'NotAllowedError') {        // the file took long to make: one more tap opens the share sheet
        const w = swWords(lg), go = await sheet(`<b>${w[4]}</b><button class="big btn-main" data-go="1">${w[5]}</button><button class="big">${w[3]}</button>`, (b) => !!(b && b.dataset.go));
        if (go) { try { await navigator.share(data); return 'shared'; } catch (e2) { if (e2 && e2.name === 'AbortError') return 'cancelled'; } } else return 'cancelled';
      }
    }
  }
  saveBlob(f.blob, name);
  window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener');
  return 'saved';
}
