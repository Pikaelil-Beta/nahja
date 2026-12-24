/* ----- réciter (v306, #reciter) ----- un écran entier, sur le modèle de Tarteel : la page du mushaf de Médine (édition de 1405 H), vide, qui s'écrit mot après mot pendant qu'on la récite.
   Un mot ne s'écrit que s'il a vraiment été reconnu. Faux, oublié, ou dit sans sa règle de tajwid : il s'écrit en rouge, et le petit onglet, à côté de la ligne, dit pourquoi ; redit juste, il reste rouge mais perd son trait.
   Deux « oreilles » écoutent dans le navigateur, chacune dans son worker (lib/tilawa/oreille.js) ; reciter-juge.js (JUGE) tranche, à partir de ce qu'elles entendent. La voix ne quitte jamais l'appareil.
   Le plan des pages : mushaf-pages.json (fait par outils/mushaf/pages.py). La police de chaque page vient de verses.quran.foundation ; sans elle, les mêmes lignes s'écrivent avec la police du site. Texte : lib/tilawa/ref-v3.json (Tanzil).
   Chargé à la demande avec reciter-juge.js (chargeREC, index.html). Utilise $, L, esc, app, chap, choixSourate, nAr, stop, leave, mtajw, tjWords, tgl, j, VB, WB, H_PREC d'index.html.
   1 les réglages et le chargement · 2 le micro · 3 la page du mushaf · 4 la séance · 5 les explications · 6 le petit onglet · 7 réécouter · 8 les fautes et le bilan · 9 l'écran · 10 un mot seul.
   REC.page(sourate) : l'écran ; REC.quitte() : couper le micro (appelé par leave()) ; REC.mot(ligne, mot), REC.quitteMot() : le micro d'un mot seul (microMot, index.html). */
const REC=(()=>{
  /* ---- 1. les réglages et le chargement ---- s, v : d'où l'on récite ; oeil : le texte visible d'avance, en pâle ; cou : couleurs du tajwid ; arret : attendre qu'un mot faux soit redit ; zero : un doute compte comme une faute ; sep : temps du madd séparé ; pret : moteur déjà téléchargé */
  const CLE="nahja-reciter",MOT=305,O={s:1,v:1,oeil:false,cou:false,arret:false,zero:false,sep:4,pret:0};try{const x=JSON.parse(localStorage.getItem(CLE))||{};for(const k in O)if(typeof x[k]===typeof O[k])O[k]=x[k]}catch(e){}
  const garde=()=>{try{localStorage.setItem(CLE,JSON.stringify(O))}catch(e){}};
  const HZ=16000,TR=640;   // 16 000 valeurs par seconde ; une trame = 640 valeurs = 40 ms
  let REF=null,X=null,PL=null,DP=null,RP=null,CH=null,A=null,B=null,pBase=null,pMot=null,pPret=null,PCT=0,etat="",Z=null,ATT=null,nZ=0,repos=0,SOLO=null;   // (SOLO : le mot qu'on dit tout seul, partie 10)
  const ici=()=>/^#reciter/.test(location.hash)&&!!$("rcp"),attends=ms=>new Promise(ok=>setTimeout(ok,ms)),calme=()=>matchMedia("(prefers-reduced-motion:reduce)").matches,occupe=()=>etat==="ecoute"||etat==="arret"||!!ATT;
  // le texte (X : sourate → versets → mots) et le plan des 604 pages (DP : le premier verset de chacune)
  const base=()=>pBase||(pBase=Promise.all(["lib/tilawa/ref-v3.json","mushaf-pages.json"].map(u=>fetch(u).then(r=>{if(!r.ok)throw new Error(u);return r.json()}))).then(([r,p])=>{X=new Map();for(const y of r.ayahs){if(!X.has(y.s))X.set(y.s,[]);X.get(y.s)[y.a-1]=y.w}PL=p.p;DP=PL.map(x=>x.split("|")[0].split(":").map(Number));REF=r}).catch(e=>{pBase=null;throw e}));
  // une oreille : son worker, prêt quand le modèle est là
  const oreille=(role,suivi)=>new Promise((ok,ko)=>{const w=new Worker("lib/tilawa/oreille.js",{type:"module"}),non=e=>{w.terminate();ko(e)};w.onerror=non;
    w.onmessage=({data:m})=>{if(m.t==="avance")suivi(m.n,m.total);else if(m.t==="pret")ok(w);else if(m.t==="rate")non(new Error(m.m))};w.postMessage({t:"charge",role,wasm:new URL("lib/tilawa/ort-1.30.0/",document.baseURI).href})});
  function moteur(){if(pMot)return pMot;const P=[[0,25e6],[0,23e6]],voit=k=>(n,t)=>{P[k]=[n,t];avance((P[0][0]+P[1][0])/(P[0][1]+P[1][1]))};
    const W=[oreille("suit",voit(0)),oreille("juge",voit(1))];return pMot=Promise.all(W).then(([a,b])=>{A=a;B=b;A.onmessage=e=>message(e.data);B.onmessage=e=>message(e.data);A.onerror=B.onerror=panne;O.pret=MOT;garde()}).catch(e=>{pMot=null;W.forEach(p=>p.then(w=>w.terminate(),()=>{}));throw e})}
  // où en est le chargement : l'anneau du bouton ; la première fois, on dit pourquoi c'est long
  const go=()=>SOLO?SOLO.b:$("rcgo");
  function avance(f){PCT=f;const b=go();if(b)b.style.setProperty("--pr",Math.round(100*f));if(!ATT)return;const n=Math.min(99,Math.round(100*f));dit(O.pret===MOT?L("J’arrive…","Almost there…"):L(`Première fois : je m’installe (60 Mo)… ${n} %`,`First time: setting up (60 MB)… ${n}%`))}
  // tout est prêt : le texte et les deux oreilles (une seule préparation à la fois)
  const prepare=()=>pPret||(pPret=(async()=>{etat="charge";bouton();try{await base();await moteur()}finally{pPret=null;if(etat==="charge")etat="";bouton()}})());
  // les deux modèles pèsent dans la mémoire : on les rend deux minutes après avoir quitté l'onglet
  function libere(){for(const w of[A,B])if(w)w.terminate();A=B=pMot=null}
  function dort(){clearTimeout(repos);repos=setTimeout(()=>{if(!ici())etat||ATT?dort():libere()},120000)}

  /* ---- 2. le micro ---- */
  // du rythme du micro (souvent 48 000) à 16 000 valeurs par seconde : un filtre tout prêt pour chaque position possible
  class Reech{
    constructor(de){de=Math.round(de);const pg=(a,b)=>b?pg(b,a%b):a,g=pg(de,HZ),c=Math.min(1,HZ/de)*.95,T=this.T=Math.ceil(16/c);this.q=HZ/g;this.p=de/g;this.c=0;this.f=0;this.h=new Float32Array(0);this.F=[];
      for(let f=0;f<this.q;f++){const w=new Float32Array(2*T);let s=0;for(let k=0;k<2*T;k++){const d=k-T+1-f/this.q,x=d*c;w[k]=(x?Math.sin(Math.PI*x)/(Math.PI*x):1)*(.5+.5*Math.cos(Math.PI*d/(T+1)));s+=w[k]}for(let k=0;k<2*T;k++)w[k]/=s;this.F.push(w)}}
    pousse(x){if(this.q===1&&this.p===1)return x.slice();const b=new Float32Array(this.h.length+x.length),T=this.T,o=[];b.set(this.h);b.set(x,this.h.length);let c=this.c,f=this.f;
      while(c+T<b.length){const w=this.F[f];let s=0;for(let k=0,i=c-T+1;k<2*T;k++,i++)if(i>=0)s+=b[i]*w[k];o.push(s);f+=this.p;c+=Math.floor(f/this.q);f%=this.q}
      const g=Math.max(0,c-T);this.h=b.slice(g);this.c=c-g;this.f=f;return Float32Array.from(o)}}
  const TUYAU=`registerProcessor("nahja-micro",class extends AudioWorkletProcessor{constructor(){super();this.b=new Float32Array(2048);this.n=0}
    process(e){const c=e[0]&&e[0][0];if(c)for(let i=0;i<c.length;i++){this.b[this.n++]=c[i];if(this.n===2048){this.port.postMessage(this.b);this.n=0}}return true}})`;
  // tout de suite dans le clic : Safari sur iPhone l'exige
  function micro(){const md=navigator.mediaDevices;if(!md||!md.getUserMedia)throw{name:window.isSecureContext===false?"SecurityError":"NotFoundError"};const ctx=new(window.AudioContext||window.webkitAudioContext)();ctx.resume().catch(()=>{});
    const flux=md.getUserMedia({audio:{channelCount:1,echoCancellation:false,noiseSuppression:false,autoGainControl:false}});flux.catch(()=>{});let fini=false;
    return{ctx,flux,ferme(){if(fini)return;fini=true;flux.then(s=>s.getTracks().forEach(t=>{t.onended=null;t.stop()}),()=>{});ctx.close().catch(()=>{})}}}
  async function branche(m,recoit,perdu){const s=await m.flux,{ctx}=m;if(ctx.state!=="running")await ctx.resume().catch(()=>{});const u=URL.createObjectURL(new Blob([TUYAU],{type:"application/javascript"}));await ctx.audioWorklet.addModule(u);URL.revokeObjectURL(u);
    const src=ctx.createMediaStreamSource(s),n=new AudioWorkletNode(ctx,"nahja-micro"),r=new Reech(ctx.sampleRate),muet=ctx.createGain();n.port.onmessage=e=>recoit(r.pousse(e.data));
    muet.gain.value=0;src.connect(n);n.connect(muet).connect(ctx.destination);   // (certains navigateurs n'écoutent que ce qui va vers le haut-parleur : on l'y mène, sans volume)
    s.getTracks().forEach(t=>{t.onended=perdu})}
  // l'enregistrement, en mémoire seulement : des morceaux d'une minute, une demi-heure au plus
  const MIN=HZ*60;
  class Bobine{constructor(){this.m=[];this.n=0}
    ajoute(x){for(let i=0;i<x.length;i++,this.n++){const k=this.n%MIN;if(!k){this.m.push(new Int16Array(MIN));if(this.m.length>30)this.m[this.m.length-31]=null}this.m[this.m.length-1][k]=Math.round(Math.max(-1,Math.min(1,x[i]))*32767)}}
    lit(a,b){a=Math.max(0,Math.round(a));b=Math.min(this.n,Math.round(b));const o=new Int16Array(Math.max(0,b-a));for(let i=a;i<b;i++){const m=this.m[Math.floor(i/MIN)];if(m)o[i-a]=m[i%MIN]}return o}}

  /* ---- 3. la page du mushaf ----
     Un mot = « sourate:verset:mot » ; la basmala d'en-tête : « b36:1 »… MOTS : les cases de la page affichée (PN). ETAT : ce qui a été récité, mot → {c son état, g le passage, w son numéro, k caché : on le redit}.
     DEB : d'où l'on récite (avant, le texte est en pâle) ; ICI : le mot attendu ; VERT : le dernier mot juste ; AIDE : les mots qu'on a demandé à voir. */
  // (v311) écran large : le mushaf ouvert, deux pages côte à côte (l'impaire à droite). PS : les pages dessinées ; DB : deux à la fois ; PN : la première des deux
  let PN=0,PS=[],DB=false,PLAN=null,nD=0,MOTS=new Map(),DEB=0,ICI="",VERT="",tTour=0;const ETAT=new Map(),AIDE=new Set(),POL=new Map();
  const cle=m=>m.s+":"+m.a+":"+m.w,rang=k=>{const p=k.replace("b","").split(":").map(Number);return k[0]==="b"?p[0]*1e6+p[1]:p[0]*1e6+p[1]*1e3+p[2]},verset=(s,a)=>rang(s+":"+a+":1"),deCle=k=>k[0]==="b"?[+k.slice(1).split(":")[0],1]:k.split(":").slice(0,2).map(Number);
  const nomS=s=>{const c=CH&&CH[s-1];return{ar:c?c.name_arabic:nAr(s),fr:c?c.name_simple:s}};
  const pageDe=(s,a)=>{let x=0,y=DP.length-1;while(x<y){const m=x+y+1>>1,[p,q]=DP[m];if(p<s||p===s&&q<=a)x=m;else y=m-1}return x+1},pageMot=k=>pageDe(...deCle(k));
  // dans la police d'une page, les signes se suivent dans l'ordre du texte : le n° i du premier au dernier
  const dessin=i=>String.fromCharCode(i<97?0xFB51+i:0xFB72+i);
  // le plan d'une page → ses lignes : {t:"#"} le bandeau d'une sourate, {t:"="} la basmala ; {c centrée, m : a un mot (avec son signe de pause), n un numéro de verset, h quart de hizb, s prosternation}. b : un mot dessiné dans le même signe que le mot d'avant (« بَعْدَ مَا », 13:37) ; chacun en montre sa moitié (d)
  function plan(n){const[d,em,l]=PL[n-1].split("|");let[s,a]=d.split(":").map(Number),w=1,i=0;
    return{n,em:em/100,l:l.split("/").map(t=>{if(t==="#"||t==="=")return{t,s};const c=t[0]==="~",m=[];
      for(const g of c?t.slice(1):t){if(g==="b"){const p=m[m.length-1];p.d=1;m.push({g:"a",s,a,w:w++,h:p.h,d:2});continue}const h=dessin(i++);if(g==="a"){m.push({g,s,a,w,h});w++}else if(g==="p")m[m.length-1].h+=h;else{m.push({g,s,a,h});if(g==="n"){w=1;if(++a>X.get(s).length){s++;a=1}}}}return{c,m}})}}
  // la police du site a son propre codage du soukoun, du petit rond muet et des tanwin : sans cette traduction, « قَالُوا۟ » finit par un gros rond noir
  const HAFS='20px "UthmanicHafs"',haf=()=>!document.fonts||!document.fonts.check||document.fonts.check(HAFS,"بسم"),TAN={"\u064B\u06E2":"\u064E","\u064C\u06E2":"\u064F","\u064D\u06E2":"\u0656","\u064B\u06ED":"\u0657","\u064C\u06ED":"\u065E","\u064D\u06ED":"\u0650"},SEUL={"\u0652":"\u06E1","\u06DF":"\u0652","\u06EB":"\u06EC","\u06E3":""};
  const uth=t=>haf()?t.replace(/([\u064B-\u064D])(\u0651?)([\u06E2\u06ED])|[\u0652\u06DF\u06EB\u06E3]/g,(x,a,b,c)=>a?TAN[a+c]+b+(a==="\u064D"===(c==="\u06ED")?c:""):SEUL[x]):t;
  // la police d'une page (une par page, 80 Ko) : le navigateur la garde
  const police=n=>{if(!POL.has(n))POL.set(n,(async()=>{const f=new FontFace("qcf"+n,`url(https://verses.quran.foundation/fonts/quran/hafs/v1/woff2/p${n}.woff2) format("woff2")`);await f.load();document.fonts.add(f)})().catch(e=>{POL.delete(n);throw e}));return POL.get(n)};
  // l'état d'un mot → ses classes : vu (écrit) + juste, doute, faux, oubli, corrige, passe ; rcai : montré à la demande ; rcav : avant le départ ; vert, ici
  const classe=k=>{const x=ETAT.get(k);return"rcw"+(x&&!x.k?" vu "+x.c:AIDE.has(k)?" rcai":k[0]!=="b"&&rang(k)<DEB?" rcav":"")+(k===VERT?" vert":"")+(k===ICI?" ici":"")};
  // (i : le mot vient d'être jugé ; son rang, quand plusieurs arrivent ensemble : ils s'écrivent l'un après l'autre)
  function maj(k,i){const e=MOTS.get(k);if(!e)return;const c=classe(k);if(e.className!==c)e.className=c;if(i!==undefined)anime(e,[{opacity:0},{opacity:1}],{duration:240,delay:i*90,fill:"backwards"})}
  const anime=(e,k,o)=>{if(e.animate&&!calme())e.animate(k,o)};
  const toutMaj=()=>{for(const k of MOTS.keys())maj(k)};
  // dessiner la page n (sens : 1 elle arrive de gauche, -1 de droite). On attend un peu sa police ; si elle tarde, la page s'écrit avec celle du site, et se redessine quand elle arrive
  const paire=n=>DB?n%2?[n,n+1]:[n-1,n]:[n],vue=n=>PS.includes(n);
  async function dessine(n,sens){if(!X||!PL||!ici())return;DB=deux();const z=++nD,ps=paire(n),Q=ps.map(plan),P={l:Q.flatMap(x=>x.l),h:Math.max(...Q.map(x=>x.l.length)),em:Math.max(...Q.map(x=>x.em))},ok=()=>z===nD&&ici();PS=ps;PN=n=ps[0];MOTS=new Map();let q=!O.cou&&"FontFace"in window;
    if(q){const F=Promise.all([...ps.map(police),P.l.some(x=>x.t==="=")?police(1):0]);q=await Promise.race([F.then(()=>true,()=>false),attends(2500)]);if(!ok())return;if(q===undefined)F.then(()=>{if(ok())dessine(n)},()=>{})}
    if(!q&&document.fonts&&document.fonts.load){const F=document.fonts.load(HAFS,"بسم"),la=await Promise.race([F.then(()=>true,()=>true),attends(1500)]);if(!ok())return;if(!la)F.then(()=>{if(ok())dessine(n)},()=>{})}
    const mot=(k,t,d)=>`<span class="${classe(k)}" data-k="${k}"${d?` data-d="${d}"`:""}>${t}</span>`,H=Q.map(y=>`<div class="rcpq"${q?` style="font-family:qcf${y.n}"`:""}>${y.l.map(x=>x.t==="#"?`<div class="rcl rcban cdx"><span class="ar" lang="ar">${nomVec(x.s,1)}</span></div>`
      :x.t==="="?`<div class="rcl rcbas"${q?' style="font-family:qcf1"':""}>${[1,2,3,4].map(w=>mot(`b${x.s}:${w}`,q?dessin(w-1):uth(X.get(1)[0][w-1]))).join("")}</div>`
      :`<div class="rcl${x.c?" rcc":""}">${x.m.map(m=>m.g==="a"?mot(cle(m),q?m.h:uth(X.get(m.s)[m.a-1][m.w-1]),q&&m.d):`<span class="rcn" data-v="${m.s}:${m.a}">${q?m.h:m.g==="n"?haf()?nAr(m.a):`﴿${nAr(m.a)}﴾`:m.g==="h"?"۞":"۩"}</span>`).join("")}</div>`).join("")}</div>`).join("");
    const p=$("rcpa");p.innerHTML=H;p.className="rcpa"+(q?"":" rctx"+(O.cou?" tjon":""))+(O.oeil?" rcvis":"")+(DB?" rcdb":"");if(sens)anime(p,[{opacity:0,transform:`translateX(${sens>0?-28:28}px)`},{opacity:1,transform:"none"}],{duration:280,easing:"ease-out"});p.setAttribute("role","img");p.setAttribute("aria-label",ps.length>1?`Pages ${ps.join(", ")}`:"Page "+n);PLAN=P;PLAN.q=q;PLAN.mes=0;
    for(const e of p.querySelectorAll(".rcw"))MOTS.set(e.dataset.k,e);taille();if(ICI)suis(MOTS.get(ICI));if(q){for(const m of paire(ps[ps.length-1]+1))if(m<=604)police(m).catch(()=>{})}else couleurs(P,z)}
  // sans la police de la page : le texte du lecteur (quran.com), avec ses signes de pause et ses couleurs de tajwid (montrées si on les veut : tjon), quand ses mots tombent juste sur les nôtres
  async function couleurs(P,z){const V=new Map();for(const l of P.l)for(const m of l.m||[])if(m.g==="a")V.set(m.s+":"+m.a,[m.s,m.a]);
    for(const s of new Set([...V.values()].map(v=>v[0])))try{const T=(await mtajw(s)).map(h=>{const w=tjWords(h);return w[0]==="۞"?w.slice(1):w}),f=T.some(v=>v&&v.some(h=>h.includes("\u06E1")))?h=>h:uth;if(z!==nD||!ici())return;for(const[p,a]of V.values())if(p===s&&T[a-1]&&T[a-1].length===X.get(s)[a-1].length)T[a-1].forEach((h,i)=>{const e=MOTS.get(s+":"+a+":"+(i+1));if(e)e.innerHTML=f(h)});P.mes=0;taille()}catch(e){}}
  // la taille des lettres (--f) et des lignes (--pas) : une ligne dans la largeur, quinze dans la hauteur, comme dans le mushaf. Écran trop bas : les lettres rétrécissent un peu, puis la page défile
  // la place pour le texte, dans son cadre ; deux pages si leurs lettres restent à peu près aussi grandes que sur une seule. PLI : l'écart entre les deux pages
  const PLI=64,place0=()=>{const z=$("rcp"),d=[z,$("rcliv")].map(e=>getComputedStyle(e)),b=x=>d.reduce((t,c)=>t+(parseFloat(c[x])||0),0);return[z.clientWidth-b("paddingLeft")-b("paddingRight")-b("borderLeftWidth")*2,z.clientHeight-b("paddingTop")-b("paddingBottom")-b("borderTopWidth")*2]};
  function deux(){if(innerWidth<900)return false;const[W,H]=place0(),h=H/21.3,f=(W-PLI)/29;return W>0&&H>0&&f>=15&&Math.min(h,f)>=.8*Math.min(h,W/14.5)}
  function taille(){const r=$("rec"),z=$("rcp"),p=$("rcpa");if(!r||!z||!p)return;
    // écran large (900 et plus) : sous la barre du site (--rnh), les boutons à gauche, le mushaf au milieu, l'onglet à droite ; sinon l'onglet se pose sur la page
    const l=innerWidth>=900,N=$("nav");r.dataset.l=l?"1":"0";r.style.setProperty("--rnh",(l&&N?N.offsetHeight:0)+"px");if(PLAN&&deux()!==DB){dessine(PN);return}
    if(PLAN){const[W0,H]=place0(),W=DB?(W0-PLI)/2:W0;if(W>0&&H>0){const n=PLAN.h>10?15:9;let em=PLAN.em;
        if(!PLAN.q){if(!PLAN.mes){p.classList.add("rcme");p.style.setProperty("--f","20px");let m=0;for(const l of p.querySelectorAll(".rcl"))if(!l.classList.contains("rcban")){let x=0;for(const e of l.children)x+=e.getBoundingClientRect().width;m=Math.max(m,x)}p.classList.remove("rcme");PLAN.mes=m/20||17}em=PLAN.mes}
        let f=W/em,h=H/n;if(h>f*1.9)h=f*1.9;else if(h<f*1.42){f=Math.max(h/1.42,Math.min(f,21));h=Math.max(h,f*1.42)}
        p.style.setProperty("--f",f.toFixed(2)+"px");p.style.setProperty("--pas",h.toFixed(2)+"px");p.style.setProperty("--em",em)}}
    place()}
  // tourner la page, tout de suite ou dans un instant (ms)
  function versPage(n,ms){clearTimeout(tTour);if(vue(n)||n<1||n>604)return;const f=()=>dessine(n,PN?n>PN?1:-1:0);if(ms)tTour=setTimeout(f,ms);else f()}
  // si la page défile (écran bas), elle suit la ligne qu'on récite
  function suis(e){const z=$("rcp");if(!e||!z||z.scrollHeight<=z.clientHeight+4)return;const r=e.getBoundingClientRect(),b=z.getBoundingClientRect();if(r.top<b.top+b.height*.12||r.bottom>b.top+b.height*.72)z.scrollBy({top:r.top-b.top-b.height*.3,behavior:calme()?"instant":"smooth"})}
  const cleDe=(g,w)=>{const m=g.M[w];return m.s?cle(m):m.av0&&m.w?"b"+g.M[g.E.d0].s+":"+m.w:""};
  // le mot attendu : un fil vert sous sa place, au repos et avant le premier mot. Ensuite le dernier mot, en vert, suffit : le fil ne revient que si plus rien ne vient. Le titre dit où l'on est
  function fil(){const r=$("rec"),f=etat!=="ecoute"||!VERT||Z&&depuis(Z.vif)>5?"1":"0";if(r&&r.dataset.f!==f)r.dataset.f=f}
  function marque(k){if(k===ICI)return;const a=ICI;ICI=k;if(a)maj(a);if(k)maj(k);titre()}
  function vert(k){if(k===VERT)return;const a=VERT;VERT=k;if(a)maj(a);if(k)maj(k);fil()}
  function titre(){const t=$("rctit");if(!t)return;const[s,a]=ICI?deCle(ICI):VERT?deCle(VERT):[O.s,O.v],d=$("rccd");if(d.dataset.s!=s){d.dataset.s=s;d.firstElementChild.innerHTML=nomVec(s,1)}t.querySelector("b").textContent=L("Sourate ","Surah ")+nomS(s).fr;t.querySelector("small").textContent=`${L("Sourate","Surah")} ${s} | ${L("Verset","Verse")} ${a}`}

  /* ---- 4. la séance ----
     Z : id, n valeurs envoyées, tr trames reçues, db niveau de chaque trame, son la bobine, T les dernières trames, g le passage en cours, vif la trame du dernier mot, ent ce qui s'entend (pour chercher le passage).
     Un passage : M les mots, o sa première trame, E l'écoute, lec la leçon, z sa séance. */
  let DEP=null,REP=0,MEM=null;   // DEP : le départ de la récitation ; REP : le verset où l'on s'est arrêté (le micro y reprend) ; MEM : le départ choisi, pendant qu'on feuillette
  const ecris=(e,t,ton)=>{if(e.textContent!==t)e.textContent=t;e.hidden=!t;e.dataset.t=ton||""};
  // (v314 : sur une carte de vocabulaire, la réponse tient entre les deux boutons ; une phrase longue va dessous, SOLO.d)
  const dit=(t,ton)=>{const d=SOLO&&SOLO.d,e=SOLO?SOLO.e:$("rce");if(!e)return;const l=d&&t.length>16;if(d)ecris(d,l?t:"",ton);ecris(e,l?"":t,ton)};
  const T0=["lp",38,"i1",38,"gem",4,"taf",6,"db",1];
  function nouvelle(){const z={id:++nZ,n:0,tr:0,ids:0,e:0,c:0,db:[],son:new Bobine(),T:{},g:null,job:null,jn:[],ent:[],lu:{k:0},vif:0,lent:0,fort:-60,muet:0,fini0:0};for(let i=0;i<T0.length;i+=2)z.T[T0[i]]=new JUGE.Bande(T0[i+1],900);return z}
  // le passage à réciter ; q : ce qui a déjà été entendu ; f : on vient de finir la sourate d'avant (trame), celui-ci n'est que proposé ; flou : on l'a trouvé en route, son premier mot n'est pas sûr
  function commence(M,o,q,f,flou){const g=Z.g={M,o,nb:0,z:Z,E:new JUGE.Ecoute(M,{sep:O.sep})};g.ix=new Map(M.map((m,w)=>[cleDe(g,w),w]));g.lec=new JUGE.Lecon(g.E,{strict:O.arret,zero:O.zero,flou});Z.job=null;Z.vif=Z.tr;Z.fini0=f||0;if(q)g.E.entend(q);ouEnEst();tourne()}
  // rien n'est encore récité dans ce passage, ou il est fini ; peu : cinq mots au plus, rien ne dit encore que c’est le bon (« قُلْ » ouvre plusieurs sourates, la basmala presque toutes)
  const neuf=g=>g.lec.fini||g.lec.neuf,peu=g=>neuf(g)||g.nb<6;
  // ce que la première oreille a entendu depuis la trame t : pour reprendre l'écoute d'un peu plus tôt
  const depuisT=t=>{const b={},t0=Math.max(Z.T.lp.t0,Math.min(Z.tr,t));for(const k in Z.T)b[k]=Z.T[k].tranche(t0,Z.tr);return[t0,Z.tr>t0?b:null]};
  // un morceau de son : enregistré, mesuré, donné aux deux oreilles
  function envoie(x){if(!Z||!x.length)return;for(let i=0;i<x.length;i++){Z.e+=x[i]*x[i];if(++Z.c===TR){Z.db.push(10*Math.log10(Z.e/TR+1e-12));Z.e=Z.c=0}}Z.n+=x.length;Z.son.ajoute(x);const y=x.slice();A.postMessage({t:"son",x},[x.buffer]);B.postMessage({t:"son",x:y},[y.buffer])}
  // pendant qu'on écoute le bon mot (ou sa propre voix), les oreilles n'entendent rien
  function duMicro(x){if(etat!=="ecoute"||!x.length)return;let e=0;for(const v of x)e+=v*v;const d=10*Math.log10(e/x.length+1e-12),b=go();if(b)b.style.setProperty("--niv",Math.max(0,Math.min(1,(d+55)/40)).toFixed(2));Z.fort=Math.max(d,Z.fort-.2);if(!Z.muet)envoie(x)}
  function message(m){if(!Z||m.z!==Z.id)return;if(m.t==="trames")trames(m);else if(m.t==="entendu")entendu(m);else if(m.t==="fini"){if(Z.fini)Z.fini()}else if(m.t==="rate")panne(new Error(m.m))}
  const depuis=t=>(Z.tr-t)*TR/HZ;   // secondes depuis la trame t
  // parle-t-on ? (les n dernières trames, au-dessus du bruit de la pièce)
  const parle=(z,n)=>{const E=z.g&&z.g.E;return!!E&&z.db.slice(-n).some(d=>d>E.ba+Math.max(4,.3*(E.ha-E.ba)))};
  function trames(m){const n=m.n,b={lp:m.lp,i1:m.i1,gem:m.gem,taf:m.taf,db:new Float32Array(n)};for(let k=0;k<n;k++)b.db[k]=Z.tr+k<Z.db.length?Z.db[Z.tr+k]:-120;Z.tr+=n;for(const k in Z.T)Z.T[k].ajoute(b[k]);
    Z.lent=(Z.n-m.vus)/HZ>2.5?Z.lent+1:0;   // (l'appareil suit-il ?)
    Z.ent.push(JUGE.lit(b.lp,n,Z.lu).replace(/\|/g,""));if(Z.ent.length>60)Z.ent.shift();const g=Z.g;if(!g)return;g.E.entend(b);if(SOLO)return suisMot(g);ouEnEst();tourne();
    // rien de reconnu depuis un moment (ou pas encore, ou la sourate est finie) : où est-on dans le Coran ?
    if(!bloque()&&Z.tr%24<8&&depuis(Z.vif)>(neuf(g)?2:peu(g)?3:5))cherche(peu(g)?60:24);
    // la sourate est finie et l'on se tait : le bilan. Trois minutes sans un mot : le micro se coupe
    if(depuis(Z.vif)>180||Z.fini0&&neuf(Z.g)&&depuis(Math.max(Z.vif,Z.fini0))>5&&(!parle(Z,60)||depuis(Z.fini0)>25))setTimeout(arrete,0)}
  // la deuxième oreille écoute les mots qui viennent de finir, puis le juge tranche
  function tourne(){if(!Z||Z.job||!Z.g)return;const g=Z.g,t=g.E.travail();if(!t){if(Z.videe)Z.videe();return}const d=g.o*TR;t.a1=Math.min(t.a1,Z.n-d);Z.job={id:++Z.ids,t,g};B.postMessage({t:"ecoute",id:Z.job.id,a0:t.a0+d,a1:t.a1+d})}
  function entendu(m){const b=Z.job;if(!b||b.id!==m.id)return;Z.job=null;if(b.g===Z.g)(SOLO?jugeMot:juge)(b.g,b.g.E.rend(b.t,JUGE.examine(b.t,m)));tourne()}
  const r1=x=>Math.round((x||0)*10)/10,sec=t=>Math.round(t*TR/HZ*100)/100,estRouge=e=>/faux|oubli/.test(e);
  function juge(g,V){for(const{c,v}of V)Z.jn.push([sec(c.t0+g.o),sec(c.t1+g.o),sec(Z.tr),cle(g.M[c.w]),v,c.u||"",c.ent||"",(c.foi||[]).map(r1),(c.F||[]).map(f=>[f.r,f.v,f.k,f.c,f.a||"",r1(f.n),f.t||0,f.ms||0])]);
    // le mot coupé en appuyant sur « Arrêter » n'est pas une faute
    if(Z.parlait)V=V.filter(({c,v})=>c!==g.E.C[g.E.C.length-1]||Z.bout-(c.t1+g.o)*TR>HZ*1.5||v>=0&&v<2&&!JUGE.autreChose(c,v));
    for(const{c,v}of V)if(c.w<g.E.d0&&!JUGE.autreChose(c,v))avant(g,c,v);
    const av=g.lec.bruit,rien=g.lec.neuf,N=g.lec.recoit(V);
    // le premier mot récité est plus bas dans la page : c'est de là qu'on part
    if(rien&&N.length&&N[0].w>g.E.d0){part(g.M[N[0].w]);toutMaj()}
    N.forEach((e,i)=>{if(/juste|doute|faux|corrige/.test(e.e))g.nb++;montre(g,e,i)});
    // le petit onglet : la faute s'il y en a une, sinon le dernier mot
    const x=N.filter(e=>estRouge(e.e)).pop()||N.filter(e=>e.w!==undefined&&e.e!=="redit").pop();if(x)onglet(cleDe(g,x.w));
    if(etat==="ecoute"&&!Z.fini0&&!N.length&&g.lec.bruit>av&&(g.lec.bruit>1||bloque()))dit(L("Je n’ai pas reconnu ce mot.","I didn’t recognise that word."),"non")}
  // a'oudhou billah et la basmala, dits avant de commencer : la basmala est déjà écrite, une faute la marque
  function avant(g,c,v){const k=cleDe(g,c.w);if(!ETAT.has(k))Z.vif=Z.tr;   // (redite, ce peut être le verset 3 d'Al-Fatiha)
    const t=v===2?"faux":v?"doute":"juste",m=g.M[g.E.d0];if(neuf(g)&&!bloque())dit("");if(!k||m.a!==1||m.w!==1)return;
    if(v===2&&k.slice(-1)>1&&!ETAT.has(k.slice(0,-1)+(k.slice(-1)-1)))return;   // (un « Allah » dit en passant n'est pas la basmala)
    versPage(pageMot(k));Z.fini0=0;
    g.lec.met(c.w,t,{c,v},[]);ETAT.set(k,{c:t,g,w:c.w});if(v===2){maj(k);compte();onglet(k)}else vert(k)}
  // d'où part la récitation (tout début : c'est aussi là que « Recommencer » ramène)
  function part(m){DEB=rang(cle(m));if(!ETAT.size)DEP={s:m.s,v:m.a}}
  // le mot attendu ; la page se tourne un instant après son dernier mot. (La sourate d'après, proposée : on ne tourne pas tant qu'elle n'est pas commencée)
  function attend(){const g=Z.g,p=g&&!g.lec.fini?g.lec.pos:-1;let k=p<0?"":cleDe(g,p);if(k&&Z.fini0&&!vue(pageMot(k)))k="";if(k===ICI)return;marque(k);if(!k)return;const n=pageMot(k);if(!vue(n))versPage(n,800);else suis(MOTS.get(k))}
  function ouEnEst(){attend();fil();if(etat!=="ecoute"||Z.fini0||bloque())return;const t=depuis(Z.vif);
    if(Z.lent>=12)dit(L("Votre appareil a du mal à suivre : récitez plus lentement.","Your device is struggling to keep up: recite more slowly."),"non");
    else if(t>6&&Z.fort<-50)dit(L("Je vous entends mal : rapprochez-vous du micro.","I can barely hear you: move closer to the microphone."),"non");
    else if(t>10&&Z.fort>-40)dit(neuf(Z.g)?L("Je ne reconnais pas encore ce passage.","I don’t recognise this passage yet."):L("Je ne reconnais pas la suite. Reprenez au fil vert.","That isn’t what I was expecting. Pick up at the green line."),"non")}
  // un mot jugé s'écrit sur la page (i : son rang, quand plusieurs arrivent ensemble)
  function montre(g,c,i){if(c.fin)return finie(g);const m=g.M[c.w],k=cleDe(g,c.w),rouge=estRouge(c.e);Z.vif=Z.tr;if(g===Z.g&&!g.lec.fini)Z.fini0=0;if(!k)return;const n=pageMot(k);if(rang(k)<DEB){DEB=rang(k);toutMaj()}if(!vue(n))versPage(n);
    if(c.e==="redit"){vert(k);return}
    // déjà récité, faux, dans une écoute d'avant : la faute reste celle du premier essai
    const x=ETAT.get(k),f=x&&x.g!==g&&estFaute(x);AIDE.delete(k);ETAT.set(k,f&&!rouge?{c:"corrige",g:x.g,w:x.w}:{c:c.e,g,w:c.w});if(rouge){if(k===VERT)vert("");if(navigator.vibrate)navigator.vibrate(c.e==="oubli"?[40,60,40]:70)}else if(c.e!=="passe")vert(k);maj(k,i);compte();attend();
    dit(rouge&&O.arret?g.lec.essais[c.w]>2?L("Écoutez d’abord le mot, puis redites-le.","Listen to the word first, then say it again."):L("Redites le mot en rouge.","Say the red word again."):"",rouge?"non":"");
    if(c.e==="corrige"&&g===Z.g&&g.lec.fini)finie(g)}   // (le dernier verset, corrigé)
  // la sourate est finie. La suivante est déjà attendue, si l'on enchaîne (sauf s'il reste un mot à redire dans le dernier verset) ; si l'on se tait, trames() arrête
  function finie(g){const l=g.lec,u=g.M[l.n-1],c=l.c[l.n-1];Z.ent=[];Z.lu={k:0};if(u.s<114&&!l.e.some((e,w)=>estRouge(e)&&g.M[w].a===u.a)){const[t,b]=depuisT(c?c.t1+g.o:Z.tr);commence(JUGE.passage(REF,u.s+1,1,X.get(u.s+1).length),t,b,Z.tr)}else Z.fini0=Z.tr;
    attend();dit(L("Sourate finie. Enchaînez, ou arrêtez.","Surah finished. Carry on, or stop."))}

  // où est-on dans le Coran ? (on récite autre chose que la page affichée) Dès que c'est sûr, la page s'ouvre au bon endroit et tout ce qui a été dit depuis le début du passage est repris
  function cherche(nb){if(!RP)RP=new JUGE.Repere(REF);const E=Z.ent.slice(-nb),g=Z.g,l=g.lec,r=RP.cherche(E.join(""),g.M[Math.min(l.pos,l.n-1)]);if(!r)return;const w=g.ix.get(r.s+":"+r.a+":"+r.w),d0=w-l.pos;
    // (tout près : le juge y va tout seul)
    if(w!==undefined&&!l.fini&&d0<(l.neuf?4:13)&&d0>(l.neuf?-4:-25))return;
    let M=JUGE.passage(REF,r.s,r.a,X.get(r.s).length);const d=M.findIndex(m=>!m.av0);if(r.w>1)M=[...M.slice(0,d),...M.slice(d+r.w-1)];
    // (la basmala dite juste avant une sourate compte aussi)
    let i=0,k=0,dep=r.i;const b0=r.a===1&&r.w===1?E.join("").slice(0,r.i).lastIndexOf("بiس"):-1;if(b0>=0&&r.i-b0<40)dep=b0;while(k<E.length-1&&i+E[k].length<=dep)i+=E[k++].length;   // (le passage commence dans le bloc k : on reprend l'écoute deux blocs plus tôt)
    const x=Z.tr-(E.length-k)*8,[t0,b]=depuisT(x-16),n=pageDe(r.s,r.a);
    // on a sauté un verset ou deux : ses mots sont oubliés. Et ce qu'on avait pris pour l'ancien passage depuis ce moment-là était déjà le nouveau
    if(!peu(g)&&d0>0&&d0<41){const o=[];for(let i=l.pos;i<w-(r.w>1?3:0);i++)if(!l.e[i])l.met(i,"oubli",{},o);for(const e of o)ETAT.set(cleDe(g,e.w),{c:"oubli",g,w:e.w})}
    else for(const[y,e]of ETAT){const c=e.g===g&&l.c[e.w];if(c&&c.t0+g.o>=x-4)ETAT.delete(y)}
    if(!ETAT.has(VERT))VERT="";part(r);compte();dit("");if(vue(n))toutMaj();else versPage(n);commence(M,t0,b,0,r.w>1||k<2)}

  // le bouton du micro : prêt, en attente du moteur, à l'écoute, ou en train de finir
  function bouton(){const b=go();if(!b)return;const e=etat==="ecoute"||etat==="arret"?etat:ATT?"attente":"",t=e==="ecoute"?L("Arrêter","Stop"):e==="attente"?L("Annuler","Cancel"):SOLO?L("Dire ce mot","Say this word"):L("Réciter","Recite");b.dataset.e=e;b.disabled=e==="arret";b.setAttribute("aria-label",t);b.title=t;if(e!=="ecoute")b.style.setProperty("--niv",0);if(SOLO)return;$("rec").dataset.e=e;fil();$("rcch").hidden=e!=="ecoute"||!Z.on}
  // un seul geste : le micro s'ouvre dans le clic ; si le moteur n'est pas encore là, on l'attend et l'écoute commence toute seule
  function clic(){if(etat==="ecoute")return arrete();if(etat==="arret")return;if(ATT){ATT.ferme();ATT=null;bouton();return dit("")}
    stop();return demarre(ecoute)}
  async function demarre(suite){const mot=SOLO;let m;coupeSon();try{m=micro()}catch(e){return souci(e)}if(A&&X&&etat==="")return suite(m);
    const d=Date.now();ATT=m;bouton();avance(PCT);m.flux.catch(e=>{if(ATT===m){ATT=null;souci(e)}});
    try{await prepare()}catch(e){console.error(e);m.ferme();if(ATT===m){ATT=null;bouton();dit(L("Le moteur n’a pas pu se charger. Vérifiez votre connexion, puis réessayez.","The engine couldn’t load. Check your connection, then try again."),"non")}return}
    if(ATT!==m)return;ATT=null;if(!(mot?SOLO===mot:ici())||Date.now()-d>25000){m.ferme();bouton();return dit(mot?L("C’est prêt. Appuyez, puis dites le mot.","Ready. Press, then say the word."):L("C’est prêt. Appuyez sur le micro, puis récitez.","Ready. Press the microphone, then recite."))}
    return suite(m)}
  function ecoute(m){const z=Z=nouvelle(),d=verset(O.s,O.v);z.mic=m;etat="ecoute";MEM=null;ferme();
    // là où l'on s'était arrêté, on continue : ce verset se redit. Ailleurs, on recommence une page blanche
    if(REP===d)for(const[k,x]of ETAT){if(rang(k)>=d)x.k=1}else{ETAT.clear();DEP={s:O.s,v:O.v}}
    REP=0;AIDE.clear();VERT="";DEB=d;ICI="";const n=pageDe(O.s,O.v);if(vue(n))toutMaj();else versPage(n);compte();bouton();
    for(const w of[A,B])w.postMessage({t:"debut",z:z.id});dit("");setTimeout(()=>{if(Z===z&&etat==="ecoute"&&!z.on)dit(L("Autorisez le micro pour ce site.","Allow the microphone for this site."))},900);commence(JUGE.passage(REF,O.s,O.v,X.get(O.s).length),0);const h=$("rcch").lastElementChild;h.textContent="00:00";
    return branche(m,x=>{if(Z===z)duMicro(x)},()=>{if(Z===z&&etat==="ecoute")arrete()}).then(()=>{if(Z!==z||etat!=="ecoute")return m.ferme();z.on=true;bouton();dit(L("J’écoute, récitez.","Listening, recite."));
      const t0=Date.now();z.tic=setInterval(()=>{const s=Math.floor((Date.now()-t0)/1000),t=[Math.floor(s/60),s%60].map(x=>String(x).padStart(2,"0")).join(":");if(h.textContent!==t)h.textContent=t},250);
      // le téléphone ne s'éteint pas pendant qu'on récite
      if(navigator.wakeLock)navigator.wakeLock.request("screen").then(v=>{if(Z===z&&etat==="ecoute")z.veille=v;else v.release()}).catch(()=>{})},e=>{m.ferme();if(Z===z)souci(e)})}
  function coupe(){if(!Z)return;clearInterval(Z.tic);if(Z.mic)Z.mic.ferme();if(Z.veille){Z.veille.release().catch(()=>{});Z.veille=null}}
  // au repos : le départ choisi attend, sous son fil vert
  function repose(){DEB=verset(O.s,O.v);const k=O.s+":"+O.v+":1";if(ICI===k)titre();else marque(k);toutMaj()}
  function souci(e){coupe();Z=null;etat="";bouton();if(!SOLO)repose();const n=e&&e.name;console.warn(e);
    dit(n==="NotAllowedError"||n==="PermissionDeniedError"?L("Le micro est refusé : autorisez-le pour ce site dans votre navigateur.","Microphone access is blocked: allow it for this site in your browser.")
      :n==="SecurityError"?L("Le micro ne marche que sur l’adresse https du site.","The microphone only works on the site’s https address.")
      :n==="NotFoundError"?L("Aucun micro trouvé.","No microphone found."):L("L’écoute n’a pas pu commencer. Réessayez.","Listening couldn’t start. Please try again."),"non")}
  function panne(e){console.error(e);coupe();coupeSon();Z=null;etat="";libere();if(!SOLO){if(!ici())return;ferme();repose()}bouton();dit(L("Le moteur s’est arrêté (mémoire pleine ?). Fermez d’autres onglets, puis réessayez.","The engine stopped (out of memory?). Close other tabs, then try again."),"non")}
  // arrêter : les derniers mots finissent d'être jugés, puis le bilan
  async function arrete(){if(etat!=="ecoute")return;const z=Z;etat="arret";bouton();coupeSon();coupe();dit(L("Je termine…","Finishing…"));z.bout=z.n;const E=z.g.E;z.parlait=parle(z,4);envoie(new Float32Array(HZ/2));let n=0;
    await Promise.race([new Promise(ok=>{z.fini=()=>{if(++n===2)ok()};for(const w of[A,B])w.postMessage({t:"fin"})}),attends(8000)]);if(Z!==z)return;
    z.g.E.fin();await Promise.race([new Promise(ok=>{z.videe=ok;tourne()}),attends(8000)]);if(Z!==z)return;
    etat="";if(!ici())return;clearTimeout(tTour);dit("");
    // la prochaine fois : au verset où l'on s'est arrêté ; sourate finie, au départ
    const l=z.g.lec;if(l.fini||z.fini0){O.s=DEP.s;O.v=DEP.v;REP=0}else{if(!l.neuf){const m=z.g.M[l.pos];O.s=m.s;O.v=m.a}REP=ETAT.size?verset(O.s,O.v):0}for(const x of ETAT.values())x.k=0;garde();vert("");bouton();repose();liste(true)}
  function quitte(){quitteMot();document.documentElement.classList.remove("rcOn");removeEventListener("keydown",clavier,true);removeEventListener("resize",taille);clearTimeout(tTour);if(ATT){ATT.ferme();ATT=null}coupeSon();if(Z){coupe();Z=null}PAN=null;PN=0;PS=[];PLAN=null;MOTS=new Map();ETAT.clear();AIDE.clear();REP=0;DEP=MEM=null;ICI=VERT="";DISC=false;if(etat!=="charge")etat="";dort()}

  /* ---- 5. les explications ---- ce qu'on dit d'une faute : couleur de la règle (1 à 8, comme le lecteur), nom, conseil */
  const CONSEIL={"ء":["un coup de gorge net, tout au fond","a clean catch deep in the throat"],"ب":["les deux lèvres fermées, puis ouvertes","both lips closed, then opened"],"ت":["un « t » fin, le bout de la langue derrière les dents du haut","a thin “t”, tip of the tongue behind the upper teeth"],
    "ث":["le bout de la langue entre les dents, en soufflant, comme dans « think »","tip of the tongue between the teeth, as in “think”"],"ج":["comme « dj », le milieu de la langue contre le palais","like “j” in “jam”"],"ح":["un souffle du milieu de la gorge, sans voix et sans racler","a breath from the middle of the throat, no voice, no scraping"],
    "خ":["le haut de la gorge, en raclant un peu","the top of the throat, with a light scrape"],"د":["un « d » fin, le bout de la langue derrière les dents du haut","a thin “d”, tip of the tongue behind the upper teeth"],"ذ":["le bout de la langue entre les dents, avec la voix, comme dans « this »","tip of the tongue between the teeth with voice, as in “this”"],
    "ر":["le bout de la langue bat contre le palais, sans rouler longtemps","the tip of the tongue taps the palate, without a long roll"],"ز":["comme « z »","like “z”"],"س":["un « s » fin, qui siffle","a thin, whistling “s”"],"ش":["comme « ch »","like “sh”"],"ص":["un « s » épais : l’arrière de la langue monte vers le palais","a heavy “s”: the back of the tongue rises"],
    "ض":["un « d » épais, le bord de la langue contre les molaires du haut","a heavy “d”, the side of the tongue against the upper molars"],"ط":["un « t » épais et sans souffle, l’arrière de la langue levé","a heavy “t” with no puff of air, back of the tongue raised"],"ظ":["le bout de la langue entre les dents, avec un son épais","tip of the tongue between the teeth, with a heavy sound"],
    "ع":["le milieu de la gorge se serre, avec la voix","the middle of the throat tightens, with voice"],"غ":["le haut de la gorge, proche du « r » français","the top of the throat, close to a French “r”"],"ف":["les dents du haut touchent la lèvre du bas","the upper teeth touch the lower lip"],"ق":["un « k » du fond de la bouche, épais","a deep, heavy “k” from the back of the mouth"],
    "ك":["un « k » fin, plus en avant que ق","a thin “k”, further forward than ق"],"ل":["le bout de la langue derrière les dents du haut","tip of the tongue behind the upper teeth"],"م":["les deux lèvres fermées, le son passe par le nez","both lips closed, the sound goes through the nose"],"ن":["le bout de la langue derrière les dents du haut, le son passe par le nez","tip of the tongue behind the upper teeth, sound through the nose"],
    "ه":["un souffle léger du fond de la gorge","a light breath from deep in the throat"],"و":["les lèvres bien rondes, comme dans « oui »","lips well rounded, as in “we”"],"ي":["comme dans « yeux »","as in “yes”"]};
  const voy=c=>({a:L("« a »","“a”"),i:L("« i »","“i”"),u:L("« ou »","“oo”"),A:L("« â » (long)","long “aa”"),I:L("« î » (long)","long “ee”"),U:L("« oû » (long)","long “oo”")})[c]||c;
  const signe=c=>({a:"fatha",i:"kasra",u:"damma"})[c]||L("longue","(long)");
  // (un guillemet ou deux points ne passent pas seuls à la ligne)
  const lie=t=>t.replace(/« /g,"«\u00A0").replace(/ (?=[»:])/g,"\u00A0");
  // les règles comptées dans le bilan (JUGE les nomme) : couleur, nom
  const REGLES=()=>({naturel:[3,L("Madd naturel (2 temps)","Natural madd (2 counts)")],munfasil:[4,L("Madd séparé (munfasil)","Separated madd (munfasil)")],muttasil:[4,L("Madd lié (muttasil)","Connected madd (muttasil)")],lazim:[4,L("Madd obligatoire (lâzim, 6 temps)","Necessary madd (lazim, 6 counts)")],
    arret:[4,L("Madd de l’arrêt","Madd when stopping")],ghunna:[1,"Ghunna"],ikhfa:[5,L("Ikhfâʾ (n caché)","Ikhfa (hidden n)")],chafawi:[5,L("Ikhfâʾ des lèvres (م devant ب)","Ikhfa of the lips (م before ب)")],iqlab:[7,L("Iqlâb (n devient m)","Iqlab (n becomes m)")],idgham:[6,L("Idghâm avec ghunna","Idgham with ghunna")],
    fondu:[6,L("Idghâm (n fondu)","Idgham (merged n)")],qalqala:[2,"Qalqala"],solaire:[8,L("Lâm solaire","Sun lam")],chadda:[0,L("Chadda (lettre doublée)","Shadda (doubled letter)")],lam:[0,L("Lâm d’Allah (épais)","Lam of Allah (heavy)")],ra:[0,L("Ra épais ou fin","Heavy or light ra")]});
  // f : la faute (JUGE.verdict) ; c : le mot jugé
  function explique(f,c){const ar=x=>`<span class="ar" lang="ar">${x}</span>`,l=ar(f.c),N=REGLES(),co=x=>CONSEIL[x]?L(...CONSEIL[x]):"",con=!!CONSEIL[f.c],n=c.base?Math.max(.5,Math.round(4*f.ms/c.base)/2):0,tps=(max)=>n&&n<max?L(` (environ ${String(n).replace(".",",")} temps)`,` (about ${n} count${n===1?"":"s"})`):"";
    switch(f.r){
      case"son":if(con)return[0,L("Lettre ","Letter ")+l,f.a?L(`Vous avez dit ${ar(f.a)}. Il faut ${l} : ${co(f.c)}.`,`You said ${ar(f.a)}. It should be ${l}: ${co(f.c)}.`):L(`Elle ne s’entend pas. ${l} : ${co(f.c)}.`,`It can’t be heard. ${l}: ${co(f.c)}.`)];
        if(f.c==="ں")return[5,N.ikhfa[1],L("Le « n » caché ne s’entend pas : gardez un son dans le nez pendant 2 temps.","The hidden “n” can’t be heard: keep a sound in the nose for 2 counts.")];
        return[0,L("Voyelle ","Vowel ")+signe(f.c),f.a?L(`Vous avez dit ${voy(f.a)}. Ici, c’est ${voy(f.c)}.`,`You said ${voy(f.a)}. Here it is ${voy(f.c)}.`):L(`Le son ${voy(f.c)} ne s’entend pas.`,`The ${voy(f.c)} sound can’t be heard.`)];
      case"ajout":return[0,L("Soukoun","Sukun"),L(`Vous avez ajouté ${voy(f.a)} après ${l} : cette lettre se dit sans voyelle.`,`You added ${voy(f.a)} after ${l}: this letter has no vowel.`)];
      case"bout":return[0,L("Fin du mot","End of the word"),f.bon?L(`Vous avez fini par ${voy(f.a)}. Dites ${voy(f.bon)}, ou arrêtez-vous sur ${l}.`,`You ended with ${voy(f.a)}. Say ${voy(f.bon)}, or stop on ${l}.`):L(`Vous avez ajouté ${voy(f.a)} : ce mot s’arrête sur ${l}.`,`You added ${voy(f.a)}: this word stops on ${l}.`)];
      // (un mot dit seul : il manque son début, ou il y a une syllabe de trop)
      case"debut":return[0,L("Début du mot","Start of the word"),L(`${ar(debutDe(c,f.nb))} ne s’entend pas : le mot commence par là.`,`${ar(debutDe(c,f.nb))} can’t be heard: the word starts there.`)];
      case"avant":case"apres":{const x=enClair(f.x),y=x?ar(esc(x)):L("un son","a sound");return[0,L("En trop","Too much"),f.r==="avant"?L(`J’entends ${y} avant le mot : commencez par sa première lettre.`,`I hear ${y} before the word: start with its first letter.`):L(`J’entends ${y} après le mot : arrêtez-vous sur sa dernière lettre.`,`I hear ${y} after the word: stop on its last letter.`)]}
      case"wasl":return[8,L("Hamza de liaison (ٱ)","Connecting hamza (ٱ)"),L("Elle ne se dit pas quand on enchaîne : liez ce mot à celui d’avant.","It isn’t pronounced when you carry on: join this word to the one before.")];
      case"solaire":return[8,N.solaire[1],L(`Le ${ar("ل")} de « al- » ne se dit pas ici : on double ${l}.`,`The ${ar("ل")} of “al-” is silent here: double the ${l}.`)];
      case"fondu":return[6,N.fondu[1],L(`Le « n » qui finit le mot d’avant se fond dans ${l} : on ne doit plus l’entendre.`,`The “n” ending the previous word melts into ${l}: it shouldn’t be heard.`)];
      case"madd":{const long=f.m===1&&f.long>-18&&n>2.5&&f.t>1,d=f.m===1?["naturel",L("Tenez la voyelle 2 temps","Hold the vowel for 2 counts"),2]:f.m===2?["munfasil",O.sep===2?L("Tenez 2 temps","Hold for 2 counts"):L("Tenez 4 à 5 temps","Hold for 4 to 5 counts"),O.sep===2?2:4]:f.m===3||f.m===7?["muttasil",L("Tenez 4 à 5 temps","Hold for 4 to 5 counts"),4]:f.m===4?["lazim",L("Tenez 6 temps","Hold for 6 counts"),5.5]:["arret",L("Tenez au moins 2 temps avant de vous arrêter","Hold for at least 2 counts before stopping"),2];
        return[N[d[0]][0],N[d[0]][1],long?L(`Trop long${tps(99)}. ${d[1]}, pas plus.`,`Too long${tps(99)}. ${d[1]}, no more.`):L(`Trop court${tps(d[2])}. ${d[1]}.`,`Too short${tps(d[2])}. ${d[1]}.`)]}
      case"courte":return[0,L("Voyelle courte ","Short vowel ")+signe(f.c),L("Elle est trop longue : un seul temps, sans l’étirer.","It’s too long: one count only, don’t stretch it.")];
      case"ghunna":return[1,"Ghunna",L(`Gardez le ${l} dans le nez pendant 2 temps.`,`Hold the ${l} in the nose for 2 counts.`)];
      case"ikhfa":return[5,N.ikhfa[1],L("Ne dites pas un « n » net : cachez-le dans le nez pendant 2 temps, en préparant la lettre suivante.","Don’t say a clear “n”: hide it in the nose for 2 counts while preparing the next letter.")];
      case"iqlab":return[7,N.iqlab[1],L(`Devant ${ar("ب")}, le « n » devient un « m » léger, dans le nez, pendant 2 temps.`,`Before ${ar("ب")}, the “n” becomes a light “m” through the nose for 2 counts.`)];
      case"chafawi":return[5,N.chafawi[1],L(`Devant ${ar("ب")}, le ${ar("م")} se cache : un son léger dans le nez pendant 2 temps.`,`Before ${ar("ب")}, the ${ar("م")} is hidden: a light sound in the nose for 2 counts.`)];
      case"idgham":return[6,N.idgham[1],L(`Le « n » se fond dans ${l}, avec un son dans le nez pendant 2 temps.`,`The “n” melts into ${l}, with a sound in the nose for 2 counts.`)];
      case"chadda":return[0,N.chadda[1],L(`${l} porte une chadda : appuyez dessus, comme deux lettres de suite.`,`${l} carries a shadda: press on it, like two letters in a row.`)];
      case"double":return[0,L("Lettre simple","Single letter"),L(`Il n’y a pas de chadda sur ${l} : ne la doublez pas.`,`There is no shadda on ${l}: don’t double it.`)];
      case"qalqala":return[2,"Qalqala",f.q===2?L(`Quand on s’arrête, ${l} se dit sans voyelle : faites-la rebondir nettement.`,`When you stop, ${l} loses its vowel: give it a clear bounce.`):L(`${l} est sans voyelle : faites-la rebondir légèrement.`,`${l} has no vowel: give it a slight bounce.`)];
      case"emphase":if(f.a==="ل")return[0,N.lam[1],L("Il est épais ici : creusez la langue, bouche ronde.","It’s heavy here: hollow the tongue, round the mouth.")];return[0,N.ra[1],f.t===0?L(`${l} est fin ici : ne l’épaississez pas.`,`${l} is light here: don’t make it heavy.`):L(`${l} est épais ici : creusez la langue.`,`${l} is heavy here: hollow the tongue.`)]}
    return[0,"",""]}
  // où est le son k dans le mot écrit ? On aligne les sons attendus (u) et les lettres (avec leurs signes) : le chemin le moins cher
  const MARQUE=/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/,HAMZ="ءأإؤئآ";
  function lettres(t){const o=[];for(let i=0;i<t.length;i++){if(MARQUE.test(t[i])&&o.length&&!/[\u06E5\u06E6]/.test(t[i])&&!(t[i]==="\u0640"&&/[\u0654\u0670]/.test(t[i+1]||"")))o[o.length-1].f=i+1;else o.push({d:i,f:i+1})}for(const x of o)x.t=t.slice(x.d,x.f);return o}
  function prix(c,x){const b=x.t[0],m=x.t.slice(1);if("aiu".includes(c)){const s={a:/[\u064E\u064B]/,i:/[\u0650\u064D]/,u:/[\u064F\u064C]/}[c];return s.test(m)?0:1.5}
    if("AIU".includes(c)){if(c==="A"?/[اىٱآ]/.test(b)||/\u0670/.test(x.t)||b==="و"&&/\u0670/.test(m):c==="I"?/[يىۦ]/.test(b)||b==="ئ":/[وۥ]/.test(b)||b==="ؤ")return 0;return 1.6}
    if(c==="ء")return HAMZ.includes(b)||/[\u0654\u0655]/.test(x.t)||b==="ٱ"?0:3;if(c==="ں"||c==="ن")return b==="ن"?0:/[\u064B-\u064D]/.test(m)?.1:3;if(c==="م")return b==="م"?0:/[\u06E2\u06ED]/.test(m)?.1:3;
    if(c==="ت"||c==="ه")return b===c||b==="ة"?0:3;if(c==="ي")return/[يى]/.test(b)?0:3;return b===c?0:3}
  function trouve(t,u,k){const Y=lettres(t),n=u.length,m=Y.length;if(!m||k>=n)return null;let D=Y.map((_,j)=>j*.35+prix(u[0],Y[j]));const R=[];
    for(let i=1;i<n;i++){const N=new Array(m).fill(1e9),b=new Array(m).fill(0);for(let j=0;j<m;j++)for(let q=0;q<=j;q++){const v=D[q]+(j===q?/[aiuAIU]/.test(u[i])?0:/[\u064B-\u064D\u0651]/.test(Y[j].t)?.2:2.5:(j-q-1)*.35)+prix(u[i],Y[j]);if(v<N[j]){N[j]=v;b[j]=q}}R.push(b);D=N}
    let j=0,bm=1e9;D.forEach((v,q)=>{const z=v+(m-1-q)*.35;if(z<bm){bm=z;j=q}});const P=[j];for(let i=n-2;i>=0;i--){j=R[i][j];P.unshift(j)}return{d:Y[P[k]].d,f:Y[P[k]].f,note:bm}}
  // le début d'un mot, ses nb premiers sons, tel qu'il est écrit (« ٱلرَّ » : l'article et la lettre qu'il double vont ensemble)
  function debutZ(t,c,nb){const n=/^ٱل/.test(t)?Math.max(nb,3):nb,z=[...Array(Math.min(n,c.u.length))].map((_,k)=>trouve(t,c.u,k)).filter(Boolean);return z.length?{d:0,f:Math.max(...z.map(x=>x.f))}:null}
  const debutDe=(c,nb)=>{const z=debutZ(c.m.t,c,nb);return z?c.m.t.slice(z.d,z.f):""};
  // les lettres fautives d'un mot : où elles sont dans le mot écrit ({d,f})
  function fautives(m,c){const F=(c&&c.F||[]).filter(f=>f.v===2||!c.F.some(g=>g.v===2)),o=[];for(const f of F){const z=f.r==="wasl"?{d:0,f:1}:f.r==="solaire"?{d:1,f:2}:f.r==="debut"?debutZ(m.t,c,f.nb):f.r==="avant"||f.r==="apres"?null:c.u&&trouve(m.t,c.u,f.k);if(z&&!(z.note>5))o.push(z)}return o.sort((a,b)=>a.d-b.d)}
  // le mot écrit, ses lettres fautives marquées
  function motMarque(m,c){let o="",i=0;for(const z of fautives(m,c)){if(z.d<i)continue;o+=esc(m.t.slice(i,z.d))+`<mark>${esc(m.t.slice(z.d,z.f))}</mark>`;i=z.f}return uth(o+esc(m.t.slice(i)))}
  // ce que la deuxième oreille a entendu, en lettres arabes ordinaires (une lettre doublée prend sa chadda)
  const enClair=t=>t.replace(/ۥ/g,"و").replace(/ۦ/g,"ي").replace(/ں/g,"ن").replace(/۾/g,"م").replace(/[ڇـٲؙ۪ۜ]/g,"").replace(/([اوي])\1+/g,"$1").replace(/([ء-ي])\1+/g,"$1ّ");
  // le mot en rouge qu'on attend toujours, s'il y en a un (réglage « attendre »)
  const bloque=()=>{const g=Z&&Z.g;return etat==="ecoute"&&O.arret&&g&&!g.lec.fini&&estRouge(g.lec.e[g.lec.pos])?g:null};

  /* ---- 6. le petit onglet ---- il s'ouvre à côté de la ligne qu'on récite (petit écran : dans la moitié de la page où l'on n'est pas) et suit la voix : le dernier mot reconnu, ses lettres une à une, ses règles. Une faute y reste le temps de la lire.
     Le même cadre sert aux listes et aux réglages. PAN : ce qu'il montre, {t : mot, fautes, bilan, reglages, passage ; k le mot ; faute ; main : ouvert en touchant un mot ; de : la liste d'où l'on vient ; d quand, n mots récités depuis}. DISC : on l'a fermé, il ne revient que pour une faute */
  let PAN=null,DISC=false;
  const ic=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`,IC={son:'<path d="M8 5l11 7-11 7z"/>',voix:'<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4"/>',x:'<path d="M6 6l12 12M18 6L6 18"/>',ret:'<path d="M15 5l-7 7 7 7"/>',oui:'<path d="M5 12.5l4.500 4.500L19 7.500"/>'};
  const large=()=>$("rec").dataset.l==="1",tete=(t,o={})=>`<div class="rcfh">${o.de?`<button type="button" class="rcfx" id="rcfr" aria-label="${L("Revenir à la liste","Back to the list")}">${ic(IC.ret)}</button>`:""}<b>${t}</b>${o.q?`<small>${o.q}</small>`:""}<button type="button" class="rcfx" id="rcfx" aria-label="${L("Fermer","Close")}">${ic(IC.x)}</button></div>`;
  const met=(id,f)=>{const b=$(id);if(b)b.onclick=f};
  function pose(t,html,o={}){const z=$("rcf");if(!z)return;const ouvre=z.hidden;PAN={t,d:Date.now(),n:0,...o};z.className="rcf "+(t==="mot"?"rcmo":"rcvo")+(ouvre?" rcne":"");z.innerHTML=html;z.hidden=false;z.scrollTop=0;met("rcfx",()=>{if(etat==="ecoute"&&t==="mot"&&!o.faute&&!o.main)DISC=true;ferme()});met("rcfr",()=>o.de(true));place();if(ouvre){void z.offsetHeight;z.classList.remove("rcne")}}   // (rcne : il s'ouvre à sa place, sans glisser depuis l'ancienne)
  function ferme(){if(borne||NOEUD)coupeSon();const z=$("rcf");PAN=null;if(z){z.hidden=true;z.innerHTML=""}}
  // sa place : au milieu de la marge de droite, à la hauteur de la ligne, une pointe vers elle ; ou, sans marge, en haut ou en bas de la page
  function place(){const z=$("rcf");if(!z||z.hidden||!PAN)return;const e=PAN.k&&MOTS.get(PAN.k),r=e&&e.getBoundingClientRect(),h=z.offsetHeight,H=innerHeight,N=$("nav"),y0=(large()&&N?N.offsetHeight:0)+14,y=r?r.top+r.height/2:H/2;if(PAN.k&&!e&&z.dataset.p)return;   // (la page se dessine : on y reviendra)

    if(!large()){z.style.top="";z.dataset.p=y<H*.46?"bas":"haut";return}
    const t=Math.max(y0,Math.min(H-h-14,PAN.t==="mot"?y-Math.min(h/2,84):(H+y0-h)/2));z.style.top=Math.round(t)+"px";z.dataset.p=r&&PAN.t==="mot"&&(!DB||pageMot(PAN.k)===PN)?"cote":"";z.style.setProperty("--py",Math.round(Math.max(26,Math.min(h-26,y-t)))+"px")}
  // les lettres du mot, une par une : la couleur d'une règle sous la lettre qu'elle concerne ; une lettre fausse, en rouge
  function tuiles(m,c,rate){const Y=lettres(m.t),N=REGLES(),T=Y.map(()=>[0,false]),ou=z=>z&&!(z.note>5)?Y.findIndex(y=>z.d>=y.d&&z.d<y.f):-1;if(c&&c.u)for(const[r,v,k]of c.R||[]){const i=v<2&&N[r]&&N[r][0]?ou(trouve(m.t,c.u,k)):-1;if(i>=0&&!T[i][0])T[i][0]=N[r][0]}
    if(rate)for(const z of fautives(m,c)){const i=ou(z);if(i>=0)T[i][1]=true}
    return`<div class="rclt ar" lang="ar" dir="rtl">${Y.map((y,i)=>`<span${T[i][1]?' class="rcko"':T[i][0]?` style="--r:var(--c${T[i][0]})"`:""}>${uth(esc(y.t))}</span>`).join("")}</div>`}
  // un mot déjà jugé : ce qui va ou ne va pas, comment le corriger, de quoi l'écouter. Corrigé, il montre la faute du premier essai ; juste, ses règles vérifiées
  function carte(k,o={}){const x=ETAT.get(k);if(!x||!$("rcf"))return;const{g,w,c:e}=x,m=g.M[w],l=g.lec,bl=bloque()===g&&w===l.pos,cor=e==="corrige",c=l.c[w],p=l.p[w],F=((cor?l.pF[w]:l.F[w])||[]).slice().sort((a,b)=>b.v-a.v||a.k-b.k),dur=F.some(f=>f.v===2),rouge=estRouge(e),n=l.essais[w],N=REGLES(),li=[],vus=new Set();
    const oubli=cor?l.premier[w]==="oubli":e==="oubli"&&!l.autre[w],autre=!oubli&&(cor?!dur:!!l.autre[w])&&(cor||rouge);let sous="";
    if(oubli)li.push([0,L("Mot oublié","Missed word"),L("Vous êtes passé au suivant sans le dire.","You moved on without saying it.")]);
    else if(autre)li.push([0,L("Ce n’est pas ce mot que j’ai entendu","That’s not the word I heard"),!cor&&c&&c.ent?L("Entendu, à peu près : ","Heard, roughly: ")+`<span class="ar" lang="ar">${esc(enClair(c.ent))}</span>`:""]);
    else for(const f of F){if(dur&&f.v<2||li.length>2)continue;const y=explique(f,cor?p:c);if(!y[1]||vus.has(y[1]+y[2]))continue;vus.add(y[1]+y[2]);li.push(y)}
    const ok=!li.length&&!cor;if(cor)sous=L("Au premier essai :","On your first try:");else if(ok&&e!=="passe")for(const y of new Set((c&&c.R||[]).filter(y=>y[1]<2).map(y=>y[0])))if(N[y]&&li.length<4)li.push([N[y][0],N[y][1],""]);
    const t=rouge?etat==="ecoute"?L("À redire","Say it again"):L("À revoir","To review"):cor?L("Corrigé","Fixed"):e==="doute"?L("À surveiller","Worth watching"):e==="passe"?L("Passé","Skipped"):L("Juste","Correct"),q=n>1&&(rouge||cor)?L(n+" essais",n+" tries"):e==="doute"?L("pas sûr","not certain"):"";
    pose("mot",tete(t,{q,de:o.de})+`<p class="rcfm ar" lang="ar" dir="rtl">${autre||oubli?uth(esc(m.t)):motMarque(m,cor?p:c)}</p>${tuiles(m,autre||oubli?null:cor?p:c,!autre&&!oubli&&(rouge||cor||e==="doute"))}${sous?`<p class="rcfs">${sous}</p>`:""}
      ${li.length?`<ul class="rcli">${li.map(y=>`<li style="--r:${y[0]?`var(--c${y[0]})`:"var(--gri)"}">${ok?ic(IC.oui):"<i></i>"}<div><b>${y[1]}</b>${y[2]?`<p>${lie(y[2])}</p>`:""}</div></li>`).join("")}</ul>`:""}
      ${rouge||o.main?`<div class="rcfb"><button type="button" id="rcf1">${ic(IC.son)}${L("Écouter","Listen")}</button>${c&&c.h?`<button type="button" id="rcf2">${ic(IC.voix)}${L("Ma voix","My voice")}</button>`:""}</div>`:""}${rouge?`<div class="rcfc"><button type="button" id="rcf3">${L("C’était juste","It was right")}</button>${bl?`<button type="button" id="rcf4">${L("Passer ce mot","Skip this word")}</button>`:""}</div>`:""}`,{k,faute:rouge,...o});
    $("rcf").dataset.e=rouge?"faux":e==="doute"?"doute":"juste";if(!rouge&&!o.main)return;ecoutable(deQui(m)).catch(()=>{});met("rcf1",()=>joueMot(g,w));met("rcf2",()=>joueVoix(g,c));
    met("rcf3",()=>{const J=l.accepte(w);if(Z)Z.jn.push([sec(Z.tr),cle(m),"c'était juste"]);ETAT.set(k,{c:"juste",g,w});maj(k);ferme();if(etat==="ecoute"&&Z.g===g)J.forEach((y,i)=>montre(g,y,i));compte();if(o.de)o.de(true)});
    met("rcf4",()=>{const J=l.passe();ferme();J.forEach((y,i)=>montre(g,y,i))})}
  // ce que l'onglet montre pendant qu'on récite. Une liste ouverte, ou un mot qu'on écoute : on n'y touche pas
  function onglet(k){const x=ETAT.get(k),p=PAN;if(!x||p&&p.t!=="mot"||borne||NOEUD)return;if(estRouge(x.c)||x.c==="corrige"&&p)return carte(k);
    if(p&&(p.faute||p.main)&&++p.n<7&&Date.now()-p.d<9000)return;if(large()&&!DISC)carte(k);else if(p)ferme()}

  /* ---- 7. réécouter ---- le bon mot, dit dans son verset (Alafasy, quran.com), sinon seul ; ou sa propre voix. Pendant ce temps, les oreilles n'écoutent pas */
  const MP3=new Audio(),VERS=new Map();let borne=0,NOEUD=null,tMuet=0,nSon=0;
  // quran.com écrit « بعدما » en un mot dans trois versets, et « إل ياسين » (37:130) : après lui, ses numéros ont un de moins
  const numQ=m=>{const k={"2:181":3,"8:6":4,"13:37":8,"37:130":3}[m.s+":"+m.a];return k&&m.w>k?m.w-1:m.w};
  const ecoutable=m=>{const k=m.s+":"+m.a;if(!VERS.has(k))VERS.set(k,j(`/verses/by_key/${k}?audio=7`).then(r=>{const a=r.verse.audio,u=a.url;return{u:/^http/.test(u)?u:VB+u,sg:(a.segments||[]).map(x=>x.length>=4?{p:x[1],d:x[2],f:x[3]}:{p:x[0],d:x[1],f:x[2]})}}).catch(e=>{VERS.delete(k);throw e}));return VERS.get(k)};
  function silence(oui){clearTimeout(tMuet);if(!Z)return;const z=Z;if(oui){z.muet=1;if(etat==="ecoute"&&!(SOLO&&SOLO.r))dit(L("Écoutez…","Listen…"));return}
    tMuet=setTimeout(()=>{if(Z!==z||!z.muet)return;z.muet=0;if(etat!=="ecoute")return;envoie(new Float32Array(HZ*.4));if(!(SOLO&&SOLO.r))dit(L("À vous.","Your turn."))},250)}
  function coupeSon(){nSon++;borne=0;MP3.pause();if(NOEUD){try{NOEUD.onended=null;NOEUD.stop()}catch(e){}NOEUD=null}silence(false)}
  const auBout=()=>{if(borne&&MP3.currentTime*1000>=borne)coupeSon()};MP3.addEventListener("timeupdate",auBout);MP3.addEventListener("ended",()=>coupeSon());
  const deQui=m=>m.av0?{s:1,a:1,w:m.w}:m;
  async function joueMot(g,w){const m=deQui(g.M[w]),c=g.lec.c[w],F=g.lec.F[w]||[],joint=F.some(f=>/wasl|fondu/.test(f.r)),suite=F.some(f=>/ikhfa|idgham|iqlab|chafawi/.test(f.r)||f.m===2)||c&&!c.ap;coupeSon();silence(true);const n0=nSon,vieux=()=>n0!==nSon||!ici();
    setTimeout(()=>{if(!vieux()&&MP3.paused)coupeSon()},9000);   // (réseau trop lent : on rend le micro)
    const seul=[WB+"wbw/"+[m.s,m.a,numQ(m)].map(x=>String(x).padStart(3,"0")).join("_")+".mp3",0,0];let q=seul;
    try{const v=await Promise.race([ecoutable(m),attends(4000).then(()=>{throw 0})]),p=numQ(m),b=v.sg.find(x=>x.p===p),a=joint&&v.sg.find(x=>x.p===p-1)||b,n=suite&&v.sg.find(x=>x.p===p+1)||b;q=[v.u,Math.max(0,a.d-60),n.f+80]}catch(e){}
    const joue=([u,d,f])=>{MP3.src=u+(f?"#t="+(d/1000).toFixed(2):"");borne=f||1e9;return MP3.play()},suit=()=>{if(vieux())return;auBout();requestAnimationFrame(suit)};if(vieux())return;
    try{await joue(q)}catch(e){if(vieux())return;try{if(q===seul)throw e;await joue(seul)}catch(e){if(!vieux())coupeSon();return}}suit()}
  let CTX=null;   // (quand le micro est fermé, un lecteur à part)
  function joueVoix(g,c){if(!c||!c.h)return;coupeSon();const o=g.o*TR,x=g.z.son.lit(o+c.h[0]*320-HZ*.15,o+c.h[1]*320+HZ*.25);if(!x.length)return;const C=etat==="ecoute"?Z.mic.ctx:CTX||(CTX=new(window.AudioContext||window.webkitAudioContext)());C.resume().catch(()=>{});
    const b=C.createBuffer(1,x.length,HZ),y=b.getChannelData(0);let mx=1;for(const v of x)mx=Math.max(mx,Math.abs(v));const k=Math.min(8,.8*32767/mx)/32767;for(let i=0;i<x.length;i++)y[i]=x[i]*k;silence(true);NOEUD=C.createBufferSource();NOEUD.buffer=b;NOEUD.connect(C.destination);NOEUD.onended=()=>{NOEUD=null;silence(false)};NOEUD.start()}
  /* ---- 8. les fautes et le bilan ---- au premier essai de chaque mot : ce qui était juste, et chaque règle de tajwid */
  const estFaute=x=>x.g.lec.v[x.w]===2&&!x.g.lec.admis.has(x.w);
  function compte(){let n=0;for(const x of ETAT.values())if(estFaute(x))n++;const b=$("rcfa");if(b){b.textContent=n+" "+L(n>1?"fautes":"faute",n===1?"mistake":"mistakes");b.dataset.n=n}}
  function liste(fin){const R=new Map(),rev=[],sur=[];let n=0,bon=0;for(const[k,x]of[...ETAT].sort((a,b)=>rang(a[0])-rang(b[0]))){const l=x.g.lec,c=l.p[x.w],v=l.v[x.w];if(x.c==="passe"&&!c&&!l.essais[x.w])continue;n++;const ko=estFaute(x);if(!ko)bon++;if(ko)rev.push(k);else if(v===1)sur.push(k);
      if(c&&c.R&&!l.autre[x.w]&&!l.admis.has(x.w))for(const[r,q]of c.R){const y=R.get(r)||[0,0];y[0]++;if(q<(O.zero?1:2))y[1]++;R.set(r,y)}}
    if(fin&&!n)return dit(L("Je n’ai rien reconnu. Rapprochez-vous du micro et récitez plus lentement.","I didn’t recognise anything. Move closer to the microphone and recite more slowly."),"non");
    const N=REGLES(),T=Object.keys(N).filter(k=>R.has(k)),mots=(t,K,cl)=>K.length?`<p class="rcst">${t}</p><div class="rcms${cl}">${K.slice(0,60).map(k=>{const{g,w}=ETAT.get(k),l=g.lec,f=(l.pF[w]||[]).slice().sort((a,b)=>b.v-a.v)[0];
        return`<button type="button" data-k="${k}"><span class="ar" lang="ar">${uth(esc(g.M[w].t))}</span><small>${l.autre[w]||!f?l.premier[w]==="oubli"?L("oublié","missed"):L("autre mot","other word"):explique(f,l.p[w])[1].replace(/ \([^)]*\)/,"")}</small></button>`}).join("")}</div>`:"";
    pose(fin?"bilan":"fautes",tete(fin?L("Récitation terminée","Recitation finished"):L("Vos fautes","Your mistakes"))+(n?`<p class="rcnt"><b>${bon}</b> / ${n}<small>${L("mots sans faute","words without a mistake")}</small></p>`:"")+(mots(L("À revoir","To review"),rev,"")||`<p class="rcnb">${n?L("Aucune faute repérée. Qu’Allah l’accepte de vous.","No mistakes spotted. May Allah accept it from you."):L("Rien pour l’instant.","Nothing yet.")}</p>`)+mots(L("À surveiller","Worth watching"),sur," rcdo")
      +(T.length?`<p class="rcst">${L("Vos règles de tajwid","Your tajwid rules")}</p><ul class="rcrg">${T.map(k=>{const[a,b]=R.get(k);return`<li><span>${N[k][1]}</span><b>${b} / ${a}</b><i><i style="width:${Math.round(100*b/a)}%;background:${N[k][0]?`var(--c${N[k][0]})`:"var(--gri)"}"></i></i></li>`}).join("")}</ul>`:"")
      +(fin?`<div class="rcfb"><button type="button" id="rcrc">${L("Recommencer","Start over")}</button>${Z?`<button type="button" id="rcwav">${L("Garder ma voix","Save my voice")}</button>`:""}</div>${REP?`<p class="rcnb">${L(`Le micro reprend au verset ${O.v}.`,`The microphone picks up again at verse ${O.v}.`)}</p>`:""}`:""));
    $("rcf").querySelectorAll("[data-k]").forEach(b=>b.onclick=()=>{const k=b.dataset.k,n=pageMot(k);if(!vue(n))versPage(n);else suis(MOTS.get(k));carte(k,{main:true,de:()=>liste(fin)})});met("rcwav",exporte);
    met("rcrc",()=>{O.s=DEP.s;O.v=DEP.v;garde();blanc();ferme();repose();versPage(pageDe(O.s,O.v))})}
  // une page blanche : tout ce qui a été récité s'efface
  function blanc(){ETAT.clear();AIDE.clear();REP=0;MEM=null;VERT="";compte();toutMaj()}
  // l'enregistrement (WAV) ; le détail de ce que le juge a entendu est rangé dedans, dans un bloc à part que les lecteurs ignorent
  function wav(){const x=Z.son.lit(0,Z.son.n),J=new TextEncoder().encode(JSON.stringify({v:MOT,o:O,lu:"début s, fin s, jugé à s, mot, verdict, attendu, entendu, foi, fautes",jn:Z.jn})),pad=J.length&1,b=new ArrayBuffer(44+x.length*2+8+J.length+pad),d=new DataView(b),T=(p,s)=>{for(let i=0;i<4;i++)d.setUint8(p+i,s.charCodeAt(i))};
    T(0,"RIFF");d.setUint32(4,b.byteLength-8,true);T(8,"WAVE");T(12,"fmt ");d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,HZ,true);d.setUint32(28,HZ*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);T(36,"data");d.setUint32(40,x.length*2,true);
    for(let i=0;i<x.length;i++)d.setInt16(44+i*2,x[i],true);const p=44+x.length*2;T(p,"njah");d.setUint32(p+4,J.length,true);new Uint8Array(b,p+8,J.length).set(J);return b}
  function exporte(){if(!Z)return;const u=URL.createObjectURL(new Blob([wav()],{type:"audio/wav"})),a=document.createElement("a");a.href=u;a.download=`nahja-sourate-${O.s}.wav`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}

  /* ---- 9. l'écran ---- la barre du haut, la page, les boutons du bas */
  const ROUE='<path fill="currentColor" stroke-width="1" fill-rule="evenodd" d="M9.9 5L10.2 2.3L13.8 2.3L14.1 5L15.4 5.6L17.6 3.8L20.2 6.4L18.4 8.6L19 9.9L21.7 10.2L21.7 13.8L19 14.1L18.4 15.4L20.2 17.6L17.6 20.2L15.4 18.4L14.1 19L13.8 21.7L10.2 21.7L9.9 19L8.6 18.4L6.4 20.2L3.8 17.6L5.6 15.4L5 14.1L2.3 13.8L2.3 10.2L5 9.9L5.6 8.6L3.8 6.4L6.4 3.8L8.6 5.6ZM15.2 12a3.2 3.2 0 1 1-6.4 0a3.2 3.2 0 0 1 6.4 0z"/>',OEIL='<path fill="currentColor" stroke="none" fill-rule="evenodd" d="M12 5C6.8 5 3.2 9 1.8 12c1.4 3 5 7 10.2 7s8.8-4 10.2-7C20.8 9 17.2 5 12 5zM16.3 12a4.3 4.3 0 1 1-8.6 0a4.3 4.3 0 0 1 8.6 0z"/><circle cx="12" cy="12" r="2.3" fill="currentColor" stroke="none"/><path class="rcba" d="M4 20L20 4"/><path class="rcba" d="M4 20L20 4"/>';
  // d'où l'on récite : en choisissant une sourate, un verset, ou en touchant la page
  function choisis(s,a){if(etat==="arret")return;if(etat==="ecoute"){coupeSon();coupe();Z=null;etat="";bouton()}const autre=s!==O.s;O.s=s;O.v=Math.max(1,Math.min(X?X.get(s).length:286,a));MEM=null;garde();if(autre)blanc();if(!X)return titre();repose();versPage(pageDe(O.s,O.v));dit("")}
  // feuilleter : d = 1 la page suivante, -1 la précédente. Au repos, on récitera la page qu'on voit
  function feuillette(d){const m=d>0?PN+PS.length:PN-1;if(!X||!PN||m<1||m>604)return;const q=paire(m),n=q[0];versPage(n);if(occupe())return;MEM=MEM||{s:O.s,v:O.v};const[s,v]=q.includes(pageDe(MEM.s,MEM.v))?[MEM.s,MEM.v]:DP[n-1];O.s=s;O.v=v;garde();repose()}
  // un peu d'aide : le mot suivant, ou tout le verset, se montre en brun, sans compter comme récité
  function aide(tout){if(!X)return;let[s,a,w]=(ICI||O.s+":"+O.v+":1").split(":").map(Number);const V=X.get(s),k=()=>s+":"+a+":"+w,vu=()=>{const x=ETAT.get(k());return x&&!x.k||AIDE.has(k())},va=()=>{if(++w>V[a-1].length){w=1;a++}};
    while(a<=V.length&&vu())va();if(a>V.length)return;const a0=a,n=pageDe(s,a);do{AIDE.add(k());maj(k());va()}while(tout&&a===a0);versPage(n)}
  function reglages(){const l=(id,on,t,d)=>`<div class="rcrl">${tgl(id,on,t)}${d?`<small>${d}</small>`:""}</div>`;
    pose("reglages",tete(L("Réglages","Settings"))+l("rcr1",O.arret,L("Attendre que je corrige","Wait until I fix it"),L("Après une faute, la page n’avance plus tant que le mot n’est pas redit juste.","After a mistake, the page stops until the word is said right."))+l("rcr2",O.zero,L("Zéro tolérance","Zero tolerance"),L("Le moindre doute compte comme une faute.","The slightest doubt counts as a mistake."))
      +l("rcr3",O.sep===2,L("Madd séparé en 2 temps","Separated madd with 2 counts"),L("Si vous récitez ainsi. Sinon : 4 à 5 temps.","If that’s how you recite. Otherwise: 4 to 5 counts."))+l("rcr4",O.cou,L("Couleurs du tajwid","Tajwid colours"),L("La page s’écrit alors avec une autre police.","The page is then written in another font."))
      +`<p class="rcnb">${L("Lecture Hafs. Votre voix reste sur votre appareil. Ce n’est qu’une machine : elle peut se tromper, et entend mal si un ر est assez épais. Faites confirmer votre récitation par un professeur.","Hafs reading. Your voice stays on your device. This is only a machine: it can be wrong, and can’t reliably hear whether a ر is heavy enough. Have a teacher confirm your recitation.")}</p>`);
    const r=(id,lu,f)=>met(id,()=>{f();garde();const b=$(id);b.classList.toggle("on",lu());b.setAttribute("aria-checked",lu())}),lec=()=>Z&&Z.g&&Z.g.lec.o;
    r("rcr1",()=>O.arret,()=>{O.arret=!O.arret;if(lec())lec().strict=O.arret});r("rcr2",()=>O.zero,()=>{O.zero=!O.zero;if(lec())lec().zero=O.zero});r("rcr3",()=>O.sep===2,()=>{O.sep=O.sep===2?4:2});r("rcr4",()=>O.cou,()=>{O.cou=!O.cou;dessine(PN||1)})}
  function passage(){if(!X)return;const n=X.get(O.s).length,N=nomS(O.s),va=a=>{choisis(O.s,a);passage()};
    pose("passage",tete(L("D’où récitez-vous ?","Where do you start?"))+`<button type="button" class="rcsu" id="rcsu"><b>${O.s}. ${esc(String(N.fr))}</b><span class="ar" lang="ar">${N.ar}</span>${ic('<path d="M6 9l6 6 6-6"/>')}</button><div class="rcve"><label for="rcv0">${L("Verset","Verse")}</label><button type="button" id="rcv1" aria-label="${L("Verset précédent","Previous verse")}">−</button><input id="rcv0" type="number" inputmode="numeric" min="1" max="${n}" value="${O.v}"><button type="button" id="rcv2" aria-label="${L("Verset suivant","Next verse")}">+</button><small>/ ${n}</small></div>
      <p class="rcnb">${L("Vous pouvez aussi toucher un verset sur la page. Et si vous récitez un autre passage, la page s’y ouvre toute seule.","You can also tap a verse on the page. And if you recite another passage, the page opens there by itself.")}</p>`);
    met("rcsu",sourates);met("rcv1",()=>va(O.v-1));met("rcv2",()=>va(O.v+1));$("rcv0").onchange=e=>va(Math.round(+e.target.value)||1)}
  const sourates=()=>choixSourate(s=>{choisis(s,1);if(PAN&&PAN.t==="passage")passage()},O.s).catch(()=>dit(L("La liste des sourates n’a pas pu se charger.","The surah list couldn’t load."),"non"));
  // le clavier : espace = le micro, échap = fermer l'onglet ou arrêter, flèches = tourner la page (vers la gauche : la suivante)
  function clavier(e){const o=$("ov");if(!ici()||o&&!o.hidden||e.ctrlKey||e.altKey||e.metaKey)return;const a=document.activeElement,pris=()=>{e.preventDefault();e.stopImmediatePropagation()};
    if(e.key==="Escape"){if(PAN){pris();ferme()}else if(etat==="ecoute"){pris();arrete()}return}if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))return;
    if(e.code==="Space"&&!(a&&a.closest(".rec"))){pris();if(!e.repeat)clic()}else if(e.key==="ArrowLeft"||e.key==="ArrowRight"){pris();feuillette(e.key==="ArrowLeft"?1:-1)}}
  function page(s){leave("reciter");document.documentElement.classList.add("rcOn");clearTimeout(repos);if(s>=1&&s<=114&&s!==O.s){O.s=s;O.v=1}if(!(O.s>=1&&O.s<=114))O.s=O.v=1;const h=typeof H_PREC!=="undefined"&&H_PREC&&!/^#reciter/.test(H_PREC)?H_PREC:"#",b=(id,cl,t,d)=>`<button type="button" class="${cl}" id="${id}" aria-label="${t}" title="${t}">${ic(d)}</button>`;
    app.innerHTML=`<div class="rec" id="rec" data-e="" data-l="1"><p class="ret"><a href="#">${L("Accueil","Home")}</a></p><div class="rcec">
      <div class="cds rccd" id="rccd" aria-hidden="true"><span class="ar"></span></div><div class="rch"><span><a class="rcic" href="${esc(h)}" aria-label="${L("Quitter","Leave")}" title="${L("Quitter","Leave")}">${ic('<path d="M19 12H5.500M11.500 6l-6 6 6 6"/>')}</a>${b("rclo","rcic",L("Chercher une sourate","Find a surah"),'<circle cx="10.500" cy="10.500" r="6"/><path d="M15 15l5.500 5.500"/>')}</span>
        <button type="button" class="rctit" id="rctit" title="${L("Choisir d’où l’on récite","Choose where to start")}"><span><b></b><small></small></span>${ic('<path d="M8 9.500l4-4 4 4M8 14.500l4 4 4-4"/>')}</button><span>${b("rcre","rcic",L("Réglages","Settings"),ROUE)}</span></div>
      <div class="rcp" id="rcp"><div class="rcliv cadre" id="rcliv"><div class="rcpa" id="rcpa" dir="rtl" lang="ar"></div></div></div>${b("rcs1","rcpg",L("Page suivante","Next page"),'<path d="M15 5l-7 7 7 7"/>')}${b("rcs2","rcpg",L("Page précédente","Previous page"),'<path d="M9 5l7 7-7 7"/>')}
      <div class="rcbl"><div class="rcmsg"><span class="rcch" id="rcch" hidden><i></i><span>00:00</span></span><span class="rcch" id="rce" role="status" hidden></span></div>
        <div class="rcpi"><button type="button" class="rcpl" id="rcfa" data-n="0"></button><div class="rcgr">${b("rcoe","rcpe",L("Voir le texte","Show the text"),OEIL)}${b("rca1","rcpe",L("Voir le mot suivant","Show the next word"),'<path d="M14.500 6l-6 6 6 6"/>')}${b("rca2","rcpe",L("Voir le verset suivant","Show the next verse"),'<path d="M12 6l-6 6 6 6M18 6l-6 6 6 6"/>')}</div></div>
        <button type="button" class="rcgo" id="rcgo"><i></i>${ic(IC.voix)}</button></div></div><div class="rcf" id="rcf" hidden></div></div>`;
    const R=$("rec"),oeil=()=>{$("rcoe").setAttribute("aria-pressed",O.oeil);$("rcpa").classList.toggle("rcvis",O.oeil)};R.addEventListener("click",e=>{const x=e.target.closest("button");if(x&&e.detail&&document.activeElement===x)x.blur()});   // (après un clic, espace doit rester le micro)
    met("rclo",sourates);met("rctit",()=>PAN&&PAN.t==="passage"?ferme():passage());met("rcre",()=>PAN&&PAN.t==="reglages"?ferme():reglages());met("rcfa",()=>PAN&&/fautes|bilan/.test(PAN.t)?ferme():liste(!occupe()&&ETAT.size>0));met("rcgo",clic);met("rcs1",()=>feuillette(1));met("rcs2",()=>feuillette(-1));
    met("rcoe",()=>{O.oeil=!O.oeil;garde();oeil()});met("rca1",()=>aide(false));met("rca2",()=>aide(true));
    // toucher la page : un mot écrit → son explication ; au repos, un verset → c'est de là qu'on récitera. Glisser le doigt : tourner la page
    const P=$("rcp");let x0=0,y0=0,gl=false;P.addEventListener("pointerdown",e=>{x0=e.clientX;y0=e.clientY;gl=false});P.addEventListener("pointerup",e=>{const dx=e.clientX-x0;if(e.pointerType!=="mouse"&&Math.abs(dx)>50&&Math.abs(dx)>2*Math.abs(e.clientY-y0)){gl=true;feuillette(dx>0?1:-1)}});
    P.onclick=e=>{if(gl){gl=false;return}const w=e.target.closest(".rcw"),k=w&&w.dataset.k,n=e.target.closest(".rcn");if(k&&w.classList.contains("vu"))return carte(k,{main:true});if(PAN&&!occupe()&&PAN.t!=="passage")return ferme();if(!occupe()&&(k||n)&&!(k&&k[0]==="b")){const[s,a]=k?deCle(k):n.dataset.v.split(":").map(Number);choisis(s,a);if(PAN)passage()}};
    addEventListener("keydown",clavier,true);addEventListener("resize",taille);taille();oeil();bouton();compte();titre();
    chap().then(c=>{CH=c;if($("rec")!==R)return;titre();}).catch(()=>{});
    base().then(()=>{if($("rec")!==R)return;O.v=Math.max(1,Math.min(O.v,X.get(O.s).length));repose();dessine(pageDe(O.s,O.v));if(!occupe())dit(L("Appuyez sur le micro, puis récitez.","Press the microphone, then recite."));if(O.pret===MOT&&!A&&etat!=="charge")prepare().catch(e=>console.warn(e))},
      ()=>{if($("rec")===R)dit(L("La page n’a pas pu se charger. Vérifiez votre connexion.","The page couldn’t load. Check your connection."),"non")})}

  /* ---- 10. un mot seul ---- (v312) le micro de la fenêtre du mot, et (v314) celui des cartes de vocabulaire (99 noms, 50 mots : pratique.js). On dit le mot, il est jugé comme sur la page, avec les mêmes oreilles (JUGE.seul : un mot sans ses voisins, comme à l'arrêt ou avec sa voyelle de fin).
     Juste : le micro se ferme. Faux : on dit pourquoi, les lettres fausses rougissent dans le mot affiché, et le micro reste ouvert pour recommencer.
     mot(z, q) : z la ligne du micro (.dism : la réponse, .disb : le bouton ; .disd, s'il y en a une : les explications, à part). Un deuxième appel arrête.
     q : le mot, ou ; l'élément où il est écrit. Le mot : s, a, p sa place dans le Coran (numéro de quran.com), nu s'il est montré sans sa voyelle de fin ; ou t, un texte avec ses voyelles ; ou lus, plusieurs lectures d'un même mot écrit (« مِنْ / مَنْ ») : en dire une suffit.
     Un essai = un passage {M, k la lecture, o, E, V les mots jugés, vx trames où l'on parle, ca trames de silence depuis, mieux la meilleure lecture d'avant, clos : son verdict est donné} */
  function mot(z,q){if(SOLO&&SOLO.z===z){if(etat==="ecoute")return arreteMot();if(etat==="arret")return;if(ATT){ATT.ferme();ATT=null;bouton();return dit("")}}else{quitteMot();SOLO={z,q,e:z.querySelector(".dism"),d:z.querySelector(".disd"),b:z.querySelector(".disb"),r:0}}
    clearTimeout(repos);for(const a of VOIX())a.pause();dit("");SOLO.r=0;blanchit(q.ou);return demarre(ecouteMot)}
  const VOIX=()=>[typeof wa==="undefined"?null:wa,typeof au==="undefined"?null:au].filter(Boolean);
  // pendant que la fenêtre fait entendre le mot, les oreilles n'écoutent pas
  for(const a of VOIX()){a.addEventListener("playing",()=>{if(SOLO)silence(true)});for(const n of["pause","ended","error"])a.addEventListener(n,()=>{if(SOLO)silence(false)})}
  // ce que le juge attend
  function attendu(q){if(q.t)return JUGE.libre(q.t);const[u,v]=JUGE.nosMots(q.s,q.a,q.p),M=JUGE.seul(REF,q.s,q.a,u,v);if(q.nu&&M.length)M[M.length-1].nu=1;return M}
  function ecouteMot(m){const z=Z=nouvelle(),q=SOLO.q;z.mic=m;etat="ecoute";SOLO.L=(q.lus||[q]).map(attendu);for(const w of[A,B])w.postMessage({t:"debut",z:z.id});essai(0);bouton();
    setTimeout(()=>{if(Z===z&&etat==="ecoute"&&!z.on)dit(L("Autorisez le micro pour ce site.","Allow the microphone for this site."))},900);
    return branche(m,x=>{if(Z===z)duMicro(x)},()=>{if(Z===z&&etat==="ecoute")arreteMot()}).then(()=>{if(Z!==z||etat!=="ecoute")return m.ferme();z.on=true;dit(L("Dites le mot.","Say the word."))},e=>{m.ferme();if(Z===z)souci(e)})}
  // un nouvel essai, à partir de la trame o ; av : l'écoute d'avant (elle connaît déjà le bruit de la pièce)
  function essai(o,b,av,k=0,mieux=null){const M=SOLO.L[k],g=Z.g={M,k,mieux,o,z:Z,V:[],vx:0,ca:0,vu:0,E:new JUGE.Ecoute(M,{sep:O.sep,seul:1})};if(av){g.E.ba=av.ba;g.E.ha=av.ha}g.ba=g.E.ba;g.ha=g.E.ha;Z.job=null;if(b){g.E.entend(b);suisMot(g)}}
  const enVoix=(E,d)=>d>-50&&d>E.ba+Math.max(8,.5*(E.ha-E.ba));   // une trame où l'on parle
  function suisMot(g){const E=g.E;for(;g.vu<E.n;g.vu++)if(enVoix(E,Z.db[g.o+g.vu])){g.vx++;g.ca=0;Z.vif=Z.tr}else g.ca++;
    tourne();if(Z.g!==g||etat!=="ecoute")return;
    // on a parlé, puis une seconde de silence, et rien n'est sorti : le suiveur doit trancher (fin) ; s'il ne trouve rien, ce n'était pas ce mot
    if(g.vx>7&&g.ca>25&&!Z.job&&E.C.every(c=>c.fini)){if(!g.fin){g.fin=true;if(E.fin().length)return tourne()}verdictMot(g)}
    else if(depuis(Z.vif)>12){if(!SOLO.r)dit(Z.fort<-50?L("Je vous entends mal : rapprochez-vous du micro.","I can barely hear you: move closer to the microphone."):L("Je n’ai rien entendu.","I didn’t hear anything."),"non");finMot()}}
  function jugeMot(g,V){for(const{c,v}of V)g.V[c.w]={c,v:O.zero&&v===1?2:v};if(V.length&&g.V[g.M.length-1])verdictMot(g)}
  // R les mots jugés ; v : 0 juste, 1 presque, 2 faux, 3 autre chose ; n : le poids des fautes, pour choisir entre deux lectures
  function bilanMot(g){const R=g.M.map((m,w)=>g.V[w]||null),autre=R.some(x=>!x||JUGE.autreChose(x.c,x.v,1)),v=autre?3:Math.max(...R.map(x=>x.v));return{g,R,v,n:R.reduce((t,x)=>t+(x?(x.c.F||[]).reduce((u,f)=>u+f.v,0):9),0)}}
  function verdictMot(g){g.clos=true;let b=bilanMot(g);const m=g.mieux;if(m&&(m.v<b.v||m.v===b.v&&m.n<=b.n))b=m;
    // ce n'est pas cette lecture : la suivante réécoute le même son
    if(b.v&&g.k+1<SOLO.L.length)return essai(...depuisT(g.o),{ba:g.ba,ha:g.ha},g.k+1,b);
    const{R,v}=b,autre=v===3,L0=R.filter(Boolean),d=L0.length?L0[L0.length-1].c:null,ent=L0.map(x=>enClair(x.c.ent||"")).join(" ").trim(),li=[],vus=new Set(),e=SOLO.e,p=SOLO.d,inconnu=L("Je n’ai pas reconnu ce mot.","I didn’t recognise that word.");
    if(autre)li.push(p?inconnu:"",ent?L("Entendu, à peu près : ","Heard, roughly: ")+`<span class="ar" lang="ar">${esc(ent)}</span>`:"");
    // (une lettre fausse : on ne lui reproche rien d'autre, ni chadda, ni rebond)
    else for(const x of R){const F=x.c.F||[],pas=new Set(F.filter(f=>f.r==="son"&&f.v===2).map(f=>f.k));for(const f of F.slice().sort((a,b)=>b.v-a.v||a.k-b.k)){if(f.v<Math.min(v,F.reduce((m,y)=>Math.max(m,y.v),0))||li.length>2||pas.has(f.k)&&!/^(son|debut|avant|apres)$/.test(f.r))continue;const y=explique(f,x.c);if(!y[1]||vus.has(y[1]))continue;vus.add(y[1]);li.push(`<i style="--r:${y[0]?`var(--c${y[0]})`:"var(--mute)"}"></i><b>${y[1]}</b> ${lie(y[2])}`)}}
    const trop=r=>L0.some(x=>(x.c.F||[]).some(f=>f.r===r))?25:0,son=d&&d.h?{h:[(L0[0].c.h?L0[0].c.h[0]:d.h[0])-trop("avant"),d.h[1]+trop("apres")]}:null,ton=["oui","peu","non","non"][v],voix=son&&(v||!p)?`<button type="button" class="disv">${ic(IC.son)}${L("Ma voix","My voice")}</button>`:"",ul=li.some(Boolean)?`<ul class="disl">${li.filter(Boolean).map(x=>`<li>${x}</li>`).join("")}</ul>`:"";
    SOLO.r=1;e.hidden=false;e.dataset.t=ton;e.innerHTML=`<b class="dist">${[L("Juste","Correct"),L("Presque","Almost"),L("À redire","Say it again"),p?L("À redire","Say it again"):inconnu][v]}</b>`+(p?"":voix+ul);
    if(p){p.innerHTML=ul+voix;p.hidden=!p.innerHTML;p.dataset.t=ton}
    if(voix)(p||e).querySelector(".disv").onclick=()=>joueVoix(b.g,son);rougit(SOLO.q.ou,autre?[]:R,v,b.g.k);if(v===2&&navigator.vibrate)navigator.vibrate(70);
    if(etat!=="ecoute")return;if(!v)return finMot();const o=d?b.g.o+Math.max(d.t1,d.tait||0):Z.tr;essai(...depuisT(Math.min(o,Z.tr)),g.E)}
  // les lettres fausses, dans le mot affiché, par-dessus ses couleurs
  function blanchit(el){if(!el)return;for(const k of el.querySelectorAll("mark"))k.replaceWith(...k.childNodes);el.normalize()}
  // (k : la lecture jugée, quand le mot en montre plusieurs, « مِنْ / مَنْ »)
  function rougit(el,R,v,k){blanchit(el);if(!el||!v)return;const t=el.textContent,plus=SOLO.L.length>1;let P=[];if(plus||R.length>1){const r=/[^\s/]+/g;let x;while((x=r.exec(t)))P.push([x.index,x.index+x[0].length]);if(plus)P=P.slice(k,k+1)}else P.push([0,t.length]);if(P.length!==R.length)return;const Q=[];
    R.forEach((x,i)=>{for(const z of fautives({t:t.slice(...P[i])},x.c))Q.push([P[i][0]+z.d,P[i][0]+z.f])});
    for(const[a,b]of Q){const w=document.createTreeWalker(el,4),N=[];let i=0;while(w.nextNode()){const n=w.currentNode,d=Math.max(a-i,0),f=Math.min(b-i,n.data.length);i+=n.data.length;if(f>d&&!n.parentNode.closest("mark"))N.push([n,d,f])}
      for(const[n,d,f]of N){const r=document.createRange(),k=document.createElement("mark");k.className=v===1?"dmo":"";r.setStart(n,d);r.setEnd(n,f);r.surroundContents(k)}}}
  // arrêter soi-même : ce qui vient d'être dit finit d'être jugé (v : la voix, même celle que les oreilles n'ont pas encore eue)
  async function arreteMot(){if(etat!=="ecoute")return;const z=Z,s=SOLO,g=z.g;coupe();const v=g.vx+z.db.slice(g.o+g.vu).filter(d=>enVoix(g.E,d)).length;if(!z.on||!(v>4||g.E.C.some(c=>!c.fini)||z.job))return finMot();etat="arret";bouton();envoie(new Float32Array(HZ/2));let n=0;
    await Promise.race([new Promise(ok=>{z.fini=()=>{if(++n===2)ok()};for(const w of[A,B])w.postMessage({t:"fin"})}),attends(5000)]);if(Z!==z||SOLO!==s)return;
    // (plusieurs lectures : l'une après l'autre)
    for(let i=0;i<s.L.length;i++){const g=z.g;if(!g||g.clos)break;if(!g.fin){g.fin=true;g.E.fin()}await Promise.race([new Promise(ok=>{z.videe=ok;tourne()}),attends(5000)]);if(Z!==z||SOLO!==s)return;if(z.g===g&&!g.clos&&(!s.r||g.k||g.V.length))verdictMot(g)}
    finMot()}
  function finMot(){coupe();etat="";if(Z)Z.g=Z.job=null;if(SOLO){if(!SOLO.r&&SOLO.e.dataset.t!=="non")dit("");bouton()}dort()}
  // la fenêtre se ferme, ou montre un autre mot
  function quitteMot(){if(!SOLO)return;if(ATT){ATT.ferme();ATT=null}const s=SOLO;coupeSon();if(etat!=="charge")etat="";bouton();dit("");SOLO=null;blanchit(s.q.ou);if(Z){coupe();Z=null}dort()}

  return{page,quitte,mot,quitteMot,_:{O,Reech,Bobine,trouve,explique,motMarque,lettres,plan:n=>plan(n),pageDe:(s,a)=>pageDe(s,a),etats:ETAT,Z:()=>Z,PAN:()=>PAN,PN:()=>PN,etat:()=>etat,wav}};
})();
