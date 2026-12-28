/* ===== save as: what goes out as a file, and how it will look on paper ===== */
const DL={kind:"pdf",what:"sol",size:"a4",fig:0,fmt:"png"};
const SIZES={a4:["A4","210 × 297 mm",210,297],letter:["US Letter","216 × 279 mm",215.9,279.4],legal:["US Legal","216 × 356 mm",215.9,355.6],rm2:["reMarkable 2","10.3 inches",157.8,210.4],rmpro:["Paper Pro","11.8 inches",179.7,239.6],rmmove:["Paper Pro Move","7.3 inches",91.8,163.2]};
const block=(h,g="")=>`<div class="block"${g?` style="--gw:${g}"`:""}>${h}</div>`,room=h=>({room:h});
/** What is printed, piece by piece: a page may only break between two pieces. */
/* paper is white: what is white or green on the sheet is printed black */
function pieces(){const only=DL.what=="only",sol=a=>a.map((x,i)=>typeof x=="string"?block((i?"":"<h4>Solution</h4>")+x):x);
 return PROBS.flatMap((p,i)=>{const h=`<h4>Problem ${i+1}</h4>`;if(!p.q)return[block(h+T(`A circle with radius 3 cm sits in the middle of a rectangle, 12 cm by 8 cm. ${mt("O")} is its center.`)),block(FIG.circle(false),544),block(T(`Find the angle ${mt("AOB")}.`)),...(only?[room(250)]:sol([A1()[0],block(FIG.half(),302),A3()[0],A4()[0],A5()[0],A6()[0]]))];
  const[t,f]=p.q(),ink=f.replaceAll("#fff","#000").replaceAll("#7dffae","#000").replaceAll("#22e06b10","#0000000d");return[block(h+t),block(ink,250),...(only?[room(190)]:p.a?sol(p.a()):[])]})}
function paper(){const pv=$(".pv");if(!pv||DL.kind!="pdf")return;const[,,W,H]=SIZES[DL.size],mm=K/10,w=W*mm,h=H*mm,m=(W<120?7:14)*mm;
 const probe=document.createElement("div");probe.className="pp";probe.style.cssText=`position:absolute;visibility:hidden;left:0;top:0;width:${w-2*m}px`;$(".pvw").append(probe);
 const pages=[[]];let y=0;for(let b of pieces()){if(b.room){const left=h-2*m-y-8,t=left>=130?Math.min(left,b.room):b.room;b=`<div class="block"><div class="room" style="height:${n3(t)}px"></div></div>`}probe.innerHTML=b;const t=probe.offsetHeight+4;if(y+t>h-2*m&&pages.at(-1).length){pages.push([]);y=0}pages.at(-1).push(b);y+=t}drop(probe);
 const box=pv.getBoundingClientRect(),z=Math.min((box.height/scale()-44)/h,(box.width/scale()-86)/2/w,1);
 pv.innerHTML=pages.map((p,i)=>`<div class="ppw" style="width:${n3(w*z)}px;height:${n3(h*z)}px"><div class="pp" style="width:${n3(w)}px;height:${n3(h)}px;padding:${n3(m)}px;zoom:${n3(z)}">${p.join("")}</div></div>`).join("");
 $(".pvn").textContent=`${pages.length} ${pages.length==1?"page":"pages"}, ${SIZES[DL.size][0]}`}
const press=(k,v,c,h)=>`<button class="${c}" data-dl="${k}" data-v="${v}" aria-pressed="${String(DL[k])==String(v)}">${h}</button>`;
const TEX=`<b>\\documentclass</b>{article}
<b>\\usepackage</b>{amsmath, tikz}
<b>\\begin</b>{document}

<b>\\section*</b>{Problem}
A circle with radius 3 cm sits in the middle
of a rectangle, 12 cm by 8 cm. $O$ is its center.

<b>\\begin</b>{tikzpicture}
  <b>\\draw</b> (0,0) rectangle (12,8);
  <b>\\draw</b> (6,4) circle (3);
  <b>\\draw</b> (0,8) -- (6,4) -- (12,8);
<b>\\end</b>{tikzpicture}

Find the angle $AOB$.

<b>\\subsection*</b>{Solution}
<b>\\begin</b>{align*}
  x &amp;= \\tfrac{1}{2}\\,\\angle AOB \\\\
  \\tan x &amp;= \\tfrac{6}{4} \\\\
  x &amp;= 56.3^\\circ \\\\
  \\angle AOB &amp;= 2 \\cdot 56.3^\\circ \\\\
  \\angle AOB &amp;= 112.6^\\circ
<b>\\end</b>{align*}
<b>\\end</b>{document}`;
const PICS=[()=>FIG.circle(false),()=>FIG.half(),()=>`<div class="chart">${CH.angle()}</div>`,()=>FIG.legs34()];
const OPTS={
 pdf:()=>`<h3>What to print</h3><div class="opt">${press("what","sol","op2","With solutions<small>As on the sheet</small>")}${press("what","only","op2","Only the problems<small>With room to write</small>")}</div><h3>Page</h3><div class="szs">${Object.entries(SIZES).map(([k,[n,s,w,h]])=>press("size",k,"szb",`<i style="--pw:${w};--ph:${h}"></i><span>${n}<small>${s}</small></span>`)).join("")}</div>`,
 tex:()=>`<h3>LaTeX</h3><p class="dim">Clean code that you can go on with in any LaTeX editor. Figures become TikZ drawings.</p>`,
 ark:()=>`<h3>Arkos sheet</h3><p class="dim">The sheet itself, with its whole history. A double click opens it in Arkos Solvebook on any PC, with the problems it uses.</p>`,
 pic:()=>`<h3>Which one</h3><div class="figs">${PICS.map((f,i)=>press("fig",i,"fig",f())).join("")}</div><h3>Kind of picture</h3><div class="opt">${press("fmt","png","op2","PNG<small>For chats and documents</small>")}${press("fmt","svg","op2","SVG<small>Sharp at any size</small>")}</div>`};
const FILE={pdf:"PDF",tex:"LaTeX",ark:"the sheet",pic:"the picture"};
const look=()=>({pdf:"",tex:`<pre class="code">${TEX}</pre>`,ark:`<div class="filep"><div class="fx"><svg viewBox="0 0 190 236" width="190" height="236"><path d="M4 8q0-6 6-6H140L186 48V226q0 8-8 8H12q-8 0-8-8z" fill="url(#hsteel)" stroke="#49dd92" stroke-width="1.6"/><path d="M140 2V48H186" fill="#0f2418" stroke="#49dd92" stroke-width="1.6"/><g transform="translate(95 134) scale(.62) translate(-200 -180)">${Aart}</g><path d="M22 210H168" stroke="#2f7a4d"/></svg></div><b>Circles and angles.arkos</b><p>5 problems, 14 changes</p></div>`,pic:`<div class="ppw" style="padding:30px"><div class="pp">${PICS[DL.fig]()}</div></div>`}[DL.kind]);
const dialog=()=>`<div class="over"><div class="dl">${socket(plate("Save as",`<button class="btn sq quiet" data-go="sheet" aria-label="Close" style="margin-right:-6px">${I("x")}</button>`)+`<div class="dlg"><div class="dlo"><div class="kinds4">${[["pdf",I("printer"),"PDF"],["tex",I("file-code"),"LaTeX"],["ark",`<span class="crest">${crest(25)}</span>`,"Sheet"],["pic",I("image"),"Picture"]].map(([k,i,n])=>press("kind",k,"k4",i+n)).join("")}</div>${OPTS[DL.kind]()}<div class="dlb"><button class="btn pri">${I("save")}Save ${FILE[DL.kind]}</button></div></div><div class="pvw"><div class="pv">${look()}</div><div class="pvn"></div></div></div>`)}</div></div>`;
const allDialog=()=>`<div class="over"><div class="dl dlall">${socket(plate("Back up all my work",`<button class="btn sq quiet" data-go="settings" aria-label="Close" style="margin-right:-6px">${I("x")}</button>`)+`<div class="pb"><p style="font-size:16px">One file with everything. Open it on another PC and go on there.</p><ul><li>${I("check")}12 sheets, with their history</li><li>${I("check")}The Problem bank and your curriculums</li><li>${I("check")}Your progress</li><li class="no">${I("key-round")}Your AI keys stay here and are not in the file</li></ul><button class="btn pri">${I("save")}Save the backup</button></div>`)}</div></div>`;
CLICKS.push((b,d)=>{if(!d.dl)return;DL[d.dl]=d.v;const s=$(".dlo").scrollTop;$(".over").outerHTML=dialog();$(".dlo").scrollTop=s;paper();return true});
