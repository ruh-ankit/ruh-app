// Public settings only. The publishable key is meant to be in the page (it can do nothing without a sign-in:
// every table is closed by RLS and the schemas are hidden). Secret keys never go here.
export const SUPA_URL = 'https://zswiiyhdjgjqjmpvhlxt.supabase.co';
export const SUPA_KEY = 'sb_publishable_FB01g9TKTs7KHVXZErgxGg_cklP7r3G';
// E1 (version-gated network layer): the app version, kept EQUAL to web/sw.js ('ruh-app-v<N>') and
// supabase/functions/_shared/ver.ts. The deploy bumps all three together; scripts/check.mjs (E4) refuses a deploy if they
// differ. Sent as the x-ruh-ver header on our edge-function calls only; the server force-upgrades a version-aware client that
// is behind (never an old client that sends no version header).
export const APP_VER = 574;
export const PIN_IDLE_MIN = 10; // the Production phone locks after 10 minutes with no use
// TWO switches per app (1 Dec 2026):
//  1. REAL VIEW (C1, below): no TEST bar, opens in "Real only"; saves still TEST; Google stays the master.
//  2. SERVER IS MASTER (lead): core.app_live('<App>') via ruh_app_live / ruh_app_live_set — real saves + the Google copy pauses.
//     The phone keeps it in 'ruh.master'; the server decides every save. Only flipped on Ankit's yes.
export const masterMap = () => { try { return JSON.parse(localStorage.getItem('ruh.master') || '{}') || {}; } catch { return {}; } };
export const isLiveApp = (name) => !!masterMap()[name];
export const PROD_MODE = isLiveApp('Production') ? 'live' : 'test';
export const PO_MODE = isLiveApp('Purchase Order') ? 'live' : 'test';

// Parallel run (Ankit 30 Nov 2026 18:20): every entry made on the server is TEST and kept apart from the synced real data.
// Super Admin can look at "Real + test" (default) or "Real only". Saves still go to TEST rows either way.
export const RUN_MODE = 'test';
// REAL MODE per app (C1 cutover, 1 Dec 2026): the server switch core.settings 'Server' / 'LIVE <app>' (door ruh_live) is kept in
// localStorage 'ruh.live'. A live app opens in "Real only" with no TEST bar; a Super Admin's own pick per app ('ruh.view.<app>') wins.
// Address = a clean path, no '#': /central/master/directory . The first part is a friendly name for the app; the rest is the
// tab and the open item. ROUTE_NAME gives the friendly name for an app key (apps whose key already reads well keep it).
export const ROUTE_NAME = { links: 'central', po: 'purchase', collect: 'collections', ba: 'owner' };
const NAME_KEY = Object.fromEntries(Object.entries(ROUTE_NAME).map(([k, n]) => [n, k]));
export const routeName = (k) => ROUTE_NAME[k] || k || '';            // app key -> the name shown in the URL
export const routeKey = (name) => NAME_KEY[name] || name || '';      // a URL name OR a raw key -> the app key (both accepted)
export const pathParts = () => { try { return (location.pathname || '/').replace(/^\/+|\/+$/g, '').split('/').filter(Boolean).map(decodeURIComponent); } catch { return []; } };
export const appKey = () => { const p = pathParts(); return p.length ? routeKey(p[0]) : ''; };
export const liveApps = () => { try { return JSON.parse(localStorage.getItem('ruh.live') || '{}') || {}; } catch { return {}; } };
// The ONE Sales app holds two sides (5 Dec): order screens belong to the Customer App, the rest to Sales. Each side has its own
// PRACTICE / LIVE switch, so the mode is read from the screen that is open: #sales/book, /orders, /bal, /logins, /see = 'customer'.
const CUST_SIDE = ['book', 'orders', 'bal', 'logins', 'see'];
export const modeKey = () => { try { const p = pathParts(), a = p.length ? routeKey(p[0]) : '', b = p[1]; return a === 'sales' && CUST_SIDE.includes(b) ? 'customer' : a || ''; } catch { return ''; } };
export const isLive = (k = modeKey()) => !!k && !!liveApps()[k];
export const viewReal = () => viewRealOf(modeKey());
/** the same for one named side, whatever screen is open (the Sales and Customer screens are loaded together) */
export const viewRealOf = (k) => { try { if (isLive(k)) return true;   // a live app is always real: an old "Real + test" pick must never turn real saves into TEST
  const own = k && localStorage.getItem('ruh.view.' + k); if (own) return own === 'real'; return localStorage.getItem('ruh.view') === 'real'; } catch { return false; } };
export const showTest = (mode) => mode === 'test' && !viewReal();

// Ankit 09:25: Master Links (its tile, Apps / People / Setup screens, any link to it) is ONLY for Super Admin, Owner and General Manager.
// Everyone else (Dept Head, Manager, Staff, Employee, Viewer) reaches their approvals and requests from the bell and "My requests" only.
export const ML_LEVELS = ['super admin', 'owner', 'general manager'];
export const canSeeMasterLinks = (me) => { try { const m = me || JSON.parse(localStorage.getItem('ruh.me') || 'null') || {};
  return ML_LEVELS.includes(String(m.level || '').trim().toLowerCase()); } catch { return false; } };
