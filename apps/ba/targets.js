// Business Analysis › Plan › Sell › Targets — smart Sales Plan (8 Dec 2026, mock approved by Ankit).
// System target + my Base/Target/Stretch side by side (no override), confidence range, auto-suggested
// figures, pace projection, reason per customer, set-all, month -> year, forecast score, A4 PDF + Excel.
// Server: ba.plan_targets / ruh_ba_targets / ruh_ba_ctarget_set / ruh_ba_ctarget_fill / ruh_ba_ctarget_months.
import { rpc } from '../../shared/auth.js';
import { toast } from '../../shared/ui.js';
import { fmtMoney, fmtDay, fmtName, fmtNum } from '../../shared/format.js';
import { esc } from '../../shared/core.js';

const W = {
  en: { title: 'Targets', setting: 'the month you are setting', one: 'One month',
    sys: 'System target', my: 'My target', ach: 'Achieved', diff: 'Difference vs mine', base: 'Base', target: 'My target', stretch: 'Stretch',
    growthN: 'auto, +%n% growth', floor: 'base floor %v', ofMy: '%n% of my target', daysLeft: '%n days left',
    setAll: 'Set all customers', sAll: 'All customers', fill: 'Fill', baseEq: 'Base = System +', tgtEq: 'Target = System +', strEq: 'Stretch = Target +',
    byCust: 'Every customer', typeMy: 'tap a customer to set Base / Target / Stretch', conf: 'likely %lo – %hi',
    tapSet: 'tap to set', done: 'Done', pace: 'on this pace', vsTgt: 'vs target',
    rNew: 'New', rDead: 'Gone quiet', rReturns: 'Returns high', rNoorder: 'No order %nd', rSlow: 'Behind pace',
    mustHappen: 'must happen', theGoal: 'the goal', ifFlies: 'if it flies', sysAuto: 'auto — read only',
    monthYear: 'My target each month → year adds up', yearMy: 'My year target', yearSys: 'system year',
    saveW: 'Save', clearW: 'Clear', back: 'Back', wait: 'Loading…', saved: 'Saved', cleared: 'Cleared',
    filled: 'Set %n customers', num: 'Type only numbers.', lakh: 'in ₹ lakh', set: 'set', notset: 'not set yet',
    score: 'Last month: you aimed %m, system said %s, real was %a.', scoreNone: 'Forecast score starts after your first month with targets closes.',
    print: 'Print / PDF — A4', excel: 'Excel', nset: '%n of %t set', company: 'Company', allCust: 'all %n customers',
    place: 'Place / Agent', empty: 'No customers for this month yet.', custCol: 'Customer', diffCol: 'Diff vs target' },
  hi: { title: 'टारगेट', setting: 'यह महीना सेट कर रहे हैं', one: 'एक महीना',
    sys: 'सिस्टम टारगेट', my: 'मेरा टारगेट', ach: 'पूरा हुआ', diff: 'मेरे टारगेट से फ़र्क', base: 'बेस', target: 'मेरा टारगेट', stretch: 'स्ट्रेच',
    growthN: 'ऑटो, +%n% बढ़त', floor: 'बेस कम से कम %v', ofMy: 'मेरे टारगेट का %n%', daysLeft: '%n दिन बाकी',
    setAll: 'सभी ग्राहक सेट करें', sAll: 'सभी ग्राहक', fill: 'भरें', baseEq: 'बेस = सिस्टम +', tgtEq: 'टारगेट = सिस्टम +', strEq: 'स्ट्रेच = टारगेट +',
    byCust: 'हर ग्राहक', typeMy: 'बेस / टारगेट / स्ट्रेच सेट करने को ग्राहक पर टैप करें', conf: 'संभावना %lo – %hi',
    tapSet: 'सेट करने को टैप करें', done: 'हुआ', pace: 'इसी रफ़्तार से', vsTgt: 'टारगेट से',
    rNew: 'नया', rDead: 'चुप हो गया', rReturns: 'ज़्यादा वापसी', rNoorder: '%nd से ऑर्डर नहीं', rSlow: 'रफ़्तार कम',
    mustHappen: 'ज़रूर हो', theGoal: 'लक्ष्य', ifFlies: 'अगर अच्छा चले', sysAuto: 'ऑटो — सिर्फ़ देखें',
    monthYear: 'हर महीने का मेरा टारगेट → साल जुड़ता है', yearMy: 'मेरा साल का टारगेट', yearSys: 'सिस्टम साल',
    saveW: 'सेव करें', clearW: 'हटाएँ', back: 'वापस', wait: 'लोड हो रहा है…', saved: 'सेव हो गया', cleared: 'हट गया',
    filled: '%n ग्राहक सेट हुए', num: 'सिर्फ़ नंबर लिखें।', lakh: '₹ लाख में', set: 'सेट', notset: 'अभी सेट नहीं',
    score: 'पिछला महीना: आपने %m चाहा, सिस्टम ने %s, असल %a रहा।', scoreNone: 'टारगेट वाला पहला महीना पूरा होने पर स्कोर दिखेगा।',
    print: 'प्रिंट / PDF — A4', excel: 'Excel', nset: '%t में %n सेट', company: 'कंपनी', allCust: 'सभी %n ग्राहक',
    place: 'जगह / एजेंट', empty: 'इस महीने अभी कोई ग्राहक नहीं।', custCol: 'ग्राहक', diffCol: 'टारगेट से फ़र्क' },
  bn: { title: 'টার্গেট', setting: 'এই মাস সেট করছেন', one: 'এক মাস',
    sys: 'সিস্টেম টার্গেট', my: 'আমার টার্গেট', ach: 'পূরণ হয়েছে', diff: 'আমার টার্গেট থেকে ফারাক', base: 'বেস', target: 'আমার টার্গেট', stretch: 'স্ট্রেচ',
    growthN: 'অটো, +%n% বৃদ্ধি', floor: 'বেস কমপক্ষে %v', ofMy: 'আমার টার্গেটের %n%', daysLeft: '%n দিন বাকি',
    setAll: 'সব গ্রাহক সেট করুন', sAll: 'সব গ্রাহক', fill: 'ভরুন', baseEq: 'বেস = সিস্টেম +', tgtEq: 'টার্গেট = সিস্টেম +', strEq: 'স্ট্রেচ = টার্গেট +',
    byCust: 'প্রতি গ্রাহক', typeMy: 'বেস / টার্গেট / স্ট্রেচ সেট করতে গ্রাহকে ট্যাপ করুন', conf: 'সম্ভাবনা %lo – %hi',
    tapSet: 'সেট করতে ট্যাপ', done: 'হয়েছে', pace: 'এই গতিতে', vsTgt: 'টার্গেটের',
    rNew: 'নতুন', rDead: 'চুপ হয়ে গেছে', rReturns: 'বেশি ফেরত', rNoorder: '%nd ধরে অর্ডার নেই', rSlow: 'গতি কম',
    mustHappen: 'অবশ্যই হবে', theGoal: 'লক্ষ্য', ifFlies: 'ভালো চললে', sysAuto: 'অটো — শুধু দেখুন',
    monthYear: 'প্রতি মাসের আমার টার্গেট → বছর যোগ হয়', yearMy: 'আমার বছরের টার্গেট', yearSys: 'সিস্টেম বছর',
    saveW: 'সেভ করুন', clearW: 'মুছুন', back: 'ফিরুন', wait: 'লোড হচ্ছে…', saved: 'সেভ হয়েছে', cleared: 'মুছে গেছে',
    filled: '%n গ্রাহক সেট হলো', num: 'শুধু সংখ্যা লিখুন।', lakh: '₹ লাখে', set: 'সেট', notset: 'এখনও সেট নয়',
    score: 'গত মাস: আপনি চেয়েছেন %m, সিস্টেম %s, আসল %a।', scoreNone: 'টার্গেটসহ প্রথম মাস শেষ হলে স্কোর দেখাবে।',
    print: 'প্রিন্ট / PDF — A4', excel: 'Excel', nset: '%t-এ %n সেট', company: 'কোম্পানি', allCust: 'সব %n গ্রাহক',
    place: 'জায়গা / এজেন্ট', empty: 'এই মাসে এখনও গ্রাহক নেই।', custCol: 'গ্রাহক', diffCol: 'টার্গেট থেকে ফারাক' },
};
const LG = ['en', 'hi', 'bn'];
let lgi = 0;
const L = (k) => (W[LG[lgi]] || W.en)[k] || W.en[k] || k;
const T = { d: null, ym: null, busy: false, err: '', card: null, cd: null, cbusy: false, scope: 'all' };

const M = (v) => (v == null || v === '' ? '–' : fmtMoney(Math.round(Number(v) || 0), { short: true }));
const toLakh = (v) => (v == null ? '' : String(Math.round((Number(v) / 1e5) * 100) / 100));
const fromLakh = (s) => Math.round(Number(String(s).replace(/,/g, '')) * 1e5);
const pct = (a, b) => (b > 0 ? Math.round((100 * a) / b) : null);
const daysBetween = (d) => (d ? Math.round((Date.now() - new Date(d).getTime()) / 864e5) : null);
const addMonth = (ym, k) => { const [y, m] = ym.split('-').map(Number); const dt = new Date(Date.UTC(y, m - 1 + k, 1)); return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, '0')}`; };

export const TARGETS_TITLE = (lg) => (W[LG[lg || 0]] || W.en).title;
export function targetsReset() { T.d = null; T.card = null; T.cd = null; T.err = ''; }

async function load(draw, ym) {
  T.busy = true; T.err = '';
  try { const r = await rpc('ruh_ba_targets', { p_ym: ym || null }); if (r && r.ok === false) throw new Error(r.msg || 'error'); T.d = r; T.ym = r.ym; }
  catch (e) { T.err = String((e && e.message) || e); }
  T.busy = false; draw();
}
async function loadCard(draw, key) {
  T.card = key; T.cd = null; T.cbusy = true; draw();
  try { const r = await rpc('ruh_ba_ctarget_months', { p_key: key }); if (T.card === key) T.cd = r; }
  catch (e) { if (T.card === key) T.cd = { ok: false, msg: String((e && e.message) || e) }; }
  T.cbusy = false; draw();
}

const REASON = { new: ['rNew', 'blue'], dead: ['rDead', 'grey'], returns: ['rReturns', 'amber'], noorder: ['rNoorder', 'amber'], slow: ['rSlow', 'amber'], ok: [null, ''] };
const chip = (txt, tone) => `<span class="tg-chip ${tone}">${esc(txt)}</span>`;

const gridHead = () => `<div class="tg-tr tg-hd">
  <span class="tg-c">${esc(L('custCol'))}</span><span class="tg-c n">${esc(L('sys'))}</span>
  <span class="tg-c n">${esc(L('base'))}</span><span class="tg-c n">${esc(L('target'))}</span>
  <span class="tg-c n">${esc(L('stretch'))}</span><span class="tg-c n">${esc(L('ach'))}</span>
  <span class="tg-c n">${esc(L('diffCol'))}</span></div>`;

function custCard(c) {
  const my = c.mtgt != null ? c.mtgt : null, show = my != null ? my : c.sys;
  const dm = (c.done || 0) - show, p = pct(c.done || 0, show), unset = my == null;
  const r = REASON[c.reason] || REASON.ok;
  let rc = '';
  if (r[0]) { const d = c.reason === 'noorder' ? daysBetween(c.last) : null; rc = chip(L(r[0]).replace('%nd', d != null ? d + 'd' : ''), r[1]); }
  let dot = '';
  if (c.proj != null) { const pp = pct(c.proj, show); const t = pp >= 100 ? 'g' : pp >= 80 ? 'a' : 'r'; dot = `<span class="tg-dot ${t}"></span>`; }
  const baseV = c.mbase != null ? c.mbase : c.abase, strV = c.mstr != null ? c.mstr : c.astr;
  return `<button class="tg-tr" data-tgcust="${esc(c.key)}">
    <span class="tg-c nm"><span class="tg-av">${esc(fmtName(c.p || '?')[0] || '?')}</span>
      <span class="tg-name"><b>${esc(fmtName(c.p || ''))}</b><small>${esc(fmtName(c.city || ''))}${c.agent ? ' · ' + esc(c.agent) : ''}</small></span>
      ${c.g ? `<span class="tg-g">${esc(c.g)}</span>` : ''}${rc}</span>
    <span class="tg-c n sys">${M(c.sys)}${c.clo != null ? `<i>${M(c.clo)}–${M(c.chi)}</i>` : ''}</span>
    <span class="tg-c n ${unset ? 'mut' : 'cell'}">${M(baseV)}</span>
    <span class="tg-c n ${unset ? 'tap' : 'cell'}">${unset ? esc(L('tapSet')) : M(my)}</span>
    <span class="tg-c n ${unset ? 'mut' : 'cell'}">${M(strV)}</span>
    <span class="tg-c n ach">${dot}${M(c.done)}</span>
    <span class="tg-c n ${dm >= 0 ? 'up' : 'down'}">${dm >= 0 ? '+' : '−'}${M(Math.abs(dm))}${p != null ? `<i>${fmtNum(p)}%</i>` : ''}</span>
  </button>`;
}

function tiles(d) {
  const diff = (d.done_total || 0) - (d.my_total || 0), p = pct(d.done_total || 0, d.my_total || 0);
  const dl = d.is_current ? Math.max(0, (d.dim || 0) - (d.dom || 0)) : null;
  return `<div class="tg-tiles">
    <div class="tg-tile"><div class="k">${esc(L('sys'))}</div><div class="v sys">${M(d.sys_total)}</div><div class="s">${esc(L('growthN').replace('%n', fmtNum(d.growth)))}</div></div>
    <div class="tg-tile"><div class="k">${esc(L('my'))}</div><div class="v my">${M(d.my_total)}</div><div class="s">${esc(L('floor').replace('%v', M(d.base_total)))}</div></div>
    <div class="tg-tile"><div class="k">${esc(L('ach'))}</div><div class="v ach">${M(d.done_total)}</div><div class="s">${p != null ? esc(L('ofMy').replace('%n', fmtNum(p))) : ''}</div></div>
    <div class="tg-tile"><div class="k">${esc(L('diff'))}</div><div class="v ${diff >= 0 ? 'up' : 'down'}">${diff >= 0 ? '+' : '−'}${M(Math.abs(diff))}</div><div class="s">${p != null ? (p - 100) + '%' : ''}${dl != null ? ' · ' + esc(L('daysLeft').replace('%n', fmtNum(dl))) : ''}</div></div>
  </div>`;
}

function scoreLine(d) {
  const s = d.score || {};
  if (s.mine != null && s.system != null && s.achieved != null)
    return `<p class="tg-note">${esc(L('score').replace('%m', M(s.mine)).replace('%s', M(s.system)).replace('%a', M(s.achieved)))}</p>`;
  return `<p class="tg-note mut">${esc(L('scoreNone'))}</p>`;
}

function setAllBar(d) {
  const ags = (d.agents || []).map((a) => a.a).filter((a) => a && a !== '—');
  const opt = (v, t) => `<option value="${esc(v)}" ${T.scope === v ? 'selected' : ''}>${esc(t)}</option>`;
  return `<div class="tg-bulk">
    <span class="tg-bt">⚡ ${esc(L('setAll'))}</span>
    <span class="tg-f">${esc(L('baseEq'))} <input class="tg-pc" data-tgp="b" value="0" inputmode="numeric">%</span>
    <span class="tg-f">${esc(L('tgtEq'))} <input class="tg-pc" data-tgp="t" value="20" inputmode="numeric">%</span>
    <span class="tg-f">${esc(L('strEq'))} <input class="tg-pc" data-tgp="s" value="15" inputmode="numeric">%</span>
    <select class="tg-scope" data-tgscope>${opt('all', L('sAll'))}${ags.map((a) => opt('agent:' + a, a)).join('')}</select>
    <button class="tg-go" data-tgfill>${esc(L('fill'))}</button></div>`;
}

function editor(d) {
  const c = (d.cust || []).find((x) => x.key === T.card) || {};
  const cd = T.cd || {};
  const months = cd.months || [];
  const inp = (id, v, ph, lab, hint) => `<div class="tg-frow"><span class="tg-lab">${esc(lab)}<small>${esc(hint)}</small></span>
    <input class="tg-ib" data-tgedit="${id}" inputmode="decimal" value="${v !== '' ? esc(v) : ''}" placeholder="${esc(ph)}"></div>`;
  const mo = (m) => { const on = m.ym === T.ym; return `<div class="tg-mo ${on ? 'on' : ''}"><b>${esc(m.label)}</b>${m.mtgt != null ? esc(toLakh(m.mtgt)) : '–'}</div>`; };
  return `<div class="tg-det">
    <div class="tg-detl">
      <div class="tg-dh"><b>${esc(fmtName(c.p || cd.name || ''))}</b><button class="tg-back" data-tgback>✕ ${esc(L('back'))}</button></div>
      <div class="tg-ms">${esc(d.month_name || '')} · ${esc(L('sys'))} ${M(c.sys)}</div>
      ${inp('base', c.mbase != null ? toLakh(c.mbase) : '', toLakh(c.abase), L('base'), L('mustHappen'))}
      ${inp('target', c.mtgt != null ? toLakh(c.mtgt) : '', toLakh(c.atgt), L('target'), L('theGoal'))}
      ${inp('stretch', c.mstr != null ? toLakh(c.mstr) : '', toLakh(c.astr), L('stretch'), L('ifFlies'))}
      <div class="tg-frow"><span class="tg-lab sys">${esc(L('sys'))}<small>${esc(L('sysAuto'))}</small></span><input class="tg-ib ro" value="${esc(toLakh(c.sys))}" readonly></div>
      <div class="tg-eb"><button class="tg-save" data-tgsave="${esc(c.key)}">${esc(L('saveW'))}</button><button class="tg-clear" data-tgclear="${esc(c.key)}">${esc(L('clearW'))}</button><span class="tg-mut">${esc(L('lakh'))}</span></div>
    </div>
    <div class="tg-detr">
      <div class="tg-mh">${esc(L('monthYear'))}</div>
      <div class="tg-months">${T.cbusy ? `<span class="tg-mut">${esc(L('wait'))}</span>` : months.map(mo).join('')}</div>
      <div class="tg-year"><div><small>${esc(L('yearMy'))}</small><div class="v">${M(cd.year_my)}</div></div><div class="r"><small>${esc(L('yearSys'))}</small><div>${M(cd.year_sys)}</div></div></div>
    </div></div>`;
}

function printTable(d) {
  const row = (c) => { const my = c.mtgt != null ? c.mtgt : c.sys, dm = (c.done || 0) - my, p = pct(c.done || 0, my);
    return `<tr><td class="nm">${esc(fmtName(c.p || ''))}<small>${esc(fmtName(c.city || ''))}${c.agent ? ' · ' + esc(c.agent) : ''}</small></td>
      <td class="n">${M(c.sys)}</td><td class="n">${M(c.mbase != null ? c.mbase : c.abase)}</td><td class="n t">${M(my)}</td>
      <td class="n">${M(c.mstr != null ? c.mstr : c.astr)}</td><td class="n a">${M(c.done)}</td>
      <td class="n ${dm >= 0 ? 'up' : 'dn'}">${dm >= 0 ? '+' : '−'}${M(Math.abs(dm))}</td><td class="n">${p != null ? fmtNum(p) + '%' : '–'}</td></tr>`; };
  const tot = `<tr class="tot"><td>${esc(L('company'))} · ${esc(L('allCust').replace('%n', fmtNum(d.n)))}</td>
    <td class="n">${M(d.sys_total)}</td><td class="n">${M(d.base_total)}</td><td class="n t">${M(d.my_total)}</td>
    <td class="n">${M(d.str_total)}</td><td class="n a">${M(d.done_total)}</td>
    <td class="n ${(d.done_total - d.my_total) >= 0 ? 'up' : 'dn'}">${(d.done_total - d.my_total) >= 0 ? '+' : '−'}${M(Math.abs(d.done_total - d.my_total))}</td>
    <td class="n">${pct(d.done_total, d.my_total) != null ? fmtNum(pct(d.done_total, d.my_total)) + '%' : '–'}</td></tr>`;
  return `<div class="tg-print"><div class="tp-h"><b>रूह · ${esc(L('title'))}</b><span>${esc(d.month_name || '')}</span></div>
    <table><thead><tr><th>Customer</th><th class="n">${esc(L('sys'))}</th><th class="n">${esc(L('base'))}</th><th class="n">${esc(L('target'))}</th><th class="n">${esc(L('stretch'))}</th><th class="n">${esc(L('ach'))}</th><th class="n">${esc(L('diff'))}</th><th class="n">%</th></tr></thead>
    <tbody>${(d.cust || []).map(row).join('')}${tot}</tbody></table></div>`;
}

export function targetsHtml(lg) {
  lgi = lg || 0;
  if (T.err) return TG_CSS + `<p class="tg-empty bad">${esc(T.err)}</p>`;
  if (!T.d) return TG_CSS + `<p class="tg-empty" data-tgwait>${esc(L('wait'))}</p>`;
  const d = T.d;
  const monthBar = `<div class="tg-mbar"><button class="tg-arr" data-tgmo="-1">‹</button>
    <div class="tg-cur">${esc(d.month_name || '')}<small>${esc(L('setting'))}</small></div>
    <button class="tg-arr" data-tgmo="1">›</button></div>`;
  const grid = (d.cust || []).length
    ? `<div class="tg-panel"><div class="tg-ph"><b>${esc(L('byCust'))}</b><span class="tg-pill">${esc(L('typeMy'))}</span><span class="tg-nset">${esc(L('nset').replace('%n', fmtNum(d.n_set)).replace('%t', fmtNum(d.n)))}</span></div>
       <div class="tg-table">${gridHead()}${(d.cust || []).map(custCard).join('')}</div></div>`
    : `<p class="tg-empty">${esc(L('empty'))}</p>`;
  return TG_CSS + `<div data-targets>${monthBar}${tiles(d)}${scoreLine(d)}${setAllBar(d)}${grid}
    ${T.card ? editor(d) : ''}
    <div class="tg-dl"><button class="tg-pdf" data-tgprint>⬇ ${esc(L('print'))}</button><button class="tg-xls" data-tgxls>⬇ ${esc(L('excel'))}</button></div>
    ${printTable(d)}</div>`;
}

function downloadXls(d) {
  const h = ['Customer', 'City', 'Agent', L('sys'), L('base'), L('target'), L('stretch'), L('ach'), 'Diff', '%'];
  const r = (c) => { const my = c.mtgt != null ? c.mtgt : c.sys; return [fmtName(c.p || ''), fmtName(c.city || ''), c.agent || '', c.sys, c.mbase != null ? c.mbase : c.abase, my, c.mstr != null ? c.mstr : c.astr, c.done || 0, (c.done || 0) - my, pct(c.done || 0, my)]; };
  const esx = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const cell = (v, head) => `<td${(!head && typeof v === 'number') ? ' x:num' : ''}>${esx(v)}</td>`;
  const rows = [h.map((v) => cell(v, true)), ...(d.cust || []).map((c) => r(c).map((v) => cell(v, false)))];
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1">`
    + `<tr><td colspan="10"><b>Ruh — ${esc(L('title'))} — ${esc(d.month_name || '')}</b></td></tr>`
    + rows.map((c) => `<tr>${c.join('')}</tr>`).join('') + `</table></body></html>`;
  const blob = new Blob(['﻿', html], { type: 'application/vnd.ms-excel' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `Ruh targets ${(d.ym || '').replace('-', ' ')}.xls`; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

export function wireTargets(root, draw) {
  if (!root.querySelector('[data-targets],[data-tgwait]')) return;
  if (!T.d && !T.busy && !T.err) { load(draw, T.ym); return; }
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); }; });
  on('[data-tgmo]', (b) => { T.card = null; T.cd = null; load(draw, addMonth(T.ym, Number(b.dataset.tgmo))); });
  on('[data-tgcust]', (b) => { if (T.card === b.dataset.tgcust) { T.card = null; draw(); } else loadCard(draw, b.dataset.tgcust); });
  on('[data-tgback]', () => { T.card = null; T.cd = null; draw(); });
  on('[data-tgfill]', async (b) => {
    const g = (k) => Number((root.querySelector(`[data-tgp="${k}"]`) || {}).value || 0);
    const scope = (root.querySelector('[data-tgscope]') || {}).value || 'all';
    b.disabled = true;
    try { const r = await rpc('ruh_ba_ctarget_fill', { p_ym: T.ym, p_base_pct: g('b'), p_tgt_pct: g('t'), p_str_pct: g('s'), p_scope: scope });
      if (r && r.ok === false) { toast(r.msg || 'error', true); b.disabled = false; return; }
      toast(L('filled').replace('%n', fmtNum(r.n || 0))); await load(draw, T.ym); }
    catch (e) { toast(String((e && e.message) || e), true); b.disabled = false; }
  });
  const sendSet = async (key, vals, btn) => {
    btn.disabled = true;
    try { const r = await rpc('ruh_ba_ctarget_set', { p_ym: T.ym, p_key: key, p_base: vals.base, p_target: vals.target, p_stretch: vals.stretch });
      if (r && r.ok === false) { toast(r.msg || 'error', true); btn.disabled = false; return; }
      toast(vals.base === '' && vals.target === '' && vals.stretch === '' ? L('cleared') : L('saved'));
      await load(draw, T.ym); if (T.card === key) await loadCard(draw, key); }
    catch (e) { toast(String((e && e.message) || e), true); btn.disabled = false; }
  };
  on('[data-tgsave]', (b) => {
    const get = (id) => { const i = root.querySelector(`[data-tgedit="${id}"]`); const v = String((i && i.value) || '').trim(); return v; };
    const conv = (v) => { if (v === '') return ''; if (!/^[0-9]+(\.[0-9]+)?$/.test(v.replace(/,/g, ''))) return null; return String(fromLakh(v)); };
    const base = conv(get('base')), target = conv(get('target')), stretch = conv(get('stretch'));
    if (base === null || target === null || stretch === null) return toast(L('num'), true);
    sendSet(b.dataset.tgsave, { base, target, stretch }, b);
  });
  on('[data-tgclear]', (b) => sendSet(b.dataset.tgclear, { base: '', target: '', stretch: '' }, b));
  on('[data-tgprint]', () => { window.print(); });
  on('[data-tgxls]', () => { if (T.d) downloadXls(T.d); });
}

const TG_CSS = `<style>
.tg-empty{padding:26px 12px;text-align:center;color:#7A6F66}
.tg-mbar{display:flex;align-items:center;gap:12px;background:#fff;border:1px solid #EADFCF;border-radius:16px;padding:10px 14px;margin:6px 0}
.tg-arr{width:38px;height:38px;border-radius:10px;border:1px solid #EADFCF;background:#fff;font-size:20px;color:var(--maroon,#6B1E2E)}
.tg-cur{font-family:Lora;font-size:24px;font-weight:700;color:var(--maroon,#5E1828);line-height:1.05}
.tg-cur small{display:block;font-family:inherit;font-size:10px;letter-spacing:.02em;color:#9A8F86;font-weight:700;margin-top:3px}
.tg-tiles{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:10px 0}
.tg-tile{background:#fff;border:1px solid #EADFCF;border-radius:14px;padding:11px 13px}
.tg-tile .k{font-size:11px;color:#8A7F76;font-weight:600}.tg-tile .v{font-family:Lora;font-size:20px;font-weight:600;margin-top:2px}
.tg-tile .s{font-size:10.5px;color:#9A8F86;margin-top:2px}
.tg-tile .v.sys{color:#5f6b76}.tg-tile .v.my{color:var(--maroon,#5E1828)}.tg-tile .v.ach{color:#2E7D32}.tg-tile .v.up{color:#2E7D32}.tg-tile .v.down{color:#A3302B}
.tg-note{font-size:12px;color:#5E4B3A;background:#FBF6EC;border-radius:10px;padding:8px 12px;margin:8px 0}.tg-note.mut{color:#9A8F86}
.tg-bulk{display:flex;flex-wrap:wrap;align-items:center;gap:8px;background:#FFFDF8;border:1.5px dashed var(--gold,#B08D57);border-radius:14px;padding:10px 12px;margin:8px 0}
.tg-bt{font-weight:800;color:var(--maroon,#5E1828);font-size:13px}
.tg-f{font-size:12px;color:#8A7F76;display:inline-flex;align-items:center;gap:4px}
.tg-pc{width:46px;border:1.5px solid var(--gold,#B08D57);border-radius:8px;padding:5px 6px;text-align:right;font-weight:700}
.tg-scope{border:1px solid #EADFCF;border-radius:8px;padding:6px 8px;font-size:12px}
.tg-go{margin-left:auto;background:var(--maroon,#6B1E2E);color:#fff;border:0;border-radius:10px;padding:9px 16px;font-weight:700;font-size:12.5px}
.tg-panel{background:#fff;border:1px solid #EADFCF;border-radius:16px;overflow:hidden;margin:8px 0}
.tg-ph{display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:11px 14px;border-bottom:1px solid #EADFCF}
.tg-ph b{font-family:Lora;font-size:15px;color:var(--maroon,#5E1828)}
.tg-pill{font-size:10px;font-weight:700;color:#8A7F76;background:#F5EFE5;border-radius:999px;padding:3px 9px}
.tg-nset{margin-left:auto;font-size:11px;font-weight:700;color:#9A8F86}
.tg-table{overflow-x:auto}
.tg-tr{display:grid;grid-template-columns:minmax(188px,2.2fr) repeat(6,minmax(76px,1fr));align-items:center;gap:10px;width:100%;min-width:780px;text-align:left;background:#fff;border:0;border-top:1px solid #F1EADF;padding:9px 14px;cursor:pointer}
.tg-tr:hover{background:#FFFCF7}
.tg-hd{background:#FAF6EF;border-top:0;cursor:default;position:sticky;top:0;z-index:1}
.tg-hd .tg-c{font-size:10.5px;font-weight:700;color:#8A7F76}
.tg-c{min-width:0}
.tg-c.n{text-align:right;justify-self:end;font-variant-numeric:tabular-nums;font-size:13px}
.tg-c.n i{display:block;font-style:normal;font-size:10px;color:#9A8F86;font-weight:400;margin-top:1px}
.tg-c.nm{display:flex;align-items:center;gap:8px}
.tg-c.cell{font-weight:700;color:var(--maroon,#5E1828)}
.tg-c.sys{color:#5f6b76}.tg-c.ach{color:#2E7D32;font-weight:700}.tg-c.up{color:#2E7D32;font-weight:700}.tg-c.down{color:#A3302B;font-weight:700}.tg-c.mut{color:#9A8F86}.tg-c.tap{color:var(--maroon,#6B1E2E);font-weight:700;font-size:11.5px}
.tg-row-h{display:flex;align-items:center;gap:8px}
.tg-av{width:26px;height:26px;border-radius:7px;background:#F1E8F1;color:var(--maroon,#6B1E2E);display:grid;place-items:center;font-weight:700;font-size:12px;flex:none}
.tg-name{flex:1;min-width:0}.tg-name b{font-size:13.5px;display:block}.tg-name small{color:#9A8F86;font-size:11px}
.tg-g{font-size:11px;font-weight:800;color:#6b5a2f;background:#F5EFE5;border-radius:6px;padding:1px 6px}
.tg-chip{font-size:10px;font-weight:700;border-radius:999px;padding:2px 8px}
.tg-chip.amber{background:#FBF3E3;color:#9A5B00}.tg-chip.red{background:#F8EDEF;color:#A3302B}.tg-chip.blue{background:#EAF1F8;color:#2a5a8a}.tg-chip.grey{background:#EEE;color:#777}
.tg-row-d{font-size:12px;color:#5c524a;margin-top:6px;line-height:1.7}
.tg-sep{color:#CFC4B6;margin:0 6px}
.tg-sys{color:#5f6b76}.tg-my{color:var(--maroon,#5E1828)}.tg-ach{color:#2E7D32}.tg-up{color:#2E7D32}.tg-down{color:#A3302B}.tg-mut{color:#9A8F86}.tg-tap{color:var(--maroon,#6B1E2E)}
.tg-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:4px}.tg-dot.g{background:#2E7D32}.tg-dot.a{background:#C8921E}.tg-dot.r{background:#A3302B}
.tg-det{background:#FFFDF8;border:1.5px solid var(--gold,#B08D57);border-radius:16px;margin:10px 0;overflow:hidden}
.tg-detl{padding:14px 16px;border-bottom:1px solid #EADFCF}.tg-detr{padding:14px 16px}
.tg-dh{display:flex;align-items:center;gap:8px}.tg-dh b{font-family:Lora;font-size:16px;color:var(--maroon,#5E1828);flex:1}
.tg-back{background:none;border:0;color:#8A7F76;font-weight:700;font-size:12px}
.tg-ms{font-size:12px;color:#9A8F86;margin:2px 0 12px}
.tg-frow{display:grid;grid-template-columns:96px 1fr;align-items:center;gap:10px;margin-bottom:8px}
.tg-lab{font-size:12.5px;font-weight:700}.tg-lab small{display:block;font-weight:400;color:#9A8F86;font-size:11px}.tg-lab.sys{color:#5f6b76}
.tg-ib{border:1.5px solid var(--gold,#B08D57);border-radius:10px;padding:9px 11px;text-align:right;font-size:17px;font-weight:700;width:100%}
.tg-ib.ro{border-color:#EADFCF;background:#F4F1EA;color:#5f6b76}
.tg-eb{display:flex;align-items:center;gap:10px;margin-top:10px}
.tg-save{background:var(--maroon,#6B1E2E);color:#fff;border:0;border-radius:10px;padding:9px 18px;font-weight:700}
.tg-clear{background:#fff;border:1px solid #EADFCF;border-radius:10px;padding:9px 14px;font-weight:700;color:#8A7F76}
.tg-mh{font-size:11px;letter-spacing:.02em;color:#9A8F86;font-weight:700;margin-bottom:6px}
.tg-months{display:grid;grid-template-columns:repeat(6,1fr);gap:5px}
.tg-mo{border:1px solid #EADFCF;border-radius:8px;padding:5px 2px;text-align:center;font-size:10.5px;color:#5c524a}
.tg-mo.on{border-color:var(--maroon,#6B1E2E);background:#F5EFE5}.tg-mo b{display:block;font-size:11px;color:var(--maroon,#5E1828)}
.tg-year{display:flex;justify-content:space-between;align-items:center;margin-top:10px;padding:10px 12px;background:#F5EFE5;border-radius:11px}
.tg-year small{font-size:11px;color:#9A8F86}.tg-year .v{font-family:Lora;font-size:18px;font-weight:600;color:var(--maroon,#5E1828)}.tg-year .r{text-align:right;color:#5f6b76;font-weight:700}
.tg-dl{display:flex;gap:10px;justify-content:center;margin:14px 0 4px}
.tg-pdf{background:var(--maroon,#6B1E2E);color:#fff;border:0;border-radius:10px;padding:10px 16px;font-weight:700;font-size:12.5px}
.tg-xls{background:#fff;border:1px solid var(--maroon,#6B1E2E);color:var(--maroon,#6B1E2E);border-radius:10px;padding:10px 16px;font-weight:700;font-size:12.5px}
@media screen{.tg-print{display:none}}
@media print{
  body *{visibility:hidden!important}
  .tg-print,.tg-print *{visibility:visible!important}
  .tg-print{display:block;position:absolute;left:0;top:0;width:100%;padding:0;font-size:9pt}
  .tp-h{display:flex;align-items:baseline;gap:10px;border-bottom:1px solid #B08D57;padding-bottom:6px;margin-bottom:8px}
  .tp-h b{font-family:Lora;font-size:16pt;color:#5E1828}.tp-h span{color:#8A7F76}
  .tg-print table{width:100%;border-collapse:collapse;table-layout:fixed}
  .tg-print thead{display:table-header-group}
  .tg-print th{font-size:7pt;color:#8A7F76;text-align:right;padding:5px;border-bottom:1px solid #B08D57}.tg-print th:first-child{text-align:left}
  .tg-print td{padding:4px 5px;border-top:1px solid #eee;font-size:8pt}.tg-print td.n{text-align:right}
  .tg-print td.nm small{display:block;color:#8A7F76;font-size:7pt}
  .tg-print td.t{color:#5E1828;font-weight:700}.tg-print td.a{color:#2E7D32;font-weight:700}.tg-print td.up{color:#2E7D32}.tg-print td.dn{color:#A3302B}
  .tg-print tr{break-inside:avoid}.tg-print .tot td{border-top:1.5px solid #2b2421;font-weight:800;background:#FAF6EF}
  .tg-print colgroup col:first-child{width:24%}
  @page{size:A4 portrait;margin:12mm}
}
</style>`;
