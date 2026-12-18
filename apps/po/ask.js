// Ask Ruh "?" inside the PO app (live ruhAsk): type or say a question in English, Hindi, Bengali or Hinglish → the answer from
// Master Links → Help in the person's language (server: public.ruh_po_ask, same matching as live). No answer → kept for Ankit.
// Panel = shared bottom sheet (rh-sheet + card); the mic shows only where the phone has speech typing (Chrome / Android).
import { rpc } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { askNumbers } from './po_answers.js';   // PO phase 3: number questions answered on the phone

const W = {
  en: { ask: 'Ask Ruh', ph: 'Type your question', go: 'Ask', speak: 'Speak', close: 'Close', wait: 'Looking…', none: 'No answer yet. Sent to Ankit.',
    short: 'Type a little more', busy: 'Too many questions. Try in a minute.', err: 'No connection. Try again.' },
  hi: { ask: 'रूह से पूछें', ph: 'अपना सवाल लिखें', go: 'पूछें', speak: 'बोलें', close: 'बंद', wait: 'ढूँढ रहे हैं…', none: 'अभी जवाब नहीं। अंकित को भेजा।',
    short: 'थोड़ा और लिखें', busy: 'बहुत सवाल। एक मिनट बाद पूछें।', err: 'कनेक्शन नहीं। फिर कोशिश करें।' },
  bn: { ask: 'রুহকে জিজ্ঞেস', ph: 'আপনার প্রশ্ন লিখুন', go: 'জিজ্ঞেস', speak: 'বলুন', close: 'বন্ধ', wait: 'খুঁজছি…', none: 'এখনও উত্তর নেই। অঙ্কিতকে পাঠানো হল।',
    short: 'আর একটু লিখুন', busy: 'অনেক প্রশ্ন। এক মিনিট পরে।', err: 'সংযোগ নেই। আবার চেষ্টা করুন।' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** avatar-menu line (Look Spec: help in the avatar menu, not the header) */
export const askItem = () => ({ label: '? ' + L('ask'), attr: 'id="oask"' });

/** wire the "?" button: opens the panel over the screen; the screen behind is never redrawn, so nothing typed there is lost */
export function wireAsk(root, call = rpc, ctx = null) {
  const b = root.querySelector('#oask'); if (!b) return;
  b.onclick = () => openAsk(call, ctx);
}

/** ctx() = { d, s, today } — the PO data on the phone: number questions ("how much pending from Bright") are answered from it first */
export function openAsk(call = rpc, ctx = null) {
  document.querySelector('.po-ask')?.remove();
  const Rec = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const ov = document.createElement('div'); ov.className = 'rh-sheet po-ask noprint';
  ov.innerHTML = `<div class="card" role="dialog" aria-label="${esc(L('ask'))}" style="max-width:560px;width:calc(100% - 24px);justify-self:center">
    <b>${esc(L('ask'))}</b>
    <div class="bar"><input id="aq" style="flex:1 1 200px;width:auto" maxlength="200" placeholder="${esc(L('ph'))}" autocomplete="off">
      ${Rec ? `<button id="amic" class="chip" title="${esc(L('speak'))}" aria-label="${esc(L('speak'))}">🎤</button>` : ''}</div>
    <div id="aans" aria-live="polite"></div>
    <div class="bar"><button id="ago" class="btn-main">${esc(L('go'))}</button><button id="ax">${esc(L('close'))}</button></div></div>`;
  document.body.appendChild(ov);
  const q = ov.querySelector('#aq'), out = ov.querySelector('#aans'), go = ov.querySelector('#ago');
  const close = () => ov.remove();
  ov.onclick = (e) => { if (e.target === ov) close(); };
  ov.querySelector('#ax').onclick = close;
  const show = (html, bad) => { out.innerHTML = html ? `<div class="${bad ? 'msg' : 'muted'}" style="white-space:pre-line;line-height:1.5">${html}</div>` : ''; };
  let busy = false;
  const ask = async () => {
    const t = q.value.trim(); if (busy) return;
    if (t.length < 2) { show(esc(L('short')), true); return; }
    { let a = null; try { a = ctx ? askNumbers(t, ctx(), lang()) : null; } catch { a = null; }
      if (a) { const [h, ...rest] = a.split('\n'); show(`<b>${esc(h)}</b>\n${esc(rest.join('\n'))}`); return; } }
    busy = true; go.disabled = true; show(esc(L('wait')));
    try {
      const r = await call('ruh_po_ask', { p_q: t, p_lang: lang() });
      if (r && r.ok && r.a) show(`<b>${esc(r.q || '')}</b>\n${esc(r.a)}`);
      else if (r && r.ok && r.none) show(esc(L('none')));
      else show(esc(L(r && r.code === 'busy' ? 'busy' : r && r.code === 'short' ? 'short' : 'err')), true);
    } catch { show(esc(L('err')), true); }
    busy = false; go.disabled = false;
  };
  go.onclick = ask;
  q.onkeydown = (e) => { if (e.key === 'Enter') ask(); };
  const mic = ov.querySelector('#amic');
  let hearing = null;   // audit #52: one listening at a time; it stops when the panel is closed
  if (mic && Rec) mic.onclick = () => {
    if (hearing) return;
    try {
      const r = new Rec(); hearing = r; r.onend = r.onerror = () => { hearing = null; }; r.lang = { hi: 'hi-IN', bn: 'bn-IN' }[lang()] || 'en-IN'; r.interimResults = false; r.maxAlternatives = 1;
      r.onresult = (e) => { if (!ov.isConnected) { try { r.abort(); } catch { /* gone */ } return; } q.value = e.results[0][0].transcript; ask(); };
      r.start();
    } catch { hearing = null; /* no speech on this phone: typing still works */ }
  };
  setTimeout(() => q.focus(), 30);
  return ov;
}
