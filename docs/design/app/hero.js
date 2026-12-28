/* ===== the processor and the rain of the Arkos STEM front page =====
   Taken from C:\arkos\private\design\stem-hero-main.html (the final design, 2026-12-23). The look is the same; the entrance is
   faster, starts in the middle of the window, and its pads switch on, because fading them stopped the picture for a moment.
   Two notes from its write-up are carried out here: the rain belongs to the whole window, keeps falling behind every
   page and never restarts; and a drop starts at the mouse pointer wherever it moves. */
const GLYPHS=[..."ԱԲԳԴԵԶԷԸԹԺԻԼԽԾԿՀՁՂՃՄՅՆՇՈՉՊՋՌՍՎՏՐՑՒՓՔՕՖաբգդեզէըթժիլխծկհձղճմյնշոչպջռսվտրցւփքօֆ0123456789"];
const letters=78; // of these, how many are letters

const Rain=(()=>{
 const el=document.createElement("div");el.id="rain";el.innerHTML='<canvas id="far"></canvas><canvas id="back"></canvas>';
 const pointer={x:0,y:0,power:0};let W=1,H=1,on=false,ready=false;
 function layer(canvas,{size,cell,bright,share,speed}){
  const ctx=canvas.getContext("2d");let columns=[],owed=0;
  const start=c=>{c.on=true;c.speed=speed*(.55+Math.random());c.light=bright*(.5+Math.random()*.5);c.y=-Math.random()*6;c.row=-1;c.last=""};
  return{
   size(){const r=Math.min(2,devicePixelRatio||1);canvas.width=W*r;canvas.height=H*r;ctx.setTransform(r,0,0,r,0,0);ctx.textAlign="center";ctx.textBaseline="top";ctx.font=`400 ${size}px "Noto Sans Armenian","Segoe UI",Sylfaen,sans-serif`;
    columns=[];for(let x=cell/2;x<W;x+=cell)columns.push({x,y:0,row:-1,speed:0,on:false,last:"",light:1})},
   step(dt,density){
    owed+=dt*1.5;if(owed>=.16){ctx.globalCompositeOperation="destination-out";ctx.fillStyle=`rgba(0,0,0,${Math.min(1,owed)})`;ctx.fillRect(0,0,W,H);ctx.globalCompositeOperation="source-over";owed=0}
    for(const c of columns){
     // a drop starts at the pointer itself, in the column under it, and falls from there
     if(pointer.power>0&&Math.abs(c.x-pointer.x)<=cell*.6&&(!c.on||c.row*cell-pointer.y>8*cell)&&Math.random()<dt*14){start(c);c.y=pointer.y/cell}
     if(!c.on){if(Math.random()<dt*1.4*density*share)start(c);continue}
     c.y+=c.speed*dt;const row=Math.floor(c.y);if(row===c.row)continue;
     if(c.last&&c.row>=0){ctx.clearRect(c.x-cell/2,c.row*cell,cell,cell);ctx.fillStyle=`rgba(34,224,107,${c.light})`;ctx.fillText(c.last,c.x,c.row*cell)}
     c.row=row;c.last=GLYPHS[Math.random()*GLYPHS.length|0];
     if(row>=0){ctx.fillStyle=`rgba(214,255,228,${Math.min(1,c.light+.25)})`;ctx.fillText(c.last,c.x,row*cell)}
     if(row*cell>H)c.on=false}}}}
 const far=layer($("#far",el),{size:9,cell:11,bright:.8,share:.8,speed:6}),back=layer($("#back",el),{size:13,cell:16,bright:1,share:1,speed:10.2});
 const CALM=.008,settle=()=>{for(let i=0;i<420;i++){far.step(1/30,CALM);back.step(1/30,CALM)}};
 return{el,pointer,
  size(){W=el.clientWidth;H=el.clientHeight;far.size();back.size();ready=true;if(on)settle()},
  start(full){if(on||calmly||isLight())return;on=true;if(full&&ready)settle()},
  step(dt){pointer.power=Math.max(0,pointer.power-dt/.35);if(on&&ready){far.step(dt,CALM);back.step(dt,CALM)}}}
})();
addEventListener("mousemove",e=>{const z=scale();Rain.pointer.x=e.clientX/z;Rain.pointer.y=e.clientY/z;Rain.pointer.power=1});

/** Words that form out of the rain's letters: each flickers through Armenian glyphs, then settles. */
function forming(el,text){
 const chars=[];let lit=false;el.textContent="";
 for(const c of text){if(c==="*"){lit=!lit;continue}const s=document.createElement("span");s.className="ch"+(lit?" hi":"");s.textContent=c;s.dataset.c=c;el.appendChild(s);chars.push(s)}
 return{clear(){for(const s of chars){s.classList.remove("on","scr");s.textContent=s.dataset.c}},
  all(){for(const s of chars){s.classList.add("on");s.classList.remove("scr");s.textContent=s.dataset.c}},
  step(since,pace=.03){let k=0;for(const s of chars){const at=k++*pace,c=s.dataset.c;if(since<at)continue;s.classList.add("on");
   if(c!==" "&&since<at+.5){s.classList.add("scr");if(Math.random()<.3)s.textContent=GLYPHS[Math.random()*letters|0]}
   else if(s.classList.contains("scr")||s.textContent!==c){s.classList.remove("scr");s.textContent=c}}
   return since>chars.length*pace+.6}}}

const Hero=(()=>{
 /* how long each step of the entrance takes, against the STEM page; the user wanted it faster three times (2026-12-24) */
 const TEMPO=.45;
 const NS="http://www.w3.org/2000/svg",el=document.createElement("section");el.id="hero";el.setAttribute("aria-label","Arkos");el.style.setProperty("--k",TEMPO);
 el.innerHTML=`<div class="hstage">
 <svg class="layer" id="hboard" viewBox="-660 -320 1320 640"><defs><filter id="hfade" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="30"/></filter><mask id="hnear" maskUnits="userSpaceOnUse" x="-660" y="-460" width="1320" height="920"><g id="nearShape" fill="#fff" filter="url(#hfade)"></g></mask></defs>
  <g id="plateShape" fill="#020604" filter="url(#hfade)"></g><g mask="url(#hnear)"><g id="traces"></g><g id="parts"></g></g></svg>
 <div id="hshake"><div id="hrig">
  <svg class="mini hl" style="--z:1px" viewBox="-210 -210 420 420"><g id="ground"></g></svg><div id="walls"></div>
  <svg class="layer hl" style="--z:26px" viewBox="-660 -320 1320 640"><defs><filter id="hsoft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="9"/></filter></defs><g id="socket"></g></svg>
  <svg class="mini hl" style="--z:48px" viewBox="-210 -210 420 420"><g transform="scale(1.5)"><g id="lidBase"></g></g></svg>
  <div class="layer hl" style="--z:49px"><div class="face"></div></div>
  <svg class="layer hl" style="--z:50px" viewBox="-660 -320 1320 640">
   <g transform="scale(1.5)"><g id="lidMarks"></g></g>
   <use href="#Aplates" class="shadowA" transform="translate(4,6)"/><use href="#Aplates" class="spillA"/></svg>
  <svg style="position:absolute;width:0;height:0" aria-hidden="true"><defs>
   <g id="A-legs" transform="translate(0,8.3) scale(.84) translate(-200,-180)"><polygon fill="url(#ga)" points="158.99,169 168.02,178 137,272 125,272"/><polygon fill="url(#ga)" points="241.01,169 231.98,178 263,272 275,272"/><polygon fill="url(#ga)" points="175.2,232 174.04,235.5 225.96,235.5 224.8,232"/></g>
   <g id="A-body" transform="translate(0,8.3) scale(.84) translate(-200,-180)"><polygon fill="url(#gh)" points="200,97 224.01,117.5 237.38,158 225.34,170 264.28,288 247.28,288 200,144.73 152.72,288 135.72,288 174.66,170 162.62,158 175.99,117.5"/><polygon fill="url(#gh)" points="181.14,214 176.85,227 223.15,227 218.86,214"/></g>
   <g id="A-tip" transform="translate(0,8.3) scale(.84) translate(-200,-180)"><polygon fill="url(#gh)" points="200,92 177.8,112 191,72 209,72 222.2,112"/></g>
   <g id="Aplates"><use href="#A-legs"/><use href="#A-body"/><use href="#A-tip"/></g></defs></svg>
  <div id="hletter"></div>
 </div></div><div class="hcover"></div><canvas id="hfx" width="1200" height="1040"></canvas></div>
 <p class="nameplate"><span></span></p>`;
 const q=id=>$("#"+id,el);
 const add=(p,name,attrs={})=>{const n=document.createElementNS(NS,name);for(const k in attrs)n.setAttribute(k,attrs[k]);(typeof p=="string"?q(p):p).appendChild(n);return n};
 let seed=11;const rnd=()=>(seed=seed*16807%2147483647)/2147483647;
 const cut=(h,c)=>`M${-h+c},${-h} H${h-c} L${h},${-h+c} V${h-c} L${h-c},${h} H${-h+c} L${-h},${h-c} V${-h+c} Z`;

 /* the board: short runs at right and 45° angles that never cross, fork, and end in small pads, grown from the socket's edge */
 (function board(){
  const CELL=8,SPEED=132/TEMPO,REACH=360,DIR=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]],PADS=["ring","ring","ring","dot","square"],later=[];
  const under=(x,y)=>Math.abs(x)<=184&&Math.abs(y)<=184&&Math.abs(x)+Math.abs(y)<=338,bulges=[];
  for(let k=0;k<18;k++){const along=(rnd()*2-1)*215,out=235+rnd()*40,r=28+rnd()*34,side=k%4;bulges.push({cx:side===0?out:side===1?-out:along,cy:side===2?out:side===3?-out:along,r})}
  for(const id of["nearShape","plateShape"]){add(id,"path",{d:cut(250,40)});for(const b of bulges)add(id,"circle",b)}
  const roots=[];for(let v=-22;v<=22;v+=2)if(Math.abs(v*CELL)<=150)roots.push({at:[184,v*CELL],h:0},{at:[-184,v*CELL],h:4},{at:[v*CELL,184],h:2},{at:[v*CELL,-184],h:6});
  const taken=new Set(),diag=new Set(),walkers=[],key=(x,y)=>x+","+y,wrap=d=>(d+8)%8;let count=0;
  const can=(x,y,d)=>{const[dx,dy]=DIR[d],nx=x+dx,ny=y+dy;if(Math.abs(nx*CELL)>REACH||Math.abs(ny*CELL)>REACH||taken.has(key(nx,ny))||under(nx*CELL,ny*CELL))return false;return dx===0||dy===0||!diag.has(key(x+nx,y+ny))};
  for(const{at,h}of roots){const x=Math.round(at[0]/CELL),y=Math.round(at[1]/CELL);taken.add(key(x,y));walkers.push({x,y,d:h,h,start:0})}
  while(walkers.length>0&&count<3000){const w=walkers.splice(Math.floor(rnd()*Math.min(walkers.length,24)),1)[0];let{x,y,d}=w;const cells=[[x,y]],limit=5+Math.floor(rnd()*16);let run=1+Math.floor(rnd()*4),gone=w.start;
   for(let step=0;step<limit;step++){if(run--<=0||!can(x,y,d)){const side=rnd()<.5?1:-1,drift=wrap(d-w.h+4)-4,turns=drift===0?[side,-side]:[-Math.sign(drift),Math.sign(drift)],next=[...turns,2*side,-2*side].map(t=>wrap(d+t)).find(n=>can(x,y,n));if(next===undefined)break;if(rnd()<.62)walkers.push({x,y,d,h:w.h,start:gone});d=next;run=1+Math.floor(rnd()*5)}
    const[dx,dy]=DIR[d];if(dx!==0&&dy!==0)diag.add(key(2*x+dx,2*y+dy));x+=dx;y+=dy;taken.add(key(x,y));cells.push([x,y]);gone+=Math.hypot(dx,dy)*CELL}
   if(cells.length<3)continue;walkers.push({x,y,d:wrap(d+(rnd()<.5?1:-1)),h:w.h,start:gone});count++;
   const pts=cells.filter(([a,b],i)=>{if(i===0||i===cells.length-1)return true;const[p,r]=cells[i-1],[s,t]=cells[i+1];return a-p!==s-a||b-r!==t-b}).map(([a,b])=>[a*CELL,b*CELL]);
   later.push([pts,w.start,PADS[Math.floor(rnd()*PADS.length)]])}
  function draw([pts,start,pad]){const d="M"+pts.map(p=>p.join(",")).join(" L");let length=0;for(let k=1;k<pts.length;k++)length+=Math.hypot(pts[k][0]-pts[k-1][0],pts[k][1]-pts[k-1][1]);const after=x=>((start+x)/SPEED).toFixed(2)+"s";
   const line=add("traces","path",{class:"trace",d,pathLength:100});line.style.setProperty("--w",after(0));line.style.setProperty("--t",Math.max(.1,length/SPEED).toFixed(2)+"s");
   if(rnd()<.12){const p=add("traces","path",{class:"hpulse",d,pathLength:100});p.style.setProperty("--d",(1.2+length/60).toFixed(2)+"s");p.style.setProperty("--w",(rnd()*9).toFixed(2)+"s")}
   const[x,y]=pts[pts.length-1],end=pad==="dot"?add("parts","circle",{class:"end via",cx:x,cy:y,r:1.5}):pad==="ring"?add("parts","circle",{class:"end node",cx:x,cy:y,r:2.1}):add("parts","rect",{class:"end via",x:x-1.7,y:y-1.7,width:3.4,height:3.4});end.style.setProperty("--w",after(length))}
  later.forEach(draw)
 })();

 /* the processor: socket, slits, latches, bolts, and the turned-metal lid */
 (function processor(){
  add("ground","path",{d:cut(184,30),transform:"translate(0,10)",fill:"#000",opacity:.8,filter:"url(#hsoft)"});
  add("socket","path",{d:cut(180,28),fill:"url(#hsteel)",stroke:"#2f7a4d","stroke-width":1.4});add("socket","path",{d:cut(174,25),fill:"none",stroke:"#4d9a70","stroke-width":.6,opacity:.5});
  let n=0;for(const turn of[0,90,180,270]){const g=add("socket","g",{transform:`rotate(${turn})`});
   for(const from of[-132,48])for(let k=0;k<10;k++)add(g,"path",{class:"slit",d:`M${from+k*9},-163 l4,-10 h4 l-4,10 z`}).style.setProperty("--w",((n++%20)*.12).toFixed(2)+"s");
   add(g,"path",{d:"M-36,-161 L-28,-177 H28 L36,-161 Z",fill:"url(#hsteel)",stroke:"#3f8a60","stroke-width":.8});add(g,"rect",{class:"bar-light",x:-20,y:-171,width:40,height:3,rx:1.5});
   add(g,"path",{d:"M158,-151 l6.1,-3.5 v-7 l-6.1,-3.5 l-6.1,3.5 v7 z",fill:"url(#hscrew)",stroke:"#07120b"});add(g,"circle",{cx:158,cy:-158,r:2.4,fill:"#07120b"})}
  add("socket","path",{d:cut(161,25),fill:"#030a06",stroke:"#2c7049","stroke-width":.7});
  const plate=cut(100,24);
  const wall=(z,d,s)=>{const v=document.createElementNS(NS,"svg");v.setAttribute("class","mini hl");v.setAttribute("viewBox","-210 -210 420 420");v.style.setProperty("--z",z+"px");q("walls").appendChild(v);add(v,"path",{d,fill:`rgb(${8+s*16},${15+s*28},${11+s*20})`,stroke:"#22392c","stroke-width":.6})};
  for(let z=4;z<=24;z+=4)wall(z,cut(180,28),z/24);for(let z=30;z<=46;z+=4)wall(z,cut(158.1,24.75),(z-26)/22);
  [["A-legs",0],["A-body",7],["A-tip",14]].forEach(([id,z])=>{for(const[dz,cls]of[[-5,"side"],[-2.5,"side"],[0,"top"]]){const v=document.createElementNS(NS,"svg");v.setAttribute("class","mini "+cls);v.setAttribute("viewBox","-210 -210 420 420");v.style.setProperty("--z",z+dz+"px");q("hletter").appendChild(v);add(v,"use",{href:"#"+id})}});
  add("lidBase","path",{d:cut(105.4,16.5),fill:"url(#hflange)",stroke:"#4d9a70","stroke-width":.7});add("lidBase","path",{d:plate,transform:"translate(1.5,5)",fill:"#000",opacity:.55});
  add("lidMarks","path",{d:cut(99.3,23.6),fill:"none",stroke:"url(#hbevel)","stroke-width":1.4});
  n=0;for(const turn of[0,90,180,270]){const g=add("lidMarks","g",{transform:`rotate(${turn})`});add(g,"path",{d:"M-26,-84 L-22,-97 H22 L26,-84 Z",fill:"#07120b",stroke:"#2c7049","stroke-width":.7});
   for(let k=-3;k<=3;k++)add(g,"rect",{class:"slat",x:k*6-1.6,y:-95,width:3.2,height:9,rx:.8}).style.setProperty("--w",(Math.abs(k)*.14+n*.3).toFixed(2)+"s");n++}
 })();

 /* the story, as the user accepted it on the STEM page on 2026-12-23: the processor appears in place out of the air, the A is
    slapped on with green sparks and a small shake, the circuits grow, the text forms, then the rain starts. No scan line, no
    white flash and no expanding outline: the user turned those down. */
 const TILT=11,SIZE=.75,LIFT=18,PACE=1.2/TEMPO,FULL=[[.3,"s-chip"],[1.5,"s-slap"],[1.82,"s-hit"],[2.1,"s-board"],[2.7,"s-text"],[4.2,"rain"]],WAKE=[[.3,"s-slap"],[.62,"s-hit"],[.9,"s-board"],[1.5,"s-text"],[3,"rain"]];
 const fx=q("hfx").getContext("2d");let sparks=[];fx.translate(0,200); // it begins 200 px above the scene
 const burst=()=>{for(let i=0;i<110;i++){const a=Math.random()*Math.PI*2,r=25+Math.random()*45,v=160+Math.random()*720;sparks.push({x:600+Math.cos(a)*r,y:274-LIFT+Math.sin(a)*r,vx:Math.cos(a)*v,vy:Math.sin(a)*v,age:0,life:.3+Math.random()*.8})}};
 const fly=dt=>{if(!sparks.length)return;fx.clearRect(0,-200,1200,1040);fx.lineWidth=1.6;fx.lineCap="round";sparks=sparks.filter(s=>(s.age+=dt)<s.life);
  for(const s of sparks){s.x+=s.vx*dt;s.y+=s.vy*dt;s.vx*=1-2.2*dt;s.vy=s.vy*(1-2.2*dt)+260*dt;const left=1-s.age/s.life;
   fx.strokeStyle=`rgba(${120+130*left|0},255,${170+80*left|0},${left})`;fx.beginPath();fx.moveTo(s.x,s.y);fx.lineTo(s.x-s.vx*.035,s.y-s.vy*.035);fx.stroke()}};
 const words=forming($(".nameplate span",el),"Knowledge is *light*, and Arkos is here to guide you to the *light*.");
 let story=[],clock=0,next=0,textFrom=Infinity,done=null;
 const reset=c=>{el.className=c;void el.offsetWidth;clock=0;next=0;textFrom=Infinity;sparks=[];fx.clearRect(0,-200,1200,1040);words.clear()};
 q("hboard").style.transform=`translateY(${-LIFT}px) rotateX(${TILT}deg) scale(${SIZE})`;
 return{el,
  /** then: what follows when all of it has ended, the last word included */
  play(then){reset("");story=FULL;done=then},
  still(){reset("still s-chip s-slap s-hit s-board s-text");story=[];words.all();Rain.start(true)},
  dark(){reset("still s-chip dark");story=[]},
  wake(then){reset("s-chip ready");story=WAKE;done=then},
  get lit(){return el.classList.contains("s-text")},get unlit(){return el.classList.contains("dark")},
  step(dt,now){if(!el.isConnected)return;const t=clock+=dt*PACE;
   while(next<story.length&&t>=story[next][0]){const s=story[next++][1];if(s=="rain"){Rain.start();continue}el.classList.add(s);if(s=="s-hit")burst();if(s=="s-text")textFrom=t}
   if(textFrom<Infinity&&words.step(t-textFrom)){textFrom=Infinity;const then=done;done=null;then?.()}fly(dt/TEMPO);
   const x=calmly?0:Math.sin(now/3100)*.5,y=calmly?0:Math.cos(now/4300)*.4; // a slow sway of its own; the mouse doesn't move it
   q("hrig").style.transform=`translateY(${-LIFT}px) rotateX(${(TILT-y*5).toFixed(2)}deg) rotateY(${(x*7).toFixed(2)}deg) scale(${SIZE})`;q("hrig").style.setProperty("--spin",(20+x*46).toFixed(1)+"deg")}}
})();
/** Titles form out of the rain's letters too, when a page or an answer of the AI appears. */
const Titles={list:[],show(sel){if(calmly||STILL||isLight())return;this.list=$$(sel).filter(n=>!n.children.length).map(n=>{const t=n.textContent;n.setAttribute("aria-label",t);return{f:forming(n,t),t:0}})},step(dt){this.list=this.list.filter(o=>{o.t+=dt;if(o.f.step(o.t*1.6,.02)){o.f.all();return false}return true})}};
let before=performance.now();
function frameLoop(now){const dt=Math.min(.05,Math.max(0,(now-before)/1000));before=now;Rain.step(dt);hero().step(dt,now);Titles.step(dt);requestAnimationFrame(frameLoop)}
