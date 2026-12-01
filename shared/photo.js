import { rpc } from './auth.js';
// Design photo (parity with the live PO app, Ankit 29 Nov 2026 23:55): camera or gallery → crop (Portrait / Square / Free)
// and ⟳ rotate → Ruh logo + design no. stamped at the bottom → small JPEG. Also a lightbox (tap anywhere to close).
import { lang, pick } from './words.js';

const W = {
  en: { crop: 'Crop photo', portrait: 'Portrait', square: 'Square', free: 'Free', rotate: '⟳ Rotate', full: 'Use full photo', use: 'Crop & use',
    cancel: 'Cancel', hint: 'Drag the box to move it, drag a corner to resize.', close: 'Tap anywhere to close' },
  hi: { crop: 'फोटो काटें', portrait: 'लंबी', square: 'चौकोर', free: 'खुली', rotate: '⟳ घुमाएँ', full: 'पूरी फोटो लें', use: 'काटकर लें',
    cancel: 'रहने दें', hint: 'डिब्बे को खींचकर हिलाएँ, कोने से छोटा-बड़ा करें।', close: 'बंद करने के लिए कहीं भी छुएँ' },
  bn: { crop: 'ছবি কাটুন', portrait: 'লম্বা', square: 'চৌকো', free: 'খোলা', rotate: '⟳ ঘোরান', full: 'পুরো ছবি নিন', use: 'কেটে নিন',
    cancel: 'থাক', hint: 'বাক্স টেনে সরান, কোণ টেনে ছোট-বড় করুন।', close: 'বন্ধ করতে যেকোনো জায়গায় ছুঁন' },
};
const L = pick(W);
const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

/** open the camera (camera=true) or the gallery; resolves with a data URL or '' */
export function pickPhoto(camera) {
  return new Promise((res) => {
    const i = document.createElement('input'); i.type = 'file'; i.accept = 'image/*'; if (camera) i.setAttribute('capture', 'environment');
    i.style.display = 'none'; document.body.appendChild(i);
    i.onchange = () => { const f = i.files && i.files[0]; i.remove(); if (!f) return res('');
      const fr = new FileReader(); fr.onload = () => res(String(fr.result)); fr.onerror = () => res(''); fr.readAsDataURL(f); };
    i.click();
  });
}
/** rotate a picture by 90° steps; returns a canvas */
function rotated(img, turns) {
  const c = document.createElement('canvas'), q = ((turns % 4) + 4) % 4, sw = q % 2 === 1;
  c.width = sw ? img.naturalHeight : img.naturalWidth; c.height = sw ? img.naturalWidth : img.naturalHeight;
  const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(q * Math.PI / 2); g.drawImage(img, -img.naturalWidth / 2, -img.naturalHeight / 2);
  return c;
}
/** crop screen; resolves with a data URL (longest side 1200 px) or '' when cancelled */
export function cropPhoto(src) {
  return new Promise(async (res) => {
    let img; try { img = await loadImg(src); } catch { return res(''); }
    let turns = 0, ratio = 4 / 5, cv = rotated(img, 0), box = null;
    const ov = document.createElement('div');
    ov.className = 'ruh-crop';
    ov.innerHTML = `<style>.ruh-crop{position:fixed;inset:0;z-index:99;background:rgba(20,14,12,.92);display:flex;flex-direction:column;gap:8px;padding:10px;color:#fff}
      .ruh-crop .st{position:relative;flex:1;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none}
      .ruh-crop canvas{max-width:100%;max-height:100%;display:block}.ruh-crop .bx{position:absolute;border:2px solid #fff;box-shadow:0 0 0 9999px rgba(0,0,0,.45);touch-action:none}
      .ruh-crop .cn{position:absolute;right:-12px;bottom:-12px;width:28px;height:28px;border-radius:50%;background:#fff}
      .ruh-crop .rw{display:flex;gap:6px;flex-wrap:wrap;justify-content:center}.ruh-crop button{min-height:44px}.ruh-crop .rw:last-child{background:#fff;border-radius:12px;padding:8px}.ruh-crop .rw:last-child button:not(.btn-main){background:#fff;color:#222;border:1.5px solid #999}.ruh-crop .howto summary{min-width:40px;min-height:40px;justify-content:center;color:#fff;font-size:18px}</style>
      <b>${L('crop')}</b><div class="rw"><button class="chip on" data-r="0.8">${L('portrait')}</button><button class="chip" data-r="1">${L('square')}</button>
      <button class="chip" data-r="0">${L('free')}</button><button class="chip" data-rot>${L('rotate')}</button></div>
      <div class="st"><canvas></canvas><div class="bx"><i class="cn"></i></div></div><details class="howto"><summary>?</summary><div class="help">${L('hint')}</div></details>
      <div class="rw"><button class="big" data-x>${L('cancel')}</button><button class="big" data-full>${L('full')}</button><button class="btn-main big" data-ok>${L('use')}</button></div>`;
    document.body.appendChild(ov);
    const c = ov.querySelector('canvas'), bx = ov.querySelector('.bx'), st = ov.querySelector('.st');
    const place = () => { const r = c.getBoundingClientRect(), s = st.getBoundingClientRect(); return { x: r.left - s.left, y: r.top - s.top, w: r.width, h: r.height }; };
    const show = () => { bx.style.left = box.x + 'px'; bx.style.top = box.y + 'px'; bx.style.width = box.w + 'px'; bx.style.height = box.h + 'px'; };
    const reset = () => { const p = place(); let w = p.w * 0.9, h = ratio ? w / ratio : p.h * 0.9; if (h > p.h * 0.9) { h = p.h * 0.9; w = ratio ? h * ratio : w; }
      box = { x: p.x + (p.w - w) / 2, y: p.y + (p.h - h) / 2, w, h }; show(); };
    const paint = () => { c.width = cv.width; c.height = cv.height; c.getContext('2d').drawImage(cv, 0, 0); requestAnimationFrame(reset); };
    paint();
    let drag = null;
    bx.onpointerdown = (e) => { e.preventDefault(); bx.setPointerCapture(e.pointerId); drag = { mode: e.target.classList.contains('cn') ? 'size' : 'move', x: e.clientX, y: e.clientY, b: { ...box } }; };
    bx.onpointermove = (e) => { if (!drag) return; const p = place(), dx = e.clientX - drag.x, dy = e.clientY - drag.y, b = drag.b;
      if (drag.mode === 'move') { box.x = Math.min(Math.max(p.x, b.x + dx), p.x + p.w - b.w); box.y = Math.min(Math.max(p.y, b.y + dy), p.y + p.h - b.h); }
      else { let w = Math.max(40, Math.min(b.w + dx, p.x + p.w - b.x)), h = ratio ? w / ratio : Math.max(40, Math.min(b.h + dy, p.y + p.h - b.y));
        if (ratio && b.y + h > p.y + p.h) { h = p.y + p.h - b.y; w = h * ratio; } box.w = w; box.h = h; }
      show(); };
    bx.onpointerup = () => { drag = null; };
    ov.querySelectorAll('[data-r]').forEach((b) => b.onclick = () => { ratio = Number(b.dataset.r); ov.querySelectorAll('[data-r]').forEach((x) => x.classList.toggle('on', x === b)); reset(); });
    ov.querySelector('[data-rot]').onclick = () => { turns++; cv = rotated(img, turns); paint(); };
    const finish = (full) => { const p = place(), s = cv.width / p.w;
      const sx = full ? 0 : Math.round((box.x - p.x) * s), sy = full ? 0 : Math.round((box.y - p.y) * s);
      const sw = full ? cv.width : Math.round(box.w * s), sh = full ? cv.height : Math.round(box.h * s), k = Math.min(1, 1200 / Math.max(sw, sh));
      const o = document.createElement('canvas'); o.width = Math.max(1, Math.round(sw * k)); o.height = Math.max(1, Math.round(sh * k));
      const g = o.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, o.width, o.height); g.drawImage(cv, sx, sy, sw, sh, 0, 0, o.width, o.height);
      ov.remove(); res(o.toDataURL('image/jpeg', 0.85)); };
    ov.querySelector('[data-full]').onclick = () => finish(true);
    ov.querySelector('[data-ok]').onclick = () => finish(false);
    ov.querySelector('[data-x]').onclick = () => { ov.remove(); res(''); };
  });
}
/** live stampDesign: dark band at the bottom with the Ruh logo and "RUH <design>"; then made small (longest side 900 px) */
export async function stampDesign(src, design, colour, logo = './ruh-logo.png') {
  const img = await loadImg(src), k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
  const c = document.createElement('canvas'); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, c.width, c.height);
  const f = Math.max(14, Math.round(Math.min(c.width, c.height) * 0.052)), bh = Math.round(f * 2.1), y = c.height - bh;
  g.fillStyle = 'rgba(28,18,15,0.64)'; g.fillRect(0, y, c.width, bh);
  g.fillStyle = 'rgba(233,217,184,0.9)'; g.fillRect(0, y, c.width, Math.max(1, Math.round(f * 0.06)));
  let x = Math.round(f * 0.5);
  try { const lg = await loadImg(logo), lh = Math.round(bh * 0.8), lw = Math.round(lh * lg.naturalWidth / lg.naturalHeight);
    g.save(); g.filter = 'invert(1)'; g.drawImage(lg, x, y + (bh - lh) / 2, lw, lh); g.restore(); x += lw + Math.round(f * 0.5); } catch { /* no logo, text only */ }
  g.fillStyle = '#fff'; g.font = `600 ${f}px Inter, system-ui, sans-serif`; g.textBaseline = 'middle';
  g.fillText('RUH ' + String(design).toUpperCase() + (colour ? ' · ' + String(colour).toUpperCase() : ''), x, y + bh / 2);
  return c.toDataURL('image/jpeg', 0.8);
}
/** full-screen photo; tap anywhere to close */
export function lightbox(src) {
  if (!src) return;
  const o = document.createElement('div');
  o.style.cssText = 'position:fixed;inset:0;z-index:98;background:rgba(0,0,0,.9);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px';
  o.innerHTML = `<img src="${String(src).replace(/"/g, '&quot;')}" alt="" style="max-width:96vw;max-height:88vh;object-fit:contain"><small style="color:#ddd">${L('close')}</small>`;
  o.onclick = () => o.remove(); document.body.appendChild(o);
}
/** small copy for lists (longest side 240 px) and a 64-bit fingerprint (8×8 average hash, 16 hex) made from the photo
 *  BEFORE the label band is stamped, so the same picture on two designs is found (8 bits or fewer apart = same photo). */
export async function thumbAndHash(src) {
  const img = await loadImg(src);
  const k = Math.min(1, 240 / Math.max(img.naturalWidth, img.naturalHeight)), t = document.createElement('canvas');
  t.width = Math.max(1, Math.round(img.naturalWidth * k)); t.height = Math.max(1, Math.round(img.naturalHeight * k));
  t.getContext('2d').drawImage(img, 0, 0, t.width, t.height);
  const h = document.createElement('canvas'); h.width = 8; h.height = 8; const g = h.getContext('2d'); g.drawImage(img, 0, 0, 8, 8);
  const px = g.getImageData(0, 0, 8, 8).data, gray = [];
  for (let i = 0; i < 64; i++) gray.push(px[i * 4] * 0.299 + px[i * 4 + 1] * 0.587 + px[i * 4 + 2] * 0.114);
  const avg = gray.reduce((a, b) => a + b, 0) / 64; let hex = '';
  for (let i = 0; i < 64; i += 4) hex += ((gray[i] > avg) << 3 | (gray[i + 1] > avg) << 2 | (gray[i + 2] > avg) << 1 | (gray[i + 3] > avg)).toString(16);
  return { thumb: t.toDataURL('image/jpeg', 0.7), hash: hex };
}

// ---- One photo rule for every app (coordinator 1 Dec 14:53, PHOTO GAP) ----
// Server: ruh_design_photos([design numbers]) → { design: url } (core.design_photos: Finish Goods first, then other real photos,
// then old design-card ids, then a Production colour photo). Read-only. Broken pictures → small Ruh-logo placeholder.
export const PH = './ruh-logo.png';
const cache = new Map();
export async function designPhotos(list) {
  const want = [...new Set((list || []).map((d) => String(d || '').trim()).filter((d) => d && !cache.has(d)))].slice(0, 300);
  if (want.length) { try { const r = await rpc('ruh_design_photos', { p_designs: want }); want.forEach((d) => cache.set(d, (r && r[d]) || '')); } catch { } }
  const out = {}; (list || []).forEach((d) => { const u = cache.get(String(d || '').trim()); if (u) out[d] = u; }); return out;
}
export function installPhotoFallback() {
  document.addEventListener('error', (e) => { const t = e.target;
    if (t && t.tagName === 'IMG' && !t.dataset.ph && !String(t.src).endsWith('ruh-logo.png')) {
      t.dataset.ph = '1'; t.classList.add('ph-logo'); t.src = PH; } }, true);
}
