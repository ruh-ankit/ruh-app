// Accounts > Upload: what is in from the Expand ERP, month by month, and what is still missing (20 Dec 2026).
// Data comes from public.ruh_expand_cover(); nothing here changes saved data.
import { esc } from '../../shared/core.js';
const N = (en, hi, bn) => ({ en, hi, bn });
export const ERP_NAMES = { 15: N('Sales', 'बिक्री', 'বিক্রি'), 101: N('Sales returns', 'बिक्री वापसी', 'বিক্রি ফেরত'), 116: N('Purchases', 'खरीद', 'ক্রয়'), 61: N('Purchase returns', 'खरीद वापसी', 'ক্রয় ফেরত'),
  27: N('Orders', 'ऑर्डर', 'অর্ডার'), 83: N('Ledger', 'खाता', 'খাতা'), 68: N('Purchase orders', 'खरीद ऑर्डर', 'ক্রয় অর্ডার'), 278: N('Goods received', 'माल आया', 'মাল এসেছে'),
  17: N('Deleted entries', 'हटाई गई एंट्री', 'মুছে ফেলা এন্ট্রি'), 13: N('Back-dated entries', 'पिछली तारीख की एंट्री', 'পুরনো তারিখের এন্ট্রি'),
  326: N('Customer dues', 'ग्राहक बकाया', 'গ্রাহকের বাকি'), 358: N('Supplier dues', 'सप्लायर बकाया', 'সাপ্লায়ারের বাকি'), 351: N('Stock by in-date', 'आने की तारीख से स्टॉक', 'আসার তারিখ অনুযায়ী স্টক'),
  310: N('Stock', 'स्टॉक', 'স্টক'), 399: N('Stock value', 'स्टॉक मूल्य', 'স্টকের মূল্য'), 18: N('Products', 'प्रोडक्ट', 'প্রোডাক্ট'), 228: N('Price list', 'रेट लिस्ट', 'দামের তালিকা'),
  286: N('Customers and suppliers', 'ग्राहक और सप्लायर', 'গ্রাহক ও সাপ্লায়ার'), 404: N('Account heads', 'खाता शीर्ष', 'হিসাবের খাত') };
export const ERP_DATED = [15, 101, 116, 61, 27, 83, 68, 278, 17, 13], ERP_SINGLE = [326, 358, 351, 399, 18, 228, 286, 404];   // 310 Stock Listing is not asked for: 284 MB with photos; 399 and 18 carry the same stock and product facts
export const ERP_W = {
  en: { erpIn: 'From the ERP', erpMap: 'What is in', erpMiss: 'Still missing', erpNone: 'Nothing is missing', erpIs: 'In', erpGap: 'Missing', erpNo: 'Not in ERP', erpNever: 'Not uploaded yet', erpOld: 'Old', erpNo2: 'No.',
    erpRes: 'Files read', erpAdded: 'Added', erpSame: 'Already in', erpNotOurs: 'Not an ERP report', erpNew: 'new', erpChg: 'changed', erpGone: 'no longer in ERP', erpBig: 'File too big', erpChk: 'The app will check this file', erpFail: 'Could not be read', erpTests: 'Checks', erpAllOk: 'All checks passed', erpDiff: 'Books and ERP file differ', erpShr: 'Many rows went missing', erpRows: 'rows' },
  hi: { erpIn: 'ERP से', erpMap: 'क्या आ चुका है', erpMiss: 'अभी बाकी', erpNone: 'कुछ बाकी नहीं', erpIs: 'आ गया', erpGap: 'बाकी', erpNo: 'ERP में नहीं', erpNever: 'अभी अपलोड नहीं हुआ', erpOld: 'पुराना', erpNo2: 'नं.',
    erpRes: 'फ़ाइलें पढ़ी गईं', erpAdded: 'जुड़ गया', erpSame: 'पहले से है', erpNotOurs: 'ERP रिपोर्ट नहीं', erpNew: 'नए', erpChg: 'बदले', erpGone: 'अब ERP में नहीं', erpBig: 'फ़ाइल बहुत बड़ी', erpChk: 'ऐप यह फ़ाइल जाँचेगा', erpFail: 'पढ़ी नहीं जा सकी', erpTests: 'जाँच', erpAllOk: 'सारी जाँच ठीक', erpDiff: 'खाते और ERP फ़ाइल अलग हैं', erpShr: 'बहुत सी पंक्तियाँ गायब', erpRows: 'पंक्तियाँ' },
  bn: { erpIn: 'ERP থেকে', erpMap: 'কী এসেছে', erpMiss: 'এখনও বাকি', erpNone: 'কিছু বাকি নেই', erpIs: 'এসেছে', erpGap: 'বাকি', erpNo: 'ERP-তে নেই', erpNever: 'এখনও আপলোড হয়নি', erpOld: 'পুরনো', erpNo2: 'নং',
    erpRes: 'ফাইল পড়া হয়েছে', erpAdded: 'যোগ হয়েছে', erpSame: 'আগে থেকেই আছে', erpNotOurs: 'ERP রিপোর্ট নয়', erpNew: 'নতুন', erpChg: 'বদলেছে', erpGone: 'আর ERP-তে নেই', erpBig: 'ফাইল খুব বড়', erpChk: 'অ্যাপ এই ফাইল দেখবে', erpFail: 'পড়া যায়নি', erpTests: 'যাচাই', erpAllOk: 'সব যাচাই ঠিক আছে', erpDiff: 'খাতা ও ERP ফাইল আলাদা', erpShr: 'অনেক সারি হারিয়েছে', erpRows: 'সারি' } };
export const ERP_CSS = `.erp-row{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:2px 10px;padding:9px 0;border-top:1px solid var(--line)}.erp-row:first-child{border-top:0}.erp-row b{font-size:14px}.erp-row small{color:var(--mute);font-size:12px}
.erp-yrs{grid-column:1/-1;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}.erp-yr{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:2px}.erp-yr i{height:11px;border-radius:2px;background:var(--line)}
.erp-yr i.in{background:var(--green)}.erp-yr i.gap{background:var(--red)}.erp-key{display:flex;gap:14px;font-size:12px;color:var(--mute);padding-bottom:6px}.erp-key i{display:inline-block;width:10px;height:10px;border-radius:2px;margin-right:5px;background:var(--line)}
.erp-key i.in{background:var(--green)}.erp-key i.gap{background:var(--red)}.erp-yh{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px;font-size:11px;font-weight:600;color:var(--mute)}`;
const ym = (y, m) => y + '-' + String(m).padStart(2, '0');
// Financial years shown: the last three, ending with the one today is in.
export function erpYears(today) { const y = +String(today).slice(0, 4), m = +String(today).slice(5, 7), fy = m >= 4 ? y : y - 1; return [fy - 2, fy - 1, fy].map((s) => ({ label: s + '-' + String(s + 1).slice(2), months: Array.from({ length: 12 }, (_, i) => (i < 9 ? ym(s, i + 4) : ym(s + 1, i - 8))) })); }
// in = rows are there; gap = a month after the report's first month with nothing; '' = before its first month, or not yet come.
export function erpCells(months, today) { const have = new Set(months || []), first = [...have].sort()[0] || '', now = String(today).slice(0, 7);
  return erpYears(today).map((y) => ({ label: y.label, cells: y.months.map((mm) => ({ m: mm, st: have.has(mm) ? 'in' : (first && mm > first && mm <= now ? 'gap' : '') })) })); }
export function erpMissing(c, today) { const out = [], t = String(today || '').slice(0, 10); if (!c) return out;
  for (const k of ERP_DATED) { const ms = (c.months || {})[k] || []; if (!ms.length) { out.push({ k, why: 'never' }); continue; } const gaps = erpCells(ms, t).flatMap((y) => y.cells.filter((x) => x.st === 'gap').map((x) => x.m)); if (gaps.length) out.push({ k, why: 'gap', months: gaps }); }
  for (const k of ERP_SINGLE) { const d = (c.last || {})[k]; if (!d) out.push({ k, why: 'never' }); else if ((Date.parse(t) - Date.parse(d)) / 864e5 > 7) out.push({ k, why: 'old', date: d }); }
  return out; }
export function erpCoverHtml(c, lang, L, fmtDate, fmtMonth) { if (!c || !c.today) return '';
  const nm = (k) => esc((ERP_NAMES[k] || {})[lang] || (ERP_NAMES[k] || {}).en || k), no = (k) => `<small>${esc(L('erpNo2'))} ${k}</small>`, yrs = erpYears(c.today), miss = erpMissing(c, c.today);
  const dated = ERP_DATED.map((k) => { const ms = (c.months || {})[k] || []; const ys = erpCells(ms, c.today);
    return `<div class="erp-row" data-erp="${k}"><b>${nm(k)}</b>${no(k)}${ms.length ? `<div class="erp-yrs">${ys.map((y) => `<span class="erp-yr">${y.cells.map((x) => `<i class="${x.st}"></i>`).join('')}</span>`).join('')}</div>` : `<small class="bad">${esc(L('erpNever'))}</small>`}</div>`; }).join('');
  const single = ERP_SINGLE.map((k) => { const d = (c.last || {})[k]; return `<div class="erp-row" data-erp="${k}"><b>${nm(k)}</b>${d ? `<small>${esc(fmtDate(d))}</small>` : `<small class="bad">${esc(L('erpNever'))}</small>`}${no(k)}</div>`; }).join('');
  const missRow = (x) => `<div class="erp-row" data-erpmiss="${x.k}"><b>${nm(x.k)}</b>${no(x.k)}<small class="bad">${esc(x.why === 'never' ? L('erpNever') : x.why === 'old' ? L('erpOld') + ' · ' + fmtDate(x.date) : x.months.slice(0, 6).map((m) => fmtMonth(m, 'year')).join(', ') + (x.months.length > 6 ? ' +' + (x.months.length - 6) : ''))}</small></div>`;
  const df = c.diffs || [], sh = c.shrank || [], bad = df.length + sh.length;
  const checks = `<div class="acc-grp"><span>${esc(L('erpTests'))}</span><small>${bad}</small></div><section class="sl-card" data-erpchecks>${bad ? df.slice(0, 12).map((x) => `<div class="erp-row" data-erpdiff="${x.report}"><b>${nm(x.report)} · ${esc(fmtMonth(x.month, 'year'))}</b>${no(x.report)}<small class="bad">${esc(L('erpDiff'))}</small><small>${esc((x.books_rows == null ? '—' : x.books_rows) + ' / ' + (x.erp_rows == null ? '—' : x.erp_rows) + ' ' + L('erpRows'))}</small></div>`).join('')
    + sh.slice(0, 6).map((x) => `<div class="erp-row" data-erpshr="${x.report}"><b>${nm(x.report)}</b>${no(x.report)}<small class="bad">${esc(L('erpShr'))}</small><small>${esc(x.gone + ' / ' + x.rows + ' ' + L('erpRows'))}</small></div>`).join('') : `<div class="erp-row"><b>${esc(L('erpAllOk'))}</b></div>`}</section>`;
  return checks + `<div class="acc-grp"><span>${esc(L('erpMiss'))}</span><small>${miss.length}</small></div><section class="sl-card" data-erpmisscard>${miss.length ? miss.map(missRow).join('') : `<div class="erp-row"><b>${esc(L('erpNone'))}</b></div>`}</section>
    <div class="acc-grp"><span>${esc(L('erpMap'))}</span><small>${esc(L('erpIn'))}</small></div><section class="sl-card" data-erpmap><div class="erp-key"><span><i class="in"></i>${esc(L('erpIs'))}</span><span><i class="gap"></i>${esc(L('erpGap'))}</span><span><i></i>${esc(L('erpNo'))}</span></div>
      <div class="erp-yh">${yrs.map((y) => `<span>${esc(y.label)}</span>`).join('')}</div>${dated}</section><section class="sl-card" data-erpsingle>${single}</section>`; }
// One line per file after an upload.
export function erpResultHtml(res, lang, L, fmtNum) { if (!res || !res.length) return '';
  const row = (r) => { const nm = r.expand ? esc(((ERP_NAMES[r.expand] || {})[lang] || (ERP_NAMES[r.expand] || {}).en || '') + ' · ' + L('erpNo2') + ' ' + r.expand) : esc(r.label || '');
    const bits = r.ok ? [r.n != null ? fmtNum(r.n) + ' ' + L('erpNew') : '', r.changed ? fmtNum(r.changed) + ' ' + L('erpChg') : '', r.gone ? fmtNum(r.gone) + ' ' + L('erpGone') : ''].filter(Boolean).join(' · ') : '';
    return `<div class="erp-row" data-erpres="${r.ok ? 'ok' : 'no'}"><b>${nm || esc(r.name)}</b><small class="${r.ok ? '' : 'bad'}">${esc(r.ok ? (r.n || r.changed ? L('erpAdded') : L('erpSame')) : L(r.why === 'big' ? 'erpBig' : r.why === 'fail' ? 'erpFail' : 'erpNotOurs'))}</small><small>${esc(r.name)}</small><small>${esc(bits)}</small></div>`; };
  return `<div class="acc-grp"><span>${esc(L('erpRes'))}</span><small>${res.filter((r) => r.ok).length} / ${res.length}</small></div><section class="sl-card" data-erprescard>${res.map(row).join('')}</section>`; }
