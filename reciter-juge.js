/* ----- le juge de la récitation (v305) ----- que des calculs, aucune page : reciter.js lui donne ce que les deux oreilles entendent, il rend les mots et les fautes.
   Première oreille (Tilawa, en continu) : 38 sons possibles toutes les 40 ms, deux fois — une lecture finale, qui « devine » le Coran et sert à savoir où on en est,
   et une lecture précoce, qui dit ce qui est vraiment prononcé. Deuxième oreille (Tajweed v2 de HisnLabs, sur les dernières secondes) : 42 sons toutes les 20 ms,
   où les durées s'écrivent en lettres répétées. Une lettre est fausse quand les deux oreilles entendent la même faute.
   1 les sons · 2 le texte attendu · 3 le suiveur (où en est-on ?) · 4 une oreille (ce mot a-t-il été dit ?) · 5 les règles de tajwid · 6 l'écoute en direct.
   Essayé hors du site (Node) sur des récitateurs et des élèves : Notes/Carte du site/Réciter.md. */
const JUGE=(()=>{
  /* ---- 1. les sons ---- */
  const VOC="_|ءبتثجحخدذرزسشصضطظعغفقكلمنهويںaiuAIU~",PH="ءبتثجحخدذرزسشصضطظعغفقكلمنهوياۦۥَُِ۪ـٲڇں۾ؙۜ",NV=38,NH=43,VID={},HID={};
  [...VOC].forEach((c,i)=>VID[c]=i);[...PH].forEach((c,i)=>HID[c]=i+1);
  const CONS="ءبتثجحخدذرزسشصضطظعغفقكلمنهوي",COUR="aiu",LONG="AIU",QAL="قطبجد",CV={a:"َ",i:"ِ",u:"ُ",A:"َ",I:"ِ",U:"ُ"},LG={A:"ا",I:"ۦ",U:"ۥ"},ALL={a:"A",i:"I",u:"U"},BREF={A:"a",I:"i",U:"u"};
  // temps attendus par sorte de madd : 1 naturel, 2 séparé, 3 lié, 4 obligatoire, 5 de l'arrêt, 6 lîn, 7 lié à l'arrêt
  const TPS=[0,2,4,4,6,2,2,4];
  // une unité = un son attendu : c lettre, g doublée, m madd, t emphase, n nasalisation (2 = tenue), q qalqala
  const lis=(p,x,d,f)=>{const o=[];for(let i=d;i<f;i++)o.push({c:p[i],g:+x.gem[i],m:+x.madd[i],t:+x.tafkheem[i],n:+x.ghunna[i],q:+x.qalqalah[i]});return o};
  const nue=(c,m)=>({c,g:0,m:m||0,t:0,n:c==="ں"?2:c==="ن"||c==="م"?1:0,q:0});
  // l'écriture de la deuxième oreille ; r = la suite de lettres si on la connaît déjà (durée entendue)
  function ecrit(u,sv){const c=u.c;if(u.r)return u.r;if(CV[c])return CV[c]+(LG[c]?LG[c].repeat(TPS[u.m]||2):"");
    if(c==="ں")return"ںںں";if(c==="م"&&u.n===2&&!u.g&&(!sv||sv.c==="ب"))return"۾۾۾";if((c==="ن"||c==="م")&&u.g&&u.n===2)return c.repeat(4);if((c==="ي"||c==="و")&&u.n===2)return c.repeat(3);
    return(u.g?c+c:c)+(u.q&&!(c==="ط"&&sv&&sv.c==="ت")?"ڇ":"")}
  const eT=u=>[VID[u.l||u.c]],eH=(u,sv)=>[...ecrit(u,sv)].map(c=>HID[c]);

  /* ---- 2. le texte attendu ---- chaque mot : j lié au suivant, p à l'arrêt, av ce qui se dit en plus après une pause (hamza de liaison) */
  const suiteDe=u=>u.map(x=>x.c).join("");
  function calque(base,txt){let i=0;while(i<base.length&&i<txt.length&&base[i].c===txt[i])i++;const o=base.slice(0,i).map(x=>({...x}));for(;i<txt.length;i++)o.push(nue(txt[i],LONG.includes(txt[i])?1:0));return o}
  // le ر qui finit un mot : devant une voyelle, fin avec « i », épais sinon ; à l'arrêt, fin après « i » ou ي (même à travers une lettre sans voyelle), épais sinon
  function finRa(u){let k=u.length-1;while(k>u.length-3&&u[k]&&u[k].c!=="ر")k--;const d=u[k],v=u[k+1];if(!d||d.c!=="ر"||!k||v&&CONS.includes(v.c))return u;let p=k-1;if(!v&&CONS.includes(u[p].c)&&u[p].c!=="ي"&&p)p--;d.t=(v?/[iI]/.test(v.c):/[iIي]/.test(u[p].c))?0:1;return u}
  function arret(u,cl){const n=u.length,d=u[n-1];if(CONS.includes(d.c)&&QAL.includes(d.c))d.q=2;if(d.c==="م"&&!d.g)d.n=1;finRa(u);let k=n-1;while(k>=0&&!LONG.includes(u[k].c)&&k>n-3)k--;
    if(cl===6){const y=u[n-2];if(y&&(y.c==="ي"||y.c==="و"))y.m=6}else if(k>=0&&LONG.includes(u[k].c)&&cl)u[k].m=cl;return u}
  // (v312) cinq madd mal rangés dans les données : « yâ ayyuhâ » et ses frères sont séparés (deux mots collés par l'écriture), « hâʾumu » est lié
  const MADS={"2:179:5":[3,2],"12:43:16":[3,2],"27:18:9":[3,2],"37:104:3":[3,2],"69:19:7":[2,3]};
  function mots(ref,s,v1,v2){const M=[];for(const y of ref.ayahs){if(y.s!==s||y.a<v1||y.a>v2)continue;const n=y.w.length;
      for(let i=0;i<n;i++){const p=lis(y.p,y.aux,y.o[i],i+1<n?y.o[i+1]-1:y.p.length),wq=y.waqf[i][0],iso=y.iso[i][0],fin=i===n-1,md=MADS[y.s+":"+y.a+":"+(i+1)];let j,a;if(md){const x=p.find(x=>x.m===md[0]);if(x)x.m=md[1]}
        if(fin){a=p;j=calque(p,y.we);for(const x of j)x.m=x.m===5?1:x.m===6?0:x.m===7?3:x.m;const k=a.length-1;if(j.length>a.length&&j[k]){j[k].q=0;finRa(j)}}else{j=p;a=arret(calque(p,wq),y.wm[i])}
        let av=[],h=0;
        if(i===0){if(y.w[0][0]==="ٱ"&&a[0].c==="ء"&&a.length>2){av=a.slice(0,2);a=a.slice(2);j=j.slice(2)}}
        else if(iso!==wq){if(iso.endsWith(wq))av=[...iso.slice(0,iso.length-wq.length)].map(c=>nue(c));
          else{let q=0;while(q<iso.length&&q<wq.length&&iso[iso.length-1-q]===wq[wq.length-1-q])q++;h=wq.length-q;av=[...iso.slice(0,iso.length-q)].map(c=>nue(c,LONG.includes(c)?1:0))}}
        M.push({s:y.s,a:y.a,w:i+1,t:y.w[i],j,p:a,av,h,deb:i===0,fin})}}
    M.forEach((m,i)=>{if(m.fin&&M[i+1])lie(m,M[i+1])});return M}
  // deux versets dits d'une traite : les règles entre deux mots valent aussi entre eux (dans un verset, la référence les donne déjà)
  function lie(m,n){const j=m.j,d=j[j.length-1],y=n.j[0],w=n.t[0]==="ٱ",v=j.length>1?j[j.length-2].c:"";if(!y)return;
    const fond=nez=>{j.pop();for(const x of[n.j[0],n.p[0]])if(x&&x.c===y.c){x.g=1;if(nez)x.n=2}};
    if(LONG.includes(d.c)){if(w){d.c=BREF[d.c];d.m=0}else if(y.c==="ء")d.m=2}
    else if(!CONS.includes(d.c)||d.g)return;
    else if(w)j.push(nue(m.s===3&&m.a===1?"a":d.c==="م"&&v!=="a"?"u":"i"));   // « ahaduni-llâhu »
    else if(d.c==="م"){if(y.c==="م")fond(1);else if(y.c==="ب")d.n=2}
    else if(d.c==="ن"){if("يومن".includes(y.c))fond(1);else if("رل".includes(y.c))fond(0);else if(y.c==="ب"){d.c="م";d.n=2}else if(!"ءهعحغخ".includes(y.c)){d.c="ں";d.n=2}}}
  // ce qu'on peut dire avant de commencer, sans y être obligé : a'oudhou billah, et la basmala
  function prelude(ref,s,v1){const o=[];for(const[t,p,g]of[["أَعُوذُ","ءaعUذu"],["بِٱللَّهِ","بiلAهi",2],["مِنَ","مiنa"],["ٱلشَّيْطَـٰنِ","شaيطAنi",0],["ٱلرَّجِيمِ","رaجIمi",0]]){
      const j=[...p].map((c,i)=>({...nue(c,LONG.includes(c)?1:0),g:g===i?1:0}));o.push({s:0,a:0,w:0,t,j,p:j.slice(0,-1),av:[],h:0,av0:true,deb:!o.length})}
    if(!(s===1&&v1===1)&&s!==9)for(const m of mots(ref,1,1,1)){m.av0=true;m.s=m.a=0;m.fin=false;o.push(m)}return o}
  const passage=(ref,s,v1,v2)=>{const M=[...prelude(ref,s,v1),...mots(ref,s,v1,v2)];
    if(s===1&&v2>=7){const j=[..."ءAمIن"].map(c=>nue(c,LONG.includes(c)?1:0));M.push({s:0,a:0,w:0,t:"آمِين",j,p:j,av:[],h:0,apres:true,deb:false})}return M};
  // (v312) un mot dit tout seul : comme à l'arrêt (p), ou avec toute sa fin (j), sans ce que le mot d'après y change : le « n » de « مِن » ou d'un tanwin reste net, une voyelle longue garde ses 2 temps
  function plein(m){const t=m.t.replace(/[\u0621-\u064A][\u06DF\u06E0]/g,"").replace(/[\u06E2\u06E7\u06ED\u0640]/g,""),j=m.j.map(x=>({...x})),c=x=>(j[j.length-1-x]||{}).c||"",f=t.match(/([\u064B-\u0650])\u0651?[اى]?$/),v=f&&"auiaui"["\u064B\u064C\u064D\u064E\u064F\u0650".indexOf(f[1])];
    if(f&&f[1]<"\u064E"){if(c(0)==="i"&&c(1)==="ن"&&c(2)===v)j.pop();if(!COUR.includes(c(0)))j.pop();j.push(nue("ن"));return j}
    if(/[\u06E5\u06E6]\u0653?$/.test(t)&&LONG.includes(c(0))){j[j.length-1].m=1;return j}   // (« لَهُۥ » : le « ou » s'allonge)
    return f&&!/[اى]$/.test(t)?j:m.p.map(x=>({...x}))}
  // quran.com écrit en un seul mot « بعدما » et « إل ياسين », ici en deux : son mot p, avec nos numéros [du, au]
  const COLLES={"2:181":3,"8:6":4,"13:37":8,"37:130":3},nosMots=(s,a,p)=>{const k=COLLES[s+":"+a];return!k||p<k?[p,p]:p===k?[k,k+1]:[p+1,p+1]};
  function seul(ref,s,a,w1,w2){const M=mots(ref,s,a,a).slice(w1-1,w2||w1),d=M[M.length-1];if(d){if(!d.fin)d.j=plein(d);M[0].deb=d.fin=true}return M}
  // (v314) les sons d'un mot écrit avec toutes ses voyelles, sans passer par le Coran (un nom d'Allah). Un mot rendu par ligne : t, o ses sons, av la hamza de liaison
  function sons(ar){const O=[],SIGNES="\u064B\u064C\u064D\u064E\u064F\u0650\u0651\u0652\u0670",V={"\u064E":"a","\u0650":"i","\u064F":"u"};
    for(const w of ar.trim().split(/\s+/)){const t=[...w.normalize("NFC").replace(/\u0640/g,"")],o=[],lie=t[0]==="ٱ"||t[0]==="ا"&&t[1]==="ل",av=lie?t[1]==="ل"?"ءa":"ءi":"";
      for(let i=lie?1:0;i<t.length;i++){let c=t[i];if(SIGNES.includes(c))continue;let k=i+1,g=0,v="",muet=0;for(;k<t.length&&SIGNES.includes(t[k]);k++){if(t[k]==="\u0651")g=1;else if(V[t[k]])v=V[t[k]];else if(t[k]==="\u0670")v="A";else if(t[k]==="\u0652")muet=1}
        const p=o[o.length-1],suit=x=>p&&p.c===x,nu=!v&&!g;if(c==="ٱ")continue;if(c==="آ"){o.push({c:"ء",g:0},{c:"A",g:0});continue}
        // les lettres qui allongent la voyelle d'avant
        if("اى".includes(c)&&(nu||v==="A")){if(suit("a"))p.c="A";continue}
        if(c==="ي"&&nu&&!muet&&suit("i")){p.c="I";continue}if(c==="و"&&nu&&!muet&&suit("u")){p.c="U";continue}
        // le ل de l'article devant une lettre solaire (doublée) ne se dit pas
        if(c==="ل"&&nu&&!muet&&SOLAIRES.includes(t[k])&&t.slice(k+1,k+3).includes("\u0651"))continue;
        if("أإؤئ".includes(c))c="ء";if(c==="ة")c=v?"ت":"ه";o.push({c,g});if(v)o.push({c:v,g:0})}
      O.push({t:w,o,av})}return O}
  // les mêmes mots que mots(), pour un texte à dire seul ; vf : la voyelle de fin qu'on a le droit de dire (le nominatif). Vérifié sur les 51 noms qui sont aussi dans le Coran : les mêmes sons (outils/tilawa/essais/mot/libre.mjs)
  function libre(ar,vf="u"){const W=sons(ar),CACHE="تثجدذزسشصضطظفقك";
    return W.map((w,i)=>{const fin=i===W.length-1,o=w.o,s=W[i+1],l=o[o.length-1];if(s&&s.av&&LONG.includes(l.c))l.c=BREF[l.c];   // « dhû l- » : la voyelle longue s'abrège
      const un=(L,arr)=>L.map((x,k)=>{const y=L[k+1],p=L[k-1],cons=CONS.includes(x.c),u={...nue(x.c),g:x.g};
        if(LONG.includes(x.c))u.m=y&&y.g?4:y&&y.c==="ء"?3:arr&&k===L.length-2?5:1;
        if(x.c==="ن"&&!x.g&&y&&CACHE.includes(y.c))u.c="ں";if("نمں".includes(u.c))u.n=x.g||u.c==="ں"?2:1;
        if(cons&&QAL.includes(x.c)&&(!y||CONS.includes(y.c)))u.q=y?1:2;
        if(x.c==="ر")u.t=/[iIي]/.test(y&&!CONS.includes(y.c)?y.c:p?p.c:"a")?0:1;return u});
      return{s:0,a:0,w:i+1,t:w.t,j:un(CONS.includes(l.c)&&fin?[...o,{c:vf,g:0}]:o),p:un(o,fin),av:i?[]:[...w.av].map(c=>nue(c)),h:0,deb:!i,fin}})}
  // deb : le mot ouvre un souffle ; sa première lettre ne se fond plus avec le mot d'avant (un mot arabe ne commence jamais par une lettre doublée, sauf après l'article)
  const formeDe=(m,pre,arr,deb)=>{const u=arr?m.p:m.j,o=(pre?[...m.av,...u.slice(m.h)]:u).map(x=>({...x}));if(deb&&!pre&&o[0]&&o[0].g&&m.t[0]!=="ٱ"){o[0].g=0;o[0].n=o[0].c==="ن"||o[0].c==="م"?1:0;o[0].q=0}return o};

  /* ---- 3. le suiveur ---- le meilleur chemin (Viterbi) dans les sons attendus : on a le droit de se tromper, de reprendre et de sauter, mais ça coûte.
     Il ne décide pas si un mot est juste ; il dit seulement lequel on vient de dire, et quand. */
  const PRIX={C:4,D:3.5,G:2.2,X:2.5,faisceau:3,tu:7,serre:2,recul:5,debut:3.5,saut:5,parMot:1.2,maxSaut:12,avant:20,arriere:60,muet:4};
  class Suiveur{
    constructor(M,o){this.M=M;this.o={...PRIX,...o};const n=M.length;this.ch=[];this.dep=M.map(()=>[]);let e=0;
      M.forEach((m,w)=>{const vu=new Map(),met=(u,f,pre)=>{const k=suiteDe(u)+pre;if(!u.length||vu.has(k))return;vu.set(k,1);this.dep[w].push(this.ch.length);this.ch.push({w,f,pre,u,L:u.length,e0:e});e+=2*u.length-1};
        met(m.j,"j",0);met(m.p,"p",0);if(m.av.length){met(formeDe(m,1,0),"j",1);met(formeDe(m,1,1),"p",1)}});
      this.nE=e;this.id=new Uint8Array(e);for(const c of this.ch)c.u.forEach((x,i)=>{this.id[c.e0+2*i]=VID[x.c]});
      this.S=new Float64Array(e).fill(-1e9);this.H=new Int32Array(e).fill(-1);this.T=new Int32Array(e);this.S2=new Float64Array(e).fill(-1e9);this.H2=new Int32Array(e);this.T2=new Int32Array(e);
      this.N=new Float64Array(n+1).fill(-1e9);this.NH=new Int32Array(n+1).fill(-1);this.N[0]=0;this.R=[];this.t=0;this.pa=0;this.sil=0;this.fait=-1;this.cur=-1;this.cible=-1;
      this.d0=M.findIndex(m=>!m.av0);this.deb=M.map((m,i)=>m.deb||i===this.d0)}
    // ce que coûte de dire le mot j après le mot v
    prix(v,j){const M=this.M,o=this.o;if(j===v+1)return 0;if(v<this.d0&&(j===this.d0||M[j].av0&&M[j].deb))return j<=v?1.5:.3;
      // un mot attend d'être corrigé : y revenir (ou juste avant) est normal
      if(this.cible>=0&&j<=this.cible&&j<=v&&this.cible-j<8)return j===this.cible?.6:1.2;
      if(j<=v)return M[j].av0?6:j===v?1.5:this.deb[j]?o.debut:o.recul;const k=j-v-1;return k>o.maxSaut?1e9:o.saut+o.parMot*k}
    pousse(lp,n,sil){const o=this.o,ch=this.ch,id=this.id,M=this.M,nM=M.length,w0=Math.max(0,this.cur-o.arriere),w1=Math.min(nM-1,this.cur+o.avant);
      for(let f=0;f<n;f++){const q=f*NV;let mx=-1e9,a=0;for(let k=0;k<NV;k++)if(lp[q+k]>mx){mx=lp[q+k];a=k}
        const pic=a>1,neuf=pic&&a!==this.pa;this.pa=a;this.sil=sil&&sil[f]?this.sil+1:0;const pl=-(neuf||!pic?o.C:o.C*.35),e=k=>{const v=lp[q+k]-mx;return v>pl?v:pl},bl=Math.max(e(0),e(1))-(this.sil>4&&this.sil<=4+o.muet?.6:0),g=neuf?-o.G:pic?-.35*o.G:0,pause=this.sil>1||this.t<3;
        const{S,H,T,S2,H2,T2,N,NH}=this,N2=new Float64Array(nM+1),NH2=new Int32Array(nM+1);let bm=-1e9;for(let v=0;v<=nM;v++){if(N[v]>bm)bm=N[v];N2[v]=N[v]+g;NH2[v]=NH[v]}
        const act=[];for(let v=0;v<=nM;v++)if(N[v]>bm-14)act.push(v);
        const fins=[];let bs=bm;for(let w=w0;w<=w1;w++)for(const i of this.dep[w]){const c=ch[i],x=c.e0+2*c.L-2;if(S[x]>bs)bs=S[x]}
        for(let w=w0;w<=w1;w++)for(const i of this.dep[w]){const c=ch[i],x=c.e0+2*c.L-2;if(S[x]>bs-16){this.R.push({w,c:i,t0:T[x],t1:this.t,prev:H[x]});const r=this.R.length-1;fins.push([w,S[x],r]);if(S[x]+g>N2[w+1]){N2[w+1]=S[x]+g;NH2[w+1]=r}}}
        for(let w=w0;w<=w1;w++)for(const ci of this.dep[w]){const c=ch[ci],L=c.L,b=c.e0,pre=c.pre,lia=M[w].av.length&&!pre;let es=-1e9,eh=-1;
          for(const v of act){const p=this.prix(v-1,w);if(p>50)continue;const s=N[v]-p-(pre&&!pause&&v>0?2:0)-(lia&&pause&&!M[w].av0?.7:0);if(s>es){es=s;eh=NH[v]}}
          for(const[v,s0,r]of fins){const p=this.prix(v,w);if(p>50)continue;const s=s0-p-(pre?2:0)-(ch[this.R[r].c].f==="p"?1.5:0);if(s>es){es=s;eh=r}}
          for(let i=L-1;i>=0;i--){const x=b+2*i,k=id[x];let s=S[x],h=H[x],t0=T[x];
            if(!i){if(es>s){s=es;h=eh;t0=this.t}}
            else{if(S[x-1]>s){s=S[x-1];h=H[x-1];t0=T[x-1]}if(id[x-2]!==k&&S[x-2]>s){s=S[x-2];h=H[x-2];t0=T[x-2]}
              const m=i>1?Math.max(S[x-3],S[x-4]):es;if(m-o.D>s){s=m-o.D;if(i>1){const z=S[x-3]>S[x-4]?x-3:x-4;h=H[z];t0=T[z]}else{h=eh;t0=this.t}}}
            S2[x]=s+e(k);H2[x]=h;T2[x]=t0;
            if(i<L-1){const y=x+1,z=S[y]>=S[x]?y:x;S2[y]=S[z]+bl;H2[y]=H[z];T2[y]=T[z];
              // un mot commencé puis laissé
              if((i||L>2)&&S[x]>-1e8){const z=S[x]-o.X+g,r=H[x];if(z>N2[w]&&(r<0?-1:this.R[r].w)===w-1){N2[w]=z;NH2[w]=r}}}}}
        this.S=S2;this.H=H2;this.T=T2;this.S2=S;this.H2=H;this.T2=T;this.N=N2;this.NH=NH2;this.t++;
        let m=-1e9;for(const x of N2)if(x>m)m=x;const tous=F=>{for(let w=w0;w<=w1;w++)for(const i of this.dep[w]){const c=ch[i];for(let x=c.e0;x<c.e0+2*c.L-1;x++)F(x)}};tous(x=>{if(S2[x]>m)m=S2[x]});for(let v=0;v<=nM;v++)N2[v]-=m;tous(x=>{S2[x]-=m})}
      return this.engage(w0,w1)}
    suite(r){const o=[];while(r>=0&&r!==this.fait){o.push(r);r=this.R[r].prev}return r===this.fait?o.reverse():null}
    // les mots sur lesquels tous les chemins encore possibles sont d'accord
    // (on s'est tu : rien ne viendra plus les départager ; un chemin un peu moins bon ne fait plus attendre le dernier mot)
    engage(w0,w1){const viv=new Map(),F=this.sil>this.o.tu?this.o.serre:this.o.faisceau,met=(s,h)=>{if(s>-F){const v=viv.get(h);if(v===undefined||s>v)viv.set(h,s)}};this.N.forEach((s,v)=>met(s,this.NH[v]));
      const tous=F=>{for(let w=w0;w<=w1;w++)for(const i of this.dep[w]){const c=this.ch[i];for(let x=c.e0;x<c.e0+2*c.L-1;x++)F(x)}};tous(x=>met(this.S[x],this.H[x]));
      const L=[...viv].sort((a,b)=>b[1]-a[1]).map(([h])=>this.suite(h)).filter(Boolean);if(!L.length)return[];const m=L[0];let k=0;while(k<m.length&&L.every(x=>k<x.length&&this.R[x[k]].w===this.R[m[k]].w))k++;
      const out=m.slice(0,k).map(r=>this.R[r]).map(r=>({w:r.w,t0:r.t0,t1:r.t1,f:this.ch[r.c].f,pre:this.ch[r.c].pre}));if(!k)return out;
      this.fait=m[k-1];this.cur=this.R[this.fait].w;const vu=new Map(),bon=h=>{let x=vu.get(h);if(x===undefined){x=this.suite(h)!==null;vu.set(h,x)}return x};
      this.N.forEach((s,v)=>{if(s>-1e8&&!bon(this.NH[v]))this.N[v]=-1e9});for(let x=0;x<this.nE;x++)if(this.S[x]>-1e8&&!bon(this.H[x]))this.S[x]=-1e9;
      // hors de la nouvelle fenêtre, on oublie ; et on ne garde que les souvenirs utiles
      const a=Math.max(0,this.cur-this.o.arriere),b=Math.min(this.M.length-1,this.cur+this.o.avant);for(const c of this.ch)if(c.w<a||c.w>b)for(let x=c.e0;x<c.e0+2*c.L-1;x++)this.S[x]=this.S2[x]=-1e9;
      if(this.R.length>40000){const n=[],id=new Map(),g=r=>{if(r<0)return-1;if(id.has(r))return id.get(r);const p=r===this.fait?-1:g(this.R[r].prev);n.push({...this.R[r],prev:p});id.set(r,n.length-1);return n.length-1};const f=g(this.fait);for(let x=0;x<this.nE;x++)this.H[x]=this.S[x]>-1e8?g(this.H[x]):-1;this.N.forEach((s,v)=>{this.NH[v]=s>-1e8?g(this.NH[v]):-1});this.R=n;this.fait=f}
      return out}
    // le mot en train d'être dit, selon le meilleur chemin : w, i son atteint, t0 début
    encours(){let b=-1e9,x=-1,c0=null;this.N.forEach(s=>{if(s>b)b=s});const w0=Math.max(0,this.cur-this.o.arriere),w1=Math.min(this.M.length-1,this.cur+this.o.avant);for(let w=w0;w<=w1;w++)for(const i of this.dep[w]){const c=this.ch[i];for(let y=c.e0;y<c.e0+2*c.L-1;y++)if(this.S[y]>b){b=this.S[y];x=y;c0=c}}
      return x<0?null:{w:c0.w,i:(x-c0.e0)>>1,t0:this.T[x],pre:c0.pre,L:c0.L}}
    // où commence le mot qui suit le dernier mot rendu, selon le meilleur chemin (ou null) : le silence qui vient après ce mot-là n'est pas une pause du mot d'avant
    suivant(){let b=-1e9,h=-1,t=-1;this.N.forEach((s,v)=>{if(s>b){b=s;h=this.NH[v]}});const w0=Math.max(0,this.cur-this.o.arriere),w1=Math.min(this.M.length-1,this.cur+this.o.avant);for(let w=w0;w<=w1;w++)for(const i of this.dep[w]){const c=this.ch[i];for(let y=c.e0;y<c.e0+2*c.L-1;y++)if(this.S[y]>b){b=this.S[y];h=this.H[y];t=this.T[y]}}
      const s=this.suite(h);return s&&s.length?this.R[s[0]].t0:t<0?null:t}
    // fin de l'écoute : le meilleur chemin l'emporte. Un mot seul : à peu de chose près, le chemin qui va jusqu'au bout du texte passe devant (une dernière lettre dite tout bas) ; la deuxième oreille jugera
    fin(){let b=-1e9,h=-1;const B=this.o.seul?3:0;this.N.forEach((s,v)=>{if(s+B*v>b){b=s+B*v;h=this.NH[v]}});this.ch.forEach((c,i)=>{const x=c.e0+2*c.L-2,s=this.S[x]+B*(c.w+1);if(s>b){b=s;this.R.push({w:c.w,c:i,t0:this.T[x],t1:this.t,prev:this.H[x]});h=this.R.length-1}});
      const s=this.suite(h)||[];if(s.length){this.fait=s[s.length-1];this.cur=this.R[this.fait].w}return s.map(r=>this.R[r]).map(r=>({w:r.w,t0:r.t0,t1:r.t1,f:this.ch[r.c].f,pre:this.ch[r.c].pre}))}
  }

  /* ---- 4. une oreille ---- pour chaque son attendu : de combien une faute explique-t-elle mieux ce qu'on entend que le texte ? (logarithme : 2,3 = dix fois mieux) */
  const plus=(a,b)=>{if(a<b){const c=a;a=b;b=c}return b<-1e8||a-b>30?a:a+Math.log1p(Math.exp(b-a))};
  // probabilité que les trames t0..t1 disent exactement la suite q, quelle que soit la façon de l'étaler (CTC)
  function ctc(lp,V,t0,t1,q){const L=q.length,M=2*L+1;if(t1-t0<1)return-1e9;let p=new Float64Array(M),c=new Float64Array(M);
    for(let t=t0;t<t1;t++){const o=t*V;for(let s=0;s<M;s++){let v;if(t===t0)v=s<2?0:-1e9;else{v=p[s];if(s>0)v=plus(v,p[s-1]);if(s>1&&s&1&&q[s>>1]!==q[(s>>1)-1])v=plus(v,p[s-2])}c[s]=v<-1e8?-1e9:v+lp[o+(s&1?q[s>>1]:0)]}const x=p;p=c;c=x}
    return L?plus(p[M-1],p[M-2]):p[0]}
  // où tombe chaque son : sa première trame
  function cale(lp,V,t0,t1,q){const L=q.length,M=2*L+1,T=t1-t0;if(T<1||!L)return null;let p=new Float64Array(M).fill(-1e9),c=new Float64Array(M);const b=new Uint8Array(T*M);p[0]=lp[t0*V];p[1]=lp[t0*V+q[0]];
    for(let t=1;t<T;t++){const o=(t0+t)*V;for(let s=0;s<M;s++){let v=p[s],k=0;if(s>0&&p[s-1]>v){v=p[s-1];k=1}if(s>1&&s&1&&q[s>>1]!==q[(s>>1)-1]&&p[s-2]>v){v=p[s-2];k=2}c[s]=v<-1e8?-1e9:v+lp[o+(s&1?q[s>>1]:0)];b[t*M+s]=k}const x=p;p=c;c=x}
    let s=p[M-1]>=p[M-2]?M-1:M-2;if(p[s]<-1e8)return null;const D=new Int32Array(L);for(let t=T-1;t>=0;t--){if(s&1)D[s>>1]=t0+t;if(t)s-=b[t*M+s]}return D}
  class Oreille{
    constructor(lp,V,ecrit){this.lp=lp;this.V=V;this.e=ecrit}
    pose(u,t0,t1){const n=u.length;this.u=u;this.t0=t0;this.t1=t1;this.q=u.map((x,i)=>this.e(x,u[i+1]));const D=cale(this.lp,this.V,t0,t1,this.q.flat());if(!D)return false;this.d=[];let i=0;for(const x of this.q){this.d.push(x.length?D[i]:-1);i+=x.length}
      for(let k=n-1;k>=0;k--)if(this.d[k]<0)this.d[k]=k+1<n?this.d[k+1]:t1;this.f=this.d.map((x,k)=>k+1<n?this.d[k+1]:t1);return true}
    // remplacer les unités k1..k2-1 par la suite de sons q, avec deux sons de contexte de chaque côté
    zone(k1,k2){const n=this.u.length,a=Math.max(0,k1-2),b=Math.min(n-1,k2+1),z={k1,k2,t0:Math.max(this.t0,(a?this.d[a]:this.t0)-1),t1:Math.min(this.t1,b+1<n?this.d[b+1]:this.t1),g:this.q.slice(a,k1).flat(),r:this.q.slice(k2,b+1).flat()};z.t1=Math.max(z.t1,Math.min(this.t1,z.t0+4));z.ref=ctc(this.lp,this.V,z.t0,z.t1,[...z.g,...this.q.slice(k1,k2).flat(),...z.r]);return z}
    gain(z,q){return ctc(this.lp,this.V,z.t0,z.t1,[...z.g,...q,...z.r])-z.ref}
    suite(v,sv){return v.map((x,i)=>this.e(x,v[i+1]||sv)).flat()}}

  // une suite de mots dits d'affilée (g), posée sur les trois écoutes. La forme de chaque mot (liée ou d'arrêt, avec ou sans hamza de liaison) : la pause donne un avantage, les oreilles tranchent.
  // c.m le mot ; c.ap pause après (0 non, 1 peut-être, 2 oui, sans valeur = pas encore connu) ; c.av pause avant ; c.fixe / c.clos : déjà décidé lors d'un passage précédent
  function pose(E,g,T){const u=[];g.forEach((c,i)=>{c.k0=u.length;c.deb=c.av===2||i>0&&g[i-1].arr===1;c.u=formeDe(c.m,c.pre,c.arr,c.deb);if(c.vr&&!c.arr)c.u[c.u.length-1]={...c.vr};if(c.part)c.u=c.u.slice(0,c.part);u.push(...c.u)});return E.every((e,i)=>e.pose(u,T[i][0],T[i][1]))?{u}:null}
  // une voyelle qui traîne : l pour les deux premières écoutes, r pour la troisième
  const traines=d=>{const o=[];for(const l of["",ALL[d.c]])for(const n of[0,2,4])if(l||n)o.push({...d,l,r:n?CV[d.c]+LG[ALL[d.c]].repeat(n):""});return o};
  function accorde(E,g,T,seul){for(const c of g){if(!c.fixe)c.pre=c.m.av.length&&(c.av===2||c.av===1&&c.pre)?1:0;if(!c.clos)c.arr=c.ap===2||c.ap===1&&c.f==="p"?1:0}
    const p=pose(E,g,T);if(!p)return null;let ch=false,contre=0;const somme=(k1,k2,v,sv)=>{const G=E.map(e=>e.gain(e.zone(k1,k2),e.suite(v,sv)));contre=Math.min(G[1],G[2]);return note(G)};
    // un mot dit seul : sa dernière voyelle traîne souvent (« lillâhiii ») ; on essaie aussi de l'écrire plus longue
    const traine=(c,f,i,z)=>{const d=f[f.length-1];if(!seul||!c.arr||!COUR.includes(d.c))return;let b=contre;for(const x of traines(d)){const v=somme(c.k0+i,z,[...f.slice(i,-1),x]);if(v>c.dv){c.dv=v;c.vr=x;b=contre}}contre=b};
    let deja=null;g.forEach((c,q)=>{if(c.part)return;const m=c.m,n=c.u.length,z=c.k0+n,pre=c.pre,s=g[q+1];if(!c.clos)c.dv=0;
      if(c.ap>0&&!c.clos){const f=formeDe(m,pre,!c.arr,c.deb);let i=0;while(i<f.length&&i<n&&f[i].c===c.u[i].c)i++;if(i<f.length||i<n){c.dv=somme(c.k0+i,z,f.slice(i),p.u[z]);traine(c,f,i,z);if(c.dv>(c.ap===2?c.arr?.35:-.35:0)&&!(c.ap===2&&c.arr&&contre<-1.5)){c.arr=c.arr?0:1;ch=true}
          // un arrêt trop bref pour être sûr, puis la hamza de liaison : les deux vont ensemble
          else if(c.ap===1&&!c.arr&&s&&s.m.av.length&&!s.m.h&&!s.pre&&(!s.fixe||s.part)){const d=somme(c.k0+i,z,[...f.slice(i),...s.m.av],p.u[z]);if(d>0){c.dv=d;c.arr=s.pre=1;if(s.part)s.part+=s.m.av.length;deja=s;ch=true}}}}
      if(m.av.length&&!m.h&&!c.fixe&&c!==deja&&!(seul&&m.deb&&c.av===2)){const a=pre?m.av.length:0,s=p.u[c.k0+a];if(pre?somme(c.k0,c.k0+a,[],s)>(c.av===1?0:.3):c.av===1&&somme(c.k0,c.k0,m.av,s)>0){c.pre=pre?0:1;ch=true}}});
    return ch?pose(E,g,T):p}

  /* ---- 5. les règles ---- mesures(E,u,k,x) : tout ce qu'on peut reprocher au son k du passage posé, chiffré ; les seuils viennent après (SEUILS) */
  const C6=x=>x>6?6:x<-6?-6:x,note=g=>.24*C6(g[1])+.13*C6(g[2]),I=s=>[...s].map(c=>HID[c]),lse=v=>{let r=-1e9;for(const x of v)r=plus(r,x);return r};
  const PROCHES=["ءهعحغخقك","تدطض","سصزثذظش","نمل","بفوم","ريل"];   // lettres que l'oreille confond entre elles
  const SOLAIRES="تثدذرزسشصضطظلن";
  function mesures(E,u,k,x){const y=u[k],sv=u[k+1],pv=u[k-1],[F,T,H]=E,o=[],z=E.map(e=>e.zone(k,k+1)),g=q=>E.map((e,i)=>e.gain(z[i],q[i]));
    const autre=v=>g(E.map(e=>e.e(v,sv))),h1=L=>L.map(s=>H.gain(z[2],I(s))),ms=(H.f[k]-H.d[k])*20;
    // la lettre ou la voyelle elle-même : remplacée, ou avalée
    let b=null;const V={},voit=(a,G)=>{const n=note(G);V[a]=G;if(!b||n>b.n)b={r:"son",a,g:G,n}};
    for(const c of CONS.includes(y.c)?CONS:COUR.includes(y.c)?COUR:LONG.includes(y.c)?LONG:"")if(c!==y.c)voit(c,autre({...y,c,r:0,l:0}));voit("",g([[],[],[]]));
    // les deux oreilles entendent une faute, mais pas la même lettre (غ pour l'une, خ pour l'autre) : des sons voisins comptent ensemble
    for(const f of PROCHES){const L=[...f].filter(a=>V[a]);if(!L.length)continue;const G=[0,1,2].map(i=>Math.max(...L.map(a=>V[a][i]))),n=note(G);if(G[1]>0&&G[2]>0&&n>.7&&b.n<=.7)b={r:"son",a:f.includes(b.a)?b.a:L.sort((x,z)=>V[z][2]-V[x][2])[0],g:G,n}}
    o.push(b);
    // une voyelle ajoutée après une lettre qui n'en a pas (ou une hamza de liaison prononcée au milieu de la phrase)
    if(CONS.includes(y.c)&&sv&&CONS.includes(sv.c)&&!x.finPause){const zz=E.map(e=>e.zone(k+1,k+1));let m=null;for(const c of COUR){const G=E.map((e,i)=>e.gain(zz[i],e.e(nue(c))));const n=note(G);if(!m||n>m.n)m={r:"ajout",a:c,g:G,n}}o.push(m)}
    let dite=false;
    // un mot dit seul, arrêté sur cette lettre : une voyelle ajoutée au bout, qui n'est pas la sienne (x.bout)
    if(CONS.includes(y.c)&&x.bout!==undefined){const zz=E.map(e=>e.zone(k+1,k+1)),V={};for(const c of COUR)for(const v of[nue(c),...traines(nue(c))]){const G=E.map((e,i)=>e.gain(zz[i],e.e(v))),n=note(G);if(!V[c]||n>V[c].n)V[c]={r:"bout",a:c,g:G,n}}
      const b=[...COUR].filter(c=>c!==x.bout).map(c=>V[c]).sort((p,q)=>q.n-p.n)[0];if(x.bout){const v=V[x.bout].g;b.n-=Math.max(0,V[x.bout].n);dite=v[2]>0||v[2]>-5.5&&(v[0]>1.5||v[1]>1)}   // (dite, même tout bas : alors la lettre n'a pas à rebondir)
      if(x.nu)dite=dite||b.n>0;else{b.bon=x.bout;o.push(b)}}   // (nu : un mot de vocabulaire montré sans voyelle de fin ; « al-ardou », « al-ardi » : les deux se disent)
    if(LONG.includes(y.c)){const l=LG[y.c],v=CV[y.c],G=h1([v,v+l,...[2,3,4,5,6].map(n=>v+l.repeat(n))]);let m=0;for(let i=1;i<7;i++)if(G[i]>G[m])m=i;
      o.push({r:"madd",m:y.m||1,t:m,g:G,ms:x.fin?Math.min(ms,x.fin):ms,court:lse(G.slice(0,2))-lse(G.slice(2)),T:T.gain(z[1],[VID[BREF[y.c]]]),bref:lse(G.slice(0,4))-lse(G.slice(5)),long:lse(G.slice(4))-lse(G.slice(0,4))})}
    else if(COUR.includes(y.c)){const l=LG[ALL[y.c]],v=CV[y.c],G=h1([v+l,v+l+l,v+l.repeat(3),v+l.repeat(4)]);o.push({r:"courte",ms:x.fin?Math.min(ms,x.fin):ms,n:lse(G),T:T.gain(z[1],[VID[ALL[y.c]]])})}
    else if(y.m===6){const G=h1([y.c,y.c.repeat(2),y.c.repeat(3),y.c.repeat(4),y.c.repeat(6)]);o.push({r:"lin",g:G,ms})}
    else if((y.c==="ن"||y.c==="م")&&y.g){const G=h1([y.c,y.c+y.c,y.c.repeat(3),y.c.repeat(4)]);o.push({r:"ghunna",a:y.c,n:lse(G.slice(0,2))-lse(G.slice(2)),un:G[0]-lse(G.slice(1)),ms:x.fin?Math.min(ms,x.fin):ms})}
    else if(y.c==="ں")o.push({r:"ikhfa",n:H.gain(z[2],I("ن"))-lse(h1(["ں","ںں","ںںں"])),ms});
    else if(y.c==="م"&&y.n===2)o.push({r:sv&&sv.c==="ب"&&x.iqlab?"iqlab":"chafawi",n:lse(h1(["م","ن","مم"]))-lse(h1(["۾","۾۾","۾۾۾","مممم","ںں","ںںں"])),ms});
    else if((y.c==="ي"||y.c==="و")&&y.n===2)o.push({r:"idgham",a:y.c,n:lse(h1([y.c,"ن"+y.c,"ن"]))-lse(h1([y.c+y.c,y.c.repeat(3),y.c.repeat(4)])),ms});
    else if(y.g){const G=h1([y.c+(y.q?"ڇ":""),y.c+y.c+(y.q?"ڇ":"")]);let p=0;if(x.gem){const a=Math.max(0,T.d[k]*2-5),b=Math.min(x.gem.length/2,T.f[k]*2+4);for(let t=a;t<b;t++){const q=1/(1+Math.exp(x.gem[t*2]-x.gem[t*2+1]));if(q>p)p=q}}o.push({r:"chadda",a:y.c,n:G[0]-G[1],p,ms})}
    else if(CONS.includes(y.c)&&!y.q&&!y.n){o.push({r:"double",a:y.c,n:h1([y.c+y.c])[0],ms})}
    if(y.q&&!dite&&!(y.c==="ط"&&sv&&sv.c==="ت")){const c=y.g?y.c+y.c:y.c,G=h1([c,c+"ڇ"]);o.push({r:"qalqala",a:y.c,q:y.q,n:G[0]-G[1]})}
    if((y.c==="ر"||y.c==="ل"&&y.t===2)&&x.taf){const a=Math.max(0,T.d[k]*2-2),b=Math.min(x.taf.length/3,Math.max(a+3,Math.min(a+8,T.f[k]*2+2)));let s=0,s1=0,mx=0;for(let t=a;t<b;t++){const e=[0,1,2].map(i=>x.taf[t*3+i]),m=Math.max(...e),w=e.map(v=>Math.exp(v-m)),z=w[0]+w[1]+w[2],q=w[2]/z;s+=q;s1+=w[1]/z;if(q>mx)mx=q}o.push({r:"emphase",a:y.c,t:y.t,p:s/(b-a),p1:s1/(b-a),mx})}
    return o}
  // au joint de deux mots liés : le noun qu'il fallait fondre, le lam solaire, la hamza de liaison
  function joints(E,u,k0,m,pm,lie){const o=[],y=u[k0];const met=(r,v)=>{const G=E.map(e=>e.gain(e.zone(k0,k0),e.suite(v,y)));o.push({r,g:G,n:note(G)})};
    if(lie&&m.av.length&&!m.h)met("wasl",m.av);
    if(m.t[0]==="ٱ"&&y&&y.g&&SOLAIRES.includes(y.c)&&/^ٱل/.test(m.t)&&y.c!=="ل")met("solaire",[nue("ل")]);
    if(lie&&pm&&y&&y.g&&"رلمنيو".includes(y.c)&&/[نًٌٍۭ]/.test(pm.t.slice(-2)))met("fondu",[nue("ن")]);return o}
  // un mot dit seul : ses deux bouts. debut : ses nb premiers sons manquent (« rahmân » pour « ar-rahmân ») ; avant, apres : une syllabe de trop, collée au mot (x : comme la deuxième oreille l'entend). Les deux oreilles doivent être d'accord
  function bouts(E,u,c){const o=[],L=c.u.length,a=c.k0,z=a+L,dit=(e,t0,t1)=>{const q=[];let p=0;for(let t=t0;t<t1;t++){let m=-1e9,k=0;for(let i=0,b=t*e.V;i<e.V;i++)if(e.lp[b+i]>m){m=e.lp[b+i];k=i}if(k!==p&&k>(e.V===NV?1:0))q.push(k);p=k}return q},
      ecrit=q=>q.map(k=>PH[k-1]).join(""),moins=G=>Math.min(G[1],G[2]);
    if(c.m.deb&&c.av===2){let b=null;for(let n=1;n<Math.min(4,L);n++){const G=E.map(e=>e.gain(e.zone(a,a+n),[])),m=moins(G)-(n===1?2.5:0);if(!b||m>b.n)b={r:"debut",k:0,c:u[a].c,nb:n,g:G,n:m}}if(b)o.push(b);
      const Q=E.map(e=>dit(e,e.t0,e.d[a]));if(Q[1].length&&Q[2].length){const G=E.map((e,i)=>Q[i].length?e.gain(e.zone(a,a),Q[i]):0);o.push({r:"avant",k:0,c:u[a].c,x:ecrit(Q[2]),g:G,n:moins(G)})}}
    // (après : ce qui suit le dernier son, à partir d'une autre lettre : une voyelle qui traîne, une lettre qui rebondit, une voyelle de fin sont jugées ailleurs)
    if(c.m.fin&&c.ap>0){const y=u[z-1],lui=y.c+"aiuAIUَُِاۥۦڇ",Q=E.map((e,i)=>{const q=dit(e,e.d[z-1],e.t1);let n=q.length?1:0;while(n<q.length&&lui.includes(i<2?VOC[q[n]]:PH[q[n]-1]))n++;return[q,n]});
      if([1,2].every(i=>Q[i][0].length>Q[i][1])){const G=E.map((e,i)=>{const[q,n]=Q[i],y=e.zone(z-1,z);return q.length>n?e.gain(y,q)-e.gain(y,q.slice(0,n)):0});o.push({r:"apres",k:L-1,c:y.c,x:ecrit(Q[2][0].slice(Q[2][1])),g:G,n:moins(G)})}}
    return o}
  /* ---- 6. le verdict ---- 2 = faute, 1 = à surveiller, 0 = juste. Réglé sur des récitateurs (presque rien ne doit être signalé) et sur des élèves notés par des professeurs.
     c : ap pause après le mot, av pause avant, deb le mot ouvre un souffle, der dernier son du mot, base durée d'un madd naturel chez ce récitateur (ms), sur : on en a déjà mesuré assez, seul : un mot dit tout seul (les récitateurs y tiennent un madd naturel 260 à 340 ms), sep temps du madd séparé (4, ou 2 si l'élève le lit court), pre premier mot du souffle */
  function verdict(e,c){const h=(x,r,o)=>x>r?2:x>o?1:0,rel=e.ms/(c.seul&&e.r==="madd"?280:c.base),m=e.g&&e.g.length===3?Math.min(e.g[1],e.g[2]):0;
    switch(e.r){
      case"son":if(e.c==="ث"&&e.a==="س")return e.n>1.75&&e.g[2]>6?2:e.n>1.2?1:0;   // (un vrai ث ressemble souvent à un س pour deux oreilles ; un vrai س les convainc toutes)
        if(c.seul&&e.a&&e.g[0]<-4&&e.n<1.7)return m>0&&e.n>.7?1:0;   // (un mot seul : la première oreille est sûre de la bonne lettre)
        if(c.seul&&e.c==="ء"&&e.a==="ع"&&e.g[0]>2&&e.g[1]>1.5)return e.g[1]>3?2:1;   // (la deuxième confond ces deux-là ; pas la première)
        if(c.seul&&!e.a&&!(c.pre&&e.k<2)&&c.der&&c.ap>0)return m>3||e.g[0]>1&&e.g[1]>-2.5&&e.g[2]>8?2:m>2?1:0;   // (« fî » pour « fîh »)
        if(!e.a&&(c.pre&&e.k<2||c.der&&c.ap>0))return m>4&&e.n>1.6&&!(c.pre&&e.k<2)?1:0;return c.der?m>1&&e.n>.9?2:m>0&&e.n>.5?1:0:m>0&&e.n>.7?2:m>-.5&&e.n>.4?1:0;
      case"ajout":return m>0&&e.n>.7?2:e.n>.35?1:0;
      case"bout":return m>0&&e.n>.9?2:m>-.5&&e.n>.5?1:0;
      case"debut":return e.n>.5?2:e.n>0?1:0;case"avant":return e.n>2.5?2:e.n>2?1:0;case"apres":return e.n>2?2:e.n>1?1:0;
      case"wasl":case"solaire":return m>0&&e.n>.6?2:e.n>.2?1:0;
      case"fondu":return c.av?0:m>0&&e.n>.6?2:e.n>.1?1:0;
      case"madd":{const t=c.ap&&c.der?0:e.m; // en fin de souffle, c'est l'arrêt qui commande
        if(c.der&&c.ap&&/[\u06E5\u06E6]/.test(c.t.slice(-2))&&e.t<2)return 0; // هُۥ dit « h » à l'arrêt
        const colle=c.der&&(c.sv==="و"&&/U/.test(e.c)||c.sv==="ي"&&/I/.test(e.c));if(e.court>12&&rel<.85&&!colle||e.court>1.5&&(rel<.55&&!colle||e.T>0))return 2;const bas=e.court>-2.5&&rel<1||rel<.62;
        if(e.m===1){if(bas)return 1;return c.ap?0:e.long>-14&&rel>1.35?c.sur?2:1:e.long>-18&&rel>1.5?1:0}
        if(e.m===5||c.ap&&c.der&&e.m<3)return bas?1:0;
        if(e.m===2&&c.sep===2)return bas?1:0;if(e.m===2&&c.seul)return bas?2:rel<1.9?1:0;
        if(e.m===2)return c.sur&&e.bref>7&&rel<2.4||rel<1.9?2:e.bref>9||rel<2.5?1:0;
        if(e.m===4)return e.bref>5&&rel<2.6||rel<2.1?2:rel<3.2&&e.long<8?1:0;
        return c.sur&&e.bref>7&&rel<2.4||rel<1.9?2:e.bref>9||rel<2.4?1:0}
      case"courte":if(c.seul&&c.der)return 0;return e.n>2&&e.T>-1||e.n>12?2:e.n>-2?1:0;
      case"lin":return 0;
      case"ghunna":return c.k0&&c.av?0:rel<1.1||e.n>2?2:rel<1.25||rel<1.4&&e.n>-6?1:0;
      case"ikhfa":return e.n>-14||rel<1.1?c.der&&c.ap?1:2:e.n>-24||rel<1.3?1:0;
      case"iqlab":case"chafawi":return c.der&&c.ap?0:e.n>0&&rel<1.5||e.n>4||e.n>-9&&rel<.95?2:e.n>-5||rel<.95?1:0;
      case"idgham":return c.av?0:e.n>2||rel<.65?2:e.n>-6||rel<.9?1:0;
      case"chadda":if(c.seul&&c.der&&c.ap)return e.n>9?1:0;   // (la lettre qui finit le souffle : tenue ou non, cela ne s'entend presque plus)
        return c.k0&&c.av?0:e.n>3&&(rel<.45||e.n>9)?2:e.n>.5?1:0;
      case"double":return c.k0&&c.av?0:e.n>3?2:e.n>0?1:0;
      case"qalqala":return e.n>1?2:e.n>-2?1:0;
      case"emphase":if(e.a==="ل")return e.p<.35?2:e.p<.6?1:0;if(e.t===0)return e.p>.5?2:e.p>.2?1:0;return c.sv==="A"&&e.p<.05?2:c.sv==="A"&&e.p<.2?1:0}
    return 0}
  /* ---- 7. l'écoute en direct ----
     Ecoute reçoit la première oreille au fil de l'eau (entend), suit les mots, et prépare le travail de la deuxième oreille (travail) : quelques secondes de son autour des mots pas encore jugés.
     examine(travail, sons) mesure tout ; rend(travail, résultat) donne le verdict de chaque mot. Un mot est jugé dès qu'on sait comment il finit : le mot suivant est commencé, ou il y a un silence. */
  class Bande{constructor(V,cap){this.V=V;this.cap=cap;this.d=new Float32Array(V*cap*2);this.t0=0;this.n=0}
    ajoute(x){const k=x.length/this.V;if(this.n+k>this.cap*2){const g=this.n-this.cap;this.d.copyWithin(0,g*this.V,this.n*this.V);this.t0+=g;this.n-=g}this.d.set(x,this.n*this.V);this.n+=k}
    lit(t){return this.d[(t-this.t0)*this.V]}tranche(a,b){return this.d.slice((a-this.t0)*this.V,(b-this.t0)*this.V)}}
  // le mot a-t-il vraiment été dit ? écart, par son attendu, entre ce que l'oreille entend librement et le texte (0 = pareil, -4 = rien à voir)
  function foi(E,k1,k2){return E.map(e=>{const t0=Math.max(e.t0,e.d[k1]-1),t1=Math.max(t0+2,Math.min(e.t1,e.f[k2-1]));let F=0;for(let t=t0;t<t1;t++){let m=-1e9;for(let k=0,o=t*e.V;k<e.V;k++)if(e.lp[o+k]>m)m=e.lp[o+k];F+=m}return(ctc(e.lp,e.V,t0,t1,e.q.slice(k1,k2).flat())-F)/(k2-k1)})}
  // l'écriture de ce qui a été entendu pour un son dont seule la durée (ou la nasalisation) change
  function entendu(u,X){for(const e of X){if(e.r==="madd")return CV[u.c]+LG[u.c].repeat(e.t);if((e.r==="ghunna"||e.r==="chadda")&&e.n>0)return u.c==="م"||u.c==="ن"?u.c:u.c+(u.q?"ڇ":"");if(e.r==="ikhfa"&&e.n>0)return"ن";if(e.r==="chafawi"&&e.n>0)return"م";if(e.r==="iqlab"&&e.n>0)return"ن";if(e.r==="qalqala"&&e.n>0)return u.g?u.c+u.c:u.c;if(e.r==="idgham"&&e.n>0)return u.c}return""}
  // ce que la deuxième oreille a entendu de t0 à t1, écrit tel quel
  const dicte=(lp,t0,t1)=>{let s="",p=0;for(let t=t0;t<t1;t++){let m=-1e9,k=0;for(let i=0;i<NH;i++)if(lp[t*NH+i]>m){m=lp[t*NH+i];k=i}if(k&&k!==p)s+=PH[k-1];p=k}return s};
  function examine(j,h){const H0=j.a0/320,g=j.mots,E=[new Oreille(j.lp,NV,eT),new Oreille(j.i1,NV,eT),new Oreille(h.lp,NH,eH)],T=[[0,j.t1-j.t0],[0,j.t1-j.t0],[Math.max(0,j.t0*2-6-H0),Math.min(h.n,j.t1*2-2-H0)]];
    const p=accorde(E,g,T,j.seul);if(!p)return g.map(()=>null);
    return g.map((c,i)=>{if(c.part||c.clos)return null;const m=c.m,L=c.u.length;let X=[];
      for(let k=0;k<L;k++){const der=k===L-1,x={gem:j.gem,taf:j.taf,finPause:der&&c.ap===2,fin:der&&c.tait?Math.max(20,(c.tait*2-H0-E[2].d[c.k0+k])*20):0,iqlab:/[\u06E2\u06ED]/.test(m.t)};if(der&&j.seul&&c.arr){const f=m.j.filter((y,i)=>i>=m.p.length&&COUR.includes(y.c));x.bout=f.length?f[0].c:"";x.nu=m.nu}for(const e of mesures(E,p.u,c.k0+k,x))X.push({k,c:p.u[c.k0+k].c,sv:p.u[c.k0+k+1]?p.u[c.k0+k+1].c:"",...e})
        const U=p.u[c.k0+k],r=entendu(U,X.filter(e=>e.k===k));if(r)E[2].q[c.k0+k]=I(r)}
      for(const e of joints(E,p.u,c.k0,m,i?g[i-1].m:null,c.av===0&&i>0))X.push({k:0,c:p.u[c.k0].c,...e});
      // (le début manque : le dire une fois, pas lettre par lettre ; mais si une autre lettre l'explique mieux, il est faux, pas oublié)
      if(j.seul){const B=bouts(E,p.u,c),d=B.findIndex(e=>e.r==="debut"&&verdict(e,{}));if(d>=0){const{g,nb}=B[d],f=G=>Math.min(G[1],G[2]);if(X.some(e=>e.r==="son"&&e.a&&e.k<nb&&f(e.g)>f(g)))B.splice(d,1);else X=X.filter(e=>e.k>=nb)}
        // (une syllabe de trop devant : toutes les lettres se décalent ; on ne reproche qu'elle)
        if(B.some(e=>e.r==="avant"&&verdict(e,{})>1))X=[];X.push(...B)}
      return{X,L,u:suiteDe(c.u),pre:c.pre,arr:c.arr,dv:c.dv,foi:foi(E,c.k0,c.k0+L),ent:dicte(h.lp,E[2].d[c.k0],E[2].f[c.k0+L-1]),h:[E[2].d[c.k0]+H0,E[2].f[c.k0+L-1]+H0]}})}
  // la règle de tajwid en jeu (pour le bilan) : une lettre qui n'en porte aucune ne compte pas
  const regle=e=>e.r==="madd"?e.m===1?"naturel":e.m===5||e.m===6?"arret":e.m===4?"lazim":e.m===2?"munfasil":"muttasil":/^(ghunna|ikhfa|iqlab|chafawi|idgham|qalqala|solaire|chadda|fondu)$/.test(e.r)?e.r:e.r==="emphase"?e.a==="ل"?"lam":e.t===0||e.sv==="A"?"ra":"":"";   // (un ر épais ne se vérifie que devant un alif)
  const mediane=v=>{v=[...v].sort((a,b)=>a-b);return v[v.length>>1]};
  class Ecoute{
    constructor(M,o){this.M=M;this.o={max:9,sep:4,...o};this.S=new Suiveur(M,this.o);this.d0=this.S.d0;this.n=0;this.lp=new Bande(NV,900);this.i1=new Bande(NV,900);this.gem=new Bande(4,900);this.taf=new Bande(6,900);this.sil=new Bande(1,900);this.C=[];this.q=0;this.nat=[340,340];this.ba=-50;this.ha=-25}
    get base(){return Math.max(240,Math.min(520,mediane(this.nat)))}
    // silence : le niveau comparé au bruit de fond et à la voix, qui sont suivis lentement (un silence parfait, micro coupé, ne dit rien du bruit de fond)
    tait(d){if(d<-88)return 1;const x=d;this.ba+=(x-this.ba)*(x<this.ba?.3:.004);this.ha+=(x-this.ha)*(x>this.ha?.3:.004);return x<this.ba+Math.max(4,(this.o.seuil||.3)*(this.ha-this.ba))?1:0}
    // un bloc de trames de 40 ms : lp, i1 (38 par trame), gem (2 × 2), taf (2 × 3), db (niveau) ; rend les mots que le suiveur vient de reconnaître
    entend(b){const s=Uint8Array.from(b.db,d=>this.tait(d));this.lp.ajoute(b.lp);this.i1.ajoute(b.i1);this.gem.ajoute(b.gem);this.taf.ajoute(b.taf);this.sil.ajoute(s);const N=this.S.pousse(this.o.seul?b.i1:b.lp,s.length,s);this.n+=s.length;return this.range(N)}
    fin(){const N=this.range(this.S.fin(),1);return N}
    range(N,fini){const C=this.C;for(const c of N){const p=C[C.length-1];if(p&&p.ap===undefined)this.arretApres(p,c.t0+1,1);C.push({...c,m:this.M[c.w],av:p?p.ap:2})}
      const d=C[C.length-1];if(d&&d.ap===undefined){const s=fini?null:this.S.suivant();this.arretApres(d,s===null?this.n:Math.min(this.n,s+1),fini?2:0)}return N}
    // (un madd ou un son du nez tenu n'est pas une pause, ni la petite fermeture de la hamza qui suit)
    // une pause : 5 trames (200 ms) de silence ; 9 si le mot finit par une lettre qui se ferme (qalqala, lettre doublée) : son silence à elle n'est pas une pause, et son rebond vient après
    arretApres(c,f,su){const u=(c.m||this.M[c.w]).j,d=u[u.length-1],q0=this.M[c.w+1],tenu=LONG.includes(d.c)||d.n===2,hz=LONG.includes(d.c)&&q0&&q0.j[0].c==="ء";let k=u.length-1;while(k>0&&!CONS.includes(u[k].c))k--;const min=k>=0&&(QAL.includes(u[k].c)||u[k].g&&"ءتضكق".includes(u[k].c))&&u.length-k<3?9:5;
      let x=0,m=0,q=0,q1=0;for(let t=Math.max(this.sil.t0,c.t1-2);t<f;t++){x=this.sil.lit(t)?x+1:0;if(x>m)m=x;if(x===4&&!q1)q1=t-3;if(x===min&&!q)q=t-min+1}if(m>=min||su===2)c.ap=2;else if(su)c.ap=m>=(hz?4:2)||!tenu&&f-c.t1>14?1:0;if(c.ap!==undefined)c.tait=q||q1}
    suit(p,c){return c.w===p.w+1&&(c.t0-p.t1<20||p.ap!==2)}
    // le prochain morceau à faire écouter à la deuxième oreille, ou null. Le début du mot suivant, s'il est commencé, sert d'appui pour juger la fin du dernier mot
    travail(){const C=this.C;while(this.q<C.length&&C[this.q].fini)this.q++;const i=this.q;if(i>=C.length)return null;let a=i,b=i;while(a>0&&i-a<2&&this.suit(C[a-1],C[a]))a--;while(b+1<C.length&&this.suit(C[b],C[b+1])&&C[b+1].t1-C[a].t0<this.o.max*25)b++;
      const z=C[b];let part=null,ap=z.ap,tait=z.tait;
      if(ap===undefined){const e=this.S.encours();if(e&&e.w===z.w+1&&e.i>=(this.o.appui||1)&&e.t0>=z.t1-1){const y={t1:z.t1,w:z.w};this.arretApres(y,e.t0+1,1);part={w:e.w,m:this.M[e.w],part:e.i,pre:e.pre,arr:0,ap:0,av:y.ap,f:"j",clos:1,fixe:1};ap=y.ap;tait=y.tait}
        else if(this.n-z.t1>=75)ap=1;else{if(b===i)return null;b--;ap=C[b].ap;tait=C[b].tait}}
      const g=C.slice(a,b+1),y=C[b],v=part?null:C[b+1],t0=Math.max(this.lp.t0,a?C[a-1].t1-1:0,this.o.seul?this.debut(g[0].t0):g[0].t0-4),t1=Math.max(t0+4,Math.min(this.n,part?this.n:v?v.t0+1:tait?tait+8:y.t1+12));
      const mots=g.map(c=>({w:c.w,m:c.m,t0:c.t0,t1:c.t1,f:c.f,pre:c.pre,arr:c.arr,dv:c.dv,ap:c===y?ap:c.ap,av:c.av,tait:c===y?tait:c.tait,fixe:c.fini,clos:c.fini}));if(part)mots.push(part);
      return{i:a,t0,t1,a0:Math.max(0,(t0*2-6)*320-4800),a1:(t1*2-2)*320+3200,mots,seul:this.o.seul,lp:this.lp.tranche(t0,t1),i1:this.i1.tranche(t0,t1),gem:this.gem.tranche(t0,t1),taf:this.taf.tranche(t0,t1)}}
    // (un mot seul : on écoute un peu plus tôt, jusqu'au dernier silence, 560 ms au plus : une syllabe de trop collée devant doit s'entendre)
    debut(t){let a=t-4;for(let n=0;a>t-14&&a>this.sil.t0;a--){n=this.sil.lit(a)?n+1:0;if(n>3)break}return a}
    // le verdict ; un passage qui n'a rien donné (mots mal posés) est clos sans jugement
    rend(j,R){const o=[];j.mots.forEach((g,k)=>{if(g.part||g.clos)return;const r=R[k],c=this.C[j.i+k];c.fini=1;c.F=[];c.R=[];if(r){
        for(const e of r.X)if(e.r==="madd"&&e.m===1&&e.t>=2&&!g.ap){this.nat.push(e.ms);if(this.nat.length>41)this.nat.shift()}
        for(const e of r.X){const v=verdict(e,{ap:g.ap,av:g.av,deb:g.av===2,der:e.k===r.L-1,k0:e.k===0,pre:g.av===2,base:this.base,sur:this.nat.length>4,sep:this.o.sep,seul:this.o.seul,sv:e.sv,t:g.m.t});if(v)c.F.push({v,...e});const q=regle(e);if(q)c.R.push([q,v,e.k])}
        c.pre=r.pre;c.arr=r.arr;c.dv=r.dv;c.u=r.u;c.h=r.h;c.foi=r.foi;c.ent=r.ent;c.base=this.o.seul?280:this.base}
        o.push({i:j.i+k,c,v:r?Math.max(0,...c.F.map(f=>f.v)):-1})});return o}
  }
  /* ---- 8. la leçon ---- ce qu'on montre, et ce qu'on exige.
     Un mot ne se montre que si les deux oreilles l'ont reconnu. strict : on reste sur le mot faux ou oublié tant qu'il n'est pas dit juste ; les mots dits après, justes, attendent et se montrent ensuite.
     zero : même un doute (orange) compte comme une faute. flou : le début du passage n'est pas sûr. Rend ce qui a changé : {w, e, c, v} avec e = juste, doute, faux, oubli, corrige, passe ; et {fin} quand tout est dit. */
  // pas ce mot-là : trop loin de ce qu'on entend, ou plus de la moitié des sons faux
  function autreChose(c,v,seul){if(v<0||!c.foi)return true;const m=(c.foi[1]+c.foi[2])/2,k=new Set((c.F||[]).filter(f=>f.v===2&&f.r==="son").map(f=>f.k)).size;return v<2?m<(seul?-5.5:-9)||!!seul&&Math.min(c.foi[0],c.foi[1])<-4:m<-7||k>c.u.length*.5||c.u.length<4&&k>1}
  class Lecon{
    constructor(E,o){this.E=E;this.M=E.M;this.o={strict:true,zero:false,...o};this.n=E.M.length-(E.M[E.M.length-1].apres?1:0);this.pos=E.d0;this.e=new Array(this.n).fill("");this.F=new Array(this.n);this.essais=new Uint8Array(this.n);this.rates=new Map();this.admis=new Set();this.parti=false;this.att=null;for(const k of["c","autre","v","premier","p","pF"])this[k]=new Array(this.n);this.plus=new Map();this.bruit=0;this.der=null}
    // e l'état de chaque mot, c son dernier jugement (F ses fautes), autre : ce n'est pas ce mot qu'on a entendu ; et le premier essai, pour le bilan : v (0 juste, 1 doute, 2 faute), premier, p, pF
    met(w,e,x,o){this.parti=true;this.e[w]=e;if(x.c){this.c[w]=x.c;this.F[w]=x.c.F}this.autre[w]=!!x.autre;if(this.v[w]===undefined&&!x.admis&&e!=="passe"){this.v[w]=/faux|oubli/.test(e)?2:e==="doute"?1:0;this.premier[w]=e}
      if(x.c&&!x.autre&&!this.p[w]){this.p[w]=x.c;this.pF[w]=x.c.F}o.push({w,e,...x})}
    // ce qui a été dit plus loin que le mot attendu, juste ou non : gardé une minute
    garde(w,x){this.plus.set(w,x)}
    prend(w){const x=this.plus.get(w);this.plus.delete(w);return x&&this.E.n-x.c.t1<1500?x:null}
    // rien n'a encore été récité de ce passage (la basmala, dite avant, ne compte pas)
    get neuf(){return this.pos===this.E.d0&&!this.e[this.pos]}
    // le mot attendu est passé : on avance, en montrant aussi ce qui a déjà été dit plus loin
    avance(o){while(this.pos<this.n&&(/juste|doute|corrige|passe/.test(this.e[this.pos])||!this.o.strict&&this.e[this.pos])){this.pos++;if(this.pos>=this.n||this.e[this.pos])continue;const d=this.prend(this.pos);if(!d)continue;if(d.v===2)this.essais[this.pos]++;this.met(this.pos,d.v===2?"faux":d.v?"doute":"juste",d,o)}
      this.E.S.cible=this.o.strict&&this.pos<this.n&&this.e[this.pos]?this.pos:-1;if(this.pos>=this.n&&!this.fini){this.fini=true;o.push({fin:true})}}
    recoit(L){const o=[];for(const{c,v:v0}of L){const w=c.w;if(w<this.E.d0||w>=this.n)continue;const v=this.o.zero&&v0===1?2:v0,x={c,v},rouge=/faux|oubli/.test(this.e[w]);
        if(autreChose(c,v0)){this.bruit++;if(w!==this.pos)continue;this.rates.set(w,c.t1);
          // juste après un mot reconnu, sans pause : c'est bien ce mot qui a été tenté, et mal dit
          if(this.der&&this.der.w===w-1&&c.t0-this.der.t1<30&&!this.e[w]){this.essais[w]++;this.met(w,"faux",{...x,autre:true},o);this.avance(o)}continue}
        // le tout premier mot, mal dit : est-ce lui, ou parle-t-on d'autre chose ? S'il n'est pas net (ou si l'on a trouvé le passage en route), on attend d'entendre la suite pour le marquer
        if(!this.parti&&w===this.pos&&v===2&&(this.o.flou||(c.foi[1]+c.foi[2])/2<-3.5)){this.bruit++;this.att=x;continue}
        const av=this.der;this.bruit=0;this.der=c;
        // un mot déjà passé. Rouge : corrigé, ou encore faux. Juste, puis faux en le répétant (à la suite du mot d'avant) : c'est une faute aussi. Redit juste : « redit », rien ne change. Sauté en commençant plus loin : on y revient
        if(w<this.pos&&!this.e[w]){this.pos=w;this.fini=false}
        if(w<this.pos){if(rouge||this.e[w]==="passe"){if(v===2)this.essais[w]++;this.met(w,v===2?"faux":"corrige",x,o)}
          else if(v===2){if(av&&av.w===w-1&&c.t0-av.t1<30&&!this.admis.has(w)){this.essais[w]++;this.v[w]=2;this.premier[w]="faux";this.p[w]=c;this.pF[w]=c.F;this.met(w,"faux",x,o)}}
          else if(!v&&this.e[w]==="doute")this.met(w,"juste",x,o);else o.push({w,e:"redit",...x});continue}
        if(w>this.pos){const a=this.att;if(!this.parti&&a&&(!this.o.flou||(a.c.foi[1]+a.c.foi[2])/2>-2.5)&&w-this.pos<3&&c.t0-a.c.t1<75){this.essais[this.pos]++;this.met(this.pos,"faux",a,o);this.avance(o)}}
        if(w>this.pos){if(w-this.pos<40)this.garde(w,x);this.saut(w,x,o);if(w!==this.pos)continue;this.plus.delete(w)}
        if(v===2)this.essais[w]++;this.met(w,v===2?"faux":rouge?"corrige":v?"doute":"juste",x,o);this.avance(o)}
      return o}
    // un mot plus loin que celui qu'on attendait : oubli certain si deux mots de suite l'ont été plus loin, si le mot dit est long et net, ou si le mot attendu a été dit autrement
    // (dans les secondes d'avant ; et tant que rien n'a été récité, un mot dit autrement ne prouve rien)
    // (rien n'a encore été récité, et l'on commence plus de trois mots plus loin, ou l'on a trouvé le passage en route (flou) : on part de là, sans rien compter comme oublié ; deux mots de suite, pour en être sûr)
    saut(w,x,o){const p=this.pos;if(/faux|oubli/.test(this.e[p]))return;const d=w-1>p&&this.plus.get(w-1),deux=d&&x.c.t0-d.c.t1<75,suite=deux||x.v<2&&x.c.u.length>5&&(x.c.foi[1]+x.c.foi[2])/2>-2.5,autre=x.c.t0-this.rates.get(p)<125,plusLoin=this.neuf&&(w-p>3||this.o.flou);if(plusLoin?!deux:!suite&&!(autre&&this.parti))return;
      if(this.o.strict&&!plusLoin){this.essais[p]++;this.met(p,"oubli",{autre},o);this.E.S.cible=p;return}
      for(let i=p;i<w;i++)if(!this.e[i]){const d=this.prend(i);if(d){if(d.v===2)this.essais[i]++;this.met(i,d.v===2?"faux":d.v?"doute":"juste",d,o)}else if(!plusLoin){this.essais[i]++;this.met(i,"oubli",{autre:this.rates.has(i)},o)}}
      this.pos=w}
    // l'élève (ou son professeur) dit que c'était juste ; ou il passe le mot
    accepte(w){const o=[];this.met(w,"juste",{admis:true},o);this.F[w]=undefined;this.admis.add(w);if(w===this.pos)this.avance(o);return o}
    passe(){const o=[];if(this.pos<this.n){this.met(this.pos,"passe",{},o);this.avance(o)}return o}
  }

  /* ---- 9. où est-on dans le Coran ? ---- (récitation libre) les suites de 5 sons entendues sont cherchées dans tout le texte ; l'endroit où elles s'alignent est le bon */
  class Repere{
    constructor(ref){this.ref=ref;const n=ref.ayahs.length;this.deb=new Int32Array(n+1);let t=0;ref.ayahs.forEach((y,i)=>{this.deb[i]=t;t+=y.p.length-y.w.length+1});this.deb[n]=t;const S=this.S=new Uint8Array(t);let k=0;for(const y of ref.ayahs)for(const c of y.p)if(c!=="|")S[k++]=VID[c];
      const C=this.cles=new Uint32Array(t-4),O=this.ordre=new Uint32Array(t-4);for(let i=0;i<t-4;i++){let v=0;for(let j=0;j<5;j++)v=v*38+S[i+j];C[i]=v;O[i]=i}O.sort((a,b)=>C[a]-C[b]);this.tri=Uint32Array.from(O,i=>C[i]);
      this.tete=new Set();this.un=[];ref.ayahs.forEach((y,i)=>{if(y.a===1)this.un[y.s]=i;if(y.a===(y.s===1?2:1))for(const j of[-1,0,1])this.tete.add((this.deb[i]+200>>2)+j)})}   // (tete : le début de chaque sourate, comme cherche() le compte ; un : son premier verset)
    trouve(v){let a=0,b=this.tri.length;while(a<b){const m=a+b>>1;if(this.tri[m]<v)a=m+1;else b=m}return a}
    // sons entendus (« ءaلحaمدu… ») → {s, a, w, i, note} ou null si ce n'est pas encore sûr ; i : où commence ce passage dans ce qui a été entendu. La basmala ne dit pas quelle sourate suit : on cherche après elle. Une suite de sons rare compte plus qu'une courante
    // pres : le verset attendu, {s, a}
    cherche(txt,pres){let q=txt=txt.replace(/\|/g,"");const bas=Math.max(...["مAنiرaحI","مaنiرaحI"].map(x=>{let p=q.lastIndexOf(x);while(p>0&&!q.slice(Math.max(0,p-8),p).includes("ه"))p=q.lastIndexOf(x,p-1);return p}));   // (« الرحمن الرحيم », sans « الله » devant : c'est le verset 3 d'Al-Fatiha, pas la basmala)
      if(bas>=0&&bas<60)q=q.slice(bas+8).replace(/^[مiI]+/,"");
      q=[...q].map(c=>VID[c]).slice(-90);const av=txt.length-q.length;if(q.length<9)return null;const V=new Map();for(let i=0;i+5<=q.length;i++){let v=0;for(let j=0;j<5;j++)v=v*38+q[i+j];const a=this.trouve(v);let e=a;while(e<this.tri.length&&this.tri[e]===v&&e-a<1200)e++;if(e-a>=1200)continue;const w=1/Math.sqrt(1+(e-a)/12);for(let k=a;k<e;k++){const d=this.ordre[k]-i+200>>2;V.set(d,(V.get(d)||0)+w)}}
      const P=[...V.keys()].map(d=>[(V.get(d)||0)+(V.get(d-1)||0)+(V.get(d+1)||0),d]).sort((a,b)=>b[0]-a[0]||a[1]-b[1]);if(!P.length)return null;
      // juste après la basmala, le début d'une sourate est bien plus probable qu'un passage pareil ailleurs (« الحمد لله رب العالمين »)
      const H=bas>=0&&bas<60?P.filter(x=>this.tete.has(x[1])):[],h=H.length>0&&H[0][0]>P[0][0]*.95;let[n,d]=h?H[0]:P[0],r=(h?H:P).find(x=>Math.abs(x[1]-d)>8),n2=r?r[0]:0;
      // les mêmes mots sont dits à plusieurs endroits (« ولقد ضربنا للناس في هذا القرءان ») : c'est sans doute celui qui est près du verset attendu, sinon dans sa sourate
      if(pres&&n>4.5&&n<n2*1.25+1.2){const p=this.un[pres.s],u=this.deb[p+pres.a-1];for(const[x,y]of[[u-500,u+1000],[this.deb[p],this.deb[this.un[pres.s+1]||this.ref.ayahs.length]]]){const G=(h?H:P).filter(z=>z[1]*4>x+192&&z[1]*4<y+200),g=G[0];if(!g||g[0]<Math.max(4.5,n*.9))continue;const v=G.find(z=>Math.abs(z[1]-g[1])>8),m=v?v[0]:0;if(g[0]>=m*1.25+1.2){[n,d]=g;n2=m;break}}}
      // (deux passages identiques : après une quarantaine de sons, le premier du Coran)
      if(n<4.5||n<n2*1.25+1.2&&!(q.length>42&&n2>n*.97&&n>12))return null;
      // le premier endroit où l'entendu et le texte s'accordent (deux fois de suite) : i0 dans l'entendu, k0 dans le texte. Avant, ce peut être autre chose (la fin du passage d'avant, a'oudhou billah)
      const L=[];for(let i=0;i+5<=q.length;i++){let v=0;for(let j=0;j<5;j++)v=v*38+q[i+j];for(let k=this.trouve(v),z=k;k<this.tri.length&&this.tri[k]===v&&k-z<4000;k++)if(Math.abs((this.ordre[k]-i+200>>2)-d)<2)L.push([i,this.ordre[k]])}
      const[i0,k0]=L.find(([i,k])=>L.some(([j,m])=>j>i&&j-i<10&&Math.abs(m-k-j+i)<3))||L[0];
      // on part du début du verset s'il a pu être dit ; sinon, du mot où l'accord commence. (Si l'accord commence à la toute fin d'un verset : beaucoup finissent pareil, c'est le suivant)
      let a=0,b=this.ref.ayahs.length;while(b-a>1){const m=a+b>>1;if(this.deb[m]<=k0)a=m;else b=m}if(a+1<this.ref.ayahs.length&&this.deb[a+1]-k0<8&&k0-this.deb[a]>5)a++;
      // un ou deux versets très courts dits juste avant, un peu moins nets (« يسٓ ») : assez de sons en commun pour les reprendre
      for(let e=i0-Math.max(0,k0-this.deb[a]);a>0&&this.ref.ayahs[a-1].s===this.ref.ayahs[a].s;a--){const m=this.deb[a]-this.deb[a-1];if(m>e+2||m>30)break;let P=new Uint8Array(m+1);for(let i=Math.max(0,e-m-2);i<e;i++){const N=new Uint8Array(m+1);for(let j=1;j<=m;j++)N[j]=q[i]===this.S[this.deb[a-1]+j-1]?P[j-1]+1:Math.max(P[j],N[j-1]);P=N}if(P[m]<m*.7)break;e-=m}
      let w=0,x=this.deb[a];const T=this.ref.ayahs[a].p.split("|");if(x<k0-i0-3){const y=k0-Math.min(i0,4);while(w<T.length-1&&x<y)x+=T[w++].length}
      const z=this.ref.ayahs[a];
      // (la basmala dite juste avant est, dans Al-Fatiha, le premier verset)
      if(z.s===1&&z.a===2&&!w&&bas>=0)return{s:1,a:1,w:1,i:Math.max(0,txt.lastIndexOf("بiس",bas)),note:n,suivant:n2};
      return{s:z.s,a:z.a,w:w+1,i:av+Math.max(0,i0-Math.max(0,k0-x)),note:n,suivant:n2}}
  }
  // ce que la première oreille entend, écrit : la meilleure lettre de chaque trame
  const lit=(lp,n,etat)=>{let s="";for(let t=0;t<n;t++){let m=-1e9,k=0;for(let i=0;i<NV;i++)if(lp[t*NV+i]>m){m=lp[t*NV+i];k=i}if(k&&k!==etat.k&&k<37)s+=VOC[k];etat.k=k}return s};
  return{VOC,PH,VID,HID,NV,NH,CONS,COUR,LONG,QAL,CV,LG,ALL,BREF,TPS,nue,ecrit,eT,eH,mots,prelude,passage,formeDe,suiteDe,Suiveur,ctc,cale,Oreille,plus,accorde,mesures,joints,note,C6,lse,verdict,examine,foi,Bande,Ecoute,autreChose,Lecon,Repere,lit,seul,nosMots,sons,libre};
})();
if(typeof module!=="undefined")module.exports=JUGE;
