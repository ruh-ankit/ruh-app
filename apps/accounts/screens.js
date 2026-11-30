// Accounts (rulebook "Rulebook – Accounts"; server build 30 Nov 2026 night, Ankit 21:07: read-only Expand views first, uploads next).
// Checklist (one upload box, one card per report with Where to find + Show me) · Expenses · Karigar pay · Ledgers (Expand, read-only).
// Parallel run = TEST: the upload box sorts each file (report + period) on the phone and records a TEST line; the real file still
// goes in through the Google Accounts app (the server cannot write into the Ruh Reports folder).
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick, lang } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo, stats } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName, fmtMonth } from '../../shared/format.js';
import { toast } from '../../shared/ui.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Accounts', check: 'Checklist', exp: 'Expenses', kar: 'Karigar pay', led: 'Ledgers', upAll: 'Upload all files', of: 'of', uploaded: 'Uploaded',
    done: 'Uploaded', late: 'Late', wait: 'Waiting', read: 'Read by Business Analysis', rows: 'rows', where: 'Where to find', show: 'Show me', which: 'Which report is this?',
    save: 'Save', saveAll: 'Save all', notSure: 'Not sure', date: 'Date', type: 'Type', amount: 'Amount ₹', paidBy: 'Paid by', paidTo: 'Paid to', bill: 'Bill no.',
    note: 'Note', add: 'Add expense', pcs: 'pcs', earned: 'Earned', paid: 'Paid', adv: 'Advance', old: 'Old due', bal: 'Balance', noRate: 'rate not set',
    pay: 'Payment', debtors: 'Customers', creditors: 'Vendors', due: 'Due', bills: 'Open bills', pays: 'Payments', back: 'Back', none: 'Nothing here', days: 'days',
    search: 'Search', test: 'TEST', dueBy: 'Due by', more: 'Rates & salary', rates: 'Rates', salary: 'Salary', stage: 'Stage', design: 'Design (blank = all)', rate: 'Rate ₹',
    staff: 'Staff', name: 'Name', monthly: 'Monthly salary ₹', month: 'Month', dPresent: 'Days present', extra: 'Extra ₹', ded: 'Deduction ₹', advCut: 'Advance cut ₹', net: 'Net', markPaid: 'Paid', addStaff: 'Add staff', h1: 'Tap the box, pick the files. The app finds the report and month.',
    h2: 'During the test, also upload the real file in the Google Accounts app.', coll: 'Collection', months: 'Monthly', o90: 'Over 90 days', oldest: 'Oldest bill',
    lastPay: 'Last payment', noPay: 'No payment', parties: 'Parties', sales: 'Sales', ret: 'Returns', got: 'Received', paidOut: 'Paid', asOn: 'As on', vouchers: 'bills' },
  hi: { title: 'अकाउंट्स', check: 'चेकलिस्ट', exp: 'खर्च', kar: 'कारीगर भुगतान', led: 'खाते', upAll: 'सारी फ़ाइलें अपलोड', of: 'में से', uploaded: 'अपलोड',
    done: 'अपलोड हुआ', late: 'देर', wait: 'बाकी', read: 'बिज़नेस एनालिसिस ने पढ़ा', rows: 'लाइन', where: 'कहाँ मिलेगी', show: 'दिखाएँ', which: 'यह कौन सी रिपोर्ट है?',
    save: 'सेव', saveAll: 'सब सेव', notSure: 'पता नहीं', date: 'तारीख', type: 'प्रकार', amount: 'रकम ₹', paidBy: 'किसने दिया', paidTo: 'किसको', bill: 'बिल नं.',
    note: 'नोट', add: 'खर्च जोड़ें', pcs: 'पीस', earned: 'कमाई', paid: 'दिया', adv: 'एडवांस', old: 'पुराना बाकी', bal: 'बाकी', noRate: 'रेट नहीं',
    pay: 'भुगतान', debtors: 'ग्राहक', creditors: 'वेंडर', due: 'बाकी', bills: 'खुले बिल', pays: 'भुगतान', back: 'वापस', none: 'कुछ नहीं', days: 'दिन',
    search: 'खोजें', test: 'TEST', dueBy: 'आख़िरी तारीख', more: 'रेट और वेतन', rates: 'रेट', salary: 'वेतन', stage: 'स्टेज', design: 'डिज़ाइन (खाली = सभी)', rate: 'रेट ₹',
    staff: 'स्टाफ़', name: 'नाम', monthly: 'मासिक वेतन ₹', month: 'महीना', dPresent: 'हाज़िर दिन', extra: 'अतिरिक्त ₹', ded: 'कटौती ₹', advCut: 'एडवांस कटौती ₹', net: 'कुल', markPaid: 'दिया', addStaff: 'स्टाफ़ जोड़ें', h1: 'डिब्बा छुएँ, फ़ाइलें चुनें। ऐप रिपोर्ट और महीना पहचानता है।',
    h2: 'टेस्ट के दौरान असली फ़ाइल Google अकाउंट्स ऐप में भी डालें।', coll: 'वसूली', months: 'महीनेवार', o90: '90 दिन से ऊपर', oldest: 'सबसे पुराना बिल',
    lastPay: 'आख़िरी भुगतान', noPay: 'कोई भुगतान नहीं', parties: 'पार्टी', sales: 'बिक्री', ret: 'वापसी', got: 'मिला', paidOut: 'दिया', asOn: 'तारीख', vouchers: 'बिल' },
  bn: { title: 'অ্যাকাউন্টস', check: 'চেকলিস্ট', exp: 'খরচ', kar: 'কারিগর পেমেন্ট', led: 'খাতা', upAll: 'সব ফাইল আপলোড', of: 'এর মধ্যে', uploaded: 'আপলোড',
    done: 'আপলোড হয়েছে', late: 'দেরি', wait: 'বাকি', read: 'বিজনেস অ্যানালিসিস পড়েছে', rows: 'লাইন', where: 'কোথায় পাবেন', show: 'দেখান', which: 'এটা কোন রিপোর্ট?',
    save: 'সেভ', saveAll: 'সব সেভ', notSure: 'জানি না', date: 'তারিখ', type: 'ধরন', amount: 'টাকা ₹', paidBy: 'কে দিল', paidTo: 'কাকে', bill: 'বিল নং',
    note: 'নোট', add: 'খরচ যোগ', pcs: 'পিস', earned: 'আয়', paid: 'দেওয়া', adv: 'অ্যাডভান্স', old: 'পুরনো বাকি', bal: 'বাকি', noRate: 'রেট নেই',
    pay: 'পেমেন্ট', debtors: 'গ্রাহক', creditors: 'ভেন্ডর', due: 'বাকি', bills: 'খোলা বিল', pays: 'পেমেন্ট', back: 'ফিরে যান', none: 'কিছু নেই', days: 'দিন',
    search: 'খুঁজুন', test: 'TEST', dueBy: 'শেষ তারিখ', more: 'রেট ও বেতন', rates: 'রেট', salary: 'বেতন', stage: 'ধাপ', design: 'ডিজাইন (খালি = সব)', rate: 'রেট ₹',
    staff: 'স্টাফ', name: 'নাম', monthly: 'মাসিক বেতন ₹', month: 'মাস', dPresent: 'হাজির দিন', extra: 'অতিরিক্ত ₹', ded: 'কাটা ₹', advCut: 'অ্যাডভান্স কাটা ₹', net: 'মোট', markPaid: 'দেওয়া', addStaff: 'স্টাফ যোগ', h1: 'বাক্সে চাপুন, ফাইল বাছুন। অ্যাপ রিপোর্ট আর মাস চিনে নেয়।',
    h2: 'টেস্টের সময় আসল ফাইল Google অ্যাকাউন্টস অ্যাপেও দিন।', coll: 'আদায়', months: 'মাসওয়ারি', o90: '৯০ দিনের বেশি', oldest: 'সবচেয়ে পুরনো বিল',
    lastPay: 'শেষ পেমেন্ট', noPay: 'পেমেন্ট নেই', parties: 'পার্টি', sales: 'বিক্রি', ret: 'ফেরত', got: 'পাওয়া', paidOut: 'দেওয়া', asOn: 'তারিখ', vouchers: 'বিল' },
};
const L = pick(W);
const M = (v) => fmtMoney(v);
/** the next due day: the 3rd of this month, or of next month once it has passed */
const nextDue = (d) => { if (d.today <= d.due) return d.due; const x = new Date(d.due + 'T00:00:00Z'); x.setUTCMonth(x.getUTCMonth() + 1); return x.toISOString().slice(0, 10); };
const byLang = (r, k) => (lang() === 'hi' && r[k + '_hi']) || (lang() === 'bn' && r[k + '_bn']) || r[k] || '';

/** which report a file is, from its name and the report's Match words (best = most words found) */
export function sortFile(name, reports) {
  const n = String(name || '').toLowerCase();
  let best = null, score = 0;
  for (const r of reports) {
    const words = String(r.match || '').toLowerCase().split(',').map((w) => w.trim()).filter(Boolean);
    const s = words.reduce((a, w) => a + (n.includes(w) ? w.length : 0), 0);
    if (s > score) { score = s; best = r; }
  }
  return best;
}
/** month of the file: a date in the name ("25-11-2026" → the month before, as ERP files are last month's) else last month */
export function filePeriod(name, fallback) {
  const m = String(name || '').match(/(\d{1,2})[-_.](\d{1,2})[-_.](20\d\d)/);
  if (!m) return fallback;
  const d = new Date(Date.UTC(+m[3], +m[2] - 1, 1)); d.setUTCMonth(d.getUTCMonth() - 1);
  return d.toISOString().slice(0, 7);
}

/** the words inside a file, for sorting when the name says nothing: CSV text, or the shared strings (headings) of an .xlsx
 *  (a zip; read with the phone's own unzip). Old .xls / PDF / pictures: name only. Never sent anywhere. */
export async function fileWords(file) {
  try {
    const name = String(file.name || '').toLowerCase();
    if (/\.(csv|txt)$/.test(name)) return (await file.slice(0, 20000).text()).toLowerCase();
    if (!/\.xlsx$/.test(name) || typeof DecompressionStream === 'undefined') return '';
    const buf = new Uint8Array(await file.arrayBuffer()); const dv = new DataView(buf.buffer);
    let eocd = -1; for (let i = buf.length - 22; i >= Math.max(0, buf.length - 66000); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    if (eocd < 0) return '';
    let off = dv.getUint32(eocd + 16, true); const n = dv.getUint16(eocd + 10, true); let out = '';
    for (let k = 0; k < n; k++) {
      const method = dv.getUint16(off + 10, true), csize = dv.getUint32(off + 20, true), nl = dv.getUint16(off + 28, true), el = dv.getUint16(off + 30, true), cl = dv.getUint16(off + 32, true);
      const lho = dv.getUint32(off + 42, true); const fname = new TextDecoder().decode(buf.slice(off + 46, off + 46 + nl)); off += 46 + nl + el + cl;
      if (!/^xl\/(sharedStrings\.xml|workbook\.xml)$/.test(fname)) continue;
      const start = lho + 30 + dv.getUint16(lho + 26, true) + dv.getUint16(lho + 28, true); const data = buf.slice(start, start + csize);
      const raw = method === 0 ? data : new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
      out += ' ' + new TextDecoder().decode(raw.slice(0, 200000)).replace(/<[^>]+>/g, ' ');
    }
    return out.toLowerCase();
  } catch { return ''; }
}

export function openAccounts(root, goHome, me) {
  const S = { d: LS.json('ruh.acc'), tab: 'check', files: [], kar: null, led: null, side: 'Debtor', party: null, pdata: null, q: '', show: '', late: false };
  const D = () => S.d || { me: {}, reports: [], expenses: [], lists: { type: [], paid_by: [] } };
  const state = (r) => { const d = D(); const last = r.test_last || r.last; const at = last && String(last.at).slice(0, 10);
    const thisMonth = at && at >= d.today.slice(0, 8) + '01';
    return thisMonth ? 'done' : (d.today > d.due && (r.freq || 'Monthly') === 'Monthly') ? 'late' : 'wait'; };
  const checkHtml = () => {
    const d = D(); const rs = d.reports.filter((r) => !S.late || state(r) === 'late'); const n = d.reports.filter((r) => state(r) === 'done').length;
    return `${stats([{ label: L('uploaded'), q: `${n} ${L('of')} ${d.reports.length}` }, { label: L('late'), q: d.reports.filter((r) => state(r) === 'late').length, tone: 'bad', go: 'late' },
        { label: L('dueBy'), q: fmtDate(nextDue(d)) }])}
      ${d.me.can_add ? `<label class="card" style="display:block;text-align:center;padding:22px;border:2px dashed var(--line,#d9c9b8);cursor:pointer"><b>⇪ ${esc(L('upAll'))}</b>
        <input id="af" type="file" multiple accept=".xls,.xlsx,.csv,.pdf,.jpg,.jpeg,.png,.zip" style="display:none"></label>` : ''}
      ${S.files.length ? `<section class="card">${S.files.map((f, i) => `<div class="ag-todo">${esc(f.name)} → <select data-fr="${i}"><option value="">${esc(L('notSure'))}</option>${d.reports.map((r) =>
        `<option value="${esc(r.id)}"${f.rid === r.id ? ' selected' : ''}>${esc(r.report)}</option>`).join('')}</select> · ${esc(fmtMonth(f.period, 'year'))} ${f.rid ? '✓' : `<b class="bad">${esc(L('which'))}</b>`}</div>`).join('')}
        <button class="btn-main big" data-fsave ${S.files.some((f) => !f.rid) ? 'disabled' : ''}>${esc(L('saveAll'))}</button>${howTo(esc(L('h2')))}</section>` : ''}
      ${rs.map((r) => { const st = state(r); const last = r.test_last || r.last;
        return listCard({ title: `<b>${esc(r.report)}</b>`, status: statusChip(L(st), st === 'done' ? 'green' : st === 'late' ? 'red' : 'amber') + (r.test_last ? statusChip(L('test'), 'amber') : ''),
          sub: dots(last ? esc(dots(last.file, fmtDate(String(last.at).slice(0, 10)))) : '', r.last && r.last.rows != null ? `${esc(L('read'))} · ${fmtNum(r.last.rows)} ${esc(L('rows'))}` : ''),
          extra: `<details class="howto"><summary>📍 ${esc(L('where'))}</summary><div class="help">${esc(byLang(r, 'where')) || '—'}</div></details>
            ${r.steps ? `<details class="howto"><summary>👁 ${esc(L('show'))}</summary><div class="help">${byLang(r, 'steps').split('\n').filter(Boolean).map((s, i) => {
              const pic = String(r.pics || '').split('\n').filter(Boolean)[i];
              return `<p><b>${i + 1}.</b> ${esc(s)}</p>${pic ? `<img src="https://lh3.googleusercontent.com/d/${esc(pic)}=w800" alt="" loading="lazy" style="max-width:100%;border-radius:8px">` : ''}`; }).join('')}</div></details>` : ''}` }); }).join('')}
      ${howTo(esc(L('h1')))}`;
  };
  const expHtml = () => {
    const d = D();
    return `${d.me.can_add ? `<section class="card"><h3>${esc(L('add'))}</h3>
      <div class="frow"><label>${esc(L('date'))}<input id="ed" type="date" value="${esc(d.today)}" max="${esc(d.today)}"></label><label>${esc(L('amount'))}<input id="ea" type="number" inputmode="decimal" min="0"></label></div>
      <label>${esc(L('type'))}</label><div class="rp-row">${d.lists.type.map((x) => `<button class="chip${S.etype === x ? ' on' : ''}" data-et="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <label>${esc(L('paidBy'))}</label><div class="rp-row">${d.lists.paid_by.map((x) => `<button class="chip${S.eby === x ? ' on' : ''}" data-eb="${esc(x)}">${esc(x)}</button>`).join('')}</div>
      <div class="frow"><label>${esc(L('paidTo'))}<input id="eto" maxlength="80"></label><label>${esc(L('bill'))}<input id="ebill" maxlength="40"></label></div>
      <button class="btn-main big" data-esave>${esc(L('save'))}</button></section>` : ''}
      ${d.expenses.map((e) => listCard({ title: `<b>${M(e.amount)}</b> · ${esc(e.type || '')}`, status: e.test ? statusChip(L('test'), 'amber') : '',
        sub: esc(dots(fmtDate(e.date), e.by, e.to, e.bill, e.note)) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}`;
  };
  const karHtml = () => {
    const k = S.kar; if (!k) return '<div class="card muted">…</div>'; const r = D().me.rates;
    return `${k.map((x) => listCard({ title: `<b>${esc(fmtName(x.k))}</b>`, status: x.no_rate ? statusChip(`${fmtNum(x.no_rate)} · ${L('noRate')}`, 'amber') : '',
        sub: dots(`${fmtNum(x.pcs)} ${esc(L('pcs'))}`, r ? `${esc(L('earned'))} ${M(x.earned || 0)}` : '', r ? `${esc(L('paid'))} ${M(x.paid)}` : '', r && x.adv ? `${esc(L('adv'))} ${M(x.adv)}` : '',
          r ? `<b>${esc(L('bal'))} ${M(x.balance)}</b>` : ''),
        main: r ? `<button data-kp="${esc(x.k)}">${esc(L('pay'))}</button>` : '' })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}
      ${S.kpay ? `<section class="card"><h3>${esc(fmtName(S.kpay))}</h3><div class="rp-row">${['Payment', 'Advance', 'Old due'].map((x) => `<button class="chip${S.kkind === x ? ' on' : ''}" data-kk="${x}">${esc(L({ Payment: 'pay', Advance: 'adv', 'Old due': 'old' }[x]))}</button>`).join('')}</div>
        <label>${esc(L('amount'))}<input id="ka" type="number" inputmode="decimal" min="0"></label><button class="btn-main big" data-ksave>${esc(L('save'))}</button></section>` : ''}`;
  };
  const moreHtml = () => {
    const m = S.more; if (!m) return '<div class="card muted">…</div>';
    const sub = S.msub || 'rates';
    const chips = `<div class="rp-row">${['rates', 'salary'].map((k) => `<button class="chip${sub === k ? ' on' : ''}" data-msub="${k}">${esc(L(k))}</button>`).join('')}</div>`;
    if (sub === 'rates') return `${chips}<section class="card"><h3>${esc(L('rates'))}</h3>
      <label>${esc(L('stage'))}<select id="rs">${m.stages.map((x) => `<option>${esc(x)}</option>`).join('')}</select></label>
      <div class="frow"><label>${esc(L('design'))}<input id="rd" inputmode="numeric" maxlength="10"></label><label>${esc(L('rate'))}<input id="rr" type="number" inputmode="decimal" min="0"></label></div>
      <button class="btn-main big" data-rsave>${esc(L('save'))}</button></section>
      ${m.rates.map((r) => listCard({ title: `<b>${esc(r.stage)}</b> · ${esc(r.design || 'All')}`, status: r.test ? statusChip(L('test'), 'amber') : '', sub: M(r.rate) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}`;
    const month = S.month || D().period;
    return `${chips}<label>${esc(L('month'))}<input id="sm" type="month" value="${esc(month)}"></label>
      ${m.staff.map((st) => { const row = m.salary.find((x) => x.staff === st.id && x.month === month);
        return listCard({ title: `<b>${esc(fmtName(st.name))}</b>`, status: (st.test ? statusChip(L('test'), 'amber') : '') + (row && row.paid ? statusChip(L('markPaid'), 'green') : ''),
          sub: dots(M(st.salary), row ? `${esc(L('net'))} <b>${M(row.net)}</b>` : ''),
          extra: `<div class="frow"><input data-sd="${esc(st.id)}" type="number" inputmode="numeric" min="0" max="31" placeholder="${esc(L('dPresent'))}" value="${row ? row.days : ''}">
            <input data-se="${esc(st.id)}" type="number" inputmode="numeric" placeholder="${esc(L('extra'))}" value="${row && row.extra ? row.extra : ''}">
            <input data-sx="${esc(st.id)}" type="number" inputmode="numeric" placeholder="${esc(L('ded'))}" value="${row && row.ded ? row.ded : ''}">
            <input data-sa="${esc(st.id)}" type="number" inputmode="numeric" placeholder="${esc(L('advCut'))}" value="${row && row.adv ? row.adv : ''}"></div>
            <div class="rp-row"><button class="btn-main" data-ssave="${esc(st.id)}" data-sn="${esc(st.name)}">${esc(L('save'))}</button>${row && !row.paid ? `<button data-spaid="${esc(row.id)}">${esc(L('markPaid'))}</button>` : ''}</div>` }); }).join('')}
      <section class="card"><h3>${esc(L('addStaff'))}</h3><div class="frow"><input id="tn" placeholder="${esc(L('name'))}" maxlength="60"><input id="ts" type="number" inputmode="numeric" placeholder="${esc(L('monthly'))}"></div>
        <button data-tadd>${esc(L('addStaff'))}</button></section>`;
  };
  // Collection (read only): party, agent, total due, over 90 days, oldest bill, last payment — latest outstanding file
  const collHtml = (q) => { const c = S.coll; if (!c) return '<div class="card muted">…</div>';
    const rows = c.rows.filter((r) => !q || [r.p, r.agent, r.city].some((x) => String(x || '').toLowerCase().includes(q)));
    const sum = (k) => rows.reduce((a, r) => a + (+r[k] || 0), 0);
    return `${stats([{ label: L('due'), q: M(sum('total')) }, { label: L('o90'), q: M(sum('o90')), tone: 'bad' }, { label: L('parties'), q: fmtNum(rows.length) }])}
      <input id="lq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${c.as_on ? `<div class="muted">${esc(L('asOn'))} ${esc(fmtDate(c.as_on))}</div>` : ''}
      ${rows.slice(0, 80).map((r) => listCard({ title: `<button class="lc-t" data-ck="${esc(r.key)}">${esc(fmtName(r.p))}</button>`,
        status: r.o90 > 0 ? statusChip(`${L('o90')} ${M(r.o90)}`, 'red') : '',
        sub: dots(`<b>${M(r.total)}</b>`, esc(dots(r.agent ? fmtName(r.agent) : '', r.city || '')),
          r.oldest ? `${esc(L('oldest'))} ${esc(fmtDate(r.oldest))} (${fmtNum(r.days)} ${esc(L('days'))})` : '',
          r.last ? `${esc(L('lastPay'))} ${esc(fmtDate(r.last))} · ${M(r.last_amt)}` : `<span class="bad">${esc(L('noPay'))}</span>`) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}`; };
  // Monthly Expand figures (read only): sales, returns, received from customers, paid to suppliers; tap a month for its bills
  const monthsHtml = () => { const e = S.erp; if (!e) return '<div class="card muted">…</div>';
    const kinds = [['sales', 'sales'], ['returns', 'ret'], ['got', 'got'], ['paid', 'paidOut']];
    if (S.em) { const lst = S.elist;
      return `<button data-eback>← ${esc(L('back'))}</button><h3>${esc(fmtMonth(S.em, 'year'))}</h3>
        <div class="rp-row">${kinds.map(([k, w]) => `<button class="chip${S.ev === k ? ' on' : ''}" data-ev="${k}">${esc(L(w))}</button>`).join('')}</div>
        ${!lst ? '<div class="card muted">…</div>' : lst.map((x) => listCard({ title: `<b>${M(x.amount)}</b> · ${esc(fmtName(x.party || ''))}`,
          sub: esc(dots(fmtDate(x.date), x.bill || x.voucher, x.ch && x.ch !== 'B2B' ? x.ch : '', x.against ? '↩ ' + x.against : '', x.reason,
            x.pcs != null ? `${fmtNum(x.pcs)} ${L('pcs')}` : '', x.bills > 1 ? `${fmtNum(x.bills)} ${L('vouchers')}` : '')) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}`; }
    return e.rows.map((r) => listCard({ title: `<button class="lc-t" data-em="${esc(r.m)}">${esc(fmtMonth(r.m, 'year'))}</button>`,
      sub: dots(r.sale ? `${esc(L('sales'))} <b>${M(r.sale)}</b> · ${fmtNum(r.sale_pcs)} ${esc(L('pcs'))}` : '', r.ret ? `${esc(L('ret'))} ${M(r.ret)}` : '',
        r.got ? `${esc(L('got'))} ${M(r.got)}` : '', r.paid ? `${esc(L('paidOut'))} ${M(r.paid)}` : '') })).join('') || `<div class="card muted">${esc(L('none'))}</div>`; };
  const ledHtml = () => {
    if (S.party) { const p = S.pdata;
      return `<button data-back>← ${esc(L('back'))}</button><h3>${esc(fmtName(S.party.p))}</h3>${!p ? '<div class="card muted">…</div>' : `<section class="card"><h3>${esc(L('bills'))}</h3>${p.bills.map((b) =>
        `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill))} · ${M(b.amount)} · <span class="${b.days > 90 ? 'bad' : ''}">${fmtNum(b.days)} ${esc(L('days'))}</span></div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>
        <section class="card"><h3>${esc(L('pays'))}</h3>${p.paid.map((x) => `<div class="ag-todo">${esc(dots(fmtDate(x.date), x.type, x.bill))} · ${M(x.amount)}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`}`; }
    const l = S.led; const q = S.q.trim().toLowerCase();
    const chips = `<div class="rp-row">${[['Debtor', 'debtors'], ['Creditor', 'creditors'], ['Coll', 'coll'], ['Months', 'months']].map(([k, w]) => `<button class="chip${S.side === k ? ' on' : ''}" data-side="${k}">${esc(L(w))}</button>`).join('')}</div>`;
    if (S.side === 'Coll') return chips + collHtml(q);
    if (S.side === 'Months') return chips + monthsHtml();
    return `${chips}
      <input id="lq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">
      ${!l ? '<div class="card muted">…</div>' : (l.rows.filter((r) => !q || String(r.p).toLowerCase().includes(q)).slice(0, 80).map((r) => listCard({ title: `<button class="lc-t" data-pk="${esc(r.key)}">${esc(fmtName(r.p))}</button>`,
        sub: dots(`<b>${M(r.total)}</b>`, `${fmtNum(r.bills)} ${esc(L('bills'))}`, r.oldest ? esc(fmtDate(r.oldest)) : '') })).join('') || `<div class="card muted">${esc(L('none'))}</div>`)}`;
  };
  const draw = () => {
    const d = D(); const ledOk = ['Super Admin', 'Admin', 'Manager'].includes(d.me.level);
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'ach' }) +
      navHtml([{ key: 'check', name: L('check'), ic: 'file', n: d.reports.filter((r) => state(r) === 'late').length }, { key: 'exp', name: L('exp'), ic: 'rupee' },
        { key: 'kar', name: L('kar'), ic: 'scissors' }, ledOk ? { key: 'led', name: L('led'), ic: 'list' } : null, d.me.rates ? { key: 'more', name: L('more'), ic: 'rupee' } : null].filter(Boolean), S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${!S.d ? '<div class="card muted">…</div>'
        : S.tab === 'exp' ? expHtml() : S.tab === 'kar' ? karHtml() : S.tab === 'led' ? ledHtml() : S.tab === 'more' ? moreHtml() : checkHtml()}</main>`;
    setTitle('Accounts', S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { f(e.currentTarget, e); });
    const val = (id) => { const el = root.querySelector('#' + id); return el ? el.value : ''; };
    const after = async (r) => { if (r && r.ok) { toast(r.msg); await load(); return true; } toast((r && r.msg) || 'Error', true); return false; };
    on('#ach', () => goHome());
    on('[data-tab]', async (b) => { S.tab = b.dataset.tab; S.party = null; draw();
      if (S.tab === 'kar') { try { S.kar = await rpc('ruh_acc_karigar'); } catch { } draw(); }
      if (S.tab === 'more') { try { S.more = await rpc('ruh_acc_more'); } catch { } draw(); }
      if (S.tab === 'led' && !S.led) { try { S.led = await rpc('ruh_acc_ledgers', { p_side: S.side }); } catch { } draw(); } });
    on('.stats [data-go="late"]', () => { S.late = !S.late; draw(); });
    const af = root.querySelector('#af');
    if (af) af.onchange = async () => {
      S.files = await Promise.all(Array.from(af.files || []).map(async (f) => { const r = sortFile(f.name, D().reports) || sortFile(await fileWords(f), D().reports);
        return { name: f.name, size: f.size, rid: r ? r.id : '', period: filePeriod(f.name, D().period) }; }));
      draw(); };
    root.querySelectorAll('[data-fr]').forEach((s) => s.onchange = () => { S.files[+s.dataset.fr].rid = s.value; draw(); });
    on('[data-fsave]', async (b) => { let ok = 0; for (const f of S.files) { const r = await save('ruh_acc_save', { p: { kind: 'upload', report_id: f.rid, file: f.name, size_kb: Math.round(f.size / 1024), period: f.period } }, b); if (r && r.ok) ok++; }
      toast(`${ok} ${L('uploaded')}`); S.files = []; await load(); });
    on('[data-et]', (b) => { S.etype = b.dataset.et; root.querySelectorAll('[data-et]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-eb]', (b) => { S.eby = b.dataset.eb; root.querySelectorAll('[data-eb]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-esave]', async (b) => { if (await after(await save('ruh_acc_save', { p: { kind: 'expense', date: val('ed'), amount: val('ea'), type: S.etype || '', paid_by: S.eby || '', paid_to: val('eto'), bill: val('ebill') } }, b))) { S.etype = ''; S.eby = ''; draw(); } });
    on('[data-kp]', (b) => { S.kpay = b.dataset.kp; S.kkind = 'Payment'; draw(); });
    on('[data-kk]', (b) => { S.kkind = b.dataset.kk; root.querySelectorAll('[data-kk]').forEach((x) => x.classList.toggle('on', x === b)); });
    on('[data-ksave]', async (b) => { const r = await save('ruh_acc_save', { p: { kind: 'karigar_pay', karigar: S.kpay, kind2: S.kkind, amount: val('ka') } }, b);
      if (r && r.ok) { toast(r.msg); S.kpay = ''; try { S.kar = await rpc('ruh_acc_karigar'); } catch { } draw(); } else toast((r && r.msg) || 'Error', true); });
    const moreSave = async (p, b) => { const r = await save('ruh_acc_more_save', { p }, b); if (r && r.ok) { toast(r.msg); try { S.more = await rpc('ruh_acc_more'); } catch { } draw(); } else toast((r && r.msg) || 'Error', true); };
    on('[data-msub]', (b) => { S.msub = b.dataset.msub; draw(); });
    on('[data-rsave]', (b) => moreSave({ kind: 'rate', stage: val('rs'), design: val('rd'), rate: val('rr') }, b));
    on('[data-tadd]', (b) => moreSave({ kind: 'staff', name: val('tn'), salary: val('ts') }, b));
    on('[data-ssave]', (b) => { const id = b.dataset.ssave; const g = (a) => (root.querySelector(`[data-${a}="${id}"]`) || {}).value || '';
      moreSave({ kind: 'salary', month: S.month || D().period, staff: id, name: b.dataset.sn, days: g('sd'), extra: g('se'), ded: g('sx'), adv: g('sa') }, b); });
    on('[data-spaid]', (b) => moreSave({ kind: 'paid', id: b.dataset.spaid }, b));
    const sm = root.querySelector('#sm'); if (sm) sm.onchange = () => { S.month = sm.value; draw(); };
    on('[data-side]', async (b) => { S.side = b.dataset.side; S.q = ''; S.party = null; S.em = '';
      if (S.side === 'Coll') { draw(); try { S.coll = await rpc('ruh_acc_collect'); } catch { } return draw(); }
      if (S.side === 'Months') { draw(); try { S.erp = await rpc('ruh_acc_erp', { p_view: 'months' }); } catch { } return draw(); }
      S.led = null; draw(); try { S.led = await rpc('ruh_acc_ledgers', { p_side: S.side }); } catch { } draw(); });
    on('[data-ck]', async (b) => { const r = (S.coll.rows || []).find((x) => x.key === b.dataset.ck); S.party = { key: r.key, p: r.p }; S.pdata = null; draw();
      try { S.pdata = await rpc('ruh_acc_party', { p_side: 'Debtor', p_key: r.key }); } catch { } draw(); });
    const eload = async () => { S.elist = null; draw(); try { S.elist = await rpc('ruh_acc_erp', { p_view: S.ev, p_month: S.em }); } catch { S.elist = []; } draw(); };
    on('[data-em]', (b) => { S.em = b.dataset.em; S.ev = 'sales'; eload(); });
    on('[data-ev]', (b) => { S.ev = b.dataset.ev; eload(); });
    on('[data-eback]', () => { S.em = ''; draw(); });
    on('[data-pk]', async (b) => { S.party = (S.led.rows || []).find((r) => r.key === b.dataset.pk); S.pdata = null; draw(); try { S.pdata = await rpc('ruh_acc_party', { p_side: S.side, p_key: S.party.key }); } catch { } draw(); });
    on('[data-back]', () => { S.party = null; draw(); });
    const lq = root.querySelector('#lq');
    if (lq) lq.oninput = () => { S.q = lq.value; draw(); const n = root.querySelector('#lq'); n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const load = async () => { try { S.d = await rpc('ruh_acc_home'); LS.put('ruh.acc', S.d); } catch { } if (!typing() && !S.files.length) draw(); };
  draw(); load();
  const timer = setInterval(() => { if (!root.querySelector('#ach')) return clearInterval(timer); if (!typing() && !S.files.length) load(); }, 30000);
}
