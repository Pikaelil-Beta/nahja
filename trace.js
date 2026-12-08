/* NAHJĀ — moteur de la démo « Montrer le tracé » (mushaf à retracer).
   Pour un mot : on le découpe en lettres, points et signes, on calcule le squelette de chaque morceau,
   puis l'ordre et le sens des traits (style naskh ; au départ d'après le tableau de Mamoun Sakkal, voir CREDITS.txt) :
   de droite à gauche, en général dans le sens des aiguilles d'une montre, on lève le stylo entre deux traits,
   et chaque point est un petit trait du haut-gauche vers le bas-droite.
   Ordre dans un mot : lettre par lettre, de droite à gauche ; chaque lettre est finie avant la suivante :
   son corps et sa liaison avec la lettre suivante (le début de celle-ci, jusqu'à sa première jonction : le pied de
   sa dent, de sa hampe…), puis ses points (ou sa hamza), puis ses voyelles et signes ; la lettre suivante commence
   au bout de cette liaison (ou en haut de la dent, de la hampe qui s'y dresse).
   La hamza part de sa pointe du haut ; la ḍamma et le petit wāw se font comme un wāw (la tête, puis la queue).
   Tout est calculé sur un grand rendu (police de BIG px) ; la page ramène ensuite à sa taille. */
"use strict";
const TRM=(()=>{
const BIG=200,ZWJ="‍",INF=1e9;
const DUAL=/[بتثجحخسشصضطظعغفقكلمنهيىئـٮڡٯں]/;                // lettres qui se lient des deux côtés
const JOIN=/[بتثجحخسشصضطظعغفقكلمنهيىئـٮڡٯںاأإآٱدذرزوؤة]/;      // lettres qui se lient à la précédente
const MQ=/[ً-ٰٟۖ-ۭ࣓-ࣿ]/;       // voyelles et signes
const N8=[[1,0],[1,1],[0,1],[-1,1],[-1,0],[-1,-1],[0,-1],[1,-1]];  // voisins, dans l'ordre du tour
// où commence une lettre qui débute par une boucle (Sakkal) : bd = en bas à droite de la boucle, bg = en bas à gauche, g = à gauche
// (la ḍamma et le petit wāw se font comme un wāw : la tête d'abord, puis la queue)
const BOUCLE={"ف":"bd","ق":"bd","ڡ":"bd","ٯ":"bd","و":"bd","ؤ":"bd","م":"bg","ص":"g","ض":"g","ط":"g","ظ":"g","ُ":"bd","ٌ":"bd","ࣱ":"bd","ۥ":"bd"};
// (des Set et pas des chaînes : "طظ".includes("") vaudrait vrai pour un morceau sans lettre)
const BAS=new Set("جحخعغمۚ");    // finissent par la queue, en bas
const LOIN=new Set("يىئ");       // le yāʾ final finit au bout de sa grande cuvette
const HAMPE=new Set("طظ");       // la hampe se trace à part, à la fin, de haut en bas
const TETE=new Set("جحخۚ");      // la tête part de sa pointe gauche
const LAMALIF=new Set(["لا","ۙ"]); // lām-alif : le lām, puis l'alif à part
const HAMZA=new Set("ءٕٔ");      // la hamza part de sa pointe du haut : la tête vers la gauche, puis la queue
// boucles souvent écrasées en pointe par la police (ه ع م و ف ق, ḍamma…) : la plume peut y monter et redescendre.
// Ailleurs, une hampe ou une dent (ل ك ا, dent de ب ن ي س, tête de ح) ne se remonte jamais : on lève la plume et on la trace de haut en bas.
const RETOUR=new Set("هةعغمفقڡٯوؤٌࣱُۥۭۢ");
const HA=new Set("هة");          // hāʾ (et tāʾ marbūṭa) : finit en refermant sa boucle
const AIN=new Set("عغ");         // ʿayn : part de la pointe du haut de sa tête
const MONTE=new Set("عغمفقڡٯوؤهة"); // liées à la lettre d'avant, elles montent d'abord faire leur tête ou leur boucle
const NPTS={"ت":2,"ث":3,"ش":3,"ق":2,"ي":2,"ة":2,"ئ":1};    // lettres à plusieurs points (collés, il faut les séparer)
const AHZ=new Set("أإؤئ");      // lettres qui portent une hamza (dessinée avec les points)
const PDESSOUS="بيج",PDESSUS="تثنفقةشذزضظغخ";   // lettres dont les points sont dessous (ج : sous sa tête) / dessus
const cv=document.createElement("canvas"),g=cv.getContext("2d",{willReadFrequently:true});
let W=0,H=0,X0=0,Y0=0;
const police=()=>`${BIG}px "Amiri Quran", serif`;
function toile(b){
  g.font=police();const m=Math.round(BIG*.8);
  W=Math.ceil(g.measureText(b).width)+2*m;H=Math.round(BIG*3.2);cv.width=W;cv.height=H;
  g.font=police();g.direction="rtl";g.textAlign="right";g.textBaseline="middle";g.fillStyle="#000";X0=W-m;Y0=H/2;
}
function rend(t,dx){g.clearRect(0,0,W,H);if(t)g.fillText(t,X0+(dx||0),Y0);const d=g.getImageData(0,0,W,H).data,m=new Uint8Array(W*H);for(let i=0,j=3;i<m.length;i++,j+=4)if(d[j]>100)m[i]=1;return m}
const dans=(x,y)=>x>=0&&y>=0&&x<W&&y<H;
// étend les étiquettes à tout le masque, par le plus court chemin dans l'encre ; les morceaux sans graine prennent l'étiquette la plus proche
function propage(lab,m){
  const q=new Int32Array(W*H);let a=0,b=0;
  for(let i=0;i<lab.length;i++)if(lab[i]&&m[i])q[b++]=i;
  if(!b)return;
  while(a<b){const i=q[a++],x=i%W,y=(i-x)/W;for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const j=Y*W+X;if(m[j]&&!lab[j]){lab[j]=lab[i];q[b++]=j}}}
  let reste=false;for(let i=0;i<m.length;i++)if(m[i]&&!lab[i]){reste=true;break}
  if(!reste)return;
  const t=Int16Array.from(lab);a=0;b=0;for(let i=0;i<t.length;i++)if(t[i])q[b++]=i;
  while(a<b){const i=q[a++],x=i%W,y=(i-x)/W;for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const j=Y*W+X;if(!t[j]){t[j]=t[i];q[b++]=j}}}
  for(let i=0;i<m.length;i++)if(m[i]&&!lab[i])lab[i]=t[i];
}
// composantes 8-connexes d'un masque (listes de pixels)
function morceaux(m){
  const vu=new Uint8Array(W*H),R=[],pile=[];
  for(let i0=0;i0<m.length;i0++){if(!m[i0]||vu[i0])continue;const c=[];vu[i0]=1;pile.push(i0);
    while(pile.length){const i=pile.pop();c.push(i);const x=i%W,y=(i-x)/W;for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const j=Y*W+X;if(m[j]&&!vu[j]){vu[j]=1;pile.push(j)}}}
    R.push(c)}
  return R;
}
const longueur=P=>{let s=0;for(let i=1;i<P.length;i++)s+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]);return s};

/* ---------- squelette d'un morceau (dans un petit cadre w × h) ---------- */
function distance(m,w,h){ // distance au bord de l'encre (chanfrein)
  const d=new Float32Array(w*h);for(let i=0;i<w*h;i++)d[i]=m[i]?INF:0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(!d[i])continue;let v=d[i];
    if(x>0)v=Math.min(v,d[i-1]+1);if(y>0){v=Math.min(v,d[i-w]+1);if(x>0)v=Math.min(v,d[i-w-1]+1.414);if(x<w-1)v=Math.min(v,d[i-w+1]+1.414)}d[i]=v}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(!d[i])continue;let v=d[i];
    if(x<w-1)v=Math.min(v,d[i+1]+1);if(y<h-1){v=Math.min(v,d[i+w]+1);if(x<w-1)v=Math.min(v,d[i+w+1]+1.414);if(x>0)v=Math.min(v,d[i+w-1]+1.414)}d[i]=v}
  return d;
}
function amincit(m,w,h){ // Zhang-Suen : le trait réduit à 1 pixel d'épaisseur
  const s=Uint8Array.from(m),del=[];let chg=true;
  while(chg){chg=false;
    for(let ps=0;ps<2;ps++){del.length=0;
      for(let y=1;y<h-1;y++)for(let x=1;x<w-1;x++){const i=y*w+x;if(!s[i])continue;
        const p2=s[i-w],p3=s[i-w+1],p4=s[i+1],p5=s[i+w+1],p6=s[i+w],p7=s[i+w-1],p8=s[i-1],p9=s[i-w-1];
        const B=p2+p3+p4+p5+p6+p7+p8+p9;if(B<2||B>6)continue;
        const A=(!p2&&p3)+(!p3&&p4)+(!p4&&p5)+(!p5&&p6)+(!p6&&p7)+(!p7&&p8)+(!p8&&p9)+(!p9&&p2);if(A!==1)continue;
        if(ps?(p2&&p4&&p8)||(p2&&p6&&p8):(p2&&p4&&p6)||(p4&&p6&&p8))continue;
        del.push(i)}
      if(del.length){chg=true;for(const i of del)s[i]=0}}}
  return s;
}
// graphe du squelette : nœuds (bouts, jonctions) et arêtes (suites de pixels)
function graphe(m,w,h){
  const dt=distance(m,w,h),s=amincit(m,w,h);
  const at=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&s[y*w+x];
  const vois=i=>{const x=i%w,y=(i-x)/w,r=[];for(const[dx,dy]of N8)if(at(x+dx,y+dy))r.push(i+dy*w+dx);return r};
  const px=[];for(let i=0;i<w*h;i++)if(s[i])px.push(i);
  const typ=new Int8Array(w*h);
  px.forEach(i=>{const x=i%w,y=(i-x)/w;let c=0;for(let k=0;k<8;k++)if(!at(x+N8[k][0],y+N8[k][1])&&at(x+N8[(k+1)%8][0],y+N8[(k+1)%8][1]))c++;typ[i]=c<=1?1:c>=3?3:2});
  const nodeOf=new Int32Array(w*h).fill(-1),N=[],E=[];
  const J=px.filter(i=>typ[i]===3),par=J.map((_,k)=>k);
  const fnd=k=>{while(par[k]!==k)k=par[k]=par[par[k]];return k};
  for(let a=0;a<J.length;a++)for(let b=a+1;b<J.length;b++){const i=J[a],j=J[b];if(Math.abs(i%w-j%w)<=2&&Math.abs((i-i%w)/w-(j-j%w)/w)<=2)par[fnd(a)]=fnd(b)}
  const nœud=L=>{const id=N.length;let sx=0,sy=0,r=1;L.forEach(i=>{sx+=i%w;sy+=(i-i%w)/w;r=Math.max(r,dt[i]);nodeOf[i]=id});N.push({x:sx/L.length,y:sy/L.length,r});return id};
  px.forEach(i=>{if(typ[i]===1)nœud([i])});
  const grp=new Map();J.forEach((i,k)=>{const r=fnd(k);if(!grp.has(r))grp.set(r,[]);grp.get(r).push(i)});grp.forEach(L=>nœud(L));
  const pt=i=>[i%w,(i-i%w)/w];
  const arete=(a,b,p)=>{const P=[[N[a].x,N[a].y],...p.map(pt),[N[b].x,N[b].y]];E.push({a,b,P,len:longueur(P)})};
  const nAdj=i=>{const r=new Set();for(const j of vois(i))if(nodeOf[j]>=0)r.add(nodeOf[j]);return r};
  const vu=new Uint8Array(w*h);
  // on suit le trait pixel par pixel depuis un nœud, en allant le plus droit possible, jusqu'au nœud suivant
  const suit=(a,p0)=>{
    const path=[p0];vu[p0]=1;let cur=p0,prev=null,fin=-1;
    for(let garde=0;garde<w*h;garde++){
      const adj=[...nAdj(cur)].filter(b=>b!==a||path.length>3);
      if(adj.length){fin=adj[0];break}
      const cand=vois(cur).filter(j=>nodeOf[j]<0&&!vu[j]&&(path.length>3||!nAdj(j).has(a)));
      if(!cand.length)break;
      let best=cand[0],bs=INF;const[cx,cy]=pt(cur),[px0,py0]=prev===null?[cx,cy]:pt(prev);
      for(const j of cand){const[jx,jy]=pt(j);let s=(jx!==cx&&jy!==cy)?.3:0;if(prev!==null){const d1x=cx-px0,d1y=cy-py0,d2x=jx-cx,d2y=jy-cy;s+=1-(d1x*d2x+d1y*d2y)/(Math.hypot(d1x,d1y)*Math.hypot(d2x,d2y))}if(s<bs){bs=s;best=j}}
      prev=cur;cur=best;vu[cur]=1;path.push(cur)}
    if(fin<0){if(path.length<3)return;fin=nœud([path.pop()])}
    arete(a,fin,path)};
  const n0=N.length,lst=[];
  for(let a=0;a<n0;a++){const L=[];for(let i=0;i<w*h;i++)if(nodeOf[i]===a)L.push(i);lst.push(L)}
  for(let a=0;a<n0;a++)for(const i of lst[a])for(const j of vois(i))if(nodeOf[j]<0&&!vu[j])suit(a,j);
  // ce qui reste : boucles sans nœud (ه, petit rond) → un nœud tout en haut
  for(const i0 of px){if(nodeOf[i0]>=0||vu[i0])continue;
    const comp=[],pile=[i0];const v2=new Set([i0]);
    while(pile.length){const i=pile.pop();comp.push(i);for(const j of vois(i))if(nodeOf[j]<0&&!vu[j]&&!v2.has(j)){v2.add(j);pile.push(j)}}
    if(comp.length<6){comp.forEach(i=>vu[i]=1);continue}
    let top=comp[0];for(const i of comp)if(i<top)top=i;
    vu[top]=1;const id=nœud([top]);const nb=vois(top).filter(j=>nodeOf[j]<0&&!vu[j]);
    if(nb.length)suit(id,nb[0]);
  }
  return{N,E,dt,w,h};
}
const vivantes=G=>G.E.filter(e=>!e.dead);
const degre=(G,k)=>{let d=0;for(const e of G.E)if(!e.dead){if(e.a===k)d++;if(e.b===k)d++}return d};
// un nœud de degré 2 relie deux arêtes : on les fusionne
function fusionne(G,k){
  const inc=G.E.filter(e=>!e.dead&&(e.a===k||e.b===k));
  if(inc.length!==2||degre(G,k)!==2)return false;
  const[e1,e2]=inc,p1=e1.b===k?e1.P:[...e1.P].reverse(),o1=e1.b===k?e1.a:e1.b,p2=e2.a===k?e2.P:[...e2.P].reverse(),o2=e2.a===k?e2.b:e2.a;
  e1.dead=e2.dead=true;G.N[k].dead=true;const P=[...p1,...p2.slice(1)];G.E.push({a:o1,b:o2,P,len:longueur(P)});return true;
}
// nettoie le squelette : petites branches (bouts d'empattement) retirées, puis chaque bout prolongé jusqu'au bord de l'encre
// (tete : la petite tête pleine de ـعـ ـغـ n'a qu'un squelette minuscule, qu'on garde comme une dent)
function nettoie(G,m,prot,tete){
  let chg=true;prot=prot||[];
  while(chg){chg=false;
    for(const e of G.E){if(e.dead)continue;const da=degre(G,e.a),db=degre(G,e.b);
      let bout=-1,jn=-1;if(da===1&&db>=3){bout=e.a;jn=e.b}else if(db===1&&da>=3){bout=e.b;jn=e.a}
      if(bout<0)continue;
      const B=G.N[bout],J=G.N[jn];
      if(prot.some(p=>Math.hypot(B.x-p[0],B.y-p[1])<J.r*2+6))continue;   // l'attache avec la lettre voisine
      const monte=tete||B.y<J.y-J.r*.5;                                    // une dent, une hampe : on la garde même petite
      if(e.len<(monte?.5*J.r+1:1.5*J.r+2)){e.dead=true;B.dead=true;chg=true}}
    G.N.forEach((n,k)=>{if(!n.dead&&fusionne(G,k))chg=true});
  }
  const{w,h}=G;
  G.N.forEach((n,k)=>{if(n.dead||degre(G,k)!==1)return;const e=G.E.find(e=>!e.dead&&(e.a===k||e.b===k));if(!e||e.a===e.b)return;
    const P=e.a===k?e.P:[...e.P].reverse(),q=Math.min(P.length-1,6),dx=P[0][0]-P[q][0],dy=P[0][1]-P[q][1],L=Math.hypot(dx,dy)||1,ext=[];
    for(let s=1;s<=n.r*1.3+1;s++){const X=P[0][0]+dx/L*s,Y=P[0][1]+dy/L*s,xi=Math.round(X),yi=Math.round(Y);if(xi<0||yi<0||xi>=w||yi>=h||!m[yi*w+xi])break;ext.push([X,Y])}
    if(!ext.length)return;const nP=[...ext.reverse(),...P];n.x=nP[0][0];n.y=nP[0][1];e.P=e.a===k?nP:[...nP].reverse();e.len=longueur(e.P)});
}
// nœud le plus proche d'un point (on coupe l'arête si le point tombe au milieu)
function nœudPres(G,x,y){
  let be=null,bi=0,bd=INF;
  for(const e of vivantes(G))e.P.forEach((p,i)=>{const d=(p[0]-x)**2+(p[1]-y)**2;if(d<bd){bd=d;be=e;bi=i}});
  if(!be){let bk=-1;G.N.forEach((n,k)=>{if(n.dead)return;const d=(n.x-x)**2+(n.y-y)**2;if(d<bd){bd=d;bk=k}});return bk}
  const p=be.P[bi],da=Math.hypot(p[0]-G.N[be.a].x,p[1]-G.N[be.a].y),db=Math.hypot(p[0]-G.N[be.b].x,p[1]-G.N[be.b].y);
  if(da<4||bi===0)return be.a;if(db<4||bi===be.P.length-1)return be.b;
  const id=G.N.length;G.N.push({x:p[0],y:p[1],r:2});be.dead=true;
  const P1=be.P.slice(0,bi+1),P2=be.P.slice(bi);G.E.push({a:be.a,b:id,P:P1,len:longueur(P1)},{a:id,b:be.b,P:P2,len:longueur(P2)});
  return id;
}
// arête « pont » : sans elle, le graphe se coupe en deux
function pont(G,e){
  if(e.a===e.b)return false;const vu=new Set([e.a]),q=[e.a];
  while(q.length){const u=q.pop();for(const f of vivantes(G)){if(f===e)continue;const v=f.a===u?f.b:f.b===u?f.a:-1;if(v>=0&&!vu.has(v)){vu.add(v);q.push(v)}}}
  return!vu.has(e.b);
}
/* ---------- l'ordre des traits ---------- */
// Les PDF d'écriture le disent : la plume se tire vers le bas (et de droite à gauche), on évite de la pousser vers le haut ;
// une lettre se fait plutôt en plusieurs traits qu'avec un trait qui monte. Une fois les traits choisis et lissés (traitsDe) :
// – l'alif lié (ـا) : la lettre d'avant est arrivée à son pied ; on va en haut et on le descend jusqu'à elle ;
// – une dent (ب ت ث ن ي…) qui n'est qu'un trait qui monte (ـبر ـتى ـين : la lettre suivante pend de son sommet) : on la prend
//   par le haut et on la descend jusqu'à la ligne ;
// – une dent en crochet, qui monte presque tout droit avant de redescendre ou de filer à gauche (نحن, بحر, يهدي) : d'abord la
//   dent, de son sommet jusqu'à son pied, puis, de son sommet encore, le trait qui part vers la lettre suivante.
// (une petite bosse, une montée douce en biais, restent comme elles sont)
const ALIF=new Set("اأإآٱ"),DENT=new Set("بتثنيئٮں");
function descend(T,o){
  if(!T.length||T[0].length<3)return;
  const P=T[0],n=P.length;
  if(ALIF.has(o.ch)){if(o.entree&&T.length===1&&P[0][1]-P[n-1][1]>BIG*.15)T[0]=[...P].reverse();return}
  // (ـر ـد ـز ـذ : la lettre d'avant amène la plume au pied de leur tête. Un petit bout de liaison qui monte au début — l'image
  //  des vraies lettres le peint de la couleur du rāʾ dans لِلنَّـٰظِرِينَ — n'est pas tracé : la lettre part de son sommet)
  if("دذرز".includes(o.ch)){if(!o.entree)return;let i=0;for(let j=1;j<n;j++){if(P[j][1]>P[i][1]+3)break;if(P[j][1]<P[i][1])i=j}
    const mont=P[0][1]-P[i][1];let bas=-INF;for(let j=i;j<n;j++)bas=Math.max(bas,P[j][1]);
    if(i>0&&mont>3&&mont<BIG*.12&&bas-P[i][1]>BIG*.1)T[0]=P.slice(i);return}
  // (س ش : chaque dent de haut en bas, plume levée entre deux dents. Une dent courte, que le trait montait puis redescendait
  //  par le même chemin (وَٰسِعٌ, رَسُولِ, سَنَةٍ) : le trait s'arrête à son pied, et la dent repart de sa pointe)
  if("سش".includes(o.ch)){for(let q=0;q<T.length;q++){const Q=T[q],m=Q.length;
    for(let i=2;i<m-2;i++){if(Q[i][1]>Q[i-1][1]||Q[i][1]>Q[i+1][1])continue;
      let c=1;while(i-c>0&&i+c<m&&Math.hypot(Q[i-c][0]-Q[i+c][0],Q[i-c][1]-Q[i+c][1])<2.5)c++;
      if(c<3||Q[i-c+1][1]-Q[i][1]<BIG*.03)continue;
      T.splice(q,1,Q.slice(0,i-c+2),Q.slice(i));q++;break}}return}
  if(!DENT.has(o.ch))return;
  // la montée du début : jusqu'au point le plus haut, avant que le trait ne redescende de plus de 3 px
  let i=0;for(let j=1;j<n;j++){if(P[j][1]>P[i][1]+3)break;if(P[j][1]<P[i][1])i=j}
  const mont=P[0][1]-P[i][1];if(mont<BIG*.06)return;
  let bas=-INF;for(let j=i;j<n;j++)bas=Math.max(bas,P[j][1]);
  if(bas-P[i][1]<BIG*.05&&mont>=.5*longueur(P)){T[0]=[...P].reverse();return}
  if(mont<BIG*.075||mont<1.2*Math.abs(P[i][0]-P[0][0]))return;
  // (si le trait redescendait par le même chemin — une dent fine, montée puis redescendue — ce bout n'est tracé qu'une fois)
  const A=P.slice(0,i+1).reverse(),B=P.slice(i);let c=1;
  while(c<A.length-1&&c<B.length&&Math.hypot(A[c][0]-B[c][0],A[c][1]-B[c][1])<2.5)c++;
  T.splice(0,1,A.slice(c-1),B);
}
// o : {ch, entree:[x,y]|true|null, sortie:[x,y]|true|null}
function planifie(G,o){
  const bouts=()=>G.N.map((n,k)=>k).filter(k=>!G.N[k].dead&&degre(G,k)===1);
  const traits=[];
  if(!vivantes(G).length){const k=G.N.findIndex(n=>!n.dead);return k<0?[]:[[[G.N[k].x,G.N[k].y]]]}
  if(o.ch==="لله"){const R=allah(G,o);if(R)return R}
  // ط ظ : la hampe à part, tracée à la fin, de haut en bas
  // lām-alif : l'alif (bras de gauche) aussi, après le lām
  let hampe=null;
  if(HAMPE.has(o.ch)||LAMALIF.has(o.ch)){const B=bouts().sort((a,b)=>G.N[a].y-G.N[b].y);
    const t=LAMALIF.has(o.ch)?(B.length>1?(G.N[B[0]].x<G.N[B[1]].x?B[0]:B[1]):-1):B.length?B[0]:-1;
    if(t>=0){const e=vivantes(G).find(e=>e.a===t||e.b===t),j=e.a===t?e.b:e.a;
      if(degre(G,j)>=3){hampe=e.a===t?e.P:[...e.P].reverse();e.dead=true;G.N[t].dead=true;fusionne(G,j)}}}
  // la sortie d'abord (vers la lettre suivante) : on ne part jamais de là
  let F=-1;
  if(Array.isArray(o.sortie))F=nœudPres(G,o.sortie[0],o.sortie[1]);
  else if(o.sortie){const B=bouts();if(B.length)F=B.reduce((a,b)=>G.N[a].x<G.N[b].x?a:b)}
  const bouts0=bouts;
  const boutsLibres=()=>bouts0().filter(k=>k!==F);
  // un bout mort collé tout du long à la lettre voisine : c'est un morceau du contour de celle-ci (le pied du lām dans لذ, لد),
  // que la police a redessiné avec cette lettre-ci ; on ne le trace pas à part (son encre apparaît avec la lettre voisine)
  if(o.voisin)for(const e of vivantes(G)){if(e.dead||e.a===e.b)continue;
    for(const[t,j]of[[e.a,e.b],[e.b,e.a]]){if(degre(G,t)!==1||t===F||degre(G,j)<3)continue;
      let c=0;for(const p of e.P)if(o.voisin(p[0],p[1]))c++;
      if(c>=.7*e.P.length){e.dead=true;G.N[t].dead=true;fusionne(G,j);break}}}
  // départ
  let S=-1;
  if(Array.isArray(o.entree))S=nœudPres(G,o.entree[0],o.entree[1]);
  // (liée, mais sans point d'attache trouvé : le bout le plus à droite ; mais pour une lettre qui commence par sa boucle,
  //  un bout dans sa moitié gauche est celui de sa queue : dans لهو, le seul bout du wāw ; on part alors de sa boucle)
  else if(o.entree){const B=boutsLibres();if(B.length){const k=B.reduce((a,b)=>G.N[a].x>G.N[b].x?a:b);
    let x0=INF,x1=-INF;for(const e of vivantes(G))for(const p of e.P){if(p[0]<x0)x0=p[0];if(p[0]>x1)x1=p[0]}
    if(!BOUCLE[o.ch]||G.N[k].x>=(x0+x1)/2)S=k}}
  // au point d'attache avec la lettre voisine, la police fait souvent dépasser un petit bout de trait (la jonction) :
  // on ne le trace pas à part (son encre apparaît avec le point d'attache)
  // (un petit bout qui part du point d'attache, ou dont la pointe en est tout près)
  // (lettre dont la lettre d'avant a pris le trait de liaison : elle commence à sa première jonction, et ce qui en part est
  //  à elle — la boucle pleine de ـمـ dans تعلمون, la dent de ـثـ dans غثاء ; seule une miette laissée par la coupe s'y efface)
  for(const[k,c]of[[S,o.entree],[F,o.sortie]]){if(k<0)continue;const rendu=k===S&&o.rendu,lim=rendu?BIG*.06:BIG*.15;
    for(const e of vivantes(G)){if(e.a===e.b)continue;
      for(const[t,j]of[[e.a,e.b],[e.b,e.a]]){if(degre(G,t)!==1||t===S||t===F||e.len>=lim||degre(G,j)<2)continue;
        if(rendu&&G.N[t].y<G.N[j].y-e.len*.6)continue;   // (une dent)
        const pres=j===k||Array.isArray(c)&&Math.hypot(G.N[t].x-c[0],G.N[t].y-c[1])<BIG*.12;
        if(pres){e.dead=true;G.N[t].dead=true;break}}}}
  // (lettre dont la lettre d'avant a déjà tracé la liaison : la plume, levée pour les signes de celle-ci, se pose en haut de
  //  la dent qui part de là et la trace vers le bas — ـبـ ـنـ ـيـ, la pointe droite de ـن, le haut de ـر ـد)
  if(o.rendu&&S>=0&&!MONTE.has(o.ch)&&!TETE.has(o.ch)){
    const es=vivantes(G).filter(e=>e.a!==e.b&&(e.a===S||e.b===S)),
      dt=es.filter(e=>{const t=e.a===S?e.b:e.a;return t!==F&&degre(G,t)===1&&e.len<BIG*.25&&G.N[t].y<G.N[S].y-e.len*.6});
    if(es.length>=2&&dt.length===1)S=dt[0].a===S?dt[0].b:dt[0].a}
  // ج ح خ sur lesquels la lettre d'avant se pose (لح : le pied du lām tombe sur la tête, un peu après sa pointe gauche) :
  // la tête se trace quand même depuis sa pointe ; la plume y va, plutôt que d'aller à la pointe et d'en revenir.
  // (le petit bout qui descend du point d'attache jusqu'à la tête est le bas du lām : il prolonge le trait du lām, cf. analyse)
  let pied=null;
  if(S>=0&&TETE.has(o.ch)){let j=S,e0=null;
    if(degre(G,S)===1){e0=vivantes(G).find(e=>e.a!==e.b&&(e.a===S||e.b===S));j=e0&&e0.len<=BIG*.15?(e0.a===S?e0.b:e0.a):-1}
    if(j>=0&&degre(G,j)>=(e0?3:2)){let y0=INF;for(const e of vivantes(G))for(const p of e.P)y0=Math.min(y0,p[1]);
      const B=boutsLibres().filter(k=>k!==S&&G.N[k].x<G.N[j].x);
      if(B.length){const T=B.reduce((a,b)=>G.N[a].x+2*(G.N[a].y-y0)<=G.N[b].x+2*(G.N[b].y-y0)?a:b);
        // (le trait de liaison appartient à la lettre d'avant et finit sous la tête, سبح : on part aussi de la pointe gauche, un peu
        //  plus loin, si le bec de la tête, à droite, est assez court pour y revenir d'un seul trait ; pas pour une tête haute en biais, يخ)
        const D=dist(G),dT=D.d[j][T],loin=!e0&&dT>BIG*.3&&dT<=BIG*.5&&boutsLibres().every(k=>k===S||k===T||G.N[k].x<=G.N[j].x||G.N[k].y>G.N[j].y+BIG*.05||D.d[j][k]<=BIG*.25);
        if(dT<=BIG*.3||loin){if(e0){pied=e0.a===S?e0.P:[...e0.P].reverse();e0.dead=true;G.N[S].dead=true;fusionne(G,j)}S=T}}}}
  // (ـجـ ـحـ ـخـ d'Amiri : la tête fait une boucle — le haut de la tête et le biais qui en redescend se rejoignent en bas à
  //  gauche. Partie du point d'attache, au milieu, la plume la coupait en deux traits. Comme dit la légende : de la pointe
  //  gauche (le bas de la boucle), la tête vers la droite jusqu'au bec, puis on redescend en biais, et vers la lettre suivante)
  if(o.ch&&"جحخ".includes(o.ch)&&!pied){const C=new Set();for(const e of vivantes(G))if(!pont(G,e)){C.add(e.a);C.add(e.b)}
    // (ـجا ـحا : la boucle se ferme là où part la liaison vers l'alif ; on part alors de là et on y revient, tour complet)
    const c=[...C].filter(k=>!G.N[k].dead&&(degre(G,k)>=3||k===F));
    if(c.length)S=c.reduce((a,b)=>G.N[a].x<=G.N[b].x?a:b);
    // (tête ouverte, posée haut sur la dent d'avant — يجـ تحـ — : son bec pend à droite du sommet. La tête d'abord : du bec
    //  au sommet, puis vers la gauche, et on redescend en biais vers la lettre suivante)
    else{let tp=null;for(const e of vivantes(G))for(const p of e.P)if(!tp||p[1]<tp.p[1])tp={p,e};
      if(tp)for(const t of[tp.e.a,tp.e.b])if(t!==F&&degre(G,t)===1&&G.N[t].x>tp.p[0]+BIG*.02&&G.N[t].y>tp.p[1]+BIG*.1){S=t;break}}}
  if(S<0&&BOUCLE[o.ch]){ // lettre qui commence par sa boucle : départ à la jonction de la boucle
    const C=G.N.map((n,k)=>k).filter(k=>!G.N[k].dead&&vivantes(G).some(e=>(e.a===k||e.b===k)&&!pont(G,e))&&(degre(G,k)>=3||vivantes(G).some(e=>e.a===k&&e.b===k)));
    if(C.length){const r=BOUCLE[o.ch],f=k=>r==="bd"?G.N[k].x+G.N[k].y:r==="bg"?G.N[k].y-G.N[k].x:-G.N[k].x;S=C.reduce((a,b)=>f(a)>=f(b)?a:b)}}
  if(S<0&&TETE.has(o.ch)){ // ج ح خ : la tête se trace de sa pointe gauche vers la droite (Sakkal), puis on revient
    let y0=INF;for(const e of vivantes(G))for(const p of e.P)y0=Math.min(y0,p[1]);
    let bp=null,bs=INF;for(const e of vivantes(G))for(const p of e.P){const s=p[0]+2*(p[1]-y0);if(s<bs){bs=s;bp=p}}
    if(bp)S=nœudPres(G,bp[0],bp[1])}
  if(S<0&&HAMZA.has(o.ch)){const B=boutsLibres();if(B.length)S=B.reduce((a,b)=>G.N[a].y<G.N[b].y?a:b)}
  if(S<0){const B=boutsLibres();
    // départ : le bout le plus haut (à égalité, le plus à droite) ; pour un petit signe, « à égalité » se juge à sa taille
    let ya=INF,yb=-INF;if(o.signe)for(const e of vivantes(G))for(const p of e.P){ya=Math.min(ya,p[1]);yb=Math.max(yb,p[1])}
    // (ع غ : la pointe du haut de la tête, pas le bout du menton à droite)
    const tol=o.signe?Math.min(BIG*.1,(yb-ya)*.25):AIN.has(o.ch)?0:BIG*.1;
    if(B.length){const top=Math.min(...B.map(k=>G.N[k].y)),c=B.filter(k=>G.N[k].y<=top+tol);S=c.reduce((a,b)=>G.N[a].x>G.N[b].x?a:b)}
    else{ // pas de bout libre (ه, boucle seule) : départ tout en haut
      let bp=null,by=INF;for(const e of vivantes(G))e.P.forEach(p=>{if(p[1]<by){by=p[1];bp=p}});S=nœudPres(G,bp[0],bp[1])}}
  // arrivée (si pas de lettre après) ; le hāʾ finit en refermant sa boucle, jamais sur sa pointe du haut
  const ha=HA.has(o.ch);
  if(F<0&&!o.sortie&&!ha){const B=bouts().filter(k=>k!==S);
    if(B.length){
      if(BAS.has(o.ch))F=B.reduce((a,b)=>G.N[a].y>G.N[b].y?a:b);
      else if(LOIN.has(o.ch)){const d=dist(G);F=B.reduce((a,b)=>d.d[S][b]>d.d[S][a]?b:a)}
      else F=B.reduce((a,b)=>G.N[a].x<G.N[b].x?a:b)}}
  // hāʾ final (Sakkal) : depuis la lettre d'avant, on monte le côté droit jusqu'à la pointe, on redescend en biais à gauche
  // et on revient par le bas vers la droite : la boucle tourne en sens inverse des aiguilles d'une montre
  const sens=o.sens||(ha&&o.forme===3?-1:1);
  ecrit(G,S,F,{...o,sens}).forEach(P=>traits.push(P));
  if(hampe)traits.push(hampe);
  if(pied)traits.pied=pied;
  return traits;
}
// appariement des bouts impairs au moindre coût (exact jusqu'à 10 bouts, sinon au plus proche)
function apparie(T,cout){
  if(!T.length)return{c:0,p:[]};
  if(T.length>10){const r=[...T],p=[];let c=0;
    while(r.length>1){const a=r.shift();let bi=0;for(let i=1;i<r.length;i++)if(cout(a,r[i])<cout(a,r[bi]))bi=i;c+=cout(a,r[bi]);p.push([a,r[bi]]);r.splice(bi,1)}
    return{c,p}}
  const[a,...r]=T;let best={c:INF,p:[]};
  r.forEach((b,i)=>{const s=apparie(r.filter((_,j)=>j!==i),cout),c=cout(a,b)+s.c;if(c<best.c)best={c,p:[[a,b],...s.p]}});return best;
}
// Les traits d'un morceau, de S à F (F < 0 : arrivée libre). Chaque arête est encrée une fois ; deux bouts impairs se relient
// soit en repassant sur un petit bout de trait (court, ou boucle écrasée de ه ع م…), soit en levant la plume.
// Parmi les chemins possibles, on garde celui qui respecte le mieux les règles (Sakkal) :
// – une hampe, une dent, une tête ne se remonte pas pour rien : on y arrive en levant la plume, et on la trace depuis sa pointe ;
// – la plume levée repart vers la gauche (on écrit de droite à gauche), pas en arrière ;
// – les boucles tournent dans le sens voulu (o.sens : 1 = aiguilles d'une montre) ; aux croisements, on continue sans à-coup ;
// – un trait finit plus bas ou plus à gauche qu'il n'a commencé.
function ecrit(G,S,F0,o){
  const N=G.N,vives=vivantes(G);
  if(!vives.length)return[[[N[S].x,N[S].y]]];
  const D=dist(G),ids=N.map((n,k)=>k).filter(k=>!N[k].dead&&degre(G,k)>0),deg=new Map(ids.map(k=>[k,degre(G,k)]));
  // jusqu'où on accepte de repasser sur un bout de trait (et ce que ça coûte), plutôt que de lever la plume
  // (la tête de ج ح خ : on va jusqu'à sa pointe droite, puis on revient en biais vers la gauche, comme chez Sakkal)
  // (la hamza : la tête, puis un petit aller vers la droite et la queue revient en biais vers la gauche, d'un seul trait)
  const[rmax,fr]=RETOUR.has(o.ch)||HAMZA.has(o.ch)?[BIG*.4,.25]:TETE.has(o.ch)?[BIG*.4,.3]:BOUCLE[o.ch]?[BIG*.15,.5]:[BIG*.1,1];
  const sens=o.sens||1,LEVE=BIG*.12,lie=Array.isArray(o.entree)||o.entree===true;
  // un petit éperon qui ne monte pas (le renflement du cou de ى après ب ن ل…) : la plume y va et revient, sans se lever
  const eperon=(a,b)=>{const t=deg.get(a)===1?a:deg.get(b)===1?b:-1,j=t===a?b:a;if(t<0||D.d[a][b]>BIG*.2)return false;
    const e=vives.find(e=>e.a===t&&e.b===j||e.b===t&&e.a===j);return!!e&&N[t].y-N[j].y>-.25*e.len};
  const rep=(a,b)=>D.d[a][b]<=rmax||eperon(a,b);
  let Fs;
  if(F0>=0)Fs=[F0];
  else{Fs=ids.filter(k=>deg.get(k)%2&&k!==S);if(HA.has(o.ch)){const j=Fs.filter(k=>deg.get(k)>=3);if(j.length)Fs=j}if(!Fs.length)Fs=[S]}
  let best=null,bA=null,bc=INF;
  for(const F of Fs){
    const T=new Set(ids.filter(k=>deg.get(k)%2));if(F!==S){for(const k of[S,F])T.has(k)?T.delete(k):T.add(k)}
    const M=apparie([...T],(a,b)=>rep(a,b)?D.d[a][b]*(D.d[a][b]<=rmax?fr:.5):LEVE+D.d[a][b]*.001);
    const A=vives.map(e=>({...e})),L=new Set();
    for(const[a,b]of M.p){if(rep(a,b)){let u=a,g=0;while(u!==b&&g++<50){const e=D.nx[u][b];if(!e)break;A.push({...e,dup:true});u=e.a===u?e.b:e.a}}else{L.add(a);L.add(b)}}
    const adj=new Map();A.forEach((e,k)=>{for(const u of e.a===e.b?[e.a]:[e.a,e.b]){if(!adj.has(u))adj.set(u,[]);adj.get(u).push(k)}});
    const oriente=st=>{const e=A[st.k];return e.a===e.b?(st.rev?[...e.P].reverse():e.P):(st.from===e.a?e.P:[...e.P].reverse())};
    const cap=(P,fin)=>{const n=P.length,m=Math.min(n-1,8);if(m<1)return null;const a=fin?P[n-1-m]:P[0],b=fin?P[n-1]:P[m],dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);return l?[dx/l,dy/l]:null};
    // un trait fini : sens de ses boucles, et d'où il part / où il arrive
    const bilan=(steps,premier)=>{let c=0;const seq=[steps[0].from,...steps.map(s=>s.to)],P=steps.map(oriente);
      for(let i=0;i<steps.length;i++){let j=i+1;while(j<seq.length&&seq[j]!==seq[i])j++;if(j>=seq.length)continue;
        let a=0;for(let s=i;s<j;s++){const Q=P[s];for(let q=0;q<Q.length-1;q++)a+=Q[q][0]*Q[q+1][1]-Q[q+1][0]*Q[q][1]}
        a*=sens/2;if(a<-1)c-=a}
      if(!(premier&&lie)){const p0=P[0][0],Q=P[P.length-1],p1=Q[Q.length-1];c+=.3*Math.max(0,p1[0]-p0[0]-6)+.3*Math.max(0,p0[1]-p1[1]-6)}
      return c};
    const used=new Uint8Array(A.length),Lu=new Set(),route=[];let pas=0,tr0=0,nt=0;
    const dfs=(u,reste,c)=>{
      if(c>=bc||pas++>20000)return;
      // tout est tracé : on doit être à l'arrivée ; ou bien, au bout d'un trait qui descend (pied du lām dans له),
      // la plume se lève et rejoint l'arrivée (la lettre suivante part de là)
      if(!reste){let c2=c+bilan(route.slice(tr0),!nt);
        if(u!==F){const z=route[route.length-1];if(!z||z.leve||deg.get(u)!==1||!(L.has(u)&&L.has(F)&&!Lu.has(u)&&!Lu.has(F)))return;
          if(N[u].y<N[z.from].y)return;   // seulement après un trait qui descend
          c2+=LEVE+.6*Math.max(0,N[F].x-N[u].x-4)}
        if(c2<bc){bc=c2;best=route.slice();bA=A}return}
      const last=route.length>tr0?route[route.length-1]:null,h1=last&&cap(oriente(last),true),opts=[];
      for(const k of adj.get(u)||[]){if(used[k])continue;const e=A[k],v=e.a===u?e.b:e.a;
        for(const rev of e.a===e.b?[false,true]:[false]){const st={k,from:u,to:v,rev},h2=h1&&cap(oriente(st),false);
          opts.push({st,dc:h2?6*(1-(h1[0]*h2[0]+h1[1]*h2[1])):0})}}
      // lever la plume : seulement à un bout impair prévu pour ça, et après au moins un bout de trait
      // (sauf au point d'attache : la plume y arrive de la lettre d'avant, elle peut aller commencer plus haut)
      if((last||!route.length&&lie)&&L.has(u)&&!Lu.has(u)){
        let pen=0;
        if(last){pen=bilan(route.slice(tr0),!nt);if(deg.get(u)===1&&!A[last.k].dup)pen+=1.5*A[last.k].len}   // on est monté au bout d'une hampe ou d'une dent
        for(const v of L)if(v!==u&&!Lu.has(v)&&(adj.get(v)||[]).some(k=>!used[k]))opts.push({v,dc:LEVE+pen+.6*Math.max(0,N[v].x-N[u].x-4)})}
      opts.sort((a,b)=>a.dc-b.dc);
      for(const op of opts){
        if(op.st){used[op.st.k]=1;route.push(op.st);dfs(op.st.to,reste-1,c+op.dc);route.pop();used[op.st.k]=0}
        else{const t0=tr0;Lu.add(u);Lu.add(op.v);route.push({leve:true,from:u,to:op.v});tr0=route.length;nt++;
          dfs(op.v,reste,c+op.dc);nt--;tr0=t0;route.pop();Lu.delete(u);Lu.delete(op.v)}}
    };
    dfs(S,A.length,0);
  }
  if(!best){const R=parcours(G,S,F0,sens);return R?[R]:[]}
  const out=[];let cur=[];
  const ori=st=>{const e=bA[st.k];return e.a===e.b?(st.rev?[...e.P].reverse():e.P):(st.from===e.a?e.P:[...e.P].reverse())};
  for(const st of best){if(st.leve){if(cur.length)out.push(cur);cur=[];continue}const P=ori(st);cur.push(...(cur.length?P.slice(1):P))}
  if(cur.length)out.push(cur);
  // un trait minuscule (reste de jonction) ne se trace pas à part : son encre vient avec le trait voisin
  const vrais=out.filter(P=>longueur(P)>=BIG*.04);
  return vrais.length?vrais:out;
}
// lām + lām + hāʾ d'Allah (la police en fait un seul dessin, en forme de W) : deux traits, de droite à gauche.
// 1) le premier lām de haut en bas (ou depuis la lettre d'avant), jusqu'au pied du second ;
// 2) le second lām de haut en bas, qui continue dans le hāʾ (sa boucle).
function allah(G,o){
  const bouts=()=>G.N.map((n,k)=>k).filter(k=>!G.N[k].dead&&degre(G,k)===1);
  const B=bouts().sort((a,b)=>G.N[a].y-G.N[b].y);if(B.length<2)return null;
  const[t1,t2]=G.N[B[0]].x>G.N[B[1]].x?[B[0],B[1]]:[B[1],B[0]];   // sommets des deux lām
  const S=Array.isArray(o.entree)?nœudPres(G,o.entree[0],o.entree[1]):t1;
  const e2=vivantes(G).find(e=>e.a===t2||e.b===t2);if(!e2||e2.a===e2.b)return null;
  const j2=e2.a===t2?e2.b:e2.a,D=dist(G);if(D.d[j2][t1]>=INF)return null;
  const chemin=new Set();let u=j2,g=0;while(u!==t1&&g++<200){const e=D.nx[u][t1];if(!e)return null;chemin.add(e);u=e.a===u?e.b:e.a}
  // côté gauche (le hāʾ) : ce que le pied du second lām atteint sans repasser par le premier
  const gauche=new Set(),vu=new Set([j2]),q=[j2];
  while(q.length){const x=q.pop();for(const e of vivantes(G)){if(e===e2||chemin.has(e))continue;const y=e.a===x?e.b:e.b===x?e.a:-1;if(y<0)continue;gauche.add(e);if(!vu.has(y)){vu.add(y);q.push(y)}}}
  if(!gauche.size)return null;
  const tous=vivantes(G),avec=L=>tous.forEach(e=>e.dead=!L.includes(e));
  avec(tous.filter(e=>e!==e2&&!gauche.has(e)));const P1=parcours(G,S,j2,1);
  avec([e2,...gauche]);
  const F=bouts().filter(k=>k!==t2).reduce((a,b)=>a<0||G.N[b].x<G.N[a].x?b:a,-1);
  const P2=parcours(G,t2,F,o.sens||1);
  tous.forEach(e=>e.dead=false);
  return[P1,P2];
}
// plus courts chemins entre nœuds (Floyd), avec la première arête de chaque chemin
function dist(G){
  const n=G.N.length,d=[...Array(n)].map(()=>new Array(n).fill(INF)),nx=[...Array(n)].map(()=>new Array(n).fill(null));
  for(let i=0;i<n;i++)d[i][i]=0;
  for(const e of vivantes(G)){if(e.a===e.b)continue;if(e.len<d[e.a][e.b]){d[e.a][e.b]=d[e.b][e.a]=e.len;nx[e.a][e.b]=nx[e.b][e.a]=e}}
  for(let k=0;k<n;k++)for(let i=0;i<n;i++)for(let j=0;j<n;j++)if(d[i][k]+d[k][j]<d[i][j]){d[i][j]=d[i][k]+d[k][j];nx[i][j]=nx[i][k]}
  return{d,nx};
}
// parcours de toutes les arêtes, de S à F (F < 0 : arrivée libre) ; les retours en arrière sont les plus courts possibles
// (problème du postier chinois), et parmi les parcours possibles on garde celui qui respecte le mieux les règles :
// boucles dans le sens des aiguilles d'une montre (sens = 1), et aux croisements, monter d'abord (les dents, les hampes).
function parcours(G,S,F,sens){
  const D=dist(G),ids=G.N.map((n,k)=>k).filter(k=>!G.N[k].dead);
  const impairs=F0=>{const T=new Set(ids.filter(k=>degre(G,k)%2));if(F0!==S){for(const k of[S,F0])T.has(k)?T.delete(k):T.add(k)}return[...T]};
  const appariement=T=>{if(!T.length)return{c:0,p:[]};
    if(T.length>10){ // trop de bouts (signe orné) : on apparie au plus proche, sinon le calcul exploserait
      const r=[...T],p=[];let c=0;
      while(r.length>1){const a=r.shift();let bi=0;for(let i=1;i<r.length;i++)if(D.d[a][r[i]]<D.d[a][r[bi]])bi=i;c+=D.d[a][r[bi]];p.push([a,r[bi]]);r.splice(bi,1)}
      return{c,p}}
    const[a,...r]=T;let best={c:INF,p:[]};
    r.forEach((b,i)=>{const s=appariement(r.filter((_,j)=>j!==i)),c=D.d[a][b]+s.c;if(c<best.c)best={c,p:[[a,b],...s.p]}});return best};
  let Fx=F,M=null;
  if(F<0){let bc=INF;for(const k of ids){const m=appariement(impairs(k));const c=m.c+(degre(G,k)===1?0:.5);if(c<bc){bc=c;Fx=k;M=m}}}
  else M=appariement(impairs(F));
  const A=vivantes(G).map(e=>({...e}));
  for(const[a,b]of M.p){let u=a;let garde=0;while(u!==b&&garde++<50){const e=D.nx[u][b];if(!e)break;A.push({...e,dup:true});u=e.a===u?e.b:e.a}}
  const adj=new Map();A.forEach((e,k)=>{for(const u of e.a===e.b?[e.a]:[e.a,e.b]){if(!adj.has(u))adj.set(u,[]);adj.get(u).push(k)}});
  const oriente=st=>{const e=A[st.k];return e.a===e.b?(st.rev?[...e.P].reverse():e.P):(st.from===e.a?e.P:[...e.P].reverse())};
  const degM=new Map();A.forEach(e=>{degM.set(e.a,(degM.get(e.a)||0)+1);degM.set(e.b,(degM.get(e.b)||0)+1)});
  const cout=route=>{let c=0;const P=route.map(oriente),seq=[S,...route.map(s=>s.to)];
    for(let i=0;i<route.length;i++){let j=i+1;while(j<seq.length&&seq[j]!==seq[i])j++;if(j>=seq.length)continue;
      let a=0;for(let s=i;s<j;s++){const Q=P[s];for(let q=0;q<Q.length-1;q++)a+=Q[q][0]*Q[q+1][1]-Q[q+1][0]*Q[q][1]}
      a*=sens/2;if(a<-1)c-=a}
    for(let i=0;i<route.length;i++){if((degM.get(seq[i])||0)<3)continue;const Q=P[i],m=Math.min(Q.length-1,8),dx=Q[m][0]-Q[0][0],dy=Q[m][1]-Q[0][1],L=Math.hypot(dx,dy)||1;c+=8*(1+dy/L)}
    return c};
  const used=new Uint8Array(A.length),route=[];let best=null,bc=INF,cnt=0,pas=0;
  (function dfs(u,reste){if(cnt>=300||pas++>40000)return;
    if(!reste){if(u===Fx){cnt++;const c=cout(route);if(c<bc){bc=c;best=route.slice()}}return}
    for(const k of adj.get(u)||[]){if(used[k])continue;const e=A[k],v=e.a===u?e.b:e.a;
      for(const rev of e.a===e.b?[false,true]:[false]){used[k]=1;route.push({k,from:u,to:v,rev});dfs(v,reste-1);route.pop();used[k]=0;if(cnt>=300)return}}
  })(S,A.length);
  if(!best){ // secours : Hierholzer
    const us=new Uint8Array(A.length),pile=[{u:S,st:null}],out=[];
    while(pile.length){const top=pile[pile.length-1],k=(adj.get(top.u)||[]).find(k=>!us[k]);
      if(k===undefined){pile.pop();if(top.st)out.push(top.st)}else{us[k]=1;const e=A[k],v=e.a===top.u?e.b:e.a;pile.push({u:v,st:{k,from:top.u,to:v,rev:false}})}}
    best=out.reverse();
  }
  const pts=[];best.forEach(st=>{const P=oriente(st);pts.push(...(pts.length?P.slice(1):P))});
  if(!pts.length)pts.push([G.N[S].x,G.N[S].y]);
  return pts;
}
/* ---------- un morceau d'encre → ses traits ---------- */
function cadre(px){
  let x0=INF,y0=INF,x1=-1,y1=-1;for(const i of px){const x=i%W,y=(i-x)/W;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
  const ox=x0-2,oy=y0-2,w=x1-x0+5,h=y1-y0+5,m=new Uint8Array(w*h);for(const i of px){const x=i%W,y=(i-x)/W;m[(y-oy)*w+x-ox]=1}
  return{ox,oy,w,h,m,x0,y0,x1,y1};
}
// lisse un tracé (moyenne glissante) puis le rééchantillonne tous les ~1 px
function lisse(P){
  if(P.length<3)return P;const K=4,n=P.length,d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
  // les demi-tours (haut d'une dent, bout d'une branche) restent en place : on ne lisse pas par-dessus
  const pin=P.map((p,i)=>i>=3&&i<n-3&&d(P[i-3],P[i+3])<.5*(d(P[i-3],p)+d(p,P[i+3])));
  const lim=new Array(n).fill(K);let last=-INF;for(let i=0;i<n;i++){if(pin[i])last=i;lim[i]=Math.min(lim[i],i-last)}
  last=INF;for(let i=n-1;i>=0;i--){if(pin[i])last=i;lim[i]=Math.min(lim[i],last-i,i,n-1-i)}
  const Q=P.map((p,i)=>{const k=lim[i];if(k<1)return p;let sx=0,sy=0;for(let j=-k;j<=k;j++){sx+=P[i+j][0];sy+=P[i+j][1]}return[sx/(2*k+1),sy/(2*k+1)]});
  const R=[Q[0]];let acc=0;
  for(let i=1;i<Q.length;i++){const[ax,ay]=Q[i-1],[bx,by]=Q[i],L=Math.hypot(bx-ax,by-ay);let s=1-acc;while(s<=L){R.push([ax+(bx-ax)*s/L,ay+(by-ay)*s/L]);s+=1}acc=L-(s-1)}
  const z=Q[Q.length-1],y=R[R.length-1];if(Math.hypot(z[0]-y[0],z[1]-y[1])>.3)R.push(z);
  return R;
}
// o.point : un point (petit trait du haut-gauche vers le bas-droite)
// La tête de la waṣla (ٱ), montrée au calame par l'utilisateur (v90) : on part de la jonction (le bas gauche de la petite
// boucle), on monte et on va vers la droite par le dessus, on redescend à droite, on revient vers la gauche par le dessous,
// puis on file dans la queue jusqu'à sa pointe gauche. Le chemin trouvé partait de la pointe de la queue : on le refait.
// (boucle dans ce sens, y vers le bas : aire signée positive = le dessus vers la droite, le dessous vers la gauche)
function wasla(T){T.forEach((Q,q)=>{const m=Q.length;let bi=-1,bj=-1;
  for(let i=0;i<m;i++)for(let j=m-1;j>i+5;j--)if(Math.hypot(Q[i][0]-Q[j][0],Q[i][1]-Q[j][1])<=3){if(j-i>bj-bi){bi=i;bj=j}break}
  if(bi<0||bj<m-3)return;
  let L=Q.slice(bi,bj+1),a=0;for(let i=0;i<L.length;i++){const p=L[i],r=L[(i+1)%L.length];a+=p[0]*r[1]-r[0]*p[1]}
  if(a<0)L=L.reverse();
  T[q]=[...L,...Q.slice(0,bi+1).reverse()]})}
function traitsDe(px,o){
  const c=cadre(px),{ox,oy,w,h,m}=c;
  const aire=px.length,bw=c.x1-c.x0+1,bh=c.y1-c.y0+1;
  if(o.point&&bw<=BIG*.2&&bh<=BIG*.2&&aire>=.42*bw*bh){
    // en diagonale, par le centre du point
    let cx=0,cy=0;for(const i of px){cx+=i%W;cy+=(i-i%W)/W}cx/=aire;cy/=aire;
    let t0=INF,t1=-INF;for(const i of px){const x=i%W,y=(i-x)/W,t=(x-cx+y-cy)/Math.SQRT2;if(t<t0)t0=t;if(t>t1)t1=t}
    t0*=.75;t1*=.75;const L=Math.max(1,Math.round(t1-t0)),u=1/Math.SQRT2;
    return[[...Array(L+1)].map((_,s)=>{const t=t0+(t1-t0)*s/L;return[cx+t*u,cy+t*u]})];
  }
  const loc=p=>p&&Array.isArray(p)?[p[0]-ox,p[1]-oy]:p;
  const G=graphe(m,w,h);nettoie(G,m,[loc(o.entree),loc(o.sortie)].filter(Array.isArray),AIN.has(o.ch)&&!!o.entree);
  const T=planifie(G,{...o,entree:loc(o.entree),sortie:loc(o.sortie),voisin:o.voisin&&((x,y)=>o.voisin(x+ox,y+oy))});
  const R=T.map(P=>lisse(P.map(([x,y])=>[x+ox,y+oy])));if(T.pied)R.pied=T.pied.map(([x,y])=>[x+ox,y+oy]);descend(R,o);return R;
}
// surface d'un point (pour savoir combien de points sont collés dans un morceau)
let A1=0;
function aire1(){if(A1)return A1;toile("ب");const a=rend("ب"),b=rend("ٮ");let s=0;for(let i=0;i<a.length;i++)if(a[i]&&!b[i])s++;A1=s||BIG*BIG*.01;return A1}
// sépare un morceau en m points (k-moyennes)
function coupe(c,m){
  const P=c.map(i=>[i%W,(i-i%W)/W]),C=[P.reduce((a,b)=>b[1]<a[1]?b:a).slice()];
  while(C.length<m){let bp=P[0],bd=-1;for(const p of P){let d=INF;for(const q of C)d=Math.min(d,(p[0]-q[0])**2+(p[1]-q[1])**2);if(d>bd){bd=d;bp=p}}C.push(bp.slice())}
  const as=new Int8Array(P.length);
  for(let it=0;it<12;it++){
    P.forEach((p,j)=>{let b=0,bd=INF;C.forEach((q,k)=>{const d=(p[0]-q[0])**2+(p[1]-q[1])**2;if(d<bd){bd=d;b=k}});as[j]=b});
    C.forEach((q,k)=>{let sx=0,sy=0,nn=0;P.forEach((p,j)=>{if(as[j]===k){sx+=p[0];sy+=p[1];nn++}});if(nn){q[0]=sx/nn;q[1]=sy/nn}})}
  return C.map((_,k)=>c.filter((_,j)=>as[j]===k)).filter(x=>x.length);
}
/* ---------- les vraies lettres d'une ligature ---------- */
// Amiri empile parfois les lettres : dans عَلَيْكُمْ, le kāf est le grand « < » et le mīm la petite boucle et sa queue, dessous.
// Les rendus du début du mot (« عليك‍ ») ne le voient pas : le kāf y a sa forme seule, et ce qui change ensuite passe au mīm
// (ـكم ـكر ـكذ لمح سج…). Le navigateur, lui, sait quelle lettre peint chaque pixel : on écrit le mot dans une image SVG,
// chaque lettre (avec ses signes) d'une couleur franche, dans la même police, mise dans l'image (une image SVG ne voit pas
// les polices de la page). Une image se décode en asynchrone : TRM.prepare(mots) le fait d'avance ; sans elle, analyse garde
// les rendus du début du mot.
const VRAIS=new Map();   // texte du mot → {W, H, p : plages de pixels [début, longueur, lettre (1…)]}
let pFonte=null;
const fonte=()=>pFonte||(pFonte=(async()=>{
  const l=document.querySelector('link[href*="fonts.googleapis.com/css"]');
  const css=await(await fetch(l?l.href:"https://fonts.googleapis.com/css2?family=Amiri+Quran")).text();
  const b=[...css.matchAll(/@font-face\s*\{([^}]*)\}/g)].map(m=>m[1]).find(b=>/Amiri Quran/.test(b)&&/U\+0600/i.test(b));
  const u=b&&(b.match(/url\(["']?([^"')]+)/)||[])[1];if(!u)return null;
  const o=new Uint8Array(await(await fetch(u)).arrayBuffer());let s="";
  for(let i=0;i<o.length;i+=32768)s+=String.fromCharCode.apply(null,o.subarray(i,i+32768));
  return"data:font/woff2;base64,"+btoa(s)})().catch(()=>null).then(f=>{if(!f)pFonte=null;return f}));
// 8 couleurs franches (rouge, vert, bleu : tout ou rien) ; au-delà de 8 lettres, une 2e image donne le rang du groupe de 8
const COULS=[...Array(8)].map((_,c)=>"#"+(c&1?"f":"0")+(c&2?"f":"0")+(c&4?"f":"0"));
async function vraies(w,f){
  toile(w.b);const w0=W,h0=H,n=W*H,x0=X0,y0=Y0-g.measureText(w.b).alphabeticBaseline;
  const Bt=[...w.b],A=[...w.a],nL=A.length;let j0=0;const L=Bt.map(ch=>j0<nL&&ch===A[j0]?j0++:-1);
  const image=async q=>{let k=0;
    const s=`<svg xmlns="http://www.w3.org/2000/svg" width="${w0}" height="${h0}"><style>@font-face{font-family:Q;src:url(${f})}</style>`+
      `<text x="${x0}" y="${y0}" font-family="Q" font-size="${BIG}" direction="rtl">`+
      Bt.map((ch,i)=>{if(L[i]>=0)k=L[i];return`<tspan fill="${COULS[q(k)]}">${ch==="&"?"&amp;":ch==="<"?"&lt;":ch}</tspan>`}).join("")+"</text></svg>";
    const im=new Image();im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(s);await im.decode();
    const c=document.createElement("canvas");c.width=w0;c.height=h0;const x=c.getContext("2d",{willReadFrequently:true});x.drawImage(im,0,0);
    const d=x.getImageData(0,0,w0,h0).data,r=new Int8Array(n).fill(-1);
    // (seulement les couleurs franches : le bord commun de deux lettres, mêlé, n'est à personne)
    for(let i=0,j=0;i<n;i++,j+=4){if(d[j+3]<=100)continue;const R=d[j],G=d[j+1],B=d[j+2];
      if(R>64&&R<192||G>64&&G<192||B>64&&B<192)continue;r[i]=(R>127)+2*(G>127)+4*(B>127)}
    return r};
  const a=await image(k=>k%8),b=nL>8?await image(k=>k>>3):null,p=[];let cur=0,deb=0;
  for(let i=0;i<=n;i++){const v=i<n&&a[i]>=0&&(!b||b[i]>=0)?(b?b[i]*8:0)+a[i]+1:0;if(v!==cur){if(cur)p.push(deb,i-deb,cur);cur=v;deb=i}}
  return{W:w0,H:h0,p:Int32Array.from(p)}}
async function prepare(ws){
  const f=await fonte();if(!f)return;
  for(const w of ws)if(w&&!VRAIS.has(w.b)){try{VRAIS.set(w.b,await vraies(w,f))}catch(e){}}
  for(const k of VRAIS.keys()){if(VRAIS.size<=300)break;VRAIS.delete(k)}}
// La note d'un tracé, pour choisir entre les deux découpages (plus bas = mieux) : ce qu'interdit la règle du calame (une dent,
// une hampe ou un sīn qui commence en montant, un trait qui repasse sur lui-même) et ce qui trahit une lettre mal découpée
// (traits en trop, points qui manquent, lettre à boucle sans boucle).
const N_MONTE="بتثنيئٮںسشلكکاأإآٱدذرز",N_BOUCLE="فقڡٯوؤمصضطظهة",
  N_PTS={"ب":1,"ج":1,"خ":1,"ذ":1,"ز":1,"ض":1,"ظ":1,"غ":1,"ف":1,"ن":1,"ت":2,"ق":2,"ي":2,"ة":2,"ث":3,"ش":3};
const montee=P=>{let L=0,ymin=P[0][1];for(let i=1;i<P.length;i++){if(P[i][1]>ymin+3)break;if(P[i][1]<ymin)ymin=P[i][1];L+=Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])}return P[0][1]-ymin>4?L:0};
const repasse=P=>{const Q=[P[0]];for(const p of P){const q=Q[Q.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])>=2)Q.push(p)}let L=0;
  for(let i=8;i<Q.length;i++)for(let j=0;j<i-6;j++)if(Math.hypot(Q[i][0]-Q[j][0],Q[i][1]-Q[j][1])<2.2){L+=2;break}return L};
const boucle=P=>{const c=[0];for(let i=1;i<P.length;i++)c.push(c[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1]));
  for(let i=0;i<P.length;i++)for(let j=i+1;j<P.length;j++)if(c[j]-c[i]>=25&&Math.hypot(P[i][0]-P[j][0],P[i][1]-P[j][1])<7)return true;return false};
// (demi-tours : le trait monte dans une dent puis en redescend par le même chemin)
const piques=P=>{const Q=[P[0]];for(const p of P){const q=Q[Q.length-1];if(Math.hypot(p[0]-q[0],p[1]-q[1])>=2)Q.push(p)}let n=0;
  for(let i=3;i+3<Q.length;i++){const ax=Q[i][0]-Q[i-3][0],ay=Q[i][1]-Q[i-3][1],bx=Q[i+3][0]-Q[i][0],by=Q[i+3][1]-Q[i][1],la=Math.hypot(ax,ay),lb=Math.hypot(bx,by);
    if(la>=4&&lb>=4&&(ax*bx+ay*by)<-.85*la*lb){n++;i+=3}}return n};
function note(R){let s=0;const pts={};for(const e of R.els)if(e.type==="pts")pts[e.k]=(pts[e.k]||0)+1;
  for(const e of R.els){if(e.type!=="corps")continue;const T=e.traits;if(!T.length){s+=50;continue}
    for(const t of T){if(N_MONTE.includes(e.ch)){const m=montee(t);if(m>8)s+=m;s+=15*piques(t)}const r=repasse(t);if(r>10)s+=r}
    // (les dents se font chacune à part : plusieurs traits voulus pour س ش, comme pour ك ط ظ. Une dent seule — ب ت ن ي — se
    //  fait d'un trait, ou de deux en crochet (نحن, يهدي, كريم : les deux découpages ont alors le même compte) ; dans ـين, le
    //  1er découpage donne au yāʾ la corne du nūn, qu'il trace en 2e trait : l'autre découpage, qui la laisse au nūn, gagne)
    if(T.length>1&&!"كکطظسش".includes(e.ch)&&e.ch!=="لا"&&e.ch!=="لله")s+=30*(T.length-1);
    // (un lām sans sa hampe : dans وَعَلَّمَ, le 1er découpage donne la hampe au mīm de la ligature lām-mīm)
    // (de même un alif sans sa hampe : dans وَٱلسَّحَابِ et مَلْجَأَ, le 1er découpage donne la hampe de l'alif au ḥāʾ, au jīm)
    if(e.ch==="ل"||ALIF.has(e.ch)){let y0=INF,y1=-INF;for(const t of T)for(const p of t){if(p[1]<y0)y0=p[1];if(p[1]>y1)y1=p[1]}if(y1-y0<BIG*.35)s+=40}
    const np=N_PTS[e.ch];if(np&&(pts[e.k]||0)!==np)s+=40;
    if(N_BOUCLE.includes(e.ch)&&!T.some(boucle))s+=60}
  return s}
/* ---------- l'ordre montré au calame (bouton « Erreur » du site, page « Montrer au calame » du fichier des modèles) ----------
   Pour un mot (texte exact), et pour les mots aux mêmes lettres (autres signes) : ses éléments dans l'ordre de l'utilisateur.
   Un élément : n° de sa lettre (k) + c (corps), p (point, hamza) ou v + le signe. « |0~ » : ses traits dans cet ordre,
   ~ = parcouru dans l'autre sens. Seuls l'ordre et le sens changent, jamais la forme. */
const ORDRES={
  "يَـٰٓأَيُّهَا":"0c 0p 0p 0vَ 2c 1c|0~ 1vٓ|0~ 1vٰ 2p 2vَ 3c 4c 3p 3p 3vّ 3vُ 4vَ 5c"   // 109:1 (v92) : l'alif, puis la liaison vers le yāʾ ; la madda avant le petit alif ; ـيـهـ d'un trait, puis les points et signes du yāʾ (fatḥas : de haut-droite vers bas-gauche, v93)
};
// Ordre au trait près (v106) : tel que le fichier de correction le donne (« o » : n° du trait du moteur, ~ = à l'envers),
// pour le mot exact ou le même sans signes, si le moteur fait toujours ce nombre de traits. Les traits d'un même élément
// qui se suivent restent ensemble ; repris plus loin, l'élément est coupé en deux (sa 2e partie vient à son tour).
const ORDRES_T={
  "سُورَةُ":"0 1 3 2 4 5 6~ 7~ 8 9 10",          // 1:0, nom de la Fātiḥa (v106)
  "الفاتحة":"0 1 2 4~ 3 8 5 9 6 7 10 11"          // 1:0, nom de la Fātiḥa (v106)
};
const ORDA={},ORDTA={};for(const b in ORDRES)ORDA[b.replace(new RegExp(MQ.source,"g"),"")]=b;for(const b in ORDRES_T)ORDTA[b.replace(new RegExp(MQ.source,"g"),"")]=b;
function ordonneT(els,w){const b=ORDRES_T[w.b]?w.b:ORDTA[w.a];if(!b)return false;
  const F=[];els.forEach(el=>el.traits.forEach(P=>F.push([el,P])));
  const o=ORDRES_T[b].split(" ").map(x=>[parseInt(x),x.endsWith("~")]);
  if(o.length!==F.length||new Set(o.map(x=>x[0])).size!==F.length||o.some(([j])=>!(j>=0&&j<F.length)))return false;   // le moteur a changé : on laisse
  const out=[],vu=new Set();let cur=null;
  for(const[j,rv]of o){const[el,P]=F[j],Q=rv?[...P].reverse():P;
    if(cur&&cur.src===el){cur.traits.push(Q);if(rv)cur.montre=true;continue}
    cur=vu.has(el)?{...el,traits:[Q],montre:true,src:el}:Object.assign(el,{traits:[Q],src:el});if(rv)cur.montre=true;vu.add(el);out.push(cur)}
  out.forEach(e=>delete e.src);els.splice(0,els.length,...out);
  els.forEach((el,j)=>{if(el.type==="corps"&&els.slice(j+1).some(e=>e.type==="corps"&&e.k<el.k))el.montre=true});return true}
function ordonne(els,w){if(ordonneT(els,w))return;const b=ORDRES[w.b]?w.b:ORDA[w.a];if(!b)return;
  const cle=el=>el.k+(el.type==="voy"?"v"+el.ch:el.type[0]),libres=new Map();
  els.forEach(el=>{const k=cle(el);if(!libres.has(k))libres.set(k,[]);libres.get(k).push(el)});
  const pris=[];
  for(const x of ORDRES[b].split(" ")){const[c,t]=x.split("|"),q=libres.get(c);if(!q||!q.length)continue;const el=q.shift();pris.push(el);
    const ts=t?t.split(","):null;if(ts&&ts.length===el.traits.length)el.traits=ts.map(v=>{const P=el.traits[parseInt(v)];if(v.endsWith("~"))el.montre=true;return v.endsWith("~")?[...P].reverse():P})}
  const mis=new Set(pris);let i=0;for(let j=0;j<els.length;j++)if(mis.has(els[j]))els[j]=pris[i++];
  // (la légende de la page ne dit plus le chemin habituel pour un trait retourné, ni pour un corps tracé avant celui d'une lettre d'avant)
  els.forEach((el,j)=>{if(el.type==="corps"&&els.slice(j+1).some(e=>e.type==="corps"&&e.k<el.k))el.montre=true})}

/* ---------- analyse d'un mot ---------- */
// w : {b : texte complet, a : sans signes, c : sans points}
// renvoie les éléments (corps de chaque lettre, points, signes) avec leurs traits, le temps de chacun,
// et pour chaque couche une carte « à quel moment ce pixel est encré » (en ms depuis le début du mot)
function analyse(w,V){
  V=V||{};const vit=(V.vitesse||1.7)*BIG/1000; // px par ms
  const a1=aire1();
  toile(w.b);const n=W*H,A=[...w.a],nL=A.length;
  // chaque caractère du texte complet : le numéro de sa lettre, ou −1 pour un signe
  const Bt=[...w.b],Ct=[...w.c];let j0=0;const L=Bt.map(ch=>j0<nL&&ch===A[j0]?j0++:-1);
  // Un signe entre deux lettres change leur écart (ب + ٱ : la police les rapproche s'il n'y a rien entre eux).
  // Donc on n'enlève pas les signes : on les remplace par un signe du bas, puis par un signe du haut ;
  // ce qui reste dans les deux rendus est la lettre, à sa vraie place.
  // Mais un signe qui allonge le tatweel (ـٰ de ٱلْكَـٰفِرُونَ, ٱلرَّحْمَـٰنِ ; ـٔ) n'est remplacé que par un signe qui l'allonge autant
  // (ٔ ۧ ࣳ) : sinon les lettres d'après glissent, sortent du masque des lettres, et la plume les tracerait plus tard, comme des signes.
  const lg=t=>g.measureText(t).width,l0=lg(w.b),SUB=["ٖ","۫","ٔ","ۧ","ࣳ","ٕ","ٜ"],DEF=["ٖ","۫","ٖ"];
  const sauf=(i,s)=>Bt.map((c,j)=>j===i?s:c).join(""),CAND=[...SUB,"ٍ","ࣲ","ِ","َ","ّ","ْ","ٗ","ٰ","ۢ","ۨ","ࣰ","ࣱ","ُ"];
  // Un signe que rien ne remplace à la même largeur, sur un tatwīl ou un ى lié à la lettre d'après : la hamza de ٱلْـَٔاخِرَة
  // (lām, tatwīl, alif : Amiri en fait un lām-alif « لأ », la hamza dans le V, et la ligature tient à elle), l'alif suscrit de
  // ءَاتَىٰهُمُ (il allonge le ى). Remplacé, tout ce qui suit, lié, glisse d'un bloc ; et un remplaçant ٔ revient se loger dans
  // le V. Ce signe n'est donc jamais remplacé (garde) ; son encre, restée avec les lettres, est reprise plus bas.
  // KG : les lettres qui en portent un ; GL : les tatwīl de « لأ ».
  const garde=Bt.map((ch,i)=>{if(L[i]>=0)return false;let j=i-1;while(j>=0&&L[j]<0)j--;if(j<0)return false;const k=L[j];
    if(!"ـى".includes(A[k])||k+1>=nL||!JOIN.test(A[k+1]))return false;
    return["ٖ","۫",...CAND].every(s=>s===ch||Math.abs(lg(sauf(i,s))-l0)>.5)});
  const KG=new Set(),GL=new Set();garde.forEach((v,i)=>{if(!v)return;let j=i-1;while(L[j]<0)j--;const k=L[j];KG.add(k);
    if(A[k]==="ـ"&&k>0&&A[k-1]==="ل"&&"اأإآٱ".includes(A[k+1]))GL.add(k)});
  const alg=Bt.map((ch,i)=>{if(L[i]>=0||garde[i])return null;const ok=s=>Math.abs(lg(sauf(i,s))-l0)<=.5;
    if(ok("ٖ")&&ok("۫"))return null;const c=SUB.filter(s=>s!==ch&&ok(s));return c.length>=2?c:null});
  const nv0=alg.some(Boolean);
  // Une ligature empilée d'Amiri (بح, بج, بم…) se défait quand on remplace le signe de sa lettre par ٖ ou ۫ : la lettre d'après
  // change de forme, et son encre passerait pour celle du signe (le grand trait du ḥāʾ de سَبِّحِ donné à la kasra du bāʾ).
  // Alors on cherche des remplaçants qui gardent la ligature : ceux qui font perdre le moins d'encre au vrai mot.
  const MB0=rend(w.b),perd=t=>{const R=rend(t);let s=0;for(let i=0;i<n;i++)if(MB0[i]&&!R[i])s++;return s};
  const remp=Bt.map((ch,i)=>{if(L[i]>=0||alg[i]||garde[i])return null;if(DEF.slice(0,2).every(s=>Math.abs(lg(sauf(i,s))-l0)<=.5&&perd(sauf(i,s))<BIG*BIG*.05))return null;
    const c=CAND.filter(s=>s!==ch).map(s=>({s,p:perd(sauf(i,s))})).filter(o=>o.p>0&&o.p<BIG*BIG*.05&&Math.abs(lg(sauf(i,o.s))-l0)<=.5);
    c.sort((x,y)=>x.p-y.p);return c.length>=2?c.slice(0,3).map(o=>o.s):null});
  // Plusieurs signes sur une même lettre (ـَٔ de ٱلْـَٔاخِرَة, ـَّ de لَّمْ) : remplacés un à un, la largeur ne bouge pas (l'autre signe
  // garde le tatwīl long, la ligature lām-mīm) ; remplacés tous à la fois, si, et tout ce qui suit glisse. On cherche alors pour
  // cette lettre des jeux de remplaçants qui gardent la largeur ensemble (et l'encre du mot, comme plus haut) : un jeu par rendu.
  let jt=false;
  {const gr=[];Bt.forEach((c,i)=>{if(L[i]>=0)gr.push([]);else if(gr.length&&!garde[i])gr[gr.length-1].push(i)});
    const un=(v,i)=>alg[i]?alg[i][v%alg[i].length]:remp[i]?remp[i][v%remp[i].length]:DEF[v];
    for(const P of gr){if(P.length<2||P.length>3)continue;
      const avec=T=>Bt.map((c,j)=>{const q=P.indexOf(j);return q<0?c:T[q]}).join("");
      if([0,1,2].every(v=>Math.abs(lg(avec(P.map(i=>un(v,i))))-l0)<=.5))continue;
      let J=[[]];for(const i of P)J=J.flatMap(T=>SUB.filter(s=>s!==Bt[i]).map(s=>[...T,s]));
      J=J.filter(T=>Math.abs(lg(avec(T))-l0)<=.5);if(J.length<2)continue;
      J=J.map(T=>({T,p:perd(avec(T))})).sort((x,y)=>x.p-y.p).map(o=>o.T);
      // (trois jeux qui diffèrent à chaque place, si possible : aucun signe ne reste alors dans les trois rendus)
      const pris=[J[0]];for(const T of J)if(pris.length<3&&pris.every(U=>U.every((s,q)=>s!==T[q])))pris.push(T);
      for(const T of J)if(pris.length<3&&!pris.includes(T))pris.push(T);
      // (et, à chaque place, un signe du bas et un signe du haut : trois signes du bas, sous la queue droite du mīm de عِلْمٍۭ,
      //  couvraient tous un bout des barres de la kasra double, qui restait avec les lettres et faisait un 2e trait au mīm)
      const bas=s=>"ٖٕٜ".includes(s),varie=L=>P.every((_,q)=>L.some(T=>bas(T[q]))&&L.some(T=>!bas(T[q])));
      if(pris.length===3&&!varie(pris)){const T=J.find(T=>!pris.includes(T)&&varie([pris[0],pris[1],T]));if(T)pris[2]=T}
      P.forEach((i,q)=>{alg[i]=pris.map(T=>T[q]);remp[i]=null});jt=true}}
  const sb=(v,sp)=>Bt.map((ch,i)=>L[i]<0?(garde[i]?ch:alg[i]?alg[i][v%alg[i].length]:remp[i]?remp[i][v%remp[i].length]:DEF[v]):sp?Ct[L[i]]:ch).join("");
  const nv=nv0||jt||remp.some(Boolean)?3:2;   // (signes du haut : un 3e rendu, pour qu’aucun bout de signe ne reste dans les trois)
  // Un signe seul change parfois la largeur du mot, et aucun autre ne le remplace à la même largeur : la madda de ـآء (جَآءَ,
  // يَشَآءُ) et le petit wāw de دَاوُۥدَ écartent la lettre d'après. Dans les rendus où ce signe est remplacé (ou pas encore posé),
  // tout ce qui suit glisse : ces lettres sortiraient du masque des lettres et passeraient pour des signes. Chaque morceau d'encre
  // de ces rendus est donc recalé sur le vrai mot, du décalage que donnent les débuts du mot (grappe par grappe : une lettre et
  // ses signes), au dixième de pixel près. ref : le même texte avec les vrais signes.
  const grappes=t=>{const c=[];for(const ch of t){if(MQ.test(ch)&&c.length)c[c.length-1]+=ch;else c.push(ch)}return c};
  const DEB=new Map(),debuts=t=>{let d=DEB.get(t);if(d)return d;const G=grappes(t);
    d=G.map((_,j)=>lg(G.slice(0,j+1).join("")+(j+1<G.length&&DUAL.test(G[j][0])&&JOIN.test(G[j+1][0])?ZWJ:"")));DEB.set(t,d);return d};
  const b1=Bt.map((c,j)=>L[j]>=0?Ct[L[j]]:c).join("");   // (sans points, avec les vrais signes)
  const rendA=(t,ref)=>{const R=rend(t);if(Math.abs(lg(t)-lg(ref))<=.5)return R;
    const a=debuts(t),b=debuts(ref);if(a.length!==b.length)return R;
    const S=[...new Set(a.map((x,j)=>Math.round((x-b[j])*10)/10))].filter(s=>Math.abs(s)>.5);if(!S.length)return R;
    const out=new Uint8Array(n),RS=new Map();
    const sc=(P,dx)=>{let s=0;for(let q=0;q<P.length;q+=2){const i=P[q],x=i%W+dx;if(x>=0&&x<W&&MB0[i+dx])s++}return s};
    for(const P of morceaux(R)){let bs=sc(P,0),bv=0;
      for(const s of S){const v=sc(P,Math.round(s));if(v>bs+2&&v>bs*1.05){bs=v;bv=s}}
      if(!bv){for(const i of P)out[i]=1;continue}
      // (un morceau lié peut n'avoir glissé qu'en partie : لمص de الٓمٓصٓ, où seuls le mīm et le ṣād bougent ; décalé tout entier,
      //  le lām sortait du masque des lettres. Le morceau garde donc aussi sa place quand elle seule explique un bout de son encre
      //  (5 %) ; pas quand il a glissé tout entier, comme le dāl final de دَاوُۥدَ : à sa place, il couvrirait le petit wāw)
      const dx=Math.round(bv);let u=0;for(let q=0;q<P.length;q+=2){const i=P[q],x=i%W+dx;if(MB0[i]&&!(x>=0&&x<W&&MB0[i+dx]))u++}
      const un=u>=.05*P.length/2;if(un)for(const i of P)out[i]=1;
      // (le morceau est repris du rendu décalé au dixième de pixel, pas seulement déplacé : ses bords restent ceux du vrai mot)
      let M=RS.get(bv);if(!M){M=rend(t,bv);RS.set(bv,M)}
      for(const i of P){const x=i%W+dx,y=(i-i%W)/W;for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++)if(dans(xx,yy)&&M[yy*W+xx])out[yy*W+xx]=1}
      // (entre ses deux places, la liaison allongée par le signe — du lām au mīm de الٓمٓر — : sur chaque ligne, l'encre du vrai mot
      //  prise entre deux bouts couverts, pas plus longue que le décalage, est de la lettre)
      if(un){let x0=W,x1=0,y0=H,y1=0;for(const i of P){const x=i%W,y=(i-x)/W;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
        x0=Math.max(1,x0+Math.min(0,dx)-1);x1=Math.min(W-1,x1+Math.max(0,dx)+1);
        for(let y=y0;y<=y1;y++){let g=-1;for(let x=x0;x<=x1;x++){const i=y*W+x;if(!MB0[i]){g=-1;continue}
          if(out[i]){if(g>=0&&x-g<=Math.abs(dx)+3)for(let z=g;z<x;z++)out[y*W+z]=1;g=-1;continue}
          if(g<0&&out[i-1])g=x}}}}
    return out};
  const et=(...M)=>{const r=Uint8Array.from(M[0]);for(let i=0;i<n;i++)for(let q=1;q<M.length;q++)if(!M[q][i]){r[i]=0;break}return r};
  const rs=sp=>[...Array(nv)].map((_,v)=>rendA(sb(v,sp),sp?b1:w.b));
  // (posé partout à la fois, un remplaçant change parfois une lettre : avec ۫ sur le lām et le mīm de الٓمٓ, la police reprend le
  //  mīm ordinaire, queue à gauche, et la vraie queue sortirait du masque des lettres. Un 2e rendu qui perd un gros morceau que le
  //  1er garde — plus d'une fois et demie un point ; un signe remplacé n'en perd que 0,4 au plus — prend un autre signe du haut)
  const V0=rs(0),gros=(Ra,Rb)=>{const X=new Uint8Array(n);for(let i=0;i<n;i++)if(MB0[i]&&Ra[i]&&!Rb[i])X[i]=1;return morceaux(X).some(c=>c.length>=1.5*a1)};
  if(V0.length>1&&gros(V0[0],V0[1]))for(const s of["ۧ","ٔ","ࣳ"]){const d=DEF[1];DEF[1]=s;const R1=rendA(sb(1,0),w.b);if(!gros(V0[0],R1)){V0[1]=R1;break}DEF[1]=d}
  const MB=MB0,MA=et(MB,...V0);let MC=et(...rs(1));
  // (ces signes du haut se recouvrent un peu : le bout commun reste dans tous les rendus. Le signe est un petit morceau à lui seul,
  //  qui perd de l'encre quand on le remplace : ce morceau entier est le signe ; de même dans le rendu sans points)
  if(nv===3){const sa=(sp,v)=>Bt.map((c,j)=>L[j]<0?((alg[j]||remp[j])&&v?(alg[j]||remp[j])[0]:c):sp?Ct[L[j]]:c).join("");
    const D0=rend(sa(1,0));for(let i=0;i<n;i++)if(!D0[i])MC[i]=0;   // (sans points aussi : seulement là où il y a de l'encre)
    // (sans points, le mot n'a pas toujours la même largeur — أ y devient ا : فَأُو۟لَـٰٓئِكَ a 41 px de moins — : ses morceaux ne
    //  tombent plus sur le vrai mot, et un signe de ce rendu effaçait un fil du lām, tracé ensuite comme 2e trait de la 1re
    //  fatha. Ce rendu ne touche alors pas aux lettres)
    const dec=Math.abs(lg(b1)-l0)>.5;
    // (un gros bout qui reste dans tous les rendus n'est pas le bout commun de signes remplacés — quelques dizaines de pixels — :
    //  c'est une lettre collée au signe. La hamza de أ touche la fatha du mīm dans فَمَأْوَىٰهُمُ : elle reste avec les lettres)
    const K=new Uint8Array(n);
    for(const sp of[0,1]){const Ra=rendA(sa(sp,1),sp?b1:w.b);
      morceaux(sp?D0:MB).forEach(c=>{if(c.length>=6*a1||!c.some(i=>!Ra[i]))return;let G=null;
        if(!sp){let m=0;c.forEach(i=>{if(MA[i]&&Ra[i]){K[i]=1;m++}});
          if(m>=1.5*a1){G=new Set();morceaux(K).forEach(q=>{if(q.length>=1.5*a1)q.forEach(i=>G.add(i))})}c.forEach(i=>K[i]=0)}
        c.forEach(i=>{if(G&&G.has(i))return;if(!sp||!dec)MA[i]=0;MC[i]=0})})}}
  // (un tout petit bout de signe que les deux remplaçants recouvrent — la pointe de la madda de ـهِۦٓ, sous ۫ — restait avec les
  //  lettres et passait pour un point du ئ de وَلِقَآئِهِۦٓ : dans un petit morceau d'encre qui a du signe, un bout de « lettre »
  //  plus petit qu'un demi-point est du signe)
  {const S=new Uint8Array(n);let any=false;
    morceaux(MB).forEach(c=>{if(c.length>=6*a1||!c.some(i=>!MA[i]))return;c.forEach(i=>{if(MA[i]){S[i]=1;any=true}})});
    if(any)morceaux(S).forEach(q=>{if(q.length<.5*a1)q.forEach(i=>{MA[i]=0;MC[i]=0})})}
  // 1. lettres : rendus successifs du début du mot (avec leurs signes) ; ce qui apparaît à l'étape k est la lettre k
  const fin=k=>{let i=Bt.length;for(let q=0;q<Bt.length;q++)if(L[q]===k+1){i=q;break}return i};
  // La police accroche les lettres liées l'une à l'autre (attache cursive) : quand une lettre s'ajoute, celles d'avant
  // bougent ensemble (خير : le خ est plus bas que dans خي ; لى, بى : le cou du yāʾ passe sous la lettre d'avant, poussée
  // à gauche). Chaque rendu partiel est donc d'abord recalé sur le mot entier : le décalage qui couvre le plus d'encre du vrai mot.
  // couvre : combien de points (un sur pas) tombent sur l'encre du vrai mot (hors encre des autres morceaux : qui ≠ id)
  const couvre=(P,dx,dy,pas,qui,id)=>{let s=0;for(let j=0;j<P.length;j+=pas){const i=P[j],x=i%W+dx,y=(i-i%W)/W+dy;if(x<0||y<0||x>=W||y>=H)continue;const q=y*W+x;if(MB[q]&&(!qui||!qui[q]||qui[q]===id))s++}return s};
  const decale=(P,RX,qui,id)=>{const sc=(dx,dy,pas)=>couvre(P,dx,dy,pas,qui,id);
    // d'abord en gros (un point sur 4, tous les 4 px) ; un grand décalage de côté doit vraiment couvrir mieux qu'un petit
    const R=Math.round(BIG*.3),s0=sc(0,0,4),pres={s:-1,dx:0,dy:0},loin={s:-1,dx:0,dy:0};
    for(let dy=-R;dy<=R;dy+=4)for(let dx=-RX;dx<=RX;dx+=4){const s=sc(dx,dy,4),o=Math.abs(dx)<=12?pres:loin;
      if(s>o.s||s===o.s&&Math.abs(dx)+Math.abs(dy)<Math.abs(o.dx)+Math.abs(o.dy)){o.s=s;o.dx=dx;o.dy=dy}}
    // (et il doit couvrir presque toute la lettre : dans les ligatures بج بم, la lettre change de forme et rien ne colle vraiment)
    let o=loin.s>pres.s*1.08&&loin.s>=.7*Math.ceil(P.length/4)?loin:pres;if(o.s<=s0*1.02)o={dx:0,dy:0};
    // puis au pixel près autour
    let bx=o.dx,by=o.dy,bs=sc(bx,by,1);const cx=bx,cy=by;
    for(let dy=cy-3;dy<=cy+3;dy++)for(let dx=cx-3;dx<=cx+3;dx++){const s=sc(dx,dy,1);if(s>bs||s===bs&&Math.abs(dx)+Math.abs(dy)<Math.abs(bx)+Math.abs(by)){bs=s;bx=dx;by=dy}}
    return[bx,by]};
  const cale=m=>{const P=[];for(let i=0;i<n;i+=2)if(m[i])P.push(i);if(!P.length)return m;
    const cs=morceaux(m),B=cs.map(c=>{let x0=INF,x1=-1,y0=INF,y1=-1,sx=0,sy=0;for(const i of c){const x=i%W,y=(i-x)/W;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}return{x0,x1,y0,y1,cx:sx/c.length,cy:sy/c.length}});
    const gros=cs.map((c,j)=>c.length>=3*a1&&Math.max(B[j].x1-B[j].x0,B[j].y1-B[j].y0)>=BIG*.3),haut=j=>gros[j]&&B[j].y1-B[j].y0>=BIG*.5;
    let[gx,gy]=decale(P,Math.round(BIG*.2));
    // s'il y a une hampe et que, ainsi calé, le rendu manque plus de la moitié de l'encre, on cherche aussi plus loin de côté :
    // dans لحم, le lām se pose sur la tête du ḥāʾ, bien plus à gauche (une hampe ne trouve pas n'importe où de l'encre qui lui
    // ressemble, une petite forme si). Là, on cale sur les gros morceaux seulement : la police replace les signes à sa façon,
    // la fatha de لَحْمَ ne suit pas le lām.
    if(cs.some((c,j)=>haut(j))){const Pg=[];cs.forEach((c,j)=>{if(gros[j])for(let q=0;q<c.length;q+=2)Pg.push(c[q])});
      if(couvre(Pg,gx,gy,1)<.5*Pg.length){const[hx,hy]=decale(Pg,Math.round(BIG*.3));if(Math.abs(hx-gx)>12){gx=hx;gy=hy}}}
    // Un morceau séparé (non lié) peut bouger seul : dans الح, l'alif reste, mais le lām se pose loin à gauche, sur la tête
    // du ḥāʾ. Seulement pour un morceau haut (lām, kāf…) : une petite forme, la dent du ب, trouverait toujours ailleurs
    // une tache d'encre où se loger. Il ne se cale pas sur l'encre d'un autre morceau (le lām irait se poser sur l'alif).
    // Les petits morceaux (points, signes) suivent le gros morceau le plus proche.
    const d=cs.map(()=>[gx,gy]);let seul=false;
    if(gros.filter(Boolean).length>=2){const qui=new Int16Array(n);cs.forEach((c,j)=>{if(gros[j])for(const i of c)qui[i]=j+1});
      cs.forEach((c,j)=>{if(!haut(j))return;const Q=[];for(let q=0;q<c.length;q+=2)Q.push(c[q]);
        // (seulement si, sans lui, le morceau manque plus de la moitié de son encre ; et seulement un glissement de côté :
        //  une hampe qui glisse sur elle-même de haut en bas ne prouve rien)
        const s0=couvre(Q,gx,gy,1,qui,j+1);if(s0>=.5*Q.length)return;
        const[cx,cy]=decale(Q,Math.round(BIG*.3),qui,j+1);if(Math.abs(cx-gx)<=12)return;
        const s1=couvre(Q,cx,cy,1,qui,j+1);if(s1>=.7*Q.length&&s1>1.08*s0){d[j]=[cx,cy];seul=true}});
      if(seul)cs.forEach((c,j)=>{if(gros[j])return;let q0=-1,bd=INF;
        B.forEach((b,q)=>{if(!gros[q])return;const ex=Math.max(b.x0-B[j].cx,0,B[j].cx-b.x1),ey=Math.max(b.y0-B[j].cy,0,B[j].cy-b.y1);if(ex*ex+ey*ey<bd){bd=ex*ex+ey*ey;q0=q}});
        if(q0>=0)d[j]=d[q0]})}
    if(!seul&&!gx&&!gy)return m;
    const r=new Uint8Array(n);cs.forEach((c,j)=>{const[bx,by]=d[j];for(const i of c){const x=i%W+bx,y=(i-i%W)/W+by;if(x>=0&&y>=0&&x<W&&y<H)r[y*W+x]=1}});return r};
  const lab0=new Int16Array(n);let prev=new Uint8Array(n);
  for(let k=0;k<nL;k++){const lie=k<nL-1&&DUAL.test(A[k])&&JOIN.test(A[k+1]),m=cale(rend(Bt.slice(0,fin(k)).join("")+(lie?ZWJ:"")));
    for(let i=0;i<n;i++)if(m[i]&&!prev[i])lab0[i]=k+1;prev=m}
  // Un signe gardé (KG) est resté dans tous les rendus, donc avec les lettres. L'image des vraies lettres le peint de la couleur
  // de sa lettre : c'est un petit morceau de cette couleur, à part, qui ne touche aucune autre lettre (l'alif suscrit au-dessus
  // du ى) ; dans « لأ », le tatwīl n'a pas d'autre encre que sa hamza. On le rend aux signes, avec son bord (mêlé au blanc : à
  // personne). Sans l'image : les petits morceaux que les rendus du début du mot donnent à cette lettre ou à la suivante.
  // (HZG garde, pixel par pixel, la lettre (k+1) dont le signe gardé a été découpé : ce signe reprend cette encre plus bas)
  let HZG=null;if(KG.size){const vt=VRAIS.get(w.b),hz=HZG=new Int16Array(n);
    if(vt&&vt.W===W&&vt.H===H){const lv=new Int16Array(n),p=vt.p;for(let r=0;r<p.length;r+=3)lv.fill(p[r+2],p[r],p[r]+p[r+1]);
      for(const k of KG){const S=new Uint8Array(n);for(let i=0;i<n;i++)if(MA[i]&&lv[i]===k+1)S[i]=1;
        morceaux(S).forEach(c=>{if(!GL.has(k)&&(c.length>=4*a1||c.some(i=>{const x=i%W,y=(i-x)/W;
          return N8.some(([dx,dy])=>{const X=x+dx,Y=y+dy;if(!dans(X,Y))return false;const l=lv[Y*W+X];return MA[Y*W+X]&&l>0&&l!==k+1})})))return;
          c.forEach(i=>hz[i]=k+1)})}
      for(let r=0;r<2;r++){const plus=[];for(let i=0;i<n;i++){if(!hz[i])continue;const x=i%W,y=(i-x)/W;
        for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const q=Y*W+X;if(MA[q]&&!hz[q]&&!lv[q])plus.push(q,hz[i])}}
        for(let j=0;j<plus.length;j+=2)hz[plus[j]]=plus[j+1]}}
    else{const C0=[...w.c];   // (la lettre suivante : seulement si elle n'a pas de points, qui seraient ces petits morceaux)
      morceaux(MA).forEach(c=>{if(c.length>=4*a1)return;const t=new Map();c.forEach(i=>{const l=lab0[i];if(l)t.set(l,(t.get(l)||0)+1)});
        let b=0,k=-1;t.forEach((v,l)=>{if(v>b){b=v;k=l-1}});if(KG.has(k)||KG.has(k-1)&&A[k]===C0[k]){const kk=KG.has(k)?k:k-1;c.forEach(i=>hz[i]=kk+1)}})}
    for(let i=0;i<n;i++)if(hz[i]){MA[i]=0;MC[i]=0}}
  // ئِ : avec une kasra, Amiri met la hamza du ئ sous la dent (أُو۟لَـٰٓئِكَ, سُئِلَ) ; tout autre signe la renvoie au-dessus. Elle
  // sortait donc du masque des lettres avec la kasra, et la plume la traçait en disant « kasra ». Kasra changée en ٍ : la hamza
  // reste dessous ; en ٖ : elle remonte, et sa forme, au-dessus, sert de modèle. Là où ce modèle colle le mieux à l'encre qui ne
  // reste que dans le 1er rendu (la hamza et un bout de kasra, souvent collés), c'est la hamza : rendue à sa lettre, comme un point.
  // (souvent, la hamza du dessous est déjà parmi les lettres — les rendus du début du mot la donnent au ئ — : seule sa queue,
  //  un petit morceau qui ne reste que dans le 1er rendu, en sort, et la plume la traçait en 2e trait de la kasra (خَزَآئِنُ,
  //  أَئِنَّكُمْ). Un tel morceau, collé à cette hamza, va avec elle. (La hamza : un gros morceau d'encre sans lettre, sous la
  //  dent du ئ ; les rendus du début du mot en donnent parfois une partie à une autre lettre — ـئِبِين)
  const queue=(k,D)=>{let x0=W,x1=-1,sy=0,m=0;for(let i=0;i<n;i++)if(MC[i]&&lab0[i]===k+1){const x=i%W;if(x<x0)x0=x;if(x>x1)x1=x;sy+=(i-x)/W;m++}
    if(!m)return;const yc=sy/m,mg=BIG*.05,Lh=new Uint8Array(n);let j=0;
    {const P=new Uint8Array(n);for(let i=0;i<n;i++)if(MA[i]&&!MC[i])P[i]=1;
      morceaux(P).forEach(c=>{if(c.length<1.5*a1)return;let sx=0,sy2=0;for(const i of c){const x=i%W;sx+=x;sy2+=(i-x)/W}
        const cx=sx/c.length,cy=sy2/c.length;if(cx<x0-mg||cx>x1+mg||cy<yc)return;j++;c.forEach(i=>Lh[i]=1)})}
    if(!j)return;const R=new Uint8Array(n);for(let i=0;i<n;i++)if(MB[i]&&!MA[i])R[i]=1;
    morceaux(R).forEach(c=>{if(c.length>=.8*a1||c.filter(i=>D[i]).length<.8*c.length)return;
      if(c.some(i=>{const x=i%W,y=(i-x)/W;return N8.some(([dx,dy])=>dans(x+dx,y+dy)&&Lh[(y+dy)*W+x+dx])}))c.forEach(i=>{MA[i]=1;MC[i]=0})})};
  for(let k=0;k<nL;k++){if(A[k]!=="ئ")continue;let q=Bt.findIndex((c,i)=>L[i]===k)+1,ik=-1;
    for(;q<Bt.length&&L[q]<0;q++)if("ٍِ".includes(Bt[q]))ik=q;if(ik<0)continue;
    // (et en ۫ : le ٖ, dessous, cache un bout de la hamza)
    const R2=rend(sauf(ik,Bt[ik]==="ِ"?"ٍ":"ِ")),R1=rend(sauf(ik,"ٖ")),R3=rend(sauf(ik,"۫")),D=new Uint8Array(n),U=new Uint8Array(n);let nd=0;
    for(let i=0;i<n;i++){if(MB[i]&&!MA[i]&&R2[i]&&!(R1[i]&&R3[i])){D[i]=1;nd++}if(R1[i]&&!MB[i])U[i]=1}
    if(nd<a1){queue(k,D);continue}
    // (le modèle : le plus gros morceau nouveau du rendu ٖ au-dessus de la ligne ; ٖ, lui, est dessous. Sur un ى final, la
    //  hamza du dessus touche presque la ligne : شَـٰطِئِ)
    const yl=Y0;let T=null;for(const c of morceaux(U)){let sy=0;for(const i of c)sy+=(i-i%W)/W;if(sy/c.length<yl&&(!T||c.length>T.length))T=c}
    if(!T||T.length<a1*.5){queue(k,D);continue}
    const sc=(dx,dy,p)=>{let s=0;for(let j=0;j<T.length;j+=p){const i=T[j],x=i%W+dx,y=(i-i%W)/W+dy;if(dans(x,y)&&D[y*W+x])s++}return s};
    let bs=0,bx=0,by=0;for(let dy=0;dy<H;dy+=3)for(let dx=-24;dx<=24;dx+=3){const s=sc(dx,dy,3);if(s>bs){bs=s;bx=dx;by=dy}}
    const cx=bx,cy=by;bs=0;for(let dy=cy-3;dy<=cy+3;dy++)for(let dx=cx-3;dx<=cx+3;dx++){const s=sc(dx,dy,1);if(s>bs){bs=s;bx=dx;by=dy}}
    // (ـئِ final, après une lettre qui ne lie pas — تِلْقَآئِ, شَـٰطِئِ — : la hamza du dessous est loin de l'aplomb de celle
    //  du dessus, 70 px à droite. On pose alors le modèle sur chaque morceau de même taille, centre sur centre)
    if(bs<T.length*.6){let tx=0,ty=0;for(const i of T){tx+=i%W;ty+=(i-i%W)/W}tx/=T.length;ty/=T.length;
      for(const c of morceaux(D)){if(c.length<T.length*.6||c.length>T.length*1.6)continue;let cx=0,cy=0;for(const i of c){cx+=i%W;cy+=(i-i%W)/W}
        const ox=Math.round(cx/c.length-tx),oy=Math.round(cy/c.length-ty);
        for(let dy=oy-6;dy<=oy+6;dy++)for(let dx=ox-6;dx<=ox+6;dx++){const s=sc(dx,dy,1);if(s>bs){bs=s;bx=dx;by=dy}}}}
    if(bs<T.length*.6){queue(k,D);continue}
    const hz=new Uint8Array(n);for(const i of T){const x=i%W+bx,y=(i-i%W)/W+by;for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++)if(dans(xx,yy)&&D[yy*W+xx])hz[yy*W+xx]=1}
    // (la hamza du dessous n'a pas tout à fait la forme de celle du dessus : les petits restes qui la touchent sont à elle)
    const Rq=new Uint8Array(n);for(let i=0;i<n;i++)if(D[i]&&!hz[i])Rq[i]=1;
    morceaux(Rq).forEach(c=>{if(c.length<a1*.4&&c.some(i=>{const x=i%W,y=(i-x)/W;return N8.some(([dx,dy])=>dans(x+dx,y+dy)&&hz[(y+dy)*W+x+dx])}))c.forEach(i=>hz[i]=1)});
    for(let i=0;i<n;i++)if(hz[i]){MA[i]=1;MC[i]=0}}
  // Les vraies lettres (TRM.prepare) donnent un 2e découpage, si leur image tombe bien sur l'encre et ne laisse aucune lettre
  // sans encre (sauf l'alif du lām-alif et la fin d'Allah, peints avec le premier lām : on les fond plus bas). Inutile s'il
  // ressemble au premier. Aucun des deux n'a toujours raison : la police dessine parfois la 1re dent du sīn avec le bāʾ (بسم),
  // et les rendus du début du mot échangent les lettres empilées (ـكم, مح, فح, سج, حم, تر, غير…).
  // (LV : la lettre de chaque pixel dans cette image, gardée si l'image tombe bien sur l'encre, même quand son découpage ressemble
  //  au premier : elle sert aussi à rendre les points à leur lettre)
  let lt=null,LV=null;const vt=VRAIS.get(w.b);
  if(vt&&vt.W===W&&vt.H===H){LV=lt=new Int16Array(n);const p=vt.p;for(let r=0;r<p.length;r+=3)lt.fill(p[r+2],p[r],p[r]+p[r+1]);
    let tot=0,sans=0;const cT=new Int32Array(nL+2),cP=new Int32Array(nL+2),cD=new Int32Array(nL+2);
    for(let i=0;i<n;i++)if(MA[i]){tot++;if(!lt[i])sans++;cT[lt[i]]++;cP[lab0[i]]++;if(lab0[i]===lt[i])cD[lt[i]]++}
    const fondu=k=>k>0&&A[k-1]==="ل"&&"اأإآٱل".includes(A[k])||k>1&&A[k]==="ه"&&A[k-1]==="ل"&&A[k-2]==="ل"||GL.has(k)||GL.has(k-1);
    let ok=sans<=tot*.08,pareil=true;
    for(let k=1;k<=nL&&ok;k++){const m=Math.max(cP[k],cT[k]);if(cP[k]>=2*a1&&cT[k]<cP[k]*.1&&!fondu(k-1))ok=false;if(m>=2*a1&&cD[k]<.85*m)pareil=false}
    if(!ok)LV=null;if(!ok||pareil)lt=null}
  // La suite se fait avec chaque découpage ; on garde le tracé le mieux noté (note) et, à égalité, le premier.
  let SIG=null;const MC0=MC,suite=(lab0,MC)=>{
  // sans ses points, la police change parfois la forme ou la largeur des lettres (ٱ ou أ après une lettre liée, ين, تت…) :
  // le rendu sans points ne tombe plus sur le vrai. Alors les points (et hamza, tête de la waṣla) sont pris dans le vrai rendu :
  // les petits morceaux séparés d'une lettre qui en a.
  const Cc=[...w.c],aPts=k=>k>=0&&A[k]!==Cc[k];
  let nc=0,hors=0;for(let i=0;i<n;i++)if(MC[i]){nc++;if(!MA[i])hors++}
  if(hors>nc*.01){MC=Uint8Array.from(MA);const M=morceaux(MA),corps=new Map();
    const chef=c=>{const t=new Map();c.forEach(i=>{const l=lab0[i];if(l)t.set(l,(t.get(l)||0)+1)});let b=0,k=-1;t.forEach((v,l)=>{if(v>b){b=v;k=l-1}});return{k,t}};
    // le corps d'une lettre : le morceau où elle a le plus de pixels, en préférant un gros morceau (sinon son point passerait pour son corps)
    const F=M.map(chef);F.forEach(({t},j)=>t.forEach((v,l)=>{const g=M[j].length>5*a1,c=corps.get(l);if(!c||g>c.g||g===c.g&&v>c.v)corps.set(l,{v,j,g})}));
    // (un petit morceau peut apparaître avec la lettre d'après : les points de ي avant ا ; seul le trait du haut de ك est un vrai morceau du corps)
    M.forEach((c,j)=>{const k=F[j].k;if(k<0||c.length>5*a1||corps.get(k+1).j===j||!aPts(k)&&"كگ".includes(A[k]))return;c.forEach(i=>MC[i]=0)})}
  // (des points collés à une autre lettre — ceux du yāʾ de ـرين touchent la queue du rāʾ — font un seul morceau d'encre avec
  //  elle et restaient dans les corps. L'image des vraies lettres les peint de la couleur de leur lettre : un petit morceau
  //  ramassé de cette couleur, à part du corps, du côté de ses points et collé à une autre lettre, est fait de points)
  {const vt=VRAIS.get(w.b);if(vt&&vt.W===W&&vt.H===H){const lv=new Int16Array(n),p=vt.p;for(let r=0;r<p.length;r+=3)lv.fill(p[r+2],p[r],p[r]+p[r+1]);
    const ra=Math.sqrt(a1);let cp=false;
    const bx=c=>{let sy=0,x0=W,x1=0,y0=H,y1=0;for(const i of c){const x=i%W,y=(i-x)/W;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
      return{px:c,cy:sy/c.length,x0,x1,h:y1-y0+1}};
    for(let k=0;k<nL;k++){if(!aPts(k)||AHZ.has(A[k])||A[k]==="ٱ")continue;
      const S=new Uint8Array(n);let any=false;for(let i=0;i<n;i++)if(MC[i]&&lv[i]===k+1){S[i]=1;any=true}if(!any)continue;
      const cs=morceaux(S).map(bx).sort((a,b)=>b.px.length-a.px.length),cy=cs[0].cy;
      for(const c of cs.slice(1)){const L=c.px.length;if(L<.4*a1||L>3.5*a1||c.x1-c.x0>3.2*ra||c.h>2.6*ra)continue;
        if(PDESSOUS.includes(A[k])?c.cy<=cy:PDESSUS.includes(A[k])?c.cy>=cy:false)continue;
        if(!c.px.some(i=>{const x=i%W,y=(i-x)/W;return N8.some(([dx,dy])=>{const X=x+dx,Y=y+dy;if(!dans(X,Y))return false;const q=Y*W+X;return MA[q]&&lv[q]>0&&lv[q]!==k+1})}))continue;
        if(!cp){MC=Uint8Array.from(MC);cp=true}c.px.forEach(i=>MC[i]=0)}}}}
  const MD=new Uint8Array(n),MV=new Uint8Array(n);for(let i=0;i<n;i++){if(MA[i]&&!MC[i])MD[i]=1;if(MB[i]&&!MA[i])MV[i]=1}
  // (un « point » haut comme une hampe n'en est pas un : sans points, le ى de بِأَعْدَآئِكُمْ change la largeur, l'alif de آ
  //  sortait du rendu sans points et passait pour un point du ئ)
  morceaux(MD).forEach(c=>{let y0=H,y1=0;for(const i of c){const y=(i-i%W)/W;if(y<y0)y0=y;if(y>y1)y1=y}
    if(y1-y0>=BIG*.4)c.forEach(i=>{MD[i]=0;MC[i]=1})});
  const ote=(m,min)=>morceaux(m).forEach(c=>{if(c.length<min)c.forEach(i=>m[i]=0)});
  ote(MD,BIG*BIG*.0012);ote(MV,BIG*BIG*.0008);
  const labC=new Int16Array(n),labP=new Int16Array(n);
  for(let i=0;i<n;i++){if(MC[i])labC[i]=lab0[i];else if(MD[i])labP[i]=lab0[i]}
  propage(labC,MC);
  // lām-alif : les deux lettres forment un seul dessin (ligature)
  const lig=new Set(),LIG=new Map(),fond=(k,j)=>{lig.add(j);for(let i=0;i<n;i++)if(labC[i]===j+1)labC[i]=k+1};
  for(let k=0;k<nL-1;k++)if(A[k]==="ل"&&"اأإآٱ".includes(A[k+1])){fond(k,k+1);LIG.set(k,"لا")}
  // (« لأ » de ٱلْـَٔاخِرَة : le tatwīl, sans encre, et l'alif vont avec le lām ; la hamza reste un signe, du tatwīl)
    else if(A[k]==="ل"&&GL.has(k+1)){fond(k,k+1);fond(k,k+2);LIG.set(k,"لا");k++}
  // Allah (ٱللّٰه, لله) : lām + lām + hāʾ en un seul dessin
    else if(A[k]==="ل"&&A[k+1]==="ل"&&A[k+2]==="ه"&&k+3===nL&&(k===0||"اٱ".includes(A[k-1]))){fond(k,k+1);fond(k,k+2);LIG.set(k,"لله");k+=2}
  // quand une lettre s'ajoute, la police redessine parfois un peu les lettres d'avant (pointe du lām, base de بسم…) :
  // ces bouts, détachés du corps de la lettre ajoutée, vont à la lettre qu'ils touchent (sinon : un trait en trop, ailleurs)
  for(let tour=0,chg=true;chg&&tour<4;tour++){chg=false;
    for(let v=1;v<=nL;v++){const sub=new Uint8Array(n);let any=false;for(let i=0;i<n;i++)if(labC[i]===v){sub[i]=1;any=true}if(!any)continue;
      const cs=morceaux(sub).sort((a,b)=>b.length-a.length);
      for(const c of cs.slice(1)){const vo=new Map();
        for(const i of c){const x=i%W,y=(i-x)/W;for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const l=labC[Y*W+X];if(l&&l!==v)vo.set(l,(vo.get(l)||0)+1)}}
        let b=0,l2=0;vo.forEach((k,l)=>{if(k>b){b=k;l2=l}});if(l2){c.forEach(i=>labC[i]=l2);chg=true}}}}
  // Le trait de liaison appartient à la lettre d'avant : la plume finit la lettre en filant jusqu'au début de la suivante,
  // puis pose les points et les voyelles de cette lettre, et seulement ensuite commence la suivante. Or la police dessine
  // souvent ce trait avec la lettre d'après (ligatures empilées : le long trait qui va du bāʾ à la tête du ḥāʾ dans سَبِّحِ).
  // On rend donc à la lettre k le bout de la lettre k+1 qui va du point d'attache jusqu'à sa première jonction
  // (la tête de ح, la dent de ب, la boucle de م…). Une lettre sans jonction (ـا ـد ـر ـن…) garde tout son trait.
  // (longueur du squelette du gros morceau d'une lettre)
  const longSquel=v=>{const s=new Uint8Array(n);let any=false;for(let i=0;i<n;i++)if(labC[i]===v){s[i]=1;any=true}if(!any)return 0;
    const c=cadre(morceaux(s).sort((a,b)=>b.length-a.length)[0]),G=graphe(c.m,c.w,c.h);nettoie(G,c.m,[]);return vivantes(G).reduce((t,e)=>t+e.len,0)};
  const rendu=new Set();   // lettres (0-indexées) dont le trait de liaison est passé à la lettre d'avant
  // (la ligne d'attache des lettres : le milieu du trait d'allongement ـ)
  let ligne=Y0;{const m=rend("ـ");let s=0,q=0;for(let i=0;i<n;i++)if(m[i]){s+=(i-i%W)/W;q++}if(q)ligne=s/q}
  // (de la fin du mot vers le début : quand on cherche la première jonction d'une lettre, elle a déjà reçu le trait qui la
  //  lie à la suivante — dans عَلَق, la jambe gauche du lām qui file vers le qāf fait la fourche où s'arrête la liaison du ʿayn)
  for(let k=nL-2;k>=0;k--){
    if(!(DUAL.test(A[k])&&JOIN.test(A[k+1]))||lig.has(k+1)||lig.has(k))continue;   // pas liées, ou un seul dessin (lām-alif, Allah)
    const v=k+2,px=[];for(let i=0;i<n;i++)if(labC[i]===v)px.push(i);if(!px.length)continue;
    const sub=new Uint8Array(n);px.forEach(i=>sub[i]=1);const pr=morceaux(sub).sort((a,b)=>b.length-a.length)[0];
    // le point d'attache : là où ce morceau touche la lettre d'avant
    const cp=[];for(const i of pr){const x=i%W,y=(i-x)/W;for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(dans(X,Y)&&labC[Y*W+X]===k+1){cp.push([x,y]);break}}}
    if(!cp.length)continue;
    const c=cadre(pr),G=graphe(c.m,c.w,c.h),at=[cp.reduce((s,p)=>s+p[0],0)/cp.length-c.ox,cp.reduce((s,p)=>s+p[1],0)/cp.length-c.oy];nettoie(G,c.m,[at]);
    // (distance d'un point du squelette à l'encre de la lettre d'avant : un long contact, لل, n'a pas son milieu au bout du trait)
    const dc=(x,y)=>cp.reduce((m,p)=>Math.min(m,Math.hypot(p[0]-c.ox-x,p[1]-c.oy-y)),INF);
    // le bout du squelette au point d'attache, puis le trait qu'on suit jusqu'à la première jonction
    // (le bord coupé du trait fait parfois une petite fourche : ses deux pointes, tout près de l'attache, vont avec le trait)
    let S=-1,bd=BIG*.08;G.N.forEach((nd,q)=>{if(nd.dead||degre(G,q)!==1)return;const d=dc(nd.x,nd.y);if(d<bd){bd=d;S=q}});
    if(S<0)continue;
    // (une pointe : tout contre l'encre d'avant, ou un peu plus loin mais pas en montant — une dent qui monte, سب, n'en est pas une)
    //  (sous la tête de ج ح خ, يجـ : la dent couchée d'avant est coupée en long ; son haut, resté au jīm, est une pointe plus longue)
    const pointe=(e,u)=>{const o=e.a===u?e.b:e.a;if(degre(G,o)!==1||e.len>=BIG*(TETE.has(A[k+1])?.22:.15))return false;const d=dc(G.N[o].x,G.N[o].y);
      return d<BIG*.06||d<BIG*.12&&G.N[o].y>G.N[u].y-BIG*.05};
    const che=new Set();let u=S,pe=null,ok=false,L=0,fourche=null;
    for(let g=0;g<20;g++){let es=vivantes(G).filter(e=>e!==pe&&!che.has(e)&&e.a!==e.b&&(e.a===u||e.b===u));
      if(pe){const d=degre(G,u);if(d===1)break;
        if(d>=3){const f=es.filter(e=>pointe(e,u)),r=es.filter(e=>!pointe(e,u));
          if(r.length===1&&f.length&&g<2){f.forEach(e=>che.add(e));fourche={u,L,che:[...che]};es=r}else{ok=true;break}}}
      if(es.length!==1)break;const e=es[0];che.add(e);L+=e.len;pe=e;u=e.a===u?e.b:e.a}
    // (passé la fourche, le trait monte jusqu'en haut de la hampe sans autre jonction : c'était la vraie jonction, et sa
    //  « pointe » est le pied de la lettre posé sur la lettre d'avant — عَلَق : le pied du lām touche la queue du ʿayn)
    if(!ok&&fourche&&G.N[u].y<G.N[fourche.u].y-BIG*.3){u=fourche.u;L=fourche.L;che.clear();fourche.che.forEach(e=>che.add(e));ok=true}
    if(!ok||L<BIG*.02||L>BIG*.8)continue;
    // (ـعـ ـمـ ـفـ ـهـ… : le trait monte faire la tête ou la boucle, souvent pleine : la lettre commence là où il quitte la ligne,
    //  rien à rendre ; et une lettre ne se vide pas pour la liaison : la petite dent de تى نى يى garde son trait)
    if(MONTE.has(A[k+1])&&G.N[u].y<G.N[S].y-BIG*.04)continue;
    // (ـهـ : la liaison arrive sur la ligne ; ce qui pend dessous est la boucle basse du hāʾ — شهر, عليهم)
    if(HA.has(A[k+1])&&G.N[u].y+c.oy>ligne+BIG*.1)continue;
    if(!vivantes(G).some(e=>!che.has(e)&&e.len>=BIG*.12))continue;
    // (une lettre d'avant minuscule — la petite dent pleine de يـ dans يموت — perdrait son dessin pour un petit bout : on la
    //  laisse telle quelle ; mais dans بحمد, le corps du bāʾ, dessiné avec le ḥāʾ, lui revient)
    //  (sauf sous la tête de ج ح خ : dans يجـ تحـ, la tête est posée haut sur la petite dent, et la liaison, sur la ligne,
    //   finit la dent ; laissée à ج, elle lui faisait un 2e trait)
    if(L<BIG*.2&&longSquel(k+1)<BIG*.15&&!TETE.has(A[k+1]))continue;
    // chaque pixel suit le point du squelette le plus proche : celui du trait de liaison, ou celui du reste de la lettre
    const J=G.N[u],lb=new Uint8Array(c.w*c.h),q=[];
    for(const e of vivantes(G)){const lien=che.has(e);
      for(const[x,y]of e.P){const xi=Math.round(x),yi=Math.round(y),j=yi*c.w+xi;if(xi<0||yi<0||xi>=c.w||yi>=c.h||!c.m[j])continue;
        if(lien&&Math.hypot(x-J.x,y-J.y)<=J.r+1)continue;   // (la jonction reste à la lettre)
        if(!lien||!lb[j])lb[j]=lien?1:2}}
    for(let j=0;j<lb.length;j++)if(lb[j])q.push(j);
    for(let a=0;a<q.length;a++){const j=q[a],x=j%c.w,y=(j-x)/c.w;for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(X<0||Y<0||X>=c.w||Y>=c.h)continue;const i=Y*c.w+X;if(c.m[i]&&!lb[i]){lb[i]=lb[j];q.push(i)}}}
    for(let j=0;j<lb.length;j++)if(lb[j]===1){const x=j%c.w,y=(j-x)/c.w,i=(y+c.oy)*W+x+c.ox;if(labC[i]===v)labC[i]=k+1}
    rendu.add(k+1);
  }
  // points de contact entre lettres voisines (entrée à droite, sortie à gauche)
  const ct=[...Array(nL+2)].map(()=>({sx:0,sy:0,n:0}));
  for(let i=0;i<n;i++){const l=labC[i];if(!l)continue;const x=i%W,y=(i-x)/W;
    for(const[dx,dy]of[[1,0],[0,1]]){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const l2=labC[Y*W+X];if(l2&&Math.abs(l2-l)===1){const c=ct[Math.min(l,l2)];c.sx+=x;c.sy+=y;c.n++}}}
  const contact=k=>{const c=ct[k];return c&&c.n?[c.sx/c.n,c.sy/c.n]:true}; // entre la lettre k et k+1 (1-indexé)
  const els=[];
  const pxDe=(lab,v)=>{const r=[];for(let i=0;i<n;i++)if(lab[i]===v)r.push(i);return r};
  // ordre de deux morceaux : l'un au-dessus de l'autre → celui du haut d'abord ; sinon de droite à gauche
  const tri=(a,b)=>{const ov=Math.min(a.x1,b.x1)-Math.max(a.x0,b.x0);
    if(ov>.5*Math.min(a.x1-a.x0,b.x1-b.x0)||Math.abs(a.cy-b.cy)>.6*Math.max(a.h,b.h))return a.cy-b.cy;return b.cx-a.cx};
  // (x, y) est-il tout près de l'encre d'une lettre voisine de la lettre k (0-indexé) ?
  const voisinDe=k=>(x,y)=>{const r=Math.round(BIG*.03);x=Math.round(x);y=Math.round(y);
    for(let dy=-r;dy<=r;dy++)for(let dx=-r;dx<=r;dx++){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const l=labC[Y*W+X];if(l&&Math.abs(l-k-1)===1)return true}
    return false};
  const infos=c=>{let sx=0,sy=0,x0=INF,x1=-1,y0=INF,y1=-1;for(const i of c){const x=i%W,y=(i-x)/W;sx+=x;sy+=y;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
    return{px:c,cx:sx/c.length,cy:sy/c.length,x0,x1,h:y1-y0+1}};
  for(let k=0;k<nL;k++){
    if(lig.has(k))continue;const la=LIG.has(k),ch=la?LIG.get(k):A[k];
    const ent=k>0&&DUAL.test(A[k-1])&&JOIN.test(A[k]),sor=!la&&k<nL-1&&DUAL.test(A[k])&&JOIN.test(A[k+1]);
    const px=pxDe(labC,k+1);if(!px.length)continue;
    const sub=new Uint8Array(n);px.forEach(i=>sub[i]=1);
    const cs=morceaux(sub).map(infos).sort((a,b)=>b.px.length-a.px.length);
    const[pr,...autres]=cs;autres.sort(tri);
    const traits=[],forme=ent?(sor?2:3):(sor?1:0);
    const tp=traitsDe(pr.px,{ch,forme,entree:ent?contact(k):null,sortie:sor?contact(k+1):null,voisin:voisinDe(k),rendu:ent&&rendu.has(k)});tp.forEach(t=>traits.push(t));
    // le bas du lām, resté avec la tête du ḥāʾ (لح) : il prolonge le trait du lām qui finit là
    if(tp.pied){const v=els[els.length-1],a=tp.pied[0];let bt=null,bd=BIG*.06;
      if(v&&v.type==="corps"&&v.k===k-1)for(const t of v.traits){const z=t[t.length-1],d=Math.hypot(z[0]-a[0],z[1]-a[1]);if(d<bd){bd=d;bt=t}}
      if(bt)bt.push(...lisse(tp.pied).slice(1));else traits.unshift(lisse(tp.pied))}
    autres.forEach(c=>{if(c.px.length>=BIG*BIG*.0015)traitsDe(c.px,{ch:""}).forEach(t=>traits.push(t))});
    els.push({type:"corps",k,ch,forme,lab:k+1,traits});
  }
  // 2. points (et hamza, madda, tête de la waṣla) : chaque morceau va à sa lettre ; de droite à gauche
  // (la police déplace parfois les points selon la lettre qui suit : un point ne va qu'à une lettre qui en a)
  const labD=new Int16Array(n);let nd=0;const pts=[];
  // une lettre qui a déjà tous ses points (ٱ : sa tête ; ب : son point) n'en prend plus ; deux points collés comptent pour deux
  // (sinon les deux points de ي, collés, passaient au ت d'après, déjà servi : بَيْتٌ). Et un point reste du bon côté de sa lettre :
  // dessous pour ب ي, dessus pour ت ن ف…
  // (deux points en partie cachés par une autre lettre — ـرين — n'ont plus l'aire de deux points : un morceau allongé en a deux)
  const nbDe=(k,c)=>{const N=NPTS[A[k]]||1;if(N<2)return 1;let r=Math.max(1,Math.round(c.length/a1));
    if(r<2&&c.length>=.9*a1){let x0=W,x1=0,y0=H,y1=0;for(const i of c){const x=i%W,y=(i-x)/W;if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y}
      const a=x1-x0+1,b=y1-y0+1;if(Math.max(a,b)>=1.4*Math.min(a,b))r=2}
    return Math.min(N,r)};
  const pris=new Map(),place=(k,c)=>(pris.get(k)||0)+nbDe(k,c)<=(NPTS[A[k]]||1);
  const syC=new Float64Array(nL+1),snC=new Float64Array(nL+1);for(let i=0;i<n;i++){const l=labC[i];if(l){syC[l]+=(i-i%W)/W;snC[l]++}}
  const cote=(k,f)=>{const ch=A[k];if(!snC[k+1])return true;const y=syC[k+1]/snC[k+1];return PDESSOUS.includes(ch)?f.cy>y:PDESSUS.includes(ch)?f.cy<y:true};
  // (la police déplace parfois les points selon les lettres d'après — ـنَتَهُ : les deux points du tāʾ passent au-dessus du hāʾ,
  //  le point du nūn au-dessus du tāʾ — et les rendus du début du mot s'y trompent. L'image des vraies lettres peint chaque point
  //  de la couleur de sa lettre : on la suit, si cette lettre a des points et de la place)
  const coul=c=>{if(!LV)return -1;const t=new Map();for(const i of c){const l=LV[i];if(l)t.set(l,(t.get(l)||0)+1)}
    let b=0,k=-1;t.forEach((v,l)=>{if(v>b){b=v;k=l-1}});return b>=.8*c.length&&aPts(k)?k:-1};
  morceaux(MD).forEach(c=>{const f=infos(c);let k=coul(c);if(k>=0&&!place(k,c))k=-1;
    if(k<0)for(const seul of[2,1,0]){ // d'abord parmi les lettres qui ont des points, de la place et ce côté-là, puis qui ont des points, sinon parmi toutes
      const ok=l=>!seul||aPts(l)&&(seul<2||place(l,c)&&cote(l,f));
      const cnt=new Map();c.forEach(i=>{const l=labP[i];if(l&&ok(l-1))cnt.set(l,(cnt.get(l)||0)+1)});
      let b=0;cnt.forEach((v,l)=>{if(v>b){b=v;k=l-1}});
      if(k<0){let bd=INF;for(let i=0;i<n;i+=3){if(!labC[i]||!ok(labC[i]-1))continue;const x=i%W,y=(i-x)/W,d=(x-f.cx)**2+(y-f.cy)**2;if(d<bd){bd=d;k=labC[i]-1}}}
      if(k>=0)break}
    pris.set(Math.max(0,k),(pris.get(Math.max(0,k))||0)+nbDe(Math.max(0,k),c));
    k=Math.max(0,k);const m=nbDe(k,c);
    (m>=2?coupe(c,m):[c]).forEach(q=>pts.push({...infos(q),k}))});
  pts.sort((a,b)=>a.k-b.k||(Math.abs(a.cx-b.cx)<BIG*.03?a.cy-b.cy:b.cx-a.cx));
  pts.forEach(p=>{nd++;p.px.forEach(i=>labD[i]=nd);const hz=AHZ.has(A[p.k]);
    const T=traitsDe(p.px,hz?{ch:"ء"}:{ch:"",point:true});if(A[p.k]==="ٱ")wasla(T);   // (la queue de la waṣla à la fin)
    els.push({type:"pts",k:p.k,ch:A[p.k]||"",lab:nd,traits:T})});
  // 3. voyelles et signes : on les ajoute un par un, dans l'ordre d'écriture (hamza, shadda, voyelle, puis le reste)
  const cl=[];for(const ch of w.b){if(MQ.test(ch)){if(!cl.length)cl.push({b:"",m:[]});cl[cl.length-1].m.push(ch)}else cl.push({b:ch,m:[]})}
  const PRI=c=>c==="ٔ"||c==="ٕ"?0:c==="ّ"?1:/[ً-ࣰِْۡ-ࣲ]/.test(c)?2:/[ۖ-ۜ۞۩]/.test(c)?5:3;
  const sig=[];let li=-1;cl.forEach((c,ci)=>{if(c.b)li++;c.m.map((ch,j)=>({ch,ci,j,p:PRI(ch),k:Math.max(0,li)})).sort((a,b)=>a.p-b.p||a.j-b.j).forEach(s=>sig.push(s))});
  // (les signes ne dépendent pas du découpage des lettres : faits une fois, repris tels quels au 2e découpage)
  if(!SIG){SIG={l:[]};const els=SIG.l;
  const pos=[];{let q=0;cl.forEach(c=>{if(c.b)q++;pos.push(c.m.map(()=>q++))})}const gS=s=>garde[pos[s.ci][s.j]];
  // (un signe gardé est posé dès le 1er rendu : sans lui, le ى court ou le lām sans sa ligature « لأ » feraient glisser la suite,
  //  et un bout de son encre irait au 1er signe du mot — la fatha du mīm de مَوْلَىٰهُمُ. Son encre, découpée plus haut, est à lui)
  const labV=SIG.labV=new Int16Array(n);let pv=MA;
  sig.forEach((s,r)=>{const t=cl.map((c,ci)=>c.b+sig.filter((q,qr)=>q.ci===ci&&(qr<=r||gS(q))).map(q=>q.ch).join("")).join(""),m=rendA(t,w.b);
    for(let i=0;i<n;i++)if(m[i]&&!pv[i]&&MV[i]&&!(HZG&&HZG[i]))labV[i]=r+1;pv=m});
  if(HZG)sig.forEach((s,r)=>{if(gS(s))for(let i=0;i<n;i++)if(MV[i]&&HZG[i]===s.k+1)labV[i]=r+1});
  // (ligature empilée : sans le signe du bāʾ, la police défait la ligature et l'encre de ce signe passerait au signe d'avant ;
  //  alors chaque signe prend l'encre que le mot perd quand on remplace ce signe seul, si aucun autre ne la perd aussi :
  //  la fatha posée sur la shadda bouge quand on enlève la shadda)
  // (de même autour d'un signe gardé : la ligature « لأ » ne se fait qu'avec sa hamza, le ى ne s'allonge qu'avec son alif
  //  suscrit, et les signes posés avant eux bougent quand ils viennent)
  if(remp.some(Boolean)||KG.size){const qui=new Int16Array(n);
    sig.forEach((s,r)=>{const i=pos[s.ci][s.j];if(garde[i])return;const S=alg[i]||remp[i]||DEF,R0=rendA(sauf(i,S[0]),w.b),R1=rendA(sauf(i,S[1]),w.b);
      for(let p=0;p<n;p++)if(MV[p]&&!(R0[p]&&R1[p]))qui[p]=qui[p]?-1:r+1});
    for(let p=0;p<n;p++)if(qui[p]>0&&!(HZG&&HZG[p]))labV[p]=qui[p]}
  propage(labV,MV);
  // (un bout de signe pris dans un morceau d'encre où un autre signe domine, loin de son propre morceau principal, est à cet
  //  autre : les dents de la shadda de هَلُمَّ, que la fatha posée dessus « perdait » en bougeant, faisaient 2 traits de fatha)
  {const cs=morceaux(MV),tab=cs.map(c=>{const t=new Map();for(const i of c){const l=labV[i];if(l>0)t.set(l,(t.get(l)||0)+1)}return t});
    const home=new Map();tab.forEach((t,j)=>t.forEach((v,l)=>{const h=home.get(l);if(!h||v>h.v)home.set(l,{v,j})}));
    tab.forEach((t,j)=>{let b=0,bl=0,tot=0;t.forEach((v,l)=>{tot+=v;if(v>b){b=v;bl=l}});if(!bl||b<.5*tot)return;
      t.forEach((v,l)=>{if(l===bl||home.get(l).j===j)return;cs[j].forEach(i=>{if(labV[i]===l)labV[i]=bl})})})}
  // (deux signes qui se touchent — les deux maddas de الٓمٓ — : un petit bout de l'un (moins du 5e de son gros morceau), collé à
  //  l'autre, est à l'autre ; sinon il ferait un 2e trait)
  sig.forEach((s,r)=>{const px=pxDe(labV,r+1);if(!px.length)return;const sub=new Uint8Array(n);px.forEach(i=>sub[i]=1);
    const cs=morceaux(sub);if(cs.length<2)return;const gr=Math.max(...cs.map(c=>c.length));
    cs.forEach(c=>{if(c.length>=.2*gr)return;const vo=new Map();
      for(const i of c){const x=i%W,y=(i-x)/W;for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++){if(!dans(xx,yy))continue;const l=labV[yy*W+xx];if(l>0&&l!==r+1)vo.set(l,(vo.get(l)||0)+1)}}
      let bl=0,bn=0;vo.forEach((v,l)=>{if(v>bn){bn=v;bl=l}});if(bl)c.forEach(i=>labV[i]=bl)})});
  sig.forEach((s,r)=>{const px=pxDe(labV,r+1);if(!px.length)return;const sub=new Uint8Array(n);px.forEach(i=>sub[i]=1);
    const cs=morceaux(sub).map(infos).sort(tri),traits=[];
    // le point d'un signe (petit nūn, petit jīm…) se fait après son corps
    // et le morceau principal avant ce qui s'y ajoute (ٌ : la ḍamma, puis son crochet)
    const gros=Math.max(...cs.map(c=>c.px.length)),pt=c=>c.px.length<.35*gros&&c.h<=BIG*.12;
    const prin=cs.filter(c=>!pt(c)).sort((a,b)=>a.px.length>1.25*b.px.length?-1:b.px.length>1.25*a.px.length?1:tri(a,b));
    [...prin,...cs.filter(pt)].forEach(c=>{if(c.px.length>=BIG*BIG*.0004)traitsDe(c.px,{ch:s.ch,signe:true,point:s.ch==="ۛ"||pt(c)}).forEach(t=>traits.push(t))});
    els.push({type:"voy",k:s.k,ch:s.ch,base:A[s.k]||"",lab:r+1,traits})})}
  const labV=SIG.labV;SIG.l.forEach(o=>els.push({...o}));
  // l'ordre d'écriture : lettre par lettre, de droite à gauche. Chaque lettre est finie avant la suivante :
  // son corps et sa liaison avec la lettre d'après (rendue plus haut), puis ses points (ou sa hamza), puis ses voyelles et
  // signes ; ensuite seulement la lettre d'après.
  const RG={corps:0,pts:1,voy:2},ix=new Map(els.map((el,i)=>[el,i]));
  els.sort((a,b)=>a.k-b.k||RG[a.type]-RG[b.type]||ix.get(a)-ix.get(b));
  return{els,fin:()=>{
  ordonne(els,w);   // l'ordre montré au calame (ORDRES), s'il y en a un pour ce mot
  // 4. le temps : la plume avance à vitesse constante, se lève entre deux traits, marque une pause entre deux lettres
  let t=0,plume=null;const segs=[];
  const PAUSE={corps:150,pts:80,voy:100};
  const pose=(p,du,el)=>{segs.push({type:"pose",p,t0:t,t1:t+du,el});t+=du};
  els.forEach((el,e)=>{
    if(e&&el.k!==els[e-1].k&&plume)pose(plume,120,el);   // une lettre finie : un temps, puis la suivante
    el.t0=t;
    el.traits.forEach(P=>{
      const d=plume?Math.hypot(P[0][0]-plume[0],P[0][1]-plume[1]):INF;
      if(!plume)pose(P[0],150,el);
      else if(d>3){pose(plume,60,el);const du=Math.max(160,d/(4.5*BIG/1000));segs.push({type:"leve",a:plume,b:P[0],t0:t,t1:t+du,el});t+=du;pose(P[0],90,el)}
      const T=[t];for(let i=1;i<P.length;i++)T.push(T[i-1]+Math.hypot(P[i][0]-P[i-1][0],P[i][1]-P[i-1][1])/vit);
      segs.push({type:"encre",P,T,t0:t,t1:T[T.length-1],el});t=T[T.length-1];plume=P[P.length-1]});
    if(plume)pose(plume,PAUSE[el.type],el);el.t1=t});
  // 5. cartes des temps : chaque pixel prend le temps du point du tracé le plus proche (en restant dans l'encre)
  const cartes={C:new Float32Array(n).fill(INF),D:new Float32Array(n).fill(INF),V:new Float32Array(n).fill(INF)};
  const LAB={corps:[labC,"C"],pts:[labD,"D"],voy:[labV,"V"]};
  // (un élément coupé en deux par un ordre au trait près, ORDRES_T : ses parties ont la même tache d'encre ; on les remplit
  //  ensemble, chaque pixel prenant le temps du trait le plus proche, sinon la 2e partie paraîtrait avec la 1re)
  const GR=new Map();els.forEach(el=>{const k=el.type+":"+el.lab;if(!GR.has(k))GR.set(k,[]);GR.get(k).push(el)});
  [...GR.values()].forEach(gr=>{const el=gr[gr.length-1],[lab,c]=LAB[el.type],T=cartes[c],v=el.lab,q=[];
    const seg=segs.filter(s=>gr.includes(s.el)&&s.type==="encre");
    seg.forEach(s=>s.P.forEach(([x,y],i)=>{const xi=Math.round(x),yi=Math.round(y);
      for(const[dx,dy]of[[0,0],[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,-1],[1,-1],[-1,1]]){const X=xi+dx,Y=yi+dy;if(!dans(X,Y))continue;const j=Y*W+X;if(lab[j]===v){if(T[j]>s.T[i]){T[j]=s.T[i];q.push(j)}break}}}));
    for(let a=0;a<q.length;a++){const i=q[a],x=i%W,y=(i-x)/W;for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const j=Y*W+X;if(lab[j]===v&&T[j]===INF){T[j]=T[i];q.push(j)}}}
    // ce qui n'a pas été touché (petits morceaux) : à la fin de l'élément
    const t1=Math.max(...gr.map(e=>e.t1));for(let i=0;i<n;i++)if(lab[i]===v&&T[i]===INF)T[i]=t1-PAUSE[el.type];
  });
  // un peu de marge autour de l'encre (bords adoucis de l'affichage)
  Object.values(cartes).forEach(T=>{let q=[];for(let i=0;i<n;i++)if(T[i]<INF)q.push(i);
    for(let r=0;r<5;r++){const nq=[];for(const i of q){const x=i%W,y=(i-x)/W;for(const[dx,dy]of N8){const X=x+dx,Y=y+dy;if(!dans(X,Y))continue;const j=Y*W+X;if(T[j]===INF){T[j]=T[i];nq.push(j)}}}q=nq}});
  // couche de chaque pixel d'encre : 1 corps, 2 points, 3 signes (la page colore et chronomètre le vrai mot avec)
  const lay=new Uint8Array(n);for(let i=0;i<n;i++)lay[i]=labC[i]?1:labD[i]?2:labV[i]?3:0;
  return{big:BIG,W,H,X0,Y0,els,segs,cartes,lay,duree:t+200}}}};
  // (le 2e découpage ne sert que si le premier a un défaut ; le temps et les cartes, seulement pour le tracé gardé)
  let S=suite(lab0,Uint8Array.from(MC0)),vrai=false;
  if(lt&&note(S)>=8){const S2=suite(lt,Uint8Array.from(MC0));if(note(S2)+8<=note(S)){S=S2;vrai=true}}
  const R=S.fin();R.vrai=vrai;return R;
}
// aperçu pour vérifier : l'encre teintée selon le moment où elle apparaît (clair = tôt), chaque trait en dégradé
// (vert = départ → rouge = fin) avec son numéro, la plume levée en pointillés bleus
function apercu(w,ech){
  const R=analyse(w);ech=ech||.5;
  let x0=INF,y0=INF,x1=0,y1=0;for(let i=0;i<R.W*R.H;i++)if(Math.min(R.cartes.C[i],R.cartes.D[i],R.cartes.V[i])<INF){const x=i%R.W,y=(i-x)/R.W;x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
  x0-=12;y0-=12;x1+=12;y1+=12;
  const c=document.createElement("canvas");c.width=(x1-x0)*ech;c.height=(y1-y0)*ech;const x=c.getContext("2d");
  const im=new ImageData(R.W,R.H);
  for(let i=0;i<R.W*R.H;i++){const t=Math.min(R.cartes.C[i],R.cartes.D[i],R.cartes.V[i]);if(t<INF){const f=t/R.duree;im.data[i*4]=60+150*f;im.data[i*4+1]=60+150*f;im.data[i*4+2]=60+150*f;im.data[i*4+3]=120}}
  const t2=document.createElement("canvas");t2.width=R.W;t2.height=R.H;t2.getContext("2d").putImageData(im,0,0);
  x.fillStyle="#fff";x.fillRect(0,0,c.width,c.height);x.drawImage(t2,x0,y0,x1-x0,y1-y0,0,0,c.width,c.height);
  const X=v=>(v-x0)*ech,Y=v=>(v-y0)*ech;let num=0;
  x.lineWidth=2.5;x.lineCap="round";x.font="bold 12px sans-serif";
  R.segs.forEach(s=>{if(s.type==="encre"){num++;for(let i=1;i<s.P.length;i++){const f=i/s.P.length;x.strokeStyle=`rgb(${235*f|0},${170*(1-f)|0},${40*(1-f)|0})`;x.beginPath();x.moveTo(X(s.P[i-1][0]),Y(s.P[i-1][1]));x.lineTo(X(s.P[i][0]),Y(s.P[i][1]));x.stroke()}
    x.fillStyle="#0a0";x.beginPath();x.arc(X(s.P[0][0]),Y(s.P[0][1]),3.5,0,7);x.fill();x.fillStyle="#00c";x.fillText(num,X(s.P[0][0])+4,Y(s.P[0][1])-4)}
    else if(s.type==="leve"){x.strokeStyle="rgba(0,0,255,.4)";x.lineWidth=1;x.setLineDash([3,4]);x.beginPath();x.moveTo(X(s.a[0]),Y(s.a[1]));x.lineTo(X(s.b[0]),Y(s.b[1]));x.stroke();x.setLineDash([]);x.lineWidth=2.5}});
  return c;
}
return{analyse,apercu,prepare,BIG};
})();
