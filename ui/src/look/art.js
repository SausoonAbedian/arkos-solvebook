import { LU } from "./icons.js";
export const K = 37.8;
export const n3 = (v) => +v.toFixed(3);
export const calmly = matchMedia("(prefers-reduced-motion:reduce)").matches;
const range = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join("");
const OWN = {
  sel: '<path d="M6 3.5l12.6 7.3-5.7 1.4-2.6 5.5z"/>',
  grp: '<path d="M3.5 7.5v-4h4M16.500 3.5h4v4M20.500 16.500v4h-4M7.500 20.500h-4v-4"/><circle cx="10" cy="10" r="3.200"/><rect x="11.500" y="11.500" width="6" height="5.500" rx=".6"/>',
  pt: '<circle cx="12" cy="12" r="2.600" fill="currentColor" stroke="none"/><path d="M12 4.500v3M12 16.500v3M4.500 12h3M16.500 12h3"/>',
  seg: '<path d="M6.500 17.500l11-11"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>',
  circ: '<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',
  rect: '<rect x="3" y="6" width="18" height="12" rx=".6"/>',
  tri: '<path d="M12 4.500l9 15H3z"/>',
  poly: '<path d="M4 8.500l7-5 9 4.500-2.500 11-10 1.500z"/>',
  reg: '<path d="M12 3.200l7.900 4.500v8.900L12 21l-7.900-4.500V7.700z"/>',
  para: '<path d="M7.500 6H21l-4.500 12H3z"/>',
  trap: '<path d="M8 6h8l5 12H3z"/>',
  ell: '<ellipse cx="12" cy="12" rx="9.300" ry="5.800"/>',
  arc: '<path d="M3.500 17A9.500 9.500 0 0 1 20.500 17"/><circle cx="3.500" cy="17" r="1.300" fill="currentColor"/><circle cx="20.500" cy="17" r="1.300" fill="currentColor"/>',
  sect: '<path d="M12 19L4 8.500a13.200 13.200 0 0 1 16 0z"/>',
  vec: '<path d="M4 20L19.500 4.500M12 4.500h7.500V12"/>',
  ang: '<path d="M20.500 19H4L15 5"/><path d="M11 19a7 7 0 0 0-2.500-5.500"/>',
  lab: '<path d="M3.500 18L8 6l4.500 12M5.100 14h5.800"/><path d="M20 18v-6.500M20 15.200a2.800 2.800 0 1 0 0 .1"/>',
  mid: '<path d="M3.500 17.500l17-11"/><circle cx="12" cy="12" r="2.400" fill="currentColor"/><path d="M6.300 11.800l2.200 3.400M15.500 8.800l2.200 3.400" stroke-width="1.300"/>',
  perp: '<path d="M3.500 19.500h17M12 19.500v-16M12 15h4.500v4.500"/>',
  parl: '<path d="M3.500 15l12-11M8.500 20l12-11"/>',
  bis: '<path d="M4 20V4M4 20h16"/><path d="M4 20L17 7" stroke-dasharray="2.600 2.600"/>',
  tang: '<circle cx="10" cy="14" r="6.500"/><path d="M5.500 2.500L21.500 14"/>',
  inter: '<path d="M4 5l16 14M4 19L20 5"/><circle cx="12" cy="12" r="2.300" fill="currentColor"/>',
  ticks: '<path d="M3 12h18M10.500 8v8M13.500 8v8"/>',
  right: '<path d="M5 4v15h15M5 12h7v7"/>',
  arrows: '<path d="M4 7h16M10 4l4 3-4 3M4 17h16M10 14l4 3-4 3"/>',
  shade: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 12l8-8M4 19.500L19.500 4M12 20l8-8"/>',
  dash: '<path d="M3 12h3.500M10.200 12h3.600M17.500 12H21"/>',
  color: '<path d="M12 3.500s6.500 6.800 6.500 11a6.500 6.500 0 0 1-13 0c0-4.200 6.500-11 6.500-11z"/>',
  thick: '<path d="M4 6h16" stroke-width="1.200"/><path d="M4 12h16" stroke-width="2.600"/><path d="M4 18.500h16" stroke-width="4.200"/>',
  rot: '<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300"/><path d="M20 3.500v4.500h-4.500"/>',
  refl: '<path d="M12 3v18" stroke-dasharray="2.500 2.500"/><path d="M9 6.500v11L3 17.500zM15 6.500v11l6 0z"/>',
  trans:
    '<rect x="3.500" y="11" width="9" height="9" rx=".6"/><path d="M12 4h8.500v8.500" stroke-dasharray="2.400 2.400"/><path d="M13 11l5-5M14.300 6H18v3.700"/>',
  enl: '<rect x="3.500" y="14" width="6.500" height="6.500" rx=".6"/><path d="M3.500 10.500V3.500h17v17h-7" stroke-dasharray="2.600 2.600"/><path d="M12 12l4.500-4.500M13 7.500h3.500V11"/>',
  ruler: '<rect x="2.500" y="8" width="19" height="8" rx="1"/><path d="M6 8v3M9 8v4.500M12 8v3M15 8v4.500M18 8v3"/>',
  prot: '<path d="M2.500 17a9.500 9.500 0 0 1 19 0z"/><path d="M8 17a4 4 0 0 1 8 0M12 7.500v2.200M5.300 10.300l1.600 1.600M18.700 10.300l-1.600 1.600"/>',
  comp: '<circle cx="12" cy="5" r="1.800"/><path d="M12 2v1.200M11 6.500L6.500 20M13 6.500L17.500 20M8.800 13.500q3.200 1.600 6.400 0"/>',
  case: '<rect x="3" y="7" width="18" height="12.500" rx="1.500"/><path d="M9 7V5.200A1.200 1.200 0 0 1 10.200 4h3.600A1.200 1.200 0 0 1 15 5.200V7M3 12.500h18M10.500 12.500v2h3v-2"/>',
  alg: '<path d="M3 12.500l2-1 3 7 4-14h8.500"/><path d="M13.500 11l5 6M18.500 11l-5 6"/>',
  ari: '<path d="M7 3.500v7M3.500 7h7M14 7h6.500M4.500 14.500l5 5M9.500 14.500l-5 5M14 17h6.500"/><circle cx="17.200" cy="14.300" r=".9" fill="currentColor"/><circle cx="17.200" cy="19.700" r=".9" fill="currentColor"/>',
  chart: '<path d="M4 4v16h16"/><path d="M7 16q4-1 6-6t6-4.500"/>',
  text: '<path d="M5 6.500V5h14v1.500M12 5v14M9.500 19h5"/>',
  sq: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"/>',
  lamp: '<path d="M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.500-1 1.200-1 2H9.500c0-.8-.4-1.500-1-2z"/>',
  fx: '<path d="M4 4v16h16"/><path d="M6.500 17C10 17 9 6 13 6s3.500 7 7 7"/>',
  tab: '<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9h16M12 4v16"/>',
  pts: '<path d="M4 4v16h16"/><circle cx="8" cy="15" r="1.300" fill="currentColor"/><circle cx="12" cy="10" r="1.300" fill="currentColor"/><circle cx="17" cy="7" r="1.300" fill="currentColor"/>',
  slid: '<path d="M3.500 8h17M3.500 16h17"/><circle cx="9" cy="8" r="2.300" fill="#07120c"/><circle cx="15.500" cy="16" r="2.300" fill="#07120c"/>',
  roots:
    '<path d="M3 13h18M5 5c2 14 5 14 7 8s5-6 7 6"/><circle cx="7.600" cy="13" r="1.500" fill="currentColor"/><circle cx="12" cy="13" r="1.500" fill="currentColor"/><circle cx="17.700" cy="13" r="1.500" fill="currentColor"/>',
  cross: '<path d="M4 18C10 18 13 6 20 5M4 6l16 12"/><circle cx="11.300" cy="11.600" r="2" fill="currentColor"/>',
  under: '<path d="M4 4v16h16"/><path d="M6 14c4-7 8-7 13-3"/><path d="M8 20v-8M11.500 20V9.500M15 20V9.300M18.500 20v-9" stroke-width="1.200"/>',
  nline: '<path d="M2.500 12h19M5.500 9v6M10 9v6M14.500 9v6M19 9v6"/><circle cx="14.500" cy="12" r="2" fill="currentColor"/>',
  bars: '<path d="M4 20h16M6.500 20v-7M11 20V6M15.500 20v-10M19.500 20v-4" stroke-width="2.200"/>',
  hist: '<path d="M3.500 20h17"/><path d="M5 20v-5h3.500v5M8.500 15V8H12v12M12 8V5h3.500v15M15.500 11H19v9"/>',
  pie: '<circle cx="12" cy="12" r="8.500"/><path d="M12 12V3.500M12 12l7.300 4.300"/>',
  box: '<path d="M2.500 12H6M18 12h3.500M2.500 9v6M21.500 9v6"/><rect x="6" y="7" width="12" height="10" rx=".6"/><path d="M11 7v10"/>',
  scat: '<path d="M4 4v16h16"/><circle cx="8.500" cy="15" r="1.100" fill="currentColor"/><circle cx="11" cy="11.500" r="1.100" fill="currentColor"/><circle cx="14" cy="13" r="1.100" fill="currentColor"/><circle cx="15" cy="8" r="1.100" fill="currentColor"/><circle cx="18.500" cy="6" r="1.100" fill="currentColor"/>',
  blocks:
    '<rect x="3" y="3.500" width="9" height="9" rx=".5"/><path d="M6 3.500v9M9 3.500v9M3 6.500h9M3 9.500h9"/><rect x="15" y="3.500" width="2.800" height="17" rx=".5"/><rect x="4" y="17" width="3" height="3" rx=".4"/><rect x="9" y="17" width="3" height="3" rx=".4"/>',
  jumps: '<path d="M2.500 18h19M5 16v4M10 16v4M15 16v4M20 16v4"/><path d="M5 14c.5-7 4.500-7 5 0 .5-7 4.500-7 5 0 .5-7 4.500-7 5 0"/>',
  dots: '<g fill="currentColor" stroke="none"><circle cx="5" cy="6" r="1.700"/><circle cx="10" cy="6" r="1.700"/><circle cx="15" cy="6" r="1.700"/><circle cx="20" cy="6" r="1.700"/><circle cx="5" cy="12" r="1.700"/><circle cx="10" cy="12" r="1.700"/><circle cx="15" cy="12" r="1.700"/><circle cx="20" cy="12" r="1.700"/><circle cx="5" cy="18" r="1.700"/><circle cx="10" cy="18" r="1.700"/><circle cx="15" cy="18" r="1.700"/><circle cx="20" cy="18" r="1.700"/></g>',
  place: '<path d="M3 4h18M8.900 4v16M15 4v16" /><path d="M5.900 9v7M11 9h2v3h-2v4h2M17 9h2.500v7H17M17 12.500h2"/>',
  mul: '<rect x="3.500" y="3.500" width="17" height="17" rx="1"/><path d="M9.200 3.500v17M14.800 3.500v17M3.500 9.200h17M3.500 14.800h17"/><rect x="9.200" y="9.200" width="5.600" height="5.600" fill="currentColor"/>',
  addh: '<path d="M12 5v14M5 12h14"/>',
  fbar: '<rect x="3" y="5" width="18" height="5.500" rx=".6"/><path d="M12 5v5.500"/><rect x="3" y="13.500" width="18" height="5.500" rx=".6"/><path d="M9 13.500V19M15 13.500V19"/>',
  tiles:
    '<rect x="3.500" y="3.500" width="10" height="10" rx=".6"/><rect x="16" y="3.500" width="4.500" height="10" rx=".6"/><rect x="3.500" y="16" width="4.500" height="4.500" rx=".6"/><rect x="10.500" y="16" width="4.500" height="4.500" rx=".6"/>',
};
const tidy = (s) => s.replace(/(\.\d)00\b/g, "$1").replace(/(\.\d\d)0\b/g, "$1");
export const iconArt = (k) => (OWN[k] ? tidy(OWN[k]) : LU[k] || "");
export const known = (k) => k in OWN || k in LU;
export const Aart =
  '<polygon fill="url(#ga)" points="158.99,169 168.02,178 137,272 125,272"/><polygon fill="url(#ga)" points="241.01,169 231.98,178 263,272 275,272"/><polygon fill="url(#ga)" points="175.2,232 174.04,235.5 225.96,235.5 224.8,232"/><polygon fill="url(#gh)" points="200,97 224.01,117.5 237.38,158 225.34,170 264.28,288 247.28,288 200,144.73 152.72,288 135.72,288 174.66,170 162.62,158 175.99,117.5"/><polygon fill="url(#gh)" points="181.14,214 176.85,227 223.15,227 218.86,214"/><polygon fill="url(#gh)" points="200,92 177.8,112 191,72 209,72 222.2,112"/>';
export const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<filter id="hand" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>
<linearGradient id="gh" gradientUnits="userSpaceOnUse" x1="0" y1="72" x2="0" y2="288"><stop offset="0" stop-color="#FAFFFB"/><stop offset=".44" stop-color="#C9FFDB"/><stop offset="1" stop-color="#6DFFA0"/></linearGradient>
<linearGradient id="ga" gradientUnits="userSpaceOnUse" x1="0" y1="168" x2="0" y2="274"><stop offset="0" stop-color="#4DFF8C"/><stop offset="1" stop-color="#0F9D45"/></linearGradient>
<linearGradient id="ghp" gradientUnits="userSpaceOnUse" x1="0" y1="72" x2="0" y2="288"><stop offset="0" stop-color="#2cc673"/><stop offset="1" stop-color="#0d8a45"/></linearGradient>
<linearGradient id="gap" gradientUnits="userSpaceOnUse" x1="0" y1="168" x2="0" y2="274"><stop offset="0" stop-color="#0b6a36"/><stop offset="1" stop-color="#074a26"/></linearGradient>
<linearGradient id="rodp" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#67727c"/><stop offset=".3" stop-color="#d5dce2"/><stop offset=".5" stop-color="#fff"/><stop offset=".7" stop-color="#a6b1ba"/><stop offset="1" stop-color="#56616b"/></linearGradient>
<linearGradient id="steelp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e3e8ec"/><stop offset=".5" stop-color="#a3aeb7"/><stop offset="1" stop-color="#6b7680"/></linearGradient>
<radialGradient id="screwp" cx=".35" cy=".3"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#9aa6b0"/><stop offset="1" stop-color="#56616b"/></radialGradient>
<linearGradient id="rulp" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe9a3"/><stop offset=".5" stop-color="#fbd561"/><stop offset="1" stop-color="#f3c23f"/></linearGradient>
<radialGradient id="glass" gradientUnits="userSpaceOnUse" cx="0" cy="0" r="4.9"><stop offset="0" stop-color="#7dffae" stop-opacity=".05"/><stop offset=".66" stop-color="#7dffae" stop-opacity=".1"/><stop offset="1" stop-color="#b6ffd0" stop-opacity=".3"/></radialGradient>
<linearGradient id="glassL" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b6ffd0" stop-opacity=".32"/><stop offset=".45" stop-color="#7dffae" stop-opacity=".12"/><stop offset="1" stop-color="#7dffae" stop-opacity=".22"/></linearGradient>
<linearGradient id="steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4c7a61"/><stop offset=".12" stop-color="#2a4d3b"/><stop offset=".55" stop-color="#1b3528"/><stop offset="1" stop-color="#0f2218"/></linearGradient>
<linearGradient id="rod" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#1b3528"/><stop offset=".3" stop-color="#8fd3ac"/><stop offset=".5" stop-color="#e6fff0"/><stop offset=".7" stop-color="#5a9a76"/><stop offset="1" stop-color="#14281d"/></linearGradient>
<linearGradient id="area" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#22e06b" stop-opacity=".32"/><stop offset="1" stop-color="#22e06b" stop-opacity="0"/></linearGradient>


<linearGradient id="hsteel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#26392e"/><stop offset=".35" stop-color="#0c1711"/><stop offset=".7" stop-color="#1a2c22"/><stop offset="1" stop-color="#070f0a"/></linearGradient>
<radialGradient id="hscrew" cx=".35" cy=".3"><stop offset="0" stop-color="#d6ffe4"/><stop offset=".6" stop-color="#4b8f68"/><stop offset="1" stop-color="#16301f"/></radialGradient>
<linearGradient id="hflange" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#3a5a48"/><stop offset=".5" stop-color="#14251b"/><stop offset="1" stop-color="#24402f"/></linearGradient>
<linearGradient id="hbevel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c4ffd9"/><stop offset=".5" stop-color="#2a4a38"/><stop offset="1" stop-color="#050b07"/></linearGradient>
<pattern id="hatch" width=".22" height=".22" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path d="M0 0V.22" stroke="#7dffae" stroke-opacity=".55" stroke-width=".05"/></pattern>
</defs></svg>`;

const PEN = {
  "∠": "M20 19.500H4.500L16 6",
  "△": "M12 5.500L20.500 19.500h-17z",
  "□": "M5 6h14v14H5z",
  "→": "M3 13.500q9-.6 17.500 0M14.500 7.500q2.500 4 6 6-3.500 2-6 6",
  "←": "M21 13.500q-9-.6-17.500 0M9.500 7.500q-2.500 4-6 6 3.500 2 6 6",
  "↔": "M4 13.500h16M8 9l-4.500 4.500L8 18M16 9l4.500 4.500L16 18",
  "⇒": "M3 11h14M3 16.500h14M13.500 6.500q3 5 7 7.200-4 2.200-7 7.200",
  "⇔": "M6.500 11h11M6.500 16.500h11M8.500 6.500L3 13.700l5.500 7.200M15.500 6.500l5.500 7.200-5.500 7.200",
  "∥": "M9 4.500L8 21M16 4.500L15 21",
  "⊥": "M12 5.500V20M4.500 20h15",
  "∈": "M19 6.500h-6.500a6.700 6.700 0 0 0 0 13.400H19M6 13.200h12",
  "∉": "M19 6.500h-6.500a6.700 6.700 0 0 0 0 13.400H19M6 13.200h12M16.500 3.500L9 22.500",
  "∪": "M5.500 6v7.500a6.500 6.500 0 0 0 13 0V6",
  "∩": "M5.500 20v-7.500a6.500 6.500 0 0 1 13 0V20",
  "∅": "M12 6.300a7 7 0 1 0 .1 0M18.500 4.500l-13 17.500",
  "⊂": "M19 6.500h-6.500a6.700 6.700 0 0 0 0 13.400H19",
  "⊆": "M19 4.500h-6.500a5.500 5.500 0 0 0 0 11H19M6.500 20.500H19",
  "≡": "M4.500 8.500h15M4.500 13.500h15M4.500 18.500h15",
  "∼": "M4 15c2.500-5 5.500-4 8-1.500s5.500 3 8-1.500",
  "∇": "M3.500 6.500h17L12 20.500z",
  "∓": "M5 7h14M12 11.500v9M7 16h10",
  "⋅": "M12 13h.1",
  β: "M7 22.500V9.700C7 6.300 8.900 4.500 11.600 4.500s4.300 1.600 4.300 3.800c0 2.400-1.800 3.800-4.400 3.900 3.300 0 5.200 1.700 5.200 4.400 0 2.700-2.100 4.500-5 4.500-2 0-3.700-.8-4.700-2.200",
  λ: "M5.500 5.500c3.500-.8 4.700 1.200 5.700 4.200l3.300 8.300c.5 1.400 1.500 2 3.500 1.700M11.600 11.500L5.500 20",
  Ω: "M4.500 20h5v-2.300C6.700 16 5.200 13.700 5.200 11a6.800 6.800 0 0 1 13.600 0c0 2.700-1.500 5-4.300 6.700V20h5",
  "∮": "M16.500 3.500c-3-1-4 1-4.300 4l-.9 9.500c-.3 3-1.300 5-4.300 4M11.800 9a3.700 3.700 0 1 0 .1 0",
};
export const penPath = (c) => PEN[c] && tidy(PEN[c]);
export const HAND = 'font-family="Playpen Sans"',
  TYPED = 'font-family="Oxanium"';
export const polar = (r, a) => [n3(r * Math.cos((a * Math.PI) / 180)), n3(-r * Math.sin((a * Math.PI) / 180))];
const screw = (x, y, r = 0.12) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#hscrew)" stroke="#07120b" stroke-width=".02"/><path d="M${x - r * 0.6} ${y}h${r * 1.2}" stroke="#07120b" stroke-width=".035"/>`;
export const turner = (x, y) =>
  `<g class="turn" transform="translate(${x} ${y})"><circle r=".36" fill="#12402a" stroke="#7dffae" stroke-width=".04"/><path d="M.15 -.1A.18 .18 0 1 0 .18 .03M.17 -.2V-.08H.05" fill="none" stroke="#fff" stroke-width=".045" stroke-linecap="round"/></g>`;

export const ART = {
  ruler(len = 13) {
    return `<path d="M-.45 0H${len + 0.45}V1.3H-.45z" fill="url(#steel)" stroke="#b6ffd0" stroke-width=".035"/><path d="M-.42 .04H${len + 0.42}" stroke="#fff" stroke-opacity=".45" stroke-width=".035"/><path d="M-.45 1.02H${len + 0.45}" stroke="#07120b" stroke-opacity=".5" stroke-width=".03"/>
 <g stroke="#d6ffe4">${range(len * 10 + 1, (i) => `<path d="M${i / 10} 0V${i % 10 == 0 ? 0.44 : i % 5 == 0 ? 0.32 : 0.18}" stroke-width="${i % 10 == 0 ? 0.034 : 0.022}"/>`)}</g><g text-anchor="middle" font-size=".33" fill="#eafff2" ${TYPED}>${range(len + 1, (i) => `<text x="${i}" y=".82">${i}</text>`)}</g><text x="${len + 0.18}" y="1.2" text-anchor="middle" font-size=".19" fill="#8fbca3" font-family="Tektur">CM</text>${screw(-0.24, 1.08, 0.09)}`;
  },
  prot(full) {
    const R = full ? 4.4 : 4.9,
      r = full ? 2.35 : 2.55,
      end = full ? 359 : 180;
    const ring = full
      ? `M${-R} 0A${R} ${R} 0 1 1 ${R} 0A${R} ${R} 0 1 1 ${-R} 0zM${-r} 0A${r} ${r} 0 1 0 ${r} 0A${r} ${r} 0 1 0 ${-r} 0z`
      : `M${-R} .62V0A${R} ${R} 0 0 1 ${R} 0V.62zM${-r} 0H${r}A${r} ${r} 0 0 0 ${-r} 0z`;
    const ticks = range(end + 1, (a) => {
      const len = a % 10 == 0 ? 0.46 : a % 5 == 0 ? 0.32 : 0.18,
        [x, y] = polar(R, a),
        [u, v] = polar(R - len, a);
      return `<path d="M${x} ${y}L${u} ${v}" stroke-width="${a % 10 == 0 ? 0.036 : 0.022}"/>`;
    });
    const labels = range(full ? 36 : 17, (i) => {
      const a = full ? i * 10 : (i + 1) * 10,
        [x, y] = polar(R - 0.74, a),
        [u, v] = polar(R - 1.17, a);
      return `<text x="${x}" y="${y}" transform="rotate(${90 - a} ${x} ${y})" font-size=".29" fill="#eafff2">${a}</text><text x="${u}" y="${v}" transform="rotate(${90 - a} ${u} ${v})" font-size=".21" fill="#8fbca3">${full ? (360 - a) % 360 : 180 - a}</text>`;
    });
    return `<path d="${ring}" fill="#06120c" fill-opacity=".35" fill-rule="evenodd"/><path d="${ring}" fill-rule="evenodd" fill="url(#glass)" stroke="#b6ffd0" stroke-width=".04"/><path d="M${-R + 0.2} 0A${R - 0.2} ${R - 0.2} 0 0 1 ${R - 0.2} 0" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width=".05"/><g stroke="#d6ffe4" fill="none">${ticks}</g><g text-anchor="middle" dominant-baseline="middle" ${TYPED}>${labels}</g><path d="M${-R} 0H${R}${full ? `M0 ${-R}V${-r}M0 ${r}V${R}` : ""}" stroke="#d6ffe4" stroke-width=".03"/><circle r=".13" fill="#020604" stroke="#d6ffe4" stroke-width=".035"/><path d="M0-.36V.36M-.36 0H.36" stroke="#d6ffe4" stroke-width=".025"/>${full ? "" : screw(-R + 0.3, 0.34, 0.09) + screw(R - 0.3, 0.34, 0.09)}`;
  },
  square(a, b, m) {
    const c = Math.hypot(a, b),
      r = (a + b - c) / 2,
      f = (r - m) / r,
      p = (x, y) => [n3(r + f * (x - r)), n3(-r + f * (y + r))],
      [i, j, k] = [p(0, 0), p(a, 0), p(0, -b)],
      body = `M0 0H${a}L0 ${-b}z`,
      hole = `M${i}L${k}L${j}z`,
      same = a == b;
    const row = (n, d) =>
      range(n * 10 + 1, (q) => {
        const l = q % 10 == 0 ? 0.4 : q % 5 == 0 ? 0.28 : 0.16;
        return `<path d="${d(q / 10, l)}" stroke-width="${q % 10 == 0 ? 0.034 : 0.022}"/>`;
      });
    return `<path d="${body}${hole}" fill="#06120c" fill-opacity=".4" fill-rule="evenodd"/><path d="${body}${hole}" fill="url(#glassL)" fill-rule="evenodd" stroke="#b6ffd0" stroke-width=".04" stroke-linejoin="round"/><path d="M.05 -.05H${a - 0.3}" stroke="#fff" stroke-opacity=".3" stroke-width=".03"/><g stroke="#d6ffe4">${row(Math.floor(a - 1.6), (x, l) => `M${x} 0V${-l}`)}${row(Math.floor(b - 1.6), (y, l) => `M0 ${-y}H${l}`)}</g>
  <g ${TYPED} font-size=".27" fill="#eafff2" text-anchor="middle">${range(Math.floor(a - 2.6), (q) => `<text x="${q + 1}" y="-.52">${q + 1}</text>`)}${range(Math.floor(b - 2.4), (q) => `<text x=".58" y="${-q - 0.91}">${q + 1}</text>`)}</g><g ${TYPED} font-size=".3" fill="#7dffae" text-anchor="middle"><text x=".95" y="-.86" font-size=".24">90°</text><text x="${same ? a - 2.05 : a - 2.9}" y="${same ? -0.72 : -0.62}">${same ? 45 : 30}°</text><text x="${same ? 0.72 : 0.78}" y="${same ? -b + 2.05 : -b + 1.55}">${same ? 45 : 60}°</text></g>`;
  },
  legs(r, two) {
    const L = 7.4,
      h = Math.sqrt(L * L - (r * r) / 4),
      ang = n3((Math.asin(r / 2 / L) * 180) / Math.PI);
    const needle = `<path d="M-.1 5.7H.1L.035 7.1 0 7.4 -.035 7.1z" fill="#e6fff0" stroke="#0a1c12" stroke-width=".02"/>`,
      lead = `<rect x="-.21" y="5" width=".42" height=".62" rx=".06" fill="url(#rod)" stroke="#0a1c12" stroke-width=".025"/><path d="M-.21 5.2H.21M-.21 5.4H.21" stroke="#0a1c12" stroke-width=".03"/><path d="M-.1 5.6H.1V6.85L0 7.4 -.1 6.85z" fill="#1b3528" stroke="#8fd3ac" stroke-width=".02"/><path d="M-.05 7.12H.05L0 7.4z" fill="#7dffae"/>`;
    const leg = (a, foot) =>
      `<g transform="rotate(${a})"><path d="M-.23 .2H.23L.13 5.75H-.13z" fill="url(#rod)" stroke="#0a1c12" stroke-width=".03"/><rect x="-.2" y="3.35" width=".4" height=".34" rx=".05" fill="#1b3528" stroke="#8fd3ac" stroke-width=".025"/>${foot}</g>`;
    const q = 2.7 * Math.sin((ang * Math.PI) / 180),
      y = 2.7 * Math.cos((ang * Math.PI) / 180);
    return `<g transform="translate(${n3(r / 2)} ${n3(-h)})"><path d="M${n3(-q)} ${n3(y)}Q0 ${n3(y + 0.42)} ${n3(q)} ${n3(y)}" fill="none" stroke="#5a9a76" stroke-width=".1"/><rect x="-.34" y="${n3(y + 0.02)}" width=".68" height=".34" rx=".06" fill="url(#steel)" stroke="#8fd3ac" stroke-width=".025"/>${range(6, (i) => `<path d="M${n3(-0.24 + i * 0.096)} ${n3(y + 0.04)}v.3" stroke="#0a1c12" stroke-width=".03"/>`)}${leg(ang, needle)}${leg(-ang, two ? needle : lead)}
  <rect x="-.17" y="-1.75" width=".34" height="1.4" rx=".09" fill="url(#rod)" stroke="#0a1c12" stroke-width=".025"/>${range(9, (i) => `<path d="M-.17 ${n3(-1.6 + i * 0.12)}H.17" stroke="#0a1c12" stroke-opacity=".6" stroke-width=".028"/>`)}<circle r=".56" fill="url(#steel)" stroke="#b6ffd0" stroke-width=".035"/><circle r=".36" fill="url(#hscrew)" stroke="#07120b" stroke-width=".03"/><path d="M-.2 0H.2" stroke="#07120b" stroke-width=".07"/></g>`;
  },
  compass(r) {
    return this.legs(r, false);
  },
  dividers(r) {
    return this.legs(r, true);
  },
  pencil() {
    return `<path d="M0 0L-.2 -.62H.2z" fill="#c9b18a"/><path d="M0 0L-.065 -.2H.065z" fill="#7dffae"/><path d="M-.2 -.62h.4v-4.700h-.4z" fill="#1f8f52"/><path d="M-.075 -.62h.15v-4.700h-.15z" fill="#49dd92"/><path d="M.075 -.62h.125v-4.700h-.125z" fill="#14653a"/><rect x="-.21" y="-5.7" width=".42" height=".4" fill="url(#rod)"/><path d="M-.2 -5.7v-.3q0-.14 .14-.14h.12q.14 0 .14 .14v.3z" fill="#d6ffe4"/>`.replaceAll(
      "4.700",
      "4.7",
    );
  },
  eraser() {
    return `<rect x="-1" y="-.5" width="2" height="1" rx=".14" fill="#d6ffe4" stroke="#07120b" stroke-width=".03"/><path d="M-1 .2H1V.36a.14 .14 0 0 1-.14 .14H-.86A.14 .14 0 0 1-1 .36z" fill="#8fd3ac"/><rect x="-.3" y="-.54" width="1.34" height="1.08" rx=".08" fill="url(#steel)" stroke="#b6ffd0" stroke-width=".03"/><path d="M-.05 -.54v1.08" stroke="#7dffae" stroke-width=".05"/><g transform="translate(.5 -.02) scale(.0031) translate(-200 -180)">${Aart}</g>`;
  },
  /** A bendable ruler: it lies along a smooth line through the points; the drawn curve follows its upper edge. */
  bend(pts, w = 0.85) {
    const at = [],
      P = [pts[0], ...pts, pts.at(-1)];
    for (let i = 1; i < P.length - 2; i++)
      for (let t = 0; t < 1; t += 0.04) {
        const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]],
          f = (k) =>
            0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t * t * t);
        at.push([f(0), f(1)]);
      }
    at.push(pts.at(-1));
    const nrm = (i) => {
        const a = at[Math.max(0, i - 1)],
          b = at[Math.min(at.length - 1, i + 1)],
          l = Math.hypot(b[0] - a[0], b[1] - a[1]);
        return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
      },
      off = (k) =>
        at.map((p, i) => {
          const n = nrm(i);
          return [n3(p[0] + n[0] * k), n3(p[1] + n[1] * k)];
        }),
      line = (a) => "M" + a.map((p) => p.join(" ")).join("L");
    let ticks = "",
      run = 0,
      next = 0,
      q = 0;
    for (let i = 1; i < at.length; i++) {
      run += Math.hypot(at[i][0] - at[i - 1][0], at[i][1] - at[i - 1][1]);
      if (run >= next) {
        const n = nrm(i),
          l = q % 5 ? 0.16 : 0.32;
        ticks += `<path d="M${n3(at[i][0] + n[0] * 0.06)} ${n3(at[i][1] + n[1] * 0.06)}l${n3(n[0] * l)} ${n3(n[1] * l)}"/>`;
        next += 0.2;
        q++;
      }
    }
    return {
      body: `<path d="${line(off(0.04))}L${off(w)
        .reverse()
        .map((p) => p.join(" "))
        .join(
          "L",
        )}z" fill="#0d2418" fill-opacity=".93" stroke="#b6ffd0" stroke-width=".035" stroke-linejoin="round"/><path d="${line(off(w * 0.62))}" fill="none" stroke="#2f7a4d" stroke-width=".14"/><path d="${line(off(w * 0.62))}" fill="none" stroke="#b6ffd0" stroke-opacity=".35" stroke-width=".03"/><g stroke="#d6ffe4" stroke-width=".025">${ticks}</g>`,
      curve: line(at),
    };
  },
};

const plus = (x, y, r, t) =>
  `M${x - t} ${y - r}h${2 * t}v${n3(r - t)}h${n3(r - t)}v${2 * t}h${n3(t - r)}v${n3(r - t)}h${-2 * t}v${n3(t - r)}h${n3(t - r)}v${-2 * t}h${n3(r - t)}z`;
const times = (x, y, r, t) => {
  const p = [
    [0, -t],
    [r - t / 2, -r - t / 2],
    [r + t / 2, -r + t / 2],
    [t, 0],
    [r + t / 2, r - t / 2],
    [r - t / 2, r + t / 2],
    [0, t],
    [-r + t / 2, r + t / 2],
    [-r - t / 2, r - t / 2],
    [-t, 0],
    [-r - t / 2, -r + t / 2],
    [-r + t / 2, -r - t / 2],
  ];
  return "M" + p.map(([a, b]) => `${n3(x + a)} ${n3(y + b)}`).join("L") + "z";
};
const SIGN = {
  sheet: [
    ["a", "M8.5 17l5.5-5.5V57H45v5.5H8.5z"],
    ["h", "M18 3H38V21H56V53H18z"],
    ["c", plus(37, 35, 10, 2.7)],
    ["h", "M42 3L56 17H42z"],
  ],
  make: [
    ["a", "M58 18h4V45.5l-9 9H33l4.2-4H51l7-7z"],
    ["h", "M8 7H48L54 13V41L48 47H27L15 58.5V47H8L2 41V13z"],
    ["c", plus(17.5, 27, 8, 2.4) + times(38.5, 27, 5.6, 3.4)],
  ],
  open: [
    ["a", "M4 15l5-5H24l6 6H51l4 4v7H15L4 51z"],
    ["h", "M17.5 31H63L53 59H7.5z"],
  ],
};
Object.assign(SIGN, {
  bank: [
    ["a", "M15 3H46l4 4v4H15z"],
    ["a", "M9.5 14.500H51.500l4 4v4.500H9.500z"],
    ["h", "M4 26.500H51L60 35.500V61H4z"],
    ["c", plus(20, 44, 8, 2.4) + times(43.5, 44, 5.6, 3.4)],
  ],
  pen: [
    ["a", "M46 6L58 18L53 23L41 11z"],
    ["h", "M38.9 13.100L50.9 25.100L26.9 49.100L14.9 37.100z"],
    ["h", "M12.8 39.200L24.8 51.200L7.5 56.500z"],
  ],
  plan: [
    ["h", "M3 5H42l6 6v8H3z"],
    ["a", "M12 24.500H50l6 6v8H12z"],
    ["h", "M21 44H55l6 6v8H21z"],
  ],
});
const AT = { sheet: [-0.25, -0.75], make: [0, -0.75], open: [-1.5, -2.5], week: [0, -3], bank: [0, 0], pen: [-1, 1], plan: [0, 0] };
export const plates = SIGN;
/** The signs that stand beside words, small: solid shapes in the square of 64 points, like the folder. */
export const small = {
  "folder-plus": [
    ["h", "M3 21H61V58H3z"],
    ["c", plus(32, 39.5, 12.5, 3.6)],
    ["a", "M3 21V11l4-4H25l7 7H57V21z"],
  ],
  "folder-input": [
    ["h", "M3 21H61V58H3z"],
    ["c", "M12 35H31V24.500L50 39.500L31 54.500V44H12z"],
    ["a", "M3 21V11l4-4H25l7 7H57V21z"],
  ],
  sparkles: [
    ["h", "M25 8L31.5 28.500L52 35L31.5 41.500L25 62L18.5 41.500L-2 35L18.500 28.500z"],
    ["h", "M52 1L55 10L64 13L55 16L52 25L49 16L40 13L49 10z"],
  ],
  "trash-2": [
    ["h", "M11 23H53L49.5 61H14.5z"],
    ["c", "M20.500 30H27.500V54H20.500zM36.500 30H43.500V54H36.500z"],
    ["h", "M5 11H59V18.500H5z"],
    ["a", "M22 3H42V11H22z"],
  ],
  pencil: SIGN.pen,
  // a set square, x², the four signs of arithmetic, bars, and a letter
  "s-geo": [
    ["h", "M4 3L61 60H4z"],
    ["c", "M17 33L32 48H17z"],
  ],
  "s-alg": [
    ["h", "M2 20H16L24 32L32 20H46L31 40L47 62H33L24 49L15 62H1L17 40z"],
    ["a", "M43 2H62V16L52 22H62V29H43V20L54 13V9H43z"],
  ],
  "s-ari": [
    ["h", plus(15, 15, 13, 4.5)],
    ["h", "M36 10.500H62V19.500H36z"],
    ["h", "M9 36L15 42.500L21 36L27.500 42L21.500 48.500L27.500 55L21 61L15 54.500L9 61L2.500 55L8.500 48.500L2.500 42z"],
    ["h", "M36 38H62V46H36z"],
    ["h", "M36 51.500H62V59.500H36z"],
  ],
  "s-chart": [
    ["h", "M2 53H62V61H2z"],
    ["h", "M7 30H20V48H7z"],
    ["h", "M25.500 16H38.500V48H25.500z"],
    ["h", "M44 3H57V48H44z"],
  ],
  "s-text": [["h", "M4 4H60V21H51V15H38V50H46V60H18V50H26V15H13V21H4z"]],
};
export const latch = `<g><path d="M-36,19L-28,3H28L36,19Z" fill="url(#hsteel)" stroke="#3f8a60" stroke-width=".9"/><rect class="bar-light" x="-20" y="9" width="40" height="3.4" rx="1.6"/></g>`;
const slits = (t) =>
  `<g${t ? ` transform="${t}"` : ""}>${range(10, (k) => `<path class="slit" d="M${48 + k * 9},17l4,-10h4l-4,10z" style="--w:${((k % 20) * 0.12).toFixed(2)}s"/>`)}</g>`;
export const corner = `<g>${slits("")}${slits("matrix(0 1 1 0 0 0)")}<path d="M22,29l6.1,-3.5v-7l-6.1,-3.5l-6.1,3.5v7z" fill="url(#hscrew)" stroke="#07120b"/><circle cx="22" cy="22" r="2.4" fill="#07120b"/></g>`;
