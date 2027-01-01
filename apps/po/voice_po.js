// PO smart, phase 3 (18 Dec 2026): "Speak a PO" on the New PO screen.
// Staff say or type "Mili Creation, 3980 Rani 80 piece, Mustard 72 piece" → the New PO form is filled as a DRAFT for them to check.
// Nothing is saved until they press Create PO as always. Two readers:
//   1. parseVoice() — no AI, instant, on the phone: matches words against the app's own lists (suppliers, designs, colours, items),
//      numbers + piece / meter / kg words, Hindi / Bengali digits and common number words. A name that is not in a list is NEVER
//      guessed: its box stays empty and the word is shown so staff pick it.
//   2. the po-ai server helper (?do=voice, Gemini) — when it answers within 9 s and reads more than the phone did, and nobody
//      has changed the form meanwhile, its reading replaces the draft. Its words go through the SAME list matching.
import { fn } from '../../shared/auth.js';
import { lang, pick } from '../../shared/words.js';
import { key } from '../../shared/find.js';
import { micBtn } from '../../shared/mic.js';
import { fmtName } from '../../shared/format.js';
import { howTo } from '../../shared/clean.js';

const W = {
  en: { open: '🎤 Speak the PO', title: 'Speak the PO', help: 'Say: supplier, design, colour, how many. Example: Mili Creation, 3980 Rani 80 piece, Mustard 72 piece',
    fill: 'Fill the PO', close: 'Close', filled: 'Filled from your words — please check every line.', aiBetter: 'Read again more clearly — please check every line.',
    unknown: 'Not in the list — please pick:', nothing: 'No supplier, design or colour found. Please type them.', empty: 'Say or type the PO first',
    replace: 'Replace what is already filled?', k: { sup: 'supplier', design: 'design', colour: 'colour', item: 'item' } },
  hi: { open: '🎤 PO बोलें', title: 'PO बोलें', help: 'बोलें: सप्लायर, डिज़ाइन, रंग, कितना। जैसे: Mili Creation, 3980 Rani 80 piece, Mustard 72 piece',
    fill: 'PO भरें', close: 'बंद', filled: 'आपके शब्दों से भरा — हर लाइन जाँच लें।', aiBetter: 'दोबारा साफ़ पढ़ा — हर लाइन जाँच लें।',
    unknown: 'लिस्ट में नहीं — खुद चुनें:', nothing: 'सप्लायर, डिज़ाइन या रंग नहीं मिला। कृपया लिखें।', empty: 'पहले PO बोलें या लिखें',
    replace: 'जो भरा है उसे बदल दें?', k: { sup: 'सप्लायर', design: 'डिज़ाइन', colour: 'रंग', item: 'आइटम' } },
  bn: { open: '🎤 PO বলুন', title: 'PO বলুন', help: 'বলুন: সাপ্লায়ার, ডিজাইন, রং, কত। যেমন: Mili Creation, 3980 Rani 80 piece, Mustard 72 piece',
    fill: 'PO ভরুন', close: 'বন্ধ', filled: 'আপনার কথা থেকে ভরা — প্রতিটি লাইন দেখে নিন।', aiBetter: 'আবার পরিষ্কার পড়া হল — প্রতিটি লাইন দেখে নিন।',
    unknown: 'তালিকায় নেই — নিজে বাছুন:', nothing: 'সাপ্লায়ার, ডিজাইন বা রং পাওয়া যায়নি। দয়া করে লিখুন।', empty: 'আগে PO বলুন বা লিখুন',
    replace: 'যা ভরা আছে সেটা বদলাবেন?', k: { sup: 'সাপ্লায়ার', design: 'ডিজাইন', colour: 'রং', item: 'আইটেম' } },
};
const L = pick(W);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// ---------- the no-AI reader (pure, tested) ----------
const DIGITS = { '०': 0, '१': 1, '२': 2, '३': 3, '४': 4, '५': 5, '६': 6, '७': 7, '८': 8, '९': 9, '০': 0, '১': 1, '২': 2, '৩': 3, '৪': 4, '৫': 5, '৬': 6, '৭': 7, '৮': 8, '৯': 9 };
// number words: only read as a number when a unit word (or sau / hazaar) follows, so "do" / "saath" in a sentence stay words
const NUMW = { ek: 1, do: 2, teen: 3, tin: 3, char: 4, chaar: 4, paanch: 5, panch: 5, chhe: 6, chhah: 6, saat: 7, aath: 8, nau: 9, das: 10, bees: 20, bis: 20, pachchis: 25, pachis: 25,
  tees: 30, tis: 30, chalis: 40, chaalis: 40, pachas: 50, pachaas: 50, saath: 60, sath: 60, sattar: 70, assi: 80, nabbe: 90, sau: 100, hazaar: 1000, hazar: 1000,
  'एक': 1, 'दो': 2, 'तीन': 3, 'चार': 4, 'पांच': 5, 'पाँच': 5, 'छह': 6, 'छः': 6, 'सात': 7, 'आठ': 8, 'नौ': 9, 'दस': 10, 'बीस': 20, 'पच्चीस': 25, 'तीस': 30, 'चालीस': 40,
  'पचास': 50, 'साठ': 60, 'सत्तर': 70, 'अस्सी': 80, 'नब्बे': 90, 'सौ': 100, 'हज़ार': 1000, 'हजार': 1000,
  'এক': 1, 'দুই': 2, 'তিন': 3, 'চার': 4, 'পাঁচ': 5, 'ছয়': 6, 'সাত': 7, 'আট': 8, 'নয়': 9, 'দশ': 10, 'বিশ': 20, 'ত্রিশ': 30, 'চল্লিশ': 40, 'পঞ্চাশ': 50, 'ষাট': 60, 'সত্তর': 70, 'আশি': 80, 'নব্বই': 90, 'শো': 100, 'হাজার': 1000 };
const MULT = new Set(['sau', 'सौ', 'শো', 'hazaar', 'hazar', 'हज़ार', 'हजार', 'হাজার']);
const UNIT = { piece: 'PCS', pieces: 'PCS', peace: 'PCS', pcs: 'PCS', pc: 'PCS', pis: 'PCS', 'पीस': 'PCS', 'पिस': 'PCS', 'পিস': 'PCS',
  meter: 'MTR', meters: 'MTR', metre: 'MTR', metres: 'MTR', mtr: 'MTR', mtrs: 'MTR', mitar: 'MTR', 'मीटर': 'MTR', 'मिटर': 'MTR', 'মিটার': 'MTR',
  kg: 'KG', kgs: 'KG', kilo: 'KG', 'किलो': 'KG', 'কেজি': 'KG', 'কিলো': 'KG' };
const FILL = new Set(['po', 'from', 'se', 'ka', 'ke', 'ki', 'ko', 'me', 'mein', 'wala', 'wali', 'vala', 'design', 'dizain', 'number', 'no', 'colour', 'color', 'rang', 'rung', 'item',
  'supplier', 'sapplier', 'party', 'ji', 'the', 'of', 'for', 'a', 'an', 'is', 'chahiye', 'chaiye', 'bhejo', 'order', 'dena', 'do', 'hai', 'please', 'plz', 'total',
  'का', 'के', 'की', 'को', 'से', 'में', 'वाला', 'डिज़ाइन', 'डिजाइन', 'नंबर', 'रंग', 'कलर', 'सप्लायर', 'है', 'चाहिए', 'भेजो', 'ऑर्डर', 'জন্য', 'থেকে', 'ডিজাইন', 'নম্বর', 'রং', 'কালার', 'সাপ্লায়ার', 'চাই']);
const SPLIT = /[,;।|\n]+|\s+(?:aur|and|then|phir|fir|aur\s+ek|और|फिर|এবং|আর)\s+/i;

/** words → { sup, supSaid, rows:[{design, colour, item, qty, uom}], unknown:[{k, said}] }. lists = { sup, design, colour, item } (names) */
export function parseVoice(text, lists) {
  const maps = {}; ['sup', 'design', 'colour', 'item'].forEach((k) => { const m = (maps[k] = new Map()); (lists[k] || []).forEach((n) => { const x = key(n); if (x && !m.has(x)) m.set(x, n); }); });
  const t = String(text || '').replace(/[०-९০-৯]/g, (c) => DIGITS[c]).replace(/(\d)\s*(pcs|pc|pieces|piece|mtrs|mtr|meters|meter|metres|metre|kgs|kg)\b/gi, '$1 $2');
  const out = { sup: '', supSaid: '', rows: [], unknown: [] }, cur = { design: '', item: '', uom: '' };
  const segs = t.split(SPLIT).map((x) => x.trim()).filter(Boolean);
  segs.forEach((seg, si) => {
    const tk = seg.split(/[^\p{L}\p{M}\p{N}.\-/]+/u).map((x) => x.replace(/^[.\-/]+|[.\-/]+$/g, '')).filter(Boolean), low = tk.map((x) => x.toLowerCase());
    const row = { design: cur.design, colour: '', item: cur.item, qty: '', uom: '' }, left = [];
    let touched = false, designSaid = '';
    const unitAt = (j) => UNIT[low[j]] || '';
    for (let i = 0; i < tk.length; i++) {
      // the longest run of words that is a name in one of the lists (supplier only once)
      let hit = null;
      for (let n = Math.min(5, tk.length - i); n >= 1 && !hit; n--) {
        const kk = key(tk.slice(i, i + n).join(' ')); if (!kk) continue;
        for (const k of (out.sup ? [] : ['sup']).concat(['colour', 'item', 'design'])) {
          if (k === 'design' && n > 1) continue;
          if (maps[k].has(kk) && !(k !== 'design' && /^\d+$/.test(kk) && unitAt(i + n))) { hit = { k, v: maps[k].get(kk), n }; break; }
        }
      }
      if (hit) {
        if (hit.k === 'sup') out.sup = hit.v;
        else if (hit.k === 'design') { row.design = cur.design = hit.v; touched = true; }
        else if (hit.k === 'item') { row.item = cur.item = hit.v; touched = true; }
        else { if (row.colour && row.qty) { out.rows.push({ ...row }); row.qty = ''; row.uom = ''; } row.colour = hit.v; touched = true; }
        i += hit.n - 1; continue;
      }
      const w = low[i];
      if (/^\d+(\.\d+)?$/.test(w)) {
        if (unitAt(i + 1)) { row.qty = w; row.uom = cur.uom = unitAt(i + 1); i++; touched = true; continue; }
        const later = low.slice(i + 1).some((x) => /^\d+(\.\d+)?$/.test(x) || NUMW[x] != null);
        if (later && !row.qty && /^\d{3,}/.test(w)) { designSaid = tk[i]; row.design = ''; cur.design = ''; touched = true; continue; }   // a design number that is not in the list
        if (!row.qty) { row.qty = w; touched = true; continue; }
        left.push(tk[i]); continue;
      }
      if (NUMW[w] != null) {   // "assi piece", "do sau meter"
        let v = NUMW[w], j = i + 1;
        if (MULT.has(low[j])) { v *= NUMW[low[j]]; j++; }
        if (unitAt(j) || j > i + 1) { row.qty = String(v); if (unitAt(j)) { row.uom = cur.uom = unitAt(j); j++; } i = j - 1; touched = true; continue; }
      }
      if (UNIT[w]) { row.uom = cur.uom = UNIT[w]; continue; }
      if (FILL.has(w) || w.length < 2) continue;
      left.push(tk[i]);
    }
    const said = left.join(' ').trim();
    if (designSaid) out.unknown.push({ k: 'design', said: designSaid });
    if (said) {
      if (!out.sup && !out.supSaid && si === 0 && !touched) out.supSaid = said;
      else if (!row.colour && (touched || row.qty)) { row.colourSaid = said; touched = true; out.unknown.push({ k: 'colour', said }); }
      else if (!row.item && touched) { out.unknown.push({ k: 'item', said }); }
      else out.unknown.push({ k: row.colour ? 'item' : 'colour', said });
    }
    if (touched && (row.colour || row.colourSaid || row.qty || designSaid)) {
      if (row.qty && !row.uom) row.uom = cur.uom;
      const { colourSaid, ...r } = row; void colourSaid; out.rows.push(r);
    }
  });
  if (!out.rows.length && (cur.design || cur.item)) out.rows.push({ design: cur.design, colour: '', item: cur.item, qty: '', uom: '' });
  if (out.supSaid) out.unknown.unshift({ k: 'sup', said: out.supSaid });
  out.rows = out.rows.filter((r) => r.design || r.colour || r.item || r.qty).slice(0, 40);
  return out;
}
/** how much was read: used to decide whether the AI reading is better */
export const readScore = (p) => (p.sup ? 2 : 0) + p.rows.reduce((a, r) => a + (r.design ? 1 : 0) + (r.colour ? 1 : 0) + (r.item ? 1 : 0) + (Number(r.qty) > 0 ? 1 : 0), 0);

/** the AI's words → the same lists (a word that is not a list name stays empty and goes to "please pick") */
export function fromAi(r, lists) {
  const one = (k, said) => { const s = String(said || '').trim(); if (!s) return ''; const kk = key(s); const m = (lists[k] || []).find((n) => key(n) === kk); return m || ''; };
  const out = { sup: one('sup', r.sup), supSaid: '', rows: [], unknown: [] };
  if (r.sup && !out.sup) { out.supSaid = String(r.sup); out.unknown.push({ k: 'sup', said: out.supSaid }); }
  (r.rows || []).slice(0, 40).forEach((x) => {
    const row = { design: one('design', x.design), colour: one('colour', x.colour), item: one('item', x.item), qty: Number(x.qty) > 0 ? String(x.qty) : '', uom: x.uom || '' };
    ['design', 'colour', 'item'].forEach((k) => { if (x[k] && !row[k]) out.unknown.push({ k, said: String(x[k]) }); });
    if (row.design || row.colour || row.item || row.qty || x.colour) out.rows.push(row);
  });
  return out;
}

// ---------- the card on New PO ----------
export const V = { open: false, text: '', note: '', bad: false, unknown: [], ai: false, noAi: false };
export const resetVoice = () => Object.assign(V, { open: false, text: '', note: '', bad: false, unknown: [], ai: false });

export function voiceHtml() {
  if (!V.open) return `<button id="vpo" class="big" style="width:100%;min-height:52px">${esc(L('open'))}</button>`;
  const unk = V.unknown.length ? `<div data-vunk style="margin-top:6px"><b style="font-size:13px">${esc(L('unknown'))}</b> ${V.unknown.slice(0, 12).map((u) =>
    `<span class="chip" style="cursor:default">${esc(fmtName(u.said))} · ${esc((L('k') || {})[u.k] || u.k)}</span>`).join(' ')}</div>` : '';
  return `<section class="card" id="vpc" style="display:grid;gap:8px;border-left:4px solid var(--maroon,var(--maroon))">
    <b>${esc(L('title'))}</b>${howTo(esc(L('help')))}
    <div style="display:flex;gap:8px;align-items:flex-start"><textarea id="vpt" rows="3" maxlength="600" style="flex:1;min-width:0;font-size:16px">${esc(V.text)}</textarea>${micBtn('#vpt')}</div>
    <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px"><button id="vpx" class="big">${esc(L('close'))}</button><button id="vpgo" class="btn-main big">${esc(L('fill'))}</button></div>
    ${V.note ? `<div class="${V.bad ? 'msg' : ''}" data-vnote style="${V.bad ? '' : 'color:var(--green,var(--green));font-weight:600'}">${V.bad ? '' : '✓ '}${esc(V.note)}</div>` : ''}${unk}</section>`;
}

/** api = { lists() → {sup, design, colour, item}, filled() → true when the form already has lines, apply(parsed), snap() → text of the form, redraw(), sure(msg) } */
export function wireVoice(root, api) {
  const $ = (s) => root.querySelector(s);
  const o = $('#vpo'); if (o) o.onclick = () => { V.open = true; api.redraw(); const t = $('#vpt'); if (t) t.focus(); };
  const x = $('#vpx'); if (x) x.onclick = () => { V.open = false; api.redraw(); };
  const t = $('#vpt'); if (t) t.oninput = () => { V.text = t.value; };
  const go = $('#vpgo'); if (!go) return;
  go.onclick = async () => {
    const text = (($('#vpt') || {}).value || V.text || '').trim(); V.text = text;
    if (!text) { V.note = L('empty'); V.bad = true; return api.redraw(); }
    const lists = api.lists(), p = parseVoice(text, lists);
    if (!p.sup && !p.rows.length && !p.unknown.length) { V.note = L('nothing'); V.bad = true; V.unknown = []; api.redraw(); }
    else {
      if (api.filled() && !(await api.sure(L('replace')))) return;
      api.apply(p); V.note = L('filled'); V.bad = false; V.unknown = p.unknown; V.ai = false; api.redraw();
    }
    if (V.noAi) return;
    const snap = api.snap();
    let r = null;
    try { r = await Promise.race([fn('po-ai', 'voice', { text, lang: lang(), sups: lists.sup.slice(0, 300), colours: lists.colour.slice(0, 400), items: lists.item.slice(0, 300) }),
      new Promise((res) => setTimeout(() => res(null), 9000))]); } catch { r = null; }
    if (r && r.msg === 'nokey') V.noAi = true;
    if (!r || !r.ok || V.text !== text || api.snap() !== snap) return;
    const a = fromAi(r, lists);
    if (readScore(a) <= readScore(p)) return;
    const busy = document.activeElement && root.contains(document.activeElement) && /^(INPUT|SELECT)$/.test(document.activeElement.tagName);
    if (busy) return;   // never redraw under someone who is typing
    api.apply(a); V.note = L('aiBetter'); V.bad = false; V.unknown = a.unknown; V.ai = true; api.redraw();
  };
}
