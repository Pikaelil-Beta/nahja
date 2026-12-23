/* ----- réciter (v305, #reciter) ----- on récite au micro : un mot ne s'écrit que s'il a vraiment été reconnu, et juste. Un mot faux, oublié, ou dit sans sa règle de tajwid devient rouge, et on le redit.
   Deux « oreilles » écoutent dans le navigateur, chacune dans son worker (lib/tilawa/oreille.js) ; reciter-juge.js (JUGE) tranche, à partir de ce qu'elles entendent. La voix ne quitte jamais l'appareil.
   Ici : le micro, l'enregistrement (pour se réécouter), la page, les explications et le bilan. Texte du Coran : lib/tilawa/ref-v3.json (Tanzil). Les deux modèles (48 Mo) se téléchargent une fois, quand on le demande.
   Chargé à la demande avec reciter-juge.js (chargeREC, index.html). Utilise $, L, esc, app, retour, nv, chap, choixSourate, nAr, stop, leave, mtajw, tjWords, tgl, j, VB, WB d'index.html.
   1 les réglages et le chargement · 2 le micro · 3 la page de texte · 4 la séance · 5 les explications · 6 réécouter · 7 le bilan · 8 la page.
   REC.page(sourate) : la page ; REC.quitte() : couper le micro (appelé par leave()). */
const REC=(()=>{
  /* ---- 1. les réglages et le chargement ---- m façon (sourate, libre), s sourate, v verset, txt texte en filigrane, tj couleurs du tajwid, ex exigence (souple, strict, zero), sep temps du madd séparé, pret : moteur déjà téléchargé */
  const CLE="nahja-reciter",MOT=305,O=Object.assign({m:"sourate",s:1,v:1,txt:false,tj:true,ex:"strict",sep:4,pret:0},(()=>{try{return JSON.parse(localStorage.getItem(CLE))||{}}catch(e){return{}}})());
  const garde=()=>{try{localStorage.setItem(CLE,JSON.stringify(O))}catch(e){}};
  const HZ=16000,TR=640;   // 16 000 valeurs par seconde ; une trame = 640 valeurs = 40 ms
  let REF=null,X=null,RP=null,CH=null,A=null,B=null,pBase=null,pMot=null,etat="",Z=null,MOTS=new Map(),defil=0,nZ=0,repos=0;
  const ici=()=>/^#reciter/.test(location.hash)&&!!$("rcp"),attends=ms=>new Promise(ok=>setTimeout(ok,ms));
  const base=()=>pBase||(pBase=fetch("lib/tilawa/ref-v3.json").then(r=>{if(!r.ok)throw 0;return r.json()}).then(r=>{X=new Map();for(const y of r.ayahs){if(!X.has(y.s))X.set(y.s,[]);X.get(y.s)[y.a-1]=y.w}REF=r}).catch(e=>{pBase=null;throw e}));
  // une oreille : son worker, prêt quand le modèle est là
  const oreille=(role,suivi)=>new Promise((ok,ko)=>{const w=new Worker("lib/tilawa/oreille.js",{type:"module"}),non=e=>{w.terminate();ko(e)};w.onerror=non;
    w.onmessage=({data:m})=>{if(m.t==="avance")suivi(m.n,m.total);else if(m.t==="pret")ok(w);else if(m.t==="rate")non(new Error(m.m))};w.postMessage({t:"charge",role,wasm:new URL("lib/tilawa/ort-1.30.0/",document.baseURI).href})});
  function moteur(){if(pMot)return pMot;const P=[[0,25e6],[0,23e6]],voit=k=>(n,t)=>{P[k]=[n,t];const b=$("rcbar");if(!b)return;const f=Math.round(100*(P[0][0]+P[1][0])/(P[0][1]+P[1][1]));b.hidden=false;b.firstElementChild.style.width=f+"%";b.setAttribute("aria-valuenow",f)};
    const W=[oreille("suit",voit(0)),oreille("juge",voit(1))];return pMot=Promise.all(W).then(([a,b])=>{A=a;B=b;A.onmessage=e=>message(e.data);B.onmessage=e=>message(e.data);A.onerror=B.onerror=panne;O.pret=MOT;garde()}).catch(e=>{pMot=null;W.forEach(p=>p.then(w=>w.terminate(),()=>{}));throw e})}
  // les deux modèles pèsent dans la mémoire : on les rend deux minutes après avoir quitté l'onglet
  function libere(){for(const w of[A,B])if(w)w.terminate();A=B=pMot=null}
  function dort(){clearTimeout(repos);repos=setTimeout(()=>{if(!ici())etat==="charge"?dort():libere()},120000)}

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

  /* ---- 3. la page de texte ---- un mot = « sourate:verset:mot » (MOTS : sa case sur la page) */
  const cle=m=>m.s+":"+m.a+":"+m.w,nomS=s=>{const c=CH&&CH[s-1];return c?{ar:c.name_arabic,fr:c.name_simple}:{ar:"",fr:L("Sourate ","Surah ")+s}};
  const section=s=>{let z=$("rcs"+s);if(z)return z;const n=nomS(s);z=document.createElement("section");z.id="rcs"+s;z.className="rcs";z.dataset.s=s;
    z.innerHTML=`<h2 class="rct"><span class="ar" lang="ar">${n.ar}</span><small>${s}. ${esc(n.fr)}</small></h2><p class="rctx ar" lang="ar" dir="rtl"></p>`;
    const ap=[...$("rcp").querySelectorAll(".rcs")].find(x=>+x.dataset.s>s);$("rcp").insertBefore(z,ap||null);return z};
  const versetHTML=(s,a)=>`<span class="rcv" data-a="${a}">${X.get(s)[a-1].map((m,i)=>`<span class="rcm" data-k="${s}:${a}:${i+1}">${m}</span>`).join(" ")} <span class="rcn">${nAr(a)}</span></span> `;
  // la basmala, en tête de sourate : elle s'écrit si on la dit, sans être exigée (ses mots : « b36:1 »…)
  const basmala=s=>s===1||s===9?"":`<p class="rcba ar" lang="ar" dir="rtl">${X.get(1)[0].map((m,i)=>`<span class="rcm" data-k="b${s}:${i+1}">${m}</span>`).join(" ")}</p>`,enTete=s=>{const z=section(s);if(!z.querySelector(".rcba"))z.firstElementChild.insertAdjacentHTML("afterend",basmala(s));note(z)};
  const note=z=>z.querySelectorAll(".rcm").forEach(e=>MOTS.set(e.dataset.k,e));
  // les couleurs du tajwid, celles du lecteur : le texte colorié de quran.com, quand ses mots tombent juste sur les nôtres
  async function couleurs(s){const met=(W,N,deb)=>{if(N&&W&&W.length===N.length)W.forEach((h,k)=>{const e=MOTS.get(deb+(k+1));if(e&&!e.dataset.tj){e.dataset.tj=1;e.innerHTML=h}})};
    try{const V=(await mtajw(s)).map(tjWords);if(!ici())return;V.forEach((W,i)=>met(W,X.get(s)[i],s+":"+(i+1)+":"));if(MOTS.has("b"+s+":1"))met(tjWords((await mtajw(1))[0]),X.get(1)[0],"b"+s+":")}catch(e){}}
  // un verset arrive sur la page, à sa place (récitation libre)
  function pose(s,a){if(MOTS.has(s+":"+a+":1"))return false;const p=section(s).querySelector(".rctx"),t=document.createElement("template");t.innerHTML=versetHTML(s,a);
    const v=t.content.firstElementChild,ap=[...p.children].find(x=>+x.dataset.a>a);p.insertBefore(t.content,ap||null);note(v);return true}
  function vide(){MOTS=new Map();const p=$("rcp");p.innerHTML="";p.classList.toggle("txt",O.txt);p.classList.toggle("tjon",O.tj);$("rcb").innerHTML="";ferme();
    if(O.m==="sourate"&&X){section(O.s).querySelector(".rctx").innerHTML=X.get(O.s).map((_,i)=>i+1>=O.v?versetHTML(O.s,i+1):"").join("");if(O.v===1)enTete(O.s);note(p);couleurs(O.s)}
    else if(O.m==="libre")p.innerHTML=`<p class="rcvide">${L("Récitez un passage du Coran : dès que je sais où vous êtes, il s’écrit ici.","Recite any passage of the Quran: as soon as I know where you are, it writes itself here.")}</p>`}
  const cleDe=(g,w)=>{const m=g.M[w];return m.s?cle(m):m.av0&&m.w?"b"+g.M[g.E.d0].s+":"+m.w:""},caseDe=(g,w)=>g&&g.M[w]?MOTS.get(cleDe(g,w)):null;
  // la page suit, sans gêner : au plus deux fois par seconde (vite : tout de suite), et seulement si le mot sort de l'écran ou passe sous la barre du bas ; il revient au quart de l'écran (scroll-margin, CSS)
  function suis(e,vite){if(!e||!vite&&Date.now()-defil<500)return;const r=e.getBoundingClientRect(),b=document.querySelector(".rcbas").getBoundingClientRect();if(r.top<innerHeight*.12||r.bottom>Math.min(innerHeight*.62,b.top-20)){defil=Date.now();e.scrollIntoView({block:"start",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"})}}

  /* ---- 4. la séance ----
     Z : id, n valeurs envoyées, tr trames reçues, db niveau de chaque trame, son la bobine, T les dernières trames, G les passages (un seul, sauf en récitation libre), g le passage en cours, f la carte ouverte.
     Un passage : M les mots, o sa première trame, E l'écoute, lec la leçon. */
  const dit=(t,ton)=>{const e=$("rce");if(!e)return;if(e.textContent!==t)e.textContent=t;e.dataset.t=ton||""};
  const T0=["lp",38,"i1",38,"gem",4,"taf",6,"db",1];
  function nouvelle(){const z={id:++nZ,n:0,tr:0,ids:0,e:0,c:0,db:[],son:new Bobine(),T:{},G:[],g:null,f:null,job:null,jn:[],ent:[],lu:{k:0},att:-1,vif:0,lent:0,fort:-60,muet:0};for(let i=0;i<T0.length;i+=2)z.T[T0[i]]=new JUGE.Bande(T0[i+1],900);return z}
  // le passage à réciter ; q : ce qui a déjà été entendu
  function commence(M,o,q){const g=Z.g={M,o,E:new JUGE.Ecoute(M,{sep:O.sep})};g.ix=new Map(M.map((m,w)=>[cleDe(g,w),w]));g.lec=new JUGE.Lecon(g.E,{strict:O.ex!=="souple",zero:O.ex==="zero"});Z.G.push(g);Z.job=null;Z.att=-1;Z.vif=Z.tr;if(q)g.E.entend(q);ouEnEst();tourne()}
  // un morceau de son : enregistré, mesuré, donné aux deux oreilles
  function envoie(x){if(!Z||!x.length)return;for(let i=0;i<x.length;i++){Z.e+=x[i]*x[i];if(++Z.c===TR){Z.db.push(10*Math.log10(Z.e/TR+1e-12));Z.e=Z.c=0}}Z.n+=x.length;Z.son.ajoute(x);const y=x.slice();A.postMessage({t:"son",x},[x.buffer]);B.postMessage({t:"son",x:y},[y.buffer])}
  // pendant qu'on écoute le bon mot (ou sa propre voix), les oreilles n'entendent rien
  function duMicro(x){if(etat!=="ecoute"||!x.length)return;let e=0;for(const v of x)e+=v*v;const d=10*Math.log10(e/x.length+1e-12),b=$("rcgo");if(b)b.style.setProperty("--niv",Math.max(0,Math.min(1,(d+55)/40)).toFixed(2));Z.fort=Math.max(d,Z.fort-.2);if(!Z.muet)envoie(x)}
  function message(m){if(!Z||m.z!==Z.id)return;if(m.t==="trames")trames(m);else if(m.t==="entendu")entendu(m);else if(m.t==="fini"){if(Z.fini)Z.fini()}else if(m.t==="rate")panne(new Error(m.m))}
  function trames(m){const n=m.n,b={lp:m.lp,i1:m.i1,gem:m.gem,taf:m.taf,db:new Float32Array(n)};for(let k=0;k<n;k++)b.db[k]=Z.tr+k<Z.db.length?Z.db[Z.tr+k]:-120;Z.tr+=n;for(const k in Z.T)Z.T[k].ajoute(b[k]);
    Z.lent=(Z.n-m.vus)/HZ>2.5?Z.lent+1:0;   // (l'appareil suit-il ?)
    if((Z.tr-Z.vif)*TR/HZ>180)setTimeout(arrete,0);   // (trois minutes sans un mot : le micro se coupe)
    if(O.m==="libre"){Z.ent.push(JUGE.lit(b.lp,n,Z.lu).replace(/\|/g,""));if(Z.ent.length>60)Z.ent.shift()}
    if(Z.g){Z.g.E.entend(b);ouEnEst();tourne();if(O.m==="libre"&&perdu())cherche(24)}else cherche(60)}
  // la deuxième oreille écoute les mots qui viennent de finir, puis le juge tranche
  function tourne(){if(!Z||Z.job||!Z.g)return;const g=Z.g,t=g.E.travail();if(!t){if(Z.videe)Z.videe();return}const d=g.o*TR;t.a1=Math.min(t.a1,Z.n-d);Z.job={id:++Z.ids,t,g};B.postMessage({t:"ecoute",id:Z.job.id,a0:t.a0+d,a1:t.a1+d})}
  function entendu(m){const b=Z.job;if(!b||b.id!==m.id)return;Z.job=null;if(b.g===Z.g)juge(b.g,b.g.E.rend(b.t,JUGE.examine(b.t,m)));tourne()}
  const r1=x=>Math.round((x||0)*10)/10,sec=t=>Math.round(t*TR/HZ*100)/100;
  function juge(g,V){for(const{c,v}of V)Z.jn.push([sec(c.t0+g.o),sec(c.t1+g.o),sec(Z.tr),cle(g.M[c.w]),v,c.u||"",c.ent||"",(c.foi||[]).map(r1),(c.F||[]).map(f=>[f.r,f.v,f.k,f.c,f.a||"",r1(f.n),f.t||0,f.ms||0])]);
    // le mot coupé en appuyant sur « Arrêter » n'est pas une faute
    if(Z.parlait)V=V.filter(({c,v})=>c!==g.E.C[g.E.C.length-1]||Z.bout-(c.t1+g.o)*TR>HZ*1.5||v>=0&&v<2&&!JUGE.autreChose(c,v));
    for(const{c,v}of V)if(c.w<g.E.d0&&!JUGE.autreChose(c,v))avant(g,c,v);
    const av=g.lec.bruit,N=g.lec.recoit(V);for(const e of N)montre(g,e);if(etat==="ecoute"&&!N.length&&g.lec.bruit>av&&(g.lec.bruit>1||bloque()))dit(L("Je n’ai pas reconnu ce mot. Redites-le distinctement.","I didn’t recognise that word. Say it again, clearly."),"non")}
  // a'oudhou billah et la basmala, dits avant de commencer : on montre qu'on les entend. Une faute se marque, sans arrêter
  function avant(g,c,v){Z.vif=Z.tr;const m=g.M[c.w],d=g.M[g.E.d0];if(m.w&&d.a===1&&d.w===1){if(!MOTS.has("b"+d.s+":1"))enTete(d.s);const e=caseDe(g,c.w),t=v===2?"faux":v?"doute":"juste";if(!e)return;g.lec.met(c.w,t,{c,v},[]);e.className="rcm vu "+t;if(v===2&&!Z.f)carte(g,c.w,false)}
    if(g.lec.pos===g.E.d0&&!bloque())dit(L("Je vous entends. Continuez.","I can hear you. Carry on."))}
  // le mot attendu est souligné ; le trait s'anime pendant qu'on le dit
  function attend(){const g=Z.g,p=g&&!g.lec.fini?g.lec.pos:-1,b=caseDe(g,p),a=Z.case;if(a===b)return;if(a)a.classList.remove("ici","dit");if(b){b.classList.add("ici");suis(b)}Z.case=b;
    if(O.m==="libre"&&g&&g.M[p]&&g.M[p].s){const{s,a:v}=g.M[p],n=X.get(s).length;let neuf=false;for(let i=v;i<=Math.min(n,v+2);i++)neuf=pose(s,i)||neuf;if(neuf)couleurs(s)}}
  function ouEnEst(){attend();const e=Z.g.E.S.encours(),t=(Z.tr-Z.vif)*TR/HZ;if(Z.case)Z.case.classList.toggle("dit",!!e&&e.w===Z.g.lec.pos&&e.i>0);if(etat!=="ecoute"||bloque())return;
    if(Z.lent>=12)dit(L("Votre appareil a du mal à suivre : récitez plus lentement, ou fermez les autres onglets.","Your device is struggling to keep up: recite more slowly, or close other tabs."),"non");
    else if(t>6&&Z.fort<-50)dit(L("Je vous entends très mal : rapprochez-vous du micro.","I can barely hear you: move closer to the microphone."),"non");
    else if(t>12&&Z.fort>-40&&O.m!=="libre")dit(L("Je ne reconnais pas la suite attendue. Reprenez au mot souligné.","That isn’t what I was expecting. Pick up again at the underlined word."),"non")}
  // ce qui change sur la page
  function montre(g,c){if(c.fin){attend();if(O.m==="libre"){Z.g=null;Z.ent=[];Z.lu={k:0};dit(L("Sourate finie. Enchaînez avec une autre, ou arrêtez.","Surah finished. Carry on with another one, or stop."))}else if(etat==="ecoute")Z.stop=setTimeout(arrete,900);return}
    const e=caseDe(g,c.w),m=g.M[c.w],rouge=/faux|oubli/.test(c.e),n=nomS(m.s);Z.vif=Z.tr;if(!e)return;e.className="rcm vu "+c.e+(e===Z.case?" ici":"");
    if(rouge){if(navigator.vibrate)navigator.vibrate(c.e==="oubli"?[40,60,40]:70);carte(g,c.w,O.ex!=="souple")}else if(Z.f&&(Z.f.g===g&&Z.f.w===c.w||!Z.f.bloc&&c.w>Z.f.w+5))ferme();
    attend();if(rouge)suis(e,1);dit(rouge&&O.ex!=="souple"?g.lec.essais[c.w]>2?L("Écoutez d’abord le mot, puis redites-le lentement.","Listen to the word first, then say it again slowly."):L("Redites le mot en rouge.","Say the red word again."):c.e==="corrige"?L("Corrigé. Continuez.","Fixed. Carry on."):m.s?`${n.fr} · ${L("verset","verse")} ${m.a}`:"",rouge?"non":"")}

  // récitation libre : où est-on dans le Coran ? Dès que c'est sûr, tout ce qui a été dit depuis le début est repris. Même recherche quand on s'est perdu (on a changé de passage)
  const perdu=()=>!bloque()&&(Z.tr-Z.vif)*TR/HZ>7&&Z.tr%24<8;
  function cherche(nb){if(!RP)return;const E=Z.ent.slice(-nb),r=RP.cherche(E.join(""));if(!r){if(!Z.g)dit(E.join("").length>14?L("J’écoute… je cherche le passage.","Listening… finding the passage."):L("J’écoute… commencez à réciter.","Listening… start reciting."));return}
    const V=X.get(r.s),g=Z.g;if(g){const w=g.ix.get(r.s+":"+r.a+":"+r.w);if(w!==undefined&&Math.abs(w-g.lec.pos)<25)return}
    const q=$("rcp").querySelector(".rcvide");if(q)q.remove();let M=JUGE.passage(REF,r.s,r.a,V.length);const d=M.findIndex(m=>!m.av0);if(r.w>1)M=[...M.slice(0,d),...M.slice(d+r.w-1)];
    // (la basmala dite juste avant une sourate s'écrit aussi)
    let i=0,k=0,dep=r.i;const b0=r.a===1&&r.w===1?E.join("").slice(0,r.i).lastIndexOf("بiس"):-1;if(b0>=0&&r.i-b0<40)dep=b0;while(k<E.length-1&&i+E[k].length<=dep)i+=E[k++].length;   // (le passage commence dans le bloc k : on reprend l'écoute deux blocs plus tôt)
    const t1=Z.tr,t0=Math.max(Z.T.lp.t0,t1-(E.length-Math.max(0,k-2))*8),b={};for(const k in Z.T)b[k]=Z.T[k].tranche(t0,t1);if(Z.case)Z.case.classList.remove("ici","dit");Z.case=null;pose(r.s,r.a);couleurs(r.s);commence(M,t0,b);
    dit(`${nomS(r.s).fr} · ${L("verset","verse")} ${r.a}`)}

  function bouton(){const b=$("rcgo");if(!b)return;b.dataset.e=b.closest(".rec").dataset.e=etat;b.disabled=etat==="charge"||etat==="arret";b.setAttribute("aria-pressed",etat==="ecoute");
    b.lastElementChild.textContent=etat==="ecoute"?L("Arrêter","Stop"):etat==="charge"?L("Préparation…","Getting ready…"):etat==="arret"?"…":A?L("Réciter","Recite"):O.pret===MOT?L("Préparer le micro","Set up the microphone"):L("Préparer le micro (environ 60 Mo, une seule fois)","Set up the microphone (about 60 MB, once)");
    app.querySelectorAll(".rcopt button,.rcopt input").forEach(x=>{x.disabled=etat==="ecoute"||etat==="arret"});const h=$("rcind");if(h)h.hidden=etat!=="ecoute"||O.m!=="sourate"||O.txt}
  async function prepare(){etat="charge";bouton();dit(L("Le moteur de récitation arrive…","The recitation engine is loading…"));
    try{await base();await moteur();dit(L("Prêt. Appuyez sur « Réciter » et commencez.","Ready. Press “Recite” and begin."))}
    catch(e){console.error(e);dit(L("Le moteur n’a pas pu se charger. Vérifiez votre connexion, puis réessayez.","The engine couldn’t load. Check your connection, then try again."),"non")}
    etat="";bouton();const b=$("rcbar");if(b)b.hidden=true}
  function ecoute(){let m;stop();coupeSon();try{m=micro()}catch(e){return souci(e)}
    const z=Z=nouvelle();z.mic=m;vide();etat="ecoute";bouton();for(const w of[A,B])w.postMessage({t:"debut",z:z.id});dit(L("J’écoute… commencez à réciter.","Listening… start reciting."));
    if(O.m==="sourate")commence(JUGE.passage(REF,O.s,O.v,X.get(O.s).length),0);else if(!RP)setTimeout(()=>{RP=new JUGE.Repere(REF)},60);
    return branche(m,x=>{if(Z===z)duMicro(x)},()=>{if(Z===z&&etat==="ecoute")arrete()}).then(()=>{if(Z!==z||etat!=="ecoute")return m.ferme();
      // le téléphone ne s'éteint pas pendant qu'on récite
      if(navigator.wakeLock)navigator.wakeLock.request("screen").then(v=>{if(Z===z&&etat==="ecoute")z.veille=v;else v.release()}).catch(()=>{})},e=>{m.ferme();if(Z===z)souci(e)})}
  function coupe(){if(!Z)return;clearTimeout(Z.stop);if(Z.mic)Z.mic.ferme();if(Z.veille){Z.veille.release().catch(()=>{});Z.veille=null}}
  function souci(e){coupe();Z=null;etat="";bouton();const n=e&&e.name;console.warn(e);
    dit(n==="NotAllowedError"||n==="PermissionDeniedError"?L("Le micro est refusé. Autorisez-le pour ce site dans votre navigateur, puis réessayez.","Microphone access is blocked. Allow it for this site in your browser, then try again.")
      :n==="SecurityError"?L("Le micro ne marche que sur l’adresse https du site.","The microphone only works on the site’s https address.")
      :n==="NotFoundError"?L("Aucun micro trouvé.","No microphone found."):L("L’écoute n’a pas pu commencer. Réessayez.","Listening couldn’t start. Please try again."),"non")}
  function panne(e){console.error(e);coupe();coupeSon();Z=null;etat="";libere();if(!ici())return;ferme();bouton();dit(L("Le moteur s’est arrêté (mémoire pleine ?). Fermez d’autres onglets, puis réessayez.","The engine stopped (out of memory?). Close other tabs, then try again."),"non")}
  // arrêter : les derniers mots finissent d'être jugés, puis le bilan
  async function arrete(){if(etat!=="ecoute")return;const z=Z;etat="arret";bouton();coupeSon();coupe();dit(L("Je termine…","Finishing…"));z.bout=z.n;const E=z.g&&z.g.E;z.parlait=!!E&&z.db.slice(-4).some(d=>d>E.ba+Math.max(4,.3*(E.ha-E.ba)));envoie(new Float32Array(HZ/2));let n=0;
    await Promise.race([new Promise(ok=>{z.fini=()=>{if(++n===2)ok()};for(const w of[A,B])w.postMessage({t:"fin"})}),attends(8000)]);if(Z!==z)return;
    if(z.g){z.g.E.fin();await Promise.race([new Promise(ok=>{z.videe=ok;tourne()}),attends(8000)]);if(Z!==z)return}
    etat="";if(!ici())return;if(z.case)z.case.classList.remove("ici","dit");z.case=null;ferme();bouton();bilan()}
  function quitte(){coupeSon();if(Z){coupe();Z=null}if(etat!=="charge")etat="";dort()}

  /* ---- 5. les explications ---- ce qu'on dit d'une faute : couleur de la règle (1 à 8, comme le lecteur), nom, conseil */
  const CONSEIL={"ء":["un coup de gorge net, tout au fond","a clean catch deep in the throat"],"ب":["les deux lèvres fermées, puis ouvertes","both lips closed, then opened"],"ت":["un « t » fin, le bout de la langue derrière les dents du haut","a thin “t”, tip of the tongue behind the upper teeth"],
    "ث":["le bout de la langue entre les dents, en soufflant, comme dans « think »","tip of the tongue between the teeth, as in “think”"],"ج":["comme « dj », le milieu de la langue contre le palais","like “j” in “jam”"],"ح":["un souffle du milieu de la gorge, sans voix et sans racler","a breath from the middle of the throat, no voice, no scraping"],
    "خ":["le haut de la gorge, en raclant un peu","the top of the throat, with a light scrape"],"د":["un « d » fin, le bout de la langue derrière les dents du haut","a thin “d”, tip of the tongue behind the upper teeth"],"ذ":["le bout de la langue entre les dents, avec la voix, comme dans « this »","tip of the tongue between the teeth with voice, as in “this”"],
    "ر":["le bout de la langue bat contre le palais, sans rouler longtemps","the tip of the tongue taps the palate, without a long roll"],"ز":["comme « z »","like “z”"],"س":["un « s » fin, qui siffle","a thin, whistling “s”"],"ش":["comme « ch »","like “sh”"],"ص":["un « s » épais : l’arrière de la langue monte vers le palais","a heavy “s”: the back of the tongue rises"],
    "ض":["un « d » épais, le bord de la langue contre les molaires du haut","a heavy “d”, the side of the tongue against the upper molars"],"ط":["un « t » épais et sans souffle, l’arrière de la langue levé","a heavy “t” with no puff of air, back of the tongue raised"],"ظ":["le bout de la langue entre les dents, avec un son épais","tip of the tongue between the teeth, with a heavy sound"],
    "ع":["le milieu de la gorge se serre, avec la voix","the middle of the throat tightens, with voice"],"غ":["le haut de la gorge, proche du « r » français","the top of the throat, close to a French “r”"],"ف":["les dents du haut touchent la lèvre du bas","the upper teeth touch the lower lip"],"ق":["un « k » du fond de la bouche, épais","a deep, heavy “k” from the back of the mouth"],
    "ك":["un « k » fin, plus en avant que ق","a thin “k”, further forward than ق"],"ل":["le bout de la langue derrière les dents du haut","tip of the tongue behind the upper teeth"],"م":["les deux lèvres fermées, le son passe par le nez","both lips closed, the sound goes through the nose"],"ن":["le bout de la langue derrière les dents du haut, le son passe par le nez","tip of the tongue behind the upper teeth, sound through the nose"],
    "ه":["un souffle léger du fond de la gorge","a light breath from deep in the throat"],"و":["les lèvres bien rondes, comme dans « oui »","lips well rounded, as in “we”"],"ي":["comme dans « yeux »","as in “yes”"]};
  const voy=c=>({a:"« a »",i:"« i »",u:L("« ou »","“oo”"),A:L("« â » (long)","long “aa”"),I:L("« î » (long)","long “ee”"),U:L("« oû » (long)","long “oo”")})[c]||c;
  const signe=c=>({a:"fatha",i:"kasra",u:"damma"})[c]||"";
  // les règles comptées dans le bilan (JUGE les nomme) : couleur, nom
  const REGLES=()=>({naturel:[3,L("Madd naturel (2 temps)","Natural madd (2 counts)")],munfasil:[4,L("Madd séparé (munfasil)","Separated madd (munfasil)")],muttasil:[4,L("Madd lié (muttasil)","Connected madd (muttasil)")],lazim:[4,L("Madd obligatoire (lâzim, 6 temps)","Necessary madd (lazim, 6 counts)")],
    arret:[4,L("Madd de l’arrêt","Madd when stopping")],ghunna:[1,"Ghunna"],ikhfa:[5,L("Ikhfâʾ (n caché)","Ikhfa (hidden n)")],chafawi:[5,L("Ikhfâʾ des lèvres (م devant ب)","Ikhfa of the lips (م before ب)")],iqlab:[7,L("Iqlâb (n devient m)","Iqlab (n becomes m)")],idgham:[6,L("Idghâm avec ghunna","Idgham with ghunna")],
    fondu:[6,L("Idghâm (n fondu)","Idgham (merged n)")],qalqala:[2,"Qalqala"],solaire:[8,L("Lâm solaire","Sun lam")],chadda:[0,L("Chadda (lettre doublée)","Shadda (doubled letter)")],lam:[0,L("Lâm d’Allah (épais)","Lam of Allah (heavy)")],ra:[0,L("Ra épais ou fin","Heavy or light ra")]});
  // f : la faute (JUGE.verdict) ; c : le mot jugé
  function explique(f,c){const ar=x=>`<span class="ar" lang="ar">${x}</span>`,l=ar(f.c),N=REGLES(),co=x=>CONSEIL[x]?L(...CONSEIL[x]):"",con=!!CONSEIL[f.c],n=c.base?Math.max(.5,Math.round(4*f.ms/c.base)/2):0,tps=(max)=>n&&n<max?L(` (environ ${String(n).replace(".",",")} temps)`,` (about ${n} counts)`):"";
    switch(f.r){
      case"son":if(con)return[0,L("Lettre ","Letter ")+l,f.a?L(`Vous avez dit ${ar(f.a)}. Il faut ${l} : ${co(f.c)}.`,`You said ${ar(f.a)}. It should be ${l}: ${co(f.c)}.`):L(`Elle ne s’entend pas. ${l} : ${co(f.c)}.`,`It can’t be heard. ${l}: ${co(f.c)}.`)];
        if(f.c==="ں")return[5,N.ikhfa[1],L("Le « n » caché ne s’entend pas : gardez un son dans le nez pendant 2 temps.","The hidden “n” can’t be heard: keep a sound in the nose for 2 counts.")];
        return[0,L("Voyelle ","Vowel ")+signe(f.c),f.a?L(`Vous avez dit ${voy(f.a)}. Ici, c’est ${voy(f.c)}.`,`You said ${voy(f.a)}. Here it is ${voy(f.c)}.`):L(`Le son ${voy(f.c)} ne s’entend pas.`,`The ${voy(f.c)} sound can’t be heard.`)];
      case"ajout":return[0,L("Soukoun","Sukun"),L(`Vous avez ajouté ${voy(f.a)} après ${l} : cette lettre se dit sans voyelle.`,`You added ${voy(f.a)} after ${l}: this letter has no vowel.`)];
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
  // le mot écrit, ses lettres fautives marquées
  function motMarque(m,c){const F=(c&&c.F||[]).filter(f=>f.v===2||!c.F.some(g=>g.v===2)),B2=[];for(const f of F){const z=f.r==="wasl"?{d:0,f:1}:f.r==="solaire"?{d:1,f:2}:c.u&&trouve(m.t,c.u,f.k);if(z&&!(z.note>5))B2.push(z)}B2.sort((a,b)=>a.d-b.d);let o="",i=0;for(const z of B2){if(z.d<i)continue;o+=esc(m.t.slice(i,z.d))+`<mark>${esc(m.t.slice(z.d,z.f))}</mark>`;i=z.f}return o+esc(m.t.slice(i))}
  // la carte d'un mot : ce qui ne va pas, comment le corriger, et de quoi l'écouter. bloc : on attend qu'il soit redit. Un mot corrigé montre la faute du premier essai ; un mot juste, les règles vérifiées
  const IC={son:'<path d="M8 5l11 7-11 7z"/>',voix:'<path d="M12 3a3 3 0 0 1 3 3v6a3 3 0 0 1-6 0V6a3 3 0 0 1 3-3zM6 11a6 6 0 0 0 12 0M12 17v4"/>',oui:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',suite:'<path d="M6 5l8 7-8 7M18 5v14"/>'},bt=(id,ic,t)=>`<button type="button" id="${id}"><svg viewBox="0 0 24 24" aria-hidden="true">${IC[ic]}</svg>${t}</button>`;
  // ce que la deuxième oreille a entendu, en lettres arabes ordinaires (une lettre doublée prend sa chadda)
  const enClair=t=>t.replace(/ۥ/g,"و").replace(/ۦ/g,"ي").replace(/ں/g,"ن").replace(/۾/g,"م").replace(/[ڇـٲؙ۪ۜ]/g,"").replace(/([اوي])\1+/g,"$1").replace(/([ء-ي])\1+/g,"$1ّ");
  // le mot en rouge qu'on attend toujours, s'il y en a un (exigence stricte)
  const bloque=()=>{const g=Z&&Z.g;return etat==="ecoute"&&O.ex!=="souple"&&g&&!g.lec.fini&&/faux|oubli/.test(g.lec.e[g.lec.pos])?g:null};
  function carte(g,w,bloc){const z=$("rcf");if(!z||!Z)return;const m=g.M[w],l=g.lec,e=l.e[w],cor=e==="corrige",c=l.c[w],p=l.p[w],F=((cor?l.pF[w]:l.F[w])||[]).slice().sort((a,b)=>b.v-a.v||a.k-b.k),dur=F.some(f=>f.v===2),rouge=/faux|oubli/.test(e),n=l.essais[w],N=REGLES(),li=[],vus=new Set();ferme();Z.f={g,w,bloc};
    const oubli=cor?l.premier[w]==="oubli":e==="oubli"&&!l.autre[w],autre=!oubli&&(cor?!dur:l.autre[w]);let sous="";
    if(oubli)li.push([0,L("Mot oublié","Missed word"),L("Vous êtes passé au suivant sans le dire. Reprenez ici.","You moved on without saying it. Pick up again here.")]);
    else if(autre)li.push([0,L("Ce n’est pas ce mot que j’ai entendu","That’s not the word I heard"),!cor&&c&&c.ent?L("Entendu, à peu près : ","Heard, roughly: ")+`<span class="ar" lang="ar">${esc(enClair(c.ent))}</span>`:""]);
    else for(const f of F){if(dur&&f.v<2||li.length>2)continue;const x=explique(f,cor?p:c);if(!x[1]||vus.has(x[1]+x[2]))continue;vus.add(x[1]+x[2]);li.push(x)}
    if(cor)sous=L("Au premier essai :","On your first try:");
    else if(!li.length&&e!=="passe"){for(const x of new Set((c&&c.R||[]).filter(x=>x[1]<2).map(x=>x[0])))if(li.length<5)li.push([N[x][0],N[x][1],""]);sous=li.length?L("Règles de tajwid vérifiées :","Tajwid rules checked:"):L("Aucune règle particulière dans ce mot.","No particular rule in this word.")}
    const t=bloc?L("À redire","Say it again"):rouge?L("À revoir","To review"):cor?L("Corrigé","Fixed"):e==="doute"?L("À surveiller","Worth watching"):e==="passe"?L("Passé","Skipped"):L("Juste","Correct"),q=n>1?L(n+" essais",n+" tries"):e==="doute"?L("je n’en suis pas sûr","I’m not certain"):"";
    z.dataset.e=rouge?"faux":e==="doute"?"doute":"juste";z.hidden=false;z.scrollTop=0;
    z.innerHTML=`<div class="rcfh"><b>${t}</b>${q?`<small>${q}</small>`:""}${bloc?"":`<button type="button" class="rcfx" id="rcfx" aria-label="${L("Fermer","Close")}">×</button>`}</div><p class="rcfm ar" lang="ar" dir="rtl">${autre||oubli?esc(m.t):motMarque(m,cor?p:c)}</p>
      ${sous?`<p class="rcfs">${sous}</p>`:""}<ul class="rcfl">${li.map(x=>`<li>${x[0]?`<i class="dot" style="background:var(--c${x[0]})"></i>`:""}<div><b>${x[1]}</b>${x[2]?`<p>${x[2]}</p>`:""}</div></li>`).join("")}</ul>
      <div class="rcfb${bloc&&n>2?" aide":""}">${bt("rcf1","son",L("Écouter le mot","Hear the word"))}${c&&c.h?bt("rcf2","voix",L("Ma voix","My voice")):""}${cor&&p&&p.h&&p!==c?bt("rcf5","voix",L("Mon premier essai","My first try")):""}${rouge?bt("rcf3","oui",L("C’était juste","It was right")):""}${bloc?bt("rcf4","suite",L("Passer","Skip")):""}</div>`;
    const met=(id,f)=>{const b=$(id);if(b)b.onclick=f};ecoutable(deQui(m)).catch(()=>{});
    met("rcf1",()=>joueMot(g,w));met("rcf2",()=>joueVoix(g,c));met("rcf5",()=>joueVoix(g,p));met("rcfx",()=>{ferme();const b=bloque();if(b)carte(b,b.lec.pos,true)});
    met("rcf3",()=>{const J=l.accepte(w);Z.jn.push([sec(Z.tr),cle(m),"c'était juste"]);ferme();for(const x of J)montre(g,x);if(etat==="")bilan(true)});
    met("rcf4",()=>{const J=l.passe();ferme();for(const x of J)montre(g,x)})}
  function ferme(){if(borne||NOEUD)coupeSon();const z=$("rcf");if(z){z.hidden=true;z.innerHTML=""}if(Z)Z.f=null}

  /* ---- 6. réécouter ---- le bon mot, dit dans son verset (Alafasy, quran.com), sinon seul ; ou sa propre voix. Pendant ce temps, les oreilles n'écoutent pas */
  const MP3=new Audio(),VERS=new Map();let borne=0,NOEUD=null,tMuet=0,nSon=0;
  // quran.com écrit « بعدما » en un mot dans trois versets : après lui, ses numéros ont un de moins
  const numQ=m=>{const k={"2:181":3,"8:6":4,"13:37":8}[m.s+":"+m.a];return k&&m.w>k?m.w-1:m.w};
  const ecoutable=m=>{const k=m.s+":"+m.a;if(!VERS.has(k))VERS.set(k,j(`/verses/by_key/${k}?audio=7`).then(r=>{const a=r.verse.audio,u=a.url;return{u:/^http/.test(u)?u:VB+u,sg:(a.segments||[]).map(x=>x.length>=4?{p:x[1],d:x[2],f:x[3]}:{p:x[0],d:x[1],f:x[2]})}}).catch(e=>{VERS.delete(k);throw e}));return VERS.get(k)};
  function silence(oui){clearTimeout(tMuet);if(!Z)return;const z=Z;if(oui){z.muet=1;if(etat==="ecoute")dit(L("Écoutez…","Listen…"));return}
    tMuet=setTimeout(()=>{if(Z!==z||!z.muet)return;z.muet=0;if(etat!=="ecoute")return;envoie(new Float32Array(HZ*.4));dit(bloque()?L("À vous : redites le mot en rouge.","Your turn: say the red word again."):L("À vous.","Your turn."))},250)}
  function coupeSon(){nSon++;borne=0;MP3.pause();if(NOEUD){try{NOEUD.onended=null;NOEUD.stop()}catch(e){}NOEUD=null}silence(false)}
  const auBout=()=>{if(borne&&MP3.currentTime*1000>=borne)coupeSon()};MP3.addEventListener("timeupdate",auBout);MP3.addEventListener("ended",()=>coupeSon());
  const deQui=m=>m.av0?{s:1,a:1,w:m.w}:m;
  async function joueMot(g,w){const m=deQui(g.M[w]),c=g.lec.c[w],F=g.lec.F[w]||[],joint=F.some(f=>/wasl|fondu/.test(f.r)),suite=F.some(f=>/ikhfa|idgham|iqlab|chafawi/.test(f.r)||f.m===2)||c&&!c.ap;coupeSon();silence(true);const n0=nSon,vieux=()=>n0!==nSon||!Z;
    setTimeout(()=>{if(!vieux()&&MP3.paused)coupeSon()},9000);   // (réseau trop lent : on rend le micro)
    const seul=[WB+"wbw/"+[m.s,m.a,numQ(m)].map(x=>String(x).padStart(3,"0")).join("_")+".mp3",0,0];let q=seul;
    try{const v=await Promise.race([ecoutable(m),attends(4000).then(()=>{throw 0})]),p=numQ(m),b=v.sg.find(x=>x.p===p),a=joint&&v.sg.find(x=>x.p===p-1)||b,n=suite&&v.sg.find(x=>x.p===p+1)||b;q=[v.u,Math.max(0,a.d-60),n.f+80]}catch(e){}
    const joue=([u,d,f])=>{MP3.src=u+(f?"#t="+(d/1000).toFixed(2):"");borne=f||1e9;return MP3.play()},suit=()=>{if(vieux())return;auBout();requestAnimationFrame(suit)};if(vieux())return;
    try{await joue(q)}catch(e){if(vieux())return;try{if(q===seul)throw e;await joue(seul)}catch(e){if(!vieux())coupeSon();return}}suit()}
  let CTX=null;   // (quand le micro est fermé, un lecteur à part)
  function joueVoix(g,c){if(!c||!c.h||!Z)return;coupeSon();const o=g.o*TR,x=Z.son.lit(o+c.h[0]*320-HZ*.15,o+c.h[1]*320+HZ*.25);if(!x.length)return;const C=etat==="ecoute"?Z.mic.ctx:CTX||(CTX=new(window.AudioContext||window.webkitAudioContext)());C.resume().catch(()=>{});
    const b=C.createBuffer(1,x.length,HZ),y=b.getChannelData(0);let mx=1;for(const v of x)mx=Math.max(mx,Math.abs(v));const k=Math.min(8,.8*32767/mx)/32767;for(let i=0;i<x.length;i++)y[i]=x[i]*k;silence(true);NOEUD=C.createBufferSource();NOEUD.buffer=b;NOEUD.connect(C.destination);NOEUD.onended=()=>{NOEUD=null;silence(false)};NOEUD.start()}

  /* ---- 7. le bilan ---- au premier essai de chaque mot : ce qui était juste, et chaque règle de tajwid */
  function bilan(sur_place){const R=new Map(),rev=[],sur=[];let n=0,bon=0;if(!Z)return;
    Z.G.forEach((g,gi)=>{for(let w=g.E.d0;w<g.lec.n;w++){const e=g.lec.e[w],c=g.lec.p[w],v=g.lec.v[w];if(!e||e==="passe"&&!c&&!g.lec.essais[w])continue;n++;const ko=v===2&&!g.lec.admis.has(w);if(!ko)bon++;if(ko)rev.push([gi,w]);else if(v===1)sur.push([gi,w]);
        if(c&&c.R&&!g.lec.autre[w]&&!g.lec.admis.has(w))for(const[r,q]of c.R){const x=R.get(r)||[0,0];x[0]++;if(q<(O.ex==="zero"?1:2))x[1]++;R.set(r,x)}}});
    if(!n){dit(L("Je n’ai rien reconnu. Rapprochez-vous du micro et récitez un peu plus lentement.","I didn’t recognise anything. Move closer to the microphone and recite a little slower."),"non");return}
    dit(L("Récitation terminée.","Recitation finished."));const N=REGLES(),puce=([gi,w])=>{const g=Z.G[gi],m=g.M[w],f=(g.lec.pF[w]||[]).slice().sort((a,b)=>b.v-a.v)[0],t=g.lec.autre[w]||!f?(g.lec.premier[w]==="oubli"?L("oublié","missed"):L("autre mot","other word")):explique(f,g.lec.p[w])[1].replace(/ \([^)]*\)/,"");
        return`<li><button type="button" data-g="${gi}" data-w="${w}"><span class="ar" lang="ar">${m.t}</span><small>${t} · ${m.s}:${m.a}</small></button></li>`},T=Object.keys(N).filter(k=>R.has(k));
    $("rcb").innerHTML=`<div class="rcbil cadre"><p class="rcnote"><b>${bon}</b><span>/ ${n}</span></p><p>${L("mots justes du premier coup","words right first time")}</p>
      ${T.length?`<h3>${L("Vos règles de tajwid","Your tajwid rules")}</h3><ul class="rcrg">${T.map(k=>{const[a,b]=R.get(k);return`<li><i class="dot" style="background:${N[k][0]?`var(--c${N[k][0]})`:"var(--mute)"}"></i><span>${N[k][1]}</span><b>${b} / ${a}</b><i class="rcjg"><i style="width:${Math.round(100*b/a)}%"></i></i></li>`}).join("")}</ul>`:""}
      ${rev.length?`<h3>${L("À revoir","To review")}</h3><ul class="rcmots">${rev.slice(0,80).map(puce).join("")}</ul>`:`<p>${L("Aucune faute repérée. Qu’Allah l’accepte de vous.","No mistakes spotted. May Allah accept it from you.")}</p>`}
      ${sur.length?`<h3>${L("À surveiller","Worth watching")}</h3><ul class="rcmots doute">${sur.slice(0,40).map(puce).join("")}</ul>`:""}
      <p class="rcexpo"><button type="button" id="rcwav">${L("Télécharger mon enregistrement","Download my recording")}</button><small>${L("Il reste sur votre appareil, avec le détail de ce que le site a entendu : utile pour vous réécouter, ou pour signaler une erreur du site.","It stays on your device, along with the details of what the site heard: handy for listening back, or for reporting a mistake made by the site.")}</small></p></div>`;
    $("rcwav").onclick=exporte;if(!sur_place)$("rcb").scrollIntoView({block:"start",behavior:"smooth"})}
  // l'enregistrement (WAV) ; le détail de ce que le juge a entendu est rangé dedans, dans un bloc à part que les lecteurs ignorent
  function wav(){const x=Z.son.lit(0,Z.son.n),J=new TextEncoder().encode(JSON.stringify({v:MOT,o:O,lu:"début s, fin s, jugé à s, mot, verdict, attendu, entendu, foi, fautes",jn:Z.jn})),pad=J.length&1,b=new ArrayBuffer(44+x.length*2+8+J.length+pad),d=new DataView(b),T=(p,s)=>{for(let i=0;i<4;i++)d.setUint8(p+i,s.charCodeAt(i))};
    T(0,"RIFF");d.setUint32(4,b.byteLength-8,true);T(8,"WAVE");T(12,"fmt ");d.setUint32(16,16,true);d.setUint16(20,1,true);d.setUint16(22,1,true);d.setUint32(24,HZ,true);d.setUint32(28,HZ*2,true);d.setUint16(32,2,true);d.setUint16(34,16,true);T(36,"data");d.setUint32(40,x.length*2,true);
    for(let i=0;i<x.length;i++)d.setInt16(44+i*2,x[i],true);const p=44+x.length*2;T(p,"njah");d.setUint32(p+4,J.length,true);new Uint8Array(b,p+8,J.length).set(J);return b}
  function exporte(){if(!Z)return;const u=URL.createObjectURL(new Blob([wav()],{type:"audio/wav"})),a=document.createElement("a");a.href=u;a.download=`nahja-${O.m==="libre"?"recitation":"sourate-"+O.s}.wav`;document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),60000)}

  /* ---- 8. la page ---- */
  const EX=()=>[["souple",L("Souple","Gentle"),L("Les fautes se marquent en rouge et vous continuez.","Mistakes turn red and you carry on.")],
    ["strict",L("Strict","Strict"),L("Une faute vous arrête : le mot reste rouge tant qu’il n’est pas dit juste.","A mistake stops you: the word stays red until you say it right.")],
    ["zero",L("Zéro tolérance","Zero tolerance"),L("Comme « Strict », et le moindre doute compte comme une faute.","Like “Strict”, and the slightest doubt counts as a mistake.")]];
  function page(s){leave("reciter");clearTimeout(repos);if(s>=1&&s<=114){if(s!==O.s){O.s=s;O.v=1}O.m="sourate"}
    app.innerHTML=`<div class="wrap rec">${retour("",nv(0))}<h1 class="qtit"><span>${L("Réciter","Recite")}</span><i aria-hidden="true"></i><span class="ar" lang="ar">ٱلتِّلَاوَة</span></h1>
      <p class="intro">${L("Récitez à voix haute : chaque mot s’écrit quand il est reconnu, et juste. Une lettre fausse, un mot oublié ou une règle de tajwid manquée : le mot devient rouge, on vous dit pourquoi, et vous le redites. Votre voix reste sur votre appareil.","Recite out loud: each word is written once it’s recognised, and right. A wrong letter, a missed word or a missed tajwid rule: the word turns red, you’re told why, and you say it again. Your voice stays on your device.")}</p>
      <div class="rcopt"><div class="rcmo" role="group" aria-label="${L("Que réciter ?","What to recite?")}"><button type="button" id="rcm1">${L("Choisir une sourate","Choose a surah")}</button><button type="button" id="rcm2">${L("Reconnaître ce que je récite","Recognise what I recite")}</button></div>
        <div class="rcch" id="rcch"></div>
        <div class="rcex"><div class="rcmo" role="group" aria-label="${L("Exigence","Strictness")}">${EX().map(x=>`<button type="button" data-ex="${x[0]}">${x[1]}</button>`).join("")}</div><small id="rcexp"></small></div>
        ${tgl("rctx",O.txt,L("Voir le texte d’avance, en pâle","Show the text ahead, faintly"))}
        <details class="rcplus"><summary>${L("Autres réglages","More settings")}</summary><div>${tgl("rctj",O.tj,L("Couleurs du tajwid","Tajwid colours"))}${tgl("rcse",O.sep===2,L("Je lis le madd séparé en 2 temps","I read the separated madd with 2 counts"))}</div></details></div>
      <div class="cadre rcp" id="rcp"></div><p class="rcleg">${L("En <b>rouge</b> : à redire. <b>Souligné en orange</b> : à surveiller. <b>Souligné en vert</b> : corrigé. Touchez un mot pour savoir pourquoi.","In <b>red</b>: say it again. <b>Orange underline</b>: worth watching. <b>Green underline</b>: fixed. Tap a word to see why.")}</p><div id="rcb"></div>
      <div class="rcbas"><div class="rcf" id="rcf" hidden></div><span class="rcet" id="rce" role="status"></span><div class="rcbar" id="rcbar" role="progressbar" aria-label="${L("Téléchargement","Download")}" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div>
        <div class="rcact"><button class="rcgo" type="button" id="rcgo"><i aria-hidden="true"></i><span></span></button><button class="rcind" type="button" id="rcind" hidden>${L("Un indice","A hint")}</button></div></div>
      <p class="mu note">${L("Lecture Hafs. Ce juge est sévère, mais ce n’est qu’une machine : il peut se tromper, dans un sens comme dans l’autre, et il entend mal si un ر est assez épais. Faites confirmer votre récitation par un professeur.","Hafs reading. This judge is strict, but it’s only a machine: it can be wrong either way, and it can’t reliably hear whether a ر is heavy enough. Have a teacher confirm your recitation.")}</p></div>`;
    const tete=()=>{for(const[i,m]of[["rcm1","sourate"],["rcm2","libre"]])$(i).setAttribute("aria-pressed",O.m===m);app.querySelectorAll("[data-ex]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.ex===O.ex));$("rcexp").textContent=(EX().find(x=>x[0]===O.ex)||["","",""])[2];
      for(const[i,v]of[["rctx",O.txt],["rctj",O.tj],["rcse",O.sep===2]]){$(i).classList.toggle("on",v);$(i).setAttribute("aria-checked",v)}$("rctx").hidden=O.m!=="sourate";const n=nomS(O.s),max=X?X.get(O.s).length:286;
      $("rcch").innerHTML=O.m==="sourate"?`<button class="msur" id="msur" type="button"><span class="ar" lang="ar">${n.ar}</span><span class="ml">${O.s}. ${esc(n.fr)}<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span></button><label>${L("à partir du verset","from verse")} <input id="rcv" type="number" inputmode="numeric" min="1" max="${max}" value="${O.v}"></label>`:"";
      if(O.m==="sourate"){$("msur").onclick=()=>choixSourate(x=>{O.s=x;O.v=1;refait()},O.s).catch(()=>dit(L("La liste des sourates n’a pas pu se charger.","The surah list couldn’t load."),"non"));
        $("rcv").onchange=e=>{O.v=Math.max(1,Math.min(max,Math.round(+e.target.value)||1));refait()}}
      bouton()};
    const refait=()=>{garde();if(!ici()||etat==="ecoute"||etat==="arret")return;Z=null;tete();vide()};
    $("rcm1").onclick=()=>{O.m="sourate";refait()};$("rcm2").onclick=()=>{O.m="libre";refait()};app.querySelectorAll("[data-ex]").forEach(b=>b.onclick=()=>{O.ex=b.dataset.ex;garde();tete()});
    $("rctx").onclick=()=>{O.txt=!O.txt;garde();tete();$("rcp").classList.toggle("txt",O.txt)};$("rctj").onclick=()=>{O.tj=!O.tj;garde();tete();$("rcp").classList.toggle("tjon",O.tj)};$("rcse").onclick=()=>{O.sep=O.sep===2?4:2;garde();tete()};
    $("rcgo").onclick=()=>etat==="ecoute"?arrete():A?ecoute():prepare();
    // l'indice : le mot attendu se montre un instant, sans compter comme récité
    $("rcind").onclick=()=>{const e=Z&&Z.case;if(e){e.classList.add("aide");setTimeout(()=>e.classList.remove("aide"),2500)}};
    // un mot déjà jugé : le toucher rouvre sa carte
    const ouvre=k=>{for(const g of Z?[...Z.G].reverse():[]){const w=g.ix.get(k);if(w!==undefined&&g.lec.e[w])return carte(g,w,g===bloque()&&w===g.lec.pos)}};
    $("rcp").onclick=e=>{const b=e.target.closest(".rcm.vu");if(b)ouvre(b.dataset.k)};
    $("rcb").onclick=e=>{const b=e.target.closest("[data-w]");if(!b||!Z)return;const g=Z.G[+b.dataset.g],w=+b.dataset.w,x=caseDe(g,w);if(x)x.scrollIntoView({block:"center",behavior:"smooth"});carte(g,w,false)};
    tete();vide();dit(etat==="charge"?L("Le moteur de récitation arrive…","The recitation engine is loading…"):"");
    Promise.allSettled([base(),chap().then(c=>{CH=c})]).then(([b])=>{if(!ici()||etat==="ecoute"||etat==="arret")return;
      if(b.status==="rejected"){dit(L("Le texte n’a pas pu se charger. Vérifiez votre connexion.","The text couldn’t load. Check your connection."),"non");return}
      O.v=Math.min(O.v,X.get(O.s).length);tete();vide();if(O.pret===MOT&&!A&&etat!=="charge")prepare()})}
  return{page,quitte,_:{O,Reech,Bobine,trouve,explique,motMarque,lettres,Z:()=>Z,etat:()=>etat,wav}};
})();
