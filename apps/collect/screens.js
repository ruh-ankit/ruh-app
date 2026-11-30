// Collections (Ankit 30 Nov 2026 19:42). Goal: dues over 90 days from ₹2.58 Cr to ₹1.5 Cr by 31 Jan 2027.
// Owner / Accounts / Sales: "Cash to collect" card, the collection list (amount × age, top 20 pinned), one party →
// bill-wise dues, follow-ups (call / visit / WhatsApp / promise), dues PDF and a ready WhatsApp reminder (the person sends it).
// Holds are SHOWN only; nothing is blocked until Ankit switches them on. Over 365 days: "Decision needed" for Ankit.
import { rpc } from '../../shared/auth.js';
import { save } from '../../shared/save.js';
import { pick } from '../../shared/words.js';
import { topBar, wireMenus, statusChip, dots } from '../../shared/clean.js';
import { setTitle } from '../../shared/title.js';
import { fmtMoney, fmtDate, fmtNum, fmtName } from '../../shared/format.js';
import { printPaper } from '../../shared/ui.js';
import { useLook, head, row, empty, skel, nums } from '../../shared/list_look.js';

const W = {
  en: { title: 'Collections', card: 'Cash to collect', total: 'Total due', o90: 'Over 90 days', o180: 'Over 180', week: 'Collected this week',
    target: 'Target today', goal: 'Goal 31 Jan', top: 'Top 20', all: 'All parties', decide: 'Decision needed', days: 'days', oldest: 'Oldest',
    paid: 'Last paid', never: 'Never', hold: 'On hold', limit: 'Over limit', notLive: 'Holds not live yet', back: 'Back', bills: 'Bills due',
    follow: 'Follow-ups', call: 'Call', visit: 'Visit', wa: 'WhatsApp', promise: 'Promise', date: 'Date', amount: '₹', save: 'Save',
    remind: 'WhatsApp reminder', pdf: 'Dues PDF', broken: 'Promise broken', next: 'Next step', none: 'Nothing here',
    fn: 'Final notice', settle: 'Settle', legal: 'Legal', wo: 'Write-off proposal', asOn: 'As on', agent: 'Agent', salesman: 'Salesman' },
  hi: { title: 'वसूली', card: 'वसूलना है', total: 'कुल बाकी', o90: '90 दिन से ऊपर', o180: '180 से ऊपर', week: 'इस हफ़्ते आया',
    target: 'आज का लक्ष्य', goal: '31 जन लक्ष्य', top: 'टॉप 20', all: 'सभी पार्टियाँ', decide: 'फ़ैसला चाहिए', days: 'दिन', oldest: 'सबसे पुराना',
    paid: 'आख़िरी भुगतान', never: 'कभी नहीं', hold: 'रुका है', limit: 'लिमिट से ऊपर', notLive: 'रोक अभी चालू नहीं', back: 'वापस', bills: 'बाकी बिल',
    follow: 'फ़ॉलो-अप', call: 'फ़ोन', visit: 'मिलने गए', wa: 'व्हाट्सऐप', promise: 'वादा', date: 'तारीख', amount: '₹', save: 'सेव',
    remind: 'व्हाट्सऐप याद', pdf: 'बाकी PDF', broken: 'वादा टूटा', next: 'अगला कदम', none: 'कुछ नहीं',
    fn: 'आख़िरी नोटिस', settle: 'समझौता', legal: 'कानूनी', wo: 'छोड़ने का प्रस्ताव', asOn: 'तक', agent: 'एजेंट', salesman: 'सेल्समैन' },
  bn: { title: 'আদায়', card: 'আদায় বাকি', total: 'মোট বাকি', o90: '৯০ দিনের বেশি', o180: '১৮০-র বেশি', week: 'এই সপ্তাহে এসেছে',
    target: 'আজকের লক্ষ্য', goal: '৩১ জানু লক্ষ্য', top: 'টপ ২০', all: 'সব পার্টি', decide: 'সিদ্ধান্ত দরকার', days: 'দিন', oldest: 'সবচেয়ে পুরনো',
    paid: 'শেষ পেমেন্ট', never: 'কখনও না', hold: 'আটকে', limit: 'লিমিটের বেশি', notLive: 'আটকানো এখনও চালু নয়', back: 'ফিরে যান', bills: 'বাকি বিল',
    follow: 'ফলো-আপ', call: 'ফোন', visit: 'দেখা', wa: 'হোয়াটসঅ্যাপ', promise: 'কথা দিয়েছে', date: 'তারিখ', amount: '₹', save: 'সেভ',
    remind: 'হোয়াটসঅ্যাপ মনে করান', pdf: 'বাকি PDF', broken: 'কথা রাখেনি', next: 'পরের কাজ', none: 'কিছু নেই',
    fn: 'শেষ নোটিস', settle: 'মীমাংসা', legal: 'আইনি', wo: 'ছেড়ে দেওয়ার প্রস্তাব', asOn: 'পর্যন্ত', agent: 'এজেন্ট', salesman: 'সেলসম্যান' },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const LS = { get: (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };
const money = (v) => fmtMoney(v, { short: true });
const KIND = { Call: 'call', Visit: 'visit', WhatsApp: 'wa', Promise: 'promise' };

export function openCollections(root, goHome, me) {
  const S = { card: LS.get('ruh.col.card'), list: LS.get('ruh.col.list'), rem: null, open: '', party: null, all: false, kind: 'Call' };
  // look (Ruh Look Spec 1 Dec, L7): summary cards, one list row per party (name + one grey line + chip + amount), detail on tap
  const cardHtml = (c) => !c ? '' : `<div class="stats ag-cards"><div class="stat"><span>${esc(L('total'))}</span><b>${money(c.total)}</b></div>
      <div class="stat"><span>${esc(L('o90'))}</span><b class="${c.over90 > c.target_today ? 'bad' : ''}">${money(c.over90)}</b></div>
      <div class="stat"><span>${esc(L('o180'))}</span><b>${money(c.over180)}</b></div>
      <div class="stat"><span>${esc(L('week'))}</span><b>${money(c.collected_week)}</b></div></div>
    <div class="sl-sub">${esc(dots(`${L('target')} ${money(c.target_today)}`, `${L('goal')} ${money(c.goal)}`))}</div>`;
  const chip = (r) => (r.broken_promise ? statusChip(L('broken'), 'red') : r.hold ? statusChip(L(r.hold === 'On hold' ? 'hold' : 'limit'), 'amber') : '');
  const one = (r) => row({ open: `data-p="${esc(r.party_key)}"`, name: esc(fmtName(r.party)), chip: chip(r), amt: money(r.total),
    sub: dots(r.over90 ? `<span class="bad">${esc(L('o90'))} ${money(r.over90)}</span>` : '', `${fmtNum(r.oldest_days)} ${esc(L('days'))}`,
      `${esc(L('paid'))} ${r.last_paid ? esc(fmtDate(r.last_paid)) : esc(L('never'))}`,
      r.hold && r.broken_promise ? `<span class="amber">${esc(L(r.hold === 'On hold' ? 'hold' : 'limit'))}</span>` : '') });
  const listHtml = () => {
    if (!S.list) return head({ title: esc(L('title')) }) + skel(5);
    const rows = S.list.rows || [];
    const shown = S.all ? rows : rows.slice(0, 20);
    const old = rows.filter((r) => r.over365 > 0);
    return head({ title: esc(L('title')), note: S.card ? `${esc(L('asOn'))} ${esc(fmtDate(S.card.as_on))}` : '', extra: S.list.holds_live !== 'ON' ? statusChip(L('notLive'), 'amber') : '' })
      + cardHtml(S.card)
      + `<div class="sl-sec"><span>${esc(S.all ? L('all') : L('top'))} · ${fmtNum(rows.length)}</span>${!S.all && rows.length > 20 ? `<button data-all>${esc(L('all'))}</button>` : ''}</div>`
      + (shown.length ? `<div class="sl-list">${shown.map(one).join('')}</div>` : empty(L('none')))
      + (old.length ? `<details class="card sl-card"><summary class="sl-sec" style="margin:0;cursor:pointer"><span><b style="color:var(--ink)">${esc(L('decide'))}</b></span>${statusChip(fmtNum(old.length), 'red')}</summary>${old.map((r) =>
        `<div class="sl-li" style="display:grid;gap:8px"><span>${esc(fmtName(r.party))} <small>${esc(dots(money(r.over365), `${fmtNum(r.oldest_days)} ${L('days')}`))}</small></span>
         <div class="sl-chips">${['fn', 'settle', 'legal', 'wo'].map((k) => `<button class="chip" data-dec="${esc(r.party_key)}" data-ch="${esc(W.en[k])}">${esc(L(k))}</button>`).join('')}</div></div>`).join('')}</details>` : '');
  };
  const partyHtml = () => {
    const r = ((S.list && S.list.rows) || []).find((x) => x.party_key === S.open) || {};
    const p = S.party;
    const rem = (S.rem || []).find((x) => x.party_key === S.open);
    return head({ back: 'data-back', backText: L('back'), title: esc(fmtName(r.party || '')), extra: chip(r) })
      + `<section class="sl-card"><div class="sl-sub">${esc(dots(fmtName(r.city || ''), r.agent ? `${L('agent')} ${r.agent}` : '', r.salesman ? `${L('salesman')} ${r.salesman}` : '', r.grade || '', r.next_step ? `${L('next')}: ${r.next_step}` : ''))}</div>
        ${nums([{ label: L('total'), v: money(r.total) }, r.over90 ? { label: L('o90'), v: money(r.over90), bad: true } : null, { label: L('oldest'), v: `${fmtNum(r.oldest_days)}<small>${esc(L('days'))}</small>` },
          { label: L('paid'), v: r.last_paid ? `${money(r.last_paid_amt)}<small>${esc(fmtDate(r.last_paid))}</small>` : esc(L('never')) }])}
        <div class="sl-acts"><button class="sl-soft" data-pdf>${esc(L('pdf'))}</button>
        ${rem ? `<a class="sl-soft" target="_blank" rel="noopener" href="https://wa.me/${esc(String(rem.phone || '').replace(/\D/g, '').replace(/^(\d{10})$/, '91$1'))}?text=${encodeURIComponent(rem.text)}">${esc(L('remind'))} · ${fmtNum(rem.step)}+</a>` : ''}</div></section>
      ${!p ? skel(2) : `<section class="sl-card"><h3><span>${esc(L('bills'))}</span><small>${fmtNum(p.bills.length)}</small></h3><div class="tbl"><table class="ag-led sl-tbl"><tbody>${p.bills.map((b) =>
        `<tr><td class="m">${esc(fmtDate(b.date))}</td><td>${esc(b.bill)}</td><td class="n">${fmtMoney(b.amount)}</td><td class="n ${b.days > 90 ? 'bad' : 'm'}">${fmtNum(b.days)} ${esc(L('days'))}</td></tr>`).join('')}</tbody></table></div></section>
      <section class="sl-card"><h3><span>${esc(L('follow'))}</span></h3>
        <div class="sl-chips">${['call', 'visit', 'wa', 'promise'].map((k) => `<button class="chip${S.kind === W.en[k] ? ' on' : ''}" data-k="${esc(W.en[k])}">${esc(L(k))}</button>`).join('')}</div>
        ${S.kind === 'Promise' ? `<div class="sl-form"><label>${esc(L('date'))}<input type="date" id="cd"></label><label>${esc(L('amount'))}<input type="number" inputmode="numeric" id="ca"></label></div>` : ''}
        <div class="sl-acts" style="justify-content:flex-end"><button class="btn-main" data-fsave>${esc(L('save'))}</button></div>
        ${p.followups.map((f) => `<div class="sl-li"><span>${esc(L(KIND[f.kind] || '') || f.kind)}${f.promise_amount ? ` · ${fmtMoney(f.promise_amount)} · ${esc(fmtDate(f.promise_date))}` : ''} <small>${esc(f.by_username || '')}</small></span><span class="n">${esc(fmtDate(String(f.at).slice(0, 10)))}</span></div>`).join('')}</section>`}`;
  };
  const draw = () => {
    useLook();
    root.innerHTML = topBar({ title: L('title'), me: me && me.name, homeId: 'colh' }) +
      `<main class="rh-enter ag sl">${S.open ? partyHtml() : listHtml()}</main>`;
    setTitle('Collections', S.open ? 'Party' : 'List');
    wireMenus(root, draw);
    const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => b.onclick = f);
    on('#colh', () => goHome());
    on('[data-all]', () => { S.all = true; draw(); });
    on('[data-p]', async (e) => { e.stopPropagation(); S.open = e.currentTarget.dataset.p; S.party = null; draw();
      const [p, rem] = await Promise.all([rpc('ruh_collect_party', { p_party: S.open }), S.rem ? S.rem : rpc('ruh_collect_reminders')]); S.party = p; S.rem = rem; draw(); });
    on('[data-back]', () => { S.open = ''; draw(); });
    on('[data-k]', (e) => { S.kind = e.currentTarget.dataset.k; draw(); });
    on('[data-fsave]', async (e) => {
      const d = root.querySelector('#cd'), a = root.querySelector('#ca');
      const r = await save('ruh_collect_followup', { p: { party: S.open, kind: S.kind, date: d ? d.value : '', amount: a ? a.value : '' } }, e.currentTarget);
      if (r && r.ok) { S.party = await rpc('ruh_collect_party', { p_party: S.open }); draw(); } else alertLine(r);
    });
    on('[data-dec]', async (e) => { await save('ruh_collect_decide', { p: { party: e.currentTarget.dataset.dec, choice: e.currentTarget.dataset.ch } }, e.currentTarget); e.currentTarget.classList.add('btn-main'); });
    on('[data-pdf]', () => {
      const r = ((S.list && S.list.rows) || []).find((x) => x.party_key === S.open) || {};
      printPaper(`${L('bills')} · ${fmtName(r.party || '')}`, `<table class="ag-led"><tbody>${(S.party ? S.party.bills : []).map((b) =>
        `<tr><td>${esc(fmtDate(b.date))}</td><td>${esc(b.bill)}</td><td class="n">${fmtMoney(b.amount)}</td><td class="n">${fmtNum(b.days)} ${esc(L('days'))}</td></tr>`).join('')}
        <tr><td></td><td><b>${esc(L('total'))}</b></td><td class="n"><b>${fmtMoney(r.total)}</b></td><td></td></tr></tbody></table>`);
    });
  };
  const alertLine = (r) => { const m = root.querySelector('[data-fsave]'); if (m && r && r.msg) m.insertAdjacentHTML('afterend', `<div class="bad">${esc(r.msg)}</div>`); };
  const load = async () => {
    try { const [c, l] = await Promise.all([rpc('ruh_collect_card'), rpc('ruh_collect_list')]); S.card = c; S.list = l; LS.set('ruh.col.card', c); LS.set('ruh.col.list', l); } catch { }
    if (!S.open) draw();
  };
  draw(); load();
}
