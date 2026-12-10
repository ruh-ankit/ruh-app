// The printed Karigar report (paper): same premium A4 look approved for the Vendor Report (7 Dec 2026) —
// serif maroon titles, gold hairlines, A4 portrait, pages grow as needed. Only the paper's look lives here.
export const DOC_CSS = `
.vd{font-family:Inter,Arial,sans-serif;font-size:9pt;line-height:1.4;color:#2b2421;font-variant-numeric:tabular-nums}
.vd *{box-sizing:border-box}
.vd .rh{display:flex;align-items:center;gap:12px;padding-bottom:10px;border-bottom:1px solid #b08d57}
.vd .rh img{height:46px;width:auto}.vd .ti small{display:block;font-size:7.5pt;letter-spacing:.14em;color:#8c7a5e}
.vd h1{font-family:'Cormorant Garamond',Lora,Georgia,serif;font-weight:600;font-size:21pt;margin:0;color:#5e1828;line-height:1.1}
.vd .meta{margin-left:auto;text-align:right;display:grid;gap:1px;font-size:8pt;color:#6f655d}.vd .meta b{font-family:'Cormorant Garamond',Lora,Georgia,serif;font-size:14pt;font-weight:600;color:#2b2421}
.vd .lead{font-family:'Cormorant Garamond',Lora,Georgia,serif;font-size:12pt;margin:10px 0;line-height:1.4}
.vd h2{font-family:'Cormorant Garamond',Lora,Georgia,serif;font-weight:600;font-size:13pt;color:#5e1828;margin:13px 0 5px}
.vd h3{font-size:7.5pt;letter-spacing:.1em;color:#8c7a5e;font-weight:600;margin:0 0 6px}
.vd table{width:100%;border-collapse:collapse;table-layout:fixed}
.vd .fig th{font-size:7.5pt;color:#8c7a5e;font-weight:600;text-align:right;padding:0 6px 4px}.vd .fig tbody th{text-align:left;font-size:9pt;color:#2b2421;width:13%}
.vd .fig td{text-align:right;padding:6px;border-top:1px solid #e6dccb;font-size:11pt;font-weight:500}.vd .fig td.hi{color:#5e1828;font-weight:700}
.vd .skc{margin:9px 0 2px;padding:7px 11px;border:1px solid #e6dccb;border-left:3px solid #b08d57;border-radius:5px;background:#fbf7ef;font-size:8.5pt;line-height:1.5}.vd .skc b{color:#5e1828}
.vd .three{display:grid;grid-template-columns:1fr 1.4fr 1fr;gap:10px;margin-top:10px}.vd .three.two3{grid-template-columns:1.5fr 1fr}
.vd .two{display:grid;grid-template-columns:1fr 1fr;gap:16px;break-inside:avoid}.vd .two.one{grid-template-columns:1fr}
.vd .card{border:1px solid #e6dccb;border-radius:6px;padding:9px 11px;break-inside:avoid}
.vd dl{display:grid;grid-template-columns:1fr auto;gap:3px 8px;margin:0}.vd dt{color:#6f655d}.vd dd{margin:0;text-align:right;font-weight:600}
.vd .bar{height:7px;border-radius:4px;background:#efe6d6;overflow:hidden;margin:4px 0 2px}.vd .bar i{display:block;height:100%;background:#a3302b}
.vd .mini th{font-size:7.5pt;color:#8c7a5e;text-align:right;font-weight:600;padding:0 0 2px}.vd .mini td{padding:1.5px 0;text-align:right;font-weight:600}
.vd .mini td:first-child{text-align:left;font-weight:400;color:#6f655d;width:50%;white-space:nowrap}
.vd .t{font-size:8.5pt}.vd .t thead{display:table-header-group}
.vd .t th{font-size:7pt;color:#8c7a5e;font-weight:600;text-align:left;padding:5px 4px;border-bottom:1px solid #b08d57;overflow-wrap:anywhere}
.vd .t td{padding:4px;border-top:1px solid #eee6da;vertical-align:top;overflow-wrap:anywhere}.vd .t tr{break-inside:avoid}
.vd .n{text-align:right!important}.vd .b{font-weight:600}
.vd .grp td{font-family:'Cormorant Garamond',Lora,Georgia,serif;font-size:10.5pt;color:#5e1828;border-top:0;padding-top:9px;border-bottom:1px solid #e6dccb}
.vd .tot td{border-top:1px solid #2b2421;font-weight:700}.vd .tot+.tot td{border-top:0;padding-top:1px}
.vd .st{font-size:7.5pt;font-weight:600;white-space:nowrap}.vd .st.ok{color:#2e7d32}.vd .st.wait{color:#9a5b00}.vd .st.bad{color:#a3302b}
.vd .up{color:#2e7d32;font-weight:600}.vd .down{color:#a3302b;font-weight:600}.vd .mut{color:#6f655d}
.vd .warn{margin:6px 0 0;font-size:7.5pt;color:#a3302b;font-weight:600}
.vd .cmp .me td{background:#f7f1e6;font-weight:700}
.vd .dz{margin-top:13px;break-inside:avoid}
.vd .ph{display:flex;flex-wrap:wrap;align-items:baseline;gap:3px 14px;padding:6px 0 5px;border-top:1.5px solid #5e1828;font-size:8pt;color:#6f655d}
.vd .ph b{font-family:'Cormorant Garamond',Lora,Georgia,serif;font-size:13pt;font-weight:600;color:#5e1828}.vd .ph em{margin-left:auto;font-style:normal}
.vd .nt td{border-top:0;padding:0 4px 6px;font-size:7.5pt;color:#6f655d;line-height:1.55}.vd .nt b{color:#2b2421;font-weight:600}
.vd .sign{display:grid;grid-template-columns:repeat(3,1fr);gap:28px;margin-top:30px;font-size:8pt;color:#6f655d;text-align:center;break-inside:avoid}
.vd .sign i{display:block;border-top:1px solid #8c7a5e;margin-bottom:4px}
`;
