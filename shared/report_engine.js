// RUH — ONE report engine for every app (Ankit 21 Dec 2026: "one common point to make every report beautiful and presentable",
// "automatically downloadable from here", "available from their respective apps as well").
// A report is a plain SPEC; this engine renders it the same premium way everywhere and gives View (paper), PDF and Excel.
// The Ruh logo, the stamp (who / when / page) and the Share→PDF come from the shared paper (ui.js printPaper); Excel from xlsx_write.js.
//
//   spec = {
//     title: 'Purchase orders',            // already in the person's language
//     mode:  'con' | 'det',                 // Consolidated (summary) or Detailed
//     meta:  [{ k: 'Period', v: '1–21 Dec' }, …],   // small line under the title
//     columns: [{ key, label, num?, money?, pct?, date?, name? }],
//     rows:    [ { …by key } ],
//     totals?: { <key>: value },            // bold totals row
//     fileBase: 'Ruh Purchase orders'       // English file name
//   }
import { esc } from './core.js';
import { fmtNum, fmtMoney, fmtDate, fmtName } from './format.js';
import { printPaper } from './ui.js';
import { xlsxBlob } from './xlsx_write.js';
import { saveBlob, makeFile } from './share.js';
import { lang } from './words.js';

const W = {
  en: { reports: 'Reports', view: 'View', pdf: 'PDF', excel: 'Excel', con: 'Summary', det: 'Detailed', total: 'Total', noData: 'Nothing to show yet', making: 'Making the file…', fail: 'Could not make the file', openApp: 'Open in the app' },
  hi: { reports: 'रिपोर्ट', view: 'देखें', pdf: 'PDF', excel: 'Excel', con: 'सारांश', det: 'पूरा', total: 'कुल', noData: 'अभी कुछ नहीं', making: 'फ़ाइल बन रही है…', fail: 'फ़ाइल नहीं बनी', openApp: 'ऐप में खोलें' },
  bn: { reports: 'রিপোর্ট', view: 'দেখুন', pdf: 'PDF', excel: 'Excel', con: 'সারাংশ', det: 'পূর্ণ', total: 'মোট', noData: 'এখনও কিছু নেই', making: 'ফাইল তৈরি হচ্ছে…', fail: 'ফাইল তৈরি হয়নি', openApp: 'অ্যাপে খুলুন' },
};
export const rw = (k) => (W[lang()] || W.en)[k] || W.en[k];

const isNum = (c) => c.num || c.money || c.pct;
const THB = 'text-align:left;padding:7px 9px;border-bottom:1px solid #eadfe0;font-weight:700;color:#5c4a4d;white-space:nowrap';
const TDB = 'padding:7px 9px;border-bottom:1px solid #f3edec;vertical-align:top';
const TOTB = 'padding:8px 9px;font-weight:700;border-top:2px solid #7a1f2b;background:#faf5f5';

/** one cell → display text (uses the shared formatters only) */
function cellText(c, v) {
  if (v === null || v === undefined || v === '') return c.num || c.money || c.pct ? '0' : '';
  if (c.money) return fmtMoney(v);
  if (c.pct) return fmtNum(v) + '%';
  if (c.num) return fmtNum(v);
  if (c.date) return fmtDate(v);
  if (c.name) return fmtName(v);
  return String(v);
}
/** Excel keeps numbers as numbers so totals and sorting work in Excel itself */
function cellRaw(c, v) {
  if (c.num || c.money || c.pct) { const x = Number(v); return Number.isFinite(x) ? x : 0; }
  if (c.date) return fmtDate(v);
  if (c.name) return fmtName(v);
  return v === null || v === undefined ? '' : String(v);
}

/** the inner body of the report paper: a small meta line, then the table with a bold totals row */
export function reportBodyHtml(spec) {
  const cols = spec.columns || [], rows = spec.rows || [];
  const meta = (spec.meta || []).length
    ? `<div style="display:flex;flex-wrap:wrap;gap:16px;font-size:11px;color:#8a7d80;margin:2px 0 12px">${spec.meta.map((m) => `<span>${esc(m.k)}: <b style="color:#241a1c">${esc(m.v)}</b></span>`).join('')}</div>` : '';
  const align = (c) => isNum(c) ? 'text-align:right;' : '';
  const thead = `<tr>${cols.map((c) => `<th style="${THB};${align(c)}">${esc(c.label)}</th>`).join('')}</tr>`;
  const bodyR = rows.length
    ? rows.map((r) => `<tr>${cols.map((c) => `<td style="${TDB};${align(c)}">${esc(cellText(c, r[c.key]))}</td>`).join('')}</tr>`).join('')
    : `<tr><td style="${TDB};color:#8a7d80" colspan="${cols.length}">${esc(rw('noData'))}</td></tr>`;
  const totR = spec.totals
    ? `<tr>${cols.map((c, i) => `<td style="${TOTB};${align(c)}">${i === 0 ? esc(rw('total')) : (Object.prototype.hasOwnProperty.call(spec.totals, c.key) ? esc(cellText(c, spec.totals[c.key])) : '')}</td>`).join('')}</tr>`
    : '';
  return `${meta}<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;color:#241a1c">
    <thead>${thead}</thead><tbody>${bodyR}${totR}</tbody></table></div>`;
}

/** View: open the beautiful Ruh paper (logo + title + stamp + Share→PDF + Print) */
export function openReport(spec) {
  printPaper(spec.title, reportBodyHtml(spec), spec.fileBase || ('Ruh ' + spec.title));
}

/** one-tap PDF: render the paper off-screen → A4 PDF (same look as View) → download */
export async function reportPdf(spec) {
  const host = document.createElement('div'); host.className = 'rh-paper';
  host.style.cssText = 'position:fixed;left:-10000px;top:0;width:800px';
  host.innerHTML = `<div class="paper"><div class="paper-head"><img src="./ruh-logo.png" alt="Ruh"><div><b>${esc(spec.title)}</b></div></div>${reportBodyHtml(spec)}</div>`;
  document.body.appendChild(host);
  try { const f = await makeFile(host.querySelector('.paper'), 'pdf', spec.fileBase || ('Ruh ' + spec.title), 'auto'); saveBlob(f.blob, f.name); return 'ok'; }
  catch (_) { return 'fail'; }
  finally { host.remove(); }
}

/** one-tap Excel: headings + rows + a totals row, numbers kept as numbers */
export function reportExcel(spec) {
  const cols = spec.columns || [], rows = spec.rows || [];
  const out = [cols.map((c) => c.label)];
  rows.forEach((r) => out.push(cols.map((c) => cellRaw(c, r[c.key]))));
  if (spec.totals) out.push(cols.map((c, i) => i === 0 ? rw('total') : (Object.prototype.hasOwnProperty.call(spec.totals, c.key) ? cellRaw(c, spec.totals[c.key]) : '')));
  saveBlob(xlsxBlob(out, spec.title), (spec.fileBase || ('Ruh ' + spec.title)).replace(/[\\/:*?"<>|]+/g, '-').slice(0, 90) + '.xlsx');
}

/** sum helper for a build() to make its totals row */
export function sumRows(rows, keys) {
  const t = {}; keys.forEach((k) => { t[k] = rows.reduce((a, r) => a + (Number(r[k]) || 0), 0); }); return t;
}
