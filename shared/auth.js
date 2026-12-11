// One login for every Ruh app (step 4). No library: plain fetch keeps the first screen tiny and fast.
// Password sign-in: kept on this phone only when "Keep me signed in" is ticked. PIN sign-in: never kept, locks after 10 min idle.
import { SUPA_URL, SUPA_KEY, PIN_IDLE_MIN, APP_VER } from './config.js';
import { unpack } from './pack.js';
import { forceUpgrade } from './upgrade.js';   // E1: a server 426 (this client is behind) force-upgrades the phone

const K = 'ruh.session';
const store = () => (sessionStorage.getItem(K) ? sessionStorage : localStorage);
let session = null;
let refreshing = null;
try { session = JSON.parse(store().getItem(K) || 'null'); } catch { session = null; }
const CALL_MS = 30000;   // CONC-01 (10 Dec 2026): bound every call so a dead 4G socket can't hang the app (and the "Saving…" button) for minutes
function callSignal() {
  try { if (typeof AbortSignal !== 'undefined' && AbortSignal.timeout) return AbortSignal.timeout(CALL_MS); } catch { /* old Safari has no AbortSignal.timeout */ }
  try { const c = new AbortController(); setTimeout(() => { try { c.abort(); } catch { } }, CALL_MS); return c.signal; } catch { return undefined; }
}

async function door(body) {
  const r = await fetch(SUPA_URL + '/functions/v1/login', { method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY, 'x-ruh-ver': String(APP_VER) }, body: JSON.stringify(body) });
  if (r.status === 426) { forceUpgrade(); return { ok: false, code: 'upgrade' }; }   // E1: this client is behind the server
  try { return await r.json(); } catch { return { ok: false, code: 'server' }; }
}
function keep(s, kind, remember) {
  session = { access_token: s.access_token, refresh_token: s.refresh_token,
    expires_at: s.expires_at || Math.floor(Date.now() / 1000) + (s.expires_in || 3600), kind, last: Date.now() };
  localStorage.removeItem(K); sessionStorage.removeItem(K);
  (remember && kind === 'password' ? localStorage : sessionStorage).setItem(K, JSON.stringify(session));
}
export const tiles = () => door({ do: 'tiles' });
export async function signIn(username, password, remember) {
  const j = await door({ do: 'password', username, password });
  if (j.ok) keep(j.session, 'password', remember);
  return j;
}
export async function pinIn(username, pin) {
  const j = await door({ do: 'pin', username, pin });
  if (j.ok) keep(j.session, 'pin', false);
  return j;
}
export function signOut() {
  if (session) fetch(SUPA_URL + '/auth/v1/logout', { method: 'POST', headers: { apikey: SUPA_KEY, Authorization: 'Bearer ' + session.access_token } }).catch(() => {});
  session = null; localStorage.removeItem(K); sessionStorage.removeItem(K);
}
export const kind = () => session && session.kind;
/** A fresh pass for the next call (refreshed a minute before it runs out). null = signed out. */
export async function token() {
  if (!session) return null;
  if (session.kind === 'pin' && Date.now() - session.last > PIN_IDLE_MIN * 60000) { signOut(); return null; }
  session.last = Date.now();
  if (session.expires_at - 60 < Date.now() / 1000) {
    // one refresh at a time (30 Nov 2026): several calls on open used to refresh with the same old pass at once;
    // the server can reject the later ones, which signed the person out. Now they all wait for the same refresh.
    // ACROSS TABS too (T3 1 Dec 08:35: 3 tabs reloaded together → the later tabs used a pass the first tab had already
    // swapped → signed out). Refreshes run one at a time for the whole browser (Web Locks), each first takes a newer pass
    // another tab already saved, and a refused refresh re-checks the saved pass before signing out.
    const saved = () => { try { const x = JSON.parse(store().getItem(K) || 'null'); return x && x.refresh_token && x.refresh_token !== session.refresh_token ? x : null; } catch { return null; } };
    const adopt = () => { const x = saved(); if (x && x.expires_at - 60 > Date.now() / 1000) { session = { ...x, last: Date.now() }; return true; } return false; };
    if (!refreshing) refreshing = (async () => {
      if (adopt()) return true;
      const run = async () => { if (adopt()) return true;
      const was = store() === localStorage, kindNow = session.kind;
      try {
        const r = await fetch(SUPA_URL + '/auth/v1/token?grant_type=refresh_token', { method: 'POST',
          headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY }, body: JSON.stringify({ refresh_token: session.refresh_token }) });
        const s = await r.json().catch(() => ({}));
        if (s.access_token) { keep(s, kindNow, was); return true; }
        if (r.status >= 400 && r.status < 500) { if (adopt()) return true; signOut(); return false; }   // the pass is really over (unless another tab just renewed it)
        return true;                                                         // network / server hiccup: keep the person signed in
      } catch { return true; } };
      try { return navigator.locks ? await navigator.locks.request('ruh-refresh', run) : await run(); } finally { refreshing = null; }
    })();
    if (!(await refreshing) || !session) return null;
  } else store().setItem(K, JSON.stringify(session));
  return session.access_token;
}
/** Calls one of the small server functions (public.ruh_*). */
export async function rpc(name, args = {}) {
  const t = await token(); if (!t) throw new Error('signed-out');
  const r = await fetch(`${SUPA_URL}/rest/v1/rpc/${name}`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY, Authorization: 'Bearer ' + t }, body: JSON.stringify(args), signal: callSignal() });
  if (r.status === 401) { signOut(); throw new Error('signed-out'); }
  if (!r.ok) throw new Error('server');
  const j = await r.json();
  return j && j._packed ? unpack(j) : j;
}
/** Calls a server door (Edge Function) as the signed-in person, e.g. fn('production', 'slip', {...}). */
export async function fn(name, what, body = {}) {
  const t = await token(); if (!t) throw new Error('signed-out');
  const r = await fetch(`${SUPA_URL}/functions/v1/${name}?do=${encodeURIComponent(what)}`, { method: 'POST',
    headers: { 'Content-Type': 'application/json', apikey: SUPA_KEY, Authorization: 'Bearer ' + t, 'x-ruh-ver': String(APP_VER) }, body: JSON.stringify(body), signal: callSignal() });
  if (r.status === 401) { signOut(); throw new Error('signed-out'); }
  if (r.status === 426) { forceUpgrade(); throw new Error('upgrade'); }   // E1: this client is behind the server
  const j = await r.json().catch(() => null);
  if (!j) throw new Error('server');
  return j;
}
