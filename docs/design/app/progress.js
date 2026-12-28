/* ===== progress: how much is solved in each curriculum, alone or with hints ===== */
const PR={sort:"own",empty:false};
/* Every problem is in one of these. Failed: its mistake or full solution was shown. The colors are h0 to h3 in pages.css. */
const STATES=["Without help","With hints","Failed","Not solved yet"];
/* made-up states, so that the design shows a learner in the middle of grade 8: of 100 problems in a group, how many are without help, with hints, failed */
const GRADES=[[96,4,0],[92,8,0],[84,14,2],[78,16,4],[66,20,8],[48,20,12],[30,16,12]],RATES={"8 Two equations, two unknowns":[60,20,10],"8 Quadratic equations":[20,10,8],"What makes a prime":[40,20,20],"How many divisors?":[25,10,10],"Halves, quarters and more":[80,20,0],"The same in other words":[74,18,8],"Which one is bigger?":[70,20,10],"The same bottom number":[60,20,10],"A common bottom number":[30,20,20]};
const HOW=new Map([[22,0],[21,0],[18,0],[17,0],[15,0],[13,0],[12,1],[9,1],[4,1],[14,2],[7,2]]);let made=false;
function making(x){const t=RATES[x.id]||GRADES[parseInt(x.id)-1];if(t)(x.l||[]).forEach((no,i)=>{const at=i*37%100;if(!HOW.has(no)&&no>22)HOW.set(no,at<t[0]?0:at<t[0]+t[1]?1:at<t[0]+t[1]+t[2]?2:3)});x.kids.forEach(making)}
const how=no=>{if(!made){made=true;Bank.CURS.forEach(making)}return HOW.get(no)??3};
/** Of a group or one problem: how many problems, and how many are in each state. A problem that stands twice in a group counts once. */
const count=x=>{const c=[0,0,0,0,0];for(const no of x.k?Bank.inside(x):[x]){c[0]++;c[how(no)+1]++}return c};
const done=([n,none,hints])=>(none+hints)/n,helped=([,none,hints])=>hints/(none+hints||1);
/** Rounded, but never 0% with something solved, and never 100% with something left. */
const percent=c=>{const v=done(c)*100;return v>0&&v<1?"<1%":v>99&&v<100?"99%":Math.round(v)+"%"};
/* sorting: the lines of the group one is in */
const SORTS={own:["Curriculum's order",()=>0],most:["Most solved",(a,b)=>done(b)-done(a)],least:["Least solved",(a,b)=>done(a)-done(b)],help:["Most hints",(a,b)=>helped(b)-helped(a)]};
const sorted=l=>l.map(x=>[x,count(x)]).filter(([,c])=>c[0]).sort(([,a],[,b])=>SORTS[PR.sort][1](a,b));
const sortBar=()=>`<div class="grpb"><span>Sort by</span><div class="seg" role="group" aria-label="Sort by">${Object.entries(SORTS).map(([k,[t]])=>`<button data-pr="sort" data-k="${k}" aria-pressed="${PR.sort==k}">${t}</button>`).join("")}</div></div>`;
/** One unbroken bar, as long as all problems of the group: without help, with hints, failed, and the rest dark. */
const bars=([n,...h])=>`<div class="hbar">${h.slice(0,3).map((v,k)=>v?`<i class="h${k}" style="width:${n3(v/n*100)}%"></i>`:"").join("")}</div>`;
const says=c=>[Bank.many(c[0],"problem"),...STATES.map((s,i)=>`${s}: ${c[i+1].toLocaleString("en-US")}`)];
/** The bank's list (user, 2026-12-26: "what exactly we did in problem bank"): one group at a time, with the way to it above. The way begins at everything together, "Overall", and under it stands how much is solved of what one is in. */
const Progress=(()=>{
 /* the curriculums and, as the last one, what is in none */
 const root=()=>({n:"Overall",k:-3,l:[],kids:[...Bank.CURS,{n:"In no curriculum",k:-4,l:Bank.free(),kids:[]}]});
 const total=x=>{const c=count(x),p=percent(c),s=c[1]+c[2],t=n=>n.toLocaleString("en-US");return `<div class="prog sumup" data-tip="${esc([Bank.named(x),...says(c)].join("|"))}"><div class="pn"><span>${t(s)} of ${Bank.many(c[0],"problem")} solved</span></div>${bars(c)}<em>${esc(p)}</em></div>`};
 const group=([x,c])=>{const n=Bank.named(x),p=percent(c);return `<div class="mysheet gset prog" data-n="${c[0]}" data-tip="${esc([n,...says(c)].join("|"))}"><button class="hit" data-bk="enter" data-v="${x.k}" aria-label="${esc([n,p+" solved",...says(c)].join(", "))}"></button><div class="pn">${I("folder")}<b>${esc(n)}</b></div>${bars(c)}<em>${esc(p)}</em></div>`};
 const problem=([no])=>`<div class="mysheet prog prob"><div class="pn"><b title="${esc(Bank.by(no).t)}">${esc(Bank.by(no).t)}</b></div><div class="pst"><i class="h${how(no)}"></i>${STATES[how(no)]}</div></div>`;
 /** Groups first, then problems. A group without problems has nothing to solve and stays away. */
 const list=()=>{const x=Bank.here(),q=Bank.B.q.trim().toLowerCase(),all=new Set(q?Bank.inside(x):[]),gs=q?Bank.under(x).filter(g=>Bank.named(g).toLowerCase().includes(q)):x.kids,ps=q?Bank.found().map(p=>p.no).filter(no=>all.has(no)):x.l,lines=[...sorted(gs).map(g=>()=>group(g)),...sorted(ps).map(p=>()=>problem(p))];
  return Bank.crumbs()+(count(x)[0]?total(x):"")+(lines.length?Bank.pagesOf(lines):`<div class="none"><b>${q?"Nothing fits that":"Nothing in it yet"}</b>${q?"Try a shorter word.":""}</div>`)};
 const finder=()=>{const x=Bank.here();return `<div class="bfil">${Bank.field(x.k==-3?"Find a group or problem":`Find in “${Bank.named(x)}”`)}${sortBar()}</div>`};
 /** Where the page opens: at everything, or at one group. */
 const open=names=>{let x=root();for(const n of names)x=x.kids.find(k=>k.n.startsWith(n))||x;Object.assign(Bank.B,Bank.ALLB,{at:x.k})};
 return{root,list,finder,open}})();
const panel=(t,h,c="",extra="")=>`<section class="panel ${c}" data-socket>${socket(plate(t,extra)+`<div class="pb">${h}</div>`,"slim quiet")}</section>`;
function progressPage(){
 return PR.empty?`<div class="pagep scrolls"><div class="wrapp" data-circuits><div class="ptop"><div><h1>Nothing solved yet</h1><p>Solve your first problem, and your progress starts here.</p></div></div>${panel("Solved",`<div class="noprog"><span class="aia no">${crest(84)}</span><button class="btn pri" data-go="sheet-new">${I("plus")}New sheet</button></div>`)}</div></div>`
 :`<div class="pagep scrolls"><div class="wrapk"><div class="ptop"><div><h1>Progress</h1><p>How much is solved. 100% is every problem.</p></div><div class="legend">${STATES.map((t,i)=>`<span><i class="h${i}"></i>${t}</span>`).join("")}</div></div><div id="finder">${Progress.finder()}</div><div id="blist" class="plist">${Progress.list()}</div></div></div>`}
CLICKS.push((b,d)=>{if(d.pr!="sort")return;PR.sort=d.k;Bank.B.from=0;Bank.redraw();$(`[data-pr=sort][data-k=${d.k}]`).focus({preventScroll:true});return true});
/* what a mark means, beside the pointer */
const tip=document.createElement("div");tip.id="tip";
const tell=(n,x,y)=>{const[a,...l]=n.dataset.tip.split("|"),z=scale();tip.innerHTML=`<b>${esc(a)}</b>${l.map(t=>`<span>${esc(t)}</span>`).join("")}`;tip.style.display="block";const w=tip.offsetWidth,h=tip.offsetHeight;tip.style.left=Math.max(8,Math.min(x/z+14,innerWidth/z-w-10))+"px";tip.style.top=Math.max(8,y/z-h-12)+"px"};
document.addEventListener("pointermove",e=>{const n=e.target.closest?.("[data-tip]");if(n)tell(n,e.clientX,e.clientY);else tip.style.display="none"});
document.addEventListener("focusin",e=>{const n=e.target.closest?.("[data-tip]");if(n&&n.matches(":focus-visible")){const r=n.getBoundingClientRect();tell(n,r.left+r.width/2,r.top+20)}});
document.addEventListener("focusout",()=>tip.style.display="none");
