// Owner-only "new look" palette for the staff apps (1–10 of the roll-out), applied only when an owner turns New look on.
// Exempt from the plain-look gate like apps/ba and home_skin (owner premium look); staff default stays plain.
// Pure CSS-variable shift + serif headings + ivory top bar — NO layout change. Scoped under body.ruh-newlook,
// which main.js sets only while one of the allowed apps is open (never the four held for last).
export const LOOK_SKIN = `<style id="look-skin">
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&family=Jost:wght@400;500;600&display=swap');
body.ruh-newlook{--ivory:#F7F1E8;--card:#FFFDF9;--maroon:#5A1B2E;--gold:#80612A;--gold-soft:#F6ECDA;--sand:#EADFCB;--mute:#726A62;font-family:'Jost','Inter','Noto Sans Devanagari','Noto Sans Bengali',system-ui,sans-serif}
body.ruh-newlook .ph-top .ttl{font-family:'Fraunces',Georgia,serif;color:#5A1B2E}   /* PO/Production greeting name serif, matching Home */
body.ruh-newlook h1,body.ruh-newlook h2,body.ruh-newlook h3{font-family:'Fraunces',Georgia,serif;color:#5A1B2E;letter-spacing:-.01em}
body.ruh-newlook .rh-top{background:linear-gradient(180deg,#fff,#FBF4E8)}

body.ruh-newlook .kpi b,body.ruh-newlook .stat b,body.ruh-newlook .big-num{font-family:'Fraunces',Georgia,serif;color:#5A1B2E}
body.ruh-newlook .ph-n b{font-family:'Fraunces',Georgia,serif}   /* Production home KPI tiles — serif numbers, keep each tile's own colour */
body.ruh-newlook .ml-strip b{font-family:'Fraunces',Georgia,serif}   /* Ruh Central app-count KPIs — serif numbers, keep colour */
body.ruh-newlook .sa-hd b{font-family:'Fraunces',Georgia,serif;color:#5A1B2E}   /* Staff account title — serif maroon, like every other app title */
body.ruh-newlook .dt b,body.ruh-newlook .hc-kpi b{font-family:'Fraunces',Georgia,serif}   /* shared dashboard tint tiles (PO etc.) + Health KPI tiles — serif numbers, keep each tile's colour */
body.ruh-newlook .kpi,body.ruh-newlook .stat,body.ruh-newlook .dcard,body.ruh-newlook .ktile,body.ruh-newlook .lc{background:#FFFDF9}
/* soft depth on the premium cards — subtle, no layout change */
body.ruh-newlook .sl-card,body.ruh-newlook .dcard,body.ruh-newlook .stat,body.ruh-newlook .kpi,body.ruh-newlook .ktile,body.ruh-newlook .lc,body.ruh-newlook .acc-grp{box-shadow:0 1px 2px rgba(90,27,46,.05),0 2px 8px rgba(90,27,46,.03);border:1px solid #EFE3CE}
body.ruh-newlook .dcard .kpi{border:0;box-shadow:none;background:transparent;border-radius:0}   /* figures inside a card stay flat (ruh.css .dcard .kpi has no padding): a frame here ran through the words */
body.ruh-newlook .sl-row,body.ruh-newlook .sl-card{background:#FFFDF9}   /* list-row cards cream too, matching the dashboard cards */
/* Sales desktop left rail: was dark maroon (the only app like that) — make it light like every other app's rail */
@media (min-width:900px){
body.ruh-newlook .pm[data-one="sl"] .rh-nav{background:#FFFDF9;border-right:1px solid #EFE3CE}
body.ruh-newlook .pm[data-one="sl"] .rh-nav button{color:#726A62}
body.ruh-newlook .pm[data-one="sl"] .rh-nav button.on{color:#5A1B2E;background:rgba(90,27,46,.08)}
}
</style>`;
