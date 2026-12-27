// Browser tab name (Ankit 29 Nov 2026 23:52): "Ruh - <App> - <Screen>"; TEST mode puts "TEST - " in front so a
// practice screen is never mistaken for the live one. Screens call setTitle whenever they draw; Home sets plain "Ruh".
import { PROD_MODE, PO_MODE, isLive } from './config.js';

// TEST in front only while the app is in practice: once its REAL VIEW switch is on (1 Dec 00:50) the title is plain
const TEST = { Production: () => PROD_MODE === 'test' && !isLive('production'), PO: () => PO_MODE === 'test' && !isLive('po') };
export function tabTitle(app, screen) {
  const t = ['Ruh', app, screen].filter(Boolean).join(' - ');
  return (app && TEST[app] && TEST[app]() ? 'TEST - ' : '') + t;
}
// A screen given by its short code ("sal", "probs", "cal") is shown by the name on the app's own menu button (Ankit 27 Dec 2026: no short codes in the tab name).
const nice = (screen) => { if (typeof document === 'undefined' || typeof screen !== 'string' || !/^[a-z][a-z0-9_-]{0,11}$/.test(screen)) return screen;
  try { const b = document.querySelector(`.rh-nav [data-tab="${screen}"]`) || [...document.querySelectorAll(`main [data-screen="${screen}"], main [data-pair] [data-tab="${screen}"]`)].find((x) => x.offsetParent);
    const n = b ? String(b.getAttribute('title') || b.textContent || '').replace(/\s+/g, ' ').trim() : ''; return n && n.length <= 40 ? n : screen; } catch { return screen; } };
export function setTitle(app, screen) {
  const t = tabTitle(app, nice(screen));
  if (typeof document !== 'undefined' && document.title !== t) document.title = t;
}
