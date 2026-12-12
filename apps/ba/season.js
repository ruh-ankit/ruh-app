// Business Analysis › Plan › Sell › Season plan (Ankit 12 Dec 2026: "build 5", mock shown the same day).
// Five seasons by the months shops buy in. Each: last year · the app's target · MY target (mine wins where typed), customer rows with an
// owner, stock with a reserve %, pieces to make, Excel. Server: ruh_ba_seasons / ruh_ba_season / ruh_ba_season_set (Super Admin sets).
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { toast } from '../../shared/ui.js';
import { fmtMoney, fmtDay, fmtName, fmtNum, fmtMonth } from '../../shared/format.js';
import { esc } from '../../shared/core.js';
import { AN_CSS } from './annual.js';

const W = {
  en: { title: 'Season plan', wait: 'Loading…', now: 'On now', next: 'Next', ly: 'Last year', app: 'App target', my: 'My target', sofar: 'So far', set: 'Tap to set', pcs: 'pcs', shops: 'shops',
    grow: 'App target = last year + %n%. My target wins where I type one.', upto: 'Sales data up to %d', part: 'last year not complete',
    back: 'All seasons', stock: 'Stock', stockNow: 'Stock now', keep: 'Keep back %', toSell: 'To sell', need: 'Needed', make: 'To make', stockNote: 'All stock in hand is counted — the app cannot yet tell which designs are for this season.',
    all: 'All', bought: 'Bought last year', gap: 'Gap', noOwner: 'No owner', lapsed: 'Stopped buying this season', other: 'Buys in other seasons', isNew: 'New',
    share: 'Stock share', owner: 'Owner', pickOwner: 'Owner…', lakh: '₹ lakh', myPcs: 'My pieces', saveW: 'Save', saved: 'Saved', num: 'Type only numbers.', wa: 'WhatsApp', call: 'Call',
    top: 'Best sellers last year', design: 'Design', sold: 'Sold', inStock: 'In stock', excel: 'Excel', empty: 'No customers for this season yet.', more: 'Show more', cust: 'Customer', city: 'City', agent: 'Agent',
    mySum: 'My customer targets add up to %v (%n set)', seasonMy: 'My target for the whole season', lastBuy: 'last bill', twoAgo: '2 years ago',
    vS: 'By season', vC: 'By customer', vM: 'By month', month: 'Month', final: 'Target', year: 'Whole year', find: 'Search customer', typedM: 'month typed by hand', nSet: '%n seasons set',
    mNote: 'Target = my number where I typed one, else the app target. A season target is split into its months by what the shop bought last year. A month typed in Targets wins.', seasonT: 'My season target', noCust: 'No customer found.' },
  hi: { title: 'सीज़न प्लान', wait: 'लोड हो रहा है…', now: 'अभी चालू', next: 'आगे', ly: 'पिछला साल', app: 'ऐप टारगेट', my: 'मेरा टारगेट', sofar: 'अब तक', set: 'सेट करने को टैप करें', pcs: 'पीस', shops: 'दुकानें',
    grow: 'ऐप टारगेट = पिछला साल + %n%। जहाँ मैं लिखूँ वहाँ मेरा टारगेट चलेगा।', upto: 'बिक्री डेटा %d तक', part: 'पिछला साल पूरा नहीं',
    back: 'सभी सीज़न', stock: 'स्टॉक', stockNow: 'अभी स्टॉक', keep: 'रोककर रखें %', toSell: 'बेचने को', need: 'ज़रूरत', make: 'बनाना है', stockNote: 'हाथ का पूरा स्टॉक गिना गया है — ऐप अभी नहीं जानता कौन सा डिज़ाइन इस सीज़न का है।',
    all: 'सभी', bought: 'पिछले साल खरीदा', gap: 'गैप', noOwner: 'कोई ज़िम्मेदार नहीं', lapsed: 'इस सीज़न खरीदना बंद', other: 'दूसरे सीज़न में खरीदते हैं', isNew: 'नया',
    share: 'स्टॉक हिस्सा', owner: 'ज़िम्मेदार', pickOwner: 'ज़िम्मेदार…', lakh: '₹ लाख', myPcs: 'मेरे पीस', saveW: 'सेव करें', saved: 'सेव हो गया', num: 'सिर्फ़ नंबर लिखें।', wa: 'WhatsApp', call: 'फ़ोन',
    top: 'पिछले साल सबसे ज़्यादा बिके', design: 'डिज़ाइन', sold: 'बिके', inStock: 'स्टॉक में', excel: 'Excel', empty: 'इस सीज़न अभी कोई ग्राहक नहीं।', more: 'और दिखाएँ', cust: 'ग्राहक', city: 'शहर', agent: 'एजेंट',
    mySum: 'मेरे ग्राहक टारगेट का जोड़ %v (%n सेट)', seasonMy: 'पूरे सीज़न का मेरा टारगेट', lastBuy: 'आख़िरी बिल', twoAgo: '2 साल पहले',
    vS: 'सीज़न से', vC: 'ग्राहक से', vM: 'महीने से', month: 'महीना', final: 'टारगेट', year: 'पूरा साल', find: 'ग्राहक खोजें', typedM: 'महीना हाथ से लिखा', nSet: '%n सीज़न सेट',
    mNote: 'टारगेट = जहाँ मैंने लिखा वहाँ मेरा नंबर, नहीं तो ऐप टारगेट। सीज़न टारगेट महीनों में वैसे बँटता है जैसे दुकान ने पिछले साल खरीदा। टारगेट स्क्रीन में लिखा महीना ऊपर रहता है।', seasonT: 'मेरा सीज़न टारगेट', noCust: 'कोई ग्राहक नहीं मिला।' },
  bn: { title: 'সিজন প্ল্যান', wait: 'লোড হচ্ছে…', now: 'এখন চলছে', next: 'সামনে', ly: 'গত বছর', app: 'অ্যাপ টার্গেট', my: 'আমার টার্গেট', sofar: 'এ পর্যন্ত', set: 'সেট করতে ট্যাপ করুন', pcs: 'পিস', shops: 'দোকান',
    grow: 'অ্যাপ টার্গেট = গত বছর + %n%। আমি যেখানে লিখি সেখানে আমার টার্গেট চলবে।', upto: 'বিক্রির ডেটা %d পর্যন্ত', part: 'গত বছর সম্পূর্ণ নয়',
    back: 'সব সিজন', stock: 'স্টক', stockNow: 'এখন স্টক', keep: 'রেখে দিন %', toSell: 'বিক্রির জন্য', need: 'দরকার', make: 'বানাতে হবে', stockNote: 'হাতে থাকা সব স্টক ধরা হয়েছে — কোন ডিজাইন এই সিজনের তা অ্যাপ এখনও জানে না।',
    all: 'সব', bought: 'গত বছর কিনেছে', gap: 'গ্যাপ', noOwner: 'দায়িত্বে কেউ নেই', lapsed: 'এই সিজনে কেনা বন্ধ', other: 'অন্য সিজনে কেনে', isNew: 'নতুন',
    share: 'স্টকের ভাগ', owner: 'দায়িত্বে', pickOwner: 'দায়িত্বে…', lakh: '₹ লাখ', myPcs: 'আমার পিস', saveW: 'সেভ করুন', saved: 'সেভ হয়েছে', num: 'শুধু সংখ্যা লিখুন।', wa: 'WhatsApp', call: 'ফোন',
    top: 'গত বছরের সেরা বিক্রি', design: 'ডিজাইন', sold: 'বিক্রি', inStock: 'স্টকে', excel: 'Excel', empty: 'এই সিজনে এখনও গ্রাহক নেই।', more: 'আরও দেখুন', cust: 'গ্রাহক', city: 'শহর', agent: 'এজেন্ট',
    mySum: 'আমার গ্রাহক টার্গেটের যোগফল %v (%n সেট)', seasonMy: 'পুরো সিজনের আমার টার্গেট', lastBuy: 'শেষ বিল', twoAgo: '২ বছর আগে',
    vS: 'সিজন ধরে', vC: 'গ্রাহক ধরে', vM: 'মাস ধরে', month: 'মাস', final: 'টার্গেট', year: 'পুরো বছর', find: 'গ্রাহক খুঁজুন', typedM: 'মাস হাতে লেখা', nSet: '%nটি সিজন সেট',
    mNote: 'টার্গেট = যেখানে আমি লিখেছি সেখানে আমার সংখ্যা, নইলে অ্যাপ টার্গেট। সিজন টার্গেট মাসে ভাগ হয় দোকান গত বছর যেভাবে কিনেছে সেভাবে। টার্গেট স্ক্রিনে লেখা মাস আগে থাকে।', seasonT: 'আমার সিজন টার্গেট', noCust: 'কোনো গ্রাহক পাওয়া যায়নি।' },
};
const LG = ['en', 'hi', 'bn'];
let lgi = 0;
const L = (k) => (W[LG[lgi]] || W.en)[k] || W.en[k] || k;
const Z = { d: null, busy: false, err: '', open: null, det: null, flt: 'all', edit: null, show: 60, view: 's', md: null, mbusy: false, q: '', cust: null, cd: null };
const M = (v) => (v == null || v === '' ? '–' : fmtMoney(Math.round(Number(v) || 0), { short: true }));
const N = (v) => (v == null ? '–' : fmtNum(Math.round(Number(v) || 0)));
const nm = (s) => [s.n, s.n_hi, s.n_bn][lgi] || s.n || '';
const span = (s) => { const a = String(s.from).slice(0, 7), b = String(s.to).slice(0, 7); return (a === b ? fmtMonth(a) : `${fmtMonth(a)} – ${fmtMonth(b)}`) + ' ' + String(s.to).slice(0, 4); };
const lakh = (v) => (v == null ? '' : String(Math.round(Number(v) / 1000) / 100));

export const SEASON_TITLE = (lg) => (W[LG[lg || 0]] || W.en).title;
export function seasonReset() { Z.d = null; Z.det = null; Z.err = ''; Z.md = null; Z.cd = null; }

const CSS = `<style>.sn-card{cursor:pointer}.sn-in{height:44px;border-radius:12px;border:1px solid #D9CDBB;padding:0 10px;font-size:16px;width:100%;background:#fff;min-width:0}
.sn-row{display:flex;gap:8px;align-items:center;margin-top:10px;flex-wrap:wrap}.sn-row>*{flex:1;min-width:0}.sn-row button,.sn-row a{min-height:44px;border-radius:12px;font-weight:700;font-size:13.5px;display:flex;align-items:center;justify-content:center;text-decoration:none}
.sn-tag{display:inline-block;font-size:11.5px;border-radius:99px;padding:2px 9px;background:#FBF3E6;color:#7A5A12;margin-left:6px;white-space:nowrap}.sn-tag.g{background:#E6F2EA;color:#1F6B3A}.sn-tag.r{background:#FBEAE8;color:#A32B1F}
.sn-note{font-size:12.5px;color:#7A6F66;margin:6px 2px}</style>`;

async function load(draw) {
  Z.busy = true; Z.err = '';
  try { Z.d = await rpc('ruh_ba_seasons'); } catch (e) { Z.err = String((e && e.message) || e); }
  Z.busy = false; draw();
}
async function loadDet(draw, id, yr) {
  Z.open = { id, yr };
  try { const r = await rpc('ruh_ba_season', { p_season: id, p_yr: yr }); if (Z.open && Z.open.id === id) Z.det = r; } catch (e) { Z.det = { ok: false, msg: String((e && e.message) || e) }; }
  draw();
}

async function loadM(draw) {
  Z.mbusy = true;
  try { Z.md = await rpc('ruh_ba_season_months'); } catch (e) { Z.md = { ok: false, msg: String((e && e.message) || e) }; }
  Z.mbusy = false; draw();
}
async function loadCust(draw, k) {
  Z.cust = k;
  try { const r = await rpc('ruh_ba_season_cust', { p_party: k }); if (Z.cust === k) Z.cd = r; } catch (e) { Z.cd = { ok: false, msg: String((e && e.message) || e) }; }
  draw();
}
const mName = (m) => `${fmtMonth(m)} ${String(m).slice(0, 4)}`;
const viewBar = () => `<div class="an-yr">${[['s', 'vS'], ['c', 'vC'], ['m', 'vM']].map(([k, w]) => `<button data-snview="${k}" class="${Z.view === k ? 'on' : ''}">${esc(L(w))}</button>`).join('')}</div>`;
const bad = (d) => `<p class="an-empty bad">${esc([d.msg, d.msg_hi, d.msg_bn][lgi] || d.msg || '')}</p>`;

function monthsHtml() {
  const d = Z.md; if (!d) return `<p class="an-empty">${esc(L('wait'))}</p>`; if (d.ok === false) return bad(d);
  const ms = d.months || [], sum = (k) => ms.reduce((a, x) => a + (Number(x[k]) || 0), 0);
  const row = (a, b, c, e, cls = '') => `<div class="rw ${cls}"><b>${a}</b><span>${b}</span><span>${c}</span><span>${e}</span></div>`;
  return `<p class="sn-note">${esc(L('mNote'))}</p><div class="an-tb">${row(esc(L('month')), esc(L('ly')), esc(L('app')), esc(L('final')))}${
    ms.map((x) => row(`${esc(mName(x.m))}<small class="mu" style="display:block;font-weight:400">${esc(nm(x))}${x.season_my != null ? ` · ${esc(L('seasonT'))} ${M(x.season_my)}` : ''}${x.hand_n ? ` · ${fmtNum(x.hand_n)} ${esc(L('typedM'))}` : ''}</small>`,
      M(x.ly), M(x.app), `<b class="${x.mine ? 'g' : ''}">${M(x.final)}</b>`)).join('')}${row(esc(L('year')), M(sum('ly')), M(sum('app')), `<b>${M(sum('final'))}</b>`)}</div>
    <div class="an-ch"><button data-snmxls>⬇ ${esc(L('excel'))}</button></div>`;
}
function custsHtml() {
  const d = Z.md; if (!d) return `<p class="an-empty">${esc(L('wait'))}</p>`; if (d.ok === false) return bad(d);
  const q = Z.q.trim().toLowerCase(), all = d.custs || [], list = q ? all.filter((c) => `${c.n} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(q)) : all;
  return `<input class="sn-in" data-snq placeholder="${esc(L('find'))}" value="${esc(Z.q)}" autocomplete="off" style="margin:6px 0 4px"><div data-snclist>${custList(list)}</div>`;
}
const custList = (list) => (list.length ? list.slice(0, Z.show).map((c) => `<section class="an-cl sn-card" data-snc="${esc(c.k)}"><b>${esc(fmtName(c.n || ''))}${c.n_my ? `<span class="sn-tag g">${esc(L('nSet').replace('%n', fmtNum(c.n_my)))}</span>` : ''}</b>
    <small>${[c.city, c.agent].filter(Boolean).map((v) => esc(fmtName(v))).join(' · ')}</small>
    <div class="an-n"><div>${esc(L('ly'))}<b>${M(c.ly)}</b></div><div>${esc(L('app'))}<b>${M(c.app)}</b></div><div>${esc(L('final'))}<b class="${c.n_my || c.n_hand ? 'g' : ''}">${M(c.final)}</b></div></div></section>`).join('')
    + (list.length > Z.show ? `<button class="an-edit" data-snmore>${esc(L('more'))} (${fmtNum(list.length - Z.show)})</button>` : '') : `<p class="an-empty">${esc(L('noCust'))}</p>`);
function custHtml() {
  const d = Z.cd, head = `<div class="an-hd"><button data-sncback aria-label="${esc(L('back'))}">←</button><b>${d && d.ok ? esc(fmtName(d.n || '')) : esc(L('vC'))}</b></div>`;
  if (!d) return head + `<p class="an-empty">${esc(L('wait'))}</p>`; if (d.ok === false) return head + bad(d);
  const t = d.tot || {}, ph = String(d.ph || '').replace(/\D/g, ''), wa = ph.length >= 10 ? '91' + ph.slice(-10) : '';
  return head + `<small class="mu">${[d.city, d.agent].filter(Boolean).map((v) => esc(fmtName(v))).join(' · ')}</small>
    <div class="an-st" style="grid-template-columns:repeat(3,1fr);margin-top:8px"><div><span>${esc(L('ly'))}</span><b>${M(t.ly)}</b></div><div><span>${esc(L('app'))}</span><b>${M(t.app)}</b></div><div><span>${esc(L('final'))}</span><b>${M(t.final)}</b></div></div>
    ${wa ? `<div class="sn-row"><a class="an-ghost" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener">${esc(L('wa'))}</a><a class="an-ghost" href="tel:+${esc(wa)}">${esc(L('call'))}</a></div>` : ''}`
    + (d.seasons || []).map((s) => { const ed = Z.edit === s.id;
      return `<section class="an-cl" data-sncs="${esc(s.id)}"><b>${esc(nm(s))}</b><small>${(s.months || []).length ? esc(span({ from: s.months[0].m + '-01', to: s.months[s.months.length - 1].m + '-01' })) + ' · ' : ''}${esc(L('owner'))}: ${s.owner ? esc(fmtName(s.owner)) : '–'}</small>
      <div class="an-n four"><div>${esc(L('ly'))}<b>${M(s.ly)}</b><small>${s.ly_pcs ? N(s.ly_pcs) + ' ' + esc(L('pcs')) : ''}</small></div><div>${esc(L('app'))}<b>${M(s.app)}</b></div>
        <div>${esc(L('my'))}<b class="${s.my != null ? 'g' : ''}">${s.my != null ? M(s.my) : '–'}</b><small>${s.my_pcs != null ? N(s.my_pcs) + ' ' + esc(L('pcs')) : ''}</small></div><div>${esc(L('final'))}<b>${M(s.final)}</b></div></div>
      ${(s.months || []).length ? `<small class="mu">${s.months.map((x) => `${esc(fmtMonth(x.m))} ${M(x.final)}${x.hand != null ? ' ✎' : ''}`).join(' · ')}</small>` : ''}
      ${ed && d.can_set ? `<div class="sn-row"><input class="sn-in" inputmode="decimal" autocomplete="off" data-snt placeholder="${esc(L('my'))} · ${esc(L('lakh'))}" value="${esc(lakh(s.my))}">
          <input class="sn-in" inputmode="numeric" autocomplete="off" data-snp placeholder="${esc(L('myPcs'))}" value="${s.my_pcs != null ? esc(String(s.my_pcs)) : ''}"></div>
        <div class="sn-row"><select class="sn-in" data-sno><option value="">${esc(L('pickOwner'))}</option>${(d.owners || []).map((o) => `<option value="${esc(o)}" ${s.owner_set && s.owner === o ? 'selected' : ''}>${esc(fmtName(o))}</option>`).join('')}</select>
          <button class="btn-main" data-sncsave="${esc(s.id)}" data-snyr="${s.yr}">${esc(L('saveW'))}</button></div>` : ''}</section>`; }).join('');
}
function downloadMonths(d) {
  const esx = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;'), cell = (v, h) => `<td${(!h && typeof v === 'number') ? ' x:num' : ''}>${esx(v)}</td>`;
  const t1 = [[L('month'), 'Season', L('ly') + ' ₹', L('app') + ' ₹', L('final') + ' ₹', L('seasonT') + ' ₹'].map((v) => cell(v, true)), ...(d.months || []).map((x) => [mName(x.m), x.n, x.ly, x.app, x.final, x.season_my].map((v) => cell(v, false)))];
  const t2 = [[L('cust'), L('city'), L('agent'), L('ly') + ' ₹', L('app') + ' ₹', L('final') + ' ₹'].map((v) => cell(v, true)), ...(d.custs || []).map((c) => [fmtName(c.n || ''), fmtName(c.city || ''), c.agent || '', c.ly, c.app, c.final].map((v) => cell(v, false)))];
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1"><tr><td colspan="6"><b>Ruh — ${esc(L('title'))} — ${esc(L('vM'))}</b></td></tr>${t1.map((c) => `<tr>${c.join('')}</tr>`).join('')}
    <tr><td colspan="6"></td></tr><tr><td colspan="6"><b>${esc(L('vC'))} — ${esc(L('year'))}</b></td></tr>${t2.map((c) => `<tr>${c.join('')}</tr>`).join('')}</table></body></html>`;
  const blob = new Blob(['\ufeff', html], { type: 'application/vnd.ms-excel' }), a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = 'Ruh season plan by month.xls'; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

function listHtml() {
  const d = Z.d;
  return `<p class="sn-note">${esc(L('grow').replace('%n', fmtNum(d.growth)))}${d.last ? ' · ' + esc(L('upto').replace('%d', fmtDay(d.last))) : ''}</p>`
    + (d.seasons || []).map((s) => { const fin = s.my != null ? s.my : s.app, p = s.when === 'now' && fin > 0 ? Math.max(0, Math.round((100 * s.now) / fin)) : null;
      return `<section class="an-mc sn-card ${s.when === 'now' ? 'cur' : ''}" data-snopen="${esc(s.id)}" data-snyr="${s.yr}">
        <div class="an-top"><b>${esc(nm(s))}</b><span class="sn-tag ${s.when === 'now' ? 'g' : ''}">${esc(L(s.when))}</span></div>
        <span class="an-fest">${esc(span(s))}</span>
        ${p == null ? '' : `<div class="an-pb"><i class="${p >= 100 ? 'g' : p >= 75 ? 'a' : 'r'}" style="width:${Math.max(2, Math.min(100, p))}%"></i></div>`}
        <div class="an-n"><div>${esc(L('ly'))}<b>${M(s.ly)}</b><small>${N(s.ly_pcs)} ${esc(L('pcs'))} · ${N(s.ly_shops)} ${esc(L('shops'))}${s.ly_part ? ' · ' + esc(L('part')) : ''}</small></div>
          <div>${esc(L('app'))}<b>${M(s.app)}</b><small>${N(s.app_pcs)} ${esc(L('pcs'))}</small></div>
          <div>${esc(L('my'))}<b class="${s.my != null ? 'g' : ''}">${s.my != null ? M(s.my) : '–'}</b><small>${s.my != null ? (s.my_pcs != null ? N(s.my_pcs) + ' ' + esc(L('pcs')) : '') : esc(L('set'))}</small></div></div>
        ${s.when === 'now' ? `<small class="mu">${esc(L('sofar'))} ${M(s.now)} · ${N(s.now_pcs)} ${esc(L('pcs'))}</small>` : ''}</section>`; }).join('');
}

const FLT = { all: () => true, bought: (c) => c.flag === 'ly', gap: (c) => c.flag === 'lapsed' || c.flag === 'other', noOwner: (c) => !c.owner };
function custCard(c, d) {
  const ed = Z.edit === c.k, tag = c.flag === 'lapsed' ? `<span class="sn-tag r">${esc(L('lapsed'))}</span>` : c.flag === 'other' ? `<span class="sn-tag">${esc(L('other'))}</span>` : c.flag === 'new' ? `<span class="sn-tag">${esc(L('isNew'))}</span>` : '';
  const ph = String(c.ph || '').replace(/\D/g, ''), wa = ph.length >= 10 ? '91' + ph.slice(-10) : '';
  return `<section class="an-cl" data-sncust="${esc(c.k)}"><b>${esc(fmtName(c.n || ''))}${tag}</b>
    <small>${[c.city, c.agent].filter(Boolean).map((v) => esc(fmtName(v))).join(' · ')}${c.lastbuy ? ` · ${esc(L('lastBuy'))} ${esc(fmtDay(c.lastbuy))}` : ''}</small>
    <div class="an-n four"><div>${esc(L('ly'))}<b>${M(c.ly)}</b><small>${c.ly_pcs ? N(c.ly_pcs) + ' ' + esc(L('pcs')) : c.ly2 > 0 ? esc(L('twoAgo')) + ' ' + M(c.ly2) : ''}</small></div>
      <div>${esc(L('app'))}<b>${M(c.app)}</b><small>${c.app_pcs ? N(c.app_pcs) + ' ' + esc(L('pcs')) : ''}</small></div>
      <div>${esc(L('my'))}<b class="${c.my != null ? 'g' : ''}">${c.my != null ? M(c.my) : '–'}</b><small>${c.my_pcs != null ? N(c.my_pcs) + ' ' + esc(L('pcs')) : ''}</small></div>
      <div>${esc(L('share'))}<b>${c.alloc != null ? N(c.alloc) : '–'}</b><small>${esc(L('owner'))}: ${c.owner ? esc(fmtName(c.owner)) : '–'}</small></div></div>
    ${ed && d.can_set ? `<div class="sn-row"><input class="sn-in" inputmode="decimal" autocomplete="off" data-snt placeholder="${esc(L('my'))} · ${esc(L('lakh'))}" value="${esc(lakh(c.my))}">
        <input class="sn-in" inputmode="numeric" autocomplete="off" data-snp placeholder="${esc(L('myPcs'))}" value="${c.my_pcs != null ? esc(String(c.my_pcs)) : ''}"></div>
      <div class="sn-row"><select class="sn-in" data-sno><option value="">${esc(L('pickOwner'))}</option>${(d.owners || []).map((o) => `<option value="${esc(o)}" ${c.owner_set && c.owner === o ? 'selected' : ''}>${esc(fmtName(o))}</option>`).join('')}</select>
        <button class="btn-main" data-snsave="${esc(c.k)}">${esc(L('saveW'))}</button></div>` : ''}
    ${ed && ph.length >= 10 ? `<div class="sn-row"><a class="an-ghost" href="https://wa.me/${esc(wa)}" target="_blank" rel="noopener" data-snlink>${esc(L('wa'))}</a><a class="an-ghost" href="tel:+${esc(wa)}" data-snlink>${esc(L('call'))}</a></div>` : ''}</section>`;
}

function detHtml() {
  const d = Z.det, head = `<div class="an-hd"><button data-snback aria-label="${esc(L('back'))}">←</button><b>${d && d.ok ? esc(nm(d)) : esc(L('title'))}</b></div>`;
  if (!d) return head + `<p class="an-empty">${esc(L('wait'))}</p>`;
  if (d.ok === false) return head + `<p class="an-empty bad">${esc([d.msg, d.msg_hi, d.msg_bn][lgi] || d.msg || '')}</p>`;
  const t = d.tot || {}, rows = d.rows || [], list = rows.filter(FLT[Z.flt] || FLT.all), can = d.can_set;
  const tiles = `<span class="an-fest">${esc(span(d))}</span><div class="an-st"><div><span>${esc(L('ly'))}</span><b>${M(t.ly)}</b><small class="mu">${N(t.ly_pcs)} ${esc(L('pcs'))}</small></div>
    <div><span>${esc(L('app'))}</span><b>${M(t.app)}</b><small class="mu">${N(t.app_pcs)} ${esc(L('pcs'))}</small></div>
    <div><span>${esc(L('seasonMy'))}</span>${can ? `<div class="sn-row" style="margin-top:4px"><input class="sn-in" inputmode="decimal" autocomplete="off" data-snst placeholder="${esc(L('lakh'))}" value="${esc(lakh(d.my))}"><button class="btn-main" data-snsset style="flex:none;padding:0 14px">${esc(L('saveW'))}</button></div>` : `<b>${M(d.my)}</b>`}</div>
    <div><span>${esc(L('sofar'))}</span><b>${M(t.now)}</b><small class="mu">${N(t.now_pcs)} ${esc(L('pcs'))}</small></div></div>
    ${t.n_my ? `<p class="sn-note">${esc(L('mySum').replace('%v', M(t.my_sum)).replace('%n', fmtNum(t.n_my)))}</p>` : ''}`;
  const stock = `<div class="an-sec"><span>${esc(L('stock'))}</span></div><div class="an-st"><div><span>${esc(L('stockNow'))}</span><b>${N(d.stock)}</b></div>
    <div><span>${esc(L('keep'))}</span>${can ? `<div class="sn-row" style="margin-top:4px"><input class="sn-in" inputmode="decimal" autocomplete="off" data-snres value="${esc(String(d.reserve))}"><button class="btn-main" data-snrset style="flex:none;padding:0 14px">${esc(L('saveW'))}</button></div>` : `<b>${N(d.reserve)}%</b>`}</div>
    <div><span>${esc(L('toSell'))}</span><b>${N(d.avail)}</b></div><div><span>${esc(L('need'))} → ${esc(L('make'))}</span><b>${N(t.need)} → <span class="r" style="font-size:inherit">${N(t.make)}</span></b></div></div><p class="sn-note">${esc(L('stockNote'))}</p>`;
  const chips = `<div class="an-ch">${['all', 'bought', 'gap', 'noOwner'].map((k) => `<button data-snf="${k}" class="${Z.flt === k ? 'on' : ''}">${esc(L(k))} ${fmtNum(rows.filter(FLT[k]).length)}</button>`).join('')}
    <button data-snxls>⬇ ${esc(L('excel'))}</button></div>`;
  const top = (d.top || []).length ? `<div class="an-sec"><span>${esc(L('top'))}</span></div><div class="an-tb"><div class="rw"><b>${esc(L('design'))}</b><span>${esc(L('sold'))}</span><span>${esc(L('inStock'))}</span><span></span></div>${
    d.top.slice(0, 12).map((x) => `<div class="rw"><b>${esc(x.d)}</b><span>${N(x.q)}</span><span>${N(Math.max(0, x.st || 0))}</span><span>${M(x.a)}</span></div>`).join('')}</div>` : '';
  return head + tiles + stock + chips + (list.length ? list.slice(0, Z.show).map((c) => custCard(c, d)).join('') + (list.length > Z.show ? `<button class="an-edit" data-snmore>${esc(L('more'))} (${fmtNum(list.length - Z.show)})</button>` : '') : `<p class="an-empty">${esc(L('empty'))}</p>`) + top;
}

function downloadXls(d) {
  const h = [L('cust'), L('city'), L('agent'), L('ly') + ' ₹', L('ly') + ' ' + L('pcs'), L('twoAgo') + ' ₹', L('app') + ' ₹', L('app') + ' ' + L('pcs'), L('my') + ' ₹', L('myPcs'), L('share'), L('owner'), L('sofar') + ' ₹', L('gap')];
  const esx = (v) => String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const cell = (v, head) => `<td${(!head && typeof v === 'number') ? ' x:num' : ''}>${esx(v)}</td>`;
  const rows = [h.map((v) => cell(v, true)), ...(d.rows || []).map((c) => [fmtName(c.n || ''), fmtName(c.city || ''), c.agent || '', c.ly, c.ly_pcs, c.ly2, c.app, c.app_pcs, c.my, c.my_pcs, c.alloc, c.owner || '', c.now,
    c.flag === 'lapsed' ? W.en.lapsed : c.flag === 'other' ? W.en.other : ''].map((v) => cell(v, false)))];
  const t = d.tot || {};
  const html = `<html xmlns:x="urn:schemas-microsoft-com:office:excel"><head><meta charset="utf-8"></head><body><table border="1">`
    + `<tr><td colspan="14"><b>Ruh — ${esc(L('title'))} — ${esc(d.n)} — ${esc(span(d))}</b></td></tr>`
    + `<tr><td colspan="14">${esc(L('stockNow'))} ${N(d.stock)} · ${esc(L('keep'))} ${N(d.reserve)} · ${esc(L('toSell'))} ${N(d.avail)} · ${esc(L('need'))} ${N(t.need)} · ${esc(L('make'))} ${N(t.make)}</td></tr>`
    + rows.map((c) => `<tr>${c.join('')}</tr>`).join('') + `</table></body></html>`;
  const blob = new Blob(['﻿', html], { type: 'application/vnd.ms-excel' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob);
  a.download = `Ruh season plan ${d.n.replace(/[^A-Za-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim()} ${d.yr}.xls`; document.body.appendChild(a); a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/** the whole view as HTML (language index 0 en · 1 hi · 2 bn) */
export function seasonHtml(lg) {
  lgi = lg || 0;
  if (Z.err) return AN_CSS + `<p class="an-empty bad" data-season>${esc(Z.err)}</p>`;
  if (!Z.d) return AN_CSS + `<p class="an-empty" data-snwait>${esc(L('wait'))}</p>`;
  return AN_CSS + CSS + `<div data-season>${Z.open ? detHtml() : Z.cust ? custHtml() : viewBar() + (Z.view === 'm' ? monthsHtml() : Z.view === 'c' ? custsHtml() : listHtml())}</div>`;
}

/** wire the taps; call after every draw of the Plan › Season plan view */
export function wireSeason(root, draw) {
  if (!root.querySelector('[data-season],[data-snwait]')) return;
  if (!Z.d && !Z.busy && !Z.err) { load(draw); return; }
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget, e); }; });
  if (!Z.open && !Z.cust && Z.view !== 's' && !Z.md && !Z.mbusy) loadM(draw);
  on('[data-snview]', (b) => { Z.view = b.dataset.snview; Z.show = 60; draw(); });
  on('[data-snmxls]', () => { if (Z.md && Z.md.ok) downloadMonths(Z.md); });
  const wireC = () => on('[data-snc]', (b) => { Z.cd = null; Z.edit = null; loadCust(draw, b.dataset.snc); draw(); scrollTo(0, 0); });
  wireC();
  const qi = root.querySelector('[data-snq]');
  if (qi) qi.oninput = () => { Z.q = qi.value; Z.show = 60; const q = Z.q.trim().toLowerCase(), all = (Z.md && Z.md.custs) || [], box = root.querySelector('[data-snclist]');
    if (box) { box.innerHTML = custList(q ? all.filter((c) => `${c.n} ${c.city || ''} ${c.agent || ''}`.toLowerCase().includes(q)) : all); wireC(); on('[data-snmore]', () => { Z.show += 100; draw(); }); } };
  on('[data-sncback]', () => { Z.cust = null; Z.cd = null; Z.edit = null; draw(); });
  root.querySelectorAll('[data-sncs]').forEach((s) => { s.onclick = (e) => { if (e.target.closest('input,select,button,a')) return; Z.edit = Z.edit === s.dataset.sncs ? null : s.dataset.sncs; draw(); }; });
  on('[data-sncsave]', async (b) => { const card = b.closest('[data-sncs]'), id = b.dataset.sncsave, yr = b.dataset.snyr, s0 = ((Z.cd && Z.cd.seasons) || []).find((x) => x.id === id) || {};
    const gv = (sel) => { const i = card.querySelector(sel); return String((i && i.value) || '').trim().replace(/,/g, ''); }, t = gv('[data-snt]'), p = gv('[data-snp]'), o = gv('[data-sno]');
    const ok1 = (v) => v === '' || (/^[0-9]+(\.[0-9]+)?$/.test(v) && Number(v) > 0); if (!ok1(t) || !ok1(p)) return toast(L('num'), true);
    const send = async (field, value) => { const r = await save('ruh_ba_season_set', { p: { season: id, yr: String(yr), party: Z.cust, field, value } }, b);
      if (r && r.ok === false) { toast([r.msg, r.msg_hi, r.msg_bn][lgi] || r.msg, true); return false; } return true; };
    try { const tv = t === '' ? '' : String(Math.round(Number(t) * 100000));
      if (tv !== (s0.my == null ? '' : String(Math.round(s0.my))) && !(await send('target', tv))) return;
      if (p !== (s0.my_pcs == null ? '' : String(s0.my_pcs)) && !(await send('pcs', p))) return;
      if (o !== (s0.owner_set ? s0.owner || '' : '') && !(await send('owner', o))) return;
      toast(L('saved')); Z.edit = null; Z.d = null; Z.md = null; await loadCust(draw, Z.cust);
    } catch (e) { toast(String((e && e.message) || e), true); } });
  const numOk = (v) => v === '' || (/^[0-9]+(\.[0-9]+)?$/.test(v) && Number(v) > 0);
  const val = (sel, scope) => { const i = (scope || root).querySelector(sel); return String((i && i.value) || '').trim().replace(/,/g, ''); };
  const put = async (body, btn) => { const r = await save('ruh_ba_season_set', { p: { season: Z.open.id, yr: String(Z.open.yr), ...body } }, btn);
    if (r && r.ok === false) { toast([r.msg, r.msg_hi, r.msg_bn][lgi] || r.msg, true); return false; } return true; };
  const again = async () => { toast(L('saved')); Z.edit = null; Z.d = null; Z.md = null; await loadDet(draw, Z.open.id, Z.open.yr); };
  on('[data-snopen]', (b) => { Z.det = null; Z.flt = 'all'; Z.edit = null; Z.show = 60; loadDet(draw, b.dataset.snopen, Number(b.dataset.snyr)); draw(); scrollTo(0, 0); });
  on('[data-snback]', () => { Z.open = null; Z.det = null; draw(); if (!Z.d) load(draw); });
  on('[data-snf]', (b) => { Z.flt = b.dataset.snf; Z.show = 60; draw(); });
  on('[data-snmore]', () => { Z.show += 100; draw(); });
  on('[data-snxls]', () => { if (Z.det && Z.det.ok) downloadXls(Z.det); });
  root.querySelectorAll('[data-sncust]').forEach((s) => { s.onclick = (e) => { if (e.target.closest('input,select,button,a')) return; Z.edit = Z.edit === s.dataset.sncust ? null : s.dataset.sncust; draw(); }; });
  on('[data-snsset]', async (b) => { const v = val('[data-snst]'); if (!numOk(v)) return toast(L('num'), true);
    try { if (await put({ field: 'target', value: v === '' ? '' : String(Math.round(Number(v) * 100000)) }, b)) await again(); } catch (e) { toast(String((e && e.message) || e), true); } });
  on('[data-snrset]', async (b) => { const v = val('[data-snres]'); if (!/^[0-9]+(\.[0-9]+)?$/.test(v) || Number(v) > 90) return toast(L('num'), true);
    try { if (await put({ field: 'reserve', value: v }, b)) await again(); } catch (e) { toast(String((e && e.message) || e), true); } });
  on('[data-snsave]', async (b) => { const card = b.closest('[data-sncust]'), k = b.dataset.snsave, c = ((Z.det && Z.det.rows) || []).find((x) => x.k === k) || {};
    const t = val('[data-snt]', card), p = val('[data-snp]', card), o = val('[data-sno]', card);
    if (!numOk(t) || !numOk(p)) return toast(L('num'), true);
    try {
      const tv = t === '' ? '' : String(Math.round(Number(t) * 100000));
      if (tv !== (c.my == null ? '' : String(Math.round(c.my))) && !(await put({ party: k, field: 'target', value: tv }, b))) return;
      if (p !== (c.my_pcs == null ? '' : String(c.my_pcs)) && !(await put({ party: k, field: 'pcs', value: p }, b))) return;
      if (o !== (c.owner_set ? c.owner || '' : '') && !(await put({ party: k, field: 'owner', value: o }, b))) return;
      await again();
    } catch (e) { toast(String((e && e.message) || e), true); } });
}
