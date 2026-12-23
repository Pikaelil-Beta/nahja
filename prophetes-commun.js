let ST={theme:"black",lang:"fr",cadre:"mushaf"};
try{Object.assign(ST,JSON.parse(localStorage.getItem("nahja")||"{}"))}catch(e){}
window.applyTheme?applyTheme(ST):(document.documentElement.dataset.theme=ST.theme);
const L=(fr,en)=>ST.lang==="fr"?fr:en;
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=i=>document.getElementById(i);
// (v269) la même pilule que sur les autres pages : une icône et son nom ; « Prophètes » est la page en cours
{const h=document.querySelector(".haut"),r=$("ret");if(h&&r&&!$("ong")){
  const O=[["index.html","home","Accueil","Home"],["index.html#notes","notebook","Carnet","Notes"],["index.html#quran","livre-ouvert","Coran","Quran"],["index.html#reciter","micro","Réciter","Recite"]];   // (v297 : plus d'onglets Apprendre, Adoration, Prophètes, Hadiths)
  const n=document.createElement("nav");n.className="ong";n.id="ong";n.setAttribute("aria-label","Sections");
  n.innerHTML=O.map(([u,i,f,e])=>{const on=u==="prophetes.html";return`<a class="og${on?" on":""}" href="${u}"${on?' aria-current="page"':""}><i style="--ic:url(img/icones/${i}.svg)" aria-hidden="true"></i><span class="ogn">${L(f,e)}</span></a>`}).join("");
  r.after(n);
  const c=n.querySelector(".on");if(c&&n.scrollWidth>n.clientWidth+2)n.scrollLeft=c.offsetLeft-(n.clientWidth-c.offsetWidth)/2}}
// Échap = bouton retour de la page
addEventListener("keydown",e=>{if(e.key==="Escape"&&$("ret")){e.preventDefault();location.href=$("ret").href}});
const charger=()=>fetch("prophetes.json").then(x=>{if(!x.ok)throw 0;return x.json()});
const fiche=(p,i,balise,attr)=>{const m=/^(.*?)(?: \((.*)\))?$/.exec(p.nom);
  return `<${balise} class="card" ${attr}><span class="dia"><span>${i+1}</span></span><span class="nm"><b>${esc(m[1])}</b><small>${esc(m[2]||"")}</small></span><span class="rt"><span class="ar">${p.ar}</span></span></${balise}>`};
/* ----- fil (v300) : la ligne qui se trace au défilement (chemin des prophètes, récit) -----
   Idée prise à ysuriadesign.co (« One Thread ») et refaite : un fil lumineux, couleur d'accent du thème, se dessine
   pendant qu'on descend. Sa tête reste vers 58 % de la hauteur de l'écran, rattrape le défilement en douceur
   et lâche des étincelles quand on va vite ; devant elle, le reste du chemin attend en pointillés pâles.
   f=Fil(canvas,{tete,poussiere,chaque}) ; f.trace(P) : P = points de passage en coordonnées de la page
   [{x,y,r,cote,ecart,k}] ; r > 0 : le fil fait un tour complet (rayon r) autour du point, entré par le côté cote (-1 gauche, 1 droite) ;
   ecart : le tronçon qui arrive au point se gonfle d'autant sur le côté ; k : défilement où ce point est atteint (sinon y).
   f.saute() : la tête va tout de suite où elle doit (après un saut de défilement). chaque(sy,c) : appelé à chaque image.
   Canvas fixé à l'écran : seul ce qui se voit est dessiné ; rien ne tourne quand rien ne bouge. */
function Fil(cv,o={}){
  const g=cv.getContext("2d"),calme=matchMedia("(prefers-reduced-motion:reduce)").matches,cs=getComputedStyle(document.documentElement);
  const TETE=o.tete??.58,po=[],et=[];
  let X=[],Y=[],K=[],W=0,H=0,c=null,raf=0,tp=0,reste=0,acc="#ccc",ink="#ddd",rgb=[200,200,200];
  for(let k=0;k<(calme?0:o.poussiere??44);k++)po.push({x:Math.random(),y:Math.random(),z:.2+Math.random()*.8,r:.5+Math.random()*1.5,ph:Math.random()*6.3});
  const va=()=>{raf=raf||requestAnimationFrame(image)};
  const rgba=a=>`rgba(${rgb[0]},${rgb[1]},${rgb[2]},${a})`;
  function couleurs(){
    const a=cs.getPropertyValue("--acc").trim()||acc;ink=cs.getPropertyValue("--ink").trim()||ink;
    if(a!==acc){acc=a;g.fillStyle="#000";g.fillStyle=acc;const h=g.fillStyle;if(h[0]==="#")rgb=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16));else{const m=h.match(/[\d.]+/g);if(m)rgb=m.slice(0,3).map(Number)}}
  }
  function taille(){const d=Math.min(devicePixelRatio||1,2);W=innerWidth;H=innerHeight;cv.width=W*d;cv.height=H*d;g.setTransform(d,0,0,d,0,0);va()}
  function trace(P){
    X=[];Y=[];K=[];let px=null,py=0,pk=0;
    const pose=(x,y,k)=>{X.push(x);Y.push(y);K.push(Math.max(k,K.length?K[K.length-1]:-1e9))};
    P.forEach((p,i)=>{
      const r=p.r||0,cote=p.cote||-1,ex=p.x+cote*r,ey=p.y,k0=p.k??p.y,kin=r?k0-r*1.3:k0,kout=r?k0+r*1.3:k0;
      if(px===null)pose(ex,ey,i?kin:Math.min(kin,TETE*innerHeight*.9));
      else{ // tronçon : courbe de Bézier aux tangentes verticales (le fil descend, ondule, arrive droit sur la boucle)
        const h=ey-py,s=p.ecart||0,n=Math.max(12,Math.ceil(Math.hypot(h,ex-px)/5)),tx=[],ty=[],tl=[];let L=0,ax=px,ay=py;
        for(let j=1;j<=n;j++){const t=j/n,u=1-t,b0=u*u*u,b1=3*u*u*t,b2=3*u*t*t,b3=t*t*t;
          const x=b0*px+b1*(px+s)+b2*(ex+s*.6)+b3*ex,y=b0*py+b1*(py+h*.45)+b2*(ey-h*.45)+b3*ey;
          L+=Math.hypot(x-ax,y-ay);ax=x;ay=y;tx.push(x);ty.push(y);tl.push(L)}
        tx.forEach((x,j)=>pose(x,ty[j],pk+(kin-pk)*tl[j]/(L||1)));
      }
      if(r){const n=Math.max(24,Math.ceil(2*Math.PI*r/4)),a0=cote<0?Math.PI:0,sens=cote<0?-1:1;
        for(let j=1;j<=n;j++){const a=a0+sens*2*Math.PI*j/n;pose(p.x+r*Math.cos(a),p.y+r*Math.sin(a),kin+(kout-kin)*j/n)}}
      px=ex;py=ey;pk=kout;
    });
    va();
  }
  // position (fractionnaire) de la tête dans la liste des points pour un défilement donné
  function rang(cc){const n=K.length;if(!n||cc<K[0])return -1;if(cc>=K[n-1])return n-1;let lo=0,hi=n-1;
    while(hi-lo>1){const m=(lo+hi)>>1;if(K[m]<=cc)lo=m;else hi=m}return lo+(cc-K[lo])/((K[hi]-K[lo])||1)}
  function morceau(a,b,sy){const p=new Path2D();let on=false;
    for(let i=Math.max(0,a);i<=b;i++){const y=Y[i]-sy;if(y<-90||y>H+90){on=false;continue}if(on)p.lineTo(X[i],y);else{p.moveTo(X[i],y);on=true}}return p}
  function image(t){
    raf=0;const dt=Math.min(.05,tp?(t-tp)/1000:.016);tp=t;couleurs();
    const sy=scrollY,cib=sy+TETE*H,avant=c;
    if(c===null||calme)c=cib;else{c+=(cib-c)*(1-Math.exp(-dt*7));if(Math.abs(cib-c)<.4)c=cib}
    const f=rang(c),i0=Math.floor(f),fr=f-i0;
    g.clearRect(0,0,W,H);g.lineCap=g.lineJoin="round";
    // poussière en profondeur : les grains proches remontent plus vite que les lointains
    po.forEach(p=>{const z=p.z,y=((p.y*H*1.3-sy*z*.45)%(H*1.3)+H*1.3)%(H*1.3)-H*.15,x=p.x*W+Math.sin(p.ph+sy*.0016*z)*14*z;
      g.fillStyle=rgba((.06+.2*z*z).toFixed(3));g.beginPath();g.arc(x,y,p.r*(.5+z),0,6.283);g.fill()});
    if(X.length){
      // le chemin qui reste, en pointillés pâles
      g.setLineDash([1.5,9]);g.lineWidth=1.2;g.strokeStyle=rgba(.28);g.stroke(morceau(Math.max(0,i0),X.length-1,sy));g.setLineDash([]);
      if(f>=0){
        const hx=i0<X.length-1?X[i0]+(X[i0+1]-X[i0])*fr:X[i0],hy=(i0<Y.length-1?Y[i0]+(Y[i0+1]-Y[i0])*fr:Y[i0])-sy;
        const tr=morceau(0,i0,sy);tr.lineTo(hx,hy);
        // fil tracé : halo large, halo serré, puis le trait
        g.strokeStyle=rgba(.07);g.lineWidth=13;g.stroke(tr);g.strokeStyle=rgba(.17);g.lineWidth=5.5;g.stroke(tr);g.strokeStyle=acc;g.lineWidth=1.8;g.stroke(tr);
        // la traîne près de la tête : plus épaisse, éclatante
        if(!calme){const q=morceau(i0-70,i0,sy);q.lineTo(hx,hy);g.save();g.shadowColor=acc;g.shadowBlur=16;g.strokeStyle=ink;g.lineWidth=2.6;g.stroke(q);g.restore()}
        if(hy>-60&&hy<H+60){
          const gr=g.createRadialGradient(hx,hy,0,hx,hy,54);gr.addColorStop(0,rgba(.5));gr.addColorStop(.35,rgba(.14));gr.addColorStop(1,rgba(0));
          g.fillStyle=gr;g.beginPath();g.arc(hx,hy,54,0,6.283);g.fill();
          g.strokeStyle=rgba(.65);g.lineWidth=1;g.beginPath();g.arc(hx,hy,8+(calme?0:2*Math.sin(t/180)),0,6.283);g.stroke();
          g.fillStyle=ink;g.beginPath();g.arc(hx,hy,3.2,0,6.283);g.fill();
          // étincelles : d'autant plus nombreuses qu'on descend vite (elles restent posées dans la page)
          if(!calme&&avant!==null){reste+=Math.min(7,Math.abs(c-avant)*.22);
            while(reste>=1&&et.length<160){reste--;const a=Math.random()*6.283,v=20+Math.random()*90;
              et.push({x:hx,y:hy+sy,vx:Math.cos(a)*v,vy:Math.sin(a)*v-30,v:0,m:.5+Math.random()*.8,r:.6+Math.random()*1.3})}}
        }
      }
    }
    for(let k=et.length-1;k>=0;k--){const e=et[k];e.v+=dt;if(e.v>=e.m){et.splice(k,1);continue}
      e.vx*=1-dt*1.8;e.vy=e.vy*(1-dt*1.8)+70*dt;e.x+=e.vx*dt;e.y+=e.vy*dt;const a=1-e.v/e.m;
      g.fillStyle=rgba((a*.9).toFixed(3));g.beginPath();g.arc(e.x,e.y-sy,e.r*(.4+a),0,6.283);g.fill()}
    if(o.chaque)o.chaque(sy,c);
    if(c!==cib||et.length)va();
  }
  addEventListener("scroll",va,{passive:true});addEventListener("resize",taille);taille();
  return{trace,va,saute(){c=null;et.length=0;va()}};
}
