// LOOK KIT — shared pieces for a Home page, written once: band (lk-band, lk-bl), pill buttons (lk-hero, lk-soft), do-next cards (lk-h3, lk-do, lk-dc),
// tiles (.lk .dtints), list rows (lk-row, lk-kr, lk-av, lk-kn, lk-bar). The page wrapper carries class "lk". No app name and no company name in here.
// Used by Purchase Order Home (30 Dec 2026). Production Home still carries its own copy until it is next opened.
export const KIT_CSS = `.lk-hero{display:flex;gap:10px;align-items:center}.lk-hero button{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 20px;border-radius:24px;font-weight:600}.lk-soft{background:#E6EFE9;color:var(--maroon);border:0}.lk .dtints{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px}.lk .dtints .dt{min-height:96px;padding:16px 18px;border-radius:16px;align-items:flex-start;justify-content:space-between}.lk .dtints .dt b{font-size:30px;line-height:1}.lk-row{display:flex;align-items:center;gap:12px;padding:10px 0;border-top:1px solid var(--line,#DCD9CA)}.lk-row:first-of-type{border-top:0}.lk-row img{width:44px;height:54px;object-fit:cover;border-radius:10px;flex:none}
.lk-band{background:var(--maroon-deep);border-radius:18px;padding:22px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;justify-content:space-between}
.lk-bl{flex:1 1 280px;min-width:0;display:grid;gap:8px}.lk-bl>small{color:#A9B2AD;font-weight:600;font-size:13px}
.lk .lk-band .sm-brief{background:none;border:0;padding:0;box-shadow:none}.lk .lk-band .sm-brief p{font-size:24px;line-height:1.25;color:#fff}.lk .lk-band .sm-brief small{color:#A9B2AD}
.lk .lk-band .sm-brief .chip{background:transparent!important;border:1px solid rgba(246,242,232,.5);color:#fff!important}
.lk .lk-band .lk-hero button{border-radius:999px;box-shadow:none}.lk .lk-band .lk-hero .btn-main{background:#fff!important;color:var(--maroon-deep)!important;border:0}
.lk .lk-band .lk-hero .lk-soft{background:transparent!important;color:#fff!important;border:1px solid rgba(246,242,232,.5)}
.lk-h3{font-size:15px;font-weight:600;margin:4px 0 -4px;color:#14211E}
.lk-do{display:grid;gap:12px;grid-template-columns:repeat(auto-fit,minmax(150px,1fr))}
.lk-dc{display:flex;flex-direction:column;gap:4px;text-align:left;background:#fff;border:1px solid #F1EDE2;border-radius:16px;padding:16px;font:inherit;color:inherit;cursor:pointer;min-height:0}
.lk .lk-dc,.lk .lk-dc.red,.lk .lk-dc.amber{background:#fff}
.lk-dc b{font-size:26px;font-weight:600;line-height:1.1}.lk-dc.red b{color:#A8322A}.lk-dc.amber b{color:#9A4D08}
.lk-dc strong{font-size:15px;font-weight:600}.lk-dc span{font-size:13px;color:#56645F;flex:1}
.lk-dc em{font-style:normal;margin-top:8px;min-height:40px;display:flex;align-items:center;justify-content:center;text-align:center;border-radius:999px;border:1px solid #F3EADB;color:var(--maroon);font-weight:600;font-size:14px}
.lk-dc:first-child em{background:var(--maroon);border-color:var(--maroon);color:#fff}
.lk-kr{display:grid;grid-template-columns:36px 1fr auto;gap:12px;align-items:center;width:100%;background:none;border:0;border-top:1px solid var(--line,#DCD9CA);border-radius:0;padding:10px 0;min-height:56px;font:inherit;color:inherit;cursor:pointer;text-align:left}
.lk-kr:first-of-type{border-top:0}
.lk-av{width:36px;height:36px;border-radius:99px;background:#F6F2E8;color:var(--maroon);font-weight:600;display:flex;align-items:center;justify-content:center}
.lk-kn{font-weight:600;display:grid;gap:6px;min-width:0}.lk-bar{display:block;height:5px;border-radius:99px;background:#F1EDE2}.lk-bar span{display:block;height:5px;border-radius:99px;background:#A8322A}
.lk-kr b{color:#A8322A;font-weight:600;white-space:nowrap}`;
