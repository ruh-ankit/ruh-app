// Item codes (Ankit 11 Dec 2026 21:53): every master Item has a short code (DY01, PK09…) to write on paper.
// Pickers show the code before the name and a typed code finds the item; the saved value is still the name.
// Loaded once per app open (public.ruh_item_codes) and kept on the phone so it shows instantly next time.
import { rpc } from './auth.js';

const K = 'ruh-item-codes';
let map = null, loading = null;
const read = () => { try { return JSON.parse(localStorage.getItem(K) || '{}') || {}; } catch { return {}; } };

/** code for an item name ('' if none) — case and spaces ignored */
export function codeOf(name) {
  if (!map) map = read();
  return map[String(name ?? '').trim().toUpperCase()] || '';
}
/** fetch the latest codes once (quietly; old copy stays if offline) */
export function loadCodes() {
  if (loading) return loading;
  loading = rpc('ruh_item_codes').then((m) => {
    if (m && typeof m === 'object') { map = m; try { localStorage.setItem(K, JSON.stringify(m)); } catch { /* ignore */ } }
  }).catch(() => {});
  return loading;
}
/** the item list in code order (DY01, DY02 … DD … PK … ST … OT01); items with no code go last, A–Z */
const GROUPS = ['DY', 'DD', 'DP', 'PP', 'DG', 'KT', 'HW', 'LN', 'PK', 'OG', 'FG', 'ST', 'OT'];
export function byCode(list) {
  const rank = (x) => { const c = codeOf(x), g = GROUPS.indexOf(c.slice(0, 2)); return c ? [g < 0 ? 99 : g, c] : [100, String(x)]; };
  return [...(list || [])].sort((a, b) => { const x = rank(a), y = rank(b); return x[0] - y[0] || String(x[1]).localeCompare(String(y[1])); });
}
