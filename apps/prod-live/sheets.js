// Runs the live Production slip code (live_slip.js, copied word for word from the live Code.gs) on server data.
// The live code reads and writes "sheet tabs"; here a tab is an in-memory table built from the server rows,
// and every write is collected in a change list (nothing is written here). Used for the preview on the phone
// and, on the server, for saving (the change list is written in one transaction).
import { ENG } from './engine.js';
import { liveSlip } from './live_slip.js';
import { liveKarigar } from './live_karigar.js';

// sheet heading <- server column (only the headings the live code reads or writes)
const HEAD = {
  'Job Cards': { 'Job No': 'job_no', 'Job Date': 'job_date', 'Design': 'design', 'Due Date': 'due_date', 'Stages': 'stages', 'Status': 'status',
    'Remark': 'remark', 'Close Reason': 'close_reason', 'Karigars': 'karigars', 'Source': 'source', 'Created At': 'created_at', 'Created By': 'created_by' },
  'Job Colours': { 'Job No': 'job_no', 'Colour ID': 'colour_id', 'Colour': 'colour', 'Lot Pcs': 'lot_pcs', 'PO Lot': 'po_lot', 'Lot Reason': 'lot_reason',
    'Photo ID': 'photo_id', 'Sort': 'sort', 'Status': 'status', 'Close Reason': 'close_reason' },
  'Job Parts': { 'Job No': 'job_no', 'Line ID': 'line_id', 'Colour ID': 'colour_id', 'Colour': 'colour', 'Part': 'part', 'Fabric': 'fabric', 'Qty': 'qty',
    'UOM': 'uom', 'Rate': 'rate', 'Amount': 'amount', 'Route': 'route', 'Remark': 'remark', 'Sort': 'sort', 'Status': 'status',
    'Close Reason': 'close_reason', 'Short Qty': 'short_qty', 'Fabric From': 'fabric_from' },
  'Movements': { 'Move ID': 'move_id', 'Doc No': 'doc_no', 'Type': 'type', 'Job No': 'job_no', 'Stage': 'stage', 'Karigar / Unit': 'karigar_unit',
    'Colour ID': 'colour_id', 'Colour': 'colour', 'Line ID': 'line_id', 'Part': 'part', 'Qty': 'qty', 'UOM': 'uom', 'Rate': 'rate', 'Amount': 'amount',
    'Cancelled Qty': 'cancelled_qty', 'Status': 'status', 'Slip No': 'slip_no', 'Slip Type': 'slip_type', 'Slip Date': 'slip_date', 'Date': 'date',
    'Due Back': 'due_back', 'Remark': 'remark', 'Entered By': 'entered_by', 'Entered At': 'entered_at', 'Sizes': 'sizes', 'To Give': 'to_give', 'Flag': 'flag' },
  'Quality': { 'Hold ID': 'hold_id', 'Move ID': 'move_id', 'Doc No': 'doc_no', 'Job No': 'job_no', 'Stage': 'stage', 'Karigar / Unit': 'karigar_unit',
    'Colour ID': 'colour_id', 'Line ID': 'line_id', 'Qty': 'qty', 'Issue Type': 'issue_type', 'What Was Wrong': 'what_was_wrong', 'Photo ID': 'photo_id',
    'Status': 'status', 'Created By': 'created_by', 'Created At': 'created_at' },
  'Stages': { 'Stage': 'stage', 'Order': 'sort', 'Mode': 'mode', 'Active': 'active' },
};
// live TM_HEAD_['Samples'] (the order the live code writes a sample row in)
export const SAMPLE_HEAD = ['ID', 'Doc No', 'Type', 'Design', 'Stage', 'Karigar / Unit', 'Colour', 'Part', 'Qty', 'UOM', 'Slip Type', 'Slip No', 'Date', 'Remark',
  'Status', 'Entered By', 'Entered At', 'Name'];
// tab -> server table and its key column (the table id is the key, as the sync writes it)
export const TABLES = { 'Job Cards': ['job_cards', 'job_no'], 'Job Colours': ['job_colours', 'colour_id'], 'Job Parts': ['job_parts', 'line_id'],
  'Movements': ['movements', 'move_id'], 'Quality': ['quality_holds', 'hold_id'], 'Samples': ['samples', 'sample_id'] };
HEAD['Samples'] = { 'ID': 'sample_id', 'Doc No': 'doc_no', 'Type': 'type', 'Design': 'design', 'Stage': 'stage', 'Karigar / Unit': 'karigar_unit',
  'Colour': 'colour', 'Part': 'part', 'Qty': 'qty', 'UOM': 'uom', 'Slip Type': 'slip_type', 'Slip No': 'slip_no', 'Date': 'date', 'Remark': 'remark',
  'Status': 'status', 'Entered By': 'entered_by', 'Entered At': 'entered_at', 'Name': 'entered_name' };

/**
 * The change list -> one final row per server table + key (a row changed twice is written once, in its last state).
 * Headings the server has no column for go into extra. Values stay as the live code made them; the server turns them into column types.
 */
export function rowsToWrite(changes) {
  const out = new Map();
  const cols = (tab, obj) => {
    const H = HEAD[tab], col = {}, extra = {};
    Object.keys(obj).forEach((h) => { if (h.charAt(0) === '_') return; if (H[h]) col[H[h]] = obj[h]; else extra[h] = obj[h]; });
    if (Object.keys(extra).length) col.extra = extra;
    return col;
  };
  changes.forEach((c) => {
    if (c.op !== 'append' && c.op !== 'update') return;
    const T = TABLES[c.tab];
    if (!T) return;                                  // e.g. Counters: the server makes its own numbers
    const id = String(c.row[Object.keys(HEAD[c.tab]).find((h) => HEAD[c.tab][h] === T[1])] ?? '').trim();
    if (!id) throw new Error('A ' + c.tab + ' row has no ' + T[1]);
    const k = T[0] + '|' + id, was = out.get(k);
    if (c.row._new) { out.set(k, { table: T[0], id, isNew: true, tab: c.tab, ref: c.row }); return; }   // new row: its last full state (read at the end)
    if (was && was.isNew) return;
    // a row that was already there: only the changed columns (the rest of the row is not in the phone data and must not be blanked)
    const set = { ...(was ? was.row : {}), ...cols(c.tab, c.ch || {}) };
    out.set(k, { table: T[0], id, isNew: false, row: set });
  });
  return [...out.values()].map((x) => (x.ref ? { table: x.table, id: x.id, isNew: true, row: { ...cols(x.tab, x.ref), id: x.id } } : x));
}

const FROM = { 'Job Cards': 'jobs', 'Job Colours': 'cols', 'Job Parts': 'lines', 'Movements': 'moves', 'Quality': 'holds', 'Stages': 'stages' };

const ist = (d) => new Date((d ? d.getTime() : Date.now()) + 5.5 * 3600e3);
const two = (n) => String(n).padStart(2, '0');

/**
 * d: the Production data (public.ruh_prod_data). o: { user: {u, r, n}, today: 'YYYY-MM-DD', settings: {}, dropdowns: {}, lists: {off, fix},
 *    nextNo(prefix, isoDate) -> slip / lot number, uid(prefix) -> id }.
 * Returns { slip(p), move(p), changes } — slip(p) is the live saveSlip body (p.preview = true for the preview).
 */
export function liveRunner(d, o = {}) {
  const changes = [];          // [{op: 'append'|'update', tab, row}]
  let memo = {};
  const table = (name) => {
    if (memo[name]) return memo[name];
    const H = HEAD[name];
    if (!H) return (memo[name] = { name, head: [], rows: [] });
    const head = Object.keys(H);
    const rows = (d[FROM[name]] || []).map((r, i) => {
      const x = { _r: i + 2 };
      head.forEach((h) => { const v = r[H[h]]; x[h] = v === null || v === undefined ? '' : v; });
      return x;
    });
    return (memo[name] = { name, head, rows });
  };
  const settings = o.settings || {};
  const env = {
    ENG, MEMO_: {}, STAGEKEY_: null,
    // live memoReset_ keeps unchanged settings tabs in a server cache; here there is no cache, so it only empties MEMO_
    cfgVer_: () => 'c', BASE_: {}, DIRTY_: {}, CFGAT_: {}, sheet_: () => null,
    readTable_: (name) => {
      if (name === 'Settings') return { name, head: ['Key', 'Value'], rows: Object.keys(settings).map((k) => ({ Key: k, Value: settings[k] })) };
      return table(name);
    },
    appendRows_: (name, objs) => {
      const t = table(name);
      objs.forEach((obj) => { const row = { ...obj, _r: t.rows.length + 2, _new: true }; t.rows.push(row); changes.push({ op: 'append', tab: name, row }); });
    },
    updateRow_: (t, row, ch) => { Object.assign(row, ch); changes.push({ op: 'update', tab: t.name, row, ch: { ...ch } }); },
    dropdowns_: () => o.dropdowns || {},
    ruhLists_: () => o.lists || { off: {}, fix: {} },
    fixRules_: () => o.fixRules || {},
    nextNo_: (prefix, iso) => (o.nextNo ? o.nextNo(prefix, iso) : `${prefix}/PREVIEW`),
    uid_: (p) => (o.uid ? o.uid(p) : (p || '') + Math.random().toString(36).slice(2, 14).toUpperCase()),
    todayStr_: () => o.today || ist().toISOString().slice(0, 10),
    tzDate_: (dt) => ist(dt).toISOString().slice(0, 10),
    stamp_: (dt) => { const x = ist(dt); return `${two(x.getUTCDate())}/${two(x.getUTCMonth() + 1)}/${x.getUTCFullYear()} ${two(x.getUTCHours())}:${two(x.getUTCMinutes())}:${two(x.getUTCSeconds())}`; },
    addOptions_: () => { }, addWork_: () => { }, log_: (...a) => changes.push({ op: 'log', args: a }),
    sheetChanged_: () => { }, bumpVer_: () => { }, ver_: () => '',
    // the live code writes sample lines straight to its "Samples" sheet: here that sheet only collects the rows
    tmSheet_: (name) => ({ getLastRow: () => 1, getRange: () => ({ setValues: (vals) => vals.forEach((v) => {
      const row = { _new: true }; SAMPLE_HEAD.forEach((h, i) => { row[h] = v[i]; }); changes.push({ op: 'append', tab: name, row });
    }) }) }),
    pxSamplesOut_: () => o.samplesOut || [],
  };
  const L = liveSlip(env);
  const u = o.user || { u: 'test', r: 'Viewer', n: 'Test' };
  const run = (fn) => (p) => {
    memo = {};
    try { return fn(u, p); } catch (e) { if (e && e.userMsg) return { ok: false, msg: e.message }; throw e; }
  };
  return { slip: run((uu, p) => (p.designs ? L.slipMulti_(uu, p) : L.slipCore_(uu, p))), move: run(L.moveCore_), changes };
}

/** Names already used in the data, for the pick lists and spelling (live: Details For Dropdown). */
export function namesFrom(d) {
  const uniq = (a) => [...new Set(a.map((x) => String(x ?? '').trim()).filter(Boolean))].sort();
  return { 'Colour': uniq((d.cols || []).map((c) => c.colour)), 'Part': uniq((d.lines || []).map((l) => l.part)),
    'Fabric': uniq((d.lines || []).map((l) => l.fabric)), 'Karigar / Unit': uniq((d.moves || []).map((m) => m.karigar_unit)),
    'Design': uniq((d.jobs || []).map((j) => j.design)), 'Slip Type': ['BKC', 'SKC', 'Stitch Copy'] };
}

/** Pick lists on the screens: the names already used plus the live "Details For Dropdown" lists (synced as d.lists), so a colour or
 *  part never used before can be picked. The spelling check (namesFrom) stays the same as on the server, so Check and Save agree. */
export function pickNames(d) {
  const n = namesFrom(d), L = (k) => ((d.lists || {})[k] || []);
  const uniq = (a) => [...new Set(a.map((x) => String(x ?? '').trim()).filter(Boolean))].sort();
  ['Colour', 'Karigar / Unit', 'Design'].forEach((k) => { n[k] = uniq(n[k].concat(L(k))); });
  // Ankit 11 Dec 2026 21:22: items / parts / fabrics come ONLY from the one master Item list — never from old names used on lots
  ['Part', 'Fabric'].forEach((k) => { n[k] = L(k).length ? uniq(L(k)) : uniq(n[k]); });
  return n;
}

/**
 * Karigar tab: the live app's own kgBuild_ (live_karigar.js, copied word for word) on the server rows.
 * One card per karigar: lots with him now, fabric with him, average days, on-time %, rejection %, rank per stage; busiest first.
 * Pay (earned / paid / due) needs the Accounts sheet and the "rates" tick: it is left out here (rates off) and comes later from the server.
 */
export function karigarCards(d, today) {
  const memo = {};
  const table = (name) => {
    if (memo[name]) return memo[name];
    const H = HEAD[name];
    if (!H) return (memo[name] = { name, head: [], rows: [] });
    const head = Object.keys(H);
    const rows = (d[FROM[name]] || []).map((r, i) => { const x = { _r: i + 2 }; head.forEach((h) => { const v = r[H[h]]; x[h] = v === null || v === undefined ? '' : v; }); return x; });
    return (memo[name] = { name, head, rows });
  };
  const L = liveKarigar({ ENG, STAGEKEY_: null, tmSheet_: () => ({ getLastRow: () => 1 }),   // QC Checks tab not on the server yet: no QC numbers
    readTable_: table, todayStr_: () => today || ist().toISOString().slice(0, 10),
    tzDate_: (dt) => ist(dt).toISOString().slice(0, 10), stamp_: () => '', kgRates_: () => () => 0, kgPaid_: () => ({}) });
  return L.kgBuild_({ rates: false });
}
