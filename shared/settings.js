// LAYER 3 on the phone: settings and changed words of an app, read from the server (core.settings, core.words —
// filled from Master Links / the Settings tabs; the Super Admin changes them without any code change).
// Saved copy first (no wait), fresh copy quietly after; screens redraw only when something changed.
import { rpc } from './auth.js';
import { LS } from './core.js';
import { setOverrides } from './words.js';

let CFG = { settings: {}, words: {} };
/** a setting as text, or the default when it is not set (e.g. setting('Pending Red Days', 15)) */
export function setting(key, def) { const v = CFG.settings[key]; return v === undefined || v === null || v === '' ? def : v; }
export const settingNum = (key, def) => { const n = Number(setting(key, def)); return Number.isFinite(n) ? n : def; };
/** call when an app opens; onChange runs if the fresh copy differs from the saved one */
export function loadConfig(app, onChange) {
  const k = 'ruh.cfg.' + app;
  CFG = LS.json(k, { settings: {}, words: {} }); setOverrides(CFG.words);
  rpc('ruh_app_config', { p_app: app }).then((x) => {
    if (!x || typeof x !== 'object') return;
    const same = JSON.stringify(x) === JSON.stringify(CFG);
    CFG = { settings: x.settings || {}, words: x.words || {}, ver: x.ver }; setOverrides(CFG.words); LS.put(k, CFG);
    if (!same && onChange) onChange();
  }).catch(() => { /* offline: saved copy stays */ });
}
