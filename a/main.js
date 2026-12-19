// Ruh — the AGENT'S own door: https://app.ruh.org.in/a/  (Ankit 6 Dec 2026: agent app live for all agents). Mobile number + the
// 6-digit PIN that the owner gave from the agent's account in Ruh Central. Nothing of the staff app is loaded here.
// ISOLATION: the server answers only for the agent who signed in (agent.resolve by the session); this page sends no agent id.
import { installPicRetry } from '../shared/design_card.js';
import { installBack } from '../shared/back.js';
import { installSelectSearch } from '../shared/select_search.js';
import { installPull } from '../shared/pull.js';
import { installCalc } from '../shared/calc.js';   // type a sum in any number box (19 Dec)
import { openAgent } from '../apps/agent/screens.js';
import { agentSignIn } from '../apps/agent/signin.js';
import { kind, token, signOut } from '../shared/auth.js';
import { lang } from '../shared/words.js';
import { installGuard } from '../shared/guard.js';

installPicRetry(); installBack(); installPull(); installSelectSearch(); installCalc();
const app = document.getElementById('app');
const wipe = () => { try { for (const s of [localStorage, sessionStorage]) Object.keys(s).filter((k) => /^ruh\./.test(k) && !/^ruh\.(lang|session)$/.test(k)).forEach((k) => s.removeItem(k)); } catch { /* private mode */ } };
const out = () => { signOut(); wipe(); location.reload(); };
async function start() {
  const boot = document.getElementById('boot'); if (boot) boot.remove();
  let ok = false; try { ok = kind() === 'agent' && !!(await token()); } catch { ok = false; }
  if (!ok) return agentSignIn(app, () => { wipe(); location.reload(); });
  installGuard();   // faint name mark over the screen, no saving of photos
  openAgent(app, () => {}, null);
  const f = document.createElement('div'); f.className = 'noprint'; f.style.cssText = 'display:grid;place-items:center;padding:8px 12px 28px';
  f.innerHTML = `<button data-agout style="min-height:44px;color:var(--mute)">${({ en: 'Sign out', hi: 'बाहर निकलें', bn: 'বেরিয়ে যান' })[lang()] || 'Sign out'}</button>`;
  document.body.appendChild(f); f.querySelector('[data-agout]').onclick = out;
}
start();
try { if ('serviceWorker' in navigator && location.protocol !== 'file:') addEventListener('load', () => navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then((r) => r.update().catch(() => {})).catch(() => {})); } catch { /* old phone */ }
