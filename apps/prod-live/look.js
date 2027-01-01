// Production — screen look only (Ruh Look Spec, 1 Dec 2026). No data, no saves: just how the screens sit.
// Uses the shared colours / cards / rail from web/shared/ruh.css (L1 owns those); everything here is scoped to .pr-* so no other app changes.
export const PR_CSS = `.testband.pr-tl{background:var(--red-2);color:var(--on-brand);font-weight:600;text-align:center;padding:6px 10px;border-radius:0}

.pr-main{max-width:1100px;margin:0 auto;padding:20px 24px 32px;display:grid;gap:14px;align-content:start;min-width:0}
.pr-head{display:flex;align-items:center;gap:12px;min-height:44px}
.pr-head h1{flex:1;font:600 20px/1.25 var(--sans);color:var(--ink);min-width:0}
.pr-go{display:inline-flex;align-items:center;gap:8px;min-height:44px;padding:0 20px;white-space:nowrap}
.pr-find{display:flex;gap:8px;align-items:center}
.pr-s{position:relative;flex:1;min-width:0;display:block}
.pr-s .ic{position:absolute;left:14px;top:50%;transform:translateY(-50%);color:var(--mute);pointer-events:none}
.pr-s input{width:100%;padding-left:42px;background:var(--card)}
.pr-fb{position:relative;display:inline-flex;align-items:center;gap:6px;background:var(--card);color:var(--ink);border:1px solid var(--sand);border-radius:12px;padding:0 14px;flex:none}
.pr-fb.on{color:var(--maroon);border-color:var(--maroon)}
.pr-fb i{position:absolute;top:6px;right:6px;width:8px;height:8px;border-radius:50%;background:var(--maroon)}
.pr-fr{margin-top:-4px}
.pr-body{display:grid;gap:10px;min-width:0}
.pr-body>b,.pr-body .pr-sec{font:600 13px var(--sans);color:var(--mute);margin:10px 2px 0}
.pr-body>b:first-child{margin-top:0}
.pr-body>p,.pr-body>small.muted{margin:0}
.pr-body>p{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:22px 16px;text-align:center;color:var(--mute)}
.pr-empty{background:var(--card);border-radius:12px;box-shadow:var(--shadow);padding:28px 16px;display:grid;gap:14px;justify-items:center;text-align:center}
.pr-empty p{margin:0;color:var(--mute)}
.pr-body .lc{border-radius:12px;padding:14px 18px}
.pr-g>.lc-1 .lc-t b:first-child{color:var(--ink)}
.pr-body .lc-t:hover,.pr-body .lc-t:focus{background:transparent}
.pr-g.open .lc-t b:first-child{color:var(--maroon)}
.pr-rows{display:grid;margin-top:4px}
.pr-row,.pr-row1{display:flex;gap:10px;align-items:flex-start;padding:10px 0 10px 10px;border-top:1px solid var(--line);margin-left:-10px;min-width:0}
.pr-row.late,.pr-row1.late{box-shadow:inset 3px 0 0 var(--red)}
.pr-row1.shut{opacity:.6}
.pr-row1{display:block;padding-left:12px}
.pr-rt{flex:1;min-width:0;display:block;overflow-wrap:anywhere;line-height:1.45}
.pr-rt small{display:block}
.pr-rt small,.pr-row1 small{color:var(--mute);font-size:12.5px}
.pr-rq{display:grid;justify-items:end;gap:4px;text-align:right;white-space:nowrap}
.pr-rq small{color:var(--mute);font-size:12px}
.pr-body .lc-1 .btn-main{background:var(--card);color:var(--maroon);box-shadow:inset 0 0 0 1.5px var(--maroon)}
.pr-body .lc-1 .btn-main:hover{background:var(--gold-soft)}
.pr-nav .pr-gap{display:none}.pr-sg .pr-ponly{display:none}.pr-sub{background:var(--card);box-shadow:inset 0 0 0 1.5px var(--maroon);min-height:38px}
.pr-body .row2{display:flex;gap:8px;flex-wrap:wrap}
.pr-body table{font-size:13px;font-variant-numeric:tabular-nums}
.pr-body th{font:500 12px var(--sans);color:var(--mute);text-align:left}
.pr-body td.n,.pr-body th.n{text-align:right}
.pr-body .jv{border-top:1px solid var(--line);margin-top:4px;padding-top:4px}
.pr-body .jcard{border-top:0!important}
.pr-body .card{border-radius:12px}
.pr-body .msg.ok{background:var(--green-soft);color:var(--green);border-radius:12px;padding:10px 14px}
.pr-body details.pr-flt>summary{list-style:none;cursor:pointer;display:inline-flex;align-items:center;gap:6px;min-height:40px;padding:0 14px;border-radius:12px;background:var(--card);border:1px solid var(--sand);color:var(--ink);font-size:13px}
.pr-body details.pr-flt>summary::-webkit-details-marker{display:none}
.pr-body details.pr-flt>summary b{color:var(--maroon)}
.pr-body details.pr-flt[open]>summary{border-color:var(--maroon)}
.pr-body details.pr-flt>.bar{margin-top:8px}
.pr-sk{height:72px;border-radius:12px;background:linear-gradient(90deg,var(--card) 25%,var(--tint) 50%,var(--card) 75%);background-size:200% 100%;animation:pr-sk 1.2s infinite linear;box-shadow:var(--shadow)}
@keyframes pr-sk{from{background-position:200% 0}to{background-position:-200% 0}}
.pr-nav hr{border:0;border-top:1px solid var(--line);margin:6px 8px;width:auto}
.pr-shade{position:fixed;inset:0;z-index:20;background:rgba(34,27,24,.28)}
.pr-sheet{position:fixed;left:8px;right:8px;bottom:calc(8px + env(safe-area-inset-bottom));z-index:21;background:var(--card);border-radius:16px;box-shadow:var(--shadow);padding:12px 12px 16px;display:grid;gap:8px;animation:rh-in .18s var(--ease)}
.pr-pair{display:flex;flex-wrap:wrap;gap:8px;margin:0 0 12px}.pr-gh{margin:0 0 6px 6px;font-size:12px;font-weight:600;color:var(--gold,var(--gold))}.pr-sgw{display:block}
.pr-sh{display:flex;align-items:center;justify-content:space-between;padding-left:6px}
.pr-sh button{min-width:40px;padding:0;color:var(--mute)}
.pr-sg{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:8px}
.pr-sg button{position:relative;display:grid;place-items:center;gap:4px;min-height:76px;border-radius:12px;background:var(--ivory);color:var(--ink);font-size:12.5px;padding:8px 4px;text-align:center;line-height:1.2}
.pr-sg button .ic{color:var(--maroon)}
.pr-sg button.on{background:var(--gold-soft);box-shadow:inset 0 0 0 1.5px var(--maroon)}
.pr-sg button i{position:absolute;top:6px;right:8px;font-style:normal;font-size:10px;min-width:16px;height:16px;line-height:16px;border-radius:8px;background:var(--maroon);color:var(--on-brand);padding:0 4px}
/* Give / Receive slip */
.pr-bk{margin-left:auto}
.pr-st{font:600 20px/1.25 var(--sans);margin:4px 0}
.pr-pick{display:grid;grid-template-columns:1fr 1fr;gap:12px;margin-top:8px}
.pr-pick button{display:grid;place-items:center;gap:10px;min-height:150px;border-radius:16px;background:var(--card);box-shadow:var(--shadow);color:var(--ink);font-size:17px}
.pr-pick button .ic{width:56px;height:56px;padding:14px;border-radius:50%;background:var(--maroon);color:var(--on-brand)}
.pr-pick button:hover{background:var(--card);box-shadow:var(--shadow),inset 0 0 0 1.5px var(--maroon)}
.pr-slip>.label{margin:6px 2px -4px}
.pr-slip .card{border-radius:12px}
.pr-slip #sv{position:sticky;bottom:calc(10px + env(safe-area-inset-bottom));z-index:5}
@media (min-width:900px){
  .pr-nav{overflow-y:auto;padding-top:68px;width:84px}
  .pr-nav button{min-height:52px;gap:2px;padding:5px 2px;flex:none}
  .pr-nav button span{position:static;transform:none;opacity:1;background:none;color:inherit;padding:0;font-size:10.5px;line-height:1.15;white-space:normal;text-align:center;pointer-events:none;max-width:76px;overflow-wrap:anywhere}
  .pr-nav .pr-x:not(.pr-q){display:none}
  .pr-sheet{animation:none;left:50%;right:auto;bottom:auto;top:50%;transform:translate(-50%,-50%);width:min(760px,calc(100vw - 140px));padding:18px 20px 22px;gap:14px}
  .pr-sheet .pr-sg{grid-template-columns:repeat(5,minmax(0,1fr))}
  .pr-sgw.pr-ponly{display:none}
  body:has(.pr-nav) .rh-b{padding-left:100px}
  body:has(.pr-nav) main.pr-main{padding-left:108px!important;max-width:1208px}
}
@media (max-width:899px){
  .pr-nav .pr-x{display:none}
  .pr-sg .pr-ponly{display:grid}
  .pr-main{padding:14px 12px 110px!important}
  .pr-go{position:fixed;left:50%;right:auto;transform:translateX(-50%);bottom:calc(30px + env(safe-area-inset-bottom));z-index:8;width:48px;height:48px;min-height:48px;padding:0;border-radius:50%;justify-content:center;box-shadow:0 6px 16px rgba(107,30,46,.3)}
  .pr-go span{display:none}
  .pr-nav.pr-hasmid .pr-p{display:none}
  .pr-nav .pr-gap{display:grid;align-content:end;justify-items:center;flex:1;min-width:56px;padding:0 0 6px;font-size:10px;line-height:1.1;white-space:normal;overflow-wrap:anywhere;font-weight:600;color:var(--maroon);text-align:center;cursor:pointer}
  .pr-nav .pr-m.onp{color:var(--maroon)}
  .pr-body .lc{padding:12px 14px}
}
@media (max-width:420px){ .pr-fb span{display:none} .pr-fb{padding:0 12px} }
`;
