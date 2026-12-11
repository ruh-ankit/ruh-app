// Saved data first, then smart refresh (Common Points §2): the saved copy shows at once on open; every 20 seconds a tiny
// "anything new?" call; only when the data version changed is the data loaded again and the screen redrawn.
// Never while a form or slip is open (busy()), never while the phone screen is off.
//
// A1 delta sync (opt-in, off unless an app passes `delta`): when the version changes, instead of re-downloading the whole
// dataset we can fetch only the rows that changed since the copy we hold and merge them (see shared/merge.js). It is always
// safe: if a delta fetch or merge fails for any reason it falls back to a full load (the old path), and a full load also
// runs every few refreshes on its own, so the saved copy can never quietly drift from the server.
import { LS } from './core.js';

/**
 * opts: {key, load: () => Promise<data>, version?: () => Promise<string>, verOf?: (data) => string, every = 20000,
 *        onData(data, fromSaved), onLive(ok), busy?: () => boolean,
 *        delta?: (since) => Promise<deltaPayload>, applyDelta?: (data, deltaPayload) => data,
 *        cursorOf?: (data) => cursor, resyncEvery = 12}
 * Returns {stop(), now()}.
 */
export function liveData(o) {
  const every = o.every || 20000, verOf = o.verOf || ((d) => d && d.ver);
  const cursorOf = o.cursorOf || ((d) => d && d.maxts), resyncEvery = o.resyncEvery || 12;
  const canDelta = typeof o.delta === 'function' && typeof o.applyDelta === 'function';
  let data = LS.json(o.key), timer = null, stopped = false, running = false, sinceFull = 0;
  if (data) o.onData(data, true);
  async function load() {
    const d = await o.load();
    const changed = !data || JSON.stringify(d) !== JSON.stringify(data);
    data = d; LS.put(o.key, d); sinceFull = 0;
    if (changed && !stopped) o.onData(d, false);
  }
  async function loadDelta() {
    const d = o.applyDelta(data, await o.delta(cursorOf(data)));   // throws → caller full-loads
    const changed = JSON.stringify(d) !== JSON.stringify(data);
    data = d; LS.put(o.key, d); sinceFull++;
    if (changed && !stopped) o.onData(d, false);
  }
  async function refresh() {
    // version changed → bring the new data in. Prefer a delta when we can, but full-load on first load, when we have no
    // cursor, every resyncEvery-th refresh (self-heal), or if the delta path throws.
    if (canDelta && data && cursorOf(data) && sinceFull < resyncEvery) {
      try { await loadDelta(); return; } catch { /* fall through to a full load */ }
    }
    await load();
  }
  async function tick(force) {
    if (stopped || running) return;
    if (!force && ((o.busy && o.busy()) || (typeof document !== 'undefined' && document.hidden))) return;
    running = true;
    try {
      if (force || !data || !o.version) await load();
      else { const v = await o.version(); if (v && v !== verOf(data)) await refresh(); }
      o.onLive && o.onLive(true);
    } catch (e) { o.onLive && o.onLive(false); if (String(e && e.message) === 'signed-out') throw e; }
    finally { running = false; }
  }
  tick(true).catch(() => {});
  timer = setInterval(() => tick(false).catch(() => {}), every);
  return { stop() { stopped = true; clearInterval(timer); }, now: () => tick(true), get data() { return data; } };
}
