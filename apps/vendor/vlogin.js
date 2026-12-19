// Vendor sign-in screen (H12, 1 Dec 2026): mobile + 6-digit PIN, 4 languages, big number pad. The shell gives the sign-in
// function (login door {do:'vendor'}); this screen only draws and checks the shape of what is typed. Nothing is sent to anyone.
import { pick, lang, setLang } from '../../shared/words.js';
import { esc } from '../../shared/core.js';
import { guardWord } from '../../shared/guard.js';

const W = {
  en: { t: 'Vendor sign-in', m: 'Mobile number', p: 'PIN (6 digits)', go: 'Sign in', keep: 'Stay signed in', back: 'Back', wrong: 'Wrong mobile or PIN', locked: 'Too many tries. Wait 15 minutes', off: 'Not switched on yet. Ask Ruh', server: 'No connection. Try again', left: 'tries left' },
  hi: { t: 'वेंडर साइन इन', m: 'मोबाइल नंबर', p: 'पिन (6 अंक)', go: 'साइन इन', keep: 'साइन इन रहें', back: 'वापस', wrong: 'मोबाइल या पिन गलत', locked: 'बहुत बार गलत। 15 मिनट रुकें', off: 'अभी चालू नहीं। Ruh से पूछें', server: 'कनेक्शन नहीं। फिर कोशिश करें', left: 'बार और' },
  bn: { t: 'ভেন্ডর সাইন ইন', m: 'মোবাইল নম্বর', p: 'পিন (৬ সংখ্যা)', go: 'সাইন ইন', keep: 'সাইন ইন থাকুন', back: 'ফিরে যান', wrong: 'মোবাইল বা পিন ভুল', locked: 'অনেকবার ভুল। ১৫ মিনিট অপেক্ষা করুন', off: 'এখনও চালু হয়নি। Ruh-কে জিজ্ঞেস করুন', server: 'সংযোগ নেই। আবার চেষ্টা করুন', left: 'বার বাকি' },
  gu: { t: 'વેન્ડર સાઇન ઇન', m: 'મોબાઇલ નંબર', p: 'પિન (6 અંક)', go: 'સાઇન ઇન', keep: 'સાઇન ઇન રહો', back: 'પાછા', wrong: 'મોબાઇલ કે પિન ખોટો', locked: 'ઘણી વાર ખોટું. 15 મિનિટ રાહ જુઓ', off: 'હજી ચાલુ નથી. Ruh ને પૂછો', server: 'કનેક્શન નથી. ફરી પ્રયાસ કરો', left: 'વાર બાકી' },
};
const L = pick(W);

/** o = { signIn(mobile, pin, keep) → { ok, code, left }, onDone(), onBack() } */
export function openVendorLogin(root, o) {
  let busy = false;
  const draw = (msg = '') => {
    root.innerHTML = `<div class="card login"><img src="./ruh-logo.png" alt="Ruh" style="height:56px">
      <div class="langs">${[['en', 'English'], ['hi', 'हिंदी'], ['bn', 'বাংলা'], ['gu', 'ગુજરાતી']].map(([k, n]) => `<button class="chip ${lang() === k ? 'on' : ''}" data-vl="${k}">${n}</button>`).join('')}</div>
      <h1>${esc(L('t'))}</h1>
      <input id="vm" data-nocalc inputmode="numeric" autocomplete="tel" maxlength="13" placeholder="${esc(L('m'))}">
      <input id="vp" type="password" inputmode="numeric" autocomplete="current-password" maxlength="6" placeholder="${esc(L('p'))}">
      <label class="keep"><input id="vk" type="checkbox" checked> ${esc(L('keep'))}</label>
      <div class="msg">${esc(msg)}</div>
      <button id="vgo" class="btn-main big">${esc(L('go'))}</button>${o.onBack ? `<button data-goback id="vback" class="big">${esc(L('back'))}</button>` : ''}</div>`;
    root.querySelectorAll('[data-vl]').forEach((b) => { b.onclick = () => { setLang(b.dataset.vl); draw(); }; });
    const go = async () => {
      if (busy) return;
      const m = root.querySelector('#vm').value.replace(/\D/g, '').slice(-10), p = root.querySelector('#vp').value.trim();
      if (m.length !== 10 || !/^\d{6}$/.test(p)) return draw(L('wrong'));
      busy = true; root.querySelector('#vgo').disabled = true;
      let j; try { j = await o.signIn(m, p, root.querySelector('#vk').checked); } catch { j = { ok: false, code: 'server' }; }
      busy = false;
      if (j && j.ok) return o.onDone();
      const c = (j && j.code) || 'server';
      draw(guardWord(c, lang()) || (L(c) || L('wrong')) + (c === 'wrong' && j.left !== '' && j.left != null ? ` · ${j.left} ${L('left')}` : ''));
    };
    root.querySelector('#vgo').onclick = go;
    root.querySelector('#vp').onkeydown = (e) => { if (e.key === 'Enter') go(); };
    const b = root.querySelector('#vback'); if (b) b.onclick = () => o.onBack();
  };
  draw();
}
