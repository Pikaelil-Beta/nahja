/* ===== NAHJĀ : la neige (v307) =====
   Des flocons derrière la page, du 1er décembre au 6 janvier, si on l'a choisie (engrenage > « Neige », ST.neige). Chargé par theme.js
   (NJ.neige) au premier besoin, sur toutes les pages. Un seul canvas fixe (#neige), sous le contenu : il ne prend jamais un clic.
   Un peu vivante : la souris (ou le doigt) écarte et entraîne les flocons qu'elle croise, un clic les souffle, le défilement les emporte.
   Ils se posent en bas de l'écran (ou sur le lecteur, #dock) : la couche monte doucement, et la souris la balaie.
   Rien ne bouge onglet caché, pendant Réciter, derrière la bibliothèque 3D, ni sous le flou d'une fenêtre (l'engrenage, un thème…).
   Longueurs en px ; u = 1 pour un texte de 16 px (l'écran règle la taille du texte, donc celle des flocons).
   (v313) Mode Pixel (engrenage > « Police ») : des flocons carrés et des cristaux de quelques gros pixels, jamais tournés ni flous ; en bas, la couche monte
   par marches, comme des blocs de neige. Q = le côté d'un pixel (0 : la neige ordinaire). La main fait pareil dans les deux. */
(()=>{"use strict";
  const R=document.documentElement,K=document.createElement("canvas"),k=K.getContext("2d"),C=4,   // C : largeur d'une colonne de la couche
    alea=(a,b)=>a+Math.random()*(b-a),borne=(x,a,b)=>Math.max(a,Math.min(b,x));
  K.id="neige";K.setAttribute("aria-hidden","true");
  const st=document.createElement("style");
  st.textContent="#neige{position:fixed;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none;opacity:0;transition:opacity .9s}#neige.la{opacity:1}@media print{#neige{display:none}}";
  let W=0,H=0,D=1,u=1,sol=0,T=0,t0=0,sy=0,rid=0,fin=0,ici=null,vuSol=0,
    F=[],E=[],tas=new Float32Array(2),   // les flocons ; la poudre soulevée ; la hauteur de la couche, par colonne
    Q=0,P=[],X=[],teinte=null;           // les images : 6 tailles de flocons, 2 de cristaux ; les couleurs de la couche
  const M={x:-1e4,y:-1e4,vx:0,vy:0,t:0};

  /* ----- les images ----- fond sombre : blanc, un rien de la couleur du texte ; fond clair : la couleur d'accent, très claire (du blanc ne se verrait pas).
     Les flocons les plus proches sont grands et flous, comme trop près de l'œil ; les cristaux ont six branches, deux paires de barbes sur chacune */
  const toile=n=>{const c=document.createElement("canvas");c.width=c.height=Math.max(2,Math.ceil(n*D));const g=c.getContext("2d");g.scale(D,D);return[c,g]};
  // un dessin de cases (« # ») en vrais pixels, sans flou ; m : la moitié de son côté
  const carres=(d,h)=>{const l=d.split("/"),n=l.length,q=Math.round(Q*D),c=document.createElement("canvas");c.width=c.height=n*q;const g=c.getContext("2d");g.fillStyle=h;
    l.forEach((r,y)=>{for(let x=0;x<n;x++)if(r[x]==="#")g.fillRect(x*q,y*q,q,q)});return{c,m:n*q/D/2}};
  const images=()=>{const cs=getComputedStyle(R),v=(n,d)=>{const h=cs.getPropertyValue(n).trim();return NJ.hex2(h)?h:d},clair=NJ.lum(v("--bg","#000000"))>.4,
      rgb=(h,a)=>`rgba(${NJ.hex2(h).map(Math.round).join()},${a})`,ac=v("--acc","#a07a30"),fl=clair?NJ.mixc(ac,"#ffffff",.52):NJ.mixc(v("--ink","#ffffff"),"#ffffff",.6),cr=clair?NJ.mixc(ac,"#ffffff",.34):fl;
    // la couche : sa crête, son corps en haut et en bas
    teinte=clair?[rgb(fl,.85),rgb("#ffffff",.95),rgb(NJ.mixc(fl,"#ffffff",.6),.75)]:[rgb(fl,.8),rgb(fl,.7),rgb(fl,.3)];
    Q=R.dataset.police==="pixel"?Math.max(2,Math.round(3.4*u*D))/D:0;
    if(Q){P=["#","#","##/##","##/##","###/###/###","####/####/####/####"].map(d=>carres(d,rgb(fl,1)));
      X=["#.#.#/.###./##.##/.###./#.#.#","...#.../.#.#.#./..###../###.###/..###../.#.#.#./...#..."].map(d=>carres(d,rgb(cr,1)));return}
    P=[1.15,1.6,2.1,2.7,3.5,4.9].map((r,i)=>{const m=r*u*(i>4?1.35:1.15)+1,[c,g]=toile(2*m),d=g.createRadialGradient(m,m,0,m,m,m),n=[.6,.6,.58,.5,.36,.12][i];
      d.addColorStop(0,rgb(fl,1));d.addColorStop(n,rgb(fl,.94));d.addColorStop((1+n)/2,rgb(fl,.42));d.addColorStop(1,rgb(fl,0));g.fillStyle=d;g.fillRect(0,0,2*m,2*m);return{c,m}});
    X=[6.2,8.6].map(r0=>{const r=r0*u,m=r+1.5,[c,g]=toile(2*m);g.translate(m,m);g.lineCap="round";g.strokeStyle=rgb(cr,1);g.lineWidth=Math.max(.8,.13*r);
      for(let i=0;i<6;i++){g.beginPath();g.moveTo(0,0);g.lineTo(0,-r);for(const[a,l]of[[.42,.36],[.7,.26]])for(const s of[-1,1]){g.moveTo(0,-r*a);g.lineTo(s*r*l*.87,-r*(a+l*.5))}g.stroke();g.rotate(Math.PI/3)}
      return{c,m}})};

  /* ----- un flocon ----- z : 0 loin (petit, lent, pâle), 1 près */
  const renait=(f,y)=>{f.x=alea(0,W);f.y=y;f.vx=f.vy=0;return f};
  const flocon=y=>{const z=Math.random()**1.5,i=Math.min(5,Math.floor(z*6));
    // (g : un cristal, petit ou grand ; un sur six environ)
    return renait({z,i,g:z>.35&&Math.random()<.32?z>.75?2:1:0,v:(20+46*z)*u,al:i>4?.42:.42+.5*z,p:alea(0,6.3),w:alea(.45,1.3),a:alea(5,17)*u,o:alea(0,6.3),vo:alea(-.5,.5)},y)};
  const bosse=i=>(15+6*Math.sin(i*.019)+3.5*Math.sin(i*.053+2))*u;   // jusqu'où la couche monte, colonne par colonne : de petites dunes
  const pose=(x,q)=>{const i=Math.round(x/C);for(let j=-2;j<=2;j++){const n=i+j;if(n<0||n>=tas.length)continue;tas[n]+=q/C*(.3-.08*Math.abs(j))*Math.max(0,1-tas[n]/bosse(n))}};

  /* ----- la taille, la place du bas ----- */
  const bas=()=>{const d=document.getElementById("dock"),r=d&&!d.hidden?d.getBoundingClientRect():null;return r&&r.height&&r.top<H?r.top+1:H};
  const taille=()=>{const w=W;W=R.clientWidth||innerWidth;H=innerHeight;D=Math.min(devicePixelRatio||1,1.5);u=(parseFloat(getComputedStyle(R).fontSize)||16)/16;
    K.width=Math.round(W*D);K.height=Math.round(H*D);sol=bas();
    const n=Math.ceil(W/C)+1,v=tas;tas=new Float32Array(n);for(let i=0;i<n;i++)tas[i]=v.length>2?v[Math.min(v.length-1,i)]:bosse(i)*.42;
    if(w&&w!==W)for(const f of F)f.x*=W/w;
    const nb=Math.round(borne(W*H/(6200*u*u),44,300));while(F.length<nb)F.push(flocon(alea(-20,H)));F.length=nb;images()};

  /* ----- un pas de dt secondes ----- */
  const pas=dt=>{T+=dt;const vent=(9*Math.sin(T*.071)+6*Math.sin(T*.19+1.3))*u,dy=borne(scrollY-sy,-H/2,H/2),frein=Math.exp(-1.9*dt),rp=125*u;sy=scrollY;
    if((vuSol+=dt)>.4){vuSol=0;ici=bas()}
    if(ici!==null)sol+=(ici-sol)*Math.min(1,dt*5);   // (le lecteur arrive ou s'en va : la couche suit)
    for(const f of F){f.vx*=frein;f.vy*=frein;
      const ax=f.x-M.x,ay=f.y-M.y,d2=ax*ax+ay*ay;
      if(d2<rp*rp){const d=Math.sqrt(d2)||1,q=1-d/rp,e=q*q*(.4+.6*f.z)*dt;f.vx+=(ax/d*560*u+M.vx*6)*e;f.vy+=(ay/d*430*u+M.vy*6)*e}
      f.p+=f.w*dt;f.o+=f.vo*dt;f.x+=(vent*(.35+.65*f.z)+Math.sin(f.p)*f.a+f.vx)*dt;
      const m=dy*(.1+.3*f.z),y=f.y;f.y+=(f.v+f.vy)*dt-m;
      if(f.x<-10)f.x+=W+20;else if(f.x>W+10)f.x-=W+20;
      if(m>0&&f.y<-24&&y>=-24)f.y=sol-alea(10,40)*u;   // le défilement l'a fait sortir par le haut : il revient par le bas
      else{const s=sol-(tas[Math.round(f.x/C)]||0);if(f.y>=s){if(m>-2&&f.y<s+30)pose(f.x,(f.g?95:26+13*f.i)*u*u);renait(f,-alea(6,24))}}}
    // la souris passe dans la couche : la neige part devant elle, un peu de poudre s'envole
    const v=Math.abs(M.vx);if(v>50&&M.y>sol-34*u&&M.y<sol+26*u){const c=M.x/C,s=Math.sign(M.vx),e=Math.min(1,v/650)*Math.min(1,dt*10);let q0=0;
      for(let j=-7;j<=7;j++){const i=Math.round(c+j);if(i<0||i>=tas.length)continue;const q=tas[i]*e*(1-Math.abs(j)/8),n=i+s*9;tas[i]-=q;if(n>=0&&n<tas.length)tas[n]+=q*.5;q0+=q*.5}
      for(let n=Math.min(5,q0*C/(12*u*u)+Math.random());n>=1&&E.length<90;n--)E.push({x:M.x+alea(-14,14)*u,y:sol-alea(2,8)*u,vx:M.vx*alea(.12,.4),vy:-alea(50,170)*u,i:Math.random()<.7?0:1})}
    for(let i=E.length;i--;){const p=E[i];p.vx*=Math.exp(-1.6*dt);p.vy=Math.min(70*u,p.vy+230*u*dt);p.x+=p.vx*dt;p.y+=p.vy*dt;if(p.y>=sol-(tas[Math.round(p.x/C)]||0)){pose(p.x,12*u*u);E.splice(i,1)}}
    // une pente trop raide s'écoule
    for(let i=1;i<tas.length;i++){const d=tas[i]-tas[i-1],e=Math.abs(d)-.9;if(e>0){const m=Math.sign(d)*e*.24;tas[i]-=m;tas[i-1]+=m}}
    const f=Math.exp(-7*dt);M.vx*=f;M.vy*=f};

  const dessine=()=>{k.setTransform(D,0,0,D,0,0);k.clearRect(0,0,W,H);if(Q)return blocs();
    for(const f of F){if(f.y<-9)continue;k.globalAlpha=f.al;
      if(f.g){const c=Math.cos(f.o)*D,s=Math.sin(f.o)*D;k.setTransform(c,s,-s,c,f.x*D,f.y*D);const x=X[f.g-1];k.drawImage(x.c,-x.m,-x.m,2*x.m,2*x.m);k.setTransform(D,0,0,D,0,0)}
      else{const p=P[f.i];k.drawImage(p.c,f.x-p.m,f.y-p.m,2*p.m,2*p.m)}}
    k.globalAlpha=.85;for(const e of E){const p=P[e.i];k.drawImage(p.c,e.x-p.m,e.y-p.m,2*p.m,2*p.m)}
    // la couche : pleine en haut, fondue vers le bas, une crête claire
    k.globalAlpha=1;const g=k.createLinearGradient(0,sol-22*u,0,sol);g.addColorStop(0,teinte[1]);g.addColorStop(1,teinte[2]);k.fillStyle=g;
    const trait=()=>{for(let i=0;i<tas.length;i++)k.lineTo(i*C,sol-tas[i])};
    k.beginPath();k.moveTo(0,sol);trait();k.lineTo(W,sol);k.closePath();k.fill();
    k.beginPath();trait();k.strokeStyle=teinte[0];k.lineWidth=1.3*u;k.stroke()};

  // en pixels : chaque flocon sur un point entier de l'écran ; la couche en marches de quatre pixels de large, plus claire en haut, trois tons
  const blocs=()=>{const z=v=>Math.round(v*D)/D,met=(p,x,y)=>k.drawImage(p.c,z(x-p.m),z(y-p.m),2*p.m,2*p.m);
    for(const f of F){if(f.y<-24)continue;k.globalAlpha=f.al;met(f.g?X[f.g-1]:P[f.i],f.x,f.y)}
    k.globalAlpha=.85;for(const e of E)met(P[e.i],e.x,e.y);
    k.globalAlpha=1;const L=4*Q,b=z(sol),h=[];for(let x=0;x<W;x+=L)h.push(Math.round((tas[Math.min(tas.length-1,Math.round((x+L/2)/C))]||0)/Q));
    [[0,1],[1,3],[3,99]].forEach(([de,a],i)=>{k.fillStyle=teinte[i];k.beginPath();h.forEach((n,j)=>{const m=Math.min(n,a)-de;if(m>0)k.rect(j*L,b-(n-de)*Q,L,m*Q)});k.fill()})};

  const cache=()=>{const b=document.body.classList;return b.contains("ogOn")||b.contains("ogfOn")||b.contains("dsnOn")||b.contains("epApOn")||R.classList.contains("b3haut")||/^#reciter/.test(location.hash)};
  const trame=t=>{rid=requestAnimationFrame(trame);const dt=(t-t0)/1000;if(dt<.013)return;t0=t;if(cache()){sy=scrollY;return}pas(Math.min(dt,.05));dessine()};

  /* ----- ce que fait la main ----- */
  addEventListener("pointermove",e=>{if(!rid)return;const n=e.timeStamp||performance.now(),d=Math.max(4,n-M.t);
    if(d<120){const q=Math.min(1,d/40);M.vx+=(borne((e.clientX-M.x)/d*1000,-1500,1500)-M.vx)*q;M.vy+=(borne((e.clientY-M.y)/d*1000,-1500,1500)-M.vy)*q}
    M.x=e.clientX;M.y=e.clientY;M.t=n},{passive:true});
  addEventListener("pointerdown",e=>{if(!rid)return;const r=210*u;
    for(const f of F){const ax=f.x-e.clientX,ay=f.y-e.clientY,d=Math.hypot(ax,ay)||1;if(d<r){const q=(1-d/r)*(.45+.55*f.z)*430*u;f.vx+=ax/d*q;f.vy+=ay/d*q}}},{passive:true});
  const loin=()=>{M.x=M.y=-1e4;M.vx=M.vy=0};
  document.addEventListener("pointerleave",loin);addEventListener("blur",loin);addEventListener("pointerup",e=>{if(e.pointerType!=="mouse")loin()},{passive:true});addEventListener("pointercancel",loin,{passive:true});
  addEventListener("resize",()=>{if(rid)taille()},{passive:true});

  window.NEIGE={
    // tombe=true : on vient de la choisir, elle arrive par le haut ; sinon (page ouverte) il neige déjà
    part(tombe){clearTimeout(fin);if(rid){K.classList.add("la");images();return}
      if(!st.isConnected)document.head.appendChild(st);document.body.appendChild(K);taille();sy=scrollY;
      if(tombe){for(const f of F)f.y=-alea(10,H*1.15);tas.fill(0)}
      t0=performance.now();rid=requestAnimationFrame(trame);void K.offsetWidth;K.classList.add("la")},
    arrete(){if(!rid)return;K.classList.remove("la");clearTimeout(fin);fin=setTimeout(()=>{cancelAnimationFrame(rid);rid=0;K.remove();E=[]},900)}};
  if(NJ.neigeV)NEIGE.part(NJ.neigeV===2);
})();
