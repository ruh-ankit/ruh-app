// RUH — ONE report engine for every app (Ankit 21 Dec 2026: "one common point to make every report beautiful and presentable",
// "automatically downloadable from here", "available from their respective apps as well").
// A report is a plain SPEC; this engine renders it the same premium way everywhere and gives View (paper), PDF and Excel.
// The Ruh logo, the stamp (who / when / page) and the Share→PDF come from the shared paper (ui.js printPaper); Excel from xlsx_write.js.
//
//   spec = {
//     title: 'Purchase orders',            // already in the person's language
//     mode:  'con' | 'det',                 // Consolidated (summary) or Detailed
//     meta:  [{ k: 'Period', v: '1–21 Dec' }, …],   // small line under the title
//     columns: [{ key, label, num?, money?, pct?, date?, name?, right? }],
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
const THB = 'text-align:left;padding:7px 9px;border-bottom:1px solid var(--edge, #DCD9CA);font-weight:700;color:var(--mute, #56645F);white-space:nowrap';
const TDB = 'padding:7px 9px;border-bottom:1px solid var(--edge, #DCD9CA);vertical-align:top';
const TOTB = 'padding:8px 9px;font-weight:700;border-top:2px solid var(--maroon, #0F3B33);background:var(--tint, #F1EDE2)';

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

// ---- rich blocks (additive, Stage B): when spec.blocks is set the engine renders these in place of the single table.
// Existing reports set columns/rows (no blocks) and are rendered EXACTLY as before. Block kinds:
//   { kind:'table',   heading?, meta?, columns, rows, totals? }
//   { kind:'cards',   heading?, meta?, cards:[{ vendor?, title?, sub?, badges?:[{label,tone?}], columns, rows, totals? }] }
//   { kind:'heatmap', heading?, meta?, colLabels:[…], rows:[{ label, cells:[{v}] }], max? }
const BLKH = 'font-size:13px;font-weight:700;color:var(--maroon, #0F3B33);margin:18px 0 8px';
function blkMeta(m) {
  return (m && m.length) ? `<div style="display:flex;flex-wrap:wrap;gap:14px;font-size:11px;color:var(--mute, #56645F);margin:0 0 8px">${m.map((x) => `<span>${esc(x.k)}: <b style="color:var(--ink, #14211E)">${esc(x.v)}</b></span>`).join('')}</div>` : '';
}
/** a block's table (same look as the single-table report) */
function tableHtml(b) {
  const cols = b.columns || [], rows = b.rows || [];
  const align = (c) => isNum(c) || c.right ? 'text-align:right;' : '';   // right: text that is already formatted, set to the right
  const thead = `<tr>${cols.map((c) => `<th style="${THB};${align(c)}">${esc(c.label)}</th>`).join('')}</tr>`;
  const bodyR = rows.length
    ? rows.map((r) => `<tr>${cols.map((c) => `<td style="${TDB};${align(c)}">${esc(cellText(c, r[c.key]))}</td>`).join('')}</tr>`).join('')
    : `<tr><td style="${TDB};color:var(--mute, #56645F)" colspan="${cols.length}">${esc(rw('noData'))}</td></tr>`;
  const totR = b.totals
    ? `<tr>${cols.map((c, i) => `<td style="${TOTB};${align(c)}">${i === 0 ? esc(rw('total')) : (Object.prototype.hasOwnProperty.call(b.totals, c.key) ? esc(cellText(c, b.totals[c.key])) : '')}</td>`).join('')}</tr>`
    : '';
  return `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;color:var(--ink, #14211E)"><thead>${thead}</thead><tbody>${bodyR}${totR}</tbody></table></div>`;
}
/** one nested card: a header (vendor bold + big title + sub + badges) over a sub-table */
function cardHtml(c) {
  const badges = (c.badges || []).map((b) => { const t = b.tone === 'warn' ? ['var(--red-soft, #F8E6E3)', 'var(--red, #A8322A)'] : b.tone === 'ok' ? ['var(--green-soft, #E2F1E8)', 'var(--green, #1B6E45)'] : ['var(--maroon-soft, #E6EFE9)', 'var(--maroon, #0F3B33)']; return `<span style="background:${t[0]};color:${t[1]};border-radius:999px;padding:2px 9px;font-size:11px;font-weight:700;margin-left:6px;white-space:nowrap">${esc(b.label)}</span>`; }).join('');
  const head = `<div style="display:flex;align-items:baseline;flex-wrap:wrap;gap:2px;padding:9px 12px;background:var(--tint, #F1EDE2);border-bottom:1px solid var(--edge, #DCD9CA)">${c.vendor ? `<span style="font-weight:700;color:var(--ink, #14211E);font-size:13px">${esc(c.vendor)}</span>` : ''}${c.title ? `<span style="font-weight:800;color:var(--maroon, #0F3B33);font-size:17px;margin:0 8px">${esc(c.title)}</span>` : ''}${c.sub ? `<span style="color:var(--mute, #56645F);font-size:11px">${esc(c.sub)}</span>` : ''}<span style="flex:1"></span>${badges}</div>`;
  return `<div style="border:1px solid var(--edge, #DCD9CA);border-radius:11px;overflow:hidden;margin-bottom:10px">${head}<div style="padding:6px 10px 9px">${tableHtml(c)}</div></div>`;
}
/** a matrix with colour by value (rows × colLabels) */
function heatHtml(b) {
  const cols = b.colLabels || [], rows = b.rows || [];
  const max = b.max || Math.max(1, ...rows.map((r) => Math.max(0, ...(r.cells || []).map((c) => Number(c && c.v) || 0))));
  const cell = (v) => { const n = Number(v) || 0; if (!n) return `<td style="${TDB};text-align:right;color:var(--faint, #A9B2AD)">·</td>`; const t = Math.max(0, Math.min(1, n / max)); return `<td style="${TDB};text-align:right;background:rgba(var(--brand-rgb, 15, 59, 51),${(0.07 + 0.73 * t).toFixed(3)});color:${t > 0.5 ? 'var(--on-brand, #F6F2E8)' : 'var(--ink, #14211E)'};font-weight:600">${esc(fmtNum(n))}</td>`; };
  const thead = `<tr><th style="${THB}"></th>${cols.map((c) => `<th style="${THB};text-align:right">${esc(c)}</th>`).join('')}</tr>`;
  const body = rows.length
    ? rows.map((r) => `<tr><td style="${TDB};font-weight:600;white-space:nowrap">${esc(r.label)}</td>${(r.cells || []).map((c) => cell(c && c.v)).join('')}</tr>`).join('')
    : `<tr><td style="${TDB};color:var(--mute, #56645F)" colspan="${cols.length + 1}">${esc(rw('noData'))}</td></tr>`;
  return `<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;color:var(--ink, #14211E)"><thead>${thead}</thead><tbody>${body}</tbody></table></div>`;
}
function renderBlock(b) {
  const head = b.heading ? `<div style="${BLKH}">${esc(b.heading)}</div>` : '';
  if (b.kind === 'cards') return `${head}${blkMeta(b.meta)}${(b.cards || []).length ? b.cards.map(cardHtml).join('') : `<p style="color:var(--mute, #56645F);font-size:12px;padding:4px 2px">${esc(rw('noData'))}</p>`}`;
  if (b.kind === 'heatmap') return `${head}${blkMeta(b.meta)}${heatHtml(b)}`;
  return `${head}${blkMeta(b.meta)}${tableHtml(b)}`;
}
/** blocks → a single Excel sheet (headings, sub-tables, heatmap matrix) */
function blocksToSheet(blocks) {
  const out = [];
  blocks.forEach((b, bi) => {
    if (bi) out.push([]);
    if (b.heading) out.push([b.heading]);
    if (b.kind === 'heatmap') {
      out.push([''].concat(b.colLabels || []));
      (b.rows || []).forEach((r) => out.push([r.label].concat((r.cells || []).map((c) => (c && c.v) ? Number(c.v) : 0))));
    } else if (b.kind === 'cards') {
      (b.cards || []).forEach((c) => {
        out.push([[c.vendor, c.title, c.sub].filter(Boolean).join('  ·  ')]);
        const cols = c.columns || [];
        out.push(cols.map((x) => x.label));
        (c.rows || []).forEach((r) => out.push(cols.map((x) => cellRaw(x, r[x.key]))));
        if (c.totals) out.push(cols.map((x, i) => i === 0 ? rw('total') : (Object.prototype.hasOwnProperty.call(c.totals, x.key) ? cellRaw(x, c.totals[x.key]) : '')));
      });
    } else {
      const cols = b.columns || [];
      out.push(cols.map((x) => x.label));
      (b.rows || []).forEach((r) => out.push(cols.map((x) => cellRaw(x, r[x.key]))));
      if (b.totals) out.push(cols.map((x, i) => i === 0 ? rw('total') : (Object.prototype.hasOwnProperty.call(b.totals, x.key) ? cellRaw(x, b.totals[x.key]) : '')));
    }
  });
  return out;
}

/** the inner body of the report paper: a small meta line, then the table with a bold totals row */
export function reportBodyHtml(spec) {
  const cols = spec.columns || [], rows = spec.rows || [];
  const meta = (spec.meta || []).length
    ? `<div style="display:flex;flex-wrap:wrap;gap:16px;font-size:11px;color:var(--mute, #56645F);margin:2px 0 12px">${spec.meta.map((m) => `<span>${esc(m.k)}: <b style="color:var(--ink, #14211E)">${esc(m.v)}</b></span>`).join('')}</div>` : '';
  if (spec.blocks && spec.blocks.length) return `${meta}${spec.blocks.map(renderBlock).join('')}`;
  const align = (c) => isNum(c) || c.right ? 'text-align:right;' : '';   // right: text that is already formatted, set to the right
  const thead = `<tr>${cols.map((c) => `<th style="${THB};${align(c)}">${esc(c.label)}</th>`).join('')}</tr>`;
  const bodyR = rows.length
    ? rows.map((r) => `<tr>${cols.map((c) => `<td style="${TDB};${align(c)}">${esc(cellText(c, r[c.key]))}</td>`).join('')}</tr>`).join('')
    : `<tr><td style="${TDB};color:var(--mute, #56645F)" colspan="${cols.length}">${esc(rw('noData'))}</td></tr>`;
  const totR = spec.totals
    ? `<tr>${cols.map((c, i) => `<td style="${TOTB};${align(c)}">${i === 0 ? esc(rw('total')) : (Object.prototype.hasOwnProperty.call(spec.totals, c.key) ? esc(cellText(c, spec.totals[c.key])) : '')}</td>`).join('')}</tr>`
    : '';
  return `${meta}<div style="overflow-x:auto"><table style="width:100%;border-collapse:collapse;font-size:12px;color:var(--ink, #14211E)">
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
  const fname = (spec.fileBase || ('Ruh ' + spec.title)).replace(/[\\/:*?"<>|]+/g, '-').slice(0, 90) + '.xlsx';
  if (spec.blocks && spec.blocks.length) { saveBlob(xlsxBlob(blocksToSheet(spec.blocks), spec.title), fname); return; }
  const cols = spec.columns || [], rows = spec.rows || [];
  const out = [cols.map((c) => c.label)];
  rows.forEach((r) => out.push(cols.map((c) => cellRaw(c, r[c.key]))));
  if (spec.totals) out.push(cols.map((c, i) => i === 0 ? rw('total') : (Object.prototype.hasOwnProperty.call(spec.totals, c.key) ? cellRaw(c, spec.totals[c.key]) : '')));
  saveBlob(xlsxBlob(out, spec.title), fname);
}

/** sum helper for a build() to make its totals row */
export function sumRows(rows, keys) {
  const t = {}; keys.forEach((k) => { t[k] = rows.reduce((a, r) => a + (Number(r[k]) || 0), 0); }); return t;
}
