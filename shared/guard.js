// GUARD for the outside doors (/c/ customers, /a/ agents, /v/ vendors) — Ankit 6 Dec 2026 12:22: a customer may pass his
// login to a competitor. Four parts:
//   1. one login, one phone  — devId() is a random id kept on THIS phone (not under "ruh." so sign-out does not wipe it);
//      the sign-in door sends it and the server lets a login in only on the phone it first used (new phone = staff approve).
//   2. one session at a time — done by the door on the server (the older session is signed out).
//   3. watermark             — the shop's name and mobile, faint, across the whole screen, so a screenshot shows whose it is.
//   4. no image download     — no long-press save, no right-click, no drag on photos. (A screenshot cannot be stopped: see 3.)
const DK = 'ruh-device', MK = 'ruh-mark';
export function devId() {
  try { let d = localStorage.getItem(DK);
    if (!d || !/^[A-Za-z0-9-]{16,80}$/.test(d)) { d = (crypto.randomUUID ? crypto.randomUUID() : Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, '0')).join('')); localStorage.setItem(DK, d); }
    return d; } catch { return ''; }   // private mode with storage off: the server refuses (fail closed)
}
export function devLabel() { const u = navigator.userAgent || '';
  const os = /iPhone|iPad/.test(u) ? 'iPhone' : /Android/.test(u) ? 'Android' : /Windows/.test(u) ? 'Windows' : /Mac/.test(u) ? 'Mac' : 'Other';
  const br = /Edg\//.test(u) ? 'Edge' : /Chrome\//.test(u) ? 'Chrome' : /Safari\//.test(u) ? 'Safari' : /Firefox\//.test(u) ? 'Firefox' : 'Browser';
  return `${os} · ${br}`; }
/** what every sign-in sends along with the mobile and PIN */
export const devFields = () => ({ device: devId(), label: devLabel() });
export const putMark = (t) => { try { if (t) localStorage.setItem(MK, String(t).slice(0, 80)); } catch { /* full */ } };
export const WORDS = {
  en: { device: 'New phone. Call Ruh to allow it.', update: 'Close the app and open it again.' },
  hi: { device: 'नया फ़ोन। चालू कराने के लिए रूह को फ़ोन करें।', update: 'ऐप बंद करके फिर खोलें।' },
  bn: { device: 'নতুন ফোন। চালু করতে রুহ-কে ফোন করুন।', update: 'অ্যাপ বন্ধ করে আবার খুলুন।' },
  gu: { device: 'નવો ફોન. ચાલુ કરાવવા રૂહને ફોન કરો.', update: 'એપ બંધ કરીને ફરી ખોલો.' },
};
export const guardWord = (code, lg) => (WORDS[lg] || WORDS.en)[code] || '';

/** after sign-in: the faint mark over the whole screen + no saving of photos */
export function installGuard() {
  if (document.getElementById('rh-guard')) return;
  let mark = 'Ruh'; try { mark = localStorage.getItem(MK) || 'Ruh'; } catch { /* keep */ }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="300" height="190"><text x="150" y="95" text-anchor="middle" transform="rotate(-24 150 95)" font-family="Inter,Arial,sans-serif" font-size="14" font-weight="600" fill="#6B1E2E" fill-opacity="0.11">${esc(mark)}</text></svg>`;
  const st = document.createElement('style'); st.id = 'rh-guard';
  st.textContent = `#rh-wm{position:fixed;inset:0;z-index:2147483000;pointer-events:none;background-image:url("data:image/svg+xml;utf8,${encodeURIComponent(svg)}");background-repeat:repeat}
img{-webkit-touch-callout:none;-webkit-user-drag:none;user-select:none;-webkit-user-select:none}@media print{#rh-wm{position:fixed}}`;
  document.head.appendChild(st);
  const put = () => { if (!document.getElementById('rh-wm')) { const w = document.createElement('div'); w.id = 'rh-wm'; w.setAttribute('aria-hidden', 'true'); document.body.appendChild(w); } };
  put(); new MutationObserver(put).observe(document.body, { childList: true });   // put back if a screen change or a person removes it
  const stop = (e) => { if (e.target && e.target.closest && e.target.closest('img, picture, [data-pic], .ph')) e.preventDefault(); };
  document.addEventListener('contextmenu', stop, true); document.addEventListener('dragstart', stop, true);
}
