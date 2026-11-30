// Sales (rulebook "Rulebook – Sales" + PRE-ORDER + COLLECTIONS; server build 30 Nov 2026 night, parallel run = TEST).
// Today (callbacks → retries → due clients, A first) · one tap Call opens the phone dialer, then one of 6 outcomes + chips
// (chips make follow-up tasks) · Clients (grade from 12 months of sales, dues over 90 days, hold chip) · Tasks · Team.
// Nothing is sent to a customer by the app: Call and WhatsApp only open the phone's own apps for the person to use.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, listCard, dots, howTo } from '../../shared/clean.js';
import { navHtml } from '../../shared/dash.js';
import { setTitle } from '../../shared/title.js';
import { fmtDate, fmtNum, fmtMoney, fmtName } from '../../shared/format.js';
import { toast } from '../../shared/ui.js';
import { esc, LS } from '../../shared/core.js';

const W = {
  en: { title: 'Sales', today: 'Today', clients: 'Clients', tasks: 'Tasks', team: 'Team', call: 'Call', wa: 'WhatsApp', callback: 'Call back',
    retry: 'Try again', due: 'Due', what: 'What happened?', Talked: 'Talked', 'No answer': 'No answer', Busy: 'Busy', 'Switched off': 'Switched off',
    'Call later': 'Call later', 'Wrong number': 'Wrong number', 'Wants photos': 'Wants photos', 'Wants rates': 'Wants rates', 'Check stock': 'Check stock',
    'Will order': 'Will order', Complaint: 'Complaint', save: 'Save', date: 'Date', done: 'Calls today', none: 'Nothing here', back: 'Back', search: 'Search',
    o90: 'Over 90 days', hold: 'On hold', s12: '12 months', lastOrder: 'Last order', lastTalk: 'Last talk', bills: 'Bills', calls: 'Calls', noPhone: 'No phone',
    tried: 'Tried', talked: 'Talked', real: 'Real talks', connect: 'Connect', p_today: 'Today', p_week: '7 days', p_month: '30 days', test: 'TEST', tg: 'Targets', perDay: 'Calls a day', month: 'Month target', sold: 'Sold this month', set: 'Set', agent: 'Agent', bis: 'Back in stock', bought: 'bought before', share: 'Share on WhatsApp', sent: 'Sent', ordered: 'Ordered', rate: 'Rate',
    h1: 'Tap Call. After the call, tap what happened.', 'Send photos': 'Send photos', 'Send rates': 'Send rates', 'Follow up order': 'Follow up order', 'Solve complaint': 'Solve complaint' },
  hi: { title: 'सेल्स', today: 'आज', clients: 'क्लाइंट', tasks: 'काम', team: 'टीम', call: 'कॉल', wa: 'व्हाट्सऐप', callback: 'वापस कॉल',
    retry: 'फिर कोशिश', due: 'बाकी', what: 'क्या हुआ?', Talked: 'बात हुई', 'No answer': 'नहीं उठाया', Busy: 'बिज़ी', 'Switched off': 'बंद',
    'Call later': 'बाद में', 'Wrong number': 'गलत नंबर', 'Wants photos': 'फोटो चाहिए', 'Wants rates': 'रेट चाहिए', 'Check stock': 'स्टॉक देखें',
    'Will order': 'ऑर्डर देगा', Complaint: 'शिकायत', save: 'सेव', date: 'तारीख', done: 'आज की कॉल', none: 'कुछ नहीं', back: 'वापस', search: 'खोजें',
    o90: '90 दिन से ऊपर', hold: 'रुका है', s12: '12 महीने', lastOrder: 'आख़िरी ऑर्डर', lastTalk: 'आख़िरी बात', bills: 'बिल', calls: 'कॉल', noPhone: 'फ़ोन नहीं',
    tried: 'कोशिश', talked: 'बात', real: 'असली बात', connect: 'जुड़े', p_today: 'आज', p_week: '7 दिन', p_month: '30 दिन', test: 'TEST', tg: 'लक्ष्य', perDay: 'रोज़ कॉल', month: 'महीने का लक्ष्य', sold: 'इस महीने बिका', set: 'बदलें', agent: 'एजेंट', bis: 'फिर स्टॉक में', bought: 'पहले खरीदा', share: 'व्हाट्सऐप पर भेजें', sent: 'भेजा', ordered: 'ऑर्डर आया', rate: 'रेट',
    h1: 'कॉल दबाएँ। कॉल के बाद बताएँ क्या हुआ।', 'Send photos': 'फोटो भेजें', 'Send rates': 'रेट भेजें', 'Follow up order': 'ऑर्डर पूछें', 'Solve complaint': 'शिकायत सुलझाएँ' },
  bn: { title: 'সেলস', today: 'আজ', clients: 'ক্লায়েন্ট', tasks: 'কাজ', team: 'টিম', call: 'কল', wa: 'হোয়াটসঅ্যাপ', callback: 'আবার কল',
    retry: 'আবার চেষ্টা', due: 'বাকি', what: 'কী হল?', Talked: 'কথা হয়েছে', 'No answer': 'ধরেনি', Busy: 'ব্যস্ত', 'Switched off': 'বন্ধ',
    'Call later': 'পরে', 'Wrong number': 'ভুল নম্বর', 'Wants photos': 'ছবি চায়', 'Wants rates': 'রেট চায়', 'Check stock': 'স্টক দেখুন',
    'Will order': 'অর্ডার দেবে', Complaint: 'অভিযোগ', save: 'সেভ', date: 'তারিখ', done: 'আজকের কল', none: 'কিছু নেই', back: 'ফিরে যান', search: 'খুঁজুন',
    o90: '৯০ দিনের বেশি', hold: 'আটকে', s12: '১২ মাস', lastOrder: 'শেষ অর্ডার', lastTalk: 'শেষ কথা', bills: 'বিল', calls: 'কল', noPhone: 'ফোন নেই',
    tried: 'চেষ্টা', talked: 'কথা', real: 'আসল কথা', connect: 'সংযোগ', p_today: 'আজ', p_week: '৭ দিন', p_month: '৩০ দিন', test: 'TEST', tg: 'লক্ষ্য', perDay: 'দিনে কল', month: 'মাসের লক্ষ্য', sold: 'এই মাসে বিক্রি', set: 'বদলান', agent: 'এজেন্ট', bis: 'আবার স্টকে', bought: 'আগে কিনেছে', share: 'হোয়াটসঅ্যাপে পাঠান', sent: 'পাঠানো', ordered: 'অর্ডার এসেছে', rate: 'রেট',
    h1: 'কল চাপুন। কলের পরে কী হল চাপুন।', 'Send photos': 'ছবি পাঠান', 'Send rates': 'রেট পাঠান', 'Follow up order': 'অর্ডারের খোঁজ', 'Solve complaint': 'অভিযোগ মেটান' },
};
const L = pick(W);
const OUT = ['Talked', 'No answer', 'Busy', 'Switched off', 'Call later', 'Wrong number'];
const CHIPS = ['Wants photos', 'Wants rates', 'Check stock', 'Will order', 'Complaint'];
const M = (v) => fmtMoney(v, { short: true });
const tel = (p) => (p ? `tel:+91${p}` : '');
const waLink = (p, name) => (p ? `https://wa.me/91${p}?text=${encodeURIComponent(`Namaste ${name}, Ruh (Shree Balaji) here.`)}` : '');

export function openSales(root, goHome, me) {
  const S = { d: LS.json('ruh.sales'), clients: LS.json('ruh.sales.clients'), tab: 'today', log: null, chips: [], q: '', open: '', card: null, team: null, tg: null, setU: '' };
  const D = () => S.d || { me: {}, list: [], tasks: [] };
  const why = (x) => (x.why === 'callback' ? statusChip(L('callback'), 'amber') : x.why === 'retry' ? statusChip(`${L('retry')} ${x.tries}/3`, 'amber') : '');
  const callBtns = (x) => x.phone ? `<a class="btn btn-main" href="${esc(tel(x.phone))}" data-dial="${esc(x.id)}">${esc(L('call'))}</a>` : statusChip(L('noPhone'), 'red');
  const logHtml = () => {
    const x = [...D().list, ...(S.clients || [])].find((c) => c.id === S.log) || {};
    return `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(fmtName(x.n || ''))}</h3><b>${esc(L('what'))}</b>
      <div class="row2">${OUT.map((o) => `<button class="big${S.out === o ? ' btn-main' : ''}" data-out="${esc(o)}">${esc(L(o))}</button>`).join('')}</div>
      ${S.out === 'Call later' ? `<label>${esc(L('date'))}<input id="cb" type="date" value="${esc(D().today || '')}"></label>` : ''}
      ${S.out === 'Talked' ? `<div class="rp-row">${CHIPS.map((c) => `<button class="chip${S.chips.includes(c) ? ' on' : ''}" data-chip="${esc(c)}">${esc(L(c))}</button>`).join('')}</div>` : ''}
      ${x.phone ? `<a class="btn" target="_blank" rel="noopener" href="${esc(waLink(x.phone, fmtName(x.n || '')))}">${esc(L('wa'))}</a>` : ''}
      ${S.out ? `<button class="btn-main big" data-lsave>${esc(L('save'))}</button>` : ''}</section>`;
  };
  const todayHtml = () => `<div class="stats"><div class="stat"><span>${esc(L('done'))}</span><b>${fmtNum(D().calls_today || 0)} / ${fmtNum(D().target || 10)}</b></div>
      <div class="stat"><span>${esc(L('due'))}</span><b>${fmtNum(D().list.length)}</b></div></div>
    ${D().list.map((x) => listCard({ title: `<b>${esc(fmtName(x.n))}</b>`, status: why(x) + statusChip(x.grade),
      sub: dots(esc(fmtName(x.city || '')), x.agent ? `${esc(L('agent'))} ${esc(fmtName(x.agent))}` : '', x.s12 ? M(x.s12) : '', x.last_order ? `${esc(L('lastOrder'))} ${esc(fmtDate(x.last_order))}` : ''), main: callBtns(x) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`}
    ${howTo(esc(L('h1')))}`;
  const clientsHtml = () => {
    if (S.open) { const c = (S.clients || []).find((x) => x.id === S.open) || {}; const k = S.card;
      return `<button data-back>← ${esc(L('back'))}</button><section class="card"><h3>${esc(fmtName(c.n || ''))} ${statusChip(c.grade || '')}${c.hold ? statusChip(L('hold'), 'amber') : ''}</h3>
        <div class="muted">${esc(dots(fmtName(c.city || ''), c.agent ? `${L('agent')} ${fmtName(c.agent)}` : '', c.phone || ''))}</div>
        <div class="stats"><div class="stat"><span>${esc(L('s12'))}</span><b>${M(c.s12)}</b></div>${c.o90 ? `<div class="stat"><span>${esc(L('o90'))}</span><b class="bad">${M(c.o90)}</b></div>` : ''}</div>
        <div class="rp-row">${callBtns(c)}</div></section>
        ${k ? `<section class="card"><h3>${esc(L('calls'))}</h3>${k.calls.map((x) => `<div class="ag-todo">${esc(dots(fmtDate(String(x.at).slice(0, 10)), x.by, L(x.outcome) || x.outcome, (x.chips || []).map((h) => L(h)).join(', '), x.summary || ''))}${x.test ? ' ' + statusChip(L('test'), 'amber') : ''}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>
        <section class="card"><h3>${esc(L('bills'))}</h3>${k.bills.map((b) => `<div class="ag-todo">${esc(dots(fmtDate(b.date), b.bill))} · ${M(b.amount)} · ${fmtNum(b.qty)}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>` : ''}`; }
    const q = S.q.trim().toLowerCase();
    return `<input id="sq" type="search" placeholder="${esc(L('search'))}" value="${esc(S.q)}">${(S.clients || []).filter((c) => !q || `${c.n} ${c.city || ''} ${c.phone || ''}`.toLowerCase().includes(q)).slice(0, 60)
      .map((c) => listCard({ title: `<button class="lc-t" data-open="${esc(c.id)}">${esc(fmtName(c.n))}</button>`, status: statusChip(c.grade) + (c.hold ? statusChip(L('hold'), 'amber') : ''),
        sub: dots(esc(fmtName(c.city || '')), c.agent ? `${esc(L('agent'))} ${esc(fmtName(c.agent))}` : '', c.s12 ? M(c.s12) : '', c.o90 ? `<span class="bad">${esc(L('o90'))} ${M(c.o90)}</span>` : '', c.due ? `${esc(L('due'))} ${esc(fmtDate(c.due))}` : '') })).join('')}`;
  };
  const tasksHtml = () => D().tasks.map((t) => listCard({ title: `<b>${esc(L(t.title) || t.title)}</b>`, status: statusChip(L('test'), 'amber'),
    sub: dots(esc(fmtName(t.client || '')), esc(fmtDate(t.due))) })).join('') || `<div class="card muted">${esc(L('none'))}</div>`;
  const tgHtml = () => `<section class="card"><h3>${esc(L('tg'))}</h3>${(S.tg || []).map((r) => S.setU === r.u
      ? `<div class="ag-todo"><b>${esc(fmtName(r.name))}</b><div class="row2"><label>${esc(L('perDay'))}<input id="tgd" type="number" inputmode="numeric" min="1" max="200" value="${esc(String(r.day || ''))}"></label>
         <label>${esc(L('month'))}<input id="tgm" type="number" inputmode="numeric" min="0" value="${esc(r.month == null ? '' : String(r.month))}"></label></div>
         <button class="btn-main" data-tgsave="${esc(r.u)}">${esc(L('save'))}</button> <button data-tgx>${esc(L('back'))}</button></div>`
      : `<div class="ag-todo"><b>${esc(fmtName(r.name))}</b> · ${esc(L('perDay'))} ${fmtNum(r.calls)} / ${fmtNum(r.day)} · ${esc(L('sold'))} ${M(r.sold)}${r.month ? ` / ${M(r.month)}` : ''}${D().me.super ? ` <button data-tgset="${esc(r.u)}">${esc(L('set'))}</button>` : ''}</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`;
  const teamHtml = () => { const rows = S.team || [];
    return tgHtml() + ['today', 'week', 'month'].map((p) => `<section class="card"><h3>${esc(L('p_' + p))}</h3>${rows.filter((r) => r.p === p).map((r) =>
      `<div class="ag-todo"><b>${esc(fmtName(r.u))}</b> · ${esc(L('tried'))} ${fmtNum(r.tried)} · ${esc(L('talked'))} ${fmtNum(r.talked)} · ${esc(L('real'))} ${fmtNum(r.real)} · ${esc(L('connect'))} ${fmtNum(r.connect)}%</div>`).join('') || `<p class="muted">${esc(L('none'))}</p>`}</section>`).join(''); };

  const bisHtml = () => (S.nudges || []).map((x) => `<section class="card"><h3>${esc(L('bis'))} · ${esc(x.d)}</h3><div class="muted">${esc(dots(fmtNum(x.qty) + ' pcs', x.rate ? L('rate') + ' ' + M(x.rate) : '', fmtDate(x.since)))}</div>
    ${(x.clients || []).map((c) => { const text = `Namaste ${fmtName(c.n)}, Ruh D.No ${x.d} is back in stock${x.rate ? ` at ${fmtMoney(x.rate)}` : ''}. Photo: ${x.photo ? 'https://lh3.googleusercontent.com/d/' + x.photo + '=w1200' : ''} – Ruh (Shree Balaji)`;
      return listCard({ title: `<b>${esc(fmtName(c.n))}</b>`, status: (c.ordered ? statusChip(L('ordered'), 'green') : c.sent ? statusChip(L('sent'), 'amber') : ''),
        sub: dots(`${fmtNum(c.pcs)} pcs ${esc(L('bought'))}`, M(c.amt)),
        main: c.phone ? `<a class="btn btn-main" target="_blank" rel="noopener" data-nsent="${esc(x.d)}|${esc(c.id)}" href="https://wa.me/91${esc(c.phone)}?text=${encodeURIComponent(text)}">${esc(L('share'))}</a>` : statusChip(L('noPhone'), 'red') }); }).join('')}</section>`).join('')
    || `<div class="card muted">${esc(L('none'))}</div>`;
  const draw = () => {
    const d = D();
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'slh' }) +
      navHtml([{ key: 'today', name: L('today'), ic: 'clock', n: d.list.length }, { key: 'clients', name: L('clients'), ic: 'users' }, { key: 'tasks', name: L('tasks'), ic: 'check', n: d.tasks.length },
        { key: 'bis', name: L('bis'), ic: 'box', n: (S.nudges || []).length }, d.me.all ? { key: 'team', name: L('team'), ic: 'chart' } : null].filter(Boolean), S.tab) +
      `<main class="rh-enter ag" style="padding:12px;max-width:860px;margin:0 auto;display:grid;gap:var(--gap)">${!S.d ? '<div class="card muted">…</div>'
        : S.log ? logHtml() : S.tab === 'clients' ? clientsHtml() : S.tab === 'tasks' ? tasksHtml() : S.tab === 'team' ? teamHtml() : S.tab === 'bis' ? bisHtml() : todayHtml()}</main>`;
    setTitle('Sales', S.log ? 'Call' : S.tab);
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = (e) => { f(e.currentTarget, e); });
    on('#slh', () => goHome());
    on('[data-tab]', async (b) => { S.tab = b.dataset.tab; S.log = null; S.open = ''; draw();
      if (S.tab === 'team') { try { [S.team, S.tg] = await Promise.all([rpc('ruh_sales_team'), rpc('ruh_sales_targets')]); } catch { } draw(); } });
    on('[data-dial]', (b) => { S.log = b.dataset.dial; S.out = ''; S.chips = []; setTimeout(draw, 300); });   // the dialer opens; when the person comes back the outcome buttons are waiting
    on('[data-out]', (b) => { S.out = b.dataset.out; draw(); });
    on('[data-chip]', (b) => { const c = b.dataset.chip; S.chips = S.chips.includes(c) ? S.chips.filter((x) => x !== c) : [...S.chips, c]; draw(); });
    on('[data-back]', () => { if (S.log) S.log = null; else S.open = ''; draw(); });
    on('[data-lsave]', async (b) => {
      const cb = root.querySelector('#cb');
      const r = await save('ruh_sales_call', { p: { client: S.log, outcome: S.out, cb: cb ? cb.value : '', chips: S.out === 'Talked' ? S.chips : [] } }, b);
      if (r && r.ok) { toast(r.msg); S.log = null; await load(); } else toast((r && r.msg) || 'Error', true);
    });
    on('[data-nsent]', (b) => { const [d, client] = b.dataset.nsent.split('|'); save('ruh_sales_nudge_sent', { p: { d, client } }).then(() => rpc('ruh_sales_nudges')).then((n) => { S.nudges = n; draw(); }).catch(() => {}); });
    on('[data-tgset]', (b) => { S.setU = b.dataset.tgset; draw(); });
    on('[data-tgx]', () => { S.setU = ''; draw(); });
    on('[data-tgsave]', async (b) => {
      const r = await save('ruh_sales_target_set', { p: { u: b.dataset.tgsave, day: root.querySelector('#tgd').value, month: root.querySelector('#tgm').value } }, b);
      if (r && r.ok) { toast(r.msg); S.setU = ''; try { S.tg = await rpc('ruh_sales_targets'); } catch { } draw(); } else toast((r && r.msg) || 'Error', true);
    });
    on('[data-open]', async (b) => { S.open = b.dataset.open; S.card = null; draw(); try { S.card = await rpc('ruh_sales_client', { p_id: S.open }); } catch { } draw(); });
    const sq = root.querySelector('#sq');
    if (sq) sq.oninput = () => { S.q = sq.value; draw(); const n = root.querySelector('#sq'); n.focus(); try { n.setSelectionRange(n.value.length, n.value.length); } catch { } };
  };
  const typing = () => document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName);
  const load = async () => { try { S.d = await rpc('ruh_sales_home'); LS.put('ruh.sales', S.d); } catch { } if (!typing() && !S.log && !S.setU) draw(); };
  draw(); load();
  rpc('ruh_sales_nudges').then((n) => { S.nudges = n; if (!typing() && !S.log) draw(); }).catch(() => {});
  rpc('ruh_sales_clients').then((c) => { S.clients = c; LS.put('ruh.sales.clients', c); if (S.tab === 'clients' && !typing()) draw(); }).catch(() => {});
  const timer = setInterval(() => { if (!root.querySelector('#slh')) return clearInterval(timer); if (!S.log) load(); }, 30000);
}
