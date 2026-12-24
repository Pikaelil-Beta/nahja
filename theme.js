/* Thèmes partagés par toutes les pages : styles prédéfinis supplémentaires + thème personnalisé (roue chromatique) */
(function(){
  const D="--c1:#f59e3c;--c2:#6fb7ff;--c3:#ff8f7a;--c4:#e8648a;--c5:#4ed6c0;--c6:#b99bff;--c7:#9be15d;--c8:#8b949b",
        Lt="--c1:#b06800;--c2:#1560b8;--c3:#c0452f;--c4:#b4204f;--c5:#0b8070;--c6:#6a3fc4;--c7:#3a8316;--c8:#7b848a";
  const st=document.createElement("style");
  st.textContent=
   // Solaire (v239) : le contraire de Lunaire, une lumière dorée qui tombe d'en haut (fond crème doré, encre brun profond, or ambré)
   `[data-theme=solaire]{--bg:#fbf0d2;--card:#fff7e0;--ink:#3a2405;--mute:#86622a;--line:#ebd49c;--acc:#b56a00;--hl:#f7e0a2;--hl2:rgba(214,148,18,.2);${Lt}}`+
   `html[data-theme=solaire]{--lum1:radial-gradient(110vw 70vh at 50% -12vh,#fffdf2 0%,#fff3c9 32%,rgba(251,240,210,0) 72%)}.pv[data-theme=solaire]{--lum1:radial-gradient(ellipse 110% 65% at 50% -12%,#fffdf2 0%,#fff3c9 32%,rgba(251,240,210,0) 72%)}`+
   `[data-theme=bordeaux]{--bg:#1f0f14;--card:#2a161d;--ink:#ecd9d2;--mute:#a98a86;--line:#432630;--acc:#d9a07a;--hl:#3a1d27;--hl2:rgba(217,160,122,.17);${D}}`+
   `[data-theme=solaire] .duo .dessous{color:#c2410c}`;
  document.head.appendChild(st);

  // ----- cadres floraux (dessin original) : coins ornés -----
  const HB='<path d="M21 12C32 12 37 8 46 9C52 10 56 13 58 18C60 22 57 25 54 23C52 21.5 53 19 55 19.5"/><path d="M28 11.5C30 5 35 3 41 4C39 9 33 12 28 11.5Z" fill="#000"/><path d="M35 9.5C37 15 43 17 48 15C46 11 41 9 35 9.5Z"/><circle cx="50" cy="4.5" r="1.3" fill="#000" stroke="none"/>';
  const PT='<path d="M12 12C7.5 9 7.5 4 12 4C16.5 4 16.5 9 12 12Z"/>';
  const corner=t=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" fill="none" stroke="#000" stroke-width="1.3" stroke-linecap="round" stroke-linejoin="round"><g transform="${t}"><g>${HB}</g><g transform="matrix(0 1 1 0 0 0)">${HB}</g>${[0,90,180,270].map(a=>`<g transform="rotate(${a} 12 12)">${PT}</g>`).join("")}<circle cx="12" cy="12" r="1.8" fill="#000" stroke="none"/></g></svg>`;
  // ----- cadres qui font tout le tour (liane fine, liane grimpante, étoiles) -----
  // Un seul SVG à la taille du cadre : 4 bandes en motif répété (pattern en px, donc jamais déformé)
  // + 4 coins dessinés à part. k = échelle (petite version pour les encadrés et les mini-aperçus).
  const at=(x,y,inner)=>`<svg${x?' x="100%"':""}${y?' y="100%"':""} overflow="visible">${inner}</svg>`;
  // c = un dessin pour les 4 coins, ou un tableau de 4 dessins (haut-gauche, haut-droite, bas-gauche, bas-droite)
  const four=c=>[[0,0,"scale(1 1)"],[1,0,"scale(-1 1)"],[0,1,"scale(1 -1)"],[1,1,"scale(-1 -1)"]].map(([x,y,s],i)=>at(x,y,`<g transform="${s}">${Array.isArray(c)?c[i]:c}</g>`)).join("");
  const ST0='fill="none" stroke="#000" stroke-width="1" stroke-linecap="round" stroke-linejoin="round"';
  const frame=(o,k=1)=>{
    const W=o.tw*k,T=o.th*k,C=o.cs*k,g=c=>`<g transform="scale(${k})" ${ST0}>${c}</g>`;
    // o.tiles (facultatif) = un motif différent par côté : haut, bas, gauche, droite
    // o.leaves (facultatif) = feuilles des 4 côtés, à part : elles sont moins rognées près des coins (carré o.cl au lieu de o.cs)
    const pat=(id,c,m)=>`<pattern id="${id}" width="${W}" height="${T}" patternUnits="userSpaceOnUse"${m?` patternTransform="${m}"`:""}>${g(c)}</pattern>`;
    const M=[null,`matrix(1 0 0 -1 0 ${T})`,"matrix(0 1 1 0 0 0)",`matrix(0 1 -1 0 ${T} 0)`];
    const pats=(p,arr)=>["h","b","l","r"].map((s,i)=>pat(p+s,arr[i],M[i])).join("");
    // soft = bord en fondu (les feuilles coupées près d'un coin s'effacent au lieu d'être tranchées net)
    const msk=(id,c,soft)=>`<mask id="${id}" maskUnits="userSpaceOnUse" x="-50%" y="-50%" width="200%" height="200%"><rect x="-50%" y="-50%" width="200%" height="200%" fill="#fff"/>${soft?`<filter id="${id}b" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="${soft}"/></filter><g filter="url(#${id}b)">`:"<g>"}${four(`<rect x="-20" y="-20" width="${c+20}" height="${c+20}" fill="#000"/>`)}</g></mask>`;
    const sides=(p,m)=>`<g mask="url(#${m})"><rect width="100%" height="${T}" fill="url(#${p}h)"/><rect width="${T}" height="100%" fill="url(#${p}l)"/>`+
     at(0,1,`<g transform="translate(0 -${T})"><rect width="100%" height="${T}" fill="url(#${p}b)"/></g>`)+
     at(1,0,`<g transform="translate(-${T} 0)"><rect width="${T}" height="100%" fill="url(#${p}r)"/></g>`)+`</g>`;
    const tl=o.tiles||[o.tile,o.tile,o.tile,o.tile];
    return`<svg xmlns="http://www.w3.org/2000/svg"><defs>${o.defs||""}${pats("",tl)}${o.leaves?pats("f",o.leaves)+msk("k2",o.cl*k,4*k):""}${msk("k",C)}</defs>`+
     sides("","k")+(o.leaves?sides("f","k2"):"")+`${four(o.corners?o.corners.map(g):g(o.corner))}</svg>`;
  };
  // feuille en amande, deux tons (moitié pleine, moitié claire) ; pointe vers +x, base en (0,0)
  const lf=(x,y,a,s=1)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})" stroke="none"><path d="M0 0C2.6-3.4 6.4-3.8 9 0Z" fill="#000"/><path d="M0 0C2.6 3.4 6.4 3.8 9 0Z" fill="#000" fill-opacity=".45"/></g>`;
  const lfs=a=>a.map(q=>lf(...q)).join("");
  // 1) liane fine (feuilles serrées en chapelet, d'après l'image 1)
  // tirage pseudo-aléatoire fixe (même dessin à chaque visite) pour casser la régularité des feuilles
  const rnd=s=>()=>((s=(s*9301+49297)%233280)/233280);
  // Les lianes n'ont plus de tige à elles : elles s'enroulent autour du trait du cadre (cadre minimaliste).
  // Ce trait est à B = 10 px du bord du dessin (le ::after déborde de 9,5 px, voir plus bas) ; coins arrondis de rayon 14.
  const sine=(y0,a,p,len)=>{let d=`M0 ${y0}`;for(let x=0,s=1;x<len;x+=p/2,s=-s){const h=y0+a*1.33*s;d+=`C${x+p*.18} ${h} ${x+p*.32} ${h} ${x+p/2} ${y0}`}return d};
  const F1T=(()=>{const r=rnd(11),sy=x=>10+2*Math.sin(Math.PI*x/14);let o="",x=1.5,up=1;
    while(x<157){const s=up?.6+r()*.25:.7+r()*.45,a=(30+r()*22)*(up?-1:1);o+=lf(+x.toFixed(1),+sy(x).toFixed(2),Math.round(a),+s.toFixed(2));if(r()>.18)up=!up;x+=4.2+r()*5.2}return o})();
  // trait de base (le cadre minimaliste) redessiné sous la liane : il reste visible même si la bordure du thème est très discrète
  const base=(B,cs)=>`<path d="M${cs} ${B}H${B+14}A14 14 0 0 0 ${B} ${B+14}V${cs}" stroke-width=".9"/>`;
  const F1={tw:168,th:22,cs:34,
    tile:`<path d="M0 10H168" stroke-width=".9"/><path d="${sine(10,2,28,168)}"/>`+F1T,
    corner:base(10,34)+'<path d="M34 10C31.6 12.8 28.4 12.6 25.4 10.2C22.4 7.8 18.6 8 16.2 10.4C14 12.6 12.8 14.2 10.6 15.8C8 18.2 8.2 21.2 10.2 24.4C12.4 27.8 12.6 31 10 34"/>'+
      lfs([[27,11.6,40,.95],[24,8.8,-38,.7],[16,10,200,.72],[13.4,13.4,225,.6],[10,16,250,.72],[8.8,24,128,.7],[11.6,27,50,.95]])+
      // nœuds aux raccords coin / côté (les brins s'y rejoignent proprement)
      '<ellipse cx="34" cy="10" rx="1.8" ry="3.4" fill="#000" stroke="none"/><ellipse cx="10" cy="34" rx="3.4" ry="1.8" fill="#000" stroke="none"/>'};
  // feuille de vigne (5 lobes dentelés, nervures en creux, d'après l'image 3) ; pointe vers -y, base en (0,0)
  // large et arrondie (cœur à lobes peu marqués), petites dents sur les bords
  const GL="M0 -1.6C-1.4 -.2-3.6 0-5 -1L-5.3 -.6C-6.8 -2-7.7 -3.8-7.6 -5.8L-6.9 -6C-7.2 -7.6-6.8 -9.2-5.6 -10.4L-5 -9.9C-4.2 -11.6-2.6 -12.8-.9 -13.4L0 -14.4L.9 -13.4C2.6 -12.8 4.2 -11.6 5 -9.9L5.6 -10.4C6.8 -9.2 7.2 -7.6 6.9 -6L7.6 -5.8C7.7 -3.8 6.8 -2 5.3 -.6L5 -1C3.6 0 1.4 -.2 0 -1.6Z";
  const GV="M0 -2.2V-12.6M0 -3L-6.4 -5.8M0 -3L6.4 -5.8M0 -6.5L-4.8 -10.2M0 -6.5L4.8 -10.2M0 -2.6L-3.8 -1M0 -2.6L3.8 -1";
  const VN=`<mask id="vn" maskUnits="userSpaceOnUse" x="-9" y="-16" width="18" height="18"><path d="${GL}" fill="#fff"/><path d="${GV}" fill="none" stroke="#000" stroke-width=".55" stroke-linecap="round"/></mask>`;
  const gl=(x,y,a,s)=>`<g transform="translate(${x} ${y}) rotate(${a}) scale(${s})"><path d="M0 0C.4 2.4-.6 4.4-1.2 6" stroke-width="1"/><rect x="-9" y="-16" width="18" height="18" fill="#000" stroke="none" mask="url(#vn)"/></g>`;
  // feuille de vigne accrochée par le bout de sa tige au point (X,Y) ; a = 0 pointe vers l'extérieur, 180 vers l'intérieur
  const glAt=(X,Y,a,s)=>{const r=a*Math.PI/180,px=-1.2*s,py=6*s,ex=px*Math.cos(r)-py*Math.sin(r),ey=px*Math.sin(r)+py*Math.cos(r);return gl(+(X-ex).toFixed(1),+(Y-ey).toFixed(1),Math.round(a),+s.toFixed(2))};
  // 2) liane grimpante : deux brins enroulés autour du trait du cadre (à 16 px du bord du dessin),
  // feuilles de vigne pareilles dedans et dehors (même nombre, mêmes tailles, mêmes angles),
  // 3 tailles : grande, moyenne, petite ; parfois par deux (deux tailles différentes)
  const GS=[.8,.6,.4]; // grande, moyenne, petite
  // Pour éviter les symétries : chaque côté (haut, bas, gauche, droite) et chaque coin a son propre tirage,
  // le motif est long (288 px) et il existe 3 variantes du cadre, réparties sur les cadres voisins.
  const F2W=288,ang=r=>(r()<.5?-1:1)*(38+r()*24); // feuille inclinée de 38 à 62° (penchée, elle déborde moins)
  // taille au hasard (grande, moyenne, petite), jamais trois fois la même de suite
  const taille=(r,h)=>{let t;do t=r()<.3?0:r()<.55?1:2;while(h.length>1&&h[0]===t&&h[1]===t);h.unshift(t);return t};
  const F2T=seed=>{const r=rnd(seed),sy=x=>16+2.6*Math.sin(Math.PI*x/16),h=[];let o="",x=4+r()*8,out=r()<.5;
    // motif sans couture : une feuille près d'un bout est recopiée à l'autre bout (elle n'est jamais tranchée)
    const leaf=(x,out,s)=>{const a=(out?0:180)+ang(r);for(const dx of [0,-F2W,F2W]){const X=x+dx;if(X>-22&&X<F2W+22)o+=glAt(+X.toFixed(1),+sy(X).toFixed(2),a,s)}};
    while(x<F2W-8){
      const t=taille(r,h);leaf(x,out,GS[t]);
      if(r()<.35){const x2=x+(r()<.5?-1:1)*(3+r()*3),t2=(t+1+(r()<.5?1:0))%3;leaf(x2,r()<.5?!out:out,GS[t2])}
      if(r()<.75)out=!out; // côté qui change souvent : autant dedans que dehors
      x+=11+r()*19}
    return o};
  const F2B=base(16,46)+'<g transform="translate(6 6)"><path d="M40 10C37 13.4 33 13.6 29.4 10.6C26 7.8 21.6 7.8 18.6 10.6C15.8 13.2 14 14.6 11.4 15.8C8 18 7.6 21.6 10 25.2C12.6 29 13.6 33 10 36.6C9.4 37.6 9.6 39 10 40" stroke-width="1.2"/>'+
      '<path d="M40 10C38 8.6 35.6 8.4 33 9.2C30 10.2 27 11.6 24 11.2C20.6 10.8 18 12.4 16 14.2C14.2 16 12.4 17.6 11.2 20C10 22.4 11.4 25 11 27.6C10.6 30.6 9 32.8 9.4 35.6C9.6 37.4 10 38.8 10 40" stroke-width=".6"/></g>';
  // coin : une grande feuille vers l'intérieur, le reste varie d'un coin à l'autre
  // aux raccords coin / côté, un nœud de la liane (petit renflement) : les brins s'y rejoignent proprement
  // quelle que soit la longueur du cadre ; une feuille en part souvent
  const node=(x,y,v)=>`<ellipse cx="${x}" cy="${y}" rx="${v?4.6:2.6}" ry="${v?2.6:4.6}" fill="#000" stroke="none"/>`;
  const F2C=seed=>{const r=rnd(seed);let o=glAt(20.6,20.6,135+(r()-.5)*40,GS[0]);
    if(r()<.7)o+=glAt(20.1,20.1,-45+(r()-.5)*50,GS[r()<.5?1:2]);
    o+=node(46,16)+node(16,46,1);
    if(r()<.75){const out=r()<.5;o+=glAt(46,16,(out?0:180)+ang(r),GS[r()<.6?2:1])}
    if(r()<.75){const out=r()<.5;o+=glAt(16,46,(out?-90:90)+ang(r),GS[r()<.6?2:1])}
    return F2B+o};
  const F2=v=>({tw:F2W,th:42,cs:46,cl:38,defs:VN,
    tile:`<path d="M0 16H${F2W}" stroke-width=".9"/><path d="${sine(16,2.6,32,F2W)}" stroke-width="1.2"/><path d="${sine(16,-1.7,32,F2W)}" stroke-width=".6"/>`,
    leaves:[0,1,2,3].map(i=>F2T(29+v*7+i*101)),
    corners:[0,1,2,3].map(i=>F2C(53+v*11+i*37))});
  // ----- les fleurs (v310) : le seul vocabulaire des ornements du site -----
  // FL.fleur(x,y,r) : une fleur ouverte, 6 pétales au trait et, au cœur, 6 pétales pleins ; FL.petite : 5 pétales pleins ; FL.feuille(x,y,angle,longueur) : une feuille
  // pleine avec sa nervure ; FL.rond(n,R,r) : le contour à n pétales qui entoure un numéro. Tout en noir (masques), la couleur vient du thème.
  const FL=(()=>{
    const f2=v=>+v.toFixed(2),tour=(d,n,o,p="")=>Array.from({length:n},(_,i)=>`<path transform="rotate(${f2(o+i*360/n)})"${p} d="${d}"/>`).join("");
    const pet=(r0,r1,l)=>`M0 ${-r0}C${f2(l)} ${f2(-r0-(r1-r0)*.3)} ${f2(l*1.15)} ${f2(-r0-(r1-r0)*.8)} 0 ${-r1}C${f2(-l*1.15)} ${f2(-r0-(r1-r0)*.8)} ${f2(-l)} ${f2(-r0-(r1-r0)*.3)} 0 ${-r0}Z`;
    const petite=(x,y,r,o=0,n=5)=>`<g transform="translate(${x} ${y}) rotate(${o})" fill="#000" stroke="none">${tour(pet(f2(r*.16),r,r*(n>5?.34:.44)),n,0)}<circle r="${f2(r*.27)}"/></g>`;
    // (un pétale au bout légèrement creusé, comme une églantine)
    const egl=r=>{const a=f2(r*.24),b=f2(r*.46);return`M0 ${-a}C${f2(r*.2)} ${f2(-r*.36)} ${b} ${f2(-r*.62)} ${f2(r*.4)} ${f2(-r*.9)}C${f2(r*.3)} ${f2(-r*1.04)} ${f2(r*.1)} ${f2(-r*1.02)} 0 ${f2(-r*.88)}C${f2(-r*.1)} ${f2(-r*1.02)} ${f2(-r*.3)} ${f2(-r*1.04)} ${f2(-r*.4)} ${f2(-r*.9)}C${-b} ${f2(-r*.62)} ${f2(-r*.2)} ${f2(-r*.36)} 0 ${-a}Z`};
    const fleur=(x,y,r,o=0,e=1.7)=>`<g transform="translate(${x} ${y}) rotate(${o})">${tour(egl(r),6,0,` stroke-width="${e}"`)}</g>`+petite(x,y,f2(r*.52),o,6);
    const feuille=(x,y,a,l)=>`<path transform="translate(${x} ${y}) rotate(${a})" fill="#000" stroke="none" fill-rule="evenodd" d="M0 0C${f2(l*.2)} ${f2(-l*.36)} ${f2(l*.68)} ${f2(-l*.36)} ${l} 0C${f2(l*.68)} ${f2(l*.36)} ${f2(l*.2)} ${f2(l*.36)} 0 0ZM${f2(l*.14)} ${f2(-l*.025)}L${f2(l*.78)} 0L${f2(l*.14)} ${f2(l*.025)}Z"/>`;
    const rond=(n,R,r)=>{const p=i=>{const a=(i+.5)*2*Math.PI/n-Math.PI/2;return f2(R*Math.cos(a))+" "+f2(R*Math.sin(a))};return`M${p(-1)}${Array.from({length:n},(_,i)=>`A${r} ${r} 0 0 1 ${p(i)}`).join("")}Z`};
    return{fleur,petite,feuille,rond}})();

  // 3) fleurs (v310 ; id gardé : « etoiles ») : double filet et petites fleurs, une fleur ouverte dans chaque coin
  const FLV=c=>`<svg xmlns="http://www.w3.org/2000/svg" viewBox="-20 -20 40 40" fill="none" stroke="#000">${c}</svg>`,FLN=p=>FLV(`<path d="${FL.rond(8,16.1,6.8)}" ${p?'fill="#000"':'stroke-width="1.5"'}/>`),FL5=FLV(FL.petite(0,0,19));   // --o-fn, --o-fp : autour d'un numéro (trait, plein) ; --o-f5 : la petite fleur, à la place d'un point ou d'un losange
  const F3={tw:36,th:14,cs:26,
    tile:'<path d="M0 5H14M22 5H36"/><path d="M0 8.5H36" stroke-width=".5"/>'+FL.petite(18,5,3.4),
    corner:'<path d="M26 5H9M5 9V26"/><path d="M26 8.5H12M8.5 12V26" stroke-width=".5"/>'+FL.fleur(16,16,7.5,45,.8)+FL.petite(5,5,4)};
  // 4) mushaf (v307) : le trait du cadre, et un filet fin dedans qui se creuse dans chaque coin autour d'une petite fleur
  const F4={tw:36,th:16,cs:40,tile:'<path d="M0 11.5H36" stroke-width=".9"/>',
    corner:'<path d="M40 11.5H27A15.5 15.5 0 0 1 11.5 27V40" stroke-width=".9"/>'+FL.petite(16.8,16.8,5.4)};
  const FR={mushaf:F4,liane:F1,grimpe:F2(0),etoiles:F3};

  // ----- cadre d'un nom de sourate (v307 ; v310 : que des fleurs) -----
  // Un bandeau comme en tête des sourates dans les mushafs (dessin original) : deux filets, un cartouche au milieu et, à chaque bout, un rinceau : une tige qui
  // ondule, ses feuilles, une fleur dans chaque creux. Tout est calculé pour une hauteur de 100. Trois morceaux : les deux bouts gardent leurs proportions,
  // le milieu (les filets) s'étire ; le bandeau prend donc n'importe quelle largeur (.cds, .cs dans index.html).
  // long : le bout complet (2,66 de large pour 1 de haut) ; court : une seule fleur (1,44) ; num : la place de la fleur du numéro (1,44)
  const CDS=(()=>{
    const {fleur,petite,feuille}=FL,mir=c=>c+`<g transform="matrix(1 0 0 -1 0 100)">${c}</g>`;   // (le bas : reflet du haut)
    const bord=w=>`<path d="M${w} 2H11A9 9 0 0 0 2 11V89A9 9 0 0 0 11 98H${w}" stroke-width="2.4"/>`;
    const bout=(c,w)=>`<path d="M${w} 12H${c+17}L${c+8} 20H${c}A30 30 0 0 0 ${c} 80H${c+8}L${c+17} 88H${w}" stroke-width="1.9"/>`;   // le bout rond du cartouche, et sa petite marche
    const S=(w,c)=>[`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 100" fill="none" stroke="#000" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">`,c,"</svg>"];
    const long=S(266,bord(266)+bout(246,266)+
      `<path d="M14 72C26 90 46 88 56 68S78 14 104 14S136 50 144 66S168 90 184 84S204 78 214 86" stroke-width="2"/>`+
      fleur(35,44,25,0)+fleur(100,56,26,22.5)+fleur(168,42,28,0)+
      feuille(59,62,-8,15)+feuille(71,29,-155,21)+feuille(130,29,-40,19)+feuille(140,57,160,13)+feuille(152,78,155,22)+feuille(158,82,28,13)+feuille(190,83,-62,17)+feuille(214,86,8,19)+feuille(30,85,15,13)+
      `<path d="M190 20C200 13 210 13 220 15" stroke-width="1.6"/>`+feuille(220,15,5,18)+feuille(207,14,52,14)+petite(62,86,7)+petite(120,86,6));
    const court=S(144,bord(144)+bout(124,144)+fleur(51,50,31,0,1.9)+
      mir(feuille(21,27,-135,15)+feuille(24,20,-20,17)+feuille(17,34,118,15)+feuille(76,25,-28,21)+feuille(99,15,4,20)+feuille(89,27,52,14)));
    const num=S(144,bord(144)+bout(124,144)+mir(feuille(13,24,-62,13)+feuille(22,13,18,12)+petite(14,13,5)+feuille(76,25,-28,21)+feuille(99,15,4,20)+feuille(89,27,52,14)));
    const g=a=>a.join(""),d=(a,w)=>`${a[0]}<g transform="matrix(-1 0 0 1 ${w} 0)">${a[1]}</g>${a[2]}`;   // (à droite : le même, retourné)
    return{lg:g(long),ld:d(long,266),cg:g(court),cd:d(court,144),ng:g(num),nd:d(num,144),
      m:'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 100" preserveAspectRatio="none" fill="none" stroke="#000"><path d="M0 2H10M0 98H10" stroke-width="2.4"/><path d="M0 12H10M0 88H10" stroke-width="1.9"/></svg>'};
  })();

  // ----- le fond (v308) : le quadrillage d'un papier d'architecte -----
  // Des petits carreaux de 16 px, un trait un peu plus fort tous les 5 (80 px) ; très pâle, régulier partout. La tuile est un seul grand carreau : aucun raccord.
  // 16 px : un nombre entier de points aussi sur un écran réglé à 125, 150 ou 175 %, sinon les traits seraient inégaux. Il défile avec la page.
  // c = couleur, K = force du grand trait (le petit : 0,42 fois) ; p = le petit carreau (8 px pour les vignettes de Personnalisation)
  const plan=(c,K,p=16)=>{const W=p*5,q=[1,2,3,4].map(i=>`M${i*p}.5 1V${W}M1 ${i*p}.5H${W}`).join("");
    const g=`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${W}" fill="none" stroke="${c}"><path d="${q}" stroke-opacity="${(K*.42).toFixed(3)}"/><path d="M.5 0V${W}M1 .5H${W}" stroke-opacity="${K.toFixed(3)}"/></svg>`;
    return`url("data:image/svg+xml,${g.replace(/"/g,"'").replace(/[%#<>]/g,encodeURIComponent)}")`};
  // la couleur et la force du quadrillage de chaque style ; un style créé prend sa couleur d'accent
  const TR={green:["#d2b565",.075],black:["#c9c9c5",.07],solaire:["#b56a00",.08],bordeaux:["#d9a07a",.08]};

  // séparateur central (même vocabulaire floral) et pétale du curseur de volume
  const LH='<path d="M25 8C21 8 19.5 5 15.5 5.2C12 5.4 11 9 13.8 10C16 10.8 17.2 8.5 15.6 7.6"/><path d="M23 7.3C22 4.3 18.7 2.8 15.8 3.3C16.8 5.8 19.8 7.3 23 7.3Z" fill="#000"/><path d="M20.5 8.8C19.5 11.6 16.5 13 13.5 12.5C14.5 10.2 17 8.8 20.5 8.8Z"/>';
  const div=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 16" fill="none" stroke="#000" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round"><g>${LH}</g><g transform="matrix(-1 0 0 1 64 0)">${LH}</g><g transform="translate(32 8) scale(.5) translate(-12 -12)">${[0,90,180,270].map(a=>`<g transform="rotate(${a} 12 12)">${PT}</g>`).join("")}</g><circle cx="32" cy="8" r="1" fill="#000" stroke="none"/></svg>`;
  const rot=(d,n,o=0)=>Array.from({length:n},(_,i)=>`<path transform="rotate(${o+i*360/n} 16 16)" d="${d}"/>`).join("");
  const fl=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><defs><mask id="m" maskUnits="userSpaceOnUse" x="0" y="0" width="32" height="32"><g fill="#fff">${rot("M16 16C11.6 11.6 12.2 5.4 16 .8C19.8 5.4 20.4 11.6 16 16Z",8)}</g><g fill="none" stroke="#000" stroke-width=".6" stroke-linecap="round">${Array.from({length:8},(_,i)=>`<path transform="rotate(${i*45} 16 16)" d="M16 12.5V4"/>`).join("")}</g><g fill="#fff" stroke="#000" stroke-width=".9" stroke-linejoin="round">${rot("M16 16C13 13.4 13.3 9.2 16 5.8C18.7 9.2 19 13.4 16 16Z",8,22.5)}</g><circle cx="16" cy="16" r="3.3" fill="#fff" stroke="#000" stroke-width=".9"/><circle cx="16" cy="16" r="1.2" fill="#000"/></mask></defs><rect width="32" height="32" fill="#000" mask="url(#m)"/></svg>`;
  const U=x=>'url("data:image/svg+xml,'+encodeURIComponent(x)+'")';
  // .fp = mini-aperçu d'un style de contour dans la fenêtre Personnalisation
  const SEL=".pnw::after,#wc::after,.pvc::after,.cadre::after,.fp::after";
  const mk=(sel,m)=>`${sel}{-webkit-mask:${m};mask:${m}}`;
  const m1="var(--o-tl) 0 0/var(--os,42px) no-repeat,var(--o-tr) 100% 0/var(--os,42px) no-repeat,var(--o-bl) 0 100%/var(--os,42px) no-repeat,var(--o-br) 100% 100%/var(--os,42px) no-repeat";
  const big=K=>`html[data-cadre=${K}] .pnw::after,html[data-cadre=${K}] #wc::after,html[data-cadre=${K}] .cadre::after,.pvc[data-cadre=${K}]::after`;
  const fs=document.createElement("style");
  fs.textContent=`:root{--o-tl:${U(corner(""))};--o-tr:${U(corner("matrix(-1 0 0 1 64 0)"))};--o-bl:${U(corner("matrix(1 0 0 -1 0 64)"))};--o-br:${U(corner("matrix(-1 0 0 -1 64 64)"))};`+
     Object.keys(FR).map(K=>`--o-${K}:${U(frame(FR[K]))};--o-${K}-s:${U(frame(FR[K],.62))};`).join("")+`--o-grimpe-2:${U(frame(F2(1)))};--o-grimpe-3:${U(frame(F2(2)))};--o-div:${U(div)};--o-fl:${U(fl)};--o-fn:${U(FLN(0))};--o-fp:${U(FLN(1))};--o-f5:${U(FL5)};${Object.keys(CDS).map(k=>`--o-c${k}:${U(CDS[k])}`).join(";")}}`+
   // le fond de la page (--fond ; il sert aussi aux écrans entiers : Réciter, menu du carnet) : une lumière douce en haut à gauche, une autre, couleur d'accent, à droite tous les deux écrans, et les traits de construction
   `:root{--lum1:radial-gradient(54rem 30rem at 0 0,color-mix(in srgb,var(--ink) 5%,transparent),transparent);--lum2:radial-gradient(62vw 46% at 100% 50%,color-mix(in srgb,var(--acc) 7%,transparent),transparent);--fond:var(--lum1) 0 0/100% 110vh no-repeat,var(--lum2) 0 0/100% 210vh repeat-y,var(--plan,linear-gradient(transparent,transparent)) 0 0/80px 80px,var(--bg)}`+
   `html{background:var(--fond);transition:background-color .25s}html>body{background:none}`+
   `.pv,.pvc{--lum1:linear-gradient(transparent,transparent);background:var(--lum1),var(--plan,linear-gradient(transparent,transparent)) 0 0/40px 40px,var(--bg)}`+
   `@media print{html{background:none}}`+
   `.pnw,.pvc,.cadre,.fp{position:relative}`+
   `${SEL}{content:"";position:absolute;inset:-6px;pointer-events:none;z-index:2;background:var(--orn,var(--fr,var(--acc)))}`+
   mk(SEL,m1)+
   // grands cadres en taille normale ; petits encadrés (légende, diacritiques) et mini-aperçus en petite taille
   Object.keys(FR).map(K=>mk(big(K),`var(--o-${K}) 0 0/100% 100% no-repeat`)+mk(`html[data-cadre=${K}] details.cadre::after,.fp[data-cadre=${K}]::after`,`var(--o-${K}-s) 0 0/100% 100% no-repeat`)).join("")+
   // lianes : le dessin est décalé pour que la liane tombe pile sur le trait du cadre (10 px, ou 6,2 px en petit)
   [["liane",9.5,5.7],["grimpe",15.5,9.4]].map(([K,a,b])=>`${big(K)}{inset:-${a}px}html[data-cadre=${K}] details.cadre::after,.fp[data-cadre=${K}]::after{inset:-${b}px}`).join("")+
   // lianes : dessin lourd (une feuille de vigne = un masque) ; sur sa propre couche, il n'est peint qu'une fois
   // au lieu d'à chaque survol d'une porte (liane grimpante : 48 → 480 images/s en promenant la souris sur l'accueil)
   `${big("liane")},${big("grimpe")}{will-change:transform}`+
   // liane grimpante : les cadres voisins (portes de l'accueil…) et les fenêtres prennent une autre variante, pour ne jamais se ressembler
   mk(`html[data-cadre=grimpe] .cadre:not(details):nth-child(3n+2)::after,html[data-cadre=grimpe] .pnw::after`,`var(--o-grimpe-2) 0 0/100% 100% no-repeat`)+
   mk(`html[data-cadre=grimpe] .cadre:not(details):nth-child(3n+3)::after,html[data-cadre=grimpe] #wc::after`,`var(--o-grimpe-3) 0 0/100% 100% no-repeat`)+
   // mushaf (v307) : les deux filets ont le même ton, adouci ; en petit, le filet reste à 4 px du bord
   `${big("mushaf")}{opacity:.6}html[data-cadre=mushaf] .cadre{border-color:color-mix(in srgb,var(--fr,var(--acc)) 62%,transparent)}`+
   `html[data-cadre=mushaf] details.cadre::after,.fp[data-cadre=mushaf]::after{inset:-3.7px;opacity:.75}`+
   `${big("min")},.fp[data-cadre=min]::after{display:none}`+
   `#wc::after{inset:-6px}`+
   // légende du tajwid : toujours « coins ornés », quel que soit le contour choisi
   `html[data-cadre] .cadre.fixe::after,.cadre.fixe::after{display:block;inset:-6px;-webkit-mask:${m1};mask:${m1}}`;
  document.head.appendChild(fs);

  // ----- le mode Pixel (v313 ; engrenage > « Police », S.police="pixel") -----
  // Tout le site en pixels, comme un vieux jeu : les lettres (« Nahja Pixel », police/, fabriquée par outils/police/pixel.py), les cadres et les fleurs, les noms des
  // sourates (noms.js), les coins carrés, les boutons en relief, la neige (neige.js). Le texte du Coran garde toujours sa vraie écriture.
  // PX : les ornements, case par case (outils/police/ornements.py ; ne pas modifier à la main) : une ligne après l'autre, a-z = cases vides, A-Z = pleines, 1-9 = à demi.
  /*PX*/const PX={cl:"bZZO/aA/AoB/AgCeCpAzeB/Af1C1eCfDeC1c1BcB1nB/Af1C1gAdBdBdC1bDaDmA/AcB2C2BfChAcEaD1DlA/Ab1K1cEiAdCa1C1C1kA/AbEcEcC1kAh1A1a1A1lA/AcDaAaDcC1lAfDaAaDiA/Ae1A1a1A1eAaAe1A1fAdEcEdCaA/Ad1C1C1eAfCgAc1K1bEaA/AdD1DeAc1bCb1eAcB2C2BcC1bA/AdDaDdAcC1C1CdAf1C1eC1cA/Ad1BcB1cAdKeAe1C1eAfA/ApAd1C1a1C1fAeCfAfA/AaBlAgBaAaBhAmAgA/AaA1kAf1C1a1C1cBbAkAiA/AcAiDdKbCcAhBjA/AdAgAaEbC1C1CaCeAgCjA/AeAeAc1Cc1bCb1bAbAeAeAaDiA/AfEe1CeChCdEdDhB/AsAe1A1iCnCiB/AzlBoB/aA/bZZO",cc:"bZI/aA/AlBmB/AbCgA1hCaCeB/AbEmHdB/Ac1CmC1aAeA/Ad1CdCdC1gA/AgAc1C1cAiA/Ak1C1mA/AhB2C2BiA/Ag1K1hA/AgEcEhA/AhDaAaDiA/Aj1A1a1A1kA/Ai1C1C1jA/AiD1DjA/AiDaDjA/Ai1BcB1kA/AgAkAiA/Ad1CkC1gA/Ac1CmC1aAeA/AbEmHdB/AbCgA1hCaCeB/AlBmB/aA/bZI",cn:"bZI/aA/AzaB/AbBrCaCeB/AbA1pHdB/AtC1aAeA/AsC1gA/AsAiA/AzcA/AzbA/AzbA/AzbA/AzbA/AzbA/AzbA/AzbA/AzbA/AzcA/AsAiA/AsC1gA/AtC1aAeA/AbA1pHdB/AbBrCaCeB/AzaB/aA/bZI",fn:"iC/gBcB/dCgC/cAmA/bAoA/bAoA/bAoA/aAqA/aAqA/AsA/AsA/AsA/aAqA/aAqA/bAoA/bAoA/bAoA/cAmA/dCgC/gBcB/iC",fp:"iC/gG/dM/cO/bQ/bQ/bQ/aS/aS/U/U/U/aS/aS/bQ/bQ/bQ/cO/dM/gG/iC",f5:"c1A1/cC/1G1/D1D/1B1A1B1/a1B1B1/aG/a1B1B1/b2a2",fl:"eC/d1C1/d1C1/aB2C2B/1K1/EcE/aDaAaD/c1A1a1A1/b1C1C1/bD1D/bDaD/b1BcB1",dv:"t1A1/tC/eBj1G1jB/eCbCdD1DdCbC/fCaEb1B1A1B1bEaC/hAb1Cc1B1B1cC1bA/l1CbGbC1/NaAb1B1B1bAaN/s2a2",co:"/////h1A1eD/hCeA/e1G1bA/eD1DbA/e1B1A1B1aA/f1B1B1bA/fGbA/f1B1B1aA/g2a2bA/lC/iC/eD/eA/eA/eA"};/*PX*/
  const pixels=t=>{let a="",b="";t.split("/").forEach((r,y)=>{let x=0;for(const c of r){const k=c.charCodeAt(0),n=k<58?k-48:k<91?k-64:k-96,s=`M${x} ${y}h${n}v1h-${n}z`;if(k<58)b+=s;else if(k<91)a+=s;x+=n}});
    return`<path d="${a}"/>${b?`<path fill-opacity=".5" d="${b}"/>`:""}`};
  let pixelFait=false;
  const pixel=()=>{if(pixelFait)return;pixelFait=true;
    const V=(w,h,c,x="")=>U(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="#000" shape-rendering="crispEdges"${x}>${c}</svg>`),v={},
     // les bouts d'un bandeau : leur largeur exacte (2,66 ou 1,44 fois la hauteur) ; les filets vont jusqu'au bord
     bout=(k,W,w)=>{const c=pixels(PX[k])+`<path d="${[0,3,22,25].map(y=>`M${W-1} ${y}H${w}v1H${W-1}z`).join("")}"/>`;v[k+"g"]=V(w,26,c);v[k+"d"]=V(w,26,`<g transform="matrix(-1 0 0 1 ${w} 0)">${c}</g>`)};
    bout("cl",69,69.16);bout("cc",37,37.44);bout("cn",37,37.44);
    v.cm=V(10,26,`<path d="${[0,3,22,25].map(y=>`M0 ${y}h10v1H0z`).join("")}"/>`,' preserveAspectRatio="none"');
    v.fn=V(21,21,pixels(PX.fn));v.fp=V(21,21,pixels(PX.fp));v.f5=V(9,9,pixels(PX.f5));v.fl=V(13,13,pixels(PX.fl));v.div=V(43,9,pixels(PX.dv));
    const F={tw:36,th:16,cs:40,tile:'<path d="M0 10H36V12H0Z" fill="#000" stroke="none" shape-rendering="crispEdges"/>',corner:`<g transform="scale(2)" fill="#000" stroke="none" shape-rendering="crispEdges">${pixels(PX.co)}</g>`},
     // Fs : le même filet sans fleur, au coin coupé, pour les cadres où le texte est près du bord
     Fs={tw:36,th:12,cs:16,tile:'<path d="M0 6H36V8H0Z" fill="#000" stroke="none" shape-rendering="crispEdges"/>',corner:'<path d="M12 6h4v2h-4zM10 8h2v2h-2zM8 10h2v2h-2zM6 12h2v4h-2z" fill="#000" stroke="none" shape-rendering="crispEdges"/>'};
    const P="html[data-police=pixel]",e=document.createElement("style");e.id="pixel";
    e.textContent=`@font-face{font-family:"Nahja Pixel";src:url(police/nahja-pixel.woff2) format("woff2");font-weight:400;font-display:block}@font-face{font-family:"Nahja Pixel";src:url(police/nahja-pixel-gras.woff2) format("woff2");font-weight:700;font-display:block}@font-face{font-family:"Nahja Pixel Arabe";src:url(police/nahja-pixel.woff2) format("woff2");size-adjust:76%;font-display:block}`+
     // --pxh, --pxo : l'arête claire (en haut, à gauche) et l'arête sombre d'un bloc ; --pxb : son bord ; --px1 : un bloc en relief ; --px2 : un creux
     `${P}{--fx:"Nahja Pixel","UthmanicHafs","Noto Naskh Arabic","Courier Prime","Courier New",monospace;--ft:var(--fx);--flv:var(--fx);font-synthesis:none;--pxh:color-mix(in srgb,var(--ink) 24%,transparent);--pxo:rgb(0 0 0/.5);--pxb:color-mix(in srgb,var(--bg) 35%,#000);--px1:inset 2px 2px 0 var(--pxh),inset -2px -2px 0 var(--pxo);--px2:inset 2px 2px 0 var(--pxo),inset -2px -2px 0 var(--pxh)}`+
     `${P}:is([data-theme=light],[data-theme=solaire]){--pxh:rgb(255 255 255/.8);--pxo:color-mix(in srgb,var(--ink) 24%,transparent);--pxb:color-mix(in srgb,var(--ink) 60%,var(--bg))}`+
     `${P} *,${P} *::before,${P} *::after{border-radius:0!important}`+
     // les titres : une ombre nette, décalée d'un pixel de la lettre
     `${P} :is(h1,h2,h3,.door b,.haut h1,#titre):not(.ar,.a,[lang=ar]){text-shadow:.1em .1em 0 color-mix(in srgb,currentColor 28%,transparent)}`+
     `${P} :is(.door,.cot,.qtit,.hcl) .ar{font-family:"Nahja Pixel Arabe","UthmanicHafs",serif}`+   // (les titres en arabe ; le même dessin, un peu plus petit : ses lettres sont grandes)
     // les boutons en relief, les panneaux, les cases du menu
     `${P} :is(.ib:not(#mn,#mp),#b1,#b2,#b3,.psu,.pso,.pcar .disb,.ntb,.ntmv,.cpgg,.cpsans,.cpgo,.rcpl,.rcgo,#wm,.disv,.rcfb button,.lgs button,.pol button,.frs button,.ogm){border:2px solid var(--pxb);box-shadow:var(--px1)}${P} .og.on{box-shadow:var(--px1)}`+
     `${P} :is(.ib:not(#mn,#mp,#dpp),#b1,#b2,#b3,.psu,.pso,.pcar .disb,.ntb,.ntmv,.cpgg,.cpsans,.rcpl,#wm,.disv,.lgs button,.pol button,.frs button):not(.on,[aria-pressed=true],[data-e=joue],[data-e=ecoute],[data-e=attente]){background:color-mix(in srgb,var(--ink) 11%,var(--bg))}`+
     `${P} :is(.ib:not(#mn,#mp),#b1,#b2,#b3,.psu,.pso,.pcar .disb,.ntb,.cpgg,.cpsans,.cpgo,.rcpl,.rcgo,#wm,.disv,.rcfb button,.lgs button,.pol button,.frs button):active{box-shadow:var(--px2)}`+
     `${P} :is(.ogic,.ogs,#cpm,#cpp,.ntrs){box-shadow:var(--px2)}${P} .ogs::after{box-shadow:var(--px1)}${P} :is(.cadre,.pn,.card:not(.cs),.disb){border-width:2px}`+
     `${P} #ogo i{--ic:url(img/icones/cog.svg)!important}${P} #ogo[aria-expanded=true] i{rotate:90deg}`+
     `${P}{${Object.keys(v).map(k=>`--o-${k}:${v[k]}`).join(";")};--o-mushaf:${U(frame(F))};--o-mushaf-s:${U(frame(Fs))}}`+
     `${P}[data-cadre=mushaf] :is(details,.hdt,.psc,.ecg,.hcours,.trz).cadre::after,${P}[data-cadre] .cadre.fixe::after{inset:-2px;-webkit-mask:var(--o-mushaf-s) 0 0/100% 100% no-repeat;mask:var(--o-mushaf-s) 0 0/100% 100% no-repeat}`;
    document.head.appendChild(e)};
  const hex2=h=>{const m=/^#?([0-9a-f]{6})$/i.exec(String(h).trim());if(!m)return null;const n=parseInt(m[1],16);return[n>>16,n>>8&255,n&255]};
  const rgb2=a=>"#"+a.map(v=>Math.round(Math.max(0,Math.min(255,v))).toString(16).padStart(2,"0")).join("");
  const mixc=(a,b,t)=>{const x=hex2(a),y=hex2(b);return rgb2(x.map((v,i)=>v+(y[i]-v)*t))};
  const lum=h=>{const[r,g,b]=hex2(h).map(v=>{v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*r+.7152*g+.0722*b};
  const ratio=(a,b)=>{const x=lum(a),y=lum(b);return(Math.max(x,y)+.05)/(Math.min(x,y)+.05)};
  const hsv2=(h,s,v)=>{const f=n=>{const k=(n+h/60)%6;return(v-v*s*Math.max(0,Math.min(k,4-k,1)))*255};return[f(5),f(3),f(1)]};
  const rgb2hsv=a=>{const r=a[0]/255,g=a[1]/255,b=a[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),d=mx-mn;let h=0;if(d){h=mx===r?((g-b)/d)%6:mx===g?(b-r)/d+2:(r-g)/d+4;h*=60;if(h<0)h+=360}return[h,mx?d/mx:0,mx]};
  // variables CSS déduites des 4 couleurs choisies (+ texte arabe optionnel)
  const vars=c=>{const a=hex2(c.acc);return{"--bg":c.bg,"--ink":c.ink,"--mute":c.mute,"--acc":c.acc,"--card":mixc(c.bg,c.ink,.07),"--line":c.line||mixc(c.bg,c.ink,.18),"--hl":mixc(c.bg,c.acc,.14),"--hl2":`rgba(${a[0]},${a[1]},${a[2]},.17)`,"--ar":c.ar||c.ink,...(hex2(c.fr)?{"--fr":c.fr}:{}),...(hex2(c.orn)?{"--orn":c.orn}:{})}};
  const names=["--bg","--card","--ink","--mute","--line","--acc","--hl","--hl2","--ar","--fr","--orn"];
  // les traits de construction d'un style (son nom, ou ses couleurs) ; mini = la petite tuile des vignettes
  const MEM={};let traitsVus="";
  const traits=(x,mini)=>{const[c,k]=typeof x==="string"?TR[x]||TR.black:[hex2(x.acc)?rgb2(hex2(x.acc)):"#888888",lum(x.bg)>.4?.08:.075],n=c+k+(mini?"m":"");
    const f=()=>mini?plan(c,k*1.3,8):plan(c,k);return typeof x==="string"?MEM[n]||(MEM[n]=f()):f()};
  window.NJ={hex2,rgb2,mixc,lum,ratio,hsv2,rgb2hsv,vars,traits,pixel};
  /* ----- la neige (v307) ----- du 1er décembre au 6 janvier, si on l'a choisie (engrenage > « Neige », S.neige) : neige.js, chargé seulement alors.
     NJ.hiver() : est-ce la période ? NJ.neige(S,tombe) : elle tombe ou s'arrête, aux couleurs du thème (applyTheme l'appelle à chaque page et à chaque
     changement de thème) ; tombe : on vient de la choisir, elle arrive par le haut. NJ.neigeV : ce qu'on veut (0 non, 1 oui, 2 par le haut), lu par neige.js. */
  NJ.hiver=()=>{const d=new Date(),m=d.getMonth();return m===11||m===0&&d.getDate()<7};
  NJ.neige=(S,tombe)=>{NJ.neigeV=S&&S.neige&&NJ.hiver()?tombe?2:1:0;if(window.NEIGE){NJ.neigeV?NEIGE.part(tombe):NEIGE.arrete();return}
    if(!NJ.neigeV||document.getElementById("neigejs"))return;const s=document.createElement("script");s.id="neigejs";s.src="neige.js";s.onerror=()=>s.remove();document.head.appendChild(s)};
  window.applyTheme=function(S){
    if(S.theme==="pourpre"||S.theme==="grenat")S.theme="bordeaux";   // styles retirés en v33 : on passe au plus proche
    S.theme={gray:"black",bleu:"black",light:"solaire",sepia:"solaire"}[S.theme]||S.theme;   // styles retirés en v239
    if(S.cadre==="vigne")S.cadre="liane";                             // « vigne » renommée en v38
    const d=document.documentElement,s=d.style;names.forEach(n=>s.removeProperty(n));
    if(!S.neuf307){S.neuf307=1;S.cadre="mushaf"}                      // (v307) les thèmes refaits : tout le monde passe une fois au contour « Mushaf » ; les anciens restent au choix
    d.dataset.cadre=S.cadre||"mushaf";
    const px=S.police==="pixel";if(px)pixel();
    if(px!==(d.dataset.police==="pixel")){if(px)d.dataset.police="pixel";else delete d.dataset.police;
      if(window.nomVec)document.querySelectorAll(".nomv").forEach(x=>{x.outerHTML=nomVec(+x.dataset.s,+x.dataset.t)})}   // (les noms de sourates déjà dans la page)
    const c=S.theme==="custom"&&S.cust&&hex2(S.cust.bg)&&hex2(S.cust.ink)&&hex2(S.cust.mute)&&hex2(S.cust.acc)?S.cust:null;
    const traits=NJ.traits(c||(S.theme==="custom"?"black":S.theme));if(traits!==traitsVus)s.setProperty("--plan",traitsVus=traits);
    if(!c){d.dataset.theme=S.theme==="custom"?"black":S.theme;NJ.neige(S);return}
    d.dataset.theme=lum(c.bg)>.4?"light":"black";   // palette des couleurs du tajwid adaptée au fond
    const v=vars(c);for(const k in v)s.setProperty(k,v[k]);
    NJ.neige(S);
  };
})();
/* ----- une fois par visite (v159) -----
   NJ.uneFois(k) : true la 1re fois dans la visite (puis false), pour les animations d'arrivée (page Coran, chemin des prophètes).
   Une nouvelle visite commence : dans un nouvel onglet (sessionStorage vide), après 20 min sans rien faire sur le site, ou quand
   on revient d'un autre site (la page est chargée depuis une adresse qui n'est pas NAHJĀ). */
(()=>{const SS=sessionStorage,ACT="nahja-actif",VU="nahja-vu-",INACTIF=20*60e3;
  const lit=k=>{try{return SS.getItem(k)}catch(e){return null}},met=(k,v)=>{try{SS.setItem(k,v)}catch(e){}};
  const nouvelle=()=>{try{Object.keys(SS).filter(k=>k.startsWith(VU)).forEach(k=>SS.removeItem(k))}catch(e){}};
  let ext=false;try{ext=!document.referrer||new URL(document.referrer).origin!==location.origin}catch(e){ext=true}
  const nav=(performance.getEntriesByType&&performance.getEntriesByType("navigation")[0])||{};
  if(ext&&nav.type!=="reload")nouvelle();   // (arrivée d'ailleurs ; un simple rechargement ne compte pas)
  let der=0;const vit=()=>{const n=Date.now();if(n-der<5000)return;der=n;
    if(n-(+lit(ACT)||0)>INACTIF)nouvelle();met(ACT,String(n))};
  vit();["pointerdown","keydown","wheel","touchstart"].forEach(e=>addEventListener(e,vit,{passive:true,capture:true}));
  NJ.uneFois=k=>{const n=Date.now();if(n-(+lit(ACT)||0)>INACTIF)nouvelle();met(ACT,String(n));der=n;
    if(lit(VU+k))return false;met(VU+k,"1");return true};
  // (v307) déjà fait pendant cette visite ? (sans le noter)
  NJ.dejaVu=k=>{if(Date.now()-(+lit(ACT)||0)>INACTIF)nouvelle();return!!lit(VU+k)};
})();
/* ----- polices (v269) : la machine à écrire (Courier Prime, --fx) pour tout le texte en français, sur toutes les pages ;
   les titres en Fraunces (--ft), car la machine à écrire rend mal en gros titre. L'arabe garde ses polices (classes .ar, .a, lang=ar).
   (Avant v269, la machine à écrire n'était que dans les parties « techniques » et dans Apprendre.) ----- */
(()=>{
  const l=document.createElement("link");l.rel="stylesheet";l.href="https://fonts.googleapis.com/css2?family=Courier+Prime:ital,wght@0,400;0,700;1,400&display=swap";document.head.appendChild(l);
  const s=document.createElement("style");
  s.textContent=`:root{--fx:"Courier Prime","UthmanicHafs","Noto Naskh Arabic","Courier New",monospace;--ft:Fraunces,Georgia,"UthmanicHafs",serif}
    :is(h1,h2,h3,h4,.door b,.haut h1,#titre):not(.ar,.a,[lang=ar]){font-family:var(--ft)!important}`;
  document.head.appendChild(s);
})();