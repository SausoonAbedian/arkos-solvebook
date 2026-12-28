/* ===== the ways to begin: only light (chosen by the user on 2026-12-24) =====
   No boxes: a glowing sign, a name and one line of words, and thin lines between them. Three since the Problem bank took the place of Make problems and Open a file. The signs are cut from plates
   like the A: hot ones in front, a darker green one behind, a small gap between them. */
const {buttons,fitButtons,glowSign,buttonPlates}=(()=>{
const BTN=n=>[
 {go:"sheet-new",k:"sheet",t:"New sheet",s:"Starts empty",main:1},
 {go:"bank",k:"bank",t:"Problem bank",s:"Make them, collect them, pick from them"},
 {go:"progress",k:"week",t:n?`${n} solved`:"Progress",s:n?"in the last 7 days":"Nothing solved yet"}];
const stops=(...a)=>a.map(([at,c,o])=>`<stop offset="${at}" stop-color="${c}"${o==null?"":` stop-opacity="${o}"`}/>`).join("");
const LIGHTS=`<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
<linearGradient id="signH" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="64">${stops([0,"#FAFFFB"],[.44,"#C9FFDB"],[1,"#6DFFA0"])}</linearGradient>
<linearGradient id="signA" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="64">${stops([.1,"#4DFF8C"],[1,"#0F9D45"])}</linearGradient>
<linearGradient id="between" x1="0" y1="0" x2="0" y2="1">${stops([0,"#7dffae",0],[.5,"#7dffae",.5],[1,"#7dffae",0])}</linearGradient>
<radialGradient id="pool">${stops([0,"#3cff8c",.34],[.25,"#3cff8c",.17],[.5,"#3cff8c",.06],[.75,"#3cff8c",.015],[1,"#3cff8c",0])}</radialGradient>
<filter id="hand" x="-10%" y="-10%" width="120%" height="120%"><feTurbulence type="fractalNoise" baseFrequency=".06" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="1.6" xChannelSelector="R" yChannelSelector="G"/></filter>
<filter id="dry" x="-20%" y="-60%" width="140%" height="220%" color-interpolation-filters="sRGB"><feGaussianBlur stdDeviation="7"/></filter>
</defs></svg>`;

/* the signs, each in a square of 64: "a" is the darker plate, "h" a hot one, "c" what is cut out of it. AT moves a sign so that its middle is the middle of the square */
const plus=(x,y,r,t)=>`M${x-t} ${y-r}h${2*t}v${n3(r-t)}h${n3(r-t)}v${2*t}h${n3(t-r)}v${n3(r-t)}h${-2*t}v${n3(t-r)}h${n3(t-r)}v${-2*t}h${n3(r-t)}z`;
const times=(x,y,r,t)=>{const p=[[0,-t],[r-t/2,-r-t/2],[r+t/2,-r+t/2],[t,0],[r+t/2,r-t/2],[r-t/2,r+t/2],[0,t],[-r+t/2,r+t/2],[-r-t/2,r-t/2],[-t,0],[-r-t/2,-r+t/2],[-r+t/2,-r-t/2]];return"M"+p.map(([a,b])=>`${n3(x+a)} ${n3(y+b)}`).join("L")+"z"};
const SIGN={
 sheet:[["a","M8.5 17l5.5-5.5V57H45v5.5H8.5z"],["h","M18 3H38V21H56V53H18z"],["c",plus(37,35,10,2.7)],["h","M42 3L56 17H42z"]],
 make:[["a","M58 18h4V45.5l-9 9H33l4.2-4H51l7-7z"],["h","M8 7H48L54 13V41L48 47H27L15 58.5V47H8L2 41V13z"],["c",plus(17.5,27,8,2.4)+times(38.5,27,5.6,3.4)]],
 open:[["a","M4 15l5-5H24l6 6H51l4 4v7H15L4 51z"],["h","M17.5 31H63L53 59H7.5z"]]};
Object.assign(SIGN,{
 bank:[["a","M15 3H46l4 4v4H15z"],["a","M9.5 14.500H51.500l4 4v4.500H9.500z"],["h","M4 26.500H51L60 35.500V61H4z"],["c",plus(20,44,8,2.4)+times(43.5,44,5.6,3.4)]],
 pen:[["a","M46 6L58 18L53 23L41 11z"],["h","M38.9 13.100L50.9 25.100L26.9 49.100L14.9 37.100z"],["h","M12.8 39.200L24.8 51.200L7.5 56.500z"]],
 plan:[["h","M3 5H42l6 6v8H3z"],["a","M12 24.500H50l6 6v8H12z"],["h","M21 44H55l6 6v8H21z"]]});
const AT={sheet:[-.25,-.75],make:[0,-.75],open:[-1.5,-2.5],week:[0,-3],bank:[0,0],pen:[-1,1],plan:[0,0]};
/** The last sign is the week itself: one column for each day, today the bright one. With nothing solved it is a grille without light, like those on the processor. */
const weekSign=n=>week.map(([,v],i)=>{const h=!n?40:v?v*8.6:2.6,y=n?60:55;return`<path d="M${n3(1.6+i*9.1)} ${y}v${n3(-h)}h${h>4?"4.2l2 2":"6.2"}V${y}z" ${!n?'fill="#0b2416" stroke="#2c7049" stroke-width=".8"':`fill="${!v?"#1f6b42":i==6?"url(#signH)":"url(#signA)"}"`}/>`}).join("");
const art=(k,n)=>k=="week"?weekSign(n):SIGN[k].map(([m,d])=>`<path d="${d}" ${m=="c"?'class="cut"':`fill="url(#sign${m.toUpperCase()})"`}/>`).join("");
const sign=(k,n)=>`<g class="sg" transform="translate(${n3(129.5+AT[k][0]*.922)} ${n3(8+AT[k][1]*.922)}) scale(.922)">${art(k,n)}</g>`;
/** The same sign on its own, for other places: 59 px, as large as on home. */
const glowSign=k=>`<svg class="sign" data-k="${k}" viewBox="0 0 64 64" aria-hidden="true"><g class="sg" transform="translate(${AT[k].join(" ")})">${art(k)}</g></svg>`;

/** They stand on the page itself, so behind each one the rain stops showing. */
const buttons=n=>`<div class="tiles">${BTN(n).map((o,i)=>`<button class="bt ${o.main?"main":""}" data-go="${o.go}" aria-label="${o.t}, ${o.s}"><svg viewBox="0 0 318 132" width="318" height="132" fill="none" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="16" y="0" width="286" height="130" fill="#020604" filter="url(#dry)"/><circle class="pool" cx="159" cy="37" r="78" fill="url(#pool)"/>${sign(o.k,n)}<text x="159" y="93" text-anchor="middle" class="t1">${o.t}</text><text x="159" y="115" text-anchor="middle" class="t2">${o.s}</text></svg></button>`).join("")}</div>`;
/** They are drawn 318 px wide; on small windows they get smaller as a whole. */
function fitButtons(){const w=innerWidth/zoomed;document.documentElement.style.setProperty("--ts",n3((Math.min(1320,w-(w<1500?64:96))-48)/4/318))}
document.body.insertAdjacentHTML("afterbegin",LIGHTS);
return{buttons,fitButtons,glowSign,buttonPlates:SIGN}})();
