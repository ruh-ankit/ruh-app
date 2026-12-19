// Ruh — the VENDOR'S own door: https://app.ruh.org.in/v/  (Ankit 6 Dec 2026: "vendor live"). Mobile number + the 6-digit PIN
// that the owner made in the Vendor App and gave by hand. Nothing of the staff app is loaded here.
// ISOLATION: the server answers only for the vendor who signed in (vendor.my_key by the session); a key sent by this page is ignored.
import { installPicRetry } from '../shared/design_card.js';
import { installBack } from '../shared/back.js';
import { installSelectSearch } from '../shared/select_search.js';
import { installPull } from '../shared/pull.js';
import { installCalc } from '../shared/calc.js';   // type a sum in any number box (19 Dec)
import { openVendorSelf, openVendorLogin } from '../apps/vendor/screens.js';
import { SUPA_URL, SUPA_KEY, APP_VER } from '../shared/config.js';
import { forceUpgrade } from '../shared/upgrade.js';   // E1: the outside sign-in door also tells an old page to update
import { kind, token, signOut } from '../shared/auth.js';
import { lang } from '../shared/words.js';
import { devFields, putMark, installGuard } from '../shared/guard.js';

installPicRetry(); installBack(); installPull(); installSelectSearch(); installCalc();
const app = document.getElementById('app');
const wipe = () => { try { for (const s of [localStorage, sessionStorage]) Object.keys(s).filter((k) => /^ruh\./.test(k) && !/^ruh\.(lang|session)$/.test(k)).forEach((k) => s.removeItem(k)); } catch { /* private mode */ } };
const out = () => { signOut(); wipe(); location.reload(); };
async function signIn(mobile, pin, keep) {
  let j = {}; try { j = await (await fetch(SUPA_URL + '/functions/v1/login-ext', { method: 'POST', headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY, 'x-ruh-ver': String(APP_VER) }, body: JSON.stringify({ do: 'vendor', mobile, pin, ...devFields() }) })).json(); } catch { j = { ok: false, code: 'server' }; }
  if (j && j.code === 'upgrade') forceUpgrade();
  if (!j.ok || !j.session) return { ok: false, code: j.code || 'server', left: j.left };
  putMark(j.mark);
  const s = j.session, ss = { access_token: s.access_token, refresh_token: s.refresh_token, expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600), kind: 'vendor', last: Date.now() };
  localStorage.removeItem('ruh.session'); sessionStorage.removeItem('ruh.session');
  (keep ? localStorage : sessionStorage).setItem('ruh.session', JSON.stringify(ss));
  return { ok: true };
}
async function start() {
  const boot = document.getElementById('boot'); if (boot) boot.remove();
  let ok = false; try { ok = kind() === 'vendor' && !!(await token()); } catch { ok = false; }
  if (ok) { installGuard(); openVendorSelf(app, out);
    const f = document.createElement('div'); f.className = 'noprint'; f.style.cssText = 'display:grid;place-items:center;padding:8px 12px 28px';
    f.innerHTML = `<button data-vout style="min-height:44px;color:var(--mute)">${({ en: 'Sign out', hi: 'बाहर निकलें', bn: 'বেরিয়ে যান', gu: 'બહાર નીકળો' })[lang()] || 'Sign out'}</button>`;
    document.body.appendChild(f); f.querySelector('[data-vout]').onclick = out; return; }
  openVendorLogin(app, { signIn, onDone: () => { wipe(); location.reload(); } });
}
start();
try { if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => r.update().catch(() => {})).catch(() => {})); } catch { /* old phone */ }
