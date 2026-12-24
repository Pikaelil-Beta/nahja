/* NAHJĀ — les ornements des pages de mushaf (v315).
   Tout est dessiné ici, à la main, dans l'esprit des mushafs enluminés (bandeau de couleur, rinceaux d'or, lotus), des lithographies anciennes (dentelle d'encre, grands
   panneaux d'arabesques) et des pages à médaillon de marge. Que des fleurs et des feuilles : ni étoile, ni croix, et rien de rond dans du rond (cela fait un œil).
   Un motif est une liste de [rôle, tracé, épaisseur du trait] (sans épaisseur : rempli), dans un bandeau haut de 1. Le rôle choisit la couleur (PAL). Le même motif sert à
   la toile (peins) et au CSS (image : un SVG en url).
   ENLU.encres(couleurs, papier) : les couleurs d'une page ; ENLU.bord : sa bordure ; ENLU.ouvre : le champ d'arabesques d'une page d'ouverture (al-Fātiḥa, al-Baqara) ;
   ENLU.cartouche : le cadre du titre d'une sourate ; ENLU.paillettes : le papier piqué d'or. Les pages les appellent par bordPage() et bordToile() (index.html). */
const ENLU=(()=>{
  const P=Math.PI,S=Math.sin,C=Math.cos,f=v=>+v.toFixed(3),V=new Map(),PT=d=>{let p=V.get(d);if(!p){if(V.size>1500)V.clear();V.set(d,p=new Path2D(d))}return p};
  const liste=(n,F)=>Array.from({length:n},(_,i)=>F(i));

  /* ---- les formes : des tracés (les nombres vont deux par deux, x y) ---- */
  const NB=/(-?[\d.]+)[ ,](-?[\d.]+)/g;
  const met=(d,x,y,a=0,l=1,m=1)=>{const u=C(a)*l,v=S(a)*l;return d.replace(NB,(_,p,q)=>{p=+p;q=+q*m;return f(x+p*u-q*v)+" "+f(y+p*v+q*u)})};   // posé en x, y, tourné de a, long de l ; m = -1 : retourné
  const meme=d=>d,diag=d=>d.replace(NB,(_,a,b)=>b+" "+a),mir=d=>d.replace(NB,(_,a,b)=>f(-a)+" "+b);   // l'autre côté de la diagonale ; x → -x
  // une tige : le long des points q, large de 2 × w(t), t de 0 à 1
  const pts=(F,n)=>liste(n+1,i=>F(i/n));
  const tige=(q,w)=>{const n=q.length-1,g=[],d=[];for(let i=0;i<=n;i++){const a=q[Math.max(0,i-1)],b=q[Math.min(n,i+1)],l=Math.hypot(b[0]-a[0],b[1]-a[1])||1,x=-(b[1]-a[1])/l*w(i/n),y=(b[0]-a[0])/l*w(i/n);g.push([q[i][0]+x,q[i][1]+y]);d.push([q[i][0]-x,q[i][1]-y])}
    return"M"+g.concat(d.reverse()).map(p=>f(p[0])+" "+f(p[1])).join("L")+"Z"};
  // une spirale qui part de p dans la direction a (s : son sens), du rayon r0 au rayon r1, sur T radians
  const spirale=(p,a,s,r0,r1,T)=>{const b=Math.log(r0/r1)/T,u=a+s*(P/2-Math.atan(b)),c=[p[0]+r0*C(u),p[1]+r0*S(u)];
    return{c,pt:t=>{const r=r0*Math.exp(-b*T*t),d=u+P+s*T*t;return[c[0]+r*C(d),c[1]+r*S(d)]},dir:t=>a+s*T*t}};
  // feuilles, de (0,0) vers +x : demi-palmette, acanthe, simple
  const RUMI="M0 0C.1 -.2 .34 -.34 .56 -.26C.76 -.19 .8 -.02 .97 -.1C.98 .1 .8 .22 .6 .17C.52 .15 .46 .1 .4 .05C.42 .18 .34 .29 .18 .28C.24 .2 .2 .12 .13 .08C.08 .05 .03 .03 0 0Z",
    ACAN="M0 0C.05 -.13 .16 -.22 .27 -.22C.3 -.31 .43 -.38 .54 -.33C.62 -.41 .8 -.4 .88 -.28C.97 -.15 .94 .04 .8 .1C.72 .13 .64 .08 .66 0C.68 -.06 .76 -.05 .77 0C.83 -.05 .82 -.15 .74 -.18C.6 -.23 .44 -.12 .3 -.02C.2 .05 .08 .06 0 0Z",
    LAME="M0 0C.18 -.2 .55 -.34 1 -.16C.8 .04 .38 .16 0 0Z";
  // le lotus, de profil, tourné vers +x : pétales du dehors, du milieu, cœur. li : le fin trait entre ses rangs (rôle n), pour qu'il reste net même d'une seule couleur
  const LE="M.02 0C.04 -.2 .16 -.42 .42 -.5C.4 -.38 .44 -.3 .54 -.24C.36 -.24 .2 -.16 .12 0C.2 .16 .36 .24 .54 .24C.44 .3 .4 .38 .42 .5C.16 .42 .04 .2 .02 0Z",
    LM="M.1 0C.16 -.18 .36 -.32 .74 -.36C.68 -.25 .7 -.17 .8 -.1C.56 -.12 .36 -.08 .3 0C.36 .08 .56 .12 .8 .1C.7 .17 .68 .25 .74 .36C.36 .32 .16 .18 .1 0Z",
    LC="M.28 0C.4 -.16 .7 -.16 1 0C.7 .16 .4 .16 .28 0Z";
  const lotus=(x,y,a,l,r=["a","b","c"],n="n",li=.05)=>[LE,LM,LC].flatMap((d,i)=>{const q=met(d,x,y,a,l);return[[n,q,li*l],[r[i],q]]});
  const petale=(x,y,a,r0,r1,l,b=0)=>{const u=C(a),v=S(a),p=(r,s)=>f(x+u*r-v*s)+" "+f(y+v*r+u*s),d=r1-r0;return`M${p(r0,0)}C${p(r0+d*.25,l*.75)} ${p(r0+d*.7,l*1.15)} ${b?p(r1,l*.42)+`Q${p(r1-d*b,0)} ${p(r1,-l*.42)}`:p(r1,0)}C${p(r0+d*.7,-l*1.15)} ${p(r0+d*.25,-l*.75)} ${p(r0,0)}Z`};
  // la fleur en éventail, de profil, tournée vers a : n pétales (r : leurs rôles, à tour de rôle)
  const eventail=(x,y,a,r,n=7,ouv=P*1.12,l=.2,R=["a"])=>liste(n,i=>{const u=i/(n-1)-.5,q=1-.34*Math.abs(u*2)**1.6;return[R[i%R.length],petale(x,y,a+u*ouv,r*.2,r*q,r*l*(1-.18*Math.abs(u*2)),.1)]});
  const ARCHE="M-.5 1C-.5 .74 -.44 .56 -.31 .42C-.19 .3 -.05 .24 0 .05C.05 .24 .19 .3 .31 .42C.44 .56 .5 .74 .5 1Z",
    LANCE="M-.5 1C-.5 .72 -.36 .62 -.27 .46C-.19 .32 -.09 .22 0 .02C.09 .22 .19 .32 .27 .46C.36 .62 .5 .72 .5 1Z",
    // une goutte lobée, la pointe vers le dehors (en haut), le pied vers le dedans
    GOUTTE="M0 -.86C.05 -.62 .24 -.58 .4 -.42C.5 -.32 .5 -.2 .6 -.1C.7 .02 .66 .2 .52 .3C.44 .36 .4 .48 .26 .5C.12 .52 .05 .58 0 .74C-.05 .58 -.12 .52 -.26 .5C-.4 .48 -.44 .36 -.52 .3C-.66 .2 -.7 .02 -.6 -.1C-.5 -.2 -.5 -.32 -.4 -.42C-.24 -.58 -.05 -.62 0 -.86Z",
    // un coin de page, la pointe en (0,0), lobé vers le dedans, symétrique autour de la diagonale
    COIN="M0 0L3.1 0C2.86 .03 2.7 .1 2.6 .24C2.36 .2 2.14 .3 2.05 .48C1.8 .42 1.56 .52 1.45 .74C1.26 .7 1.1 .84 1.1 1.1C.84 1.1 .7 1.26 .74 1.45C.52 1.56 .42 1.8 .48 2.05C.3 2.14 .2 2.36 .24 2.6C.1 2.7 .03 2.86 0 3.1Z";

  /* ---- les motifs ---- */
  // la frise d'arches : un lotus debout dans chaque arche ; entre deux arches, un petit lotus renversé
  const arche=[["g",ARCHE],["l",ARCHE,.04],...[meme,mir].flatMap(m=>[["t",m(met(RUMI,.03,.97,-.62,.44))],["t",m(met(LAME,.05,.86,-1,.36))]]),...lotus(0,.92,-P/2,.62)];
  const entre=[["e",met(LE,0,0,P/2,.46)],["d",met(LM,0,0,P/2,.46)],["e",met(LC,0,0,P/2,.5)]];
  // le rinceau, long de RL : la tige ondule, et dans chaque creux une branche s'enroule jusqu'à sa fleur (lotus, éventail, ou une feuille) ; F : la feuille
  const RL=1.16,rinceau=(F,fl)=>{const La=RL,R=.36,M=[],t=(...d)=>d.forEach(q=>M.push(["t",q])),y=x=>.5-R*C(P*x/La),pe=x=>Math.atan(R*P/La*S(P*x/La)),A=F===ACAN?1.02:1;
    t(tige(pts(t=>{const x=La*(t-.5);return[x,y(x)]},40),t=>.017+.009*S(P*t)));
    const x0=La*.05,s=spirale([x0,y(x0)],pe(x0),1,.41,.21,P*1.5);t(tige(pts(s.pt,56),t=>.022-.008*t));
    const p=s.pt(1),a=Math.atan2(s.c[1]-p[1],s.c[0]-p[0])-.25,bx=p[0]-C(a)*.03,by=p[1]-S(a)*.03;
    if(fl==="lotus")M.push(...lotus(bx,by,a,.47));else if(fl==="eventail")M.push(...eventail(bx,by,a,.4,7,P*1.02,.2,["a","b"]),["c",met(LC,bx-C(a)*.06,by-S(a)*.06,a,.24)]);else t(met(F,bx,by,a+.35,.5,-1),met(LAME,bx,by,a-.5,.3));
    for(const[k,d,ec,l,m]of[[.14,F,-.45,.34*A,1],[.34,F,-.42,.34*A,1],[.57,F,-.42,.3*A,1],[.8,LAME,-.5,.17,1],[.24,LAME,.5,.17,-1],[.46,LAME,.5,.15,-1]])t(met(d,...s.pt(k),s.dir(k)+ec,l,m));
    for(const[k,d,ec,l,m]of[[-.45,F,-.42,.38*A,1],[-.33,LAME,.5,.2,-1],[-.2,LAME,-.45,.2,1],[-.07,LAME,-.42,.17,1]])t(met(d,La*k,y(La*k),pe(La*k)+ec,l,m));
    return M};
  const R1=rinceau(RUMI,"lotus"),R2=rinceau(ACAN,"eventail"),R3=rinceau(RUMI,"feuille");
  // le coin d'un bandeau : un lotus sur la diagonale, trois feuilles de chaque côté
  const coinB=[...[meme,diag].flatMap(m=>[["t",m(met(RUMI,.2,.2,-.1,.52,-1))],["t",m(met(RUMI,.42,.3,.32,.5))],["t",m(met(LAME,.3,.22,-.42,.34))]]),...lotus(.12,.12,P/4,.92)];
  const tresse=[["t","M-.55 .5C-.4 .1 -.1 .06 .06 .2C-.1 .3 -.3 .62 -.55 .5ZM.55 .5C.4 .9 .1 .94 -.06 .8C.1 .7 .3 .38 .55 .5Z"],["a","M0 .3C.1 .38 .1 .62 0 .7C-.1 .62 -.1 .38 0 .3Z"]];
  // les crêtes, tournées vers le dehors : petites arches, ou dentelle de l'ancienne lithographie
  const crete=[["f",ARCHE],["t",met(LC,0,1.05,-P/2,.72)]],dentelle=[["o",LANCE],["p",met(LANCE,0,.13,0,.83)],["o",met(LANCE,0,.24,0,.72)],...eventail(0,.99,-P/2,.62,5,P*.8,.2,["p"])];
  // la palmette, au milieu d'un côté : un lotus debout dans une goutte
  const palmette=[["l",met(GOUTTE,0,0,0,1.12)],["g2",GOUTTE],["l2",met(GOUTTE,0,.005,0,.9),.028],...[meme,mir].flatMap(m=>[["t2",m(met(RUMI,.03,.4,-.5,.46))],["t2",m(met(LAME,.04,.3,-1.05,.42))]]),...lotus(0,.36,-P/2,.78,["am","bm","cm"],"g2")];
  // un coin de page : un lotus sur la diagonale, une tige feuillue le long de chaque bord
  const coinP=(()=>{const M=[["f",COIN],["l",COIN,.07],["t",met(COIN,.09,.09,0,.86),.022]],y=t=>.36-.24*t+.05*S(P*2*t),x=t=>.62+1.98*t;
    for(const m of[meme,diag]){M.push(["t",m(tige(pts(t=>[x(t),y(t)],30),t=>.03-.02*t))],["t",m(met(RUMI,.2,.2,-.16,.5,-1))]);
      for(const[t,d,ec,l,s]of[[.02,RUMI,.55,.5,-1],[.2,RUMI,-.35,.42,1],[.36,RUMI,.42,.42,-1],[.53,LAME,-.4,.3,1],[.62,LAME,.45,.32,-1],[.78,LAME,-.3,.24,1],[.9,LC,0,.3,1]])M.push(["t",m(met(d,x(t),y(t),ec-.1,l,s))])}
    M.push(...lotus(.2,.2,P/4,1.02));return M})();
  // la fleur de la marge : huit pétales bien séparés ; le bourgeon, au bout de son fil
  const F8=(r0,r1,l,b=0,d=0)=>liste(8,i=>petale(0,0,-P/2+(i+d)*P/4,r0,r1,l,b)).join("");
  const marge=[["l",F8(.2,.5,.1,0,.5)],["l",F8(.08,.66,.2,.07)],["f",F8(.15,.595,.145,.07)],["t",F8(.2,.46,.045)]],bourgeon=[["l",met(LE,0,0,0,.9)],["o",met(LC,0,0,0,.95)]];

  /* ---- le cadre du titre : haut de 1, long de R. Un double filet, un fond peint, un lotus à chaque bout, deux tiges qui enlacent la pointe d'un cartouche lobé (le nom y tient) ; m : où commence le cartouche ---- */
  const boite=(x,y,w,h)=>`M${f(x)} ${f(y)}L${f(x+w)} ${f(y)}L${f(x+w)} ${f(y+h)}L${f(x)} ${f(y+h)}Z`;
  const BOUT=[[0,0],[.1,-.02],[.13,-.07],[.17,-.14],[.27,-.13],[.34,-.18],[.37,-.27],[.46,-.26],[.54,-.3],[.6,-.36]];
  // le contour du cartouche, de x = m à R - m (i : en retrait, c : plus petit)
  const contour=(R,m,i=0,c=1)=>{const p=(k,s,u)=>f(s?R-m-i-BOUT[k][0]*c:m+i+BOUT[k][0]*c)+" "+f(.5+BOUT[k][1]*u*c),va=(s,u)=>`C${p(1,s,u)} ${p(2,s,u)} ${p(3,s,u)}C${p(4,s,u)} ${p(5,s,u)} ${p(6,s,u)}C${p(7,s,u)} ${p(8,s,u)} ${p(9,s,u)}`,vient=(s,u)=>`C${p(8,s,u)} ${p(7,s,u)} ${p(6,s,u)}C${p(5,s,u)} ${p(4,s,u)} ${p(3,s,u)}C${p(2,s,u)} ${p(1,s,u)} ${p(0,s,u)}`;
    return`M${p(0,0,1)}${va(0,1)}L${p(9,1,1)}${vient(1,1)}${va(1,-1)}L${p(9,0,-1)}${vient(0,-1)}Z`};
  const bandeau=(R,m=R<6.5?1.38:2.05)=>{const c=contour(R,m),M=[["f",boite(0,0,R,1)],["l",boite(.03,.03,R-.06,.94),.06],["t",boite(.115,.115,R-.23,.77),.02],["p",c],["l",c,.045],["l2",contour(R,m,.09,.86),.02]];
    const q=t=>[1.02+t*(m-.66),.4-.19*Math.min(1,t*2.6)-.02*S(t*5)];
    for(const o of[meme,d=>d.replace(NB,(_,a,b)=>f(R-a)+" "+b)]){const t=(d,...v)=>M.push(["t",o(met(d,...v))]);
      for(const s of[1,-1]){const Y=y=>s>0?1-y:y;t(RUMI,.32,.5+s*.02,-s*1.14,.5,s);t(LAME,.28,.5+s*.03,-s*1.78,.3,s);t(LAME,.7,.5-s*.2,-s*.5,.3,s);
        if(m>1.6){M.push(["t",o(tige(pts(t=>{const[x,y]=q(t);return[x,Y(y)]},24),t=>.024-.014*t))]);
          for(const[k,d,ec,l,u]of[[.1,LAME,-.5,.26,1],[.22,RUMI,.42,.3,-1],[.4,RUMI,.38,.3,-1],[.6,LAME,.4,.24,-1],[.78,LAME,.34,.22,-1],[.95,LC,.02,.3,1]]){const[x,y]=q(k);t(d,x,Y(y),s>0?-ec:ec,l,s>0?-u:u)}}
        else t(LC,m+.04,.5-s*.31,-s*.06,.42)}
      M.push(...lotus(.27,.5,0,.86).map(x=>[x[0],o(x[1]),x[2]]))}
    return M};
  // le cartouche seul, sur un champ d'arabesques
  const reserve=R=>{const c=contour(R,.02);return[["l",c,.3],["f",c,.17],["p",c],["l2",contour(R,.02,.09,.86),.025]]};
  // le numéro de page : une fleur à douze lobes, une feuille de chaque côté (rayon 1)
  const LOBES=(()=>{const n=12,r=.8,p=(a,q)=>f(q*C(a))+" "+f(q*S(a));let d="M"+p(-P/2-P/n,r);for(let i=0;i<n;i++){const a=-P/2+(i*2-1)*P/n;d+=`C${p(a+P/n*.35,r*1.22)} ${p(a+P/n*1.65,r*1.22)} ${p(a+2*P/n,r)}`}return d+"Z"})();
  const numero=[...[meme,mir].flatMap(m=>[["l",m(met(LM,.72,0,0,.62))],["a2",m(met(LC,.66,0,0,.56))]]),["l",met(LOBES,0,0,0,1.1)],["p",LOBES],["l2",met(LOBES,0,0,0,.86),.035]];

  /* ---- peindre ---- */
  const peins=(k,M,Q)=>{for(const[r,d,w]of M){const c=Q[r];if(!c)continue;if(w){k.strokeStyle=c;k.lineWidth=w;k.stroke(PT(d))}else{k.fillStyle=c;k.fill(PT(d))}}};
  // les quatre côtés d'un cadre, à plat : de (0,0) à (L,0), le dedans vers +y ; le coin de chacun est celui du départ
  const cotes=(k,x,y,w,h,F)=>[[x,y,0,w],[x+w,y,P/2,h],[x+w,y+h,P,w],[x,y+h,P*1.5,h]].forEach(([a,b,r,L])=>{k.save();k.translate(a,b);k.rotate(r);F(L);k.restore()});
  // des motifs longs de T sur une bande (L × b), en nombre entier : du milieu vers les deux bouts (m : la place laissée au milieu), ou à la file (impair : un motif au milieu)
  const demi=(k,L,b,T,F,m=0)=>{const z=(L-m)/2,n=Math.max(1,Math.round(z/b/T)),l=z/n;for(const s of[1,-1]){k.save();k.translate(L/2,0);k.scale(s,1);k.translate(m/2,0);for(let i=0;i<n;i++){k.save();k.translate((i+.5)*l,0);k.scale(l/T,b);F(i);k.restore()}k.restore()}};
  const file=(k,L,b,T,F,impair)=>{let n=Math.max(1,Math.round(L/b/T));if(impair&&n%2===0)n+=L/b/T>n?1:-1;const l=L/n;for(let i=0;i<n;i++){k.save();k.translate((i+.5)*l,0);k.scale(l/T,b);F(i);k.restore()}return n};
  const cadre=(k,x,y,w,h,d,e,c)=>{k.strokeStyle=c;k.lineWidth=Math.max(e,.35);k.strokeRect(x+d,y+d,w-2*d,h-2*d)};
  const anneau=(k,x,y,w,h,d,b,c)=>{k.fillStyle=c;k.beginPath();k.rect(x+d,y+d,w-2*d,h-2*d);k.rect(x+d+b,y+d+b,w-2*(d+b),h-2*(d+b));k.fill("evenodd")};
  const roule=(k,M,q)=>i=>{if(i%2){k.translate(0,1);k.scale(1,-1)}peins(k,M,q)};   // (un creux en haut, un creux en bas)
  // un bandeau à rinceau, à d du bord, large de b ; med : la place d'une palmette au milieu de chaque côté
  const ruban=(k,x,y,w,h,d,b,M,q,fond,med)=>{if(fond)anneau(k,x,y,w,h,d,b,fond);
    cotes(k,x+d,y+d,w-2*d,h-2*d,L=>{k.save();k.translate(b,0);demi(k,L-2*b,b,RL,roule(k,M,q),med?b*1.16:0);k.restore();k.save();k.scale(b,b);peins(k,coinB,q);k.restore()})};
  const palmettes=(k,x,y,w,h,d,b,q,l=1)=>cotes(k,x+d,y+d,w-2*d,h-2*d,L=>{k.save();k.translate(L/2,b*.53);k.scale(b*l,b*l);peins(k,palmette,q);k.restore()});
  const couronne=(k,x,y,w,h,cr,T,M,q)=>cotes(k,x+cr,y+cr,w-2*cr,h-2*cr,L=>{k.save();k.translate(0,-cr);const n=file(k,L,cr,T,()=>peins(k,M,q),1);k.restore();
    k.save();k.rotate(-P/4);k.scale(L/n/T*1.1,cr*1.2);k.translate(0,-.92);peins(k,M,q);k.restore()});
  const natte=(k,x,y,w,h,d,b,j,Q)=>cotes(k,x+d,y+d,w-2*d,h-2*d,L=>{k.save();k.translate(j,0);file(k,L-2*j,b,1.15,()=>peins(k,tresse,Q));k.restore()});

  /* ---- les bordures : dans (x, y, w, h), épaisses de e en tout ; chacune rend la place qu'elle prend ---- */
  const BORD={
    enluminure(k,x,y,w,h,e,q){const cr=e*.2,b=e*.55,li=e*.036,d=cr+b+e*.055,ch=e*.12;
      couronne(k,x,y,w,h,cr,.95,crete,q);ruban(k,x,y,w,h,cr,b,R1,q,q.f,1);cadre(k,x,y,w,h,cr,li,q.l);cadre(k,x,y,w,h,cr+b,li,q.l);palmettes(k,x,y,w,h,cr,b,q);
      natte(k,x,y,w,h,d,ch,ch*.3,{t:q.o,a:q.o2});cadre(k,x,y,w,h,d+ch+e*.04,li*.7,q.l);return d+ch+e*.05},
    palmettes(k,x,y,w,h,e,q){const b=e*.84,li=e*.036,q2={...q,n:q.g2,g:q.g2,b:q.b2,c:q.c2};anneau(k,x,y,w,h,0,b,q.x);
      cotes(k,x,y,w,h,L=>{const z=L-2*b;k.save();k.translate(b,0);const n=file(k,z,b,.96,i=>peins(k,arche,i%2?q2:q),1);for(let i=1;i<n;i++){k.save();k.translate(i*z/n,0);k.scale(z/n,b);peins(k,entre,q);k.restore()}k.restore();
        k.save();k.scale(b,b);k.fillStyle=q.g2;k.fillRect(0,0,1,1);peins(k,coinB,{...q,n:q.g2});k.restore();k.fillStyle=q.l;k.fillRect(b-li/2,0,li,b);k.fillRect(L-b-li/2,0,li,b)});
      cadre(k,x,y,w,h,li/2,li,q.l);cadre(k,x,y,w,h,b,li,q.l);cadre(k,x,y,w,h,e*.96,li*.7,q.l);return e*.98},
    arabesque(k,x,y,w,h,e,q){const li=e*.03,b=e*.76,d=e*.1;cadre(k,x,y,w,h,li,li*2,q.o);cadre(k,x,y,w,h,e*.085,li*.7,q.o);ruban(k,x,y,w,h,d,b,R2,{t:q.o,a:q.o2,b:q.o,c:q.o2,n:q.p});
      cadre(k,x,y,w,h,d+b+e*.02,li*.7,q.o);cadre(k,x,y,w,h,d+b+e*.08,li*1.4,q.o);return e*.97},
    lithographie(k,x,y,w,h,e,q){const cr=e*.5,b=e*.24,li=e*.03,c=b*.68;couronne(k,x,y,w,h,cr,.74,dentelle,q);anneau(k,x,y,w,h,cr,b,q.o);natte(k,x,y,w,h,cr+b*.16,c,c*.2,{t:q.p,a:q.p});
      cadre(k,x,y,w,h,cr+b+e*.06,li,q.o);cadre(k,x,y,w,h,cr+b+e*.13,li*.6,q.o);return e*.89},
    medaillons(k,x,y,w,h,e,q){const li=e*.03,b=e*.52,d=e*.2;cadre(k,x,y,w,h,li,li,q.l);cadre(k,x,y,w,h,e*.09,li*.6,q.l);ruban(k,x,y,w,h,d,b,R3,q,q.f,1);cadre(k,x,y,w,h,d,li*1.3,q.l);cadre(k,x,y,w,h,d+b,li*1.3,q.l);
      cadre(k,x,y,w,h,d+b+e*.1,li*.6,q.l);cadre(k,x,y,w,h,d+b+e*.17,li,q.l);palmettes(k,x,y,w,h,d,b,q,1.3);return d+b+e*.19},
    coins(k,x,y,w,h,e,q){const li=e*.03,c=Math.min(e*.94,w*.21,h*.21),d=e*.11;cadre(k,x,y,w,h,li,li*2,q.l);cadre(k,x,y,w,h,d,li*.7,q.l);cadre(k,x,y,w,h,e*.86,li*.6,q.l);cadre(k,x,y,w,h,e*.93,li*1.2,q.l);
      cotes(k,x+d,y+d,w-2*d,h-2*d,()=>{k.save();k.scale(c,c);peins(k,coinP,q);k.restore()});return e*.95},
    // (cote : la marge du dehors, « d » sur une page de droite, « g » sur une page de gauche ; sinon les deux)
    shamsa(k,x,y,w,h,e,q,cote){const li=e*.03,d=e*.8,m=e*.37,H=h-2*d;cadre(k,x,y,w,h,d,li*2.2,q.l);cadre(k,x,y,w,h,d+e*.07,li*.7,q.o);cadre(k,x,y,w,h,d+e*.12,li*.7,q.l);
      for(const s of cote||"dg"){k.save();k.translate(s==="g"?x+m:x+w-m,y+h/2);k.fillStyle=q.l;k.fillRect(-li*.4,-H/2+e*.3,li*.8,H-e*.6);
        for(const u of[1,-1])for(const[yy,l]of[[-H/2+e*.42,.42],[-e*.62,.62]]){k.save();k.scale(1,u);k.translate(0,yy);k.rotate(-P/2);k.scale(e*l,e*l);peins(k,bourgeon,q);k.restore()}
        k.scale(e*.7,e*.7);peins(k,marge,q);k.restore()}return e*.94},
    filet(k,x,y,w,h,e,q){const li=e*.032,b=e*.2,d=e*.09;cadre(k,x,y,w,h,li,li*2,q.l);natte(k,x,y,w,h,d,b,b*1.1,{t:q.o,a:q.l});
      cotes(k,x+d,y+d,w-2*d,h-2*d,()=>{k.save();k.scale(b*1.05,b*1.05);peins(k,lotus(.02,.02,P/4,1.3),{a:q.o,b:q.o,c:q.o,n:q.p});k.restore()});cadre(k,x,y,w,h,d+b+e*.06,li,q.l);cadre(k,x,y,w,h,d+b+e*.13,li*.6,q.l);return d+b+e*.15},
    aucune:()=>0};

  /* ---- la page d'ouverture. En centièmes de la largeur de la page : F = le champ d'arabesques, T = la fenêtre du texte (x, y, w, h), K = un cartouche (w, h) : le nom en haut, les versets en bas ---- */
  const OUV={F:[13.2,13.2,73.6,120.6],T:[20.6,43.2,58.8,62.6],K:[48,9.8]};
  function ouvre(k,u,q){const[X,Y,W,H]=OUV.F.map(v=>v*u),[tx,ty,tw,th]=OUV.T.map(v=>v*u),[cw,ch]=OUV.K.map(v=>v*u),li=u*.3,g=u*.9,hh=ty-Y,bb=Y+H-ty-th,l=tx-X;
    // deux rangs de grandes fleurs, en miroir
    const champ=(y,h)=>{const b=h/2,x=X+g,w=W-2*g;k.save();k.beginPath();k.rect(x,y,w,h);k.clip();for(const r of[0,1]){k.save();k.translate(x,y+r*b);if(r){k.translate(0,b);k.scale(1,-1)}demi(k,w,b,RL,roule(k,R2,q));k.restore()}k.restore()};
    k.fillStyle=q.f;k.fillRect(X,Y,W,H);champ(Y+g,hh-2*g);champ(ty+th+g,bb-2*g);
    for(const s of[1,-1]){k.save();k.translate(s>0?X:X+W,ty+th);k.scale(s,1);k.rotate(-P/2);k.translate(0,l*.08);demi(k,th,l*.84,RL,roule(k,R1,q));k.restore()}
    cadre(k,X,Y,W,H,li,li*2,q.l);cadre(k,X,Y,W,H,g,li*.7,q.t);k.fillStyle=q.p;k.fillRect(tx,ty,tw,th);cadre(k,tx,ty,tw,th,-li,li*2,q.l);cadre(k,tx,ty,tw,th,li*2.6,li*.7,q.l);
    cotes(k,tx+li*2,ty+li*2,tw-4*li,th-4*li,()=>{const c=u*2.27;k.save();k.scale(c,c);peins(k,[["f",COIN],["l",COIN,.12],...lotus(.15,.15,P/4,1.46)],q);k.restore()});
    for(const y of[Y+hh/2,ty+th+bb/2]){k.save();k.translate(X+W/2-cw/2,y-ch/2);k.scale(ch,ch);peins(k,reserve(cw/ch),q);k.restore()}}
  // des paillettes d'or, toujours les mêmes, sur toute la page
  function paillettes(k,w,h){let g=7;const a=()=>(g=(g*16807)%2147483647)/2147483647,u=w/100,n=Math.round(420*h/w/1.47);k.save();
    for(let i=0;i<n;i++){const x=a()*w,y=a()*h,r=u*(.12+.5*a()**3),m=3+Math.floor(a()*3),t=a()*P*2;k.globalAlpha=.35+.5*a();k.fillStyle=a()<.7?"#b98c33":"#dcb765";k.beginPath();for(let j=0;j<m;j++){const v=t+j*2*P/m,q=r*(.6+.7*a());k.lineTo(x+q*C(v),y+q*S(v))}k.fill()}k.restore()}
  const cartouche=(k,x,y,w,h,q)=>{k.save();k.translate(x,y);k.scale(h,h);peins(k,bandeau(Math.round(w/h*10)/10),q);k.restore()};

  /* ---- les couleurs : f le bandeau, t les tiges, a b c les fleurs, n le trait entre leurs pétales, l les filets, l2 les filets fins ; g g2 le fond des arches et des palmettes (g2 : t2, am bm cm leurs feuilles
     et leur fleur), b2 c2 la fleur d'une arche sur deux, x le fond doré derrière les arches, d e leurs petits lotus ; o o2 les encres sur le papier, a2 les feuilles du numéro ; p le papier ---- */
  const PAL={
    or:{f:"#efdfb2",t:"#a07a2c",a:"#8a6724",b:"#fbf5e2",c:"#b48a37",l:"#a07a2c",l2:"#c9a45a",g:"#fbf5e2",g2:"#e2c88a",t2:"#b48a37",am:"#8a6724",bm:"#fbf5e2",cm:"#a07a2c",b2:"#fbf5e2",c2:"#a07a2c",x:"#ead6a2",d:"#fbf5e2",e:"#a07a2c",o:"#a07a2c",o2:"#7a5a1c",a2:"#fbf5e2"},
    lapis:{f:"#1d3a75",t:"#d9b45c",a:"#fbf5e2",b:"#c9574a",c:"#f0cf7e",l:"#b08a34",l2:"#d9b45c",g:"#1d3a75",g2:"#7d1f2d",t2:"#d9b45c",am:"#fbf5e2",bm:"#d9b45c",cm:"#fbf5e2",b2:"#f0cf7e",c2:"#fbf5e2",x:"#c9a24a",d:"#1d3a75",e:"#7d1f2d",o:"#1d3a75",o2:"#a8823a",a2:"#7d1f2d"},
    emeraude:{f:"#1f6b4f",t:"#d9b866",a:"#fbf5e2",b:"#c9574a",c:"#f0cf7e",l:"#a8823a",l2:"#d9b45c",g:"#1f6b4f",g2:"#8e2130",t2:"#d9b45c",am:"#fbf5e2",bm:"#d9b45c",cm:"#fbf5e2",b2:"#f0cf7e",c2:"#fbf5e2",x:"#d9b866",d:"#1f6b4f",e:"#8e2130",o:"#1f6b4f",o2:"#a8823a",a2:"#8e2130"},
    turquoise:{f:"#2f8d99",t:"#f0dfae",a:"#fbf5e2",b:"#d8776a",c:"#f0cf7e",l:"#a8823a",l2:"#d9b45c",g:"#2f8d99",g2:"#1f4e6b",t2:"#5fb4bd",am:"#fbf5e2",bm:"#d8776a",cm:"#f0cf7e",b2:"#8fd0d3",c2:"#f0cf7e",x:"#ead6a2",d:"#fbf5e2",e:"#1f4e6b",o:"#1f6f7a",o2:"#c65f52",a2:"#1f4e6b"},
    bordeaux:{f:"#7d1f2d",t:"#d9b866",a:"#fbf5e2",b:"#5f86bd",c:"#f0cf7e",l:"#b08a34",l2:"#d9b45c",g:"#7d1f2d",g2:"#1d3a75",t2:"#5f86bd",am:"#fbf5e2",bm:"#c9574a",cm:"#f0cf7e",b2:"#c9574a",c2:"#f0cf7e",x:"#d3ad57",d:"#fbf0d0",e:"#7d1f2d",o:"#8e2130",o2:"#a8823a",a2:"#7d1f2d"},
    medine:{f:"#9cbf7c",t:"#fbf5e2",a:"#24508a",b:"#fbf5e2",c:"#b9452f",l:"#9a7428",l2:"#d9b45c",g:"#9cbf7c",g2:"#24508a",t2:"#7fa7d4",am:"#fbf5e2",bm:"#c4432f",cm:"#f0cf7e",b2:"#f0cf7e",c2:"#c4432f",x:"#f3e7c0",d:"#c4432f",e:"#24508a",o:"#5e7f3a",o2:"#b9452f",a2:"#b9452f"},
    encre:{f:"#1d1712",t:"#fbf7ea",a:"#fbf7ea",b:"#fbf7ea",c:"#fbf7ea",l:"#1d1712",l2:"#1d1712",g:"#1d1712",g2:"#1d1712",t2:"#fbf7ea",am:"#fbf7ea",bm:"#fbf7ea",cm:"#fbf7ea",b2:"#fbf7ea",c2:"#fbf7ea",x:"#fbf7ea",d:"#fbf7ea",e:"#1d1712",o:"#1d1712",o2:"#1d1712",a2:"#fbf7ea"}};
  // (à l'encre, les clairs sont le papier lui-même)
  const encres=(id,p)=>{const q={...(PAL[id]||PAL.lapis)};if(id==="encre")for(const r in q)if(q[r]==="#fbf7ea")q[r]=p;return{n:q.f,...q,p}};
  /* ---- les marges du texte (Lire le Coran), en centièmes de la largeur : x les côtés, t en haut, b en bas, n le milieu du numéro de page depuis le bas ; sans grand bandeau, le texte est plus grand ---- */
  const LARGE={x:12.8,t:15.8,b:13,n:6},MARGE={palmettes:{...LARGE,n:5.5},lithographie:{...LARGE,n:6.6},shamsa:{...LARGE,n:4.7},filet:{x:8.4,t:12.2,b:9.8,n:4.8},aucune:{x:6.2,t:10.2,b:10,n:5.4}},marges=id=>MARGE[id]||LARGE;

  // un motif en image, pour le CSS
  const image=(M,q,x,y,w,h)=>`url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" preserveAspectRatio="none">${M.map(([r,d,e])=>q[r]?`<path d="${d}" ${e?`fill="none" stroke="${q[r]}" stroke-width="${e}"`:`fill="${q[r]}"`}/>`:"").join("")}</svg>`)}")`;
  return{PAL,BORD,OUV,encres,marges,ouvre,paillettes,cartouche,
    bord:(k,x,y,w,h,e,id,q,cote)=>{k.save();k.lineJoin="miter";const m=(BORD[id]||BORD.enluminure)(k,x,y,w,h,e,q,cote);k.restore();return m},
    numero:(k,x,y,r,q)=>{k.save();k.translate(x,y);k.scale(r,r);peins(k,numero,q);k.restore()},
    imgTitre:(q,R)=>image(bandeau(R),q,0,0,R,1),imgNumero:q=>image(numero,q,-1.25,-1.25,2.5,2.5)}})();
