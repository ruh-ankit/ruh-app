// Masters — ONE download bar (Excel + PDF of all the columns) for every master tab (Ankit 16 Dec: everything from Ruh Central,
// and each tab downloadable). DRY: this one helper is used by Lists, Colours and Designs; the SKUs tab already had its own
// Excel+PDF (admin.js) and is left as it is. Read-only: it only reads what is already on screen — no DB, no server call.
import { pick } from './words.js';
import { esc } from './core.js';
import { xlsxBlob } from './xlsx_write.js';
import { saveBlob, fileName } from './share.js';
import { printPaper, toast } from './ui.js';

const EW = {
  en: { xl: 'Excel', pdf: 'PDF', none: 'Nothing to download', done: 'Downloaded' },
  hi: { xl: 'एक्सेल', pdf: 'PDF', none: 'डाउनलोड के लिए कुछ नहीं', done: 'डाउनलोड हुआ' },
  bn: { xl: 'এক্সেল', pdf: 'PDF', none: 'ডাউনলোডের কিছু নেই', done: 'ডাউনলোড হয়েছে' },
};
const E = pick(EW);

/** The two download buttons (Excel = main, PDF = plain). `id` prefixes the button ids so more than one bar can sit on a screen. */
export function dlBar(id = 'm') {
  return `<button id="${esc(id)}xl" class="btn-main">${esc(E('xl'))}</button><button id="${esc(id)}pdf">${esc(E('pdf'))}</button>`;
}

/** Wire the two buttons. getData() → { title, head:[...], rows:[[...], ...], note? }.
 *  Excel keeps every column; PDF shows the same columns with the Ruh logo + date on top (printPaper). */
export function wireDl(root, getData, id = 'm') {
  const xl = root.querySelector('#' + id + 'xl');
  if (xl) xl.onclick = () => {
    const d = getData() || {}; if (!d.rows || !d.rows.length) return toast(E('none'), true);
    try { saveBlob(xlsxBlob([d.head, ...d.rows], String(d.title || 'Ruh').replace(/[^\w ]+/g, ' ').trim().slice(0, 28) || 'Sheet1'), fileName(d.title || 'Ruh list', 'xlsx')); toast(`${E('done')} · ${d.rows.length}`); }
    catch (e) { toast(String(e.message || e), true); }
  };
  const pdf = root.querySelector('#' + id + 'pdf');
  if (pdf) pdf.onclick = () => {
    const d = getData() || {}; if (!d.rows || !d.rows.length) return toast(E('none'), true);
    const cell = (v) => `<td style="padding:4px 6px;border-bottom:1px solid #F4EFE8">${esc(v == null ? '' : String(v))}</td>`;
    // one table for a set of rows; a shared <thead>
    const tbl = (rows) => `<table style="width:100%;border-collapse:collapse;font-size:11px"><thead><tr>${d.head.map((h) => `<th style="text-align:left;padding:4px 6px;border-bottom:1px solid #EDE6DC;color:#8A7F76">${esc(h)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map(cell).join('')}</tr>`).join('')}</tbody></table>`;
    // grouped PDF when getData returns groups:[{title, rows}]; otherwise one flat table
    const body = Array.isArray(d.groups) && d.groups.length
      ? d.groups.map((g) => `<h3 style="margin:16px 0 4px;font-size:13px;color:var(--maroon);font-weight:700">${esc(g.title)} · ${g.rows.length}</h3>${tbl(g.rows)}`).join('')
      : tbl(d.rows);
    try {
      printPaper(d.title || 'Ruh list',
        `${d.note ? `<p style="color:#8A7F76;font-size:12px;margin:0 0 6px">${esc(d.note)}</p>` : ''}<p style="color:#8A7F76;font-size:12px;margin:0 0 8px">${d.rows.length}</p>${body}`,
        d.title || 'Ruh list');
    } catch (e) { toast(String(e.message || e), true); }
  };
}
