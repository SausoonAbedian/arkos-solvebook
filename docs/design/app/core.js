/* ===== shared helpers: icons, handwritten math, frames, header, the circuits behind the pages ===== */
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const K=37.8; // pixels in one centimeter at 100%
const calmly=matchMedia("(prefers-reduced-motion:reduce)").matches;
const STILL=new URLSearchParams(location.search).has("still"); // for pictures: nothing plays, everything stands as it ends
const n3=v=>+v.toFixed(3);
/* two looks of the same pages: the dark one, and a light notebook, which light.css lays over the dark rules (user, 2026-12-26). The first one here is how
   the app opens, and with more than one Settings offers the choice. The dark one rests for now (user, 2026-12-26): ["dark","light"] brings it back.
   The address keeps another look than the first, and #home~dark still opens the dark one, for the checks */
const LOOKS=["light"],rootEl=document.documentElement;
const isLight=()=>rootEl.classList.contains("light"),wear=k=>["light","handmade"].forEach(c=>rootEl.classList.toggle(c,k=="light"));
wear(location.hash.split("~")[1]||LOOKS[0]);
const CLICKS=[],INPUTS=[]; // what the pages do on a click or while something is typed
const esc=s=>String(s).replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));

/* drawing tools' icons in the line style of the accepted design; everything else comes from Lucide */
const OWN={
 sel:'<path d="M6 3.5l12.6 7.3-5.7 1.4-2.6 5.5z"/>',grp:'<path d="M3.5 7.5v-4h4M16.500 3.5h4v4M20.500 16.500v4h-4M7.500 20.500h-4v-4"/><circle cx="10" cy="10" r="3.200"/><rect x="11.500" y="11.500" width="6" height="5.500" rx=".6"/>',
 pt:'<circle cx="12" cy="12" r="2.600" fill="currentColor" stroke="none"/><path d="M12 4.500v3M12 16.500v3M4.500 12h3M16.500 12h3"/>',seg:'<path d="M6.500 17.500l11-11"/><circle cx="5" cy="19" r="2"/><circle cx="19" cy="5" r="2"/>',
 circ:'<circle cx="12" cy="12" r="8.500"/><circle cx="12" cy="12" r="1" fill="currentColor"/>',rect:'<rect x="3" y="6" width="18" height="12" rx=".6"/>',tri:'<path d="M12 4.500l9 15H3z"/>',
 poly:'<path d="M4 8.500l7-5 9 4.500-2.500 11-10 1.500z"/>',reg:'<path d="M12 3.200l7.900 4.500v8.900L12 21l-7.900-4.500V7.700z"/>',para:'<path d="M7.500 6H21l-4.500 12H3z"/>',trap:'<path d="M8 6h8l5 12H3z"/>',
 ell:'<ellipse cx="12" cy="12" rx="9.300" ry="5.800"/>',arc:'<path d="M3.500 17A9.500 9.500 0 0 1 20.500 17"/><circle cx="3.500" cy="17" r="1.300" fill="currentColor"/><circle cx="20.500" cy="17" r="1.300" fill="currentColor"/>',
 sect:'<path d="M12 19L4 8.500a13.200 13.200 0 0 1 16 0z"/>',vec:'<path d="M4 20L19.500 4.500M12 4.500h7.500V12"/>',ang:'<path d="M20.500 19H4L15 5"/><path d="M11 19a7 7 0 0 0-2.500-5.500"/>',lab:'<path d="M3.500 18L8 6l4.500 12M5.100 14h5.800"/><path d="M20 18v-6.500M20 15.200a2.800 2.800 0 1 0 0 .1"/>',
 mid:'<path d="M3.500 17.500l17-11"/><circle cx="12" cy="12" r="2.400" fill="currentColor"/><path d="M6.300 11.800l2.200 3.400M15.500 8.800l2.200 3.400" stroke-width="1.300"/>',perp:'<path d="M3.500 19.500h17M12 19.500v-16M12 15h4.500v4.500"/>',parl:'<path d="M3.500 15l12-11M8.500 20l12-11"/>',
 bis:'<path d="M4 20V4M4 20h16"/><path d="M4 20L17 7" stroke-dasharray="2.600 2.600"/>',tang:'<circle cx="10" cy="14" r="6.500"/><path d="M5.500 2.500L21.500 14"/>',inter:'<path d="M4 5l16 14M4 19L20 5"/><circle cx="12" cy="12" r="2.300" fill="currentColor"/>',
 ticks:'<path d="M3 12h18M10.500 8v8M13.500 8v8"/>',right:'<path d="M5 4v15h15M5 12h7v7"/>',arrows:'<path d="M4 7h16M10 4l4 3-4 3M4 17h16M10 14l4 3-4 3"/>',shade:'<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 12l8-8M4 19.500L19.500 4M12 20l8-8"/>',
 dash:'<path d="M3 12h3.500M10.200 12h3.600M17.500 12H21"/>',color:'<path d="M12 3.500s6.500 6.800 6.500 11a6.500 6.500 0 0 1-13 0c0-4.200 6.500-11 6.500-11z"/>',thick:'<path d="M4 6h16" stroke-width="1.200"/><path d="M4 12h16" stroke-width="2.600"/><path d="M4 18.500h16" stroke-width="4.200"/>',
 rot:'<path d="M19.500 12a7.500 7.500 0 1 1-2.200-5.300"/><path d="M20 3.500v4.500h-4.500"/>',refl:'<path d="M12 3v18" stroke-dasharray="2.500 2.500"/><path d="M9 6.500v11L3 17.500zM15 6.500v11l6 0z"/>',trans:'<rect x="3.500" y="11" width="9" height="9" rx=".6"/><path d="M12 4h8.500v8.500" stroke-dasharray="2.400 2.400"/><path d="M13 11l5-5M14.300 6H18v3.700"/>',enl:'<rect x="3.500" y="14" width="6.500" height="6.500" rx=".6"/><path d="M3.500 10.500V3.500h17v17h-7" stroke-dasharray="2.600 2.600"/><path d="M12 12l4.500-4.500M13 7.500h3.500V11"/>',
 ruler:'<rect x="2.500" y="8" width="19" height="8" rx="1"/><path d="M6 8v3M9 8v4.500M12 8v3M15 8v4.500M18 8v3"/>',prot:'<path d="M2.500 17a9.500 9.500 0 0 1 19 0z"/><path d="M8 17a4 4 0 0 1 8 0M12 7.500v2.200M5.300 10.300l1.600 1.600M18.700 10.300l-1.600 1.600"/>',comp:'<circle cx="12" cy="5" r="1.800"/><path d="M12 2v1.200M11 6.500L6.500 20M13 6.500L17.500 20M8.800 13.500q3.200 1.600 6.400 0"/>',
 case:'<rect x="3" y="7" width="18" height="12.500" rx="1.500"/><path d="M9 7V5.200A1.200 1.200 0 0 1 10.200 4h3.600A1.200 1.200 0 0 1 15 5.200V7M3 12.500h18M10.500 12.500v2h3v-2"/>',
 alg:'<path d="M3 12.500l2-1 3 7 4-14h8.500"/><path d="M13.500 11l5 6M18.500 11l-5 6"/>',ari:'<path d="M7 3.500v7M3.500 7h7M14 7h6.500M4.500 14.500l5 5M9.500 14.500l-5 5M14 17h6.500"/><circle cx="17.200" cy="14.300" r=".9" fill="currentColor"/><circle cx="17.200" cy="19.700" r=".9" fill="currentColor"/>',chart:'<path d="M4 4v16h16"/><path d="M7 16q4-1 6-6t6-4.500"/>',text:'<path d="M5 6.500V5h14v1.500M12 5v14M9.500 19h5"/>',
 sq:'<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9.300h16M4 14.700h16M9.300 4v16M14.700 4v16"/>',lamp:'<path d="M9 18h6M10 21h4M8.500 14.500a6 6 0 1 1 7 0c-.6.500-1 1.200-1 2H9.500c0-.8-.4-1.500-1-2z"/>',
 fx:'<path d="M4 4v16h16"/><path d="M6.500 17C10 17 9 6 13 6s3.500 7 7 7"/>',tab:'<rect x="4" y="4" width="16" height="16" rx="1"/><path d="M4 9h16M12 4v16"/>',pts:'<path d="M4 4v16h16"/><circle cx="8" cy="15" r="1.300" fill="currentColor"/><circle cx="12" cy="10" r="1.300" fill="currentColor"/><circle cx="17" cy="7" r="1.300" fill="currentColor"/>',slid:'<path d="M3.500 8h17M3.500 16h17"/><circle cx="9" cy="8" r="2.300" fill="#07120c"/><circle cx="15.500" cy="16" r="2.300" fill="#07120c"/>',roots:'<path d="M3 13h18M5 5c2 14 5 14 7 8s5-6 7 6"/><circle cx="7.600" cy="13" r="1.500" fill="currentColor"/><circle cx="12" cy="13" r="1.500" fill="currentColor"/><circle cx="17.700" cy="13" r="1.500" fill="currentColor"/>',
 cross:'<path d="M4 18C10 18 13 6 20 5M4 6l16 12"/><circle cx="11.300" cy="11.600" r="2" fill="currentColor"/>',under:'<path d="M4 4v16h16"/><path d="M6 14c4-7 8-7 13-3"/><path d="M8 20v-8M11.500 20V9.500M15 20V9.300M18.500 20v-9" stroke-width="1.200"/>',nline:'<path d="M2.500 12h19M5.500 9v6M10 9v6M14.500 9v6M19 9v6"/><circle cx="14.500" cy="12" r="2" fill="currentColor"/>',
 bars:'<path d="M4 20h16M6.500 20v-7M11 20V6M15.500 20v-10M19.500 20v-4" stroke-width="2.200"/>',hist:'<path d="M3.500 20h17"/><path d="M5 20v-5h3.500v5M8.500 15V8H12v12M12 8V5h3.500v15M15.500 11H19v9"/>',pie:'<circle cx="12" cy="12" r="8.500"/><path d="M12 12V3.500M12 12l7.300 4.300"/>',box:'<path d="M2.500 12H6M18 12h3.500M2.500 9v6M21.500 9v6"/><rect x="6" y="7" width="12" height="10" rx=".6"/><path d="M11 7v10"/>',scat:'<path d="M4 4v16h16"/><circle cx="8.500" cy="15" r="1.100" fill="currentColor"/><circle cx="11" cy="11.500" r="1.100" fill="currentColor"/><circle cx="14" cy="13" r="1.100" fill="currentColor"/><circle cx="15" cy="8" r="1.100" fill="currentColor"/><circle cx="18.500" cy="6" r="1.100" fill="currentColor"/>',
 blocks:'<rect x="3" y="3.500" width="9" height="9" rx=".5"/><path d="M6 3.500v9M9 3.500v9M3 6.500h9M3 9.500h9"/><rect x="15" y="3.500" width="2.800" height="17" rx=".5"/><rect x="4" y="17" width="3" height="3" rx=".4"/><rect x="9" y="17" width="3" height="3" rx=".4"/>',jumps:'<path d="M2.500 18h19M5 16v4M10 16v4M15 16v4M20 16v4"/><path d="M5 14c.5-7 4.500-7 5 0 .5-7 4.500-7 5 0 .5-7 4.500-7 5 0"/>',dots:'<g fill="currentColor" stroke="none"><circle cx="5" cy="6" r="1.700"/><circle cx="10" cy="6" r="1.700"/><circle cx="15" cy="6" r="1.700"/><circle cx="20" cy="6" r="1.700"/><circle cx="5" cy="12" r="1.700"/><circle cx="10" cy="12" r="1.700"/><circle cx="15" cy="12" r="1.700"/><circle cx="20" cy="12" r="1.700"/><circle cx="5" cy="18" r="1.700"/><circle cx="10" cy="18" r="1.700"/><circle cx="15" cy="18" r="1.700"/><circle cx="20" cy="18" r="1.700"/></g>',place:'<path d="M3 4h18M8.900 4v16M15 4v16" /><path d="M5.900 9v7M11 9h2v3h-2v4h2M17 9h2.500v7H17M17 12.500h2"/>',
 mul:'<rect x="3.500" y="3.500" width="17" height="17" rx="1"/><path d="M9.200 3.500v17M14.800 3.500v17M3.500 9.200h17M3.500 14.800h17"/><rect x="9.200" y="9.200" width="5.600" height="5.600" fill="currentColor"/>',addh:'<path d="M12 5v14M5 12h14"/>',fbar:'<rect x="3" y="5" width="18" height="5.500" rx=".6"/><path d="M12 5v5.500"/><rect x="3" y="13.500" width="18" height="5.500" rx=".6"/><path d="M9 13.500V19M15 13.500V19"/>',tiles:'<rect x="3.500" y="3.500" width="10" height="10" rx=".6"/><rect x="16" y="3.500" width="4.500" height="10" rx=".6"/><rect x="3.500" y="16" width="4.500" height="4.500" rx=".6"/><rect x="10.500" y="16" width="4.500" height="4.500" rx=".6"/>'
};
const tidy=s=>s.replace(/(\.\d)00\b/g,"$1").replace(/(\.\d\d)0\b/g,"$1");
const I=(k,c="")=>`<svg class="ico pz ${c}" data-i="${k}" viewBox="0 0 24 24" aria-hidden="true">${OWN[k]?tidy(OWN[k]):LU[k]||""}</svg>`;

/* the green A of the crest */
const Aart='<polygon fill="url(#ga)" points="158.99,169 168.02,178 137,272 125,272"/><polygon fill="url(#ga)" points="241.01,169 231.98,178 263,272 275,272"/><polygon fill="url(#ga)" points="175.2,232 174.04,235.5 225.96,235.5 224.8,232"/><polygon fill="url(#gh)" points="200,97 224.01,117.5 237.38,158 225.34,170 264.28,288 247.28,288 200,144.73 152.72,288 135.72,288 174.66,170 162.62,158 175.99,117.5"/><polygon fill="url(#gh)" points="181.14,214 176.85,227 223.15,227 218.86,214"/><polygon fill="url(#gh)" points="200,92 177.8,112 191,72 209,72 222.2,112"/>';
const crest=s=>`<svg viewBox="110 64 180 232" width="${n3(s*180/232*1.11)}" height="${n3(s*.92)}" preserveAspectRatio="none" aria-hidden="true" style="filter:drop-shadow(0 0 6px #3cff8c80)">${Aart}</svg>`;
const DEFS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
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

/* ----- handwritten math: Playpen Sans, plus the signs it lacks drawn with the same pen ----- */
const PEN={"∠":"M20 19.500H4.500L16 6","△":"M12 5.500L20.500 19.500h-17z","□":"M5 6h14v14H5z","→":"M3 13.500q9-.6 17.500 0M14.500 7.500q2.500 4 6 6-3.500 2-6 6","←":"M21 13.500q-9-.6-17.500 0M9.500 7.500q-2.500 4-6 6 3.500 2 6 6","↔":"M4 13.500h16M8 9l-4.500 4.500L8 18M16 9l4.500 4.500L16 18","⇒":"M3 11h14M3 16.500h14M13.500 6.500q3 5 7 7.200-4 2.200-7 7.200","⇔":"M6.500 11h11M6.500 16.500h11M8.500 6.500L3 13.700l5.500 7.200M15.500 6.500l5.500 7.200-5.500 7.200",
 "∥":"M9 4.500L8 21M16 4.500L15 21","⊥":"M12 5.500V20M4.500 20h15","∈":"M19 6.500h-6.500a6.700 6.700 0 0 0 0 13.400H19M6 13.200h12","∉":"M19 6.500h-6.500a6.700 6.700 0 0 0 0 13.400H19M6 13.200h12M16.500 3.500L9 22.500","∪":"M5.500 6v7.500a6.500 6.500 0 0 0 13 0V6","∩":"M5.500 20v-7.500a6.500 6.500 0 0 1 13 0V20","∅":"M12 6.300a7 7 0 1 0 .1 0M18.500 4.500l-13 17.500","⊂":"M19 6.500h-6.500a6.700 6.700 0 0 0 0 13.400H19","⊆":"M19 4.500h-6.500a5.500 5.500 0 0 0 0 11H19M6.500 20.500H19",
 "≡":"M4.500 8.500h15M4.500 13.500h15M4.500 18.500h15","∼":"M4 15c2.500-5 5.500-4 8-1.500s5.500 3 8-1.500","∇":"M3.500 6.500h17L12 20.500z","∓":"M5 7h14M12 11.500v9M7 16h10","⋅":"M12 13h.1","β":"M7 22.500V9.700C7 6.300 8.900 4.500 11.600 4.500s4.300 1.600 4.300 3.800c0 2.400-1.800 3.800-4.400 3.900 3.300 0 5.200 1.700 5.200 4.400 0 2.700-2.100 4.500-5 4.500-2 0-3.700-.8-4.700-2.200","λ":"M5.500 5.500c3.500-.8 4.700 1.200 5.700 4.200l3.300 8.300c.5 1.400 1.500 2 3.500 1.700M11.600 11.500L5.500 20","Ω":"M4.500 20h5v-2.300C6.700 16 5.200 13.700 5.200 11a6.800 6.800 0 0 1 13.600 0c0 2.700-1.500 5-4.300 6.700V20h5","∮":"M16.500 3.500c-3-1-4 1-4.300 4l-.9 9.500c-.3 3-1.300 5-4.300 4M11.800 9a3.700 3.700 0 1 0 .1 0"};
const glyph=c=>`<svg class="gl" viewBox="0 0 24 24" aria-label="${c}"><path d="${tidy(PEN[c])}"/></svg>`;
const penRe=new RegExp("["+Object.keys(PEN).join("")+"]","g");
/** Text of a formula, set in the handwritten font. */
const M=s=>String(s).replace(penRe,glyph);
const bar=`<svg class="bar" viewBox="0 0 100 4" preserveAspectRatio="none"><path d="M1 2.400Q40 1 99 2"/></svg>`.replace("2.400","2.4");
const frac=(a,b)=>`<span class="frac"><span>${M(a)}</span>${bar}<span>${M(b)}</span></span>`;
const root=(a,n="")=>`<span class="root">${n?`<sup>${n}</sup>`:""}<svg viewBox="0 0 20 40" preserveAspectRatio="none"><path d="M1 24L6 21L12 38L20 1"/></svg><span>${M(a)}</span></span>`;
const sup=a=>`<sup>${M(a)}</sup>`,sub=a=>`<sub>${M(a)}</sub>`;
const brk=(a,l="(",r=")")=>{const d={"(":"M9 1Q-5 30 9 59",")":"M1 1Q15 30 1 59","[":"M9 1H2V59H9","]":"M1 1H8V59H1","{":"M9 1Q4 1 4.500 12T1 30Q5 31 4.500 46T9 59","}":"M1 1Q6 1 5.5 12T9 30Q5 31 5.5 46T1 59","|":"M5 1V59"};
 const b=c=>c?`<span class="brk"><svg viewBox="0 0 10 60" preserveAspectRatio="none"><path d="${tidy(d[c])}"/></svg></span>`:"";return `<span class="brkd">${b(l)}<span>${a}</span>${b(r)}</span>`};
const matrix=(rows,l="(",r=")")=>brk(`<span class="mx" style="grid-template-columns:repeat(${rows[0].length},auto)">${rows.flat().map(c=>`<span>${M(c)}</span>`).join("")}</span>`,l,r);
const big=(s,lo="",hi="")=>s=="∫"?`<span class="bigop"><svg viewBox="0 0 20 60" preserveAspectRatio="none"><path d="M19 5Q14-2 11 9L8 50Q6 62 1 55"/></svg><span class="lim"><span>${hi}</span><span>${lo}</span></span></span>`:`<span class="sum"><span>${hi}</span><b>${s}</b><span>${lo}</span></span>`;
const slot=(on,c="")=>`<span class="slot ${on?"on":""} ${c}"></span>`;
const math=(h,c="")=>`<div class="math ${c}">${h}</div>`;

/* ----- frames and header ----- */
const frame=(h,c="",cut)=>`<div class="fr ${c}"${cut?` style="--cut:${cut}px"`:""}><div class="in">${h}</div></div>`;
const plate=(t,extra="")=>`<div class="ph"><span class="plate">${t}</span><span class="rule"></span>${extra}</div>`;
const brand=`<button class="brand" data-go="home" aria-label="Arkos Solvebook: home">${crest(36)}<span class="word">ARKOS <b>SOLVEBOOK</b></span></button>`;
const NAV=[["home","Home","house"],["sheets","My sheets","files"],["bank","Problem bank","layers"],["progress","Progress","chart-column"],["settings","Settings","settings"]];
const nav=cur=>`<nav class="nav">${NAV.map(([k,t,i])=>`<button data-go="${k}" ${cur==k?'aria-current="page"':""}>${I(i)}${t}</button>`).join("")}</nav>`;
const headPage=cur=>brand+`<div class="hr">${cur?nav(cur):""}</div>`;
const headSheet=(name="Circles and angles",saved="Saved")=>brand+`<div class="doc"><button class="btn sq quiet" data-go="home" title="Home" aria-label="Home">${I("house")}</button><span class="led"></span><span>${esc(name)}</span><small>${saved}</small></div>
<div class="hr"><button class="btn" data-go="bank">${I("layers")}Problem bank</button><button class="btn" data-go="dl-pdf">${I("save")}Save as</button><button class="btn sq" data-go="settings" title="Settings" aria-label="Settings">${I("settings")}</button></div>`;

/* ----- circuits: the crest's dense pattern, grown outward from the frames' edges the way they grow from the
   processor's socket on the STEM front page: strongest at the edge, thinning out unevenly over about 100 px.
   They lie on a dark plate, so the rain stops showing where it reaches them. ----- */
function circuits(host,boxes,{seed=11,spread=8,out=74}={}){
 $$(":scope>.cir",host).forEach(n=>n.remove());if(isLight())return;
 const w=host.scrollWidth,h=host.scrollHeight,C=8,cols=Math.ceil(w/C),rows=Math.ceil(h/C),taken=new Set(),diag=new Set(),walk=[],traces=[],D=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];
 let s=seed;const rnd=()=>(s=s*16807%2147483647)/2147483647,wrap=d=>(d+8)%8,far=out+spread+60;
 const dist=(x,y)=>{let m=1e9;for(const b of boxes){const dx=Math.max(b.x-x,0,x-b.x-b.w),dy=Math.max(b.y-y,0,y-b.y-b.h);m=Math.min(m,Math.hypot(dx,dy))}return m};
 const can=(x,y,d)=>{const nx=x+D[d][0],ny=y+D[d][1];if(nx<0||ny<0||nx>cols||ny>rows||taken.has(nx+","+ny))return false;const q=dist(nx*C,ny*C);return q>1&&q<far&&(!D[d][0]||!D[d][1]||!diag.has((x+nx)+","+(y+ny)))};
 for(const b of boxes){const put=(x,y,d)=>{x=Math.round(x/C);y=Math.round(y/C);if(x<0||y<0||x>cols||y>rows)return;taken.add(x+","+y);walk.push({x,y,d,h:d,at:0})};
  for(let v=b.y+26;v<b.y+b.h-20;v+=16){put(b.x+b.w,v,0);put(b.x,v,4)}for(let v=b.x+26;v<b.x+b.w-20;v+=16){put(v,b.y+b.h,2);put(v,b.y,6)}}
 let guard=0;while(walk.length&&guard++<9000){const k=walk.splice(Math.floor(rnd()*Math.min(walk.length,60)),1)[0];let {x,y,d}=k;const pts=[[x,y]],lim=5+Math.floor(rnd()*16);let run=1+Math.floor(rnd()*4);
  for(let i=0;i<lim;i++){if(run--<=0||!can(x,y,d)){const side=rnd()<.5?1:-1,drift=wrap(d-k.h+4)-4,turns=drift==0?[side,-side]:[-Math.sign(drift),Math.sign(drift)],nd=[...turns,2*side,-2*side].map(t=>wrap(d+t)).find(q=>can(x,y,q));if(nd===undefined)break;if(rnd()<.6)walk.push({x,y,d,h:k.h});d=nd;run=1+Math.floor(rnd()*5)}
   const [dx,dy]=D[d];if(dx&&dy)diag.add((2*x+dx)+","+(2*y+dy));x+=dx;y+=dy;taken.add(x+","+y);pts.push([x,y])}
  if(pts.length<3)continue;walk.push({x,y,d:wrap(d+(rnd()<.5?1:-1)),h:k.h});traces.push({pts,pad:rnd()})}
 const ratio=Math.min(2,devicePixelRatio||1),sheet=()=>{const c=document.createElement("canvas");c.width=w*ratio;c.height=h*ratio;const g=c.getContext("2d");g.scale(ratio,ratio);return [c,g]};
 // where they show: the frames' shape and some room, with bulges of different sizes pushed out here and there, all blurred wide
 const bulges=[];for(const b of boxes){const n=Math.round((b.w+b.h)/54);for(let i=0;i<n;i++){const top=rnd()<b.w/(b.w+b.h),e=spread+rnd()*26,r=16+rnd()*28;bulges.push(top?[b.x+rnd()*b.w,rnd()<.5?b.y-e:b.y+b.h+e,r]:[rnd()<.5?b.x-e:b.x+b.w+e,b.y+rnd()*b.h,r])}}
 const shape=(g,color)=>{g.save();g.filter=`blur(${21*ratio}px)`;g.fillStyle=color;for(const b of boxes)g.fillRect(b.x-spread,b.y-spread,b.w+2*spread,b.h+2*spread);for(const [x,y,r] of bulges){g.beginPath();g.arc(x,y,r,0,7);g.fill()}g.restore()};
 const paint=(line,via)=>{const [c,g]=sheet();g.lineWidth=1;g.lineJoin="round";for(const t of traces){g.strokeStyle=line;g.beginPath();t.pts.forEach(([a,b],i)=>i?g.lineTo(a*C,b*C):g.moveTo(a*C,b*C));g.stroke();const [x,y]=t.pts.at(-1);
   if(t.pad<.6){g.fillStyle="#020604";g.beginPath();g.arc(x*C,y*C,2.1,0,7);g.fill();g.stroke()}else{g.fillStyle=via;if(t.pad<.8){g.beginPath();g.arc(x*C,y*C,1.5,0,7);g.fill()}else g.fillRect(x*C-1.7,y*C-1.7,3.4,3.4)}}
  const [mask,mg]=sheet();shape(mg,"#fff");g.globalCompositeOperation="destination-in";g.setTransform(1,0,0,1,0,0);g.drawImage(mask,0,0);return c};
 const [base,g]=sheet();shape(g,"#020604");g.setTransform(1,0,0,1,0,0);g.drawImage(paint("#128a45","#9ff0bf"),0,0);base.className="cir";
 const lit=paint("#7dffae","#ffffff");lit.className="cir lit";
 const near=traces.filter(t=>t.pts.length>6&&dist(t.pts[0][0]*C,t.pts[0][1]*C)<20&&dist(t.pts.at(-1)[0]*C,t.pts.at(-1)[1]*C)<46);let p="";
 for(let i=0;i<Math.min(calmly?0:34,near.length);i++){const q=near[Math.floor(rnd()*near.length)].pts;p+=`<path pathLength="100" d="M${q.map(([a,b])=>`${a*C} ${b*C}`).join("L")}" style="--d:${(1.4+rnd()*1.2).toFixed(2)}s;--w:${(rnd()*9).toFixed(2)}s"/>`}
 const v=document.createElementNS("http://www.w3.org/2000/svg","svg");v.setAttribute("class","cir run");v.setAttribute("viewBox",`0 0 ${w} ${h}`);v.innerHTML=p;
 for(const n of [v,lit,base]){n.style.width=w+"px";n.style.height=h+"px";host.prepend(n)}}
