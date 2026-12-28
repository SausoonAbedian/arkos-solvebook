/* ===== the AI at the right: it judges, hints and shows, but never gives anything away unasked ===== */
const stat=(c,t,s)=>`<div class="stat"><span class="aia ${c}">${crest(84)}</span><div><b>${t}</b><span>${s}</span></div></div>`;
const checkBtn=(t="Check my solution",go="ai-busy")=>`<button class="btn pri" data-go="${go}">${I("check")}${t}</button>`;
const item=(i,t,s="",go="",c="")=>`<button class="item ${c}"${go?` data-go="${go}"`:""}>${I(i)}${t}${s?`<small>${s}</small>`:""}</button>`;
const lamps=n=>`<span class="lamps" title="Hint ${n} of 3">${[1,2,3].map(i=>`<i class="${i<=n?"on":""}"></i>`).join("")}</span>`;
const HINTS=[`<p>Look at the small triangle ${mt("OMB")}. Which two of its sides do you know?</p>`,`<p>In a right triangle, ${mt("tan x")} is the opposite side divided by the side next to the angle.</p>`,`<p>Begin like this:</p>${math(`tan x = ${frac(6,4)}`)}`];
const hintCard=(n,i)=>i<n-1?`<button class="item early" title="Show this hint again">${["A nudge","The rule","The first move"][i]}${I("chevron-down")}</button>`:`<div class="cardx"><div class="lab">${["A nudge","The rule","The first move"][i]}${i==n-1?lamps(n):""}</div>${HINTS[i]}</div>`;
const nextBtn=`<button class="btn pri" data-nextp="1">Next problem${I("arrow-right")}</button>`;
const AI={
 before:()=>stat("","Not checked yet","Check it whenever you like, finished or not.")+`<div class="two2">${checkBtn("Check with AI")}<button class="btn go" data-go="check-me">${I("user-round-check")}Check it myself</button></div>`+`<div class="list">${item("lightbulb","Give me a hint","","ai-hint1")}${item("book-open","Full solution","","ai-full")}</div>`,
 empty:()=>stat("","Nothing to check","The sheet is empty."),
 busy:()=>stat("busy","Checking…","Claude reads your 6 steps.")+`<button class="btn" style="height:42px" data-go="sheet">Stop</button>`,
 sofar:()=>stat("on","Right so far","Everything you wrote is right. It is not finished yet.")+checkBtn("Check again")+`<div class="list">${item("lightbulb","Give me a hint","","ai-hint1")}${item("book-open","Full solution","","ai-full")}</div>`,
 wrong:()=>stat("no","Not right yet","Something in it is wrong. What would help you?")+`<div class="list">${item("lightbulb","Hint","a small push","ai-hint1","hot")}${item("eye","Show where","marks the step","ai-where")}${item("book-open","Full solution","step by step","ai-full")}</div>`+checkBtn("Check again"),
 where:()=>stat("no","It is in step 5","The steps before it are right.")+checkBtn("Check again")+`<div class="list">${item("lightbulb","Hint","","ai-hint1")}${item("book-open","Full solution","","ai-full")}</div>`,
 hint:n=>stat("",n<3?"A hint":"The last hint",n<3?"The next one says more.":"After this only the full solution is left.")+`<div class="list">${Array.from({length:n},(_,i)=>hintCard(n,i)).join("")}</div>`+`<div class="list">${n<3?item("lightbulb","A stronger hint",`${n+1} of 3`,"ai-hint"+(n+1)):item("book-open","Full solution","","ai-full")}</div>`+checkBtn("Check my solution")+`<div class="foot">Hints are counted in your progress.</div>`,
 full:()=>stat("busy","The full solution","Claude writes it under yours.")+`<div class="cardx"><div class="player"><button class="btn sq" aria-label="Back">${I("skip-back")}</button><button class="btn sq go" aria-label="Pause">${I("pause")}</button><button class="btn sq" aria-label="Next">${I("skip-forward")}</button><span>Step 3 of 4</span></div><div class="pbar"><i style="width:62%"></i></div><p style="margin-top:12px">The angle at ${mt("O")} is twice as big as ${mt("x")}, because ${mt("M")} is the middle of ${mt("AB")}.</p></div><div class="lab" style="margin:2px 0 -4px">When it is done</div><div class="row"><button class="btn" data-go="ai-kept">Keep mine too</button><button class="btn go" data-go="ai-kept">Replace mine</button></div><div class="foot">With the full solution shown, this problem counts as failed.</div>`,
 short:()=>stat("on","Right!","At the first check.")+`<div class="cardx glow"><div class="lab">There is a shorter way</div><p>Two steps less than yours. Do you want to look for it yourself first?</p><div class="row" style="margin-top:12px"><button class="btn go" data-go="sheet">I will look</button><button class="btn" data-go="ai-short-open">Show it</button></div></div><button class="btn pri" data-go="ai-solved">${I("check")}Finish the problem</button>`,
 shortOpen:()=>stat("on","Right!","At the first check.")+`<div class="cardx glow"><div class="lab">The shorter way</div><p>Steps 3 to 5 can be one step.</p>${math(`${M("∠AOB")} = 2 tan${sup("−1")} ${frac(6,4)}`)}<div class="row"><button class="btn go" data-go="ai-solved">Replace 3 to 5</button><button class="btn" data-go="ai-solved">Keep mine</button></div></div>`,
 solved:()=>stat("on","Solved","Right at the first check, without help.")+nextBtn,
 withHints:()=>stat("on","Solved","With hints.")+nextBtn,
 picking:()=>stat("","Pick some problems","They come into the list at the left."),
 shown:()=>stat("","The solution is shown","This problem counts as failed.")+`<button class="btn pri" data-go="pick">${I("layers")}A similar problem</button><div class="list">${item("arrow-right","Next problem","","").replace("<button ","<button data-nextp=\"1\" ")}</div>`,
 off:()=>stat("no","No AI can be reached","Your work is saved. You can go on without it.")+`<div class="cardx"><p>Claude does not answer. Is this PC connected to the internet?</p></div><button class="btn pri" data-go="ai-busy">${I("refresh-cw")}Try again</button><div class="list">${item("key-round","Look at the AI settings","","settings")}</div>`,
 /* a person at the same computer says if it is right, without any AI */
 me:()=>`<div class="stat"><div class="who">${I("user-round-check")}</div><div><b>Is it right?</b><span>You decide. No AI is asked.</span></div></div><div class="judge"><button class="y" data-go="check-me-yes">${I("check")}Right</button><button class="n" data-go="check-me-no">${I("x")}Not right</button></div><p class="dim sml">Or mark single steps on the sheet.</p><div class="list">${item("sparkles","Ask AI instead","","ai-busy")}</div>`,
 meNo:()=>stat("no","Not right yet","A person checked it.")+`<button class="btn pri" data-go="check-me">${I("check")}Check again</button><div class="list">${item("lightbulb","Hint","from AI","ai-hint1")}${item("book-open","Full solution","from AI","ai-full")}</div>`,
 meYes:()=>stat("on","Solved","A person checked it.")+nextBtn
};
function aiPanel(k){const m=k.match(/^hint(\d)$/);return plate(/^me/.test(k)?"Your check":"Arkos AI")+`<div class="aib">${m?AI.hint(+m[1]):(AI[k]||AI.before)()}</div>`}

/* ----- the same problem in every moment of checking ----- */
const badSteps=(o={})=>[[math(M("∠AOB = 3 × 56.3°")),o],[math(M("∠AOB = 168.9°")),{}]],P1c=()=>P1(false),mine=(a,o={})=>solution(a,o).replace('id="sol"',`id="sol" data-focus="${o.focus??14}"`);
const byAI=`<span class="by">by AI</span>`,ink=(h,i)=>`<div class="ink ${i?"now":""}">${h}</div>`;
const aiSteps=(now)=>[[ink(math(`tan x = ${frac(6,4)}`)),{}],[ink(math("x = 56.3°")),{}],[ink(math(M("∠AOB = 2 · x")),now),{on:now,bare:1}],...(now?[]:[[ink(math(M("∠AOB = 112.6°"))),{}]])];
const mySteps=()=>[A1(),A2(),A3(),A4(),A5(),A6()];
const doneChip=`<span class="chip on">${I("check")}Solved</span><span class="chip">${I("lock")}Locked</span>`;
Object.assign(SHEET,{
 "ai-busy":()=>({dock:"alg",ai:"busy",frame:"busy",aiFrame:"busy",body:P1c()+mine(plain(mySteps()))}),
 "ai-sofar":()=>({dock:"alg",ai:"sofar",body:P1c()+mine([A1(),A2({ok:1}),A3(),A4()])}),
 "ai-wrong":()=>({dock:"alg",ai:"wrong",aiFrame:"off",body:P1c()+mine(plain([A1(),A2(),A3(),A4(),...badSteps()]))}),
 "ai-where":()=>({dock:"alg",ai:"where",aiFrame:"off",body:P1c()+mine([A1(),A2({ok:1}),A3(),A4(),...badSteps({bad:1})])}),
 ...Object.fromEntries([1,2,3].map(n=>["ai-hint"+n,()=>({dock:"alg",ai:"hint"+n,body:P1c()+mine([...plain([A1(),A2()]),[math(slot(1)),{on:1}]])})])),
 "ai-full":()=>({dock:"alg",ai:"full",frame:"busy",aiFrame:"busy",body:P1c()+mine(plain([A1(),...badSteps()]),{end:""})+`<hr class="thin">`+solution(aiSteps(1),{t:"Full solution",chip:byAI,end:""})}),
 "ai-kept":()=>({dock:"alg",ai:"shown",body:P1c()+mine(plain([A1(),...badSteps()]),{end:""})+`<hr class="thin">`+solution(aiSteps(0),{t:"Full solution",chip:byAI})}),
 "ai-short":()=>({dock:"alg",ai:"short",body:P1c()+mine(mySteps())}),
 "ai-short-open":()=>({dock:"alg",ai:"shortOpen",body:P1c()+mine(mySteps())}),
 "ai-solved":()=>({dock:"alg",ai:"solved",won:1,frame:"won",aiFrame:"won",body:P1c()+mine(mySteps(),{chip:doneChip,end:"",c:"done"})}),
 "ai-off":()=>({dock:"alg",ai:"off",aiFrame:"off",body:P1c()+mine(plain(mySteps()))})
});

/* ===== what the Problem bank shows of files and of what was found in them ===== */
/* a printed page, drawn small: n sets where its lines and figures stand */
function printed(n,on,num){let s=n*97+13;const r=()=>(s=s*16807%2147483647)/2147483647;let y=20,h="";h+=`<rect x="14" y="12" width="${40+r()*30}" height="4" fill="#333"/>`;for(let q=0;q<4;q++){y+=10;const fig=(n+q)%3==0;h+=`<text x="10" y="${y+5}" font-size="6.5" font-family="Georgia,serif" fill="#111" font-weight="700">${n*4+q+1}</text>`;for(let l=0;l<2+(fig?0:1);l++){h+=`<path d="M20 ${y+3}H${66+r()*38}" stroke="#9a9a9a" stroke-width="2.200"/>`;y+=6}if(fig){h+=[`<path d="M32 ${y+22}H68L32 ${y+4}z"/>`,`<circle cx="50" cy="${y+13}" r="10"/><path d="M50 ${y+13}h10"/>`,`<path d="M30 ${y+4}h42v18H30zM30 ${y+22}L72 ${y+4}"/>`][(n+q)%2+(n%3?1:0)]?.replace("<","<")||"";y+=26}y+=4;if(y>138)break}
 return `<button class="pg ${on?"on":""}" aria-pressed="${!!on}" title="Page ${num}"><svg viewBox="0 0 116 160"><rect width="116" height="160" fill="#f6f7f4"/><g fill="none" stroke="#444" stroke-width="1">${tidy(h)}</g></svg><i>${on?I("check"):""}</i><span>${num}</span></button>`}
/* pieces of the page the problems were found on, as printed */
const SRC={
 ladder:`<svg viewBox="0 0 300 184"><rect width="300" height="184" fill="#f6f7f4"/><g font-family="Georgia,serif" font-size="12.500" fill="#1a1a1a"><text x="16" y="28" font-weight="700">7</text><text x="34" y="28">A ladder 5 m long leans against a wall.</text><text x="34" y="45">Its foot stands 3 m from the wall. How</text><text x="34" y="62">high does the ladder reach?</text></g><g fill="none" stroke="#222" stroke-width="1.600"><path d="M190 78V160M110 160H214"/><path d="M190 92L139 160M190 92l-1 0"/><path d="M182 160v-8h8" stroke-width="1.100"/></g><g font-family="Georgia,serif" font-size="11" fill="#1a1a1a"><text x="140" y="122">5 m</text><text x="156" y="172">3 m</text><text x="197" y="126">?</text></g></svg>`,
 circle:`<svg viewBox="0 0 300 184"><rect width="300" height="184" fill="#f6f7f4"/><g font-family="Georgia,serif" font-size="12.500" fill="#1a1a1a"><text x="16" y="28" font-weight="700">8</text><text x="34" y="28">AB is a diameter of the circle and C</text><text x="34" y="45">lies on it. How big is the angle at C?</text></g><g fill="none" stroke="#222" stroke-width="1.600"><circle cx="150" cy="114" r="50"/><path d="M100 114H200L132 67z"/></g><g font-family="Georgia,serif" font-style="italic" font-size="13" fill="#1a1a1a"><text x="86" y="119">A</text><text x="205" y="119">B</text><text x="122" y="61">C</text></g></svg>`,
 area:`<svg viewBox="0 0 300 184"><rect width="300" height="184" fill="#f6f7f4"/><g font-family="Georgia,serif" font-size="12.500" fill="#1a1a1a"><text x="16" y="28" font-weight="700">9</text><text x="34" y="28">Find the area of the trapezoid.</text></g><g fill="none" stroke="#222" stroke-width="1.600"><path d="M92 148H222L186 66H120z"/><path d="M120 66V148" stroke-dasharray="4 3" stroke-width="1.200"/></g><g font-family="Georgia,serif" font-size="11" fill="#1a1a1a"><text x="140" y="60">4 cm</text><text x="144" y="164">8 cm</text><text x="126" y="112">5 cm</text></g></svg>`};
const FOUND=[
 ["ladder","A ladder 5 m long leans against a wall. Its foot stands 3 m from the wall. How high does the ladder reach?",()=>geo(6.6,4.9,`${ln("M5 .4V4.2H.7",{c:"#fff"})}${ln("M5 .8L1.95 4.2",{w:.07})}${ln("M4.6 4.2V3.8H5",{w:.035})}${dot(5,.8)}${dot(1.95,4.2)}${sz(2.95,2.3,"5 m",{c:"#fff"})}${sz(3.5,4.72,"3 m",{c:"#fff"})}${nm(5.45,2.6,"?")}`)],
 ["circle",`${mt("AB")} is a diameter of the circle and ${mt("C")} lies on it. How big is the angle at ${mt("C")}?`,()=>geo(6.6,4.9,`<circle cx="3.3" cy="2.6" r="2" fill="#22e06b10" stroke="#7dffae" stroke-width=".055"/>${ln("M1.3 2.6H5.3L2.58 .73z",{c:"#fff"})}${dot(1.3,2.6)}${dot(5.3,2.6)}${dot(2.58,.73)}${nm(.85,2.8,"A")}${nm(5.75,2.8,"B")}${nm(2.4,.45,"C")}`)],
 ["area","Find the area of the trapezoid.",()=>geo(6.6,4.4,`${ln("M.8 3.5H6L4.55 .8H1.95z",{f:"#22e06b10"})}${ln("M1.95 .8V3.5",{d:".16 .12",c:"#fff"})}${sz(3.25,.55,"4 cm",{c:"#fff"})}${sz(3.4,4.1,"8 cm",{c:"#fff"})}${sz(2.65,2.4,"5 cm",{c:"#fff"})}`)]];

/* ===== picking the next problem, a newer version, and checking by a person ===== */
const pencils=(sol,o)=>problem([T("Ani has 3 pencils. She gets 5 more. How many does she have now?")])+`<section id="sol" class="${o.c||""}">${cap("My solution",o.chip||`<span class="chip cnt">2 steps</span>`)}${sol}${o.end??""}</section>`;
const marks=(y,n)=>`<div class="marks2"><button class="y ${y?"on":""}" data-mark="y" title="Right" aria-label="Right">${I("check")}</button><button class="n ${n?"on":""}" data-mark="n" title="Wrong" aria-label="Wrong">${I("x")}</button></div>`;
const pickAt=sel=>{Object.assign(Bank.B,Bank.ALLB);Bank.B.sel.clear();sel.forEach(n=>Bank.B.sel.add(n));return Bank.picker()};
Object.assign(SHEET,{
 "pick":()=>({at:-1,dock:"geo",ai:"picking",stay:1,body:pickAt([20,18])}),
 "sheet-pick":()=>({name:"New sheet",saved:"Not saved yet",dock:"geo",count:"Empty",ai:"empty",stay:1,body:pickAt([])}),
 "sheet-newer":()=>({dock:"geo",at:PROBS.findIndex(p=>p.n.startsWith("A triangle")),body:`<section>${cap("Problem",`<span class="chip">${I("lock")}Version 2</span><button class="link" data-go="bank-edit">Edit</button>`)}<div class="newer">${I("layers")}<span>The bank has a newer version of this problem.</span><button class="btn" data-go="bank-one">Look at it</button><button class="btn go" data-go="sheet">Use version 3</button></div>${step(1,T("A right triangle has legs of 3 cm and 4 cm. How long is its third side?"),{fix:1})}${step(2,FIG.legs34(),{fix:1})}<hr class="thin"></section>`+solution([],{chip:`<span class="chip">Not started</span>`})}),
 "check-me":()=>({name:"Pencils and apples",dock:"ari",ai:"me",stay:1,body:pencils(step(1,math("3 + 5 = 15")+marks(0,1))+step(2,T("She has 15 pencils.")+marks(0,0)),{})}),
 "check-me-no":()=>({name:"Pencils and apples",dock:"ari",ai:"meNo",aiFrame:"off",stay:1,body:pencils(step(1,math("3 + 5 = 15"),{bad:1})+step(2,T("She has 15 pencils.")),{end:addrow()})}),
 "check-me-yes":()=>({name:"Pencils and apples",dock:"ari",ai:"meYes",won:1,frame:"won",aiFrame:"won",stay:1,body:pencils(step(1,math("3 + 5 = 8"),{ok:1})+step(2,T("She has 8 pencils."),{ok:1}),{c:"done",chip:`<span class="chip on">${I("check")}Solved</span><span class="chip">${I("user-round-check")}Checked by a person</span>`})})
});
CLICKS.push((b,d)=>{if(!d.mark)return;const on=b.classList.contains("on");$$(".on",b.parentElement).forEach(n=>n.classList.toggle("on",false));b.classList.toggle("on",!on);return true});

/* ===== the problems of a sheet: the list at the left, and a clean page for each ===== */
const PROBS=[
 {n:"A ladder on a wall",s:0,q:()=>[T(FOUND[0][1]),FOUND[0][2]()],a:()=>[math("h² = 5² − 3²"),math("h² = 16"),math("h = 4 m")]},
 {n:"Over the diameter",s:1,q:()=>[T(FOUND[1][1]),FOUND[1][2]()],a:()=>[math(M("∠ACB = 90°"))]},
 {n:"Circle in a rectangle",s:4},
 {n:"Area of a trapezoid",s:3,q:()=>[T(FOUND[2][1]),FOUND[2][2]()]},
 {n:"A triangle with a missing side",s:3,q:()=>[T("A right triangle has legs of 3 cm and 4 cm. How long is its third side?"),FIG.legs34()]}];
/** The place of the example that most screens show. */
const mainAt=()=>PROBS.findIndex(p=>!p.q);
/* the state of the open problem follows what is shown: solved, or failed once its mistake or full solution was shown */
const stateOf=(s,was=4)=>s.won?0:["shown","full","where"].includes(s.ai)?2:was;
const onSheet=s=>s.count=="Empty"?[]:s.name?[{n:s.name,s:stateOf(s),on:1}]:PROBS.map((p,i)=>i==(s.at??mainAt())?{...p,s:stateOf(s,p.s),on:1}:p);
function openProb(i){const p=PROBS[i];if(!p.q)return go("sheet");const done=p.s<3;S={at:i,dock:"geo",ai:["solved","withHints"][p.s]||"before",stay:1,body:problem(p.q())+solution(done?p.a().map(h=>[h,{ok:1}]):[],done?{chip:doneChip,end:"",c:"done"}:{chip:`<span class="chip">Not started</span>`})};show(headSheet(),sheetPage(S),"sheet");flyPlace()}
CLICKS.push((b,d)=>{if(d.pl!=null){if(!S.name)openProb(+d.pl);return true}
 if(d.nextp){const at=S.at??mainAt(),n=S.name?-1:PROBS.findIndex((p,i)=>p.s>2&&i>at);if(n<0)go("pick");else openProb(n);return true}});
/** Takes a problem off the sheet, with what was done on it; it stays in the bank. Undo brings both back. The open one makes room for its neighbor. */
let OFF=null;
CLICKS.push((b,d)=>{if(d.plx==null)return;
 if(d.plx=="undo"){const o=OFF;OFF=null;if(o.p)PROBS.splice(o.i,0,o.p);if(o.back)go(o.back);else openProb(o.i);drop($(".toast"));return true}
 const i=+d.plx,at=S.at??mainAt();if(S.name)OFF={n:S.name,back:cur};else{const[p]=PROBS.splice(i,1);OFF={i,p,n:p.n}}
 if(S.name||!PROBS.length)go("sheet-new");else if(at==i)openProb(Math.min(i,PROBS.length-1));else{if(S.at>i)S.at--;$(".probs").outerHTML=listCard(S);$(".sc").innerHTML=numbered(S);place()}
 drop($(".toast"));document.body.insertAdjacentHTML("beforeend",`<div class="toast" role="status">“${esc(OFF.n)}” is off the sheet.<button class="btn go" data-plx="undo">${I("undo-2")}Undo</button></div>`);return true});
