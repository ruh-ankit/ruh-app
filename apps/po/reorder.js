// PO smart, phase 3 (18 Dec 2026): reorder hint in Purchase › Fabric stock › By fabric.
// Next to each fabric: how much was given to karigars in the last 60 days (server ruh_po_fabric_use, same counting as the
// fabric ledger) and how many days the stock in hand lasts at that speed. A fabric is flagged "Running low" ONLY when the
// Super Admin has set the PO setting "Fabric Low Days" (blank by default — the app never invents a level).
// READ-ONLY. If the server has no such door yet, nothing extra shows.
import { rpc } from '../../shared/auth.js';
import { pick } from '../../shared/words.js';
import { setting } from '../../shared/settings.js';
import { fmtNum, fmtDay, unitText } from '../../shared/format.js';
import { card } from '../../shared/dash.js';

const W = {
  en: { used: 'Used in last {n} days', usedSince: 'Used since {d}', lasts: 'lasts about {n} days', low: 'Running low', head: 'Running low', noSet: 'Low level not set. Super Admin: set "Fabric Low Days" in settings.',
    rule: 'Low = stock for fewer than {n} days of use', noneLow: 'No fabric is running low.', noUse: 'not used lately' },
  hi: { used: 'पिछले {n} दिन में लगा', usedSince: '{d} से लगा', lasts: 'लगभग {n} दिन चलेगा', low: 'कम बचा है', head: 'कम बचा कपड़ा', noSet: 'कम की सीमा तय नहीं। सुपर एडमिन: सेटिंग में "Fabric Low Days" भरें।',
    rule: 'कम = {n} दिन से कम का स्टॉक', noneLow: 'कोई कपड़ा कम नहीं है।', noUse: 'हाल में नहीं लगा' },
  bn: { used: 'গত {n} দিনে লেগেছে', usedSince: '{d} থেকে লেগেছে', lasts: 'প্রায় {n} দিন চলবে', low: 'কম আছে', head: 'কম থাকা কাপড়', noSet: 'কমের সীমা ঠিক নেই। সুপার অ্যাডমিন: সেটিংসে "Fabric Low Days" দিন।',
    rule: 'কম = {n} দিনের কম ব্যবহারের স্টক', noneLow: 'কোনো কাপড় কম নেই।', noUse: 'সম্প্রতি লাগেনি' },
};
const L = pick(W);
const tx = (k, o = {}) => String(L(k)).replace(/\{(\w)\}/g, (_, x) => o[x] ?? '');
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const todayIST = () => new Date(Date.now() + 5.5 * 3600e3).toISOString().slice(0, 10);

export const U = { d: null, at: 0, busy: false };
/** the "Fabric Low Days" setting: a whole number of days, or 0 when it is blank (no flag) */
export const lowDays = () => { const n = Math.round(Number(String(setting('Fabric Low Days', '') || '').replace(/[^0-9.]/g, ''))); return n > 0 && n <= 365 ? n : 0; };

/** pure (tested): use in the window, days the stock lasts, and the low flag. u = server answer, x = a By-fabric row */
export function useInfo(u, x, today, low) {
  if (!u || !Array.isArray(u.items)) return null;
  const r = u.items.find((i) => i.k === x.k && i.uom === x.uom), q = r ? Number(r.q) || 0 : 0;
  const from = u.first && u.first > u.since ? u.first : u.since, days = Math.max(1, Math.round((Date.parse(today) - Date.parse(from)) / 864e5) + 1);
  const perDay = q / days, left = Number(x.left) || 0, lasts = perDay > 0 ? Math.floor(left / perDay) : null;
  return { q, days, short: from !== u.since, from, lasts, low: !!(low && perDay > 0 && left < perDay * low) };
}

export async function loadUse(redraw) {
  if (U.busy || Date.now() - U.at < 60000) return;
  U.busy = true;
  try { const r = await rpc('ruh_po_fabric_use', { p_days: 60 }); if (r && r.ok) U.d = r; } catch { /* no door yet: nothing extra shows */ }
  U.busy = false; U.at = Date.now(); if (U.d) redraw();
}

/** the small line under a fabric */
export function useNote(x) {
  const i = useInfo(U.d, x, todayIST(), lowDays()); if (!i) return '';
  const u = esc(unitText(x.uom));
  const head = i.short ? tx('usedSince', { d: fmtDay(i.from) }) : tx('used', { n: fmtNum(U.d.days) });
  return `<br><small class="muted" data-use="${esc(x.k)}">${i.q ? `${esc(head)} ${fmtNum(i.q)} ${u}${i.lasts != null ? ' · ' + esc(tx('lasts', { n: fmtNum(i.lasts) })) : ''}` : esc(L('noUse'))}</small>`
    + (i.low ? ` <small class="red" data-low="${esc(x.k)}" style="font-weight:700">● ${esc(L('low'))}</small>` : '');
}

/** the card on top of the list: low fabrics (when the level is set), or the one line asking the Super Admin to set it */
export function useHead(items, superAdmin) {
  if (!U.d) return null;
  const low = lowDays();
  if (!low) return superAdmin ? card('b-f-low', 'alert', L('head'), `<p class="muted" data-lownoset>${esc(L('noSet'))}</p>`) : null;
  const t = todayIST(), list = items.filter((x) => (useInfo(U.d, x, t, low) || {}).low);
  return card('b-f-low', 'alert', L('head'), `<small class="muted">${esc(tx('rule', { n: fmtNum(low) }))}</small>`
    + (list.length ? list.slice(0, 30).map((x) => `<button class="line" data-fopen="${esc(x.k + '|' + x.uom)}" style="width:100%;text-align:left;background:none;border:0"><span><b>${esc((x.code ? x.code + ' · ' : '') + x.name)}</b></span><span class="num red"><b>${fmtNum(x.left)}</b> <small>${esc(unitText(x.uom))}</small></span></button>`).join('')
      : `<p class="muted">${esc(L('noneLow'))}</p>`));
}
