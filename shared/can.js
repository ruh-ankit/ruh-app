// ONE permission check for every screen (Ankit 1 Dec 09:10, via coordinator): what the server allows, the screen shows — nothing more.
// The server answer comes from public.ruh_can(app) = core.can(app, action) for every action (Master Links level + the person's
// own ticks, else the app's Roles & Powers). Every server door must check core.can(...) too: hiding on screen alone is not enough.
// Usage in an app: bring in loadCan + can from shared/can.js
//   await loadCan('Price List');           // on open and on every smart refresh (30 s) — a Master Links change shows on the next refresh
//   if (can('Price List', 'upload_stock')) …  // show the tab / button / column / number only when true
import { rpc } from './auth.js';

const cache = new Map();   // app → { level, can: { action: true|false } }
export async function loadCan(app) {
  try { const r = await rpc('ruh_can', { p_app: app }); if (r && typeof r === 'object') cache.set(app, r); } catch { /* keep the last answer */ }
  return cache.get(app) || { level: null, can: {} };
}
export const levelOf = (app) => (cache.get(app) || {}).level || null;
export const can = (app, action) => {
  const r = cache.get(app);
  if (!r || !r.level) return false;
  if (r.level === 'Super Admin') return true;
  return !!(r.can && r.can[action]);
};
