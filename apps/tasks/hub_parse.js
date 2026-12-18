// Tasks voice hub — turns spoken / typed words into a list of tasks WITHOUT any AI (Ankit 18 Dec 2026).
// English, Hindi (Devanagari) and Hinglish. It only reads: who (person), for whom ("via"), which day, urgent, and whether
// the task is a payment / booking / outside send. The task words themselves are kept as said — nothing is invented.
// When the Gemini key is added, the server does the split instead and this file stays as the fallback.

// ---- names: Devanagari → rough Latin, then one "sound key" so Naina = NAYNA = नैना ----
const CONS = { क: 'k', ख: 'kh', ग: 'g', घ: 'gh', ङ: 'n', च: 'ch', छ: 'chh', ज: 'j', झ: 'jh', ञ: 'n', ट: 't', ठ: 'th', ड: 'd', ढ: 'dh', ण: 'n',
  त: 't', थ: 'th', द: 'd', ध: 'dh', न: 'n', प: 'p', फ: 'ph', ब: 'b', भ: 'bh', म: 'm', य: 'y', र: 'r', ल: 'l', व: 'v', श: 'sh', ष: 'sh', स: 's', ह: 'h' };
const NUKTA = { ड: 'r', ढ: 'rh', ज: 'z', फ: 'f', क: 'k', ख: 'kh', ग: 'g' };
const VOW = { अ: 'a', आ: 'aa', इ: 'i', ई: 'ee', उ: 'u', ऊ: 'oo', ए: 'e', ऐ: 'ai', ओ: 'o', औ: 'au', ऋ: 'ri', ऑ: 'o' };
const MATRA = { 'ा': 'aa', 'ि': 'i', 'ी': 'ee', 'ु': 'u', 'ू': 'oo', 'े': 'e', 'ै': 'ai', 'ो': 'o', 'ौ': 'au', 'ृ': 'ri', 'ॉ': 'o' };
const isDev = (c) => c >= '\u0900' && c <= '\u097F';
export function translit(s) {
  const a = Array.from(String(s || '')); let out = '';
  for (let i = 0; i < a.length; i++) {
    const c = a[i];
    if (CONS[c]) {
      let k = CONS[c]; if (a[i + 1] === '़') { k = NUKTA[c] || k; i++; }
      out += k; const n = a[i + 1];
      if (MATRA[n]) { out += MATRA[n]; i++; } else if (n === '्') i++; else if (n && isDev(n) && n !== 'ं' && n !== 'ँ' && n !== 'ः') out += 'a';
      else if (n === 'ं' || n === 'ँ') out += 'a';
    } else if (VOW[c]) out += VOW[c];
    else if (c === 'ं' || c === 'ँ') out += 'n';
    else if (c === 'ः' || c === '़' || c === '्') { /* nothing */ } else if (MATRA[c]) out += MATRA[c];
    else out += c;
  }
  return out;
}
export function nkey(s) {
  let t = translit(s).toLowerCase().replace(/[^a-z0-9]/g, '');
  t = t.replace(/aa/g, 'a').replace(/ee/g, 'i').replace(/oo/g, 'u').replace(/y/g, 'i').replace(/w/g, 'v').replace(/z/g, 'j').replace(/q/g, 'k')
    .replace(/chh|ch/g, 'C').replace(/c(?=[ie])/g, 's').replace(/c/g, 'k').replace(/C/g, 'c')
    .replace(/ph/g, 'f').replace(/sh/g, 's').replace(/th/g, 't').replace(/dh/g, 'd').replace(/bh/g, 'b').replace(/kh/g, 'k').replace(/gh/g, 'g').replace(/jh/g, 'j');
  return t.replace(/(.)\1+/g, '$1').replace(/nh$/, 'ng');
}
const lev = (a, b) => { if (a === b) return 0; const m = a.length, n = b.length; if (Math.abs(m - n) > 2) return 3;
  let p = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) { const c = [i]; for (let j = 1; j <= n; j++) c[j] = Math.min(p[j] + 1, c[j - 1] + 1, p[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1)); p = c; }
  return p[n]; };
const NUM = { 1: 1, one: 1, ek: 1, 'एक': 1, 'वन': 1, 2: 2, two: 2, do: 2, 'दो': 2, 'टू': 2, 3: 3, three: 3, teen: 3, 'तीन': 3 };
/** the people as sound keys: "Kamlesh 1" → base kamles + number 1 */
function index(people) {
  return (people || []).map((p) => { const nm = String(p.n || p.u || '').trim(), m = /^(.*?)[\s_-]*(\d+)$/.exec(nm);
    const base = (m ? m[1] : nm).split(/\s+/)[0]; return { u: p.u, n: nm, a: p.a !== false, k: nkey(base), num: m ? +m[2] : 0 }; }).filter((x) => x.k.length >= 3);
}
const near = (a, b) => a === b || (a[0] === b[0] && a.length >= 5 && b.length >= 5 && lev(a, b) <= 1);
/** which person is this word (and the next one, for "Kamlesh 2")? → { u, n, used } or null; { pick:true } when two people fit */
function who(words, i, idx) {
  const k = nkey(words[i]); if (k.length < 3) return null;
  let hit = idx.filter((p) => p.k === k); if (!hit.length) hit = idx.filter((p) => near(p.k, k));
  if (!hit.length) return null;
  if (hit.length === 1 && !hit[0].num) return { u: hit[0].u, n: hit[0].n, used: 1 };
  const nx = NUM[String(words[i + 1] || '').toLowerCase()];
  const one = hit.find((p) => p.num === nx);
  if (one) return { u: one.u, n: one.n, used: 2 };
  if (hit.length === 1) return { u: hit[0].u, n: hit[0].n, used: 1 };
  return { pick: true, u: '', n: words[i], used: 1 };
}
/** a name the AI (or a form) gave → username, '' when unclear */
export function matchName(name, people) {
  const w = String(name || '').trim().split(/\s+/).filter(Boolean); if (!w.length) return '';
  const r = who(w, 0, index(people)); return r && !r.pick ? r.u : '';
}

// ---- day ----
const iso = (d) => d.toISOString().slice(0, 10);
const plus = (today, n) => { const d = new Date(today + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() + n); return iso(d); };
const WD = [['sunday', 'ravivar', 'itvar', 'itwar', 'रविवार', 'इतवार', 'संडे'], ['monday', 'somvar', 'somwar', 'सोमवार', 'मंडे'],
  ['tuesday', 'mangalvar', 'mangalwar', 'मंगलवार', 'ट्यूसडे'], ['wednesday', 'budhvar', 'budhwar', 'बुधवार', 'वेडनेसडे'],
  ['thursday', 'guruvar', 'guruwar', 'veervar', 'brihaspativar', 'गुरुवार', 'बृहस्पतिवार', 'वीरवार', 'थर्सडे'],
  ['friday', 'shukravar', 'shukrawar', 'शुक्रवार', 'फ्राइडे'], ['saturday', 'shanivar', 'shaniwar', 'शनिवार', 'सैटरडे']];
const MON = [['january', 'जनवरी'], ['february', 'फरवरी'], ['march', 'मार्च'], ['april', 'अप्रैल'], ['may', 'मई'], ['june', 'जून'], ['july', 'जुलाई'], ['august', 'अगस्त'],
  ['september', 'सितंबर'], ['october', 'अक्टूबर'], ['november', 'नवंबर'], ['december', 'दिसंबर']];
export function dueOf(text, today) {
  const s = ' ' + String(text || '').toLowerCase().replace(/[,.:;!?]/g, ' ').replace(/\s+/g, ' ') + ' ';
  const has = (...w) => w.some((x) => s.includes(' ' + x + ' '));
  if (has('day after tomorrow', 'parso', 'parson', 'परसों', 'परसो')) return plus(today, 2);
  if (has('tomorrow', 'tmrw', 'kal', 'कल', 'टुमॉरो')) return plus(today, 1);
  if (has('today', 'aaj', 'आज', 'टुडे')) return today;
  const y = +today.slice(0, 4), mo = +today.slice(5, 7), dd = +today.slice(8, 10);
  const good = (t) => !isNaN(Date.parse(t + 'T00:00:00Z')) && iso(new Date(t + 'T00:00:00Z')) === t;
  let m; const re = /(\d{1,2})\s*(?:st|nd|rd|th)?\s+([a-z\u0900-\u097F]+)/g;
  while ((m = re.exec(s))) { const w = m[2], d = +m[1], mi = MON.findIndex((x) => (w.length >= 3 && x[0].startsWith(w)) || x[1] === w) + 1;
    if (mi && d >= 1 && d <= 31) { const yy = mi < mo || (mi === mo && d < dd) ? y + 1 : y; const t = `${yy}-${String(mi).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      if (good(t)) return t; } }
  m = /(\d{1,2})\s*(?:st|nd|rd|th)?\s+(?:tarikh|tareekh|तारीख)/.exec(s);
  if (m) { const d = +m[1]; if (d >= 1 && d <= 31) { let yy = y, mm = mo; if (d < dd) { mm++; if (mm > 12) { mm = 1; yy++; } }
    const t = `${yy}-${String(mm).padStart(2, '0')}-${String(d).padStart(2, '0')}`; if (good(t)) return t; } }
  const now = new Date(today + 'T00:00:00Z').getUTCDay();
  for (let i = 0; i < 7; i++) if (has(...WD[i])) { let n = (i - now + 7) % 7; if (!n) n = 7; return plus(today, n); }
  if (has('next week', 'agle hafte', 'agle week', 'अगले हफ्ते', 'अगले हफ़्ते', 'अगले सप्ताह')) return plus(today, 7);
  return today;
}
const URG = /(^|\s)(urgent|urgently|asap|jaldi|jldi|turant|immediately|zaroori|zaruri|jaruri|jaroori|fauran|अर्जेंट|जल्दी|तुरंत|ज़रूरी|जरूरी|फौरन)(\s|$)/i;
/** payment / booking / outside send — these wait for an owner's OK when someone else makes them */
export function gateOf(text) {
  const s = ' ' + String(text || '').toLowerCase().replace(/[,.:;!?]/g, ' ') + ' ';
  const inn = /( collect| receiv| recover| follow ?up| lena | lene | leni | mangwa|वसूल| लेना | लेने | लेनी |फॉलो)/.test(s);
  if (!inn && /( pay | paid | payment| pymt | transfer | neft | rtgs | imps | upi | cheque | refund| advance de| paisa de| paise de| bhugtan|पेमेंट|भुगतान|पैसे दे|पैसा दे|ट्रांसफर|रिफंड|एडवांस दे)/.test(s)) return 'pay';
  if (!/( order|ऑर्डर|sample|सैंपल)/.test(s) && /( book | booking| ticket| reserve| reservation| hotel | flight | cab |बुक |बुकिंग|टिकट|होटल|फ्लाइट)/.test(s)) return 'book';
  if (/( email| e-mail| mail | whatsapp| sms |ईमेल| मेल |व्हाट्सएप|वॉट्सऐप|व्हाट्सऐप|वाट्सएप)/.test(s)) return 'send';
  return '';
}

// ---- split + read ----
const VIA = new Set(['via', 'through', 'थ्रू', 'वाया', 'zariye', 'jariye', 'ज़रिए', 'जरिए', 'जरिये', 'dwara', 'द्वारा']);
const JOIN = new Set(['and', 'aur', 'और', '&', 'also', 'एंड']);
const AFTER = new Set(['ko', 'को', 'se', 'से', 'will', 'should', 'please', 'ke', 'के', 'via', 'through', 'tum', 'aap', 'ka', 'ki', 'का', 'की', 'to']);
const PRE = /^(?:please|kindly|plz|tell|ask|inform|remind|प्लीज़|प्लीज)\s+/i;
const POST = [/^[,:\-–]\s*/, /^(?:ko|को|se|से)\s+/i, /^(?:ke|के)\s+(?:through|थ्रू|zariye|jariye|ज़रिए|जरिए|जरिये)\s+/i, /^(?:via|through|थ्रू|वाया)\s+/i,
  /^(?:bol\s+do|bol\s+dena|bol\s+dijiye|bata\s+do|bata\s+dena|keh\s+do|keh\s+dena|bolo|batao|kaho|kehna|bolna|बोल\s+दो|बोल\s+देना|बोल\s+दीजिए|बता\s+दो|बता\s+देना|कह\s+दो|कह\s+देना|बोलो|बताओ|कहो|कहना|बोलना)\s+/i];
const LAST = /^(?:ki|कि|that|to)\s+/i;
const words = (s) => String(s || '').trim().split(/\s+/).filter(Boolean);
const bare = (w) => w.replace(/^[^\p{L}\p{M}\p{N}]+|[^\p{L}\p{M}\p{N}]+$/gu, '');
/** people found in one piece of text: [{ at, used, u, n, pick }] */
function tag(ws, idx) { const out = []; for (let i = 0; i < ws.length; i++) { const r = who(ws.map(bare), i, idx); if (r) { out.push({ at: i, ...r }); i += r.used - 1; } } return out; }
function cut(text, idx) {
  const first = String(text || '').replace(/\r/g, '').replace(/\b(rs|no|dr|mr|mrs|st)\.(?=\s)/gi, '$1').split(/\n+|[।;!?]+\s*|\.\s+(?=\D)|\s+(?:and then|aur phir|uske baad|uske bad|और फिर|उसके बाद|फिर|then|phir|fir)\s+/i)
    .map((x) => String(x || '').replace(/^\s*(?:\d{1,2}[.)]|[-•*])\s+/, '').trim()).filter(Boolean);
  const out = [];
  for (const seg of first) { const ws = words(seg), tg = tag(ws, idx); let from = 0;
    for (const t of tg) { if (t.at - 1 > from && JOIN.has(bare(ws[t.at - 1]).toLowerCase()) && AFTER.has(bare(ws[t.at + t.used] || '').toLowerCase())) {
      out.push(ws.slice(from, t.at - 1).join(' ')); from = t.at; } }
    out.push(ws.slice(from).join(' ')); }
  return out.map((x) => x.replace(/[\s,]+$/, '').trim()).filter((x) => x.replace(/[^\p{L}\p{M}\p{N}]/gu, '').length >= 2);
}
function one(seg, idx, today, me) {
  const ws = words(seg), tg = tag(ws, idx); let to = '', via = '', pick = false;
  const viaAt = ws.findIndex((w) => VIA.has(bare(w).toLowerCase()));
  if (tg.length >= 2) { const [a, b] = tg; if (viaAt > a.at && viaAt < b.at + 1) { via = a.n; to = b.u; pick = !!b.pick; } else { to = a.u; pick = !!a.pick; via = b.n; } }
  else if (tg.length === 1) { to = tg[0].u; pick = !!tg[0].pick;
    if (viaAt > 0 && viaAt < tg[0].at && viaAt <= 3) via = ws.slice(0, viaAt).map(bare).join(' ').replace(/^(?:please|tell|ask)\s+/i, ''); }
  else to = me || '';
  // the task words: drop only the "Nupur ko bolo ki …" / "Tell Nupur to …" opening
  let t = seg.trim(), lead = false;
  for (let guard = 0; guard < 8; guard++) { const was = t; t = t.replace(PRE, '');
    const w2 = words(t), r = w2.length ? who(w2.map(bare), 0, idx) : null;
    if (r) { t = w2.slice(r.used).join(' '); lead = true; }
    else if (!lead && via && tg.length === 1 && viaAt > 0) { t = ws.slice(viaAt).join(' '); lead = true; }
    if (lead) for (const re of POST) t = t.replace(re, '');
    if (t === was) break; }
  if (lead) t = t.replace(LAST, '');
  t = t.replace(/^[\s,:\-–]+/, '').trim(); if (t.replace(/[^\p{L}\p{M}\p{N}]/gu, '').length < 2) t = seg.trim();
  t = (t.charAt(0).toUpperCase() + t.slice(1)).slice(0, 120);
  return { title: t, to, via: via ? via.slice(0, 60) : '', due: dueOf(seg, today), pri: URG.test(seg) ? 'Urgent' : 'Normal', gate: gateOf(seg), said: seg.slice(0, 300), pick: pick || !to };
}
/** text → [{ title, to, via, due, pri, gate, said, pick }]   people = [{ u, n, a }], today = 'yyyy-mm-dd', me = my username */
export function parseTasks(text, people, today, me) {
  const idx = index(people);
  return cut(text, idx).slice(0, 30).map((s) => one(s, idx, today, me));
}
