/* ===== home: the processor, three ways to begin and the last sheets; and the page with all sheets ===== */
/* s of the t problems on a sheet are solved */
const SHEETS=()=>[
 {id:1,n:"Circles and angles",d:"Today, 14:20",s:2,t:5},
 {id:2,n:"Long division",d:"Today, 11:05",s:4,t:6},
 {id:3,n:"Quadratic equations",d:"Yesterday",s:5,t:5},
 {id:4,n:"Adding fractions",d:"Monday",s:5,t:8},
 {id:5,n:"Apples, pears and coins",d:"19 December",s:7,t:7},
 {id:6,n:"Triangles and their heights",d:"18 December",s:3,t:4},
 {id:7,n:"Sine and cosine",d:"17 December",s:0,t:3},
 {id:8,n:"Two equations, two unknowns",d:"16 December",s:6,t:6},
 {id:9,n:"What our class likes to eat",d:"14 December",s:2,t:2},
 {id:10,n:"Area under a curve",d:"12 December",s:1,t:4},
 {id:11,n:"Parallel lines and every angle that a crossing line makes with them",d:"9 December",s:4,t:4},
 {id:12,n:"Big multiplication",d:"7 December",s:3,t:9}];
const HM={sheets:SHEETS(),q:"",menu:null,name:null,gone:null,empty:false}; // newest first

const pie=(s,t)=>s==t?`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="7.5" fill="#1f8f52"/><path d="M4.8 8.3l2.2 2.2 4.3-4.6" fill="none" stroke="#fff" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>`
 :`<svg viewBox="0 0 16 16"><circle cx="8" cy="8" r="6.4" fill="none" stroke="#17442b" stroke-width="2.6"/>${s?`<circle cx="8" cy="8" r="6.4" fill="none" stroke="#49dd92" stroke-width="2.6" pathLength="100" stroke-dasharray="${s/t*100} 100" transform="rotate(-90 8 8)"/>`:""}</svg>`;
const week=[["Thu",3],["Fri",0],["Sat",4],["Sun",6],["Mon",2],["Tue",5],["Wed",3]];

/* sheets are lines, without pictures: the last ones on home, all of them on their own page */
/** One sheet: how much of it is solved, its name, when it was last worked on. With "all" it can be renamed, copied, saved and deleted too. */
function row(s,all){const h=HM,q=h.q.trim(),i=q?s.n.toLowerCase().indexOf(q.toLowerCase()):-1,open=h.menu==s.id;
 return`<div class="mysheet ${open?"open":""}" data-id="${s.id}"><button class="hit" data-go="sheet" aria-label="Open ${esc(s.n)}, ${s.s} of ${s.t} solved"></button>${pie(s.s,s.t)}${h.name==s.id?`<input value="${esc(s.n)}" data-h="name" aria-label="Name of the sheet">`:`<b title="${esc(s.n)}">${i<0?esc(s.n):esc(s.n.slice(0,i))+"<mark>"+esc(s.n.slice(i,i+q.length))+"</mark>"+esc(s.n.slice(i+q.length))}</b>`}${all?`<span>${s.s} of ${s.t} solved</span>`:""}<time>${s.d}</time>${all?`<button class="more" data-h="menu" aria-expanded="${open}" aria-label="More for ${esc(s.n)}" title="More">${I("ellipsis")}</button>`:""}${open?`<div class="menu" role="menu"><button data-h="rename">${I("pencil")}Rename</button><button data-h="copy">${I("copy")}Duplicate</button><button data-go="dl-pdf">${I("save")}Save as</button><hr><button data-h="delete">${I("trash-2")}Delete</button></div>`:""}</div>`}

function homePage(){const l=HM.empty?[]:HM.sheets.slice(0,8);
 return`<div class="homep scrolls"><div id="heroAt"></div><div class="wrap">${buttons(l.length?week.reduce((a,[,v])=>a+v,0):0)}<section class="recent rows" aria-label="Recent sheets">${l.length?l.map(s=>row(s)).join("")+`<button class="toall" data-go="sheets">All my sheets${I("chevron-right")}</button>`:`<p>No sheets yet. The last ones you work on will stand here.</p>`}</section></div></div>`}
/** Home shows as many of the last sheets as fit into the window without scrolling, but at least three. */
function fitRecent(){const l=$(".recent");if(!l)return;const r=$$(".mysheet",l);for(const n of r)n.hidden=false;for(let i=r.length-1;i>2&&l.getBoundingClientRect().bottom>innerHeight-10;i--)r[i].hidden=true}

function sheetList(){const h=HM,all=h.empty?[]:h.sheets,list=all.filter(s=>s.n.toLowerCase().includes(h.q.trim().toLowerCase())),part=(t,l)=>l.length?`<h2>${t}<i>${l.length}</i></h2><div class="rows">${l.map(s=>row(s,1)).join("")}</div>`:"";
 if(!all.length)return`<div class="none"><b>No sheets yet</b>Everything you work on is kept here.<button class="btn go" data-go="sheet-new">${I("plus")}New sheet</button></div>`;
 return list.length?part("Working on",list.filter(s=>s.s<s.t))+part("Finished",list.filter(s=>s.s==s.t)):`<div class="none"><b>No sheet is called “${esc(h.q)}”</b>Try a shorter word.</div>`}
const sheetsPage=()=>`<div class="homep scrolls"><div class="sheets"><div class="ptop"><div><h1>My sheets</h1></div>${HM.empty?"":`<label class="field">${I("search")}<input placeholder="Find a sheet" value="${esc(HM.q)}" data-h="find" aria-label="Find a sheet"><button class="x" data-h="clear" aria-label="Clear">${I("x")}</button></label>`}</div><div id="sheetList">${sheetList()}</div></div></div>`;
function sheetsDraw(){const b=$("#sheetList");if(!b)return;b.innerHTML=sheetList();toast();$("[data-h=name]",b)?.select();const m=$(".menu",b);if(m&&m.getBoundingClientRect().bottom>innerHeight-8)m.classList.add("up")} // a menu that would leave the window opens upward
function toast(){$(".toast")?.remove();if(!HM.gone)return;document.body.insertAdjacentHTML("beforeend",`<div class="toast" role="status">“${esc(HM.gone.s.n)}” was deleted.<button class="btn go" data-h="undo">${I("undo-2")}Undo</button></div>`)}
function sheetsClick(b){const h=HM,k=b.dataset.h,i=h.sheets.findIndex(x=>x.id==b.closest(".mysheet")?.dataset.id),s=h.sheets[i],was=h.menu;h.menu=null;
 if(k=="menu")h.menu=was==s.id?null:s.id;else if(k=="rename")h.name=s.id;else if(k=="copy")h.sheets.unshift({...s,id:Date.now(),n:s.n+", copy",d:"Just now"});
 else if(k=="delete"){h.gone={s,i};h.sheets.splice(i,1)}else if(k=="undo"){h.sheets.splice(h.gone.i,0,h.gone.s);h.gone=null}
 else if(k=="clear"){const f=$("[data-h=find]");h.q=f.value="";f.focus()}sheetsDraw()}
function sheetsKey(e){if(e.target.dataset?.h!="name"||!["Enter","Escape"].includes(e.key))return;const v=e.target.value.trim();if(e.key=="Enter"&&v)HM.sheets.find(s=>s.id==HM.name).n=v;HM.name=null;sheetsDraw()}

/* ===== first start: no key yet, so the processor stands unlit; the right key wakes it ===== */
const ST={how:false,state:"idle"};
function startBody(){const s=ST;return frame(`<h1>Connect an AI to begin</h1><p>It checks your work, gives hints and makes problems. You bring the key.</p>
 <div class="keyrow"><label class="field ${s.state=="bad"?"bad":""}">${I("key-round")}<input type="${s.see?"text":"password"}" placeholder="Paste your key" value="${esc(s.key||"")}" data-s="key" aria-label="Your key" autocomplete="off" spellcheck="false">${s.key?`<button class="btn sq" data-s="see" aria-label="${s.see?"Hide":"Show"} the key" title="${s.see?"Hide":"Show"}">${I(s.see?"eye-off":"eye")}</button>`:""}</label><button class="btn pri" data-s="go">${s.state=="try"?"Trying it…":"Connect"}</button></div>
 <div class="under">${s.state=="bad"?`<span class="say-bad">${I("triangle-alert")}This key was not accepted. Did you copy all of it?</span>`:`Each check or hint costs a few cents.`}<button class="link" data-s="how" aria-expanded="${s.how}">Where do I get a key?</button></div>
 ${s.how?`<div class="how"><div><i>1</i><span>Open the website of an AI company, such as <b>platform.claude.com</b>, and sign in.</span></div><div><i>2</i><span>Add some credit under Billing. $5 is enough to begin.</span></div><div><i>3</i><span>Create a key, copy it and paste it above.</span></div></div>`:""}`,"",14)}
const startPage=()=>`<div class="homep start"><div id="heroAt" style="align-self:stretch"></div><div class="keyp sh" id="keyp">${startBody()}</div></div>`;
function startDraw(f){$("#keyp").innerHTML=startBody();if(f){const i=$("#keyp input");i.focus();i.setSelectionRange(999,999)}}
function startClick(b){const s=ST,k=b.dataset.s;if(k=="how")s.how=!s.how;else if(k=="see")s.see=!s.see;
 else if(k=="go"){if((s.key||"").length<8){s.state="bad";return startDraw(1)}s.state="try";startDraw();setTimeout(()=>{$("#keyp")?.classList.add("gone");keyDone()},900);return}else return;startDraw()}
