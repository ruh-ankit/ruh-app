// Ruh — barcode / QR scan (Ankit, 2 Dec 2026). openScan({ onCode }) opens the camera and reads the tag; each read calls onCode(text) and
// shows its answer line. Where the phone cannot read codes with the camera, the box below still works: a hand scanner types into it, or staff type the code.
// The same code is not read twice in a row within 2 seconds, so one tag = one piece.
import { pick } from './words.js';
import { esc } from './core.js';

const W = {
  en: { title: 'Scan tag', close: 'Done', aim: 'Hold the tag in front of the camera.', type: 'Or type the design number', add: 'Add', noCam: 'No camera scan on this phone. Type the code.' },
  hi: { title: 'टैग स्कैन करें', close: 'हो गया', aim: 'टैग को कैमरे के सामने रखें।', type: 'या डिज़ाइन नंबर लिखें', add: 'जोड़ें', noCam: 'इस फ़ोन में कैमरा स्कैन नहीं है। कोड लिखें।' },
  bn: { title: 'ট্যাগ স্ক্যান করুন', close: 'হয়ে গেছে', aim: 'ট্যাগ ক্যামেরার সামনে ধরুন।', type: 'অথবা ডিজাইন নম্বর লিখুন', add: 'যোগ করুন', noCam: 'এই ফোনে ক্যামেরা স্ক্যান নেই। কোড লিখুন।' } };
const L = pick(W);
const CSS = `.sc-wrap{position:fixed;inset:0;z-index:70;background:#1f1a17;color:#fff;display:grid;grid-template-rows:auto 1fr auto;gap:8px;padding:12px}
.sc-top{display:flex;justify-content:space-between;align-items:center}.sc-top button{min-height:44px}.sc-vid{width:100%;height:100%;object-fit:cover;border-radius:12px;background:#000;min-height:0}
.sc-bot{display:grid;gap:8px}.sc-row{display:flex;gap:8px}.sc-row{align-items:center}.sc-row input{flex:1;min-height:48px;height:48px;font-size:16px}.sc-wrap.nocam{grid-template-rows:auto auto 1fr}.sc-row button{min-height:48px;color:#fff;background:rgba(255,255,255,.16)}.sc-msg{min-height:24px;font-weight:600}.sc-msg.bad{color:#ffb4a8}.sc-log{max-height:96px;overflow:auto;font-size:13px;opacity:.85}`;

export async function openScan({ onCode, onClose }) {
  if (!document.getElementById('sc-css')) { const st = document.createElement('style'); st.id = 'sc-css'; st.textContent = CSS; document.head.appendChild(st); }
  const el = document.createElement('div'); el.className = 'sc-wrap';
  el.innerHTML = `<div class="sc-top"><b>${esc(L('title'))}</b><button class="btn-main" data-sc-close>${esc(L('close'))}</button></div><video class="sc-vid" playsinline muted></video>
    <div class="sc-bot"><div class="sc-msg" data-sc-msg>${esc(L('aim'))}</div><div class="sc-row"><input data-sc-in placeholder="${esc(L('type'))}" autocomplete="off" autocapitalize="characters"><button data-sc-add>${esc(L('add'))}</button></div><div class="sc-log" data-sc-log></div></div>`;
  document.body.appendChild(el);
  const vid = el.querySelector('video'), msg = el.querySelector('[data-sc-msg]'), log = el.querySelector('[data-sc-log]'), inp = el.querySelector('[data-sc-in]');
  let stream = null, on = true, last = '', lastAt = 0, busy = false;
  const say = (t, bad) => { msg.textContent = t; msg.classList.toggle('bad', !!bad); const d = document.createElement('div'); d.textContent = t; log.prepend(d); };
  const got = async (code) => { code = String(code || '').trim(); const now = Date.now(); if (!code || busy || (code === last && now - lastAt < 2000)) return;
    last = code; lastAt = now; busy = true;
    try { const r = await onCode(code); if (r && r.text) say(r.text, r.bad); if (navigator.vibrate) navigator.vibrate(r && r.bad ? [60, 60, 60] : 60); } catch (_) { say(code, true); } busy = false; };
  const stop = () => { on = false; if (stream) stream.getTracks().forEach((t) => t.stop()); el.remove(); if (onClose) { try { onClose(); } catch (_) { } } };
  el.querySelector('[data-sc-close]').onclick = stop;
  const typed = () => { const v = inp.value; inp.value = ''; last = ''; got(v); inp.focus(); };
  el.querySelector('[data-sc-add]').onclick = typed; inp.onkeydown = (e) => { if (e.key === 'Enter') typed(); };
  try {
    if (!('BarcodeDetector' in window) || !navigator.mediaDevices) throw new Error('no detector');
    const det = new window.BarcodeDetector();
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false });
    if (!on) { stream.getTracks().forEach((t) => t.stop()); return el; }
    vid.srcObject = stream; await vid.play();
    const tick = async () => { if (!on) return; try { const codes = await det.detect(vid); if (codes && codes[0]) await got(codes[0].rawValue); } catch (_) { /* frame not ready */ } setTimeout(tick, 250); };
    tick();
  } catch (_) { vid.remove(); el.classList.add('nocam'); msg.textContent = L('noCam'); msg.classList.add('bad'); inp.focus(); }
  return el;
}
