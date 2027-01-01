// "Ask for a change" — a staff member flags saved data that looks wrong; it goes to the one approvals
// inbox (core.approvals via ruh_<app>_fix) so the Super Admin decides. No data is changed by the request. (8 Dec 2026)
import { rpc } from './auth.js';
import { toast } from './ui.js';
import { lang } from './words.js';

const W = {
  en: { ask: 'Ask for a change', what: 'What is wrong? (bill no., name…)', why: 'What should change?', send: 'Send', sent: 'Sent for approval', cancel: 'Cancel', need: 'Please type what is wrong.' },
  hi: { ask: 'बदलाव के लिए कहें', what: 'क्या ग़लत है? (बिल नं., नाम…)', why: 'क्या बदलना चाहिए?', send: 'भेजें', sent: 'मंज़ूरी के लिए भेजा', cancel: 'रद्द', need: 'क्या ग़लत है, लिखें।' },
  bn: { ask: 'পরিবর্তন চান', what: 'কী ভুল? (বিল নং, নাম…)', why: 'কী বদলানো উচিত?', send: 'পাঠান', sent: 'অনুমোদনের জন্য পাঠানো', cancel: 'বাতিল', need: 'কী ভুল লিখুন।' },
};
export const askChangeLabel = () => (W[lang()] || W.en).ask;

// fn(ref, reason) should call the app's own ruh_<app>_fix RPC and return its result
export function askChange(fn) {
  const w = W[lang()] || W.en;
  const el = document.createElement('div'); el.className = 'rh-sheet'; el.dataset.acask = '1';
  el.innerHTML = `<div class="card"><p style="margin:0 0 4px"><b>${w.ask}</b></p>
    <input id="ac-what" placeholder="${w.what}" style="width:100%;margin:8px 0 0;padding:11px;border:1px solid #D9C9B2;border-radius:10px;font-size:15px">
    <textarea id="ac-why" placeholder="${w.why}" rows="3" style="width:100%;margin:8px 0 0;padding:11px;border:1px solid #D9C9B2;border-radius:10px;font-size:15px"></textarea>
    <div class="row2" style="margin-top:10px"><button class="big" data-n>${w.cancel}</button><button class="big btn-main" data-y>${w.send}</button></div></div>`;
  document.body.appendChild(el);
  el.onclick = async (e) => {
    const b = e.target.closest('button'); if (!b && e.target !== el) return;
    if (b && b.hasAttribute('data-y')) {
      const what = (el.querySelector('#ac-what').value || '').trim(), why = (el.querySelector('#ac-why').value || '').trim();
      if (!what) { toast(w.need, true); return; }
      b.disabled = true;
      try { const r = await fn(what, why); toast(r && r.ok ? w.sent : '✕', !(r && r.ok)); }
      catch (err) { toast(String((err && err.message) || err), true); }
    }
    el.remove();
  };
}

export const vendorAsk = () => askChange((ref, why) => rpc('ruh_vendor_fix', { p_ref: ref, p_info: ref, p_reason: why }));
export const agentAsk = () => askChange((ref, why) => rpc('ruh_agent_fix', { p_ref: ref, p_info: ref, p_reason: why }));
export const collectAsk = () => askChange((ref, why) => rpc('ruh_collect_fix', { p_ref: ref, p_info: ref, p_reason: why }));

// one delegated listener: any `<button data-askchange="vendor|agent|collect">` opens the sheet
if (typeof document !== 'undefined' && !window.__ruhAsk) {
  window.__ruhAsk = 1;
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-askchange]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    ({ vendor: vendorAsk, agent: agentAsk, collect: collectAsk }[b.dataset.askchange] || (() => {}))();
  }, true);
}
// a ready-made button for any staff screen
export const askBtn = (app) => `<button data-askchange="${app}" style="display:block;margin:14px auto 0;border:1px solid #EADFCF;background:#fff;color:var(--maroon);font-weight:700;font-size:13px;border-radius:999px;padding:9px 18px;cursor:pointer">⚑ ${askChangeLabel()}</button>`;
