// Public settings only. The publishable key is meant to be in the page (it can do nothing without a sign-in:
// every table is closed by RLS and the schemas are hidden). Secret keys never go here.
export const SUPA_URL = 'https://zswiiyhdjgjqjmpvhlxt.supabase.co';
export const SUPA_KEY = 'sb_publishable_FB01g9TKTs7KHVXZErgxGg_cklP7r3G';
export const PIN_IDLE_MIN = 10; // the Production phone locks after 10 minutes with no use
// Production saves during the pilot: 'test' = every slip goes to the server's TEST rows (the live app stays the master).
// Switch to 'live' only at switch-over, on Ankit's yes (step 7), together with MODE in supabase/functions/production.
export const PROD_MODE = 'test';
// Purchase Order: 'test' while the live PO app is the master (GRNs go to TEST rows); 'live' at switch-over (Ankit's yes)
export const PO_MODE = 'test';

// Parallel run (Ankit 30 Nov 2026 18:20): every entry made on the server is TEST and kept apart from the synced real data.
// Super Admin can look at "Real + test" (default) or "Real only". Saves still go to TEST rows either way.
export const RUN_MODE = 'test';
export const viewReal = () => { try { return localStorage.getItem('ruh.view') === 'real'; } catch { return false; } };
export const showTest = (mode) => mode === 'test' && !viewReal();
