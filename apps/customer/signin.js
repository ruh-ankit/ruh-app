// Customer sign-in (rulebook b): mobile + 4-digit PIN (one mobile may own several shops: the PIN picks the shop),
// "Keep me signed in" = 30 days, else the session ends with the tab and 15 min with no use signs out (screens.js).
// New shop sign-up without sign-in: shop, city, mobile, own PIN → waits for the Super Admin.
// Real customers stay OFF until Ankit says so: the server answers "closed" for them; TEST shops work for testing.
// The login door ({do:'customer'}) is added by the lead in supabase/functions/login (request H10 in docs/TEAM.md).
import { SUPA_URL, SUPA_KEY, APP_VER } from '../../shared/config.js';
import { forceUpgrade } from '../../shared/upgrade.js';   // E1: the outside sign-in door also tells an old page to update
import { pick, lang } from '../../shared/words.js';
import { devFields, putMark, guardWord } from '../../shared/guard.js';
import { esc } from '../../shared/core.js';
import { LOGO, toast } from '../../shared/ui.js';

const W = {
  en: { mobile: 'Mobile number', pin: 'PIN (4 digits)', keep: 'Keep me signed in', go: 'Sign in', newShop: 'New shop?', shop: 'Shop name', city: 'City', person: 'Your name',
    myPin: 'Make a 4-digit PIN', send: 'Send', back: 'Back', nouser: 'Mobile not found', wrong: 'Wrong PIN', left: 'tries left', locked: 'Locked for 15 min',
    closed: 'Not open yet', off: 'Not open yet', server: 'Try again', fill: 'Fill mobile and PIN', wait: '…' },
  hi: { mobile: 'मोबाइल नंबर', pin: 'PIN (4 अंक)', keep: 'साइन इन रहने दें', go: 'साइन इन', newShop: 'नई दुकान?', shop: 'दुकान का नाम', city: 'शहर', person: 'आपका नाम',
    myPin: '4 अंक का PIN बनाएँ', send: 'भेजें', back: 'वापस', nouser: 'मोबाइल नहीं मिला', wrong: 'गलत PIN', left: 'बार बाकी', locked: '15 मिनट के लिए बंद',
    closed: 'अभी चालू नहीं', off: 'अभी चालू नहीं', server: 'फिर कोशिश करें', fill: 'मोबाइल और PIN भरें', wait: '…' },
  bn: { mobile: 'মোবাইল নম্বর', pin: 'PIN (৪ সংখ্যা)', keep: 'সাইন ইন থাকুক', go: 'সাইন ইন', newShop: 'নতুন দোকান?', shop: 'দোকানের নাম', city: 'শহর', person: 'আপনার নাম',
    myPin: '৪ সংখ্যার PIN বানান', send: 'পাঠান', back: 'ফিরে যান', nouser: 'মোবাইল পাওয়া যায়নি', wrong: 'ভুল PIN', left: 'বার বাকি', locked: '১৫ মিনিট বন্ধ',
    closed: 'এখনও চালু নয়', off: 'এখনও চালু নয়', server: 'আবার চেষ্টা করুন', fill: 'মোবাইল ও PIN দিন', wait: '…' },
};
const L = pick(W);
const msgOf = (j) => (j.msg ? (lang() === 'hi' && j.msg_hi) || (lang() === 'bn' && j.msg_bn) || j.msg : '');

/** onIn() runs after a good sign-in (the session is stored where shared/auth.js reads it). */
export function customerSignIn(root, onIn) {
  let mode = 'in', busy = false;
  const draw = () => {
    root.innerHTML = `<main class="rh-enter" style="padding:16px;max-width:420px;margin:0 auto;display:grid;gap:var(--gap)">
      <img src="${LOGO}" alt="Ruh" style="height:56px;justify-self:center">
      ${mode === 'in' ? `<section class="card" data-in style="display:grid;gap:10px">
        <input name="mobile" type="tel" inputmode="numeric" autocomplete="tel" maxlength="14" placeholder="${esc(L('mobile'))}">
        <input name="pin" type="password" inputmode="numeric" autocomplete="one-time-code" maxlength="4" placeholder="${esc(L('pin'))}">
        <label class="rp-row"><input name="keep" type="checkbox"> ${esc(L('keep'))}</label>
        <button class="btn-main big" data-go>${esc(L('go'))}</button></section>
        <button data-mode="up">${esc(L('newShop'))}</button>`
      : `<section class="card" data-up style="display:grid;gap:10px">
        <input name="shop" placeholder="${esc(L('shop'))}"><input name="city" placeholder="${esc(L('city'))}">
        <input name="mobile" type="tel" inputmode="numeric" maxlength="14" placeholder="${esc(L('mobile'))}"><input name="person" placeholder="${esc(L('person'))}">
        <input name="pin" type="password" inputmode="numeric" maxlength="4" placeholder="${esc(L('myPin'))}">
        <button class="btn-main big" data-send>${esc(L('send'))}</button></section>
        <button data-goback data-mode="in">← ${esc(L('back'))}</button>`}</main>`;
    const v = (box, n) => { const el = root.querySelector(`[data-${box}] [name="${n}"]`); return el.type === 'checkbox' ? el.checked : el.value.trim(); };
    root.querySelectorAll('[data-mode]').forEach((b) => b.onclick = () => { mode = b.dataset.mode; draw(); });
    const go = root.querySelector('[data-go]');
    if (go) go.onclick = async () => {
      if (busy) return; const mobile = v('in', 'mobile').replace(/\D/g, ''), pin = v('in', 'pin'), keep = v('in', 'keep');
      if (mobile.length < 10 || !/^\d{4}$/.test(pin)) return toast(L('fill'), true);
      busy = true; go.textContent = L('wait');
      let j = {}; try { j = await (await fetch(SUPA_URL + '/functions/v1/login-ext', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY, 'x-ruh-ver': String(APP_VER) },
        body: JSON.stringify({ do: 'customer', mobile, pin, keep, ...devFields() }) })).json(); } catch { j = { ok: false, code: 'server' }; }
      busy = false; go.textContent = L('go');
      if (j && j.code === 'upgrade') return forceUpgrade();
      if (!j.ok || !j.session) return toast(guardWord(j.code, lang()) || (j.code === 'wrong' ? `${L('wrong')} · ${j.left} ${L('left')}` : L(j.code) || L('closed')), true);
      putMark(j.mark);
      const s = j.session, ss = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600), kind: 'customer', last: Date.now() };
      localStorage.removeItem('ruh.session'); sessionStorage.removeItem('ruh.session');
      (keep ? localStorage : sessionStorage).setItem('ruh.session', JSON.stringify(ss));
      onIn && onIn();
    };
    const send = root.querySelector('[data-send]');
    if (send) send.onclick = async () => {
      if (busy) return; busy = true; send.textContent = L('wait');
      const p = { shop: v('up', 'shop'), city: v('up', 'city'), mobile: v('up', 'mobile'), person: v('up', 'person'), pin: v('up', 'pin'), lang: lang() };
      let j = {}; try { j = await (await fetch(`${SUPA_URL}/rest/v1/rpc/ruh_cust_signup`, { method: 'POST',
        headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY }, body: JSON.stringify({ p }) })).json(); } catch { j = { ok: false }; }
      busy = false; send.textContent = L('send');
      toast(msgOf(j) || L('server'), !j.ok); if (j.ok) { mode = 'in'; draw(); }
    };
  };
  draw();
}
