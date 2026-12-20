// Owner-only "new look" skin for the Ruh Home, injected by main.js only when the owner turns it on (off by default).
// Exempt from the plain-look gate like apps/ba (owner's premium look); the staff Home default stays plain.
export const HOME_SKIN = `<style id="hm-skin">
@import url('https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,500;9..144,600&display=swap');
.hm-newlook{--mute:#726A62}   /* darker secondary text for AA contrast (covers Home + Owner's Desk) */
.hm-newlook .hm{background:#F7F1E8}
.hm-newlook .hm-top{background:linear-gradient(180deg,#fff,#FBF4E8)}
.hm-newlook .hm-hi{font-family:'Fraunces',Georgia,serif;font-weight:600;color:#5A1B2E;letter-spacing:-.01em}
.hm-newlook .hm-date{color:#9A7634}
.hm-newlook .hm-lbl{color:#9A7634;font-weight:600;letter-spacing:.04em}
.hm-newlook .hm-tile{background:#FFFDF9;border:1px solid #EADFCB;border-radius:18px;box-shadow:0 2px 12px rgba(90,27,46,.05)}
.hm-newlook .hm-ic{background:#F6ECDA;color:#5A1B2E}
.hm-newlook .hm-ln{color:#9A8C78}
.hm-newlook .hm-sum{background:#FFFDF9;border:1px solid #EADFCB;border-radius:16px}
.hm-newlook .hm-sum b{font-family:'Fraunces',Georgia,serif;color:#5A1B2E}
.hm-newlook .hm-sum.rose{background:linear-gradient(180deg,#fff,#FBEFEF);border-color:#E8CFD0}
.hm-newlook .hm-sc{background:#FFFDF9;border:1px solid #EADFCB;border-radius:14px}
.hm-newlook .hm-sc-ic{background:#F6ECDA;color:#5A1B2E}
.hm-newlook .hm-sc-go{color:#B88A4A}
.hm-newlook .hm-find-row input{border-color:#EADFCB;background:#fff}
.hm-newlook .hm-find-row button{background:linear-gradient(180deg,#5A1B2E,#3A1019);border:none;color:#F6E9D2}
.hm-newlook .hm-appr{background:linear-gradient(135deg,#5A1B2E,#3A1019)}
.hm-newlook .hm-job{background:#FFFDF9;border-color:#EADFCB}
.hm-newlook .hm-job-ic{background:#F6ECDA;color:#5A1B2E}
</style>`;
