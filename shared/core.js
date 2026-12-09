// Ruh shared basics, used by every fresh app (web/apps/*). Small, no library.
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const LS = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* private window: works without saving */ } },
  json(k, d = null) { try { return JSON.parse(localStorage.getItem(k) || 'null') ?? d; } catch { return d; } },
  put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } },
};
export const s = (v) => (v === null || v === undefined ? '' : String(v).trim());
export const lc = (v) => s(v).toLowerCase();
export const num = (v) => { const n = Number(v); return isFinite(n) ? n : 0; };
export const r3 = (v) => Math.round(v * 1000) / 1000;
/** a typed number: digits and ONE decimal point only ("12,500" → "12500", "14.5.0" → "14.50"); dec = false → whole numbers */
export const numClean = (v, dec = true) => { const s = String(v ?? '').replace(/[^0-9.]/g, ''); if (!dec) return s.replace(/\./g, ''); const i = s.indexOf('.'); return i < 0 ? s : s.slice(0, i + 1) + s.slice(i + 1).replace(/\./g, ''); };
/** Names are the same whatever the capitals and spaces ("SAIFUL  ALI" = "Saiful Ali"). */
export const kname = (v) => s(v).replace(/\s+/g, ' ');
export const kkey = (v) => kname(v).toLowerCase();
/** Loose key for look-alike checks: letters, digits and + only. */
export const nameKey = (v) => lc(v).replace(/[^a-z0-9+]/g, '');
/** "RUH2204", "ruh 2204" and "2204" are the same design. */
export const tidyDesign = (v) => s(v).replace(/^ruh[\s\-_.]*(?=\d)/i, '').trim().toUpperCase();
export const iso = (v) => (v ? String(v).slice(0, 10) : '');
export const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);
export const daysBetween = (a, b) => (a && b ? Math.round((Date.parse(b) - Date.parse(a)) / 86400000) : 0);
export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
