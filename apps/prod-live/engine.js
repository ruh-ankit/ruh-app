// Production engine — copied WORD FOR WORD from the live Production Tracker Code.gs (version v2026-11-29 01:45 IST, lines 986-1282).
// The same file runs on the phone (web/) and on the server (supabase/functions/production), so every number matches the live app.
// Do not edit by hand: re-copy it from the live Code.gs when the live engine changes (docs/DECISIONS.md #33).
export const ENG = (function () {
  function n(v) { v = Number(v); return isFinite(v) ? v : 0; }
  function r(v) { return Math.round(v * 1000) / 1000; }
  var MODE = { 'Part-wise': 'P', 'Parts in, pieces out': 'A', 'Pieces': 'S' };
  function modeOf(SI, s) { return SI[s] ? (MODE[SI[s].mode] || 'P') : 'P'; }
  function ordOf(SI, s) { return SI[s] ? n(SI[s].order) : 9999; }
  function sortStages(SI, list) { return (list || []).slice().sort(function (a, b) { return ordOf(SI, a) - ordOf(SI, b); }); }
  function closedWord(st) { st = String(st || '').toLowerCase(); return st === 'short closed' || st === 'cancelled'; }
  /** "RUH2204", "ruh 2204" and "2204" are the same design. */
  function tidyDesign(v) { return String(v == null ? '' : v).replace(/^\s*ruh[\s\-_.]*(?=\d)/i, '').trim(); }
  function keyOf(stage, cid, lid) { return lid ? stage + '|L|' + lid : stage + '|S|' + cid; }

  /**
   * job:   {no, stages:[...], status, due}
   * cols:  [{id, name, lot, status}]
   * lines: [{id, cid, part, qty, uom, route:[...], status}]
   * moves: [{id, type:'I'|'R', stage, k, cid, lid, qty}]   (qty = effective qty after cancels)
   * holds: [{id, mid, stage, k, cid, lid, qty, st}]        st: On Hold|Accepted|Rework|Rejected|Cancelled
   * SI:    {stageName:{order, mode}}
   */
  function compute(job, cols, lines, moves, holds, SI, today) {
    var U = {}, order = [];
    var jobSt = String(job.status || '').toLowerCase();
    var jobClosed = jobSt === 'force closed' || jobSt === 'cancelled';
    var colMap = {}, lineMap = {};
    cols.forEach(function (c) { colMap[c.id] = c; });
    lines.forEach(function (l) { lineMap[l.id] = l; });
    var pieceStages = sortStages(SI, (job.stages || []).filter(function (s) { return modeOf(SI, s) !== 'P' && !(SI[s] && (SI[s].off || SI[s].active === false) && !moves.some(function (m) { return m.stage === s && Number(m.qty) > 0; })); }));   // 28 Nov 2026: switched-off stages (Finishing / QC / Packing) do not keep a lot open
    var assembleStage = '';
    pieceStages.forEach(function (s) { if (!assembleStage && modeOf(SI, s) === 'A') assembleStage = s; });

    function unit(key, stage, cid, lid, uom) {
      if (!U[key]) {
        U[key] = { key: key, stage: stage, cid: cid, lid: lid, uom: uom, I: 0, R: 0, H: 0, W: 0, X: 0, K: {}, _kn: {} };
        order.push(key);
      }
      return U[key];
    }
    function kar(o, k) {
      // karigar names are matched without caring about capitals / spaces ("SAIFUL ALI" = "Saiful Ali")
      var t = String(k || '').replace(/\s+/g, ' ').trim(), lk = t.toLowerCase(), name = o._kn[lk];
      if (name === undefined) { name = t; o._kn[lk] = t; }
      if (!o.K[name]) o.K[name] = { I: 0, R: 0, H: 0, W: 0, X: 0, T: 0 };
      return o.K[name];
    }
    function keyOf(stage, cid, lid) { return lid ? stage + '|L|' + lid : stage + '|S|' + cid; }

    lines.forEach(function (l) {
      l._route = sortStages(SI, l.route);
      l._route.forEach(function (s) { unit(keyOf(s, l.cid, l.id), s, l.cid, l.id, l.uom || 'PCS'); });
    });
    cols.forEach(function (c) { pieceStages.forEach(function (s) { unit(keyOf(s, c.id, ''), s, c.id, '', 'PCS'); }); });

    var anyMove = false, flagged = [];
    moves.forEach(function (m) {
      var q = n(m.qty); if (q <= 0) return;
      anyMove = true;
      if (m.type === 'I' && m.flag) flagged.push(m);
      var l = m.lid ? lineMap[m.lid] : null;
      var o = unit(keyOf(m.stage, m.cid, m.lid), m.stage, m.cid, m.lid || '', l ? l.uom : 'PCS');
      var b = kar(o, m.k || '');
      if (m.type === 'I') { o.I += q; b.I += q; b.T += n(m.tg); } else { o.R += q; b.R += q; }
    });
    holds.forEach(function (h) {
      var q = n(h.qty); if (q <= 0) return;
      var st = String(h.st || '').toLowerCase(), f = '';
      if (st === 'on hold') f = 'H'; else if (st === 'rework') f = 'W'; else if (st === 'rejected') f = 'X';
      if (!f) return;
      var l = h.lid ? lineMap[h.lid] : null;
      var o = unit(keyOf(h.stage, h.cid, h.lid), h.stage, h.cid, h.lid || '', l ? l.uom : 'PCS');
      o[f] += q; kar(o, h.k || '')[f] += q;
    });

    // Parts given at the assembling stage (Stitch) count as pieces with that karigar: per colour the biggest part (2 sleeves = 1 piece). Only when the colour has a lot size.
    order.slice().forEach(function (key) {
      var o = U[key]; if (!o.lid || modeOf(SI, o.stage) !== 'A') return;
      var l = lineMap[o.lid], c = colMap[o.cid]; if (!l || !c) return;
      var q0 = n(l.qty), l0 = n(c.lot), f0 = 1; if (!(l0 > 0)) return;
      // T1 02:35: fabric (MTR, KG …) counts as pieces of the lot = lot ÷ planned fabric of that part (live pxPer_); PCS pairs: 2 sleeves = 1 piece
      var uu = String(l.uom || 'PCS').toUpperCase();
      if (uu !== 'PCS' && uu !== 'SETS') { if (q0 > 0) f0 = l0 / q0; }
      else if (q0 > 0) { var m0 = Math.round(q0 / l0); if (m0 >= 2 && Math.abs(q0 - m0 * l0) < 0.001) f0 = 1 / m0; }
      var so = unit(keyOf(o.stage, o.cid, ''), o.stage, o.cid, '', 'PCS'); so._pp = so._pp || {};
      // T1 03:10: only whole pieces (20.5 m of a 2 m part = 10 pieces, not 10.25)
      // 10 Dec (audit #3, Ankit's yes): extra fabric (wastage, 210 m for a 200 m plan) is still only the lot's pieces — the fabric of one part
      // never counts as more pieces than the lot, across all its karigars (the extra is trimmed from the biggest holder)
      var vs = {}, tot = 0; Object.keys(o.K).forEach(function (k) { vs[k] = Math.floor(o.K[k].I * f0 + 1e-9); tot += vs[k]; });
      if (uu !== 'PCS' && uu !== 'SETS') { while (tot > l0) { var big = null; Object.keys(vs).forEach(function (k) { if (big === null || vs[k] > vs[big]) big = k; }); var cut = Math.min(vs[big], tot - l0); if (!(cut > 0)) break; vs[big] -= cut; tot -= cut; } }
      Object.keys(vs).forEach(function (k) { var v = vs[k]; if (!so._pp[k] || v > so._pp[k]) so._pp[k] = v; });
    });
    // a "Pieces" give and the parts of the same pieces are one give, not two: per karigar the bigger of the two counts (T1 02:35, JC/26-27/0141)
    // Ip = full pieces given ("Pieces" lines only): the Give screen's full-pieces row counts these; parts have their own rows (T1 03:10)
    order.forEach(function (key) { var so = U[key]; so.Ip = so.I; if (!so._pp) return; Object.keys(so._pp).forEach(function (k) { var v = so._pp[k], b = kar(so, k); if (v > b.I) { so.I = r(so.I + v - b.I); b.I = r(v); } }); delete so._pp; });
    order.forEach(function (key) {
      var o = U[key];
      // Parts given at the assembling stage (Stitch) are used up in the finished sets: they are never "pending" themselves.
      o.used = !!o.lid && modeOf(SI, o.stage) === 'A';
      o.G = r(o.R - o.H - o.W - o.X);
      o.P = o.used ? 0 : r(o.I - o.R + o.W);
      Object.keys(o.K).forEach(function (k) {
        var b = o.K[k]; b.G = r(b.R - b.H - b.W - b.X); b.P = o.used ? 0 : r(b.I - b.R + b.W);
      });
    });

    // availability chains
    lines.forEach(function (l) {
      var prev = null;
      l._route.forEach(function (s) { var o = U[keyOf(s, l.cid, l.id)]; o.avail = prev ? prev.G : n(l.qty); o.need = n(l.qty); prev = o; });
    });
    cols.forEach(function (c) {
      var prev = null;
      pieceStages.forEach(function (s) { var o = U[keyOf(s, c.id, '')]; o.avail = prev ? prev.G : n(c.lot); o.need = n(c.lot); prev = o; });
    });

    var flags = [];
    var res = { units: U, order: order, cols: {}, lines: {}, flags: flags, pieceStages: pieceStages, assemble: assembleStage };

    function closedUnit(o) {
      var c = colMap[o.cid], l = o.lid ? lineMap[o.lid] : null;
      return jobClosed || (c && closedWord(c.status)) || (l && closedWord(l.status));
    }
    order.forEach(function (key) {
      var o = U[key];
      if (o.avail === undefined) o.avail = 0; // movement on a unit outside the route (should not happen)
      o.closed = !!closedUnit(o);
      // parts given at the assembling stage (Stitch) are used in the pieces: never "issued more than ready" (T1 09:15)
      o.exI = o.used ? 0 : r(Math.max(0, o.I - o.avail));
      o.exR = r(Math.max(0, -o.P));
      o.pend = o.closed ? 0 : r(Math.max(0, o.P));
      // 10 Dec (audit #1, Ankit's yes): finished pieces that have come back can no longer be "to give" — a lot given as parts only
      // (no "Pieces" line) is done when its pieces are back
      o.toIssue = o.closed ? 0 : r(Math.max(0, o.avail - (!o.lid && o.Ip !== undefined ? Math.max(o.Ip, o.R) : o.I)));
      // Planned for this stage (lot / part qty) vs given so far: the rest is still due to the karigars of this stage,
      // even when part of it is not back from the earlier stage yet (given in parts is normal).
      if (o.need === undefined) o.need = 0;
      o.due = o.closed ? 0 : r(Math.max(0, o.need - o.I));
      o.left = 0;
    });
    // At the assembling stage, once a colour's sets are all done, leftover parts no longer block.
    if (assembleStage) {
      cols.forEach(function (c) {
        var s = U[keyOf(assembleStage, c.id, '')];
        var setsDone = s && s.toIssue === 0 && s.pend === 0 && s.H === 0;
        if (!setsDone) return;
        lines.forEach(function (l) {
          if (l.cid !== c.id) return;
          var o = U[keyOf(assembleStage, c.id, l.id)];
          if (o && o.toIssue > 0) { o.left = o.toIssue; o.toIssue = 0; }
          if (o) o.due = 0;
        });
      });
    }
    order.forEach(function (key) {
      var o = U[key];
      o.done = o.toIssue === 0 && o.pend === 0 && (o.closed || o.H === 0);
      var where = (o.lid && lineMap[o.lid] ? lineMap[o.lid].part : 'Pieces') + ' · ' + (colMap[o.cid] ? colMap[o.cid].name : '') + ' · ' + o.stage;
      if (o.exI > 0) flags.push({ t: 'excess', cid: o.cid, lid: o.lid, stage: o.stage, q: o.exI, msg: 'Issued ' + o.exI + ' more than ready — ' + where });
      if (o.exR > 0) flags.push({ t: 'excess', cid: o.cid, lid: o.lid, stage: o.stage, q: o.exR, msg: 'Received ' + o.exR + ' more than given — ' + where });
      if (o.X > 0) flags.push({ t: 'reject', cid: o.cid, lid: o.lid, stage: o.stage, q: o.X, msg: 'Rejected ' + o.X + ' — ' + where });
      if (o.H > 0) flags.push({ t: 'hold', cid: o.cid, lid: o.lid, stage: o.stage, q: o.H, msg: o.H + ' on hold for quality — ' + where });
    });
    // marked when given: more than the karigar was to get (red, with the reason) or more than was available (stock short)
    flagged.forEach(function (m) {
      var where = (m.lid && lineMap[m.lid] ? lineMap[m.lid].part : 'Pieces') + ' · ' + (colMap[m.cid] ? colMap[m.cid].name : '') + ' · ' + m.stage + ' · ' + m.k;
      var stock = /stock short/i.test(m.flag);
      // T1 09:15: the extra is what was given above "To give" (60.5 given, 60 to give → 0.5), the reason in normal case
      var over = n(m.tg) > 0 ? r(Math.max(0, n(m.qty) - n(m.tg))) : n(m.qty), why = String(m.flag).replace(/^extra:\s*/i, '');
      if (why === why.toUpperCase()) why = why.charAt(0) + why.slice(1).toLowerCase();
      flags.push({ t: stock ? 'stock' : 'extra', cid: m.cid, lid: m.lid || '', stage: m.stage, q: over, msg: (stock ? 'Stock short' : 'Extra given — ' + why) + ' (' + over + ') — ' + where });
    });

    var allDone = cols.length > 0;
    cols.forEach(function (c) {
      var cDone = true;
      lines.forEach(function (l) {
        if (l.cid !== c.id) return;
        var lDone = true;
        l._route.forEach(function (s) { if (!U[keyOf(s, c.id, l.id)].done) lDone = false; });
        if (closedWord(l.status) || closedWord(c.status) || jobClosed) lDone = true;
        res.lines[l.id] = { done: lDone };
        if (!lDone) cDone = false;
        if (String(l.status || '').toLowerCase() === 'short closed' && n(l.shortQty) > 0)
          flags.push({ t: 'short', cid: c.id, lid: l.id, q: n(l.shortQty), msg: 'Short closed ' + n(l.shortQty) + ' — ' + l.part + ' · ' + c.name + (l.reason ? ' (' + l.reason + ')' : '') });
      });
      pieceStages.forEach(function (s) { if (!U[keyOf(s, c.id, '')].done) cDone = false; });
      if (closedWord(c.status) || jobClosed) cDone = true;
      if (String(c.status || '').toLowerCase() === 'short closed' && n(c.shortQty) > 0)
        flags.push({ t: 'short', cid: c.id, q: n(c.shortQty), msg: 'Short closed ' + n(c.shortQty) + ' pcs — ' + c.name + (c.reason ? ' (' + c.reason + ')' : '') });
      // finished pieces for this colour = good pieces at the last piece stage
      var last = pieceStages.length ? U[keyOf(pieceStages[pieceStages.length - 1], c.id, '')] : null;
      res.cols[c.id] = { done: cDone, ready: last ? last.G : 0 };
      if (!cDone) allDone = false;
    });

    var st;
    if (jobSt === 'force closed') st = 'Force Closed';
    else if (jobSt === 'cancelled') st = 'Cancelled';
    else if (allDone && anyMove) st = 'Completed';
    else if (anyMove) st = 'In Progress';
    else st = 'Open';
    res.status = st;
    res.late = 0;
    if (job.due && today && (st === 'Open' || st === 'In Progress') && job.due < today) {
      res.late = Math.round((Date.parse(today) - Date.parse(job.due)) / 86400000);
      flags.push({ t: 'overdue', q: res.late, msg: res.late + ' day' + (res.late === 1 ? '' : 's') + ' late' });
    }
    if (jobSt === 'force closed') flags.push({ t: 'closed', msg: 'Force closed' + (job.reason ? ': ' + job.reason : '') });
    return res;
  }

  /** Cell for the jobs list: pending at a stage for a colour. */
  function cell(res, stage, cid) {
    var pend = {}, give = {}, any = false, allDone = true;
    res.order.forEach(function (k) {
      var o = res.units[k];
      if (o.stage !== stage || o.cid !== cid) return;
      any = true;
      if (!o.done) allDone = false;
      if (o.used) return; // parts at the assembling stage: the sets tell the story
      var u = o.lid ? o.uom : (stage === res.assemble ? 'SETS' : 'PCS');
      if (o.pend + o.H) pend[u] = r((pend[u] || 0) + o.pend + o.H);
      if (o.toIssue) give[u] = r((give[u] || 0) + o.toIssue);
    });
    if (!any) return { na: true };
    return { done: allDone, pend: pend, give: give, toIssue: Object.keys(give).length ? 1 : 0 };
  }


  /* ---------- consistent English: whatever staff type, the sheet and the challans read the same ---------- */
  /** Tidies a typed note: single spaces, no space before , . ; : ! ?, one space after , ; : ! ?, capital first letter. */
  var CAPS = true;
  function setStyle(v) { CAPS = !/^norm/i.test(String(v || '')); }
  function tidyText(t) {
    t = String(t === undefined || t === null ? '' : t).replace(/[\u200B-\u200D\uFEFF]/g, '').replace(/\s+/g, ' ').trim();
    if (!t) return t;
    // links, emails and file IDs keep their exact letters (common point 9: IDs are case-sensitive)
    var keep = [];
    t = t.replace(/(?:https?:\/\/|www\.)\S+|[\w.+-]+@[\w-]+\.[\w.]+|\b(?=[A-Za-z0-9_-]*[a-z])(?=[A-Za-z0-9_-]*[A-Z0-9])[A-Za-z0-9_-]{20,}\b/g, function (m) { keep.push(m); return '\u0001' + (keep.length - 1) + '\u0002'; });
    if (CAPS) t = t.toUpperCase();
    t = t.replace(/\s+([,.;:!?])/g, '$1').replace(/([,;:!?])(?=[^\s\d,;:!?.)\u0001])/g, '$1 ').replace(/([,;:!?.])\1+/g, '$1');
    t = t.replace(/\(\s+/g, '(').replace(/\s+\)/g, ')');
    if (!/^\u0001/.test(t)) t = t.charAt(0).toUpperCase() + t.slice(1);
    return t.replace(/\u0001(\d+)\u0002/g, function (m, i) { return keep[+i]; });
  }
  /** Tidies a name: "dusty  pink" → "Dusty Pink", "b+a" → "B + A", "bns" → "BNS"; design numbers in capitals. */
  function tidyName(v, col) {
    v = tidyText(v).replace(/\s*([+&])\s*/g, ' $1 ').replace(/\s*\/\s*/g, ' / ').replace(/\s+/g, ' ').trim();
    if (CAPS || col === 'Design' || col === 'UOM' || col === 'Slip Type') return v.toUpperCase();
    var ABBR = { AC: 1, DP: 1, QC: 1, OG: 1, NH: 1, SK: 1, BNS: 1, FBSD: 1, BKC: 1, SKC: 1, UV: 1, PVC: 1, PU: 1, XL: 1, XXL: 1, PCS: 1, MTR: 1, MTRS: 1 };
    return v.replace(/[A-Za-z0-9"']+/g, function (w) {
      if (/\d/.test(w) || ABBR[w.toUpperCase()]) return w.toUpperCase();
      if (w.length === 1 || !/[aeiouyAEIOUY]/.test(w) || (w.length === 2 && w === w.toUpperCase())) return w.toUpperCase();
      return w.charAt(0).toUpperCase() + w.slice(1).toLowerCase();
    });
  }
  function nameKey(v) { return String(v || '').toLowerCase().replace(/[^a-z0-9+]/g, ''); }

  /**
   * What one design has at a stage, across all its open lots (oldest first).
   * lots: [{job, cols, lines, res}] (res = compute(...)). Returns [{key, ck, pk, colour, part, fabric, uom, sets, chunks:[{no, date, cid, lid, ready, ext, K, I, G}]}].
   * Giving: ready = what can be given now. A part whose last stage is earlier can move on to this stage (ext = the stage is added to it).
   * Getting back: K = what each karigar has (P = pending).
   */
  function slipUnits(lots, stage, type, SI) {
    var mode = modeOf(SI, stage), ord = ordOf(SI, stage), out = {}, keys = [];
    function add(key, info, chunk) { if (!out[key]) { info.key = key; info.chunks = []; out[key] = info; keys.push(key); } out[key].chunks.push(chunk); }
    lots.forEach(function (b) {
      var U = b.res.units, jstages = sortStages(SI, b.job.stages || []);
      b.cols.forEach(function (c) {
        if (closedWord(c.status)) return;
        var ck = nameKey(c.name);
        if (mode === 'P' || (mode === 'A' && type === 'I')) {
          b.lines.forEach(function (l) {
            if (l.cid !== c.id || closedWord(l.status)) return;
            var route = sortStages(SI, l.route), o = U[keyOf(stage, c.id, l.id)], ready = 0, ext = false;
            if (route.indexOf(stage) >= 0) { if (!o) return; ready = o.toIssue; }
            else {
              if (type === 'R') return;
              var last = route[route.length - 1];
              if (last && ordOf(SI, last) >= ord) return;
              var lo = last ? U[keyOf(last, c.id, l.id)] : null;
              if (lo && lo.used) return;
              ready = lo ? Math.max(0, lo.G) : n(l.qty); ext = true;
            }
            add(ck + '|' + nameKey(l.part), { ck: ck, pk: nameKey(l.part), colour: c.name, part: l.part, fabric: l.fabric || '', uom: l.uom || 'PCS', sets: false },
              { no: b.job.no, date: b.job.date, cid: c.id, lid: l.id, ready: r(ready), ext: ext, K: o ? o.K : {}, I: o ? o.I : 0, G: o ? o.G : 0, need: o && o.need !== undefined ? n(o.need) : n(l.qty) });
          });
        }
        if (mode !== 'P') {
          var so = U[keyOf(stage, c.id, '')], sready = 0, sext = false;
          if (jstages.indexOf(stage) >= 0) { if (!so) return; sready = so.toIssue; }
          else {
            if (type === 'R') return;
            var ps = jstages.filter(function (s) { return modeOf(SI, s) !== 'P'; });
            if (ps.some(function (s) { return ordOf(SI, s) > ord; })) return;
            var prev = ps[ps.length - 1], po = prev ? U[keyOf(prev, c.id, '')] : null;
            sready = po ? Math.max(0, po.G) : n(c.lot); sext = true;
          }
          add(ck + '|', { ck: ck, pk: '', colour: c.name, part: '', fabric: '', uom: 'PCS', sets: true },
            { no: b.job.no, date: b.job.date, cid: c.id, lid: '', ready: r(sready), ext: sext, K: so ? so.K : {}, I: so ? so.I : 0, Ip: so ? (so.Ip !== undefined ? so.Ip : so.I) : 0, G: so ? so.G : 0, need: so && so.need !== undefined ? n(so.need) : n(c.lot) });
        }
      });
    });
    return keys.map(function (k) { return out[k]; });
  }
  /** What a karigar still has of one chunk (names matched without caring about capitals). */
  function kPend(K, k) {
    var lk = String(k || '').replace(/\s+/g, ' ').trim().toLowerCase(), t = 0;
    Object.keys(K || {}).forEach(function (x) { if (x.toLowerCase() === lk) t += Math.max(0, n(K[x].P)); });
    return r(t);
  }
  return { setStyle: setStyle, tidyText: tidyText, tidyName: tidyName, nameKey: nameKey, compute: compute, cell: cell, modeOf: modeOf, sortStages: sortStages, slipUnits: slipUnits, kPend: kPend, tidyDesign: tidyDesign, ordOf: ordOf, keyOf: function (s, c, l) { return l ? s + '|L|' + l : s + '|S|' + c; } };
})();
// ENGINE END

