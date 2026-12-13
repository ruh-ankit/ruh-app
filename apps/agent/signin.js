// Ruh — the agent's sign-in (their own door /a/): mobile number + 6-digit PIN. The PIN is made by the owner on the agent's account
// (Ruh Central → Masters → Agents) and told to the agent by hand. Five wrong tries lock the number for 15 minutes (server).
import { SUPA_URL, SUPA_KEY, APP_VER } from '../../shared/config.js';
import { forceUpgrade } from '../../shared/upgrade.js';   // E1: the outside sign-in door also tells an old page to update
import { devFields, putMark, guardWord } from '../../shared/guard.js';
import { pick, lang } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { toast } from '../../shared/ui.js';

const W = {
  en: { title: 'Agent sign in', mobile: 'Mobile number', pin: '6-digit PIN', keep: 'Keep me signed in', go: 'Sign in', wait: '…', fill: 'Type the mobile number and the PIN', wrong: 'Wrong number or PIN', left: 'tries left', locked: 'Too many tries. Wait 15 minutes.', off: 'Not switched on yet. Ask Ruh.', server: 'Please try again' },
  hi: { title: 'एजेंट साइन इन', mobile: 'मोबाइल नंबर', pin: '6 अंक का पिन', keep: 'साइन इन रखें', go: 'साइन इन', wait: '…', fill: 'मोबाइल नंबर और पिन लिखें', wrong: 'नंबर या पिन ग़लत है', left: 'कोशिश बाकी', locked: 'बहुत कोशिशें हुईं। 15 मिनट रुकें।', off: 'अभी चालू नहीं है। Ruh से पूछें।', server: 'फिर कोशिश करें' },
  bn: { title: 'এজেন্ট সাইন ইন', mobile: 'মোবাইল নম্বর', pin: '৬ সংখ্যার পিন', keep: 'সাইন ইন রাখুন', go: 'সাইন ইন', wait: '…', fill: 'মোবাইল নম্বর ও পিন লিখুন', wrong: 'নম্বর বা পিন ভুল', left: 'বার বাকি', locked: 'অনেকবার চেষ্টা হয়েছে। ১৫ মিনিট অপেক্ষা করুন।', off: 'এখনও চালু হয়নি। Ruh-কে জিজ্ঞাসা করুন।', server: 'আবার চেষ্টা করুন' },
};
const L = pick(W);
/** onIn() runs after a good sign-in (the session is stored where shared/auth.js reads it) */
export function agentSignIn(root, onIn) {
  let busy = false;
  root.innerHTML = `<main class="rh-enter" style="padding:16px;max-width:420px;margin:0 auto;display:grid;gap:var(--gap)">
    <img src="./ruh-logo.png" alt="Ruh" style="height:56px;justify-self:center"><b style="justify-self:center;font-size:17px">${esc(L('title'))}</b>
    <section class="card" data-agin style="display:grid;gap:10px">
      <input name="mobile" type="tel" inputmode="numeric" autocomplete="tel" maxlength="14" placeholder="${esc(L('mobile'))}">
      <input name="pin" type="password" inputmode="numeric" autocomplete="one-time-code" maxlength="6" placeholder="${esc(L('pin'))}">
      <label class="rp-row"><input name="keep" type="checkbox" checked> ${esc(L('keep'))}</label>
      <button class="btn-main big" data-go>${esc(L('go'))}</button></section></main>`;
  const v = (n) => { const el = root.querySelector(`[data-agin] [name="${n}"]`); return el.type === 'checkbox' ? el.checked : el.value.trim(); };
  const go = root.querySelector('[data-go]');
  go.onclick = async () => {
    if (busy) return; const mobile = v('mobile').replace(/\D/g, ''), pin = v('pin'), keep = v('keep');
    if (mobile.length < 10 || !/^\d{6}$/.test(pin)) return toast(L('fill'), true);
    busy = true; go.textContent = L('wait');
    let j = {}; try { j = await (await fetch(SUPA_URL + '/functions/v1/login-ext', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY, 'x-ruh-ver': String(APP_VER) }, body: JSON.stringify({ do: 'agent', mobile, pin, ...devFields() }) })).json(); } catch { j = { ok: false, code: 'server' }; }
    busy = false; go.textContent = L('go');
    if (j && j.code === 'upgrade') return forceUpgrade();
    if (!j.ok || !j.session) return toast(guardWord(j.code, lang()) || (j.code === 'wrong' ? L('wrong') + (j.left ? ` · ${j.left} ${L('left')}` : '') : L(j.code) || L('server')), true);
    putMark(j.mark);
    const s = j.session, ss = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600), kind: 'agent', last: Date.now() };
    localStorage.removeItem('ruh.session'); sessionStorage.removeItem('ruh.session');
    (keep ? localStorage : sessionStorage).setItem('ruh.session', JSON.stringify(ss));
    if (onIn) onIn();
  };
}
