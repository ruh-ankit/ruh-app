// Saved data first, then smart refresh (Common Points §2): the saved copy shows at once on open; every 20 seconds a tiny
// "anything new?" call; only when the data version changed is the data loaded again and the screen redrawn.
// Never while a form or slip is open (busy()), never while the phone screen is off.
import { LS } from './core.js';

/**
 * opts: {key, load: () => Promise<data>, version?: () => Promise<string>, verOf?: (data) => string, every = 20000,
 *        onData(data, fromSaved), onLive(ok), busy?: () => boolean}
 * Returns {stop(), now()}.
 */
export function liveData(o) {
  const every = o.every || 20000, verOf = o.verOf || ((d) => d && d.ver);
  let data = LS.json(o.key), timer = null, stopped = false, running = false;
  if (data) o.onData(data, true);
  async function load() {
    const d = await o.load();
    const changed = !data || JSON.stringify(d) !== JSON.stringify(data);
    data = d; LS.put(o.key, d);
    if (changed && !stopped) o.onData(d, false);
  }
  async function tick(force) {
    if (stopped || running) return;
    if (!force && ((o.busy && o.busy()) || (typeof document !== 'undefined' && document.hidden))) return;
    running = true;
    try {
      if (force || !data || !o.version) await load();
      else { const v = await o.version(); if (v && v !== verOf(data)) await load(); }
      o.onLive && o.onLive(true);
    } catch (e) { o.onLive && o.onLive(false); if (String(e && e.message) === 'signed-out') throw e; }
    finally { running = false; }
  }
  tick(true).catch(() => {});
  timer = setInterval(() => tick(false).catch(() => {}), every);
  return { stop() { stopped = true; clearInterval(timer); }, now: () => tick(true), get data() { return data; } };
}
