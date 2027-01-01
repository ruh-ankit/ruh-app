// Ruh — colour scan (Ankit 5 Dec 2026): point the phone camera at a fabric, the app shows the three nearest colours of our list with their
// codes. It sits in Production so everybody can use it. A camera changes with light, so this is a helper: the person picks the right one.
// The colour list (name, code, shade) comes from Master Links > Colours through public.ruh_colour_palette.
import { rpc } from './auth.js';
import { lang } from './words.js';
import { esc } from './core.js';

const W = {
  en: { step1: 'Step 1: scan white paper', step1Tip: 'Hold white paper in the box, in the same light.', scanW: 'Scan white paper', skip: 'Skip', wAgain: 'Set white again', white: 'Set white', whiteOk: 'White is set. Scans are now corrected for this light.', whiteBad: 'That is not white. Point at plain white paper.', whiteOn: 'White set', light: 'Light', use: 'Use this', close: 'Close', title: 'Colour scan', open: 'Open camera', scan: 'Scan colour', again: 'Scan again', photo: 'Take a photo', tip: 'Use daylight. Hold the cloth flat inside the box.', near: 'Nearest colours', seen: 'Camera saw', best: 'Closest', noCam: 'Camera did not open. Take a photo instead.', none: 'Colour list is not ready.', load: 'Loading…' },
  hi: { step1: 'स्टेप 1: सफ़ेद काग़ज़ स्कैन करें', step1Tip: 'उसी रोशनी में सफ़ेद काग़ज़ बॉक्स में रखें।', scanW: 'सफ़ेद काग़ज़ स्कैन करें', skip: 'छोड़ें', wAgain: 'सफ़ेद फिर सेट करें', white: 'सफ़ेद सेट करें', whiteOk: 'सफ़ेद सेट हो गया। अब स्कैन इस रोशनी के हिसाब से ठीक होंगे।', whiteBad: 'यह सफ़ेद नहीं है। सादे सफ़ेद काग़ज़ पर रखें।', whiteOn: 'सफ़ेद सेट है', light: 'लाइट', use: 'यही चुनें', close: 'बंद', title: 'रंग स्कैन', open: 'कैमरा खोलें', scan: 'रंग स्कैन करें', again: 'फिर स्कैन करें', photo: 'फोटो लें', tip: 'दिन की रोशनी में करें। कपड़ा बॉक्स में सीधा रखें।', near: 'सबसे पास के रंग', seen: 'कैमरे ने देखा', best: 'सबसे पास', noCam: 'कैमरा नहीं खुला। फोटो लेकर देखें।', none: 'रंगों की सूची तैयार नहीं है।', load: 'लोड हो रहा है…' },
  bn: { step1: 'ধাপ ১: সাদা কাগজ স্ক্যান করুন', step1Tip: 'একই আলোয় সাদা কাগজ বক্সে ধরুন।', scanW: 'সাদা কাগজ স্ক্যান করুন', skip: 'বাদ দিন', wAgain: 'সাদা আবার সেট করুন', white: 'সাদা সেট করুন', whiteOk: 'সাদা সেট হয়েছে। এখন স্ক্যান এই আলো অনুযায়ী ঠিক হবে।', whiteBad: 'এটি সাদা নয়। সাদা কাগজে ধরুন।', whiteOn: 'সাদা সেট আছে', light: 'লাইট', use: 'এটি নিন', close: 'বন্ধ', title: 'রং স্ক্যান', open: 'ক্যামেরা খুলুন', scan: 'রং স্ক্যান করুন', again: 'আবার স্ক্যান', photo: 'ছবি তুলুন', tip: 'দিনের আলোয় করুন। কাপড় বক্সে সোজা রাখুন।', near: 'সবচেয়ে কাছের রং', seen: 'ক্যামেরা দেখেছে', best: 'সবচেয়ে কাছের', noCam: 'ক্যামেরা খোলেনি। ছবি তুলে দেখুন।', none: 'রঙের তালিকা তৈরি নেই।', load: 'লোড হচ্ছে…' },
};
const w = (k) => (W[lang()] || W.en)[k] || W.en[k];
const CSS = `.rh-cs{display:grid;gap:12px;max-width:520px;margin:0 auto}.rh-cs .cs-cam{position:relative;border-radius:16px;overflow:hidden;background:#221B18;aspect-ratio:4/3}
.rh-cs video,.rh-cs .cs-cam img{width:100%;height:100%;object-fit:cover;display:block}.rh-cs .cs-box{position:absolute;left:50%;top:50%;width:34%;aspect-ratio:1;transform:translate(-50%,-50%);border:3px solid #fff;border-radius:14px;box-shadow:0 0 0 2000px rgba(0,0,0,.28)}
.rh-cs .cs-ph{position:absolute;inset:0;display:grid;place-content:center;color:#EDE6DC;font-size:14px;text-align:center;padding:16px}
.rh-cs .cs-row{display:flex;gap:12px;align-items:center;background:#fff;border:1px solid #EDE6DC;border-radius:14px;padding:10px 12px}.rh-cs .cs-sw{width:56px;height:56px;border-radius:12px;border:1px solid #D8CFC3;flex:none}
.rh-cs .cs-row b{font-size:17px}.rh-cs .cs-row .cs-code{margin-left:auto;font-size:22px;font-weight:700;color:var(--maroon)}.rh-cs .cs-row small{display:block;color:#8A7F76;font-size:12px}.rh-cs .cs-row.first{border-color:var(--maroon);border-width:2px}
.rh-cs h3{margin:4px 0 0;font-size:14px;color:var(--maroon)}.rh-cs input[type=file]{display:none}`;

// ---- colour maths: sRGB → CIE Lab, and the distance the eye sees (CIE76 is enough to rank near shades) ----
const lin = (v) => { const x = v / 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; };
export function lab([r, g, b]) {
  const R = lin(r), G = lin(g), B = lin(b);
  const f = (t) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116);
  const x = f((R * 0.4124 + G * 0.3576 + B * 0.1805) / 0.95047), y = f(R * 0.2126 + G * 0.7152 + B * 0.0722), z = f((R * 0.0193 + G * 0.1192 + B * 0.9505) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
export const hexRgb = (h) => { const s = String(h || '').replace('#', ''); return [0, 2, 4].map((i) => parseInt(s.slice(i, i + 2), 16) || 0); };
// ---- white balance: one scan of white paper tells how this light and this camera shift colours; every scan after is corrected by it ----
const WK = 'ruh.cs.white';
export const whiteGet = () => { try { const v = JSON.parse(localStorage.getItem(WK) || 'null'); return v && Array.isArray(v.g) && Date.now() - v.at < 12 * 3600e3 ? v.g : null; } catch { return null; } };
/** gains from a scan of white paper, or null when what was scanned is clearly not white */
export function whiteGains(rgb) { const mx = Math.max(...rgb), mn = Math.min(...rgb); if (mx < 90 || mn / mx < 0.55) return null; return rgb.map((v) => Math.min(3, Math.max(0.4, 245 / Math.max(v, 1)))); }
export const whiteSet = (g) => { try { localStorage.setItem(WK, JSON.stringify({ g, at: Date.now() })); } catch { /* private mode */ } };
export const applyWhite = (rgb, g) => (g ? rgb.map((v, i) => Math.max(0, Math.min(255, Math.round(v * g[i])))) : rgb);
/** the n nearest colours of the list to this camera colour */
export function nearest(rgb, list, n = 3) {
  const a = lab(rgb);
  const ca = Math.hypot(a[1], a[2]), ha = Math.atan2(a[2], a[1]);
  return list.map((c) => { const b = c.lab || (c.lab = lab(hexRgb(c.hex))); const cb = Math.hypot(b[1], b[2]); let dh = Math.abs(ha - Math.atan2(b[2], b[1])); if (dh > Math.PI) dh = 2 * Math.PI - dh;
    // light / dark counts half; the two colour axes count full; a different hue costs extra when both are real colours (not grey, white or black)
    const hue = ca > 12 && cb > 12 ? dh * Math.min(ca, cb) * 0.9 : 0;
    return { ...c, d: Math.hypot((a[0] - b[0]) * 0.5, a[1] - b[1], a[2] - b[2]) + hue }; }).sort((x, y) => x.d - y.d).slice(0, n);
}
/** the middle of a picture as one colour (median of each channel, so a thread or a shine does not pull it) */
export function centreColour(src, sw, sh) {
  const cv = document.createElement('canvas'), k = 64; cv.width = k; cv.height = k;
  const side = Math.min(sw, sh) * 0.3, cx = cv.getContext('2d', { willReadFrequently: true });
  cx.drawImage(src, (sw - side) / 2, (sh - side) / 2, side, side, 0, 0, k, k);
  const d = cx.getImageData(0, 0, k, k).data, ch = [[], [], []];
  for (let i = 0; i < d.length; i += 4) { ch[0].push(d[i]); ch[1].push(d[i + 1]); ch[2].push(d[i + 2]); }
  const n = ch[0].length, lum = ch[0].map((_, i) => 0.2126 * ch[0][i] + 0.7152 * ch[1][i] + 0.0722 * ch[2][i]), idx = lum.map((_, i) => i).sort((x, y) => lum[x] - lum[y]).slice(Math.floor(n * 0.2), Math.ceil(n * 0.8));
  return ch.map((a) => Math.round(idx.reduce((t, i) => t + a[i], 0) / idx.length));
}

const toastLite = (el, msg) => { const t = document.createElement('div'); t.textContent = msg; t.dataset.cstoast = '1'; t.style.cssText = 'background:#221B18;color:#fff;border-radius:12px;padding:10px 14px;font-size:14px'; el.prepend(t); setTimeout(() => t.remove(), 4000); };
let ST = null;   // { list, stream, res, shot }
export function stopColourScan() { if (ST && ST.stream) { ST.stream.getTracks().forEach((t) => t.stop()); ST.stream = null; } }
const rgbCss = (c) => `rgb(${c[0]},${c[1]},${c[2]})`;
function html() {
  const r = ST.res, need = ST.needWhite;
  return `${need ? `<div class="cs-row first" data-csstep1 style="background:#FFFDF7"><span style="flex:1"><b>${esc(w('step1'))}</b><small>${esc(w('step1Tip'))}</small></span><button data-csskip style="min-height:44px">${esc(w('skip'))}</button></div>` : ''}
    <div class="cs-cam" data-cscam>${ST.shot ? `<img src="${ST.shot}" alt="">` : '<video playsinline muted autoplay></video>'}${ST.stream || ST.shot ? '<i class="cs-box"></i>' : `<div class="cs-ph">${esc(ST.err || (need ? w('step1Tip') : w('tip')))}</div>`}</div>
    ${ST.stream ? `<button class="big btn-main" data-csgo>${esc(need ? w('scanW') : w('scan'))}</button>` : `<button class="big btn-main" data-csopen>${esc(need ? w('scanW') : w(r ? 'again' : 'open'))}</button>`}
    <label class="big" style="display:grid;place-content:center;text-align:center;cursor:pointer" data-csfilebtn><span>${esc(w('photo'))}</span><input type="file" accept="image/*" capture="environment" data-csfile></label>
    ${need ? '' : `<p class="muted" style="margin:0">${esc(w('tip'))}</p>`}
    ${!need ? `<div class="cs-row" data-cswhite><span style="flex:1"><b>${esc(whiteGet() ? w('whiteOn') : w('white'))}</b></span><button data-cswagain style="min-height:44px">${esc(w('wAgain'))}</button></div>` : ''}
    ${r ? `<h3>${esc(w('near'))}</h3><div class="cs-row" data-csseen><i class="cs-sw" style="background:${rgbCss(r.rgb)}"></i><span><b>${esc(w('seen'))}</b></span></div>
      ${r.hits.map((c, i) => `<div class="cs-row${i ? '' : ' first'}" data-cshit="${esc(c.c)}"><i class="cs-sw" style="background:${esc(c.hex)}"></i><span><b>${esc(c.n)}</b>${i ? '' : `<small>${esc(w('best'))}</small>`}</span><span class="cs-code">${esc(c.c)}</span>${ST.onPick ? `<button class="btn-main" data-cspick="${esc(c.c)}" style="min-height:44px">${esc(w('use'))}</button>` : ''}</div>`).join('')}` : ''}`;
}
function paint(el) {
  el.innerHTML = html();
  const v = el.querySelector('video'); if (v && ST.stream) { v.srcObject = ST.stream; v.play().catch(() => {}); }
  const result = (raw, shot) => {
    if (ST.needWhite) {   // step 1: this scan is the white paper
      const g = whiteGains(raw); stopColourScan(); ST.shot = ''; ST.res = null;
      if (!g) { paint(el); return toastLite(el, w('whiteBad')); }
      whiteSet(g); ST.needWhite = false; paint(el); return toastLite(el, w('whiteOk')); }
    const rgb = applyWhite(raw, whiteGet()); ST.res = { raw, rgb, hits: nearest(rgb, ST.list, 5) }; ST.shot = shot || ''; stopColourScan(); paint(el); };
  const sk = el.querySelector('[data-csskip]'); if (sk) sk.onclick = () => { ST.needWhite = false; paint(el); };
  const wa = el.querySelector('[data-cswagain]'); if (wa) wa.onclick = () => { stopColourScan(); ST.needWhite = true; ST.res = null; ST.shot = ''; paint(el); };
  const o = el.querySelector('[data-csopen]'); if (o) o.onclick = async () => { ST.err = ''; ST.shot = '';
    try { ST.stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 } }, audio: false }); } catch { ST.stream = null; ST.err = w('noCam'); }
    paint(el); };
  const g = el.querySelector('[data-csgo]'); if (g) g.onclick = () => { const vid = el.querySelector('video'); if (!vid || !vid.videoWidth) return;
    const cv = document.createElement('canvas'); cv.width = vid.videoWidth; cv.height = vid.videoHeight; cv.getContext('2d').drawImage(vid, 0, 0);
    result(centreColour(vid, vid.videoWidth, vid.videoHeight), cv.toDataURL('image/jpeg', 0.7)); };
  el.querySelectorAll('[data-cspick]').forEach((b) => b.onclick = () => { const c = ST.list.find((x) => x.c === b.dataset.cspick); const cb = ST.onPick; if (c && cb) cb(c); });
  const f = el.querySelector('[data-csfile]'); if (f) f.onchange = () => { const file = f.files && f.files[0]; if (!file) return; const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => { result(centreColour(im, im.naturalWidth, im.naturalHeight), url); }; im.onerror = () => URL.revokeObjectURL(url); im.src = url; };
}
/** the colour scan screen inside a page (Production > Colour scan) */
export async function mountColourScan(root, opt = {}) {
  if (!document.getElementById('rh-cscss')) { const st = document.createElement('style'); st.id = 'rh-cscss'; st.textContent = CSS; document.head.appendChild(st); }
  stopColourScan(); root.innerHTML = `<div class="rh-cs" data-csroot><p class="muted">${esc(w('load'))}</p></div>`; const el = root.firstChild;
  let list = []; try { list = await rpc('ruh_colour_palette'); } catch { list = []; }
  ST = { list: Array.isArray(list) ? list.filter((c) => c && c.hex && c.c) : [], stream: null, res: null, shot: '', err: '', onPick: opt.onPick || null, needWhite: !whiteGet() };
  if (!ST.list.length) { el.innerHTML = `<p class="muted">${esc(w('none'))}</p>`; return; }
  paint(el);
}
/** the colour scan over a page, to pick a colour for a form (New PO): onPick gets { n: name, c: code, hex } */
export function openColourPick(onPick) {
  if (document.querySelector('.rh-cspick')) return;
  const el = document.createElement('div'); el.className = 'rh-cspick'; el.style.cssText = 'position:fixed;inset:0;z-index:80;background:#FAF6F0;overflow:auto;padding:12px;display:grid;gap:10px;align-content:start';
  el.innerHTML = `<div style="display:flex;justify-content:space-between;align-items:center;max-width:520px;width:100%;margin:0 auto"><b style="font-size:18px">${esc(w('title'))}</b><button data-csx>${esc(w('close'))}</button></div><div data-cshost></div>`;
  const shut = () => { stopColourScan(); el.remove(); };
  el.querySelector('[data-csx]').onclick = shut; document.body.appendChild(el);
  mountColourScan(el.querySelector('[data-cshost]'), { onPick: (c) => { shut(); onPick(c); } });
}
