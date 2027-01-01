// RUH — the shared Reports panel (Ankit 21 Dec 2026). The SAME panel is shown in the Ruh Central Reports tab (all areas) and
// inside each app (locked to that app's area). It reads the central registry (report_list.js) and hands each report to the one
// report engine (report_engine.js) for View + PDF + Excel. Adding a report anywhere = one registry entry; it appears here by itself.
//
//   reportsPanelHtml(RS)              -> HTML string   (RS = { q, group, mode:{}, only? })   only = lock to one area (per-app panel)
//   wireReportsPanel(root, RS, redraw, { rpc, onOpenApp })
import { esc } from './core.js';
import { lang } from './words.js';
import { toast } from './ui.js';
import { REPORTS, GROUPS, groupName } from './report_list.js';
import { reportBodyHtml, reportPdf, reportExcel, rw } from './report_engine.js';

const PW = {
  en: { search: 'Search a report', all: 'All', con: 'Summary', det: 'Detailed', none: 'No report here yet' },
  hi: { search: 'रिपोर्ट खोजें', all: 'सभी', con: 'सारांश', det: 'पूरा', none: 'यहाँ अभी कोई रिपोर्ट नहीं' },
  bn: { search: 'রিপোর্ট খুঁজুন', all: 'সব', con: 'সারাংশ', det: 'পূর্ণ', none: 'এখানে এখনও কোনও রিপোর্ট নেই' },
};
const pw = (k) => (PW[lang()] || PW.en)[k] || PW.en[k];
const nm = (r) => (r.name && (r.name[lang()] || r.name.en)) || r.id;

const seg = (id, mode) => `<span style="display:inline-flex;border:1px solid var(--maroon-soft,#E6EFE9);border-radius:8px;overflow:hidden;margin-right:6px">
  <button data-rmode="${id}:con" style="border:0;background:${mode === 'det' ? '#fff' : '#E6EFE9'};color:${mode === 'det' ? '#56645F' : 'var(--maroon)'};padding:5px 9px;font-size:11px;font-weight:600">${esc(pw('con'))}</button>
  <button data-rmode="${id}:det" style="border:0;background:${mode === 'det' ? '#E6EFE9' : '#fff'};color:${mode === 'det' ? 'var(--maroon)' : '#56645F'};padding:5px 9px;font-size:11px;font-weight:600">${esc(pw('det'))}</button></span>`;

const ACT = 'border:1px solid var(--maroon-soft,#E6EFE9);border-radius:8px;background:#fff;padding:6px 11px;font-size:12px;font-weight:700;cursor:pointer';

// On-screen viewer: see the report (Summary / Detailed) without downloading; PDF / Excel only if wanted (Ankit 21 Dec).
const vseg = (id, mode) => `<span style="display:inline-flex;border:1px solid var(--edge,#DCD9CA);border-radius:8px;overflow:hidden">
  <button data-rvm="${id}:con" style="border:0;background:${mode === 'det' ? '#fff' : '#E6EFE9'};color:${mode === 'det' ? '#56645F' : 'var(--maroon)'};padding:6px 12px;font-size:12px;font-weight:600">${esc(pw('con'))}</button>
  <button data-rvm="${id}:det" style="border:0;background:${mode === 'det' ? '#E6EFE9' : '#fff'};color:${mode === 'det' ? 'var(--maroon)' : '#56645F'};padding:6px 12px;font-size:12px;font-weight:600">${esc(pw('det'))}</button></span>`;

async function showViewer(r, RS, rpc) {
  const ov = document.createElement('div'); ov.className = 'rh-rv-ov';
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(30,15,18,.55);display:flex;align-items:flex-start;justify-content:center;padding:16px;overflow:auto;z-index:50';
  ov.innerHTML = `<div class="rh-rv-card" style="background:#fff;width:100%;max-width:760px;border-radius:12px;box-shadow:0 18px 50px rgba(0,0,0,.4);overflow:hidden"><div style="padding:22px;color:var(--mute,#56645F)">${esc(rw('making'))}</div></div>`;
  document.body.appendChild(ov);
  ov.onclick = (e) => { if (e.target === ov) ov.remove(); };
  let d; try { d = await rpc(r.rpc, r.params || {}); } catch (_) { ov.querySelector('.rh-rv-card').innerHTML = `<div style="padding:22px;color:var(--red,#A8322A)">${esc(rw('fail'))}</div>`; return; }
  const card = ov.querySelector('.rh-rv-card');
  const render = () => {
    const mode = RS.mode[r.id] || 'con', spec = r.build(d, mode);
    card.innerHTML = `<div style="display:flex;align-items:center;justify-content:space-between;gap:10px;padding:10px 14px;background:var(--ivory,#F6F2E8);border-bottom:1px solid var(--maroon-soft,#E6EFE9)">
        ${r.modes ? vseg(r.id, mode) : '<span></span>'}<button data-rvx style="border:0;background:var(--maroon-soft,#E6EFE9);width:32px;height:32px;border-radius:8px;cursor:pointer;font-size:15px">✕</button></div>
      <div style="padding:22px 22px 24px;max-height:68vh;overflow:auto">
        <div style="display:flex;align-items:center;gap:12px;border-bottom:2px solid var(--maroon);padding-bottom:12px;margin-bottom:12px">
          <img src="./ruh-logo.png" alt="Ruh" style="width:40px;height:40px;border-radius:9px">
          <div style="font-size:18px;font-weight:700;color:var(--ink,#14211E)">${esc(spec.title)}<div style="font-size:11px;color:var(--mute,#56645F);font-weight:500">${esc(groupName(r.group))} · ${esc(mode === 'det' ? pw('det') : pw('con'))}</div></div></div>
        ${reportBodyHtml(spec)}</div>
      <div style="display:flex;gap:8px;padding:0 16px 16px">
        <button data-rvpdf style="flex:1;${ACT};color:var(--red,#A8322A)">${esc(rw('pdf'))}</button>
        <button data-rvxls style="flex:1;${ACT};color:var(--green,#1B6E45)">${esc(rw('excel'))}</button></div>`;
    card.querySelector('[data-rvx]').onclick = () => ov.remove();
    card.querySelectorAll('[data-rvm]').forEach((b) => b.onclick = () => { RS.mode[r.id] = b.dataset.rvm.split(':')[1]; render(); });
    const pb = card.querySelector('[data-rvpdf]'); pb.onclick = async () => { pb.disabled = true; if ((await reportPdf(r.build(d, RS.mode[r.id] || 'con'))) === 'fail') toast(rw('fail'), true); pb.disabled = false; };
    card.querySelector('[data-rvxls]').onclick = () => reportExcel(r.build(d, RS.mode[r.id] || 'con'));
  };
  render();
}

function rowHtml(r, RS) {
  const mode = RS.mode[r.id] || 'con';
  const acts = r.app
    ? `<button data-rapp="${esc(r.id)}" style="${ACT};color:var(--maroon)">${esc(rw('openApp'))}</button>`
    : `${r.modes ? seg(r.id, mode) : ''}<button data-rv="${esc(r.id)}" style="${ACT};background:var(--maroon);color:#fff;border-color:var(--maroon)">${esc(rw('view'))}</button>
       <button data-rpdf="${esc(r.id)}" style="${ACT};color:var(--red,#A8322A)">${esc(rw('pdf'))}</button>
       <button data-rxls="${esc(r.id)}" style="${ACT};color:var(--green,#1B6E45)">${esc(rw('excel'))}</button>`;
  return `<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:11px 12px;border:1px solid var(--green-soft,#E2F1E8);border-radius:11px;margin-bottom:8px;background:#fff">
    <div style="flex:1;min-width:140px;font-weight:600;font-size:14px;color:var(--ink,#14211E)">${esc(nm(r))}</div>
    <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap">${acts}</div></div>`;
}

export function reportsPanelHtml(RS) {
  const q = (RS.q || '').toLowerCase().trim();
  const only = RS.only || null;
  const group = only || RS.group || 'All';
  const SHOWN = REPORTS.filter((r) => !r.inFull || RS.all);   // reports that live only in a full page (Purchase) are not listed twice
  let list = SHOWN.filter((r) => (only ? r.group === only : (group === 'All' || r.group === group)));
  if (q) list = list.filter((r) => (nm(r) + ' ' + r.group).toLowerCase().includes(q));
  const chips = only ? '' : `<div style="display:flex;gap:6px;flex-wrap:wrap;margin:11px 0 4px">${[['All', pw('all')]].concat(GROUPS.filter((g) => SHOWN.some((r) => r.group === g)).map((g) => [g, groupName(g)]))
    .map(([k, lab]) => `<button data-rgrp="${esc(k)}" style="border:1px solid ${group === k ? 'var(--maroon)' : '#E6EFE9'};background:${group === k ? 'var(--maroon)' : '#fff'};color:${group === k ? '#fff' : '#56645F'};border-radius:999px;padding:6px 12px;font-size:12px;font-weight:600;cursor:pointer">${esc(lab)}</button>`).join('')}</div>`;
  const groups = only ? [only] : (group === 'All' ? GROUPS : [group]);
  const body = groups.map((g) => { const rs = list.filter((r) => r.group === g); if (!rs.length) return '';
    return `<div style="margin-top:14px"><div style="font-size:12px;color:var(--maroon);font-weight:700;margin-bottom:7px">${esc(groupName(g))}</div>${rs.map((r) => rowHtml(r, RS)).join('')}</div>`;
  }).join('') || `<p style="color:var(--mute,#56645F);padding:12px">${esc(pw('none'))}</p>`;
  return `<div class="rh-reports">
    <div style="display:flex;align-items:center;gap:8px;border:1px solid var(--maroon-soft,#E6EFE9);background:var(--ivory,#F6F2E8);border-radius:10px;padding:9px 11px">
      <input id="rpq" type="search" placeholder="${esc(pw('search'))}" value="${esc(RS.q || '')}" style="border:0;background:transparent;outline:0;font-size:14px;width:100%;color:var(--ink,#14211E)">
    </div>${chips}${body}</div>`;
}

/** open one report on screen from any app (Summary / Detailed toggle, PDF, Excel) — e.g. a staff person's own settlement */
export function openReportViewer(id, rpc, params, mode) {
  const r = REPORTS.find((x) => x.id === id); if (!r || !rpc) return;
  showViewer(params ? Object.assign(Object.create(r), { params }) : r, { mode: { [id]: mode || 'con' } }, rpc);
}
export function wireReportsPanel(root, RS, redraw, opts = {}) {
  const rpc = opts.rpc, onOpenApp = opts.onOpenApp;
  const el = root.querySelector('.rh-reports'); if (!el) return;
  const qi = el.querySelector('#rpq'); if (qi) qi.oninput = () => { RS.q = qi.value; const t = document.createElement('div'); t.innerHTML = reportsPanelHtml(RS); el.replaceWith(t.firstElementChild); wireReportsPanel(root, RS, redraw, opts); };
  el.querySelectorAll('[data-rgrp]').forEach((b) => b.onclick = () => { RS.group = b.dataset.rgrp; redraw(); });
  el.querySelectorAll('[data-rmode]').forEach((b) => b.onclick = () => { const [id, m] = b.dataset.rmode.split(':'); RS.mode[id] = m; redraw(); });
  el.querySelectorAll('[data-rapp]').forEach((b) => b.onclick = () => { const r = REPORTS.find((x) => x.id === b.dataset.rapp); if (r && onOpenApp) onOpenApp(r.app); });
  const run = async (id, how, btn) => {
    const r = REPORTS.find((x) => x.id === id); if (!r || !rpc) return;
    const was = btn.textContent; btn.disabled = true; btn.textContent = rw('making');
    try {
      const d = await rpc(r.rpc, r.params || {});
      const spec = r.build(d, RS.mode[id] || 'con');
      if (how === 'pdf') { if ((await reportPdf(spec)) === 'fail') toast(rw('fail'), true); }
      else reportExcel(spec);
    } catch (_) { toast(rw('fail'), true); }
    finally { btn.disabled = false; btn.textContent = was; }
  };
  el.querySelectorAll('[data-rv]').forEach((b) => b.onclick = () => { const r = REPORTS.find((x) => x.id === b.dataset.rv); if (r && rpc) showViewer(r, RS, rpc); });
  el.querySelectorAll('[data-rpdf]').forEach((b) => b.onclick = () => run(b.dataset.rpdf, 'pdf', b));
  el.querySelectorAll('[data-rxls]').forEach((b) => b.onclick = () => run(b.dataset.rxls, 'excel', b));
}
