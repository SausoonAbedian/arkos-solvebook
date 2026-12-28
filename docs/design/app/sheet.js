/* ===== the sheet: one continuous paper in the processor's socket, steps under each other ===== */
const KIND={geo:["Geometry","rect"],alg:["Algebra","alg"],ari:["Arithmetic","ari"],chart:["Chart","chart"],text:["Text","text"]};
const latch=`<g><path d="M-36,19L-28,3H28L36,19Z" fill="url(#hsteel)" stroke="#3f8a60" stroke-width=".9"/><rect class="bar-light" x="-20" y="9" width="40" height="3.4" rx="1.6"/></g>`;
const slits=t=>`<g${t?` transform="${t}"`:""}>${range(10,k=>`<path class="slit" d="M${48+k*9},17l4,-10h4l-4,10z" style="--w:${((k%20)*.12).toFixed(2)}s"/>`)}</g>`;
const corner=`<g>${slits("")}${slits("matrix(0 1 1 0 0 0)")}<path d="M22,29l6.1,-3.5v-7l-6.1,-3.5l-6.1,3.5v7z" fill="url(#hscrew)" stroke="#07120b"/><circle cx="22" cy="22" r="2.4" fill="#07120b"/></g>`;
const socket=(h,c="")=>`<div class="socket ${c}"><div class="st">${["n","s","w","e"].map(p=>`<i class="trim ${p}"><svg>${latch}</svg></i>`).join("")}${["nw","ne","sw","se"].map(p=>`<i class="trim ${p}"><svg>${corner}</svg></i>`).join("")}<div class="op"><div class="in">${h}</div></div></div></div>`;
/* steps */
const step=(n,h,o={})=>`<div class="step ${o.fix?"":"can"} ${o.on?"on":""} ${o.bad?"bad":""} ${o.c||""}"${o.id?` id="${o.id}"`:""}><span class="idx">${n<10?"<span>0</span>":""}${n}</span><div class="bd">${h}</div><div class="end">${o.fix||o.bare?"":`<button class="backb" data-back="here" title="Go back to this step" aria-label="Go back to step ${n}">${I("history")}</button>`}${o.ok?`<span class="ok" title="Checked: right">${I("check")}</span>`:o.bad?`<span class="ok x" title="The mistake is here">${I("x")}</span>`:""}</div>${o.on&&!o.bare?`<div class="acts"><button title="Squares behind this step" aria-pressed="${!!o.sq}">${I("sq")}</button><button title="Copy step">${I("copy")}</button><button title="Delete step">${I("trash-2")}</button></div>`:""}</div>`;
const insert=`<div class="ins"><button data-back="mid" title="Insert a step here" aria-label="Insert a step here">${I("plus")}</button></div>`;
const steps=a=>a.map((s,i)=>(i&&!s[1]?.fix?insert:"")+step(i+1,s[0],s[1])).join("");
const T=(s,c="")=>`<div class="txt ${c}">${s}</div>`,mt=s=>`<span class="m">${M(s)}</span>`;
const addrow=(l="Next step")=>`<div class="addrow"><span>${l}</span>${Object.entries(KIND).map(([k,[n,i]])=>`<button class="addb" data-kind="${k}">${I(i)}${n}</button>`).join("")}</div>`;
const cap=(t,h="")=>`<div class="cap"><span class="plate">${t}</span>${h}</div>`;
const lockchip=`<span class="chip">${I("lock")}Locked</span><button class="link">Edit</button>`;
const problem=(a,extra="")=>`<section>${cap("Problem",lockchip+extra)}${a.map((s,i)=>step(i+1,s,{fix:1})).join("")}<hr class="thin"></section>`;
const solution=(a,o={})=>`<section id="sol" class="${o.c||""}">${cap(o.t||"My solution",o.chip||`<span class="chip cnt">${a.length} ${a.length==1?"step":"steps"}</span>`)}${steps(a)}${o.end??addrow()}</section>`;

let Z=1;
/** The problems of the sheet, in the same frame as the AI. The middle shows one of them, on a clean page. */
/* how far a problem on the sheet is; the first three as on Progress, where the last two are together "Not solved yet" */
const STATUS=["Solved","Solved with hints","Failed","Not started","Working on it"];
const listCard=s=>{const l=onSheet(s);return `<aside class="probs"><div class="sh" data-socket>${socket(plate("Problems")+`<div class="aib">${l.length?`<div class="plines">${l.map((p,i)=>`<div class="plw"><button class="pl" data-pl="${i}" ${p.on?`aria-current="true"`:""}><span><b>${l.length>1?i+1+". ":""}${esc(p.n)}</b><small>${STATUS[p.s]}</small></span></button><button class="plx" data-plx="${i}" title="Take it off the sheet" aria-label="Take ${esc(p.n)} off the sheet">${I("x")}</button></div>`).join("")}</div>`:`<p class="dim sml">No problems yet.</p>`}<div class="list">${item("plus","Add from the bank","",l.length?"pick":"sheet-pick")}</div></div>`,"slim")}</div></aside>`};
/** With several problems on the sheet, the open one says which it is, as in the list. */
const numbered=s=>{const i=s.side||s.name||s.count=="Empty"||s.at==-1?-1:s.at??mainAt();return i<0?s.body:s.body.replace('<span class="plate">Problem</span>',`<span class="plate">Problem ${i+1}</span>`)};
const sheetPage=s=>`<div class="sheetp ${s.side?"nolist":""} ${s.fly&&s.fly!="case"?"open":""} ${s.won?"won":""}" data-circuits>${dock(s)}${s.side?"":listCard(s)}<section class="work"><div class="sheetw" data-socket>${socket(`<div class="ph"><span class="plate">${s.plate||"Sheet"}</span><span class="rule"></span>${s.top||(s.count?`<span class="chip b">${s.count}</span>`:"")}</div><div class="paper scrolls"><div class="sc" data-zoom="${Z}" style="zoom:${Z}">${numbered(s)}</div></div>`,s.frame||"")}</div></section><aside class="ai"><div class="sh" data-socket>${socket(s.side||aiPanel(s.ai||"before",s),"slim "+(s.aiFrame||""))}</div></aside></div>`;

/* ----- the example: a circle in a rectangle ----- */
const P1=(tools=true,extra="")=>problem([T(`A circle with radius 3 cm sits in the middle of a rectangle, 12 cm by 8 cm. ${mt("O")} is its center.`),FIG.circle(tools),T(`Find the angle ${mt("AOB")}.`)],extra);
const A1=()=>[math(`x = ${frac(1,2)} ${M("∠AOB")}`),{ok:1}],A2=(o={})=>[FIG.half(o.sq),o],A3=()=>[math(`tan x = ${frac(6,4)}`),{ok:1}],A4=()=>[math("x = 56.3°"),{ok:1}],A5=()=>[math(M("∠AOB = 2 × 56.3°")),{ok:1}],A6=()=>[math(M("∠AOB = 112.6°")),{ok:1}];
const A7=()=>[`<div class="chart">${CH.angle()}</div>`,{}],A8=()=>[T("So the angle is about 112.6°. A wider rectangle gives a bigger angle."),{}];
const plain=l=>l.map(([h,o])=>[h,{...o,ok:0}]);

/* charts */
const CH={
 angle(){const x=v=>52+v*18,y=v=>160-v*.74;let d="";for(let i=0;i<=40;i++)d+=(i?"L":"M")+x(i/2)+" "+y(2*Math.atan(i/16)*180/Math.PI).toFixed(1);let g="";for(let i=0;i<=20;i+=4)g+=`<path d="M${x(i)} 160v4" stroke="#2fae69"/>${i?`<path d="M${x(i)} 160V27" stroke="#0d2a1a"/>`:""}<text x="${x(i)}" y="178" text-anchor="middle">${i}</text>`;for(let i=60;i<=180;i+=60)g+=`<path d="M52 ${y(i)}H412" stroke="#0d2a1a"/><text x="44" y="${y(i)+4}" text-anchor="end">${i}°</text>`;
  return `<svg viewBox="0 0 430 196" width="430" height="196" font-size="12" fill="#8fbca3" ${TYPED}>${g}<path d="${d}L412 160H52z" fill="url(#area)"/><path d="M52 22V160H416" fill="none" stroke="#2fae69" stroke-width="1.2"/><path d="${d}" fill="none" stroke="#7dffae" stroke-width="2.2" stroke-linejoin="round"/><path d="M${x(12)} 160V${y(112.6)}H52" fill="none" stroke="#d6ffe4" stroke-dasharray="3 3" stroke-width=".9"/><circle cx="${x(12)}" cy="${y(112.6)}" r="7" fill="#7dffae" fill-opacity=".25"/><circle cx="${x(12)}" cy="${y(112.6)}" r="3.6" fill="#fff"/><g transform="translate(${x(12)+10} ${y(112.6)+10})"><rect width="104" height="23" rx="5" fill="#0a1a12" stroke="#1f6b42"/><text x="52" y="16" text-anchor="middle" fill="#fff">12 cm, 112.6°</text></g><text x="56" y="16" font-family="Tektur" font-size="10" letter-spacing="1.6" fill="#c4f6d8">ANGLE AOB</text><text x="412" y="193" text-anchor="end" font-family="Tektur" font-size="10" letter-spacing="1.6" fill="#c4f6d8">SIDE AB, CM</text></svg>`},
 /** A plane with squares: f are drawn curves, o adds marks. X from -4 to 6, Y from -5 to 6, 34 px a unit. */
 plane({fs=[],marks="",x0=-3,x1=6,y0=-3,y1=6,u=32,shade=""}){const W=(x1-x0)*u,H=(y1-y0)*u,X=x=>n3((x-x0)*u),Y=y=>n3((y1-y)*u);let g="";for(let i=x0;i<=x1;i++)g+=`<path d="M${X(i)} 0V${H}" stroke="#0f3421"/>${i&&i!=x0&&i!=x1?`<text x="${X(i)}" y="${Y(0)+16}" text-anchor="middle">${String(i).replace("-","−")}</text>`:""}`;for(let i=y0;i<=y1;i++)g+=`<path d="M0 ${Y(i)}H${W}" stroke="#0f3421"/>${i&&i!=y0&&i!=y1?`<text x="${X(0)-8}" y="${Y(i)+4}" text-anchor="end">${String(i).replace("-","−")}</text>`:""}`;
  const curve=(f,c,w=2.2)=>{let d="",up=false;for(let i=0;i<=240;i++){const x=x0+(x1-x0)*i/240,y=f(x);if(y>y1+1||y<y0-1||!isFinite(y)){up=false;continue}d+=(up?"L":"M")+X(x)+" "+Y(y);up=true}return `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round"/>`};
  return `<svg viewBox="-2 -2 ${W+4} ${H+4}" width="${W+4}" height="${H+4}" font-size="12.5" fill="#8fbca3" ${TYPED}><defs><clipPath id="plc"><rect width="${W}" height="${H}"/></clipPath></defs>${g}<path d="M0 ${Y(0)}H${W}M${X(0)} ${H}V0" stroke="#2fae69" stroke-width="1.4"/><path d="M${W-8} ${Y(0)-4}l8 4-8 4M${X(0)-4} 8l4-8 4 8" fill="none" stroke="#2fae69" stroke-width="1.4"/><text x="${W-10}" y="${Y(0)-9}" ${HAND} font-size="15" fill="#c4f6d8">x</text><text x="${X(0)+10}" y="13" ${HAND} font-size="15" fill="#c4f6d8">y</text><g clip-path="url(#plc)">${typeof shade=="function"?shade(X,Y):""}${fs.map(([f,c,w])=>curve(f,c,w)).join("")}</g>${typeof marks=="function"?marks(X,Y):marks}</svg>`}
};
const ringAt=(X,Y,x,y)=>`<circle cx="${X(x)}" cy="${Y(y)}" r="8" fill="#7dffae" fill-opacity=".22"/><circle cx="${X(x)}" cy="${Y(y)}" r="4.4" fill="#020604" stroke="#fff" stroke-width="2"/>`;

const SHEET={
 "sheet":()=>({stay:1,dock:"alg",inst:["ruler","prot"],body:P1()+solution([...plain([A1(),A2()]),[A3()[0],{on:1}],...plain([A4(),A5(),A6(),A7(),A8()])])}),
 "sheet-new":()=>({name:"New sheet",saved:"Not saved yet",dock:"geo",count:"Empty",ai:"empty",body:`<div class="blank"><h2>${"What comes first?"}</h2><div class="two"><button class="bigb" data-go="sheet-pick">${glowSign("bank")}<b>From the bank</b><small>Pick one problem or several</small></button><div class="bigb still2"><b>A step of my own</b><small>Without any problem</small><div class="kinds">${Object.entries(KIND).map(([k,[n,i]])=>`<button class="addb" data-kind="${k}">${I(i)}${n}</button>`).join("")}</div></div></div></div>`})
};
SHEET["sheet-case"]=()=>({...SHEET.sheet(),dock:"geo",fly:"case"});

/* ===== the history is in the steps: go back to one, then go on from there or put a step in between ===== */
const BACK={gone:null};
/** What stands below a step, down to the row that adds the next one. */
const below=st=>{const l=[];for(let n=st.nextElementSibling;n&&!n.matches(".addrow:not(.mid)");n=n.nextElementSibling)l.push(n);return l};
const numOf=st=>+$(".idx",st).textContent,span=l=>{const n=l.filter(x=>x.matches(".step")).map(numOf);return n.length==1?`Step ${n[0]}`:`Steps ${n[0]} to ${n.at(-1)}`};
const backOff=()=>{drop($(".backp"));$$(".later,.here").forEach(n=>n.classList.remove("later","here"));$$(".addrow.mid").forEach(drop)};
const counted=st=>{const c=$(".cap .chip",st.parentElement),n=$$(":scope>.step",st.parentElement).length;if(c&&/steps?$/.test(c.textContent))c.textContent=`${n} ${n==1?"step":"steps"}`};
function goBack(k,b){
 if(k=="undo"){const g=BACK.gone;g.at.after(...g.l);counted(g.at);BACK.gone=null;drop($(".toast"));return}
 const st=k=="mid"&&b.closest(".ins")?b.closest(".ins").previousElementSibling:k=="here"?b.closest(".step"):$(".step.here");backOff();if(k=="no")return;
 const l=below(st),n=numOf(st);
 if(k=="here"){st.classList.add("here");for(const x of l)x.classList.add("later");const end=l.length?l.at(-1).nextElementSibling:st.nextElementSibling;end?.classList.add("later");const what=span(l).toLowerCase();
  st.insertAdjacentHTML("afterend",`<div class="backp"><b>You are back at step ${n}</b><div><button class="btn go" data-back="on"><span>Continue from here<small>Takes out ${what}</small></span></button><button class="btn" data-back="mid"><span>Add a step in between<small>Keeps ${what}</small></span></button><button class="btn quiet" data-back="no">Cancel</button></div></div>`);$(".backp button").focus({preventScroll:true});$(".backp").scrollIntoView({block:"nearest"})}
 if(k=="mid"){st.insertAdjacentHTML("afterend",addrow("New step"));st.nextElementSibling.classList.add("mid");st.nextElementSibling.scrollIntoView({block:"nearest"})}
 if(k=="on"){BACK.gone={at:st,l};l.forEach(drop);if(!st.nextElementSibling)st.insertAdjacentHTML("afterend",addrow());counted(st);drop($(".toast"));document.body.insertAdjacentHTML("beforeend",`<div class="toast" role="status">${span(l)} ${l.filter(x=>x.matches(".step")).length==1?"is":"are"} taken out.<button class="btn go" data-back="undo">${I("undo-2")}Undo</button></div>`)}}
CLICKS.push((b,d)=>{if(!d.back)return;goBack(d.back,b);return true});
document.addEventListener("keydown",e=>{if(e.key=="Escape"&&$(".backp"))goBack("no")});
