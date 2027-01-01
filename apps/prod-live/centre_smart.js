// Production — the smart lines on a job card (Ankit 19 Dec 2026): what the app sees about this lot, worked out from the
// slips already entered. Warnings only: nothing here stops a save. The sums are in centre_calc.js.
import { pick } from '../../shared/words.js';
import { fmtName, fmtNum, fmtQty } from '../../shared/format.js';
import { stageName } from './stage_words.js';
import { smartLines, karigarStats, prevLot, isOpen } from './centre_calc.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const W = {
  en: { t: 'What the app sees', late: 'Likely late by', over: 'Late by', days: 'days', usual: 'usual', part: 'Not yet given for', load: 'already holds', lots: 'lots', pcs: 'pcs',
    waste: 'more fabric a piece than the last lot', was: 'was', again: 'Make this lot again', need: 'Fabric still to give', asLast: 'going by the last lot' },
  hi: { t: 'ऐप को क्या दिख रहा है', late: 'देर हो सकती है —', over: 'देर हो चुकी —', days: 'दिन', usual: 'आम तौर पर', part: 'अभी नहीं दिया —', load: 'के पास पहले से', lots: 'लॉट', pcs: 'पीस',
    waste: 'पिछले लॉट से ज़्यादा कपड़ा हर पीस में', was: 'पहले', again: 'यही लॉट फिर बनाएँ', need: 'कपड़ा अभी देना बाकी', asLast: 'पिछले लॉट के हिसाब से' },
  bn: { t: 'অ্যাপ যা দেখছে', late: 'দেরি হতে পারে —', over: 'দেরি হয়েছে —', days: 'দিন', usual: 'সাধারণত', part: 'এখনও দেওয়া হয়নি —', load: 'এর কাছে আগে থেকেই', lots: 'লট', pcs: 'পিস',
    waste: 'আগের লটের চেয়ে প্রতি পিসে বেশি কাপড়', was: 'আগে', again: 'এই লট আবার বানান', need: 'কাপড় এখনও দিতে বাকি', asLast: 'আগের লট অনুযায়ী' },
};
const L = pick(W);

let memo = { all: null, today: '', stats: null };
const statsOf = (all, today) => { if (memo.all !== all || memo.today !== today) memo = { all, today, stats: karigarStats(all, today) }; return memo.stats; };

/** the block for one lot. all = every lot the app has loaded (for the karigar's usual days and the lot before this one) */
export function smartHtml(b, all, today, canWrite = false) {
  if (!b || !b.res) return '';
  const lines = isOpen(b) ? smartLines(b, today, { stats: statsOf(all || [], today), prev: prevLot(all || [], b) }) : [];
  const row = (x) => (x.t === 'late' ? `<div class="sm-r red"><b>${x.over ? L('over') : L('late')} ${fmtNum(x.by)} ${L('days')}</b><small>${esc(fmtName(x.karigar))} · ${esc(stageName(x.stage))}${x.usual != null ? ` · ${L('usual')} ${fmtNum(x.usual)} ${L('days')}` : ''}</small></div>`
    : x.t === 'part' ? `<div class="sm-r red"><b>${L('part')} ${esc(stageName(x.stage))}</b><small>${x.parts.map((p) => esc(fmtName(p))).join(', ')}</small></div>`
    : x.t === 'load' ? `<div class="sm-r amber"><b>${esc(fmtName(x.karigar))} ${L('load')} ${fmtNum(x.pcs)} ${L('pcs')}</b><small>${fmtNum(x.lots)} ${L('lots')}</small></div>`
    : x.t === 'need' ? `<div class="sm-r amber"><b>${L('need')}: ${esc(fmtQty(x.qty, x.uom))}</b><small>${esc(fmtName(x.fabric))} · ${L('asLast')}</small></div>`
    : `<div class="sm-r amber"><b>${fmtNum(x.pct)}% ${L('waste')}</b><small>${esc(fmtName(x.fabric))} · ${fmtNum(x.per)} · ${L('was')} ${fmtNum(x.was)}</small></div>`);
  const again = canWrite ? `<button type="button" class="chip sm-again" data-again="${esc(b.job.no)}">${L('again')}</button>` : '';
  if (!lines.length && !again) return '';
  return `<div class="sm-s" data-smart="${esc(b.job.no)}">${lines.length ? `<b>${L('t')}</b>${lines.map(row).join('')}` : ''}${again}</div>`;
}

export const SMART_CSS = `.sm-s{display:grid;gap:6px;padding:8px 0;border-top:1px solid var(--sand,var(--edge))}.sm-s>b{font-size:14px}
.sm-r{display:grid;gap:1px;border-radius:8px;padding:6px 9px;font-size:14px}.sm-r small{font-size:12.5px;opacity:.85}
.sm-r.red{background:var(--red-soft);color:var(--red)}.sm-r.amber{background:var(--gold-tint);color:var(--gold-ink)}.sm-again{justify-self:start}`;
