// Business Analysis › Plan › Sell › Team — salesman scoreboard, territories, and auto-map (8 Dec 2026).
// Owner sets each salesman's cities/agents; auto-map assigns every customer to the best-fit salesman.
import { rpc } from '../../shared/auth.js';
import { toast } from '../../shared/ui.js';
import { fmtMoney, fmtName, fmtNum } from '../../shared/format.js';
import { esc } from '../../shared/core.js';

const W = {
  en: { title: 'Team', board: 'Salesman scoreboard', terr: 'Who covers what', automap: 'Auto-map customers',
    run: 'Run auto-map', mapNote: 'Give each un-locked customer to the best-fit salesman by area and agent.',
    customers: 'customers', target: 'Target', done: 'Done', hit: 'hit', onTrack: 'on track', behind: 'behind', quiet: 'quiet', retHi: 'returns', fresh: 'new',
    unassigned: 'Not assigned yet', cities: 'Cities', agents: 'Agents', addCity: 'Add a city…', addAgent: 'Add an agent…',
    none: 'none', wait: 'Loading…', saved: 'Saved', willMap: 'Will assign %n customers across %m salesmen. Apply?', apply: 'Apply', cancel: 'Cancel', agentComm: 'Agent commission', earned: 'Earned', salesM: 'Sales', rateCov: 'with rate',
    mapped: 'Assigned %n customers', noFit: 'No customer matched. Give the salesmen some cities or agents first.', people: 'Add salesman' },
  hi: { title: 'टीम', board: 'सेल्समैन स्कोरबोर्ड', terr: 'कौन क्या संभालता है', automap: 'ग्राहक ऑटो-मैप',
    run: 'ऑटो-मैप चलाएँ', mapNote: 'हर बिना-लॉक ग्राहक सही सेल्समैन को, इलाक़े और एजेंट से।',
    customers: 'ग्राहक', target: 'टारगेट', done: 'हुआ', hit: 'पूरा', onTrack: 'सही राह', behind: 'पीछे', quiet: 'चुप', retHi: 'वापसी', fresh: 'नया',
    unassigned: 'अभी नहीं दिया', cities: 'शहर', agents: 'एजेंट', addCity: 'शहर जोड़ें…', addAgent: 'एजेंट जोड़ें…',
    none: 'कोई नहीं', wait: 'लोड हो रहा है…', saved: 'सेव हो गया', willMap: '%m सेल्समैन में %n ग्राहक दिए जाएँगे। लागू करें?', apply: 'लागू करें', cancel: 'रद्द', agentComm: 'एजेंट कमीशन', earned: 'कमाया', salesM: 'बिक्री', rateCov: 'रेट वाले',
    mapped: '%n ग्राहक दिए गए', noFit: 'कोई ग्राहक मैच नहीं हुआ। पहले सेल्समैन को शहर या एजेंट दें।', people: 'सेल्समैन जोड़ें' },
  bn: { title: 'টিম', board: 'সেলসম্যান স্কোরবোর্ড', terr: 'কে কী সামলায়', automap: 'গ্রাহক অটো-ম্যাপ',
    run: 'অটো-ম্যাপ চালান', mapNote: 'প্রতিটি আন-লকড গ্রাহক সঠিক সেলসম্যানকে, এলাকা ও এজেন্ট দিয়ে।',
    customers: 'গ্রাহক', target: 'টার্গেট', done: 'হয়েছে', hit: 'পূরণ', onTrack: 'ঠিক পথে', behind: 'পিছিয়ে', quiet: 'চুপ', retHi: 'ফেরত', fresh: 'নতুন',
    unassigned: 'এখনও দেওয়া হয়নি', cities: 'শহর', agents: 'এজেন্ট', addCity: 'শহর যোগ…', addAgent: 'এজেন্ট যোগ…',
    none: 'কেউ না', wait: 'লোড হচ্ছে…', saved: 'সেভ হয়েছে', willMap: '%m সেলসম্যানে %n গ্রাহক দেওয়া হবে। প্রয়োগ?', apply: 'প্রয়োগ', cancel: 'বাতিল', agentComm: 'এজেন্ট কমিশন', earned: 'আয়', salesM: 'বিক্রি', rateCov: 'রেট আছে',
    mapped: '%n গ্রাহক দেওয়া হলো', noFit: 'কোনো গ্রাহক মেলেনি। আগে সেলসম্যানদের শহর বা এজেন্ট দিন।', people: 'সেলসম্যান যোগ' },
};
const LG = ['en', 'hi', 'bn'];
let lgi = 0;
const L = (k) => (W[LG[lgi]] || W.en)[k] || W.en[k] || k;
const T = { d: null, terr: null, comm: null, busy: false, err: '', edit: null, preview: null };
const M = (v) => (v == null ? '–' : fmtMoney(Math.round(Number(v) || 0), { short: true }));

export const TEAM_TITLE = (lg) => (W[LG[lg || 0]] || W.en).title;
export function teamReset() { T.d = null; T.terr = null; T.comm = null; T.err = ''; T.edit = null; T.preview = null; }

async function load(draw) {
  T.busy = true; T.err = '';
  try { [T.d, T.terr, T.comm] = await Promise.all([rpc('ruh_sell_scoreboard'), rpc('ruh_sell_territory_list'), rpc('ruh_sell_commission').catch(() => null)]); }
  catch (e) { T.err = String((e && e.message) || e); }
  T.busy = false; draw();
}

const CHIP = { on_track: ['onTrack', 'grn'], behind: ['behind', 'amber'], quiet: ['quiet', 'grey'], returns_high: ['retHi', 'red'], new: ['fresh', 'blue'] };

function boardCard(r) {
  const hit = r.hit != null ? r.hit : null;
  const chips = [['on_track', r.on_track], ['behind', r.behind], ['quiet', r.quiet], ['returns_high', r.returns_high], ['new', r.new]]
    .filter(([, n]) => n > 0).map(([k, n]) => { const c = CHIP[k]; return `<span class="tm-chip ${c[1]}">${fmtNum(n)} ${esc(L(c[0]))}</span>`; }).join('');
  const un = r.salesman === '(unassigned)';
  return `<div class="tm-sm ${un ? 'un' : ''}">
    <div class="tm-sm-h"><b>${un ? esc(L('unassigned')) : esc(fmtName(r.salesman))}</b><span class="tm-n">${fmtNum(r.n)} ${esc(L('customers'))}</span></div>
    <div class="tm-sm-s"><span>${esc(L('target'))} <b>${M(r.target)}</b></span><span>${esc(L('done'))} <b class="g">${M(r.done)}</b></span>${hit != null ? `<span>${esc(L('hit'))} <b>${fmtNum(hit)}%</b></span>` : ''}</div>
    ${chips ? `<div class="tm-chips">${chips}</div>` : ''}</div>`;
}

function terrCard(sm) {
  const line = (kind, list, addKey, addPh) => `<div class="tm-tr">
    <span class="tm-tk">${esc(L(kind))}</span>
    <span class="tm-tv">${(list || []).length ? (list || []).map((v) => `<span class="tm-tag">${esc(v)}<button data-tmdel="${esc(sm.name)}|${addKey}|${esc(v)}" aria-label="x">×</button></span>`).join('') : `<span class="tm-mut">${esc(L('none'))}</span>`}
      <input class="tm-add" list="tm-${addKey}-list" data-tmadd="${esc(sm.name)}|${addKey}" placeholder="${esc(addPh)}"></span></div>`;
  return `<div class="tm-terr"><div class="tm-sm-h"><b>${esc(fmtName(sm.name))}</b><span class="tm-n">${fmtNum(sm.assigned)} ${esc(L('customers'))}</span></div>
    ${line('cities', sm.cities, 'city', L('addCity'))}
    ${line('agents', sm.agents, 'agent', L('addAgent'))}</div>`;
}

export function teamHtml(lg) {
  lgi = lg || 0;
  if (T.err) return TM_CSS + `<p class="tm-empty bad">${esc(T.err)}</p>`;
  if (!T.d || !T.terr) return TM_CSS + `<p class="tm-empty" data-tmwait>${esc(L('wait'))}</p>`;
  const board = T.d.board || [], sms = (T.terr.salesmen || []);
  const cities = T.terr.all_cities || [], agents = T.terr.all_agents || [];
  const pv = T.preview;
  return TM_CSS + `<div data-team>
    <div class="tm-map"><div><b>⚡ ${esc(L('automap'))}</b><p>${esc(L('mapNote'))}</p></div>
      ${pv ? `<div class="tm-pvw"><span>${esc(L('willMap').replace('%n', fmtNum(pv.n)).replace('%m', fmtNum(pv.m)))}</span>
        <button class="tm-go" data-tmapply>${esc(L('apply'))}</button><button class="tm-cx" data-tmcancel>${esc(L('cancel'))}</button></div>`
        : `<button class="tm-go" data-tmrun>${esc(L('run'))}</button>`}</div>

    <div class="tm-h">${esc(L('board'))}</div>
    <div class="tm-grid">${board.map(boardCard).join('') || `<p class="tm-mut">${esc(L('none'))}</p>`}</div>

    <div class="tm-h">${esc(L('terr'))}</div>
    <div class="tm-terrs">${sms.length ? sms.map(terrCard).join('') : `<p class="tm-mut">${esc(L('none'))}</p>`}</div>

    <div class="tm-h">${esc(L('agentComm'))}${T.comm ? ` · ${esc(T.comm.month || '')}` : ''}</div>
    <div class="tm-grid">${(T.comm && (T.comm.agents || []).length) ? T.comm.agents.map((a) => `<div class="tm-sm"><div class="tm-sm-h"><b>${esc(fmtName(a.agent))}</b><span class="tm-n">${fmtNum(a.customers)} ${esc(L('customers'))}</span></div>
      <div class="tm-sm-s"><span>${esc(L('salesM'))} <b>${M(a.sales)}</b></span><span>${esc(L('earned'))} <b class="g">${M(a.commission)}</b></span><span>${esc(L('rateCov'))} <b>${fmtNum(a.with_rate)}</b></span></div></div>`).join('') : `<p class="tm-mut">${esc(L('none'))}</p>`}</div>

    <datalist id="tm-city-list">${cities.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>
    <datalist id="tm-agent-list">${agents.map((a) => `<option value="${esc(a)}">`).join('')}</datalist>
  </div>`;
}

export function wireTeam(root, draw) {
  if (!root.querySelector('[data-team],[data-tmwait]')) return;
  if (!T.d && !T.busy && !T.err) { load(draw); return; }
  const on = (sel, f) => root.querySelectorAll(sel).forEach((b) => { b.onclick = (e) => { e.stopPropagation(); f(e.currentTarget); }; });
  const saveTerr = async (name, kind) => {
    const sm = (T.terr.salesmen || []).find((x) => x.name === name); if (!sm) return;
    const list = kind === 'city' ? sm.cities : sm.agents;
    try { const r = await rpc('ruh_sell_territory_set', { p_salesman: name, p_kind: kind, p_values: list });
      if (r && r.ok === false) return toast(r.msg || 'error', true); toast(L('saved')); } catch (e) { toast(String((e && e.message) || e), true); }
  };
  on('[data-tmdel]', (b) => { const [name, kind, val] = b.dataset.tmdel.split('|'); const sm = (T.terr.salesmen || []).find((x) => x.name === name); if (!sm) return;
    const key = kind === 'city' ? 'cities' : 'agents'; sm[key] = (sm[key] || []).filter((v) => v !== val); draw(); saveTerr(name, kind); });
  root.querySelectorAll('[data-tmadd]').forEach((inp) => {
    inp.onchange = () => { const [name, kind] = inp.dataset.tmadd.split('|'); const v = String(inp.value || '').trim(); if (!v) return;
      const sm = (T.terr.salesmen || []).find((x) => x.name === name); if (!sm) return;
      const key = kind === 'city' ? 'cities' : 'agents'; if (!(sm[key] || []).includes(v)) { sm[key] = [...(sm[key] || []), v]; draw(); saveTerr(name, kind); } };
  });
  on('[data-tmrun]', async (b) => { b.disabled = true;
    try { const r = await rpc('ruh_sell_automap', { p_apply: false });
      if (r && r.ok === false) { toast(r.msg || 'error', true); b.disabled = false; return; }
      if (!r.n_matched) { toast(L('noFit'), true); b.disabled = false; return; }
      T.preview = { n: r.n_matched, m: (r.by_salesman || []).length }; draw(); } catch (e) { toast(String((e && e.message) || e), true); b.disabled = false; } });
  on('[data-tmcancel]', () => { T.preview = null; draw(); });
  on('[data-tmapply]', async (b) => { b.disabled = true;
    try { const r = await rpc('ruh_sell_automap', { p_apply: true });
      if (r && r.ok === false) { toast(r.msg || 'error', true); b.disabled = false; return; }
      toast(L('mapped').replace('%n', fmtNum(r.moved || 0))); T.preview = null; await load(draw); } catch (e) { toast(String((e && e.message) || e), true); b.disabled = false; } });
}

const TM_CSS = `<style>
.tm-empty{padding:26px 12px;text-align:center;color:var(--mute)}
.tm-map{background:var(--card);border:1.5px dashed var(--gold,var(--gold));border-radius:14px;padding:12px 15px;display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin:6px 0 10px}
.tm-map b{color:var(--maroon,var(--maroon-deep));font-size:14px}.tm-map p{font-size:12px;color:var(--mute);margin:3px 0 0}
.tm-go{margin-left:auto;background:var(--maroon,var(--maroon));color:var(--on-brand);border:0;border-radius:10px;padding:10px 18px;font-weight:700;font-size:13px}
.tm-cx{background:var(--card);border:1px solid var(--edge);border-radius:10px;padding:10px 14px;font-weight:700;color:var(--mute)}
.tm-pvw{margin-left:auto;display:flex;align-items:center;gap:10px;font-size:13px;font-weight:600;color:var(--maroon,var(--maroon-deep))}
.tm-h{font-family:Lora;font-size:15px;color:var(--maroon,var(--maroon-deep));font-weight:600;margin:14px 0 8px}
.tm-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(230px,1fr));gap:10px}
.tm-sm{background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:12px 14px}
.tm-sm.un{background:var(--ivory);border-style:dashed}
.tm-sm-h{display:flex;align-items:center;gap:8px}.tm-sm-h b{font-size:14px;flex:1}.tm-n{font-size:11px;color:var(--mute);font-weight:700}
.tm-sm-s{display:flex;gap:14px;flex-wrap:wrap;font-size:12px;color:var(--ink-2);margin-top:6px}.tm-sm-s b{color:var(--ink)}.tm-sm-s b.g{color:var(--green)}
.tm-chips{display:flex;gap:5px;flex-wrap:wrap;margin-top:7px}
.tm-chip{font-size:10px;font-weight:700;border-radius:999px;padding:2px 8px}
.tm-chip.grn{background:var(--green-soft);color:var(--green-2)}.tm-chip.amber{background:var(--tint);color:var(--amber)}.tm-chip.red{background:var(--maroon-soft);color:var(--red)}.tm-chip.grey{background:var(--info-soft);color:var(--mute)}.tm-chip.blue{background:var(--info-soft);color:var(--info)}
.tm-terrs{display:grid;gap:10px}
.tm-terr{background:var(--card);border:1px solid var(--edge);border-radius:14px;padding:12px 14px}
.tm-tr{display:grid;grid-template-columns:64px 1fr;gap:10px;align-items:start;margin-top:8px}
.tm-tk{font-size:12px;font-weight:700;color:var(--mute);padding-top:6px}
.tm-tv{display:flex;flex-wrap:wrap;gap:6px;align-items:center}
.tm-tag{display:inline-flex;align-items:center;gap:5px;background:var(--tint);border:1px solid var(--edge);border-radius:999px;padding:3px 6px 3px 11px;font-size:12px;font-weight:600;color:var(--ink-2)}
.tm-tag button{border:0;background:none;color:var(--red);font-weight:700;font-size:14px;line-height:1;cursor:pointer;padding:0 2px}
.tm-add{border:1px solid var(--edge);border-radius:9px;padding:6px 9px;font-size:12.5px;min-width:130px}
.tm-mut{color:var(--mute);font-size:12px}
</style>`;
