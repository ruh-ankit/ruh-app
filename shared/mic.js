// Speak into any text box: a mic button that fills the field using the phone's built-in speech-to-text.
// Works in the app itself on Android/Chrome; on phones that don't support it the button simply doesn't show
// (the keyboard's own mic still works). Language follows the app (English / Hindi / Bengali). (9 Dec 2026)
import { lang } from './words.js';

const SR = typeof window !== 'undefined' ? (window.SpeechRecognition || window.webkitSpeechRecognition) : null;
const LANGMAP = { en: 'en-IN', hi: 'hi-IN', bn: 'bn-IN' };

export const micOk = () => !!SR;
// render next to an input/textarea; sel is a CSS selector for that field (e.g. '#tt')
export const micBtn = (sel) => SR ? `<button type="button" class="rh-mic" data-mic="${sel}" aria-label="Speak">\u{1F3A4}</button>` : '';

let rec = null, active = null;
function stop() { if (active) active.btn.classList.remove('on'); active = null; try { if (rec) rec.stop(); } catch { } rec = null; }
function start(btn) {
  const el = document.querySelector(btn.dataset.mic); if (!el) return;
  if (active) { stop(); return; }                       // tapping again stops listening
  try { rec = new SR(); } catch { return; }
  rec.lang = LANGMAP[lang()] || 'en-IN'; rec.interimResults = true; rec.continuous = false;
  active = { el, btn, base: el.value ? el.value.replace(/\s*$/, '') + ' ' : '' };
  btn.classList.add('on');
  rec.onresult = (e) => { let t = ''; for (let i = 0; i < e.results.length; i++) t += e.results[i][0].transcript;
    el.value = (active.base + t).slice(0, el.maxLength > 0 ? el.maxLength : 100000); el.dispatchEvent(new Event('input', { bubbles: true })); };
  rec.onerror = stop; rec.onend = stop;
  try { rec.start(); } catch { stop(); }
}

if (typeof document !== 'undefined' && !window.__ruhMic) {
  window.__ruhMic = 1;
  document.addEventListener('click', (e) => { const b = e.target.closest && e.target.closest('[data-mic]'); if (!b) return; e.preventDefault(); e.stopPropagation(); start(b); }, true);
  const s = document.createElement('style'); s.id = 'rh-mic-css';
  s.textContent = '.rh-mic{border:0;background:#FBF4E8;color:var(--maroon);border-radius:50%;width:40px;height:40px;font-size:18px;line-height:1;cursor:pointer;flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center}.rh-mic.on{background:var(--maroon);color:#fff;animation:rhmic 1s ease-in-out infinite}@keyframes rhmic{0%,100%{opacity:1}50%{opacity:.5}}';
  document.head.appendChild(s);
}
