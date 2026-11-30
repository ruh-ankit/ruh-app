// Public settings only. The publishable key is meant to be in the page (it can do nothing without a sign-in:
// every table is closed by RLS and the schemas are hidden). Secret keys never go here.
export const SUPA_URL = 'https://zswiiyhdjgjqjmpvhlxt.supabase.co';
export const SUPA_KEY = 'sb_publishable_FB01g9TKTs7KHVXZErgxGg_cklP7r3G';
export const PIN_IDLE_MIN = 10; // the Production phone locks after 10 minutes with no use
// Go-live (lead, 30 Nov 2026): each app is PRACTICE (TEST saves, TEST bar) or LIVE by one switch per app in the database
// (Super Admin: ruh_app_live_set). The phone keeps the last answer of ruh_app_live in 'ruh.live'; the server decides every save.
export const liveMap = () => { try { return JSON.parse(localStorage.getItem('ruh.live') || '{}') || {}; } catch { return {}; } };
export const isLiveApp = (name) => !!liveMap()[name];
export const PROD_MODE = isLiveApp('Production') ? 'live' : 'test';
export const PO_MODE = isLiveApp('Purchase Order') ? 'live' : 'test';

// Parallel run (Ankit 30 Nov 2026 18:20): every entry made on the server is TEST and kept apart from the synced real data.
// Super Admin can look at "Real + test" (default) or "Real only". Saves still go to TEST rows either way.
export const RUN_MODE = 'test';
export const viewReal = () => { try { return localStorage.getItem('ruh.view') === 'real'; } catch { return false; } };
export const showTest = (mode) => mode === 'test' && !viewReal();
