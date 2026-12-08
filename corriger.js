/* NAHJĀ — « Erreur » : corriger l'ordre du tracé d'un mot, au calame (chargé seulement au clic sur « Erreur »).
   Sur la planche à retracer (mushaf, exercices des cours). On écrit le mot trait après trait (point par point ou à main
   levée) ; le tracé ne sert qu'à lire l'ORDRE et le SENS des traits du moteur (trace.js) : leur forme ne change pas.
   « Enregistrer » garde cet ordre (localStorage nahja-corrections) ; « Envoyer les modifications à Claude » envoie
   un fichier par mot, à son nom (« Sourate 109-verset 1-mot 2.json ») : au serveur local (serveur.ps1 → Exports/corrections), sinon dans
   un dossier choisi une fois, sinon téléchargé. Le site attend ensuite la correction (icône de l'en-tête, index.html).
   Même calcul que la page « Montrer au calame » du fichier des modèles (outils/modeles-gabarit.html). */
"use strict";
window.CORR=(()=>{
const $=i=>document.getElementById(i),CLE="nahja-corrections";
const css=v=>getComputedStyle(document.body).getPropertyValue(v).trim()||"#888";
let D=JSON.parse(localStorage.getItem(CLE)||"{}");D.ordres=D.ordres||{};D.mains=D.mains||{};for(const k in D.ordres)if(!D.ordres[k].nom)D.ordres[k].envoye=true;   // (avant v94 : déjà envoyé, à la main)

const garde=()=>localStorage.setItem(CLE,JSON.stringify(D));
const AT={w:"",cle:"",F:100,ax:0,ay:0,T:[],cur:null,mode:"c",saisie:"clic",survol:null,R:null,mot:false,mots:[],dpr:1};
const GEN={c:"corps",p:"pts",v:"voy"},COUL={corps:"#d64534",pts:"#e08300",voy:"#8e5bd6",lien:"#9a9a9a"};
const ana=async b=>{const a=b.replace(/[ً-ٰٟۖ-ۭ࣓-ࣿ]/g,""),SP={"ب":"ٮ","ت":"ٮ","ث":"ٮ","ج":"ح","خ":"ح","ذ":"د","ز":"ر","ش":"س","ض":"ص","ظ":"ط","غ":"ع","ف":"ڡ","ق":"ٯ","ة":"ه","أ":"ا","إ":"ا","آ":"ا","ٱ":"ا","ؤ":"و"};
  const c=[...a].map((x,i,t)=>x==="ن"||x==="ي"||x==="ئ"?(i===t.length-1?(x==="ن"?"ں":"ى"):"ٮ"):SP[x]||x).join(""),w={b,a,c};
  await TRM.prepare([w]);return TRM.analyse(w)};

/* ---- dessin : traits numérotés, départ vert, flèches ; encre du calame du vert (début) au rouge (fin) ---- */
function traits(g,T,F,o){o=o||{};g.lineCap=g.lineJoin="round";const lw=Math.max(1.6,F*.018);
  const fleche=(a,b,r)=>{const an=Math.atan2(b[1]-a[1],b[0]-a[0]);g.beginPath();g.moveTo(b[0],b[1]);g.lineTo(b[0]-r*Math.cos(an-.5),b[1]-r*Math.sin(an-.5));g.lineTo(b[0]-r*Math.cos(an+.5),b[1]-r*Math.sin(an+.5));g.closePath();g.fill()};
  if(!o.sansLigne){g.setLineDash([3,4]);g.lineWidth=1;g.strokeStyle="#8a8a8a99";
    for(let i=1;i<T.length;i++){const a=T[i-1].q[T[i-1].q.length-1],b=T[i].q[0];if(Math.hypot(b[0]-a[0],b[1]-a[1])<3)continue;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}g.setLineDash([])}
  let n=0;T.forEach(t=>{const q=t.q.length>1?t.q:[t.q[0],[t.q[0][0]+.5,t.q[0][1]+.5]],c=COUL[t.e]||COUL.corps;g.strokeStyle=g.fillStyle=c;g.lineWidth=t.e==="lien"?lw*.7:lw;
    if(!o.sansLigne){g.beginPath();q.forEach((p,j)=>j?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1]));g.stroke()}
    if(t.e==="lien")return;
    const L=[0];for(let j=1;j<q.length;j++)L.push(L[j-1]+Math.hypot(q[j][0]-q[j-1][0],q[j][1]-q[j-1][1]));const tot=L[L.length-1];
    const a=s=>{let j=1;while(j<q.length-1&&L[j]<s)j++;const u=(s-L[j-1])/((L[j]-L[j-1])||1);return[q[j-1][0]+(q[j][0]-q[j-1][0])*u,q[j-1][1]+(q[j][1]-q[j-1][1])*u]};
    const r=Math.min(9,Math.max(4.5,F*.032));if(tot>r*1.5)fleche(a(tot-r*.8),q[q.length-1],r);if(tot>F*.6){const s=tot*.5;fleche(a(s-r*.6),a(s),r*.8)}
    t.n=++n;t.p0=q[0];t.dir=a(Math.min(tot,r*2))});
  T.forEach(t=>{if(!t.n)return;const p0=t.p0;g.fillStyle="#2e9b45";g.beginPath();g.arc(p0[0],p0[1],Math.max(2.5,lw*1.3),0,7);g.fill();
    let dx=p0[0]-t.dir[0],dy=p0[1]-t.dir[1];if(Math.hypot(dx,dy)<1){dx=.7;dy=-.7}const k=Math.hypot(dx,dy),rn=Math.min(8,Math.max(5.5,F*.028)),cx=p0[0]+dx/k*(rn+4),cy=p0[1]+dy/k*(rn+4);
    g.fillStyle="#2f55c9";g.beginPath();g.arc(cx,cy,rn,0,7);g.fill();g.fillStyle="#fff";g.font=`700 ${Math.round(rn*1.2)}px system-ui,sans-serif`;g.direction="ltr";g.textAlign="center";g.textBaseline="middle";g.fillText(String(t.n),cx,cy+.5)})}
const teinte=f=>`hsl(${Math.round(130*(1-Math.max(0,Math.min(1,f))))} 80% ${42+Math.round(6*Math.sin(Math.PI*f))}%)`;
const long=q=>{let s=0;for(let i=1;i<q.length;i++)s+=Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]);return s};
// le calame : un bec large tenu à 35° (pleins et déliés)
function calame(g,q,F,col,d0){const w=F*.09,a=-35*Math.PI/180,nx=Math.cos(a)*w/2,ny=Math.sin(a)*w/2;let d=d0;
  for(let i=0;i<q.length;i++){const p=q[i],r=q[i+1]||[p[0]+.01,p[1]+.01],l=Math.hypot(r[0]-p[0],r[1]-p[1]);g.fillStyle=col(d+l/2);d+=q[i+1]?l:0;
    g.beginPath();g.moveTo(p[0]-nx,p[1]-ny);g.lineTo(p[0]+nx,p[1]+ny);g.lineTo(r[0]+nx,r[1]+ny);g.lineTo(r[0]-nx,r[1]-ny);g.closePath();g.fill()}return d}
function encre(g,T,F,cur,survol){const tot=Math.max(1,T.reduce((s,t)=>s+long(t.q),0)),col=d=>teinte(d/tot);let d=0;
  g.save();g.setLineDash([5,6]);g.lineWidth=1.6;g.strokeStyle=g.fillStyle="#8d8d8d";
  for(let i=1;i<T.length;i++){const a=T[i-1].q[T[i-1].q.length-1],b=T[i].q[0];if(Math.hypot(b[0]-a[0],b[1]-a[1])<4)continue;
    g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke();const an=Math.atan2(b[1]-a[1],b[0]-a[0]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
    g.setLineDash([]);g.beginPath();g.moveTo(m[0]+6*Math.cos(an),m[1]+6*Math.sin(an));g.lineTo(m[0]-5*Math.cos(an-.6),m[1]-5*Math.sin(an-.6));g.lineTo(m[0]-5*Math.cos(an+.6),m[1]-5*Math.sin(an+.6));g.fill();g.setLineDash([5,6])}
  g.restore();T.forEach(t=>{d=calame(g,t.q,F,col,d)});
  let n=0;g.font="600 10px system-ui,sans-serif";g.textAlign="center";g.textBaseline="middle";g.direction="ltr";
  T.forEach(t=>{if(!t.clic)return;t.q.forEach(p=>{n++;g.fillStyle="#fff";g.strokeStyle="#333";g.lineWidth=1.2;g.beginPath();g.arc(p[0],p[1],7,0,7);g.fill();g.stroke();g.fillStyle="#222";g.fillText(String(n),p[0],p[1]+.5)})});
  if(cur&&survol){const l=cur.q[cur.q.length-1];g.save();g.globalAlpha=.6;g.strokeStyle=col(d);g.lineWidth=F*.03;g.lineCap="round";g.beginPath();g.moveTo(l[0],l[1]);g.lineTo(survol[0],survol[1]);g.stroke();g.restore()}
  traits(g,T.map(t=>({e:GEN[t.e],q:t.q})),F*.8,{sansLigne:true})}
// le modèle du moteur, l'encre du mot en pâle (couches de R.lay), ses traits dans l'ordre donné
function dessineR(cv,R,ordre){const W=R.W,H=R.H,dpr=AT.dpr;let x0=1e9,y0=1e9,x1=-1,y1=-1;
  for(let i=0;i<W*H;i++)if(R.lay[i]){const x=i%W,y=(i-x)/W;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  let T=[];for(const s of R.segs)if(s.type==="encre"){T.push({e:s.el.ch==="ـ"?"lien":s.el.type,q:s.P});for(const[x,y]of s.P){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}}
  if(ordre)T=rangeT(T,ordre);x0-=22;y0-=22;x1+=22;y1+=22;
  const cw=cv.clientWidth||300,chh=cv.clientHeight||200,s=Math.min(.8,cw/(x1-x0),chh/(y1-y0));cv.width=cw*dpr;cv.height=chh*dpr;
  const ox=cw/2-(x0+x1)/2*s,oy=chh/2-(y0+y1)/2*s,im=new ImageData(W,H),c=css("--mute").match(/[0-9a-f]{2}/gi),rgb=c&&c.length>=3?c.slice(0,3).map(h=>parseInt(h,16)):[150,150,150];
  for(let i=0;i<W*H;i++)if(R.lay[i])im.data.set([...rgb,90],i*4);
  const t=document.createElement("canvas");t.width=W;t.height=H;t.getContext("2d").putImageData(im,0,0);
  const g=cv.getContext("2d");g.setTransform(dpr,0,0,dpr,0,0);g.clearRect(0,0,cw,chh);g.drawImage(t,ox,oy,W*s,H*s);
  traits(g,T.map(u=>({e:u.e,q:u.q.map(([x,y])=>[ox+x*s,oy+y*s])})),BIG()*s)}
const BIG=()=>TRM.BIG;
function rangeT(T,ordre){const vu=new Set(),R=[];for(const[j,rev]of ordre){if(!T[j]||vu.has(j))continue;vu.add(j);R.push(rev?{...T[j],q:[...T[j].q].reverse()}:T[j])}
  T.forEach((u,j)=>{if(!vu.has(j))R.push(u)});return R}
/* ---- l'ordre de l'utilisateur : pour chaque trait du moteur, le trait de l'utilisateur qui le recouvre le mieux et où il y
   passe ; un trait parcouru à l'envers est retourné (vote sur 8 points : une boucle a aussi son sens) ---- */
function proj(p,q){let best=1e9,t=0,acc=0;if(q.length===1)return[Math.hypot(p[0]-q[0][0],p[1]-q[0][1]),0];
  for(let i=0;i<q.length-1;i++){const a=q[i],b=q[i+1],dx=b[0]-a[0],dy=b[1]-a[1],l2=dx*dx+dy*dy,l=Math.sqrt(l2);
    let u=l2?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/l2:0;u=Math.max(0,Math.min(1,u));const d=Math.hypot(p[0]-a[0]-u*dx,p[1]-a[1]-u*dy);if(d<best){best=d;t=acc+u*l}acc+=l}
  return[best,t]}
function ordreDe(R,U){const k=1/BIG(),E=[];for(const s of R.segs)if(s.type==="encre")E.push(s.P.map(([x,y])=>[(x-R.X0)*k,(y-R.Y0)*k]));
  const L=E.map(q=>{const r=[];for(let i=0;i<8;i++)r.push(q[Math.round(i*(q.length-1)/7)]);return r});
  let der=null;const cle=E.map((q,j)=>{let bi=-1,bd=1e9;
    U.forEach((u,i)=>{let s=0;for(const p of L[j])s+=proj(p,u.q)[0];s/=L[j].length;if(s<bd){bd=s;bi=i}});
    if(bi<0||bd>.2)return der?{i:der.i,t:der.t+1e-4,rev:false,j}:{i:-1,t:j,rev:false,j};
    const u=U[bi].q,ts=L[j].map(p=>proj(p,u)[1]);let v=0;for(let i=1;i<ts.length;i++)v+=ts[i]-ts[i-1]>0?1:ts[i]-ts[i-1]<0?-1:0;
    der={i:bi,t:Math.min(...ts),rev:long(q)>.05&&v<0,j};return der});
  return cle.slice().sort((a,b)=>a.i-b.i||a.t-b.t||a.j-b.j).map(c=>[c.j,c.rev?1:0])}

/* ---- la fenêtre ---- */
// info : {s, v} (sourate, verset) ou {c, ex} (n° du cours, exercice) ; le fichier envoyé porte ce nom (« Sourate 109-verset 1-mot 2 »)
function ouvre(mots,i,info){AT.mots=mots.map((b,j)=>({b,j})).filter(x=>x.b.replace(/[ً-ٰٟۖ-ۭ࣓-ࣿ]/g,""));AT.info=info||{};
  AT.ref=AT.info.s?AT.info.s+":"+AT.info.v:AT.info.c?"cours "+AT.info.c+", ex. "+AT.info.ex:"";AT.dpr=devicePixelRatio||1;
  modal(`<h3>Erreur dans le tracé ? Montrez l’ordre au calame</h3>
  <p class="cc-i">Choisissez le mot, puis écrivez-le comme il faut : chaque trait dans l’ordre et dans son sens. <b>Point par point</b> : cliquez les points du trait dans l’ordre, puis <b>levez le calame</b> (Espace, double-clic ou clic droit). Seuls <b>l’ordre et le sens</b> comptent : la forme du modèle ne change pas. Puis <b>Enregistrer</b>, et <b>Envoyer les modifications à Claude</b>.</p>
  <div class="cc-mots" id="ccm" dir="rtl"></div>
  <div class="cc-b"><span class="cc-seg" id="ccs"><button data-s="clic" class="on">Point par point</button><button data-s="main">Main levée</button></span>
   <span class="cc-seg" id="cce"><button data-e="c" class="on">Lettre <kbd>L</kbd></button><button data-e="p">Point de lettre <kbd>P</kbd></button><button data-e="v">Signe <kbd>S</kbd></button></span>
   <button id="ccl">Lever le calame <kbd>Espace</kbd></button><button id="ccu">Annuler <kbd>Ctrl+Z</kbd></button><button id="ccx">Tout effacer</button>
   <label><input type="checkbox" id="ccr"> voir le moteur</label><button id="cck" class="cc-pri">Enregistrer</button></div>
  <canvas id="cc"></canvas>
  <div class="cc-res" id="ccres" hidden><canvas id="ccrc"></canvas><p id="ccrt"></p></div>
  <div class="cc-pied"><span id="ccn"></span><button id="ccenv" class="cc-pri">Envoyer les modifications à Claude</button><button id="ccdl">Télécharger (.json)</button><span id="ccmsg"></span></div>`);
  $("ov").querySelector(".pnw").classList.add("cc-pnw");
  $("ccm").innerHTML=AT.mots.map((x,j)=>`<button data-j="${j}" class="ar">${x.b}</button>`).join("");
  $("ccm").onclick=e=>{const b=e.target.closest("button");if(b)mot(+b.dataset.j)};
  $("ccs").onclick=e=>{const b=e.target.closest("button");if(!b)return;leve();AT.saisie=b.dataset.s;$("ccs").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));$("ccl").disabled=AT.saisie!=="clic"};
  $("cce").onclick=e=>{const b=e.target.closest("button");if(b)mode(b.dataset.e)};
  $("ccl").onclick=leve;$("ccu").onclick=annule;$("ccx").onclick=()=>{AT.T=[];AT.cur=null;dessine()};
  $("ccr").onchange=async()=>{AT.mot=$("ccr").checked;if(AT.mot&&!AT.R)AT.R=await ana(AT.w);dessine()};
  $("cck").onclick=enregistre;$("ccenv").onclick=envoie;$("ccdl").onclick=()=>Object.keys(D.ordres).forEach(telecharge);
  const c=$("cc"),pt=e=>{const r=c.getBoundingClientRect();return[e.clientX-r.left,e.clientY-r.top]};
  c.oncontextmenu=e=>{e.preventDefault();leve()};c.ondblclick=e=>{e.preventDefault();leve()};
  c.onpointerdown=e=>{if(!AT.w||e.button>0)return;e.preventDefault();const p=pt(e);
    if(AT.saisie==="clic"){if(e.detail>1)return;if(!AT.cur)AT.cur={e:AT.mode,q:[p],clic:true};else AT.cur.q.push(p);dessine();return}
    c.setPointerCapture(e.pointerId);AT.cur={e:AT.mode,q:[p]};dessine()};
  c.onpointermove=e=>{if(AT.saisie==="clic"){AT.survol=AT.cur?pt(e):null;if(AT.cur)dessine();return}
    if(!AT.cur)return;const ce=e.getCoalescedEvents?e.getCoalescedEvents():[];if(!ce.length)ce.push(e);
    for(const v of ce){const p=pt(v),l=AT.cur.q[AT.cur.q.length-1];if(Math.hypot(p[0]-l[0],p[1]-l[1])>=1.5)AT.cur.q.push(p)}dessine()};
  c.onpointerup=c.onpointercancel=()=>{if(AT.saisie==="main")leve()};
  compte();const k=AT.mots.findIndex(x=>x.j>=(i||0));mot(k<0?AT.mots.length-1:k)}
// les touches, seulement quand la fenêtre est ouverte (la planche du mushaf ne les reçoit pas : #ov est visible)
addEventListener("keydown",e=>{if(!$("cc")||$("ov").hidden)return;const a=document.activeElement;if(a&&a.tagName==="INPUT"&&a.type!=="checkbox")return;
  if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()==="z"){e.preventDefault();annule();return}
  if(e.key===" "||e.key==="Enter"){e.preventDefault();leve();return}
  const k={l:"c",p:"p",s:"v"}[e.key.toLowerCase()];if(k&&!e.ctrlKey&&!e.metaKey)mode(k)});
function annule(){if(AT.cur){AT.cur.q.pop();if(!AT.cur.q.length)AT.cur=null}else AT.T.pop();dessine()}
function leve(){const t=AT.cur;AT.cur=null;AT.survol=null;if(t){if(t.q.length<2){const p=t.q[0];t.q.push([p[0]+1.5,p[1]+1.5])}AT.T.push(t)}dessine()}
function mode(e){if(AT.cur&&AT.cur.e!==e)leve();AT.mode=e;$("cce").querySelectorAll("button").forEach(b=>b.classList.toggle("on",b.dataset.e===e))}
const nomDe=n=>{const I=AT.info;return I.s?`Sourate ${I.s}-verset ${I.v}-mot ${n}`:I.c?`Cours ${I.c}-exercice ${I.ex}-mot ${n}`:`Mot ${n}`};
function mot(j){const x=AT.mots[j];AT.w=x?x.b:"";AT.nom=x?nomDe(x.j+1):"";AT.cle=(AT.ref?AT.ref+" · ":"")+AT.w;AT.T=[];AT.cur=null;AT.R=null;$("ccres").hidden=true;
  $("ccm").querySelectorAll("button").forEach(b=>b.classList.toggle("on",+b.dataset.j===j));
  place();if(AT.mot)ana(AT.w).then(R=>{AT.R=R;dessine()});
  const d=D.mains[AT.w];if(d){AT.T=d.s.map(s=>{const q=[];for(let i=0;i<s.p.length;i+=2)q.push([AT.ax+s.p[i]*AT.F,AT.ay+s.p[i+1]*AT.F]);return{e:s.e,q,clic:s.m==="clic"}});dessine()}}
function place(){const c=$("cc"),W=c.clientWidth,H=c.clientHeight;c.width=W*AT.dpr;c.height=H*AT.dpr;
  const g=c.getContext("2d");g.font='100px "Amiri Quran"';g.direction="rtl";g.textAlign="right";g.textBaseline="middle";
  const m=g.measureText(AT.w),L=m.actualBoundingBoxLeft/100,R=m.actualBoundingBoxRight/100,A=m.actualBoundingBoxAscent/100,Dd=m.actualBoundingBoxDescent/100;
  AT.F=Math.min(280,(W-80)/Math.max(.3,L+R),(H-60)/Math.max(.3,A+Dd));AT.ax=W/2+(L-R)/2*AT.F;AT.ay=H/2+(A-Dd)/2*AT.F;dessine()}
function dessine(){const c=$("cc");if(!c)return;const g=c.getContext("2d"),W=c.width/AT.dpr,H=c.height/AT.dpr;g.setTransform(AT.dpr,0,0,AT.dpr,0,0);g.clearRect(0,0,W,H);
  if(!AT.w)return;g.strokeStyle=css("--line");g.setLineDash([6,6]);g.beginPath();g.moveTo(20,AT.ay);g.lineTo(W-20,AT.ay);g.stroke();g.setLineDash([]);
  g.font=`${AT.F}px "Amiri Quran"`;g.direction="rtl";g.textAlign="right";g.textBaseline="middle";g.globalAlpha=.28;g.fillStyle=css("--ink");g.fillText(AT.w,AT.ax,AT.ay);g.globalAlpha=1;
  if(AT.mot&&AT.R){const R=AT.R,k=AT.F/BIG(),T=[];for(const s of R.segs)if(s.type==="encre")T.push({e:s.el.ch==="ـ"?"lien":s.el.type,q:s.P.map(([x,y])=>[AT.ax+(x-R.X0)*k,AT.ay+(y-R.Y0)*k])});
    g.save();g.globalAlpha=.35;traits(g,T,AT.F);g.restore()}
  const T=AT.cur?[...AT.T,AT.cur]:AT.T;if(T.length)encre(g,T,AT.F,AT.cur,AT.survol)}
async function enregistre(){leve();if(!AT.w||!AT.T.length)return;const F=AT.F,r=v=>Math.round(v*1000)/1000;
  const s=AT.T.map(t=>{const p=[];let l=null;t.q.forEach((q,i)=>{const u=[(q[0]-AT.ax)/F,(q[1]-AT.ay)/F];if(t.clic||!l||i===t.q.length-1||Math.hypot(u[0]-l[0],u[1]-l[1])>=.012){p.push(r(u[0]),r(u[1]));l=u}});return t.clic?{e:t.e,p,m:"clic"}:{e:t.e,p}});
  D.mains[AT.w]={w:AT.w,ref:AT.ref,nom:AT.nom,s};const R=await ana(AT.w),U=s.map(x=>{const q=[];for(let i=0;i<x.p.length;i+=2)q.push([x.p[i],x.p[i+1]]);return{q}});
  const o=ordreDe(R,U),n=R.segs.filter(x=>x.type==="encre").length;D.ordres[AT.w]={o,n,cle:AT.cle,nom:AT.nom};garde();compte();
  $("ccres").hidden=false;dessineR($("ccrc"),R,o);const chg=o.filter(([j,rv],i)=>j!==i||rv).length;
  $("ccrt").innerHTML=`<b>${chg?`${chg} trait${chg>1?"s":""} sur ${n} changé${chg>1?"s":""}`:"Même ordre que le modèle"}</b> (ordre ou sens). À gauche : le modèle de ce mot dans votre ordre, même forme. Le site change quand Claude a reçu vos modifications.`;
  $("cck").textContent="Enregistré !";setTimeout(()=>{if($("cck"))$("cck").textContent="Enregistrer"},1400)}
function compte(){const n=Object.keys(D.ordres).length,a=Object.values(D.ordres).filter(x=>!x.envoye).length;$("ccn").textContent=n?`${n} mot${n>1?"s":""} à l’ordre corrigé`+(a?` · ${a} à envoyer`:" · tout est envoyé"):"Aucune modification enregistrée"}
/* ---- envoyer à Claude : un fichier par mot pas encore envoyé, à son nom (« Sourate 109-verset 1-mot 2.json ») ;
   au serveur local (serveur.ps1 l'écrit dans Exports/corrections, et le site attend que Claude l'ait fait : icône de l'en-tête).
   Plus de dossier à choisir (v105) : si le serveur ne répond pas, un message dit de le relancer ---- */
const paquet=k=>JSON.stringify({de:"site",date:new Date().toISOString(),nom:D.ordres[k].nom||k,ordres:{[k]:D.ordres[k]},mains:D.mains[k]?{[k]:D.mains[k]}:{}},null,1);
const nomF=k=>(D.ordres[k].nom||"Mot "+k).replace(/[\\/:*?"<>|]/g,"_")+".json";
const telecharge=k=>{const b=new Blob([paquet(k)],{type:"application/json"}),a=document.createElement("a");a.href=URL.createObjectURL(b);a.download=nomF(k);a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)};
async function envoie(){const dit=t=>{$("ccmsg").innerHTML=t},K=Object.keys(D.ordres).filter(k=>!D.ordres[k].envoye);
  if(!Object.keys(D.ordres).length){dit("Enregistrez d’abord un mot.");return}
  if(!K.length){dit("Tout est déjà envoyé. Enregistrez un autre mot pour l’envoyer.");return}
  const noms=K.map(k=>`<b>${D.ordres[k].nom||k}</b>`).join(", ");
  // 1. le serveur local
  const A=JSON.parse(localStorage.getItem("nahja-corr-attente")||"[]");let n=0;
  for(const k of K){try{const r=await fetch("corrections?nom="+encodeURIComponent(D.ordres[k].nom||k),{method:"POST",headers:{"Content-Type":"application/json"},body:paquet(k)});
    if(!r.ok)break;const j=await r.json();if(!j.ok)break;D.ordres[k].envoye=true;A.push({nom:D.ordres[k].nom||k,fichier:j.fichier,w:k});n++}catch(e){break}}
  if(n){localStorage.setItem("nahja-corr-attente",JSON.stringify(A));garde();compte();if(window.attMaj)attMaj();
    if(n===K.length){dit(`Envoyé à Claude : ${noms}. Continuez à vous servir du site : l’icône en haut tourne tant qu’il corrige, puis une fenêtre vous propose de recharger. (Écrivez-lui « corrections envoyées » pour qu’il s’y mette.)`);return}}
  // 2. le serveur n'a pas répondu : rien à choisir dans ses fichiers ; on dit quoi faire (le mot reste « à envoyer »)
  //    (serveur.ps1 se relance tout seul quand il change ; un serveur lancé avant la v92 ne sait pas recevoir : le relancer une fois)
  dit(`${n?`Envoyé : ${n} sur ${K.length}. `:""}Le serveur local n’a pas reçu ${n?"le reste":"vos modifications"}. Fermez la fenêtre du serveur, relancez <b>serveur.ps1</b>, rechargez la page, puis « Envoyer » à nouveau. (Ou « Télécharger (.json) » et donnez le fichier à Claude.)`)}
// (le style, une seule fois)
const st=document.createElement("style");st.textContent=`
.pnw.cc-pnw{max-width:min(1100px,96vw)}
.cc-i{margin:.2rem 0 .6rem;font-size:.82rem;color:var(--mute);line-height:1.5}
.cc-mots{display:flex;flex-wrap:wrap;gap:.35rem;margin-bottom:.5rem}
.cc-mots button{padding:.15rem .6rem;border:1px solid var(--line);border-radius:10px;background:none;color:var(--ink);font:1.35rem "Amiri Quran",serif;cursor:pointer}
.cc-mots button.on{border-color:var(--acc);background:var(--hl);color:var(--acc)}
.cc-b{display:flex;flex-wrap:wrap;align-items:center;gap:.4rem;margin-bottom:.5rem;font-size:.8rem}
.cc-b button,.cc-pied button{padding:.35rem .6rem;border:1px solid var(--line);border-radius:9px;background:var(--card);color:var(--ink);font:600 .78rem Manrope,system-ui,sans-serif;cursor:pointer}
.cc-b button:disabled{opacity:.4;cursor:default}
.cc-b kbd{padding:0 .25rem;border:1px solid var(--line);border-radius:4px;font-size:.6rem;color:var(--mute)}
.cc-seg{display:inline-flex;gap:2px;padding:2px;border-radius:11px;background:color-mix(in srgb,var(--ink) 6%,transparent)}
.cc-seg button{border:0!important;background:none!important}
.cc-seg button.on{background:var(--card)!important;color:var(--acc);box-shadow:0 1px 3px #0003}
.cc-pri{background:var(--acc)!important;border-color:var(--acc)!important;color:var(--bg)!important}
#cc{display:block;width:100%;height:min(400px,50vh);border:1px solid var(--line);border-radius:14px;background:var(--bg);touch-action:none;cursor:crosshair}
.cc-res{display:flex;flex-wrap:wrap;align-items:center;gap:.8rem;margin-top:.6rem;padding:.5rem;border:2px solid #2e9b45;border-radius:12px}
.cc-res[hidden]{display:none}#ccrc{width:260px;height:160px}.cc-res p{flex:1;min-width:12rem;margin:0;font-size:.8rem}
.cc-pied{display:flex;flex-wrap:wrap;align-items:center;gap:.5rem;margin-top:.6rem;font-size:.8rem;color:var(--mute)}
#ccmsg{flex-basis:100%}`;document.head.append(st);
return{ouvre}})();
