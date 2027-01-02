// Ruh Central › App settings › Lists › HSN list (Super Admin): the government HSN / SAC Excel file is read here and sent to
// public.ruh_hsn_load in parts. Adds or renames codes only, never removes one. Rules as scripts/hsn_seed.py: 4, 6 or 8 digits, a name.
import { rpc } from '../../shared/auth.js';
import { lang } from '../../shared/words.js';
import { toast } from '../../shared/ui.js';
import { esc } from '../../shared/core.js';
import { fmtNum } from '../../shared/format.js';

const W = {
  en: { t: 'HSN list', now: 'codes in the list now', none: 'The HSN list is not loaded yet.', pick: 'Pick the government HSN file (Excel)', how: 'GST portal › Services › User Services › Search HSN Code › Download HSN Directory in Excel Format.',
    reading: 'Reading the file…', found: 'codes found in the file', sheet: 'sheet', save: 'Save the list', saving: 'Saving', done: 'Saved', added: 'added', changed: 'renamed', same: 'already the same',
    bad: 'No HSN codes were found in this file.', err: 'Could not save. Nothing is lost: tap Save again.', safe: 'Adds or renames codes. Never removes one.', cancel: 'Cancel', xlsx: 'Pick an .xlsx file.' },
  hi: { t: 'HSN सूची', now: 'कोड अभी सूची में', none: 'HSN सूची अभी नहीं भरी गई।', pick: 'सरकारी HSN फ़ाइल (Excel) चुनें', how: 'GST पोर्टल › Services › User Services › Search HSN Code › Download HSN Directory in Excel Format.',
    reading: 'फ़ाइल पढ़ी जा रही है…', found: 'कोड फ़ाइल में मिले', sheet: 'शीट', save: 'सूची सेव करें', saving: 'सेव हो रहा है', done: 'सेव हो गया', added: 'जुड़े', changed: 'नाम बदले', same: 'पहले जैसे',
    bad: 'इस फ़ाइल में HSN कोड नहीं मिले।', err: 'सेव नहीं हुआ। कुछ नहीं खोया: फिर सेव दबाएँ।', safe: 'कोड जोड़ता या नाम बदलता है। कभी हटाता नहीं।', cancel: 'रद्द करें', xlsx: '.xlsx फ़ाइल चुनें।' },
  bn: { t: 'HSN তালিকা', now: 'কোড এখন তালিকায়', none: 'HSN তালিকা এখনও ভরা হয়নি।', pick: 'সরকারি HSN ফাইল (Excel) বাছুন', how: 'GST পোর্টাল › Services › User Services › Search HSN Code › Download HSN Directory in Excel Format.',
    reading: 'ফাইল পড়া হচ্ছে…', found: 'কোড ফাইলে পাওয়া গেছে', sheet: 'শিট', save: 'তালিকা সেভ করুন', saving: 'সেভ হচ্ছে', done: 'সেভ হয়েছে', added: 'যোগ হয়েছে', changed: 'নাম বদলেছে', same: 'আগের মতোই',
    bad: 'এই ফাইলে HSN কোড পাওয়া যায়নি।', err: 'সেভ হয়নি। কিছু হারায়নি: আবার সেভ টিপুন।', safe: 'কোড যোগ করে বা নাম বদলায়। কখনও মোছে না।', cancel: 'বাতিল', xlsx: '.xlsx ফাইল বাছুন।' },
};
const L = (k) => (W[lang()] || W.en)[k] || W.en[k];
export const HSN_WORDS = W;

/** sheets [{ name, rows }] → { rows: [[code, name]…] sorted, first name kept for a code, sheets: [{ name, n }] } */
export function hsnRows(tables) {
  const seen = new Map(), sheets = [];
  for (const t of tables || []) { let ci = -1, di = -1; const n0 = seen.size;
    for (const row of t.rows || []) {
      if (ci < 0) { const low = row.map((c) => String(c ?? '').toLowerCase());
        const c1 = low.findIndex((c) => /(hsn|sac|code|cd)/.test(c) && !/desc/.test(c)), d1 = low.findIndex((c) => /desc/.test(c));
        if (c1 > -1 && d1 > -1) { ci = c1; di = d1; } continue; }
      const code = String(row[ci] ?? '').trim().replace(/\.0$/, '').replace(/ /g, ''), name = String(row[di] ?? '').replace(/\s+/g, ' ').trim();
      if (/^(\d{4}|\d{6}|\d{8})$/.test(code) && name && !seen.has(code)) seen.set(code, name.slice(0, 300)); }
    sheets.push({ name: t.name || '', n: seen.size - n0 }); }
  return { rows: [...seen.entries()].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)), sheets };
}

const H = { info: null, loading: false, read: null, busy: '', done: null, err: '' };
export const hsnReset = () => { H.read = null; H.busy = ''; H.done = null; H.err = ''; };

export function hsnCard() {
  const n = H.info ? Number(H.info.total) || 0 : null;
  const head = `<b>${esc(L('t'))}</b><small class="muted" data-hsnnow>${n === null ? '…' : n ? `${fmtNum(n)} ${esc(L('now'))}` : esc(L('none'))}</small>`;
  let body;
  if (H.busy) body = `<div data-hsnbusy>${esc(H.busy)}</div>`;
  else if (H.read) body = `<div data-hsnfound><b>${fmtNum(H.read.rows.length)}</b> ${esc(L('found'))}<br><small class="muted">${H.read.sheets.map((s) => `${esc(s.name || L('sheet'))}: ${fmtNum(s.n)}`).join(' · ')}</small></div>
    <small class="muted">${esc(L('safe'))}</small>${H.err ? `<div style="color:var(--red)">${esc(H.err)}</div>` : ''}
    <div style="display:flex;gap:8px"><button data-hsncancel style="flex:1;min-height:46px">${esc(L('cancel'))}</button><button class="btn-main" data-hsnsave style="flex:2;min-height:46px">${esc(L('save'))}</button></div>`;
  else body = `${H.done ? `<div data-hsndone style="color:var(--green-2)"><b>${esc(L('done'))}</b> · ${fmtNum(H.done.added)} ${esc(L('added'))} · ${fmtNum(H.done.changed)} ${esc(L('changed'))} · ${fmtNum(H.done.same)} ${esc(L('same'))}</div>` : ''}
    ${H.err ? `<div style="color:var(--red)">${esc(H.err)}</div>` : ''}
    <label class="btn-main" style="display:flex;align-items:center;justify-content:center;min-height:48px;cursor:pointer">${esc(L('pick'))}<input type="file" data-hsnfile accept=".xlsx" hidden></label>
    <small class="muted">${esc(L('how'))}</small>`;
  return `<section class="card" data-hsn style="display:grid;gap:10px;margin-top:14px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:baseline;flex-wrap:wrap">${head}</div>${body}</section>`;
}

export function wireHsn(root, redraw) {
  if (!root.querySelector('[data-hsn]')) return;
  if (!H.info && !H.loading) { H.loading = true; rpc('ruh_hsn_load', { p: {} }).then((r) => { H.info = r || { total: 0 }; }).catch(() => { H.info = { total: 0 }; }).finally(() => { H.loading = false; redraw(); }); }
  const f = root.querySelector('[data-hsnfile]');
  if (f) f.onchange = async () => { const file = f.files && f.files[0]; if (!file) return;
    H.err = ''; H.done = null;
    if (!/\.xlsx$/i.test(file.name)) { H.err = L('xlsx'); return redraw(); }
    H.busy = L('reading'); redraw();
    try { const { xlsxTables } = await import('../../shared/xlsx_rows.js'); const r = hsnRows(await xlsxTables(new Uint8Array(await file.arrayBuffer())));
      if (r.rows.length) H.read = r; else H.err = L('bad'); } catch (_) { H.err = L('bad'); }
    H.busy = ''; redraw(); };
  const c = root.querySelector('[data-hsncancel]'); if (c) c.onclick = () => { hsnReset(); redraw(); };
  const s = root.querySelector('[data-hsnsave]');
  if (s) s.onclick = async () => { const rows = H.read.rows, tot = { added: 0, changed: 0 }; H.err = '';
    try { for (let i = 0; i < rows.length; i += 2000) { H.busy = `${L('saving')} ${fmtNum(Math.min(i + 2000, rows.length))} / ${fmtNum(rows.length)}`; redraw();
        const r = await rpc('ruh_hsn_load', { p: { rows: rows.slice(i, i + 2000) } }); if (!r || r.ok === false) throw new Error('x');
        tot.added += Number(r.added) || 0; tot.changed += Number(r.changed) || 0; H.info = r; }
      H.done = { ...tot, same: rows.length - tot.added - tot.changed }; H.read = null; toast(L('done'));
    } catch (_) { H.err = L('err'); }   // the parts already sent stay; sending again changes nothing more
    H.busy = ''; redraw(); };
}
