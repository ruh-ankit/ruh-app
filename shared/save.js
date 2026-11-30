// RUH SHELL — one door for every save (common points §9, Ankit 30 Nov 2026 13:05: no double saves).
//   save('ruh_po_grn', { p: {...} }, buttonEl)   → runs the app's save function on the server through public.ruh_save
//   saveDoor('production', 'slip', body, btn)   → the same for an Edge Function door (body.save_id)
// 1. The button locks on the first tap and shows "Saving…"; it unlocks only after the reply (also when the reply is an error).
// 2. A second tap while the first is running gets the SAME answer — nothing is sent twice.
// 3. Every save carries a save_id made here. If the network fails and the person taps again with the same entry, the same
//    save_id goes again, so the server returns the first result instead of saving twice (core.saves, unique save_id).
// 4. The server's guards (same slip twice, more than ordered / given) come back as plain EN / HI / BN messages.
import { rpc, fn } from './auth.js';
import { lang } from './words.js';

const running = new Map();   // same entry → the save in progress
const again = new Map();     // same entry → save_id to reuse after a network failure
const W = { en: 'Saving…', hi: 'सेव हो रहा है…', bn: 'সেভ হচ্ছে…' };
export const newSaveId = () => (globalThis.crypto && crypto.randomUUID ? crypto.randomUUID()
  : 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => ((Math.random() * 16) | 0).toString(16)));

function lock(btn) {
  if (typeof document !== 'undefined') document.body.dataset.saving = '1';
  if (!btn) return () => { if (typeof document !== 'undefined' && !running.size) delete document.body.dataset.saving; };
  const was = btn.innerHTML; btn.disabled = true; btn.setAttribute('aria-busy', 'true'); btn.textContent = W[lang()] || W.en;
  return () => { if (btn.isConnected) { btn.disabled = false; btn.removeAttribute('aria-busy'); btn.innerHTML = was; }
    if (typeof document !== 'undefined' && !running.size) delete document.body.dataset.saving; };
}
/** the server's message in the person's language */
export function plain(r) {
  if (!r || typeof r !== 'object' || r.ok !== false) return r;
  const m = lang() === 'hi' ? r.msg_hi : lang() === 'bn' ? r.msg_bn : null;
  return m ? { ...r, msg: m } : r;
}
const tapped = () => (typeof document !== 'undefined' && document.activeElement && document.activeElement.tagName === 'BUTTON' ? document.activeElement : null);
async function once(key, send, btn) {
  if (running.has(key)) return running.get(key);
  btn = btn || tapped();
  const id = again.get(key) || newSaveId();
  const unlock = lock(btn);
  const p = (async () => {
    try { const r = await send(id); again.delete(key); return plain(r); }
    catch (e) { again.set(key, id); throw e; }          // no answer: the same save_id goes again next time
    finally { running.delete(key); unlock(); }
  })();
  running.set(key, p);
  return p;
}
/** save through the shared server door (public.ruh_save: one save per save_id + guards) */
export const save = (name, args = {}, btn = null) =>
  once(name + '|' + JSON.stringify(args), (id) => rpc('ruh_save', { p_fn: name, p_args: args, p_save_id: id }), btn);
/** save through an Edge Function door (the function keeps one slip per save_id) */
export const saveDoor = (door, what, body = {}, btn = null) =>
  once(door + ':' + what + '|' + JSON.stringify(body), (id) => fn(door, what, { ...body, save_id: id }), btn);
/** for tests: is anything saving now? */
export const busy = () => running.size > 0;
