// Ruh Central › Staff — staff log + analysis (8 Dec 2026). Consolidated team view (active / idle / offline,
// actions, output) and a per-person day timeline. Server: ruh_ml_staff / ruh_ml_staff_day; presence from ruh_seen.
import { rpc } from '../../shared/auth.js';
import { toast } from '../../shared/ui.js';
import { fmtName, fmtNum, fmtTime, fmtDate } from '../../shared/format.js';
import { esc } from '../../shared/core.js';

const W = {
  en: { title: 'Staff', today: 'Today', active: 'Active', idle: 'Idle', offline: 'Offline', activeNow: 'Active now',
    actions: 'actions', pcs: 'pcs', onApp: 'on app', lastSeen: 'last seen', none: 'No staff to show.', wait: 'Loading…',
    timeline: 'Day timeline', signedIn: 'Signed in', apps: 'Apps', first: 'First', last: 'Last', back: 'Back',
    idleGap: 'Idle %m min — signed in, no action', noEv: 'No app activity logged today.',
    note: 'Active/idle is from app use; karigars show from their slips.' },
  hi: { title: 'स्टाफ', today: 'आज', active: 'सक्रिय', idle: 'ख़ाली', offline: 'ऑफ़लाइन', activeNow: 'अभी सक्रिय',
    actions: 'काम', pcs: 'पीस', onApp: 'ऐप पर', lastSeen: 'आख़िरी बार', none: 'दिखाने को स्टाफ नहीं।', wait: 'लोड हो रहा है…',
    timeline: 'दिन की टाइमलाइन', signedIn: 'साइन इन', apps: 'ऐप', first: 'पहला', last: 'आख़िरी', back: 'वापस',
    idleGap: 'ख़ाली %m मिनट — साइन इन, कोई काम नहीं', noEv: 'आज ऐप पर कोई काम दर्ज नहीं।',
    note: 'सक्रिय/ख़ाली ऐप से; कारीगर अपने स्लिप से दिखते हैं।' },
  bn: { title: 'স্টাফ', today: 'আজ', active: 'সক্রিয়', idle: 'খালি', offline: 'অফলাইন', activeNow: 'এখন সক্রিয়',
    actions: 'কাজ', pcs: 'পিস', onApp: 'অ্যাপে', lastSeen: 'শেষবার', none: 'দেখানোর স্টাফ নেই।', wait: 'লোড হচ্ছে…',
    timeline: 'দিনের টাইমলাইন', signedIn: 'সাইন ইন', apps: 'অ্যাপ', first: 'প্রথম', last: 'শেষ', back: 'ফিরুন',
    idleGap: 'খালি %m মিনিট — সাইন ইন, কাজ নেই', noEv: 'আজ অ্যাপে কোনো কাজ নেই।',
    note: 'সক্রিয়/খালি অ্যাপ থেকে; কারিগর নিজের স্লিপ থেকে দেখায়।' },
};
const LG = ['en', 'hi', 'bn'];
let lgi = 0;
const L = (k) => (W[LG[lgi]] || W.en)[k] || W.en[k] || k;
const SF = { d: null, busy: false, err: '', open: null, dd: null, ddbusy: false };

export const STAFF_TITLE = (lg) => (W[LG[lg || 0]] || W.en).title;
export function staffReset() { SF.d = null; SF.open = null; SF.dd = null; SF.err = ''; }

async function load(draw) {
  SF.busy = true; SF.err = '';
  try { SF.d = await rpc('ruh_ml_staff'); if (SF.d && SF.d.ok === false) throw new Error(SF.d.msg || 'error'); }
  catch (e) { SF.err = String((e && e.message) || e); }
  SF.busy = false; draw();
}
async function loadDay(draw, user) {
  SF.open = user; SF.dd = null; SF.ddbusy = true; draw();
  try { const r = await rpc('ruh_ml_staff_day', { p_user: user }); if (SF.open === user) SF.dd = r; }
  catch (e) { if (SF.open === user) SF.dd = { ok: false, msg: String((e && e.message) || e) }; }
  SF.ddbusy = false; draw();
}

const ini = (n) => String(fmtName(n || '?')).trim().charAt(0).toUpperCase() || '?';
const ST = { active: ['active', '#2E7D32', '#E7F3EC'], idle: ['idle', '#9A5B00', '#FBF3E3'], offline: ['offline', '#6F655D', '#EEEAE4'] };
const chip = (st) => { const s = ST[st] || ST.offline; return `<span class="sf-chip" style="color:${s[1]};background:${s[2]}">${esc(L(s[0]))}</span>`; };
const mins = (a, b) => Math.round((new Date(b).getTime() - new Date(a).getTime()) / 60000);

function personRow(p) {
  const bits = [];
  if (p.active_min != null && p.active_min > 0) bits.push(`${fmtNum(p.active_min)} min ${L('onApp')}`);
  if (p.actions) bits.push(`${fmtNum(p.actions)} ${L('actions')}`);
  if (p.pcs) bits.push(`${fmtNum(p.pcs)} ${L('pcs')}`);
  if (!bits.length && p.last_seen) bits.push(`${L('lastSeen')} ${fmtTime(new Date(p.last_seen))}`);
  return `<button class="sf-row" data-sfp="${esc(p.username)}">
    <span class="sf-av" style="${p.status === 'active' ? 'box-shadow:0 0 0 3px #E7F3EC' : ''}">${esc(ini(p.name))}</span>
    <span class="sf-t"><b>${esc(fmtName(p.name))}</b><small>${esc([p.dept, p.job].filter(Boolean).join(' · ') || '—')}</small></span>
    <span class="sf-m">${bits.length ? esc(bits.join(' · ')) : ''}</span>${chip(p.status)}</button>`;
}

function dayView(d) {
  const ev = d.events || [];
  const rail = [];
  if (d.first_seen) rail.push({ t: d.first_seen, in: true, title: L('signedIn') });
  ev.forEach((e) => rail.push({ t: e.at, title: e.kind, sub: e.title, app: e.app, pcs: e.pcs }));
  const rows = rail.map((r, i) => {
    let gap = '';
    const nxt = rail[i + 1];
    if (nxt) { const g = mins(r.t, nxt.t); if (g >= 20) gap = `<div class="sf-gap">${esc(L('idleGap').replace('%m', fmtNum(g)))}</div>`; }
    return `<div class="sf-ev"><div class="sf-time">${esc(fmtTime(new Date(r.t)))}</div>
      <div class="sf-rail"><span class="sf-dot ${r.in ? 'in' : 'work'}"></span>${nxt ? `<span class="sf-line${gap ? ' idle' : ''}"></span>` : ''}</div>
      <div class="sf-card ${r.in ? 'in' : ''}"><b>${esc(r.in ? L('signedIn') : (r.title || '—'))}</b>${r.pcs ? `<span class="sf-pcs">${fmtNum(r.pcs)} ${esc(L('pcs'))}</span>` : ''}
        ${r.sub || r.app ? `<small>${esc([r.sub, r.app].filter(Boolean).join(' · '))}</small>` : ''}${gap}</div></div>`;
  }).join('');
  return `<div class="sf-top"><button class="sf-back" data-sfback>‹ ${esc(L('back'))}</button>
      <span class="sf-av big">${esc(ini(d.name))}</span><span class="sf-t"><b>${esc(fmtName(d.name))}</b><small>${esc(d.dept || '—')} · ${esc(fmtDate(d.day))}</small></span>
      ${d.online_now ? `<span class="sf-live">● ${esc(L('activeNow'))}</span>` : ''}</div>
    <div class="sf-sum"><div><small>${esc(L('first'))}</small><b>${d.first_seen ? esc(fmtTime(new Date(d.first_seen))) : '–'}</b></div>
      <div><small>${esc(L('last'))}</small><b>${d.last_seen ? esc(fmtTime(new Date(d.last_seen))) : '–'}</b></div>
      <div><small>${esc(L('actions'))}</small><b>${fmtNum((d.events || []).length)}</b></div>
      <div><small>${esc(L('apps'))}</small><b>${esc(d.apps || '–')}</b></div></div>
    <div class="sf-tl">${rail.length ? rows : `<p class="sf-none">${esc(L('noEv'))}</p>`}</div>`;
}

export function staffView(lg) {
  lgi = lg || 0;
  if (SF.err) return SF_CSS + `<p class="sf-none bad">${esc(SF.err)}</p>`;
  if (SF.open) return SF_CSS + `<div data-staff>${SF.ddbusy || !SF.dd ? `<p class="sf-none" data-sfwait>${esc(L('wait'))}</p>` : SF.dd.ok === false ? `<p class="sf-none bad">${esc(SF.dd.msg)}</p>` : dayView(SF.dd)}</div>`;
  if (!SF.d) return SF_CSS + `<p class="sf-none" data-sfwait>${esc(L('wait'))}</p>`;
  const list = SF.d.staff || [];
  const n = { active: list.filter((p) => p.status === 'active').length, idle: list.filter((p) => p.status === 'idle').length, offline: list.filter((p) => p.status === 'offline').length };
  return SF_CSS + `<div data-staff>
    <div class="sf-counts"><span class="sf-c" style="color:#2E7D32">${fmtNum(n.active)} ${esc(L('active'))}</span>
      <span class="sf-c" style="color:#9A5B00">${fmtNum(n.idle)} ${esc(L('idle'))}</span>
      <span class="sf-c" style="color:#6F655D">${fmtNum(n.offline)} ${esc(L('offline'))}</span></div>
    <div class="sf-list">${list.length ? list.map(personRow).join('') : `<p class="sf-none">${esc(L('none'))}</p>`}</div>
    <p class="sf-foot">${esc(L('note'))}</p></div>`;
}

export function wireStaff(root, draw) {
  if (!root.querySelector('[data-staff],[data-sfwait]')) return;
  if (SF.open) { if (!SF.dd && !SF.ddbusy) loadDay(draw, SF.open); }
  else if (!SF.d && !SF.busy && !SF.err) { load(draw); return; }
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); }; });
  on('[data-sfp]', (b) => loadDay(draw, b.dataset.sfp));
  on('[data-sfback]', () => { SF.open = null; SF.dd = null; draw(); });
}

const SF_CSS = `<style>
.sf-none{padding:24px 12px;text-align:center;color:#8A7F76}
.sf-counts{display:flex;gap:16px;padding:4px 2px 10px}
.sf-c{font-weight:700;font-size:13px}
.sf-list{display:grid;background:#fff;border:1px solid #EADFCF;border-radius:16px;overflow:hidden}
.sf-row{display:flex;align-items:center;gap:10px;width:100%;text-align:left;background:#fff;border:0;border-top:1px solid #F3ECE0;padding:11px 14px;cursor:pointer}
.sf-row:first-child{border-top:0}
.sf-av{width:36px;height:36px;border-radius:12px;background:#F4E9EC;color:#6B1E2E;display:grid;place-items:center;font-weight:700;font-size:15px;flex:none}
.sf-av.big{width:44px;height:44px;border-radius:14px;font-size:18px}
.sf-t{flex:1;min-width:0}.sf-t b{font-size:14px;display:block}.sf-t small{color:#8A7F76;font-size:11.5px}
.sf-m{font-size:11.5px;color:#8A7F76;text-align:right;max-width:40%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
.sf-chip{font-size:10.5px;font-weight:800;border-radius:999px;padding:3px 9px;flex:none}
.sf-foot{font-size:11.5px;color:#9A8F86;padding:10px 4px 0;line-height:1.5}
.sf-top{display:flex;align-items:center;gap:10px;background:#fff;border:1px solid #EADFCF;border-radius:16px;padding:11px 13px;margin-bottom:10px;flex-wrap:wrap}
.sf-back{border:0;background:none;color:#6B1E2E;font-weight:700;font-size:13px;padding:0 4px 0 0}
.sf-live{margin-left:auto;color:#2E7D32;font-weight:700;font-size:12.5px}
.sf-sum{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px}
.sf-sum div{background:#fff;border:1px solid #EADFCF;border-radius:12px;padding:8px 10px}
.sf-sum small{font-size:10.5px;color:#8A7F76;display:block}.sf-sum b{font-size:14px;color:#2E2420;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;display:block}
.sf-tl{background:#fff;border:1px solid #EADFCF;border-radius:16px;padding:8px 14px}
.sf-ev{display:grid;grid-template-columns:58px 20px 1fr;gap:9px;align-items:start}
.sf-time{text-align:right;font-size:12px;color:#6b5a52;font-weight:600;padding-top:11px}
.sf-rail{display:flex;flex-direction:column;align-items:center}
.sf-dot{width:12px;height:12px;border-radius:50%;margin-top:12px;background:#fff;box-shadow:0 0 0 1.5px #EADFCF;z-index:1}
.sf-dot.work{background:#6B1E2E;box-shadow:0 0 0 1.5px #6B1E2E}.sf-dot.in{background:#2E7D32;box-shadow:0 0 0 1.5px #2E7D32}
.sf-line{flex:1;width:2px;background:#EADFCF;min-height:12px}
.sf-line.idle{background:repeating-linear-gradient(#E6CE9A 0 5px,transparent 5px 10px)}
.sf-card{margin:7px 0;background:#FFFDF9;border:1px solid #EADFCF;border-radius:11px;padding:8px 11px}
.sf-card.in{background:#F2F7F3;border-color:#DBE9DE}
.sf-card b{font-size:13px}.sf-card small{color:#8A7F76;font-size:11.5px;display:block;margin-top:1px}
.sf-pcs{float:right;font-size:11.5px;color:#6b5a52;font-weight:700}
.sf-gap{margin-top:6px;padding:5px 9px;border-radius:8px;font-size:11px;font-weight:600;background:#FBF3E3;color:#9A5B00}
</style>`;
