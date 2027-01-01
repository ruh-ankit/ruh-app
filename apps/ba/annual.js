// Business Analysis › Plan › Year (Annual sales) — LEAD, 6 Dec 2026, mock approved by Ankit.
// One screen for the financial year: month cards (target, net sale, returns, festivals), one month client by client, and 3 years side by side.
// The target of every month is worked out on the server (ba.annual); the owner may type his own and take it back ("Back to auto").
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { toast } from '../../shared/ui.js';
import { fmtMoney, fmtMonth, fmtDay, fmtDate, fmtNum, fmtName } from '../../shared/format.js';
import { esc } from '../../shared/core.js';

const W = {
  en: { title: 'Annual sales', net: 'Net sale this year', upto: 'up to %d', tsofar: 'Target so far', ach: 'Achieved', rets: 'Returns', tyear: 'Year target',
    land: 'At this pace the year will close near %a against %t.', short: 'Short by %v.', over: 'Ahead by %v.', same: 'Same days last year: %v.',
    months: 'Month by month', coming: 'Coming months', oft: '%n% of target', target: 'Target', netm: 'Net sale', sale: 'Sale', paid: 'Payment',
    typed: 'typed by you', auto_ly: 'last year + %n%', auto_run: 'from usual sale and season', change: 'Change target', lakh: 'Target in ₹ lakh', savew: 'Save', autoBack: 'Back to auto',
    appT: 'App’s own target: %v', cmp: 'Compare years', back: 'Back', noData: 'No sales loaded for this year yet.', noMonth: 'No sales in this month yet.',
    all: 'All', below: 'Below target', high: 'High returns', nopay: 'No payment', q: 'Quarter', year: 'Year', run: 'Still running.', nextF: 'Coming next', buy: 'Shops buy %a – %b',
    onNow: 'Buying on now', season: 'Season against usual', more: '%n% more', less: '%n% less', normal: 'normal', ly: 'Last year', saved: 'Saved', n3: 'Type the target in lakh, only numbers.',
    est: 'Targets are estimates until last year’s sales are loaded.', clients: 'clients', gr: 'Returns %n%', wait: 'Loading…' },
  hi: { title: 'साल की बिक्री', net: 'इस साल की नेट बिक्री', upto: '%d तक', tsofar: 'अब तक का टारगेट', ach: 'पूरा हुआ', rets: 'वापसी', tyear: 'साल का टारगेट',
    land: 'इसी रफ़्तार से साल %a पर बंद होगा, टारगेट %t है।', short: '%v कम।', over: '%v ज़्यादा।', same: 'पिछले साल इन्हीं दिनों में: %v।',
    months: 'महीने के हिसाब से', coming: 'आने वाले महीने', oft: 'टारगेट का %n%', target: 'टारगेट', netm: 'नेट बिक्री', sale: 'बिक्री', paid: 'भुगतान',
    typed: 'आपने लिखा', auto_ly: 'पिछला साल + %n%', auto_run: 'आम बिक्री और सीज़न से', change: 'टारगेट बदलें', lakh: 'टारगेट ₹ लाख में', savew: 'सेव करें', autoBack: 'वापस ऑटो',
    appT: 'ऐप का अपना टारगेट: %v', cmp: 'साल मिलाएँ', back: 'वापस', noData: 'इस साल की बिक्री अभी नहीं आई।', noMonth: 'इस महीने की बिक्री अभी नहीं आई।',
    all: 'सब', below: 'टारगेट से कम', high: 'ज़्यादा वापसी', nopay: 'भुगतान नहीं', q: 'तिमाही', year: 'साल', run: 'अभी चल रहा है।', nextF: 'आगे क्या है', buy: 'दुकानें %a – %b ख़रीदती हैं',
    onNow: 'ख़रीद अभी चालू', season: 'सीज़न, आम से', more: '%n% ज़्यादा', less: '%n% कम', normal: 'सामान्य', ly: 'पिछला साल', saved: 'सेव हो गया', n3: 'टारगेट लाख में लिखें, सिर्फ़ नंबर।',
    est: 'पिछले साल की बिक्री आने तक टारगेट अंदाज़ा हैं।', clients: 'ग्राहक', gr: 'वापसी %n%', wait: 'लोड हो रहा है…' },
  bn: { title: 'বছরের বিক্রি', net: 'এ বছরের নেট বিক্রি', upto: '%d পর্যন্ত', tsofar: 'এখন পর্যন্ত টার্গেট', ach: 'পূরণ হয়েছে', rets: 'ফেরত', tyear: 'বছরের টার্গেট',
    land: 'এই গতিতে বছর শেষ হবে %a-তে, টার্গেট %t।', short: '%v কম।', over: '%v বেশি।', same: 'গত বছর এই দিনগুলোতে: %v।',
    months: 'মাস ধরে', coming: 'আগামী মাস', oft: 'টার্গেটের %n%', target: 'টার্গেট', netm: 'নেট বিক্রি', sale: 'বিক্রি', paid: 'পেমেন্ট',
    typed: 'আপনি লিখেছেন', auto_ly: 'গত বছর + %n%', auto_run: 'সাধারণ বিক্রি ও মরসুম থেকে', change: 'টার্গেট বদলান', lakh: 'টার্গেট ₹ লাখে', savew: 'সেভ করুন', autoBack: 'আবার অটো',
    appT: 'অ্যাপের নিজের টার্গেট: %v', cmp: 'বছর মেলান', back: 'ফিরুন', noData: 'এ বছরের বিক্রি এখনও আসেনি।', noMonth: 'এ মাসের বিক্রি এখনও আসেনি।',
    all: 'সব', below: 'টার্গেটের কম', high: 'বেশি ফেরত', nopay: 'পেমেন্ট নেই', q: 'ত্রৈমাসিক', year: 'বছর', run: 'এখনও চলছে।', nextF: 'সামনে কী', buy: 'দোকান কেনে %a – %b',
    onNow: 'কেনা এখন চলছে', season: 'মরসুম, সাধারণের চেয়ে', more: '%n% বেশি', less: '%n% কম', normal: 'স্বাভাবিক', ly: 'গত বছর', saved: 'সেভ হয়েছে', n3: 'টার্গেট লাখে লিখুন, শুধু সংখ্যা।',
    est: 'গত বছরের বিক্রি না আসা পর্যন্ত টার্গেট আন্দাজ।', clients: 'গ্রাহক', gr: 'ফেরত %n%', wait: 'লোড হচ্ছে…' },
};
const LG = ['en', 'hi', 'bn'];
const A = { y: null, d: null, busy: false, m: null, md: null, flt: 'all', cmp: false, edit: null, more: false, err: '' };
let lgi = 0;
const L = (k) => (W[LG[lgi]] || W.en)[k] || W.en[k] || k;
const M = (v) => (v == null || v === '' ? '–' : fmtMoney(Math.round(Number(v) || 0), { short: true }));
const fyName = (y) => `${String(y).slice(2)}-${String(y + 1).slice(2)}`;
const pct = (a, b) => (b > 0 ? Math.round((100 * a) / b) : null);
const tone = (p) => (p == null ? 'mu' : p >= 100 ? 'g' : p >= 75 ? 'a' : 'r');
const evN = (e) => [e.n, e.n_hi, e.n_bn][lgi] || e.n || '';
const mName = (m) => `${fmtMonth(m)} ${String(m).slice(0, 4)}`;

export const AN_CSS = `<style>
.an-yr{display:flex;gap:6px;background:var(--card);border:1px solid var(--edge-soft);border-radius:16px;padding:4px;margin:10px 0}
.an-yr button{flex:1;min-height:42px;border-radius:12px;font-weight:600;font-size:14px;color:var(--ink-2);background:transparent}
.an-yr button.on{background:var(--maroon,var(--maroon));color:var(--on-brand)}.an-yr button.no{opacity:.55}
.an-hero{border-radius:22px;padding:18px;background:linear-gradient(150deg,var(--maroon-2),var(--maroon-deep));color:var(--on-brand);margin:10px 0}
.an-hero small{opacity:.85;font-size:13px}.an-hero h3{font-size:26px;margin:2px 0 14px;color:var(--on-brand);font-variant-numeric:tabular-nums}
.an-3{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}.an-3 div{background:rgba(255,255,255,.12);border-radius:14px;padding:10px;min-width:0}
.an-3 b{display:block;font-size:17px;white-space:nowrap}.an-3 span{font-size:11.5px;opacity:.9}
.an-land{background:var(--ivory);border:1px solid var(--edge);border-radius:16px;padding:12px 14px;font-size:14px;margin:10px 0}.an-land b{color:var(--maroon,var(--maroon))}
.an-sec{margin:16px 2px 6px;font-size:13px;font-weight:700;color:var(--mute);display:flex;justify-content:space-between;align-items:center}
.an-link{min-height:44px;padding:0 14px;border-radius:12px;background:var(--card);border:1px solid var(--edge);color:var(--maroon,var(--maroon));font-weight:700;font-size:13.5px}
.an-mc{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:14px;margin:10px 0;cursor:pointer}.an-mc.cur{border-color:var(--maroon,var(--maroon));box-shadow:0 0 0 2px var(--maroon-soft)}
.an-top{display:flex;justify-content:space-between;align-items:baseline;gap:8px}.an-top b{font-size:17px}.an-top span{font-weight:700;font-size:14.5px;white-space:nowrap}
.an-fest{font-size:12.5px;color:var(--gold-ink);background:var(--tint);border-radius:12px;padding:3px 10px;display:inline-block;margin:6px 0 2px}
.an-pb{height:10px;border-radius:99px;background:var(--gold-soft);overflow:hidden;margin-top:8px}.an-pb i{display:block;height:100%;border-radius:99px}
.an-n{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:10px}.an-n.four{grid-template-columns:repeat(4,1fr)}
.an-n div{font-size:11.5px;color:var(--mute);min-width:0}.an-n b{display:block;font-size:14.5px;color:var(--ink);white-space:nowrap;font-variant-numeric:tabular-nums}
.an-n small{display:block;font-size:10.5px;color:var(--mute)}
.g{color:var(--green)}.r{color:var(--red)}.a{color:var(--amber)}.mu{color:var(--mute)}.an-pb i.g{background:var(--green)}.an-pb i.r{background:var(--red)}.an-pb i.a{background:var(--amber)}.an-pb i.mu{background:var(--edge)}
.an-n b.g{color:var(--green)}.an-n b.r{color:var(--red)}
.an-ed{margin-top:12px;padding-top:12px;border-top:1px solid var(--gold-tint);display:grid;gap:8px;cursor:default}.an-ed label{font-size:13px;font-weight:600}
.an-ed input{height:52px;border-radius:14px;border:1px solid var(--edge);padding:0 14px;font-size:20px;width:100%;background:var(--card)}
.an-ed .rw{display:flex;gap:8px}.an-ed .rw button{flex:1;min-height:48px;border-radius:14px;font-weight:700}
.an-ghost{background:var(--card);border:1px solid var(--edge);color:var(--ink-2)}.an-edit{margin-top:10px;min-height:44px;width:100%;border-radius:12px;background:var(--ivory);border:1px solid var(--edge);color:var(--maroon,var(--maroon));font-weight:700;font-size:13.5px}
.an-edit.sm{width:auto;background:transparent;border:0;padding:0 2px;margin-top:2px;font-weight:600;text-decoration:underline}
.an-hd{display:flex;align-items:center;gap:10px;margin:6px 0 10px}.an-hd button{min-width:44px;min-height:44px;border-radius:12px;background:var(--card);border:1px solid var(--edge);font-size:20px}.an-hd b{font-size:21px}
.an-st{display:grid;grid-template-columns:1fr 1fr;gap:8px}.an-st div{background:var(--card);border:1px solid var(--sand);border-radius:16px;padding:12px;min-width:0}
.an-st span{font-size:12px;color:var(--mute)}.an-st b{display:block;font-size:19px;margin-top:2px;white-space:nowrap;font-variant-numeric:tabular-nums}
.an-ch{display:flex;gap:8px;margin:12px 0 4px;flex-wrap:wrap}
.an-ch button{flex:none;min-height:44px;padding:0 14px;border-radius:99px;background:var(--card);border:1px solid var(--edge);font-size:13.5px;font-weight:600;color:var(--ink-2);white-space:nowrap}
.an-ch button.on{background:var(--maroon,var(--maroon));color:var(--on-brand);border-color:var(--maroon,var(--maroon))}
.an-cl{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:12px 14px;margin:10px 0}.an-cl>b{font-size:15px;display:block;overflow-wrap:anywhere}.an-cl>small{display:block;color:var(--mute);font-size:12.5px;margin-top:1px}
.an-tb{background:var(--card);border:1px solid var(--sand);border-radius:18px;padding:6px 14px;margin:10px 0}
.an-tb .rw{display:grid;grid-template-columns:1fr 1fr 1fr 1fr;gap:6px;padding:11px 0;border-top:1px solid var(--gold-tint);font-size:13.5px;align-items:center}
.an-tb .rw:first-child{border-top:0;color:var(--mute);font-size:12px}.an-tb .rw b{font-weight:600}.an-tb .rw span{text-align:right;white-space:nowrap;font-variant-numeric:tabular-nums}
.an-nx{background:var(--ivory);border:1px solid var(--edge);border-radius:16px;padding:12px 14px;margin:10px 0;font-size:14px}.an-nx b{color:var(--maroon,var(--maroon));display:block;font-size:15px}
.an-empty{padding:26px 12px;text-align:center;color:var(--mute)}
</style>`;

async function load(draw, y) {
  A.busy = true; A.err = '';
  try { A.d = await rpc('ruh_ba_annual', { p_y: y == null ? null : y }); A.y = A.d.fy; } catch (e) { A.err = String((e && e.message) || e); }
  A.busy = false; draw();
}
async function loadMonth(draw, m) {
  A.m = m; A.md = null; A.flt = 'all'; draw();
  try { const r = await rpc('ruh_ba_annual_month', { p_month: m }); if (A.m === m) A.md = r; } catch (e) { if (A.m === m) A.md = { ok: false, msg: String((e && e.message) || e) }; }
  draw();
}

const monthCard = (x, d) => {
  const p = pct(x.net, x.target * (x.when === 'now' ? x.part || 1 : 1)), t = x.when === 'next' ? 'mu' : tone(p), rp = x.sale > 0 ? Math.round((100 * x.ret) / x.sale) : null;
  const how = x.typed ? L('typed') : x.how === 'ly' ? L('auto_ly').replace('%n', fmtNum(d.growth)) : x.how === 'run' ? L('auto_run') : '';
  const ed = A.edit === x.m ? `<div class="an-ed" data-anform="${esc(x.m)}"><label for="an-in">${esc(L('lakh'))}</label>
      <input id="an-in" type="text" inputmode="decimal" autocomplete="off" data-anin value="${x.target ? esc(String(Math.round(x.target / 1000) / 100)) : ''}">
      ${x.auto != null ? `<small class="mu">${esc(L('appT').replace('%v', M(x.auto)))}</small>` : ''}
      <div class="rw"><button class="btn-main" data-ansave="${esc(x.m)}">${esc(L('savew'))}</button>${x.typed ? `<button class="an-ghost" data-anauto="${esc(x.m)}">${esc(L('autoBack'))}</button>` : ''}</div></div>`
    : d.can_set ? `<button class="an-edit ${x.when === 'past' ? 'sm' : ''}" data-anedit="${esc(x.m)}">${esc(L('change'))}</button>` : '';
  return `<section class="an-mc ${x.when === 'now' ? 'cur' : ''}" data-anm="${esc(x.m)}">
    <div class="an-top"><b>${esc(mName(x.m))}</b>${x.when === 'next' || p == null ? '' : `<span class="${t}">${esc(L('oft').replace('%n', fmtNum(p)))}</span>`}</div>
    ${(x.ev || []).length ? `<span class="an-fest">${x.ev.map((e) => esc(evN(e))).join(' · ')}</span>` : ''}
    <div class="an-pb"><i class="${t}" style="width:${x.when === 'next' ? 0 : Math.max(2, Math.min(100, p || 0))}%"></i></div>
    <div class="an-n"><div>${esc(L('target'))}<b>${M(x.target)}</b><small>${esc(how)}</small></div><div>${esc(L('netm'))}<b>${x.when === 'next' ? '–' : M(x.net)}</b>${x.ly != null ? `<small>${esc(L('ly'))} ${M(x.ly)}</small>` : ''}</div>
      <div>${esc(L('rets'))}<b class="${rp != null && rp > d.ret_target ? 'r' : ''}">${rp == null ? '–' : fmtNum(rp) + '%'}</b></div></div>${ed}</section>`;
};

function yearHtml() {
  const d = A.d, yr = d.year || {}, ms = d.months || [], p = pct(yr.net, yr.sofar), rp = yr.sale > 0 ? Math.round((100 * yr.ret) / yr.sale) : null;
  const seg = `<div class="an-yr">${(d.years || []).map((v) => `<button data-any="${v.fy}" class="${v.fy === d.fy ? 'on' : ''} ${v.has ? '' : 'no'}">${esc(fyName(v.fy))}</button>`).join('')}</div>`;
  if (!yr.has) return seg + `<p class="an-empty">${esc(L('noData'))}</p>` + nextHtml();
  const running = d.fy === d.this_fy;
  const hero = `<section class="an-hero"><small>${esc(L('net'))}${running && d.ref ? ' · ' + esc(L('upto').replace('%d', fmtDay(d.ref))) : ''}</small><h3>${M(yr.net)}</h3>
    <div class="an-3"><div><b>${M(running ? yr.sofar : yr.target)}</b><span>${esc(L(running ? 'tsofar' : 'tyear'))}</span></div><div><b>${p == null ? '–' : fmtNum(p) + '%'}</b><span>${esc(L('ach'))}</span></div>
      <div><b>${rp == null ? '–' : fmtNum(rp) + '%'}</b><span>${esc(L('rets'))}</span></div></div></section>`;
  const gap = yr.proj != null ? yr.proj - yr.target : null;
  const land = yr.proj != null ? `<p class="an-land">${esc(L('land')).replace('%a', `<b>${M(yr.proj)}</b>`).replace('%t', `<b>${M(yr.target)}</b>`)} ${esc(L(gap < 0 ? 'short' : 'over').replace('%v', M(Math.abs(gap))))}
    ${d.same ? '<br>' + esc(L('same').replace('%v', M(d.same.ly))) : ''}${ms.some((x) => x.how === 'run' && !x.typed) ? '<br><span class="mu">' + esc(L('est')) + '</span>' : ''}</p>` : '';
  const done = ms.filter((x) => x.when !== 'next').reverse(), next = ms.filter((x) => x.when === 'next');
  return seg + hero + land + `<div class="an-sec"><span>${esc(L('months'))}</span><button class="an-link" data-ancmp>${esc(L('cmp'))}</button></div>`
    + done.map((x) => monthCard(x, d)).join('')
    + (next.length ? `<div class="an-sec"><button class="an-link" data-anmore style="width:100%">${esc(L('coming'))} ${A.more ? '▴' : '▾'}</button></div>` + (A.more ? next.map((x) => monthCard(x, d)).join('') : '') : '');
}

function nextHtml() {
  const nx = (A.d && A.d.next) || []; if (!nx.length) return '';
  return `<div class="an-sec"><span>${esc(L('nextF'))}</span></div>` + nx.map((e) => `<div class="an-nx"><b>${esc(evN(e))} · ${esc(fmtDay(e.day))}</b>
    ${e.now ? `<span class="g">● ${esc(L('onNow'))}</span> · ` : ''}${esc(L('buy').replace('%a', fmtDay(e.from)).replace('%b', fmtDay(e.to)))}</div>`).join('');
}

function cmpHtml() {
  const d = A.d, ys = (d.years || []).map((v) => v.fy), qs = d.quarters || [], get = (fy, q) => qs.find((x) => x.fy === fy && x.q === q) || {};
  const QN = ['Apr–Jun', 'Jul–Sep', 'Oct–Dec', 'Jan–Mar'], cell = (c, prev) => (c.has ? `${M(c.net)}${prev && prev.has && prev.net > 0 ? (c.net >= prev.net ? ' <i class="g">▲</i>' : ' <i class="r">▼</i>') : ''}` : '–');
  const tot = (fy) => { const r = qs.filter((x) => x.fy === fy && x.has); return r.length ? { has: true, net: r.reduce((s, x) => s + x.net, 0) } : {}; };
  return `<div class="an-hd"><button data-anback aria-label="${esc(L('back'))}">←</button><b>${esc(L('cmp'))}</b></div>
    <div class="an-tb"><div class="rw"><b>${esc(L('netm'))}</b>${ys.map((y) => `<span>${esc(fyName(y))}</span>`).join('')}</div>
    ${[1, 2, 3, 4].map((q) => `<div class="rw"><b>${esc(L('q'))} ${q}<br><small class="mu">${QN[q - 1]}</small></b>${ys.map((y, i) => `<span>${cell(get(y, q), i ? get(ys[i - 1], q) : null)}</span>`).join('')}</div>`).join('')}
    <div class="rw"><b>${esc(L('year'))}</b>${ys.map((y, i) => `<span><b>${cell(tot(y), null)}</b></span>`).join('')}</div></div>
    ${d.fy === d.this_fy ? `<p class="an-land">${esc(L('run'))}${d.same ? ' ' + esc(L('same').replace('%v', M(d.same.ly))) : ''}</p>` : ''}` + nextHtml();
}

function monthHtml() {
  const md = A.md, head = `<div class="an-hd"><button data-anback aria-label="${esc(L('back'))}">←</button><b>${esc(mName(A.m))}</b></div>`;
  if (!md) return head + `<p class="an-empty">${esc(L('wait'))}</p>`;
  if (md.ok === false) return head + `<p class="an-empty bad">${esc(md.msg || '')}</p>`;
  const x = md.month || {}, p = pct(x.net, x.target), rp = x.sale > 0 ? Math.round((100 * x.ret) / x.sale) : null, rt = md.ret_target || 10;
  const sx = x.sx == null ? '' : x.sx >= 1.05 ? L('more').replace('%n', fmtNum(Math.round((x.sx - 1) * 100))) : x.sx <= 0.95 ? L('less').replace('%n', fmtNum(Math.round((1 - x.sx) * 100))) : L('normal');
  const tiles = `<div class="an-st"><div><span>${esc(L('target'))}</span><b>${M(x.target)}</b></div><div><span>${esc(L('netm'))}</span><b>${M(x.net)} ${p == null ? '' : `<small class="${tone(p)}">${fmtNum(p)}%</small>`}</b></div>
    <div><span>${esc(L('sale'))}</span><b>${M(x.sale)}</b></div><div><span>${esc(L('rets'))}</span><b class="${rp != null && rp > rt ? 'r' : ''}">${M(x.ret)}${rp == null ? '' : ' · ' + fmtNum(rp) + '%'}</b></div></div>
    <p class="an-land">${(x.ev || []).length ? `<b>${x.ev.map((e) => esc(evN(e))).join(' · ')}</b><br>` : ''}${esc(L('season'))}: ${esc(sx)}${x.ly != null ? ` · ${esc(L('ly'))} ${M(x.ly)}` : ''} · ${esc(L('paid'))} ${M(md.paid)}</p>`;
  const all = md.cust || [], isBelow = (c) => c.t > 0 && c.net < c.t, isHigh = (c) => c.sale > 0 && (100 * c.ret) / c.sale > rt, isNoPay = (c) => c.net > 0 && !(c.paid > 0);
  const F = { all: () => true, below: isBelow, high: isHigh, nopay: isNoPay }, list = all.filter(F[A.flt] || F.all);
  const chips = `<div class="an-ch">${['all', 'below', 'high', 'nopay'].map((k) => `<button data-anf="${k}" class="${A.flt === k ? 'on' : ''}">${esc(L(k))} ${fmtNum(all.filter(F[k]).length)}</button>`).join('')}</div>`;
  return head + tiles + chips + (list.length ? list.slice(0, 150).map((c) => { const gp = c.sale > 0 ? Math.round((100 * c.ret) / c.sale) : null;
    return `<section class="an-cl"><b>${esc(fmtName(c.p || ''))}</b><small>${[c.city, c.agent].filter(Boolean).map((v) => esc(fmtName(v))).join(' · ')}</small>
      <div class="an-n four"><div>${esc(L('target'))}<b>${M(c.t)}</b></div><div>${esc(L('netm'))}<b class="${isBelow(c) ? 'r' : c.t > 0 ? 'g' : ''}">${M(c.net)}</b></div>
      <div>${esc(L('rets'))}<b class="${gp != null && gp > rt ? 'r' : ''}">${gp == null ? '–' : fmtNum(gp) + '%'}</b></div><div>${esc(L('paid'))}<b class="${isNoPay(c) ? 'r' : ''}">${M(c.paid)}</b></div></div></section>`; }).join('')
    : `<p class="an-empty">${esc(L(all.length ? 'all' : 'noMonth'))} · 0</p>`);
}

/** the whole view as HTML (language index 0 en · 1 hi · 2 bn) */
export function annualHtml(lg) {
  lgi = lg || 0;
  if (A.err) return AN_CSS + `<p class="an-empty bad">${esc(A.err)}</p>`;
  if (!A.d) return AN_CSS + `<p class="an-empty" data-anwait>${esc(L('wait'))}</p>`;
  return AN_CSS + `<div data-annual>${A.m ? monthHtml() : A.cmp ? cmpHtml() : yearHtml()}</div>`;
}

/** wire the taps; call after every draw of the Plan › Year view */
export function wireAnnual(root, draw) {
  if (!root.querySelector('[data-annual],[data-anwait]')) return;
  if (!A.d && !A.busy && !A.err) { load(draw, A.y); return; }
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); }; });
  on('[data-any]', (b) => { A.more = false; A.edit = null; load(draw, Number(b.dataset.any)); });
  on('[data-anm]', (b) => { if (A.edit) return; loadMonth(draw, b.dataset.anm); scrollTo(0, 0); });
  on('[data-ancmp]', () => { A.cmp = true; draw(); scrollTo(0, 0); });
  on('[data-anmore]', () => { A.more = !A.more; draw(); });
  on('[data-anback]', () => { A.m = null; A.md = null; A.cmp = false; draw(); });
  on('[data-anf]', (b) => { A.flt = b.dataset.anf; draw(); });
  on('[data-anedit]', (b) => { A.edit = b.dataset.anedit; draw(); const i = root.querySelector('[data-anin]'); if (i) { i.focus(); i.select(); } });
  on('[data-anform]', () => {});
  const send = async (m, val, btn) => {
    try { const r = await save('ruh_ba_target_set', { p_month: m, p_value: val }, btn);
      if (r && r.ok === false) return toast(r.msg, true);
      toast(L('saved')); A.edit = null; await load(draw, A.y); } catch (e) { toast(String((e && e.message) || e), true); } };
  on('[data-ansave]', (b) => { const i = root.querySelector('[data-anin]'), v = String((i && i.value) || '').trim().replace(/,/g, '');
    if (!/^[0-9]+(\.[0-9]+)?$/.test(v) || !(Number(v) > 0)) return toast(L('n3'), true);
    send(b.dataset.ansave, String(Math.round(Number(v) * 100000)), b); });
  on('[data-anauto]', (b) => send(b.dataset.anauto, '', b));
}

/** after a fresh load of Business Analysis: read the year again next time it is opened */
export function annualReset() { A.d = null; A.md = null; A.err = ''; }
export const annualTitle = (lg) => (W[LG[lg || 0]] || W.en).title;
