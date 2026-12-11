// A1 delta sync — client merge engine (pure, no DOM, unit-tested in tests/merge_test.mjs).
// The production screen used to re-download the WHOLE factory every time anything changed. Instead the server can send
// only the rows that changed since the copy we already hold (updated_at > cursor), each tagged _gone:true if it was
// archived. This merges those changed rows into the saved copy by each table's own key, drops the archived ones, and
// drops any child row whose parent job has gone — so what we end up with is byte-for-byte the same as a full reload.
// SAFETY: this never guesses. If anything looks wrong (a row with no key, a count that doesn't line up), it throws,
// and liveData falls back to a full reload (the old path, which always works). A full reload also runs on a timer, so
// even a rare hard "junk" delete (which a changed-rows feed can't show) is healed within a minute or two.

// Each production array and the key that identifies a row in it. Children also carry job_no (their parent).
const KEYS = { stages: 'stage', jobs: 'job_no', cols: 'colour_id', lines: 'line_id', moves: 'move_id', holds: 'hold_id' };
const CHILDREN = ['cols', 'lines', 'moves', 'holds'];   // dropped when their parent job_no is gone
const ARRAYS = Object.keys(KEYS);

// Build a Map(key -> row) from an array, throwing if a row has no usable key (→ caller falls back to a full reload).
function byKey(list, key, where) {
  const m = new Map();
  for (const r of (list || [])) {
    const k = r && r[key];
    if (k === undefined || k === null || k === '') throw new Error('merge: row with no ' + key + ' in ' + where);
    m.set(k, r);
  }
  return m;
}

/**
 * Merge a changed-rows delta into the saved production data.
 * saved : the data object we already hold (from a full ruh_prod_test_data load) — has stages/jobs/cols/lines/moves/holds + level/rates/ver/maxts.
 * delta : { stages?, jobs?, cols?, lines?, moves?, holds?, ver, maxts, counts? } — only the rows whose updated_at > saved.maxts.
 *         Every changed row carries its own key; an archived row carries _gone:true.
 *         counts (optional) = live (non-archived) row counts per array AFTER the change, used as a safety cross-check.
 * Returns a NEW data object (saved is not mutated). Throws on any inconsistency so the caller can full-reload.
 */
export function applyProdDelta(saved, delta) {
  if (!saved || typeof saved !== 'object') throw new Error('merge: no saved data');
  if (!delta || typeof delta !== 'object') throw new Error('merge: no delta');
  if (!delta.maxts) throw new Error('merge: delta has no maxts cursor');

  const out = {};
  // carry over everything that is not one of the row arrays (level, rates, and any other scalars)
  for (const k of Object.keys(saved)) if (!ARRAYS.includes(k)) out[k] = saved[k];

  for (const name of ARRAYS) {
    const key = KEYS[name];
    const m = byKey(saved[name], key, name);                       // start from what we hold
    if (Object.prototype.hasOwnProperty.call(delta, name)) {
      for (const row of (delta[name] || [])) {
        const k = row && row[key];
        if (k === undefined || k === null || k === '') throw new Error('merge: delta row with no ' + key + ' in ' + name);
        if (row._gone) { m.delete(k); continue; }
        const clean = { ...row }; delete clean._gone;             // _gone is transport-only, never kept
        m.set(k, clean);
      }
    }
    out[name] = [...m.values()];
  }

  // Cascade: a child whose parent job is no longer present is dropped (a full reload would not have returned it).
  const liveJobs = new Set((out.jobs || []).map((j) => j.job_no));
  for (const name of CHILDREN) out[name] = out[name].filter((r) => liveJobs.has(r.job_no));

  // Safety cross-check: if the server told us the live counts, they must match what we now hold.
  if (delta.counts && typeof delta.counts === 'object') {
    for (const name of ARRAYS) {
      if (typeof delta.counts[name] === 'number' && delta.counts[name] !== out[name].length) {
        throw new Error('merge: ' + name + ' count ' + out[name].length + ' != server ' + delta.counts[name]);
      }
    }
  }

  out.ver = delta.ver;         // the md5 "anything new?" stamp for the next tick
  out.maxts = delta.maxts;     // the cursor for the next delta
  return out;
}

export const _internals = { KEYS, CHILDREN, ARRAYS };
