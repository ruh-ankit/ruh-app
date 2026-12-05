// Ruh — colour scan (Ankit 5 Dec 2026): point the phone camera at a fabric, the app shows the three nearest colours of our list with their
// codes. It sits in Production so everybody can use it. A camera changes with light, so this is a helper: the person picks the right one.
// The colour list (name, code, shade) comes from Master Links > Colours through public.ruh_colour_palette.
import { rpc } from './auth.js';
import { lang } from './words.js';
import { esc } from './core.js';

const W = {
  en: { title: 'Colour scan', open: 'Open camera', scan: 'Scan colour', again: 'Scan again', photo: 'Take a photo', tip: 'Use daylight. Hold the cloth flat inside the box.', near: 'Nearest colours', seen: 'Camera saw', best: 'Closest', noCam: 'Camera did not open. Take a photo instead.', none: 'Colour list is not ready.', load: 'Loading…' },
  hi: { title: 'रंग स्कैन', open: 'कैमरा खोलें', scan: 'रंग स्कैन करें', again: 'फिर स्कैन करें', photo: 'फोटो लें', tip: 'दिन की रोशनी में करें। कपड़ा बॉक्स में सीधा रखें।', near: 'सबसे पास के रंग', seen: 'कैमरे ने देखा', best: 'सबसे पास', noCam: 'कैमरा नहीं खुला। फोटो लेकर देखें।', none: 'रंगों की सूची तैयार नहीं है।', load: 'लोड हो रहा है…' },
  bn: { title: 'রং স্ক্যান', open: 'ক্যামেরা খুলুন', scan: 'রং স্ক্যান করুন', again: 'আবার স্ক্যান', photo: 'ছবি তুলুন', tip: 'দিনের আলোয় করুন। কাপড় বক্সে সোজা রাখুন।', near: 'সবচেয়ে কাছের রং', seen: 'ক্যামেরা দেখেছে', best: 'সবচেয়ে কাছের', noCam: 'ক্যামেরা খোলেনি। ছবি তুলে দেখুন।', none: 'রঙের তালিকা তৈরি নেই।', load: 'লোড হচ্ছে…' },
};
const w = (k) => (W[lang()] || W.en)[k] || W.en[k];
const CSS = `.rh-cs{display:grid;gap:12px;max-width:520px;margin:0 auto}.rh-cs .cs-cam{position:relative;border-radius:16px;overflow:hidden;background:#221B18;aspect-ratio:4/3}
.rh-cs video,.rh-cs .cs-cam img{width:100%;height:100%;object-fit:cover;display:block}.rh-cs .cs-box{position:absolute;left:50%;top:50%;width:34%;aspect-ratio:1;transform:translate(-50%,-50%);border:3px solid #fff;border-radius:14px;box-shadow:0 0 0 2000px rgba(0,0,0,.28)}
.rh-cs .cs-ph{position:absolute;inset:0;display:grid;place-content:center;color:#EDE6DC;font-size:14px;text-align:center;padding:16px}
.rh-cs .cs-row{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid #EDE6DC;border-radius:14px;padding:10px 12px}.rh-cs .cs-sw{width:56px;height:56px;border-radius:12px;border:1px solid #D8CFC3;flex:none}
.rh-cs .cs-row b{font-size:17px}.rh-cs .cs-row .cs-code{margin-left:auto;font-size:22px;font-weight:700;color:#6B1E2E}.rh-cs .cs-row small{display:block;color:#8A7F76;font-size:12px}.rh-cs .cs-row.first{border-color:#6B1E2E;border-width:2px}
.rh-cs h3{margin:4px 0 0;font-size:14px;color:#6B1E2E}.rh-cs input[type=file]{display:none}`;

// ---- colour maths: sRGB → CIE Lab, and the distance the eye sees (CIE76 is enough to rank near shades) ----
const lin = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
export function lab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const hexRgb = (h) => { const s = String(h || '').replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) || 0); };
/** the n nearest colours of the list to this camera colour */
export function nearest(rgb, list, n = 3) {
  const a = lab(rgb);
  return list.map((c) => { const b = c.lab || (c.lab = lab(hexRgb(c.hex))); return { ...c, d: Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) }; }).sort((x, y) => x.d - y.d).slice(0, n);
}
/** the middle of a picture as one colour (median of each channel, so a thread or a shine does not pull it) */
export function centreColour(src, sw, sh) {
  const cv = document.createElement('canvas'), k = 64; cv.width = k; cv.height = k;
  const side = Math.min(sw, sh) * 0.3, cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(src, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, k, k);
  const d = cx.getImageData(0, 0, k, k).data, ch = [[], [], []];
  for (let i = 0; i < d.length; i += 4) { ch[0].push(d[i]); ch[1].push(d[i + 1]); ch[2].push(d[i + 2]); }
  return ch.map((a) => { a.sort((x, y) => x - y); return a[a.length >> 1]; });
}

let ST = null;   // { list, stream, res, shot }
export function stopColourScan() { if (ST && ST.stream) { ST.stream.getTracks().forEach((t) => t.stop()); ST.stream = null; } }
const rgbCss = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
function html() {
  const r = ST.res;
  return `<div class="cs-cam" data-cscam>${ST.shot ? `<img src="${ST.shot}" alt="">` : '<video playsinline muted autoplay></video>'}${ST.stream || ST.shot ? '<i class="cs-box"></i>' : `<div class="cs-ph">${esc(ST.err || w('tip'))}</div>`}</div>
    ${ST.stream ? `<button class="big btn-main" data-csgo>${esc(w('scan'))}</button>` : `<button class="big btn-main" data-csopen>${esc(w(r ? 'again' : 'open'))}</button>`}
    <label class="big" style="display:grid;place-content:center;text-align:center;cursor:pointer" data-csfilebtn><span>${esc(w('photo'))}</span><input type="file" accept="image/*" capture="environment" data-csfile></label>
    <p class="muted" style="margin:0">${esc(w('tip'))}</p>
    ${r ? `<h3>${esc(w('near'))}</h3><div class="cs-row" data-csseen><i class="cs-sw" style="background:${rgbCss(r.rgb)}"></i><span><b>${esc(w('seen'))}</b></span></div>
      ${r.hits.map((c, i) => `<div class="cs-row${i ? '' : ' first'}" data-cshit="${esc(c.c)}"><i class="cs-sw" style="background:${esc(c.hex)}"></i><span><b>${esc(c.n)}</b>${i ? '' : `<small>${esc(w('best'))}</small>`}</span><span class="cs-code">${esc(c.c)}</span></div>`).join('')}` : ''}`;
}
function paint(el) {
  el.innerHTML = html();
  const v = el.querySelector('video'); if (v && ST.stream) { v.srcObject = ST.stream; v.play().catch(() => {}); }
  const result = (rgb, shot) => { ST.res = { rgb, hits: nearest(rgb, ST.list, 3) }; ST.shot = shot || ''; stopColourScan(); paint(el); };
  const o = el.querySelector('[data-csopen]'); if (o) o.onclick = async () => { ST.err = ''; ST.shot = '';
    try { ST.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' } }, audio: false }); } catch { ST.stream = null; ST.err = w('noCam'); }
    paint(el); };
  const g = el.querySelector('[data-csgo]'); if (g) g.onclick = () => { const vid = el.querySelector('video'); if (!vid || !vid.videoWidth) return;
    const cv = document.createElement('canvas'); cv.width = vid.videoWidth; cv.height = vid.videoHeight; cv.getContext('2d').drawImage(vid, 0, 0);
    result(centreColour(vid, vid.videoWidth, vid.videoHeight), cv.toDataURL('image/jpeg', 0.7)); };
  const f = el.querySelector('[data-csfile]'); if (f) f.onchange = () => { const file = f.files && f.files[0]; if (!file) return; const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { result(centreColour(im, im.naturalWidth, im.naturalHeight), url); }; im.onerror = () => URL.revokeObjectURL(url); im.src = url; };
}
/** the colour scan screen inside a page (Production > Colour scan) */
export async function mountColourScan(root) {
  if (!document.getElementById('rh-cscss')) { const st = document.createElement('style'); st.id = 'rh-cscss'; st.textContent = CSS; document.head.appendChild(st); }
  stopColourScan(); root.innerHTML = `<div class="rh-cs" data-csroot><p class="muted">${esc(w('load'))}</p></div>`; const el = root.firstChild;
  let list = []; try { list = await rpc('ruh_colour_palette'); } catch { list = []; }
  ST = { list: Array.isArray(list) ? list.filter((c) => c && c.hex && c.c) : [], stream: null, res: null, shot: '', err: '' };
  if (!ST.list.length) { el.innerHTML = `<p class="muted">${esc(w('none'))}</p>`; return; }
  paint(el);
}
