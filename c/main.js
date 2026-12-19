// Ruh — the CUSTOMER'S own door: https://app.ruh.org.in/c/  (Ankit 6 Dec 2026: customer app live, with its own link and its own
// home-screen app). Mobile number + the 4-digit PIN that Ruh staff gave. Nothing of the staff app is loaded here.
// ISOLATION: the server scopes every answer to the signed-in customer; this page never sends a customer id. On sign-out and on every
// sign-in everything this app saved on the phone is cleared, so a shared phone never shows another shop's data.
import { installPicRetry } from '../shared/design_card.js';
import { installBack } from '../shared/back.js';
import { installSelectSearch } from '../shared/select_search.js';
import { installPull } from '../shared/pull.js';
import { installCalc } from '../shared/calc.js';   // type a sum in any number box (19 Dec)
import { customerSignIn, openCustomerSelf } from '../apps/customer/screens.js';
import { kind, token, signOut } from '../shared/auth.js';
import { installGuard } from '../shared/guard.js';

installPicRetry(); installBack(); installPull(); installSelectSearch(); installCalc();
const app = document.getElementById('app');
const wipe = () => { try { for (const s of [localStorage, sessionStorage]) Object.keys(s).filter((k) => /^ruh\./.test(k) && !/^ruh\.(lang|session)$/.test(k)).forEach((k) => s.removeItem(k)); } catch { /* private mode */ } };
const out = () => { signOut(); wipe(); location.reload(); };
// a customer always sees and saves REAL data (the server also ignores any practice flag from a customer's login)
const real = () => { try { localStorage.setItem('ruh.live', JSON.stringify({ customer: true })); } catch { /* private mode */ } };
async function start() {
  real();
  const boot = document.getElementById('boot'); if (boot) boot.remove();
  let ok = false; try { ok = kind() === 'customer' && !!(await token()); } catch { ok = false; }
  if (ok) { installGuard(); return openCustomerSelf(app, out); }   // faint shop-name mark over the screen, no saving of photos
  if (kind() && kind() !== 'customer') { /* a staff or agent session on this phone is left alone; this door only asks for the customer's PIN */ }
  customerSignIn(app, () => { wipe(); real(); location.reload(); });
}
start();
try { if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => r.update().catch(() => {})).catch(() => {})); } catch { /* old phone */ }
