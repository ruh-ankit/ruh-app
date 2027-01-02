// Purchase › Suppliers: each supplier's vendor card (GST number, phone, address) — 2 Jan 2027, the last piece of the five-place menu.
// The card itself is saved by New entry's own editor (bill_screen.js); this file only reads the cards for the Suppliers list,
// shows one short line under each supplier and the button that opens the editor. Nothing is saved here.
// Shown only to a person with the "See vendor names" tick (the server answers vendors:false otherwise).
import { rpc } from '../../shared/auth.js';
import { esc } from '../../shared/core.js';
import { pick } from '../../shared/words.js';

const W = {
  en: { btn: 'Vendor card', none: 'GST number not filled', unreg: 'Not registered for GST', ok: 'Saved' },
  hi: { btn: 'वेंडर कार्ड', none: 'GST नंबर नहीं भरा', unreg: 'GST में रजिस्टर्ड नहीं', ok: 'सेव हो गया' },
  bn: { btn: 'ভেন্ডর কার্ড', none: 'GST নম্বর ভরা হয়নি', unreg: 'GST-তে রেজিস্টার্ড নয়', ok: 'সেভ হয়েছে' },
};
const L = pick(W);
const up = (v) => String(v || '').trim().toUpperCase();

let C = null, at = 0, busy = false, forTest = null;
/** read the cards (once in 30 s unless forced; again when practice is switched) */
export async function loadCards(test, redraw, force) {
  if (forTest !== !!test) { C = null; at = 0; forTest = !!test; }
  if (busy || (!force && Date.now() - at < 30e3)) return; busy = true;
  try { const r = await rpc('ruh_po_bill2_data', { p_test: !!test }); if (r && r.ok) C = r; } catch { /* the list stays as it was */ }
  busy = false; at = Date.now(); if (redraw) redraw();
}
/** may this person see and fill vendor cards? (known only after the read) */
export const cardsOn = () => !!(C && C.vendors);
const cardOf = (name) => (C && C.vendorList || []).find((x) => up(x.name) === up(name)) || null;
/** the short line under a supplier: its GST number, "not registered", or an amber "not filled" */
export function cardLine(name) {
  if (!cardsOn()) return '';
  const c = cardOf(name);
  if (c && c.gstin) return `<span data-vcl="ok" class="keepcase">GSTIN ${esc(c.gstin)}</span>`;
  if (c && c.unreg) return `<span data-vcl="unreg">${esc(L('unreg'))}</span>`;
  return `<span data-vcl="none" style="color:var(--amber);font-weight:600">${esc(L('none'))}</span>`;
}
/** the button on a supplier's line (only for a person who may fill cards) */
export const cardBtn = (name) => (cardsOn() && C.canWork !== false
  ? `<div style="margin-top:8px"><button class="chip" data-vcard="${esc(name)}">${esc(L('btn'))}</button></div>` : '');
/** how many suppliers of the list still have no GST number and are not marked "not registered" */
export const cardsLeft = (names) => (cardsOn() ? (names || []).filter((n) => { const c = cardOf(n); return !(c && (c.gstin || c.unreg)); }).length : 0);
/** is this supplier's GST number still missing (no number and not marked "not registered")? false until the cards are read */
export const cardMissing = (name) => { if (!cardsOn()) return false; const c = cardOf(name); return !(c && (c.gstin || c.unreg)); };
