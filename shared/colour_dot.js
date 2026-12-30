// Colour names as colours (Ankit 19 Dec 2026): a chip that names a cloth colour shows that colour, so it is seen at a glance.
// Known Ruh colour names → a shade. A name that is not here gets the Ruh maroon. Words on the chip turn white on a dark shade.
const HEX = {
  RANI: '#D81B7A', PINK: '#F06292', 'BABY PINK': '#F8BBD0', 'HOT PINK': '#E91E63', MAGENTA: '#C2185B', GAJRI: '#F26D6D', PEACH: '#FFCBA4', ONION: '#C98A9B',
  RED: '#C62828', MAROON: '#6A1B2D', CHERRY: '#9B1B30', WINE: '#5E1224', RUST: '#B5521B', ORANGE: '#EF6C00',
  YELLOW: '#F9D423', MUSTARD: '#D4A017', LEMON: '#F4E04D', GOLD: '#C9A227', HALDI: '#E3A700', BASANTI: '#F4C430',
  GREEN: '#2E7D32', MEHENDI: '#7A8B2A', LIRIL: '#7BC043', 'BOTTLE GREEN': '#0B5D3B', 'SEA GREEN': '#2E9E8F', PISTA: '#B5D99C', OLIVE: '#708238',
  RAMA: '#0E8C8C', FIROZA: '#1FB5C9', SKY: '#7EC8E3', 'SKY BLUE': '#7EC8E3', BLUE: '#1E5AA8', NAVY: '#1B2A56', 'NAVY BLUE': '#1B2A56', 'ROYAL BLUE': '#2447B5', TEAL: '#00796B',
  PURPLE: '#6A1B9A', LAVENDER: '#B39DDB', VIOLET: '#5E35B1', MAUVE: '#B784A7',
  BLACK: '#1F1F1F', GREY: '#8A8A8A', GRAY: '#8A8A8A', WHITE: '#FFFFFF', 'OFF WHITE': '#F5F0E6', CREAM: '#F3E5C0', BEIGE: '#E0CDA9', TUSSAR: '#C8A66B', BROWN: '#6D4C2F', COFFEE: '#4E342E',
  RFD: '#F7F3EA', DYABLE: '#F7F3EA', DYEABLE: '#F7F3EA',
};
const key = (s) => String(s ?? '').trim().toUpperCase().replace(/\s+/g, ' ');
/** the shade of a colour name ('' when the name is not a known colour) */
export const colourHex = (name) => HEX[key(name)] || '';
/** true when white words read better on this shade */
export function isDark(hex) {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex || ''); if (!m) return true;
  const n = parseInt(m[1], 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255;
  return (r * 299 + g * 587 + b * 114) / 1000 < 150;
}
/** inline style of a chip filled with the colour it names (unknown names: Ruh maroon) */
export function colourChipStyle(name) {
  const h = colourHex(name) || '#6A1B2D', dark = isDark(h);
  return `background:${h};color:${dark ? '#fff' : '#2a1a14'};border:1.5px solid ${dark ? h : '#cdbfa8'};font-weight:600`;
}
