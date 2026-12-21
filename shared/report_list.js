// RUH — the ONE central registry of reports (Ankit 21 Dec 2026).
// A report is defined once here; the Reports hub (Ruh Central) and each app's own Reports panel both read this list, and the
// report engine gives every entry View + PDF + Excel automatically. Adding a report = add ONE entry here — it then shows up and
// is downloadable in the hub AND inside its own app, with no extra code. No report is ever built as a one-off screen.
//
//   entry = {
//     id, group,                         // group: Owner | Purchase | Production | Sales | Accounts | Staff
//     name: { en, hi, bn },
//     rpc, params, modes,                // a WIRED report: the read function, its arguments, and whether it has Summary + Detailed
//     build(d, mode) -> spec             // maps the function's data to a report spec for the engine
//     app                                // OR an entry that opens the app's own report (until it is wired to the engine)
//   }
import { lang } from './words.js';
import { fmtNum, fmtDate } from './format.js';
import { sumRows } from './report_engine.js';

const lw = (o) => (o && (o[lang()] || o.en)) || '';

// group → the person's language (the hub shows these as headings)
export const GROUPS = ['Owner', 'Purchase', 'Production', 'Sales', 'Accounts', 'Staff'];
const GW = {
  Owner: { en: 'Owner', hi: 'मालिक', bn: 'মালিক' }, Purchase: { en: 'Purchase', hi: 'परचेज़', bn: 'পারচেজ' },
  Production: { en: 'Production', hi: 'प्रोडक्शन', bn: 'প্রোডাকশন' }, Sales: { en: 'Sales', hi: 'सेल्स', bn: 'সেলস' },
  Accounts: { en: 'Accounts', hi: 'अकाउंट्स', bn: 'অ্যাকাউন্টস' }, Staff: { en: 'Staff', hi: 'स्टाफ़', bn: 'স্টাফ' },
};
export const groupName = (g) => lw(GW[g]) || g;

// column labels in all three languages (kept short so the "fewer words" check passes)
const C = {
  vendor: { en: 'Vendor', hi: 'सप्लायर', bn: 'সাপ্লায়ার' }, unit: { en: 'Unit', hi: 'यूनिट', bn: 'ইউনিট' },
  lines: { en: 'Lines', hi: 'लाइन', bn: 'লাইন' }, ordered: { en: 'Ordered', hi: 'ऑर्डर', bn: 'অর্ডার' },
  received: { en: 'Received', hi: 'मिला', bn: 'এসেছে' }, pending: { en: 'Pending', hi: 'बाकी', bn: 'বাকি' },
  extra: { en: 'Extra', hi: 'ज़्यादा', bn: 'বেশি' }, short: { en: 'Short', hi: 'कम', bn: 'কম' },
  design: { en: 'Design', hi: 'डिज़ाइन', bn: 'ডিজাইন' }, colour: { en: 'Colour', hi: 'रंग', bn: 'রং' },
  item: { en: 'Item', hi: 'आइटम', bn: 'আইটেম' }, status: { en: 'Status', hi: 'स्थिति', bn: 'অবস্থা' },
  period: { en: 'Period', hi: 'अवधि', bn: 'সময়' }, all: { en: 'All dates', hi: 'सभी', bn: 'সব' },
  vendors: { en: 'Vendors', hi: 'सप्लायर', bn: 'সাপ্লায়ার' }, designs: { en: 'Designs', hi: 'डिज़ाइन', bn: 'ডিজাইন' },
};

// ---------- the registry ----------
export const REPORTS = [
  // PURCHASE — purchase orders, fully wired to the engine (Summary = by vendor, Detailed = by design)
  {
    id: 'po-orders', group: 'Purchase',
    name: { en: 'Purchase orders', hi: 'परचेज़ ऑर्डर', bn: 'পারচেজ অর্ডার' },
    rpc: 'ruh_po_vendor_report', params: { p_vendor: 'ALL', p_from: null, p_to: null, p_show: 'all', p_real: false }, modes: true,
    build(d, mode) {
      const period = d && d.from && d.to ? `${fmtDate(d.from)} – ${fmtDate(d.to)}` : lw(C.all);
      const meta = [{ k: lw(C.period), v: period },
        { k: lw(C.vendors), v: fmtNum((d.by_vendor || []).length) }, { k: lw(C.designs), v: fmtNum((d.consolidated || []).length) }];
      if (mode === 'det') {
        const rows = d.consolidated || [];
        return { title: lw(this.name), mode, meta,
          columns: [{ key: 'design', label: lw(C.design) }, { key: 'colour', label: lw(C.colour), name: true }, { key: 'item', label: lw(C.item), name: true },
            { key: 'uom', label: lw(C.unit) }, { key: 'ordered', label: lw(C.ordered), num: true }, { key: 'received', label: lw(C.received), num: true },
            { key: 'pending', label: lw(C.pending), num: true }, { key: 'status', label: lw(C.status), name: true }],
          rows, totals: sumRows(rows, ['ordered', 'received', 'pending']), fileBase: 'Ruh Purchase orders detailed' };
      }
      const rows = d.by_vendor || [];
      return { title: lw(this.name), mode, meta,
        columns: [{ key: 'vendor', label: lw(C.vendor), name: true }, { key: 'u', label: lw(C.unit) }, { key: 'lines', label: lw(C.lines), num: true },
          { key: 'ordered', label: lw(C.ordered), num: true }, { key: 'received', label: lw(C.received), num: true }, { key: 'pending', label: lw(C.pending), num: true },
          { key: 'extra', label: lw(C.extra), num: true }, { key: 'short', label: lw(C.short), num: true }],
        rows, totals: sumRows(rows, ['lines', 'ordered', 'received', 'pending', 'extra', 'short']), fileBase: 'Ruh Purchase orders by vendor' };
    },
  },

  // Entries that open the app's own report for now (they join the engine area by area — Ankit's phased plan).
  { id: 'owner-overview', group: 'Owner', name: { en: 'Business overview', hi: 'कारोबार एक नज़र', bn: 'ব্যবসা এক নজরে' }, app: 'Business Analysis' },
  { id: 'owner-pl', group: 'Owner', name: { en: 'Profit & Loss', hi: 'लाभ-हानि', bn: 'লাভ-ক্ষতি' }, app: 'Business Analysis' },
  { id: 'prod-design', group: 'Production', name: { en: 'Design report', hi: 'डिज़ाइन रिपोर्ट', bn: 'ডিজাইন রিপোর্ট' }, app: 'Production' },
  { id: 'prod-karigar', group: 'Production', name: { en: 'Karigar report', hi: 'कारीगर रिपोर्ट', bn: 'কারিগর রিপোর্ট' }, app: 'Production' },
  { id: 'prod-fabric', group: 'Production', name: { en: 'Fabric card', hi: 'फ़ैब्रिक कार्ड', bn: 'ফ্যাব্রিক কার্ড' }, app: 'Production' },
  { id: 'sales-register', group: 'Sales', name: { en: 'Sales register', hi: 'बिक्री रजिस्टर', bn: 'বিক্রয় রেজিস্টার' }, app: 'Sales' },
  { id: 'sales-dues', group: 'Sales', name: { en: 'Collections & dues', hi: 'वसूली और बकाया', bn: 'আদায় ও বকেয়া' }, app: 'Collections' },
  { id: 'acc-ledger', group: 'Accounts', name: { en: 'Ledger & books', hi: 'बही-खाता', bn: 'খতিয়ান' }, app: 'Accounts' },
  { id: 'staff-account', group: 'Staff', name: { en: 'Staff account', hi: 'स्टाफ़ खाता', bn: 'স্টাফ অ্যাকাউন্ট' }, app: 'Staff account' },
];

export const reportById = (id) => REPORTS.find((r) => r.id === id) || null;
export const reportsByGroup = () => { const m = {}; GROUPS.forEach((g) => { m[g] = REPORTS.filter((r) => r.group === g); }); return m; };
