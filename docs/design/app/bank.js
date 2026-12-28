/* ===== the Problem bank: problems, the ways they come in, curriculums, and picking on a sheet (2026-12-24) =====
   One idea carries all of it: the same plain line for a problem everywhere, only its name and where it stands,, and the same three glowing signs for the ways in. */
const Bank=(()=>{
/* ----- the problems ----- */
/* number, name, difficulty 1 to 3, where it comes from */
const P=[[1,"156 divided by 12",1,"Made by hand"],[2,"Ani's apples",1,"Made by hand"],[3,"348 times 26",2,"Made by hand"],[4,"One half and one third",1,"Made by hand"],[5,"What is missing?",1,"Made by AI"],[6,"Which comes first?",1,"Made by AI"],[7,"A triangle and its height",1,"Geometry workbook, page 8"],[8,"A quarter of eighty",1,"Made by AI"],[9,"How does it go on?",1,"Made by AI"],[10,"The 9:40 train",2,"Photo of a page"],[11,"What our class likes",1,"Made by hand"],[12,"A ladder on a wall",2,"Geometry workbook, page 12"],[13,"Over the diameter",2,"Geometry workbook, page 12"],[14,"Area of a trapezoid",1,"Geometry workbook, page 12"],[15,"Two roots",2,"Made by hand"],[16,"Two equations at once",2,"Made by hand"],[17,"A line across two",2,"Made by hand"],[18,"Three squares",2,"Made by AI"],[19,"A six on the die",1,"Made by AI"],[20,"Circle in a rectangle",3,"Made by hand"],[21,"Sine meets cosine",2,"Made by AI"],[22,"Area under a curve",3,"Made by hand"]]
 .map(([no,t,d,src])=>({no,t,d,src}));
const by=n=>P[n-1],LV=["","Easy","Medium","Hard"];
/** How hard, as the slits of the processor. */
const lvl=(d,w)=>`<span class="lvl" title="${LV[d]}">${[1,2,3].map(i=>`<i class="${i<=d?"on":""}"></i>`).join("")}${w?`<em>${LV[d]}</em>`:""}</span>`;
/** A problem is one line: its name, and in light words where it stands, without the curriculum it is listed under. The same line in the bank, on a sheet and in a group. own: it can be moved to a group from here */
const rowB=(p,tick,under,own)=>{const w=p.at.filter(c=>c!=under),id="p:"+p.no,open=own&&B.menu==id;return `<div class="mysheet prow ${tick==null?"":"picks"} ${own?"mine":""} ${open?"open":""}" ${own?`draggable="true" data-drag="p${p.no}"`:""}><button class="hit" ${tick==null?`data-go="bank-one"`:`data-bk="tick" data-v="${p.no}" aria-pressed="${tick}"`} aria-label="${esc([p.t,...w].join(", "))}"></button>${tick==null?"":`<i class="tk ${tick?"on":""}">${tick?I("check"):""}</i>`}<b title="${esc(p.t)}">${esc(p.t)}</b><span title="${esc(w.join(", "))}">${esc(w.join(", "))}</span>${own?dots(id,open,p.t)+(open?moveMenu(p):""):""}</div>`};
const dots=(id,open,t)=>`<button class="more" data-bk="menu" data-v="${id}" aria-expanded="${open}" aria-label="More for ${esc(t)}" title="More">${I("ellipsis")}</button>`;

/* ----- finding: search, and the groups one makes oneself. They stand for no curriculum, hold problems and subgroups as deep as one likes, and only one of them is seen at a time, with the way to it above (user, 2026-12-26).
   The curriculums are the same list on another tree: on their tab one only looks, and "Edit" opens the same place in the designer (user, the same day: "edit should go to the curriculum designer") ----- */
/* menu: the one that is open, at: the group one is in, from: the first line of the page one sees, into: the group that problems are being picked for, back: where one was before that */
const TOP=-1,B={q:"",menu:null,at:TOP,from:0,into:null,back:TOP,sel:new Set()},ALLB={q:"",menu:null,at:TOP,from:0,into:null,ai:null};
/* name: the group being edited, draft: what is typed for its name, in: the tree it stands in, fresh: that tree as it was before a new one, was and of: a tree as it was before the last change that can be undone. The root holds what is in no group, without a list of its own */
const G={root:null,name:null,draft:"",in:null,fresh:null,was:null,of:null};
/* home: the tree of this page, the curriculums or one's own groups. tree: the one that is walked through; while problems are picked that is always the bank */
const isC=()=>/^cur/.test(cur)&&cur!="cur-ai",isD=()=>PAGES[cur]==designer,looks=()=>isC()&&!isD(),inCur=id=>[curPage,designer].includes(PAGES[id]),isP=()=>/^progress/.test(cur),home=()=>isP()?Progress.root():isC()?CR:G.root,tree=()=>B.into==null?home():G.root;
/** A tree as it was. The list of the curriculums stays the same list, because others look into it too. */
const restore=(r,was)=>{const o=JSON.parse(was);if(r==CR)CURS.splice(0,Infinity,...o.kids);else Object.assign(r,o)};
const groupIn=(r,k)=>pathTo(r,+k)?.at(-1)||r,here=()=>groupIn(tree(),B.at),target=()=>B.into==null?null:groupIn(home(),B.into),under=x=>x.kids.flatMap(y=>[y,...under(y)]),groupsOf=(no,r=G.root)=>[r,...under(r)].filter(g=>g.l.includes(no));
/** Puts a problem into a group. It is then no longer listed in the groups around that one. */
const put=(no,k,r=home())=>{for(const x of pathTo(r,k).slice(0,-1))x.l=x.l.filter(n=>n!=no);const g=groupIn(r,k);if(g!=G.root&&!g.l.includes(no))g.l.unshift(no)};
const found=()=>P.filter(p=>(!B.ai||B.ai.includes(p.no))&&!target()?.l.includes(p.no)&&[p.t,p.no,p.src,LV[p.d],...p.at].join(" ").toLowerCase().includes(B.q.trim().toLowerCase())).sort((a,b)=>!!a.made-!!b.made||b.no-a.no); /* the real examples first, then the made-up ones */
const num=n=>n.toLocaleString("en-US");
const inside=x=>[...new Set([...(x.l||[]),...(x.kids||[]).flatMap(inside)])];
/** A tree as a menu that goes in step by step, because it can be as deep as its maker likes: a name with an arrow opens, one without is the place. act: what a place does, min: how deep a place has to be, off: where it is already, not: what can't go into itself */
const stepper=(root,act,{min=2,off=[],not,head="",foot=""}={})=>{const p=E.step&&pathTo(root,E.step)||[root],x=p.at(-1),top=p.length==1;
 return `<div class="menu gm">${top?head:`<button class="up1" data-bk="step" data-v="${p.at(-2).k}">${I("chevron-left")}<span class="ell">${esc(named(x))}</span></button><hr>${p.length>=min&&!off.includes(x.k)?`<button ${act(x.k)}>${I("check")}<span class="ell">Put it here</span></button>`:""}`}${x.kids.filter(y=>y.k!=not).map(y=>{const deep=y.kids.some(z=>z.k!=not)||p.length+1<min;return `<button ${deep?`data-bk="step" data-v="${y.k}"`:act(y.k)} ${!deep&&off.includes(y.k)?"disabled":""}><span class="ell">${esc(named(y))}</span>${deep?I("chevron-right"):""}</button>`}).join("")}${foot}</div>`};
const moveMenu=p=>{const x=here(),r=home();return stepper(r,k=>`data-bk="move" data-v="${k} ${p.no}"`,{off:groupsOf(p.no,r).map(g=>g.k),head:(B.q||x==G.root?"":`<button data-bk="leave" data-v="${p.no}">${I("x")}<span class="ell">Take out of “${esc(named(x))}”</span></button><hr>`)+(r.kids.length?`<span class="lab">${B.q?"Put in":"Move to"}</span>`:""),foot:`${r.kids.length?"<hr>":""}<button data-bk="newgroup" data-v="${p.no}">${I("plus")}${x==r||CURS.includes(x)?"New group":"New subgroup"}</button>`})};
/** Where a whole group can go: anywhere but into itself. */
const moveGroup=g=>{const r=home(),up=pathTo(r,g.k).at(-2);return stepper(r,k=>`data-bk="mg" data-v="${k} ${g.k}"`,{off:[up.k],not:g.k,head:`<span class="lab">Move to</span>${up==r||r==CR?"":`<button data-bk="mg" data-v="${r.k} ${g.k}"><span class="ell">${esc(named(r))}</span></button>`}`})};
/** The way from the root to where one is. Every name but the last leads back there. */
const crumbs=tick=>{const r=tree(),p=(pathTo(r,B.at)||[r]).slice(isD()&&r==CR?1:0),x=p.at(-1),mine=!tick&&!isD()&&!isP()&&p.length>1,to=B.menu=="m:"+x.k,open=to||B.menu=="g:"+x.k;return r!=G.root||r.kids.length?`<nav class="crumbs" aria-label="Where you are">${p.map((x,i)=>i<p.length-1?`<button data-bk="enter" data-v="${x.k}"><span>${esc(named(x))}</span></button>${I("chevron-right")}`:mine&&G.name==x.k?`<i class="last ed">${nameIn()}<i class="hered">${done}</i></i>`:`<i class="last"><b tabindex="-1" aria-current="page"><span>${esc(named(x))}</span></b>${mine?`<i class="hered ${open?"open":""}">${dots("g:"+x.k,open,named(x))}${to?moveGroup(x):open?groupMenu(x):""}</i>`:""}</i>`).join("")}</nav>`:""};
/* a name is changed right where it stands, on its line or in the way above */
const nameIn=()=>`<input data-gn value="${esc(G.draft)}" placeholder="A name for the group" aria-label="Name">`,done=`<button class="more" data-bk="done" data-v="" aria-label="Done" title="Done">${I("check")}</button>`;
const groupMenu=g=>{const up=pathTo(home(),g.k).at(-2),l=up.kids,one=(k,i,t,off)=>`<button data-bk="${k}" data-v="${g.k}" ${off?"disabled":""}>${I(i)}${t}</button>`;const order=()=>B.q||l.length<2?"":one("gup","chevron-up","Move up",l[0]==g)+one("gdown","chevron-down","Move down",l.at(-1)==g),gone=`<hr>${one("gdel","trash-2",up==CR?"Delete curriculum":"Delete group")}`;
 const at=g.k==B.at;if(looks())return `<div class="menu">${one("design","pencil","Edit")}${up==CR&&!at?order():""}${gone}</div>`;
 return `<div class="menu">${at?"":one("into","plus","Add problems")}${one("gname","pencil","Rename")}${at?"":order()}${one("mto","folder-input","Move to")}${gone}</div>`};
const groupRow=(g,tick)=>{const id="g:"+g.k,edit=G.name==g.k,to=B.menu=="m:"+g.k,open=B.menu==id||to,n=many(inside(g).length,"problem"),name=esc(named(g));return `<div class="mysheet prow mine gset ${open?"open":""} ${edit?"ed":""}" data-n="${inside(g).length}" ${tick||edit||looks()?"":`draggable="true" data-drag="g${g.k}" data-k="${g.k}"`}><button class="hit" data-bk="enter" data-v="${g.k}" aria-label="Open ${name}, ${n}"></button>${I("folder")}${edit?nameIn():`<b title="${name}">${name}</b>`}<span>${n}</span>${tick?`<i class="more on">${I("chevron-right")}</i>`:edit?done:dots(id,open,named(g))}${to?moveGroup(g):open?groupMenu(g):""}</div>`};
/* ----- pages: as many lines as fit into the window, so that nothing has to be scrolled, however many problems there are (user, 2026-12-26: "it depends on the page size height"). all: how many fit without the numbers of the pages below them, some: with them, h: how high a line is ----- */
let FIT={all:12,some:11,h:46};
/** The numbers of the pages: always the first, the last and those around the one that is seen, and always as many, so that nothing moves under the mouse. */
const pager=(at,n)=>{const l=n<8?[...Array(n).keys()]:at<4?[0,1,2,3,4,-1,n-1]:at>n-5?[0,-1,n-5,n-4,n-3,n-2,n-1]:[0,-1,at-1,at,at+1,-1,n-1],go1=(v,t,i,off)=>`<button class="${v}" data-bk="page" data-v="${v}" aria-label="${t}" title="${t}" ${off?"disabled":""}>${I(i)}</button>`;
 return `<nav class="pager" aria-label="Pages">${go1("prev","The page before","chevron-left",!at)}${l.map(i=>i<0?"<span>…</span>":`<button data-bk="page" data-v="${i}" aria-label="Page ${i+1} of ${n}" ${i==at?`aria-current="page"`:""}><b>${num(i+1)}</b></button>`).join("")}${go1("next","The next page","chevron-right",at==n-1)}</nav>`};
const pagesOf=lines=>{const n=lines.length;if(n<=FIT.all){B.from=0;return `<div class="rows">${lines.map(f=>f()).join("")}</div>`}
 const pages=Math.ceil(n/FIT.some),at=Math.min(pages-1,Math.floor(B.from/FIT.some));B.from=at*FIT.some;return `<div class="rows" style="min-height:${FIT.some*FIT.h}px">${lines.slice(B.from,B.from+FIT.some).map(f=>f()).join("")}</div>${pager(at,pages)}`};
/** Measures how many lines fit, and lists again if that has changed. The page then is the one with the line that stood at the top. A card to pick from leaves room for its own head and foot. At least five lines, and then the window scrolls. */
function fitList(){const l=$("#blist"),r=l&&$(".rows",l),row=r&&$(".mysheet",r),box=l?.closest(".pagep,.paper");if(!row||!box)return;
 const h=row.offsetHeight,z=row.getBoundingClientRect().height/h||1,card=!!l.closest(".picker"),top=card?400:(r.getBoundingClientRect().top-box.getBoundingClientRect().top)/z+box.scrollTop+16,room=box.clientHeight-top,few=n=>Math.max(5,Math.floor(n/h)),now={all:card?few(room)+1:few(room),some:few(card?room:room-54),h};
 if(now.all!=FIT.all||now.some!=FIT.some||now.h!=FIT.h){FIT=now;l.innerHTML=rowsB(card?1:undefined)}}
addEventListener("resize",()=>requestAnimationFrame(fitList));
/** What is in the group one is in: its subgroups, then its problems. At the root of the bank these are the ones in no group, and at the root of the curriculums there are none. A search looks through everything below. */
function rowsB(tick){if(isP())return Progress.list();const l=found(),x=here(),top=x==G.root,q=B.q.trim().toLowerCase(),line=p=>rowB(p,tick?B.sel.has(p.no):null,isC()&&!tick?pathTo(CR,B.at)?.[1]?.n:null,!tick&&!looks());if(B.ai)return pagesOf(l.map(p=>()=>line(p)));
 const gs=q?under(x).filter(g=>named(g).toLowerCase().includes(q)):x.kids,in1=new Set(top||q?inside(x):x.l),ps=top&&q?l:l.filter(p=>in1.has(p.no)!=top);
 return crumbs(tick)+(gs.length||ps.length?pagesOf([...gs.map(g=>()=>groupRow(g,tick)),...ps.map(p=>()=>line(p))]):q?`<div class="none"><b>Nothing fits that</b>Try a shorter word.</div>`:x==CR?`<div class="none"><b>No curriculum yet</b>Make one yourself, or let AI make it.</div>`:`<div class="none"><b>Nothing in it yet</b>${tick?"":looks()?"“Edit” in the three dots adds problems and groups.":"Add problems from the bank, or make a group."}</div>`)}
/** The field to search in, the same on every page with this list. */
const field=hint=>`<label class="field">${I("search")}<input data-bk="q" value="${esc(B.q)}" placeholder="${esc(hint)}" aria-label="${esc(hint)}">${B.q?`<button class="x" data-bk="clear" aria-label="Clear">${I("x")}</button>`:""}</label>`;
const finder=tick=>{if(isP())return Progress.finder();const x=here(),top=x==G.root,add=(k,i,t,v=x.k)=>`<button class="btn quiet" data-bk="${k}" data-v="${v}">${I(i)}${t}</button>`;return `<div class="bfil">${field(top?"Find a problem":x==CR?"Find in curriculums":`Find in “${named(x)}”`)}${tick||looks()?"":`<span class="newg">${top?"":add("into","plus","Add problems")}${isC()?add("aiin","sparkles","Problems from AI"):""}${add("newgroup","folder-plus",top||CURS.includes(x)?"New group":"New subgroup","")}</span>`}</div>`};
/** The name that is being typed counts, whatever is clicked next. A new group without one is not kept, and a problem that was to go into it stays where it was. */
const keepName=()=>{if(G.name==null)return;const g=groupIn(G.in,G.name);g.n=G.draft.trim()||g.n;if(!g.n)restore(G.in,G.fresh);G.name=null};
const edit=(r,g)=>Object.assign(G,{in:r,name:g.k,draft:g.n});
/** The newest stands first among one's own groups; in a curriculum the order counts, so it comes last. */
const newGroup=(to,n,l=[],last)=>{const g={n,k:++KEY,l,kids:[]};to.kids[last?"push":"unshift"](g);return g};
const tell=t=>{drop($(".toast"));document.body.insertAdjacentHTML("beforeend",`<div class="toast" role="status">${esc(t)}<button class="btn go" data-bk="undog" data-v="">${I("undo-2")}Undo</button></div>`)};
/** What the note says when a group is deleted: with how many below it, and where the problems are now. From a curriculum they are gone with it (user, 2026-12-26: "every problem related to that curriculum and descendants will be removed from the curriculum"); one's own groups give them to the group around. */
const goneTo=(g,up)=>{const n=under(g).length,c=inside(g).length;return `“${named(g)}” is deleted${n?`, with ${many(n,"subgroup")}`:""}.${!c?"":!isC()?` Its problems are now in “${named(up)}”.`:up==CR?` Its ${many(c,"problem")} ${c==1?"is":"are"} still in the bank.`:` Its ${many(c,"problem")} ${c==1?"is":"are"} out of the curriculum, but still in the bank.`}`};
const arrive=()=>{const b=$("#blist .crumbs b");b?.focus({preventScroll:true});b?.scrollIntoView({block:"nearest"})};
/* what can be done with groups, one's own and those of a curriculum. The problems themselves always stay in the bank. A note with Undo stands until the next change */
const DOES=["newgroup","gname","gdel","move","leave","gup","gdown","gset","mg","undog","into","aiin","putin"];
function groups(k,v){const x=here();
 if(k=="page"){B.from=v=="next"?B.from+FIT.some:v=="prev"?B.from-FIT.some:+v*FIT.some;B.menu=null;redraw();return true}
 if(k=="enter"){if(isD()&&pathTo(CR,+v))B.into=B.ai=null;B.at=+v;B.q="";B.menu=null;B.from=0;redraw();arrive();return true}
 if(k=="done"){redraw();return true}
 /* from looking to editing and back, at the same place */
 if(k=="design"||k=="look"){NEXT=k=="look"?B.into??B.at:+v;go(k=="look"?"cur":"cur-edit");return true}
 if(k=="mto"){B.menu="m:"+v;E.step=null;redraw();$(".menu.gm button")?.focus({preventScroll:true});return true}
 if(!DOES.includes(k))return false;
 const r=home(),was=JSON.stringify(r),out=no=>{x.l=x.l.filter(n=>n!=no)},note=t=>{G.was=was;G.of=r;tell(t)},at=k=>pathTo(r,+k).slice(-2);drop($(".toast"));
 if(k=="newgroup"){if(v)out(+v);G.fresh=was;B.q="";const g=newGroup(x,"",v?[+v]:[],isC());B.from=x.kids.indexOf(g);edit(r,g)}
 else if(k=="gname")edit(r,groupIn(r,v));
 else if(k=="gdel"){const [up,g]=at(v);if(g.k==(B.into??B.at)){B.into=B.ai=null;B.at=up.k;B.from=0}up.kids.splice(up.kids.indexOf(g),1);if(!isC()&&up!=G.root)up.l=[...new Set([...up.l,...inside(g)])];if(up==CR&&isD()){mark();go("cur");note(goneTo(g,up));return true}note(goneTo(g,up))}
 else if(k=="move"){const [to,no]=v.split(" ").map(Number);if(!B.q)out(no);put(no,to);note(`“${by(no).t}” is now in “${named(groupIn(r,to))}”.`)}
 else if(k=="leave"){out(+v);note(`“${by(+v).t}” is no longer in “${named(x)}”.`)}
 else if(k=="gup"||k=="gdown"){const [up,g]=at(v),l=up.kids,i=l.indexOf(g);l.splice(i,1);l.splice(i+(k=="gup"?-1:1),0,g)}
 /* a group dragged before or after another one */
 else if(k=="gset"){const [a,b,w]=v.split(" "),[up,g]=at(a),[to,y]=at(b);up.kids.splice(up.kids.indexOf(g),1);to.kids.splice(to.kids.indexOf(y)+(w=="post"),0,g)}
 else if(k=="mg"){const [to,g]=v.split(" "),[up,y]=at(g),t=groupIn(r,to);up.kids.splice(up.kids.indexOf(y),1);t.kids.push(y);note(`“${named(y)}” is now in “${named(t)}”.`)}
 else if(k=="undog"){restore(G.of,G.was);if(!pathTo(r,B.at))B.at=r.k}
 else{const to=k=="putin"?B.into:v?TOP:B.back,from=B.at;if(k=="putin"){B.sel.forEach(no=>put(no,B.into));changed()}B.sel.clear();Object.assign(B,ALLB,{into:v?+v:null,at:to});if(v)B.back=from;
  /* AI suggests what stands near by first */
  if(k=="aiin"){const p=pathTo(r,+v),has=p.at(-1).l;B.ai=[...new Set([...inside(p.at(-2)||p[0]),...P.map(p=>p.no)])].filter(n=>!has.includes(n)).slice(0,5);B.ai.forEach(n=>B.sel.add(n))}
  draw(cur,true);if(!v)arrive();return true}
 changed();B.menu=null;redraw();return true}

/* ----- the page: what is in the bank, and the three ways in ----- */
const way=([k,go,t,s])=>`<button class="way" data-go="${go}">${glowSign(k)}<span><b>${t}</b><small>${s}</small></span></button>`;
const WAYS=[["pen","bank-new","Make one yourself","On a sheet, with every tool"],["make","bank-ai","Ask AI","Say what to practice"],["open","bank-file","From a file","A picture, PDF, Word or LaTeX"]];
const WAYSC=[["pen","cur-make","Make a curriculum","Groups as deep as you like"],["make","cur-ai","Curriculum from AI","Say what it should cover"],["open","cur-ai","Curriculum from a document","A program, a book's contents"]];
const topB=tab=>`<div class="ptop btop"><div><h1>Problem bank</h1></div><div class="seg" role="group"><button data-go="bank" aria-pressed="${tab=="p"}">Problems</button><button data-go="cur" aria-pressed="${tab=="c"}">Curriculums</button></div></div>`;
const bankPage=empty=>`<div class="pagep scrolls"><div class="wrapk">${topB("p")}${empty?`<div class="bempty"><h2>Your bank is empty</h2><p>Every problem you make or find stays here, ready for any sheet.</p><div class="ways bigw">${WAYS.map(way).join("")}</div></div>`:B.into!=null?picker():`<div class="ways">${WAYS.map(way).join("")}</div><div id="finder">${finder()}</div><div id="blist" class="plist">${rowsB()}</div>`}</div></div>`;

/* ----- a page with a frame in the middle and a panel at the right, as beside a sheet ----- */
const onep=(top,body,side,o={})=>`<div class="onep" data-circuits><section class="work"><div class="sheetw" data-socket>${socket(`<div class="ph">${top}</div><div class="paper scrolls ${o.c||""}">${body}</div>`,o.frame||"")}</div></section><aside class="ai"><div class="sh" data-socket>${socket(side,"slim "+(o.aiFrame||""))}</div></aside></div>`;
const back=(t="Problem bank",go="bank")=>`<button class="btn quiet bk" data-go="${go}">${I("chevron-left")}${t}</button>`;
const ph=(t,h="",b=back())=>`${b}<span class="plate">${t}</span><span class="rule"></span>${h}`;
const side=(t,h)=>plate(t)+`<div class="aib">${h}</div>`;
const fact=(k,v)=>`<div class="fact"><span>${k}</span><b>${v}</b></div>`;

/* one problem and its versions */
const V={cur:3,show:false};
const VERS=[[3,"Today, 15:02","The wall has a name now",""],[2,"21 December","5 m instead of 4 m","Triangles and their heights"],[1,"19 December","From the workbook",""]];
const ladder=v=>[T(`A ladder ${v==1?4:5} m long leans against ${v==3?"the garden wall":"a wall"}. Its foot stands ${v==1?2:3} m from the wall. How high does the ladder reach?`),geo(6.6,4.9,`${ln("M5 .4V4.2H.7",{c:"#fff"})}${ln("M5 .8L1.95 4.2",{w:.07})}${ln("M4.6 4.2V3.8H5",{w:.035})}${dot(5,.8)}${dot(1.95,4.2)}${sz(2.95,2.3,v==1?"4 m":"5 m",{c:"#fff"})}${sz(3.5,4.72,v==1?"2 m":"3 m",{c:"#fff"})}${nm(5.45,2.6,"?")}`)];
const onePage=()=>onep(ph("Problem 12",V.cur==3?"":`<span class="chip">An older version</span>`,FROM?back(esc(named(pathTo(CR,B.at)?.[1]||CR)),FROM):back()),`<div class="solo one">${ladder(V.cur).map((h,i)=>step(i+1,h,{fix:1})).join("")}</div>`,
 side(esc(by(12).t),`<div class="facts">${fact("Difficulty",lvl(by(12).d,1))}${fact("From","Geometry workbook, page 12")}${fact("Curriculum",esc(by(12).at.join(", "))||"None")}${fact("My groups",esc(groupsOf(12).map(g=>g.n).join(", "))||"None")}${fact("End value",V.show?`<span class="m">4 m</span>`:`<button class="link" data-bk="value">Show it</button>`)}</div>
 <div class="lab">Versions</div><div class="vers">${VERS.map(([n,d,w,u])=>`<button class="ver" data-bk="ver" data-v="${n}" aria-pressed="${V.cur==n}"><i></i><span><b>Version ${n}</b><small>${d}</small>${w}${u?`<small class="us">${I("lock")}Used on “${u}”</small>`:""}</span></button>`).join("")}</div>
 <div class="end2">${V.cur==3?`<button class="btn pri" data-go="sheet-new">${I("plus")}Put it on a sheet</button><div class="row"><button class="btn go" data-go="bank-edit">${I("pencil")}Edit</button><button class="btn" data-go="bank">${I("trash-2")}Delete</button></div>`:`<button class="btn go" style="height:42px" data-bk="ver" data-v="3">${I("undo-2")}Bring version ${V.cur} back</button><p class="dim">It becomes version 4. Nothing is lost.</p>`}</div>`));

/* making or changing one: a sheet that is the editor of a single problem */
/* what: which of them is open, at: the places in curriculums, by their keys, in: one's own groups, step: where a menu that goes in stands, back: where a new one was begun, and one comes back to */
const E={what:null,d:2,at:[],in:new Set(),step:null,back:"bank"};
const begin=what=>{if(E.what==what)return;const old=what=="edit",k=B.into??B.at,cur1=what=="new"&&PAGES[LAST]==designer&&pathTo(CR,k),own=what=="new"&&!cur1&&k!=TOP&&pathTo(G.root,k);
 Object.assign(E,{what,d:old?by(12).d:2,at:old?whereIs(12):cur1?[k]:[],in:new Set(old?groupsOf(12).map(g=>g.k):own?[k]:[]),step:null,back:cur1?LAST:"bank"});if(cur1){FROM=LAST;B.at=k}B.menu=null};
const placeOf=k=>{for(const c of CURS){const p=pathTo(c,+k);if(p)return p}return null},whereIs=no=>{const r=[],f=x=>{if(x.l.includes(no))r.push(x.k);x.kids.forEach(f)};CURS.forEach(f);return r};
const placeMenu=()=>stepper(CR,k=>`data-bk="place" data-v="${k}"`,{off:E.at,head:E.what=="ask"&&E.at.length?`<button data-bk="unplace" data-v="${E.at[0]}">${I("x")}<span class="ell">No curriculum</span></button><hr>`:CURS.length?"":`<p class="dim">No curriculum yet.</p>`});
const pickB=(id,t,menu,c="")=>`<span class="selw ${c}"><button class="btn sel ${c}" data-bk="menu" data-v="${id}" aria-expanded="${B.menu==id}"><span class="ell">${t}</span>${I("chevron-down")}</button>${B.menu==id?menu():""}</span>`;
const stands=()=>E.at.map(placeOf).filter(Boolean);
const inGroups=()=>stepper(G.root,k=>`data-bk="eg" data-v="${k}"`,{off:[...E.in],foot:`${G.root.kids.length?"<hr>":""}<div class="newin"><label class="field"><input data-ng placeholder="${E.step&&E.step!=TOP?"A new subgroup":"A new group"}" aria-label="Name of a new group"></label><button class="btn sq" data-bk="egnew" data-v="" aria-label="Make this group" title="Make this group">${I("plus")}</button></div>`});
/** One place a problem is in: the name at the top, and below it the way down. */
const placed=(p,act)=>`<div class="inc"><span><b>${esc(named(p[0]))}</b>${p.length>1?`<small>${p.slice(1).map(x=>esc(named(x))).join(" › ")}</small>`:""}</span><button class="btn sq quiet" data-bk="${act}" data-v="${p.at(-1).k}" aria-label="Take it out of ${esc(named(p.at(-1)))}" title="Take it out">${I("x")}</button></div>`;
/** Where a problem belongs, chosen while it is made: in curriculums, and in one's own groups. The two have nothing to do with each other. For a wish to AI it is one button. */
const places=()=>E.what=="ask"?pickB("place",stands().map(p=>esc(named(p[0]))).join()||"No curriculum",placeMenu):`<div class="lab">Curriculum</div>${stands().map(p=>placed(p,"unplace")).join("")}${pickB("place",E.at.length?"Add another":"None",placeMenu,"wide2")}
 <div class="lab">My groups</div>${[...E.in].map(k=>pathTo(G.root,k)).filter(Boolean).map(p=>placed(p.slice(1),"eg")).join("")}${pickB("mine",E.in.size?"Add another":"None",inGroups,"wide2")}`;
const newIn=()=>{const i=$("[data-ng]"),n=i.value.trim();if(!n)return i.focus();E.in.add(newGroup(groupIn(G.root,E.step||TOP),n).k);B.menu=null;redraw()};
function edits(k,v){
 if(k=="step")E.step=+v||null;else if(k=="place"){E.at=E.what=="ask"?[+v]:[...E.at,+v];B.menu=null}else if(k=="unplace"){E.at=E.at.filter(x=>x!=v);B.menu=null}
 else if(k=="eg"){E.in.has(+v)?E.in.delete(+v):E.in.add(+v);B.menu=null}else if(k=="egnew"){newIn();return true}
 else if(k=="esave"){const neu=E.what=="new",n=$("#en").value.trim();if(neu)P.push({no:P.length+1,t:n||"A problem without a name",d:E.d,src:"Made by hand",at:[]});const p=neu?P.at(-1):by(12);p.d=E.d;if(n)p.t=n;
  for(const k of whereIs(p.no))if(!E.at.includes(k)){const x=placeOf(k).at(-1);x.l=x.l.filter(n=>n!=p.no)}for(const q of stands()){const x=q.at(-1);if(!x.l.includes(p.no))x.l=[p.no,...x.l]}
  for(const g of under(G.root))if(!E.in.has(g.k))g.l=g.l.filter(n=>n!=p.no);for(const k of E.in)if(pathTo(G.root,k))put(p.no,k,G.root);mark();go(neu?E.back:"bank-one");return true}
 else return false;redraw();if(k=="step")$(".menu.gm button")?.focus({preventScroll:true});return true}
const editSide=neu=>side("About this problem",`<label class="lab" for="en">Name</label><label class="field"><input id="en" value="${neu?"":esc(by(12).t)}" placeholder="A name for it"></label>
 <div id="eat">${places()}</div>
 <div class="lab">Difficulty</div><div class="seg full" role="group">${[1,2,3].map(d=>`<button data-bk="diff" data-v="${d}" aria-pressed="${E.d==d}">${LV[d]}</button>`).join("")}</div>
 <label class="lab" for="ev">End value, if there is one</label><label class="field"><input id="ev" value="${neu?"":"4 m"}" placeholder="4 m"></label><p class="dim sml">Only this is kept, never the steps. Nobody sees it before the problem is solved.</p>
 <div class="end2"><button class="btn pri" data-bk="esave" data-v="">${I("check")}${neu?"Save to the bank":"Save as version 4"}</button>${neu?"":`<p class="dim sml">Sheets that use an older version keep it.</p>`}</div>`);
const headB=(n,s)=>brand+`<div class="doc"><button class="btn sq quiet" data-go="bank" title="Problem bank" aria-label="Problem bank">${I("layers")}</button><span class="led"></span><span>${n}</span><small>${s}</small></div><div class="hr">${nav("bank")}</div>`;
Object.assign(SHEET,{
 "bank-new":()=>(begin("new"),{dock:"geo",inst:["ruler"],plate:"New problem",top:" ",head:headB("New problem","Not in the bank yet"),side:editSide(1),stay:1,body:step(1,T("A ladder 5 m long leans against a wall. Its foot stands 3 m from the wall."))+insert+step(2,ladder(2)[1],{on:1})+addrow("Next part")}),
 "bank-edit":()=>(begin("edit"),{dock:"text",plate:"Problem 12",top:`<span class="chip">Version 3</span>`,head:headB("A ladder on a wall","Saved"),side:editSide(0),stay:1,body:step(1,ladder(3)[0],{on:1})+insert+step(2,ladder(3)[1])+addrow("Next part")})});

/* asking AI, and files */
const AS={n:3,g:8,d:"Medium"};
const small=t=>`<button class="btn sel">${t}${I("chevron-down")}</button>`;
const askPage=()=>onep(ph("New problems from AI"),`<div class="solo tall"><div class="ask"><textarea rows="3" aria-label="Describe the problems">Right triangles where one side is missing. Whole numbers only, and the last one harder than the others.</textarea><div class="askb">${small("3 problems")}<span id="eat">${places()}</span>${small("Medium")}<button class="btn pri" data-go="bank-cards">Make them${I("arrow-right")}</button></div></div><div class="ideas"><button class="chip">More like problem 18</button><button class="chip">A word problem with money</button><button class="chip">Five quick ones about percent</button></div></div>`,side("Arkos AI",stat("","What should they be about?","Say it in your own words.")));
const FILES=[["image","A picture","A photo of a page works too"],["file-text","PDF or Word","You choose the pages"],["file-code","LaTeX, MD or TXT","Formulas stay formulas"]];
const filePage=()=>onep(ph("Problems from a file"),`<div class="solo tall"><button class="dropz" data-go="bank-pages">${glowSign("open")}<b>Drop a file here</b><small>or click to choose one</small></button><div class="fkinds">${FILES.map(([i,t,s],j)=>`<button data-go="${j?"bank-pages":"bank-pic"}">${I(i)}<span><b>${t}</b><small>${s}</small></span></button>`).join("")}</div></div>`,side("Arkos AI",stat("","It reads your file","Figures are drawn again with the app's own tools.")));
const chipF=(i,n)=>`<span class="chip">${I(i)}${n}</span>`;
const pagesPage=()=>onep(ph("Choose the pages",chipF("file-text","Geometry workbook.pdf"),back("From a file","bank-file")),`<div class="pages"><div class="pgs">${range(12,i=>printed(i+2,[3,4].includes(i),i+9))}</div><div class="askb"><span class="dim"><b>2 pages</b> of 24 chosen: 12 and 13</span><button class="btn quiet" data-go="bank-file">Cancel</button><button class="btn pri" data-go="bank-read">Find the problems${I("arrow-right")}</button></div></div>`,side("Arkos AI",stat("","Which pages?","Only these are sent to Claude.")));
const readPage=()=>onep(ph("Reading page 12",chipF("file-text","Geometry workbook.pdf"),""),`<div class="reading"><div class="sheet1">${range(3,i=>`<div class="bit" style="--i:${i}">${tidy(Object.values(SRC)[i])}</div>`)}<i class="beam"></i></div><div class="reads"><p><b>Page 12</b></p><ul><li>${I("check")}Problem 7, with its figure</li><li>${I("check")}Problem 8, with its figure</li><li class="nowr"><i class="spin"></i>Problem 9</li></ul><button class="btn" data-go="bank-pages">Stop</button></div></div>`,side("Arkos AI",stat("busy","Reading…","Claude looks for problems and draws their figures again.")),{frame:"busy",aiFrame:"busy"});
/* a photo of a notebook page */
const photo=`<svg viewBox="0 0 420 300" class="photo"><rect width="420" height="300" fill="#dfe6dd"/><g stroke="#8fb8c9" stroke-width="1">${range(9,i=>`<path d="M0 ${44+i*30}H420"/>`)}</g><path d="M52 0V300" stroke="#d98f8f" stroke-width="1.4"/><path d="M0 0H420V300H0z" fill="url(#phv)"/><defs><radialGradient id="phv" cx=".42" cy=".4" r=".8"><stop offset=".45" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".34"/></radialGradient></defs><g ${HAND} fill="#1d2b4a"><text x="66" y="68" font-size="22">1) A train leaves at 9:40</text><text x="92" y="98" font-size="22">and arrives at 11:15.</text><text x="92" y="128" font-size="22">How long does it travel?</text><text x="66" y="188" font-size="22">2) x² + 3x = 10</text><text x="92" y="222" font-size="22">Find x.</text></g><rect class="fnd" x="58" y="42" width="318" height="98" rx="8"/><rect class="fnd" x="58" y="162" width="200" height="72" rx="8"/></svg>`;
const picPage=()=>onep(ph("From a picture",chipF("image","notebook.jpg"),back("From a file","bank-file")),`<div class="reading pho"><div class="phw">${photo}</div><div class="reads"><p><b>2 problems found</b></p><ul><li>${I("check")}The 9:40 train</li><li>${I("check")}A quadratic equation</li></ul><button class="btn pri" data-go="bank-cards">Look at them${I("arrow-right")}</button></div></div>`,side("Arkos AI",stat("on","It read the photo","Handwriting can be misread, so look at each one.")));
const D2={yes:new Set([0])};
const cardR=(f,i)=>{const y=D2.yes.has(i);return `<article class="found ${y?"yes":""}"><div class="src">${tidy(SRC[f[0]])}<span>Page 12</span></div><div class="res">${T(f[1])}${f[2]()}<div class="fb">${y?`<span class="chip on">${I("check")}In the bank</span><button class="btn quiet" data-bk="acc" data-v="${i}">${I("undo-2")}Take back</button>`:`<button class="btn go" data-bk="acc" data-v="${i}">${I("check")}Accept</button><button class="btn" data-go="bank-new">${I("pencil")}Edit</button><button class="btn">${I("refresh-cw")}Make another</button><button class="btn quiet">${I("x")}Remove</button>`}</div></div></article>`};
const cardsPage=()=>{const n=D2.yes.size;return onep(ph("Look at each one",`<span class="chip">${n} of 3 in the bank</span>`),FOUND.map(cardR).join(""),side("Arkos AI",stat("on","3 problems found","Only what you accept goes into the bank.")+`<div class="list">${n<3?item("check","Accept all three","","","hot").replace("<button ",`<button data-bk="all" `):item("layers","Go to the bank","","bank","hot")}</div><div class="cardx"><div class="lab">What AI filled in</div><div class="facts">${fact("Difficulty",lvl(2,1))}${fact("Curriculum",stands().map(p=>esc(named(p[0]))).join()||"None")}</div><p class="dim sml" style="margin-top:8px">You can change it in each problem.</p></div>`))};

/* ----- a tree to look through before it is kept: the lines are traces, the entries their pads ----- */
const OUT=new Set(),keeps=()=>AIT.length-OUT.size;
const treeB=t=>`<div class="tree">${t.map(([d,n],i)=>{const last=k=>{for(let j=i+1;j<t.length;j++){if(t[j][0]<k)return true;if(t[j][0]==k)return false}return true};return `<div class="tr d${d} ${OUT.has(i)?"out":""}" style="--d:${d}">${range(d,k=>`<i class="tln ${k+1==d?last(d)?"end":"":last(k+1)?"no":""}" style="--k:${k}"></i>`)}<i class="pad"></i><b>${n}</b><span class="tg"><button class="tk ${OUT.has(i)?"":"on"}" data-bk="keep" data-v="${i}" aria-pressed="${!OUT.has(i)}" aria-label="Keep ${n}">${OUT.has(i)?"":I("check")}</button></span></div>`}).join("")}</div>`;
const AIT=[[0,"Week 1: What a fraction is",""],[1,"Halves, quarters and more","Read and draw a fraction."],[1,"The same in other words","See when two fractions are equal."],[1,"Which one is bigger?","Compare two fractions."],[0,"Week 2: Adding and subtracting",""],[1,"The same bottom number","Add and subtract them."],[1,"A common bottom number","Find one for two fractions."],[1,"Different bottom numbers","Add and subtract these too."],[1,"Mixed numbers","Add them without a mistake."],[0,"Week 3: Multiplying",""],[1,"A fraction of a number","Find three quarters of 20."],[1,"Fraction times fraction","See it as an area."],[1,"Making it simpler first","Shorten before multiplying."],[0,"Week 4: Dividing",""],[1,"How often does it fit?","Understand what dividing means here."],[1,"Turning it over","Use the short rule and know why it works."],[1,"Mixed numbers again","Divide them."],[0,"Week 5: All together",""],[1,"Stories with fractions","Turn a story into a calculation."],[1,"A small test","Show what you can do."]];
const aiCur=()=>onep(ph("New curriculum from AI","",back("Curriculums","cur")),`<div class="solo tall"><div class="ask"><textarea rows="2" aria-label="Describe the curriculum">Five weeks of fractions for my son, 10 years old. A little every day, and a small test at the end.</textarea><div class="askb"><button class="btn">${I("paperclip")}Add a document</button><button class="btn go" style="margin-left:auto">${I("refresh-cw")}Make it again</button></div></div><div class="gap"></div>${treeB(AIT)}</div>`,side("Arkos AI",stat("on",many(keeps(),"group"),"Take out what doesn't fit. You can change everything later.")+`<label class="lab" for="cn">Name</label><label class="field"><input id="cn" value="Five weeks of fractions"></label><button class="btn pri" data-go="cur">${I("check")}Keep this curriculum</button>`));
const TREE=[[0,"Book 1: Numbers and counting"],[1,"Primes","Break any number into primes and use it."],[2,"What makes a prime"],[2,"How many divisors?"],[2,"The biggest one in common"],[2,"The last digit"],[1,"Counting without listing","Count large sets by thinking."],[2,"One choice after another"],[2,"When order doesn't matter"],[2,"Counting the rest instead"],[1,"Patterns","Find the rule, then prove it."],[2,"Sums of a row"],[2,"What comes back again"],[0,"Book 2: Shapes"],[1,"Similar triangles everywhere"],[2,"Finding the hidden pair"],[2,"Areas and their ratio"],[2,"Lines in a trapezoid"],[1,"Circles and their angles"],[2,"Over the same arc"],[2,"Two lines from one point"],[2,"Four points on a circle"],[2,"Touching lines"]];

/* ----- curriculums: every one is the same thing, a tree. There is one kind of entry, a group: it holds groups, problems or both, as deep as its maker wants. What a depth is called doesn't matter to the app ----- */
let KEY=0;
const grow=flat=>{const top={kids:[]},at=[top];for(const [d,n,,id=n] of flat){const x={n,id,k:++KEY,l:[],kids:[]};at[d].kids.push(x);at[d+1]=x}return top.kids};
const CURS=[["Armenian school",ARMENIA.flatMap((g,i)=>[[0,`Grade ${i+1}: ${g[0]}`,g[2]],...g[3].flatMap(([s,l])=>[[1,s],...l.map(([n,goal])=>[2,n,goal,i+1+" "+n])])])],["Competition math",TREE],["Five weeks of fractions",AIT]].map(([n,flat])=>({n,k:++KEY,l:[],kids:grow(flat)})),CR={n:"All curriculums",k:-2,l:[],kids:CURS}; /* the root of all curriculums */
/* which of the real problems stand where; the made-up ones are put beside them */
const GIVEN={"Armenian school":{"8 Pythagoras":[18,12],"8 Trapezium":[14],"8 Thales' theorem":[13],"8 Two equations, two unknowns":[16],"8 Quadratic equations":[15],"8 Areas":[14,7],"7 Parallel lines":[17]},"Competition math":{"Sums of a row":[9],"Finding the hidden pair":[18],"Areas and their ratio":[14],"Over the same arc":[13]},"Five weeks of fractions":{"Different bottom numbers":[4]}};
for(const c in MADE)for(const id in MADE[c]){const [n,d,...names]=MADE[c][id];for(let i=0;i<n;i++){P.push({no:P.length+1,t:names[i%names.length](Math.floor(i/names.length)),d:Math.min(3,d+(i%6==5)),src:"Made by AI",made:1});(GIVEN[c][id]||=[]).push(P.length)}}
for(const c of CURS){const fill=x=>{if(GIVEN[c.n][x.id])x.l=GIVEN[c.n][x.id];x.kids.forEach(fill)};c.kids.forEach(fill)}
/** Every problem knows the names of the curriculums it stands in. */
const mark=()=>{for(const p of P)p.at=[];for(const c of CURS)for(const n of inside(c))by(n).at.push(c.n)};mark();
const many=(n,w)=>`${num(n)} ${w}${n==1?"":"s"}`;
const pathTo=(x,k)=>{if(x.k==k)return[x];for(const c of x.kids){const p=pathTo(c,k);if(p)return[x,...p]}return null};
/* one's own groups, made up */
{const g=(n,l,kids=[])=>({n,k:++KEY,l,kids});G.root={n:"All problems",k:TOP,l:[],kids:[g("Team A",[18,12,10],[g("Homework",[9],[g("Week 1",[8,6,5]),g("Week 2",[4,3])]),g("Hard ones",[20])]),g("Team B",[18,11,2]),g("For the test on Friday",[21,16,15])]}}
const named=x=>x.n||(CURS.includes(x)?"New curriculum":"No name yet");
/* drag: what is being dragged */
const D={drag:null};
const SHOWN={"cur-arm":["Armenian school"],"cur-give":["Armenian school","Grade 8: Roots, quadratics and Pythagoras","Geometry","Similar triangles"],"cur-own":["Competition math","Book 1: Numbers and counting","Primes","What makes a prime"],"cur-edit":["Armenian school","Grade 8: Roots, quadratics and Pythagoras","Geometry","Pythagoras"]};
const trail=names=>{let x=CR;for(const n of names)x=x.kids.find(k=>k.n==n)||x;return x.k};
/** The curriculums, to look through, on the same page as the problems. */
const curPage=()=>`<div class="pagep scrolls"><div class="wrapk">${topB("c")}<div class="ways">${WAYSC.map(way).join("")}</div><div id="finder">${finder()}</div><div id="blist" class="plist">${rowsB()}</div></div></div>`;
/** The designer: the same list, to be changed, and at the right what one is in: its name, what it is part of and how much is in it. Goals, and where a curriculum is from, are gone (user, 2026-12-26: "Remove the both") */
const aside=()=>{const p=pathTo(CR,B.into??B.at)||[CR],x=p.at(-1),up=p.at(-2),part=up!=CR,what=part?"group":"curriculum",n=inside(x).length;
 return side(what,`<div><label class="lab" for="dn">Name</label><label class="field"><input id="dn" data-dn="n" value="${esc(x.n)}" placeholder="A name for it"></label></div>
 <div class="facts">${part?fact("Part of",`<button class="link" data-bk="enter" data-v="${up.k}">${esc(named(up))}</button>`):""}${fact("Subgroups",x.kids.length||"–")}${fact("Problems",n?num(n):"–")}</div>
 <button class="btn wide" data-bk="gdel" data-v="${x.k}">${I("trash-2")}Delete this ${what}</button>`)};
const designer=()=>onep(ph("Curriculum designer",`<span class="chip">Saved</span>`,`<button class="btn quiet bk" data-bk="look" data-v="">${I("chevron-left")}Curriculums</button>`),`<div class="dlist">${B.into!=null?picker():`<div id="finder">${finder()}</div><div id="blist" class="plist">${rowsB()}</div>`}</div>`,aside());
/* every change in a curriculum counts at once, in the bank too */
const changed=()=>{if(isC())mark()};
/* the curriculum AI made: what is kept of it */
function design(k,v){if(k!="keep")return false;const i=+v,out=!OUT.has(i),t=AIT;for(let j=i;j<t.length&&(j==i||t[j][0]>t[i][0]);j++)out?OUT.add(j):OUT.delete(j);if(!out)for(let j=i,d=t[i][0];j>=0&&d>0;j--)if(t[j][0]<d){OUT.delete(j);d=t[j][0]}const n=$("#cn").value;redraw();$("#cn").value=n;return true}
/* dragging: a group onto the upper or lower edge of another one changes the order, onto its middle puts it inside, as a problem does; a name in the way above takes both. */
const spot=e=>{const n=e.target.closest?.(".gset[data-k],.crumbs [data-bk=enter]"),d=D.drag;if(!d||!n)return null;const way=!n.dataset.k,k=+(n.dataset.k||n.dataset.v),r=n.getBoundingClientRect(),y=(e.clientY-r.top)/r.height,root=!n.dataset.k&&k==CR.k;if(root||d[0]=="g"&&pathTo(groupIn(home(),d.slice(1)),k))return null;return{n,k,w:way||d[0]=="p"||B.q?"in":y<.28?"pre":y>.72?"post":"in"}};
const clean=()=>$$(".gset,.crumbs button").forEach(n=>n.classList.remove("pre","in","post"));
document.addEventListener("dragstart",e=>{const n=e.target.closest?.("[data-drag]");if(!n)return;D.drag=n.dataset.drag;e.dataTransfer.effectAllowed="move";e.dataTransfer.setData("text/plain",n.textContent)});
document.addEventListener("dragover",e=>{const s=spot(e);clean();if(s){e.preventDefault();s.n.classList.add(s.w)}});
document.addEventListener("dragend",()=>{D.drag=null;clean()});
document.addEventListener("drop",e=>{const s=spot(e),d=D.drag;if(!s)return;e.preventDefault();D.drag=null;const id=d.slice(1);groups(...d[0]=="p"?["move",s.k+" "+id]:s.w=="in"?["mg",s.k+" "+id]:["gset",id+" "+s.k+" "+s.w])});

/* ----- picking: the same list wherever problems are needed, right at the place ----- */
function picker(){queueMicrotask(fitList);const n=B.sel.size,g=target();return `<div class="picker" id="picker"><div class="phd">${glowSign(B.ai?"make":"bank")}<b>${B.ai?"AI suggests these":g?`Problems for “${esc(named(g))}”`:"From the bank"}</b><button class="btn sq quiet" ${g?`data-bk="into" data-v=""`:`data-go="sheet"`} aria-label="Close" title="Close">${I("x")}</button></div>${B.ai?"":`<div id="finder">${finder(1)}</div>`}<div class="plist scrolls" id="blist">${rowsB(1)}</div><div class="pft"><span>${n?`<b>${n}</b> ${n==1?"problem":"problems"} chosen`:"Click the ones you want"}</span><button class="link" data-go="bank-new">Make a new one</button><button class="btn pri" ${g?`data-bk="putin" data-v=""`:`data-go="sheet"`} ${n?"":"disabled"}><span class="ell">${g?`Add to “${esc(named(g))}”`:"Put them on the sheet"}</span>${I("arrow-right")}</button></div></div>`}
const redraw=()=>{const f=document.activeElement?.dataset,k=f?.bk,v=f?.v;redo();fitList();const m=$("#blist .menu"),i=$("[data-gn]");if(m&&m.getBoundingClientRect().bottom>innerHeight-8)m.classList.add("up");if(i){i.focus();i.select();return}if(k&&v!=null&&k!="q")$$(`[data-bk=${k}]`).find(n=>n.dataset.v==v)?.focus({preventScroll:true})}; /* the keyboard stays where it was */
const redo=()=>{if($("#eat")){$("#eat").innerHTML=places();return}
 if(isD()&&document.activeElement?.dataset?.bk!="q"){const y=$(".paper").scrollTop;draw(cur,true);$(".paper").scrollTop=y;return} /* the panel at the right follows */
 const g=$("#blist")?.scrollTop||0;if($("#picker")){const a=document.activeElement?.dataset?.bk=="q";$("#picker").outerHTML=picker();$("#blist").scrollTop=g;if(a){const i=$("[data-bk=q]");i.focus();i.setSelectionRange(99,99)}return}
 if($("#blist")){const a=document.activeElement?.dataset?.bk=="q";$("#finder").innerHTML=finder();$("#blist").innerHTML=rowsB();if(a){const i=$("[data-bk=q]");i.focus();i.setSelectionRange(99,99)}return}
 const x=$(".paper")?.scrollTop||0;draw(cur,true);const q=$(".paper");if(q)q.scrollTop=x};
const PAGES={"bank":()=>bankPage(),"bank-group":()=>bankPage(),"bank-name":()=>bankPage(),"bank-add":()=>bankPage(),"bank-empty":()=>bankPage(1),"bank-one":onePage,"bank-ai":askPage,"bank-file":filePage,"bank-pic":picPage,"bank-pages":pagesPage,"bank-read":readPage,"bank-cards":cardsPage,"cur":curPage,"cur-arm":curPage,"cur-own":curPage,"cur-edit":designer,"cur-give":designer,"cur-make":designer,"cur-ai":aiCur};
/* one comes back to the group one was in from a problem and from its editor; otherwise the bank opens at the root */
let LAST=null,FROM=null,NEXT=null; /* FROM: the page of the curriculums one opened a problem from, NEXT: the group the next page of them opens at */
function draw(id,again){if(!again){keepName();const editing=["new","edit"].includes(E.what);if(id!="bank-cards")E.what=null;if(id=="bank-ai")begin("ask");const first=G.root.kids[0]?.k??TOP,inC=inCur(id);for(let i=CURS.length;i--;){const c=CURS[i];if(!c.n&&!c.l.length&&!c.kids.length)CURS.splice(i,1)} /* a new one that nothing was done with is not kept */
  if(id=="bank-one"&&LAST!="bank-one")FROM=inCur(LAST)?LAST:null;
  const stay=id=="bank-one"||(LAST=="bank-one"||editing)&&NEXT==null&&(id=="bank"||id==FROM)&&pathTo(inC?CR:G.root,B.at);LAST=id;Object.assign(B,ALLB,{at:stay?B.at:TOP,from:stay?B.from:0},{"bank-add":{into:first},"bank-group":{at:first}}[id]);B.back=first;B.sel.clear();
  if(id=="bank-name"){G.fresh=JSON.stringify(G.root);edit(G.root,newGroup(G.root,""))}V.cur=3;V.show=false;
  if(inC&&!stay){B.at=NEXT!=null&&pathTo(CR,NEXT)?NEXT:trail(SHOWN[id]||[]);if(id=="cur-give"){B.into=B.back=B.at;B.at=TOP;B.sel.add(12)}if(id=="cur-make")B.at=newGroup(CR,"",[],true).k}NEXT=null}
 show(headPage("bank"),PAGES[id](),"bank");fitList();requestAnimationFrame(fitList);if(!again)$(id=="cur-make"?"#dn":"[data-gn]")?.focus({preventScroll:true})}
CLICKS.push((b,d)=>{const k=d.bk;if(!k)return;const v=d.v;keepName();if(design(k,v)||groups(k,v)||edits(k,v))return true;
 if(k=="menu"){B.menu=B.menu==v?null:v;E.step=null}else if(k=="clear"){B.q="";B.from=0}
 else if(k=="tick"){B.sel.has(+v)?B.sel.delete(+v):B.sel.add(+v)}else if(k=="ver")V.cur=+v;else if(k=="value")V.show=true;
 else if(k=="diff"){E.d=+v;$$("[data-bk=diff]").forEach(n=>n.setAttribute("aria-pressed",n.dataset.v==v));return true}
 else if(k=="acc"){D2.yes.has(+v)?D2.yes.delete(+v):D2.yes.add(+v)}else if(k=="all")[0,1,2].forEach(i=>D2.yes.add(i));
 else return;redraw();return true});
CLICKS.push(b=>{const p=b.closest(".pg");if(!p)return;const on=p.classList.toggle("on");p.setAttribute("aria-pressed",on);p.querySelector("i").innerHTML=on?I("check"):"";const l=$$(".pg.on span").map(n=>n.textContent),t=l.length?`: ${l.length>1?l.slice(0,-1).join(", ")+" and "+l.at(-1):l[0]}`:"";$(".pages .dim").innerHTML=`<b>${l.length} ${l.length==1?"page":"pages"}</b> of 24 chosen${t}`;return true});
INPUTS.push((n,d)=>{if(d.gn==null)return;G.draft=n.value;return true});
INPUTS.push((n,d)=>{if(!d.dn)return;const x=groupIn(CR,B.into??B.at);x[d.dn]=n.value;mark();const b=$(".crumbs b span");if(b&&B.into==null)b.textContent=named(x);return true});
document.addEventListener("keydown",e=>{const d=e.target.dataset||{},enter=e.key=="Enter",esc=e.key=="Escape";if(d.ng!=null&&enter){newIn();return}if(d.gn!=null&&(enter||esc)){if(esc)G.draft="";keepName();redraw()}else if(esc&&B.menu){B.menu=null;redraw()}});
INPUTS.push((n,d)=>{if(d.bk!="q")return;B.q=n.value;B.from=0;redraw();return true});
document.addEventListener("click",e=>{if(e.target.closest(".selw,.menu,.more,[data-gn],[data-bk]"))return;if(B.menu||G.name!=null){keepName();B.menu=null;if($("#blist,#eat"))redraw()}});
return{draw,picker,here,crumbs,pagesOf,found,under,named,field,finder,rowsB,fitList,redraw,pathTo,B,ALLB,G,CURS,CR,inside,many,free:()=>P.filter(p=>!p.at.length).map(p=>p.no),ids:Object.keys(PAGES),by}})();
