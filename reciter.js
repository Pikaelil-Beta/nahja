/* ----- réciter (v304, #reciter) ----- on récite au micro, et la page s'écrit mot après mot ; les erreurs de mémorisation se marquent.
   Le moteur : Tilawa (lib/tilawa/, licence MIT), dans le navigateur ; la voix ne quitte pas l'appareil. Son modèle (25 Mo, tilawa.dev)
   se télécharge une fois, quand on le demande, puis reste gardé. Le texte (lib/tilawa/ref-v3.json, Tanzil) a les mêmes mots que le
   moteur : un mot = {surah, ayah, word}, comptés à partir de 1.
   Chargé seulement à la demande (chargeREC, index.html). Utilise $, L, esc, app, retour, nv, chap, choixSourate, nAr, stop d'index.html.
   Deux façons : « sourate » (on choisit, à partir d'un verset) et « libre » (le moteur reconnaît ce qu'on récite).
   REC.page(sourate) : la page ; REC.quitte() : couper le micro (appelé par leave()). */
const REC=(()=>{
  const CLE="nahja-reciter",O=Object.assign({m:"sourate",s:1,v:1,txt:false,pret:false},(()=>{try{return JSON.parse(localStorage.getItem(CLE))||{}}catch(e){return{}}})());
  const garde=()=>{try{localStorage.setItem(CLE,JSON.stringify(O))}catch(e){}};
  let LIB=null,REF=null,TIL=null,pBase=null,pTil=null,S=null,mic=null,etat="",vus=new Set(),fautes=new Map(),MOTS=new Map(),der=null,CH=null,tour=0,fin=0,defil=0,veille=null;
  const cle=(s,a,w)=>s+":"+a+":"+w,ici=()=>/^#reciter/.test(location.hash)&&!!$("rcp");

  /* ---- charger : le code et le texte à l'ouverture de la page ; le modèle au premier clic ---- */
  const base=()=>pBase||(pBase=Promise.all([import("./lib/tilawa/tilawa.js"),fetch("lib/tilawa/ref-v3.json").then(r=>{if(!r.ok)throw 0;return r.json()})])
    .then(([m,r])=>{LIB=m;const X=new Map();for(const y of r.ayahs){if(!X.has(y.s))X.set(y.s,[]);X.get(y.s)[y.a-1]=y.w}REF={r,X}}).catch(e=>{pBase=null;throw e}));
  const moteur=()=>pTil||(pTil=LIB.createTilawa({tier:"lite",reference:REF.r,wordVerifier:false,telemetry:false,
      wasmPaths:new URL("lib/tilawa/ort-1.30.0/",document.baseURI).href,
      onProgress:p=>{const b=$("rcbar");if(b&&p.stage==="model"){b.hidden=false;b.firstElementChild.style.width=Math.round(p.fraction*100)+"%";b.setAttribute("aria-valuenow",Math.round(p.fraction*100))}}})
    .then(t=>{TIL=t;O.pret=true;garde();return t}).catch(e=>{pTil=null;throw e}));

  /* ---- la page de texte ---- */
  const nomS=s=>{const c=CH&&CH[s-1];return c?{ar:c.name_arabic,fr:c.name_simple}:{ar:"",fr:L("Sourate ","Surah ")+s}};
  const section=s=>{let z=$("rcs"+s);if(z)return z;const n=nomS(s);z=document.createElement("section");z.id="rcs"+s;z.className="rcs";z.dataset.s=s;
    z.innerHTML=`<h2 class="rct"><span class="ar" lang="ar">${n.ar}</span><small>${s}. ${esc(n.fr)}</small></h2><p class="rctx ar" lang="ar" dir="rtl"></p>`;
    const ap=[...$("rcp").querySelectorAll(".rcs")].find(x=>+x.dataset.s>s);$("rcp").insertBefore(z,ap||null);return z};
  const versetHTML=(s,a)=>`<span class="rcv" data-a="${a}">${REF.X.get(s)[a-1].map((m,i)=>`<span class="rcm" data-k="${cle(s,a,i+1)}">${m}</span>`).join(" ")} <span class="rcn">${nAr(a)}</span></span> `;
  const note=z=>z.querySelectorAll(".rcm").forEach(e=>MOTS.set(e.dataset.k,e));
  // un verset arrive sur la page, à sa place (récitation libre)
  function pose(s,a){if(MOTS.has(cle(s,a,1)))return;const p=section(s).querySelector(".rctx"),t=document.createElement("template");t.innerHTML=versetHTML(s,a);
    const v=t.content.firstElementChild,ap=[...p.children].find(x=>+x.dataset.a>a);p.insertBefore(t.content,ap||null);note(v)}
  function vide(){MOTS=new Map();vus=new Set();fautes=new Map();der=null;const p=$("rcp");p.innerHTML="";p.classList.toggle("txt",O.txt);$("rcb").innerHTML="";
    if(O.m==="sourate"&&REF){const V=REF.X.get(O.s);section(O.s).querySelector(".rctx").innerHTML=V.map((_,i)=>i+1>=O.v?versetHTML(O.s,i+1):"").join("");note(p)}
    else if(O.m==="libre")p.innerHTML=`<p class="rcvide">${L("Récitez un passage du Coran : il s’écrira ici.","Recite any passage of the Quran: it will write itself here.")}</p>`}
  const suivant=({surah:s,ayah:a,word:w})=>{const X=REF.X.get(s);if(w<X[a-1].length)return{surah:s,ayah:a,word:w+1};if(a<X.length)return{surah:s,ayah:a+1,word:1};return null};
  const montre=(w,oui)=>{const k=cle(w.surah,w.ayah,w.word);if(oui){if(O.m==="libre"){const q=$("rcp").querySelector(".rcvide");if(q)q.remove();pose(w.surah,w.ayah)}vus.add(k)}else vus.delete(k);
    const e=MOTS.get(k);if(e)e.classList.toggle("vu",oui);return e};
  function curseur(w){const e=MOTS.get(cle(w.surah,w.ayah,w.word));if(der&&der!==e)der.classList.remove("ici");if(!e)return;e.classList.add("ici");
    // la page suit, sans gêner : au plus deux fois par seconde, et seulement si le mot sort du milieu de l'écran
    if(der!==e&&Date.now()-defil>500){const r=e.getBoundingClientRect();if(r.top<innerHeight*.2||r.bottom>innerHeight*.66){defil=Date.now();e.scrollIntoView({block:"center",behavior:matchMedia("(prefers-reduced-motion:reduce)").matches?"instant":"smooth"})}}
    der=e}

  /* ---- ce que le moteur entend ---- */
  const dit=t=>{const e=$("rce");if(e&&e.textContent!==t)e.textContent=t};
  function marque(k){const e=MOTS.get(k);if(!e)return;const F=[...fautes.values()].filter(f=>f.k===k);
    e.classList.toggle("faux",F.some(f=>f.c==="wrong_word"));e.classList.toggle("oubli",F.some(f=>/omitted|skipped/.test(f.c)));e.classList.toggle("ajout",F.some(f=>f.c==="added_word"))}
  function recoit(e){if(!ici())return;
    if(e.type==="position"){
      for(const w of e.withdrawn||[])montre(w,false);
      const o=e.observed&&e.observed[0];
      if(e.state!=="locked"||!o){dit(vus.size?L("Je ne reconnais pas la suite… continuez, ou reprenez le verset.","I’ve lost the thread… keep going, or restart the verse."):L("J’écoute…","Listening…"));return}
      const n=nomS(o.word.surah);dit(`${n.fr} · ${L("verset","verse")} ${o.word.ayah}`);
      let w=o.span.start,i=0;
      while(w&&i++<90000){if(!vus.has(cle(w.surah,w.ayah,w.word)))montre(w,true);if(w.surah===o.word.surah&&w.ayah===o.word.ayah&&w.word===o.word.word)break;
        w=suivant(w)||(w.surah<114?{surah:w.surah+1,ayah:1,word:1}:null)}
      curseur(o.word);
      // la sourate choisie est finie : on s'arrête tout seul
      if(O.m==="sourate"&&S&&o.word.surah===O.s&&!suivant(o.word))fin=fin||setTimeout(arrete,1800);else{clearTimeout(fin);fin=0}}
    else if(e.type==="checker"&&e.location){
      const w=e.location,k=cle(w.surah,w.ayah,w.word),av=fautes.get(e.id);
      if(e.state==="confirmed"||e.state==="suspected"&&e.due)fautes.set(e.id,{k,w,c:e.errorClass,ok:e.state==="confirmed"});
      else if(e.state==="resolved"||e.state==="uncertain")fautes.delete(e.id);
      else return;
      if(av&&av.k!==k)marque(av.k);marque(k)}}

  /* ---- le micro ---- */
  const bouton=()=>{const b=$("rcgo");if(!b)return;b.dataset.e=etat;b.disabled=etat==="charge"||etat==="arret";b.setAttribute("aria-pressed",etat==="ecoute");
    b.lastElementChild.textContent=etat==="ecoute"?L("Arrêter","Stop"):etat==="charge"?L("Préparation…","Getting ready…"):etat==="arret"?"…":TIL?L("Réciter","Recite"):L("Préparer le micro (environ 30 Mo, une seule fois)","Set up the microphone (about 30 MB, once)");
    for(const i of["rcm1","rcm2","rcv","msur"]){const x=$(i);if(x)x.disabled=etat==="ecoute"||etat==="arret"}
    const h=$("rcind");if(h)h.hidden=etat!=="ecoute"||O.m!=="sourate"||O.txt};
  async function prepare(){etat="charge";bouton();dit(L("Le moteur de récitation arrive…","The recitation engine is loading…"));
    try{await base();await moteur();dit(L("Prêt. Appuyez sur « Réciter » et commencez.","Ready. Press “Recite” and begin."))}
    catch(e){dit(L("Le moteur n’a pas pu se charger. Vérifiez votre connexion, puis réessayez.","The engine couldn’t load. Check your connection, then try again."))}
    etat="";bouton();const b=$("rcbar");if(b)b.hidden=true}
  // (prepareMicrophone tout de suite, dans le clic : Safari sur iPhone l'exige)
  async function ecoute(){let P;const moi=++tour;stop();
    try{P=LIB.prepareMicrophone()}catch(e){return souci(e)}
    vide();etat="ecoute";bouton();dit(L("J’écoute… commencez à réciter.","Listening… start reciting."));
    try{const n=REF.X.get(O.s).length;
      S=O.m==="libre"?TIL.startFreeRecitation():TIL.startMemorization({surah:O.s,fromAyah:O.v,toAyah:n},{confirm:{after:"next-word"}});
      S.subscribe(e=>{if(moi===tour)recoit(e)});
      const m=await TIL.listen(S,{prepared:P,onLevel:db=>{const b=$("rcgo");if(b)b.style.setProperty("--niv",Math.max(0,Math.min(1,(db+55)/40)).toFixed(2))},onError:e=>{if(moi===tour&&etat==="ecoute"){console.error(e);souci(e)}}});
      if(moi!==tour){m.stop().catch(()=>{});return}
      mic=m;
      // le téléphone ne s'éteint pas pendant qu'on récite
      if(navigator.wakeLock)navigator.wakeLock.request("screen").then(v=>{if(mic===m)veille=v;else v.release()}).catch(()=>{})}
    catch(e){P.release();if(moi===tour)souci(e)}}
  function souci(e){coupe();etat="";bouton();const r=e&&e.reason;
    dit(r==="denied"?L("Le micro est refusé. Autorisez-le pour ce site dans votre navigateur, puis réessayez.","Microphone access is blocked. Allow it for this site in your browser, then try again.")
      :r==="insecure-context"?L("Le micro ne marche que sur l’adresse https du site.","The microphone only works on the site’s https address.")
      :r==="unavailable"?L("Aucun micro trouvé.","No microphone found."):L("L’écoute s’est arrêtée. Réessayez.","Listening stopped. Please try again."))}
  function coupe(){clearTimeout(fin);fin=0;const m=mic,s=S;mic=S=null;if(veille){veille.release().catch(()=>{});veille=null}if(m)return m.stop().catch(()=>{}).then(()=>s&&s.dispose());if(s)s.dispose()}
  // arrêter : les derniers mots finissent d'arriver, puis le bilan
  async function arrete(){if(etat!=="ecoute")return;const moi=tour;etat="arret";bouton();if(!mic)tour++;await coupe();if(moi===tour)tour++;etat="";if(!ici())return;bouton();if(der)der.classList.remove("ici");bilan()}
  function bilan(){const F=[...fautes.values()].filter(f=>f.ok),v=new Set([...vus].map(k=>k.split(":").slice(0,2).join(":"))).size;
    if(!vus.size){dit(L("Je n’ai rien reconnu. Rapprochez-vous du micro et récitez un peu plus lentement.","I didn’t recognise anything. Move closer to the microphone and recite a little slower."));return}
    dit(L("Récitation terminée.","Recitation finished."));
    const nom={wrong_word:L("mot différent","different word"),omitted_word:L("mot oublié","missed word"),skipped_passage:L("passage sauté","skipped passage"),added_word:L("mot en trop","extra word")};
    $("rcb").innerHTML=`<div class="rcbil"><b>${vus.size} ${L(vus.size>1?"mots récités":"mot récité",vus.size>1?"words recited":"word recited")} · ${v} ${L(v>1?"versets":"verset",v>1?"verses":"verse")}</b>`+
      (F.length?`<p>${L("À revoir :","To review:")}</p><ul>${F.map(f=>`<li><button type="button" data-k="${f.k}"><span class="ar" lang="ar">${REF.X.get(f.w.surah)[f.w.ayah-1][f.w.word-1]||""}</span><small>${nom[f.c]||""} · ${f.w.surah}:${f.w.ayah}</small></button></li>`).join("")}</ul>`
        :`<p>${L("Aucune erreur repérée.","No mistakes spotted.")}</p>`)+`</div>`}
  function quitte(){if(etat==="ecoute"||mic||S){tour++;coupe();etat=""}}

  /* ---- la page ---- */
  function page(s){leave("reciter");if(s>=1&&s<=114&&s!==O.s){O.s=s;O.v=1;O.m="sourate"}
    app.innerHTML=`<div class="wrap rec">${retour("",nv(0))}<h1 class="qtit"><span>${L("Réciter","Recite")}</span><i aria-hidden="true"></i><span class="ar" lang="ar">ٱلتِّلَاوَة</span></h1>
      <p class="intro">${L("Récitez à voix haute : la page s’écrit au fil de vos mots, et les oublis se marquent. Votre voix reste sur votre appareil.","Recite out loud: the page writes itself as you go, and slips are marked. Your voice stays on your device.")}</p>
      <div class="rcopt"><div class="rcmo" role="group" aria-label="${L("Que réciter ?","What to recite?")}"><button type="button" id="rcm1">${L("Choisir une sourate","Choose a surah")}</button><button type="button" id="rcm2">${L("Reconnaître ce que je récite","Recognise what I recite")}</button></div>
        <div class="rcch" id="rcch"></div><button class="ptg" type="button" id="rctx" role="switch"><i class="sw" aria-hidden="true"></i>${L("Voir le texte en clair","Show the text faintly")}</button></div>
      <div class="cadre rcp" id="rcp"></div><div id="rcb"></div>
      <div class="rcbas"><span class="rcet" id="rce" role="status"></span><div class="rcbar" id="rcbar" role="progressbar" aria-label="${L("Téléchargement","Download")}" aria-valuemin="0" aria-valuemax="100" hidden><i></i></div>
        <div class="rcact"><button class="rcgo" type="button" id="rcgo"><i aria-hidden="true"></i><span></span></button><button class="rcind" type="button" id="rcind" hidden>${L("Un indice","A hint")}</button></div></div>
      <p class="mu note">${L("Une aide pour réviser, pas un professeur : le moteur peut se tromper, et il ne juge pas la prononciation. Lecture Hafs.","A revision aid, not a teacher: the engine can be wrong, and it doesn’t judge pronunciation. Hafs reading.")}</p></div>`;
    const tete=()=>{for(const[i,m]of[["rcm1","sourate"],["rcm2","libre"]])$(i).setAttribute("aria-pressed",O.m===m);
      const t=$("rctx");t.classList.toggle("on",O.txt);t.setAttribute("aria-checked",O.txt);t.hidden=O.m!=="sourate";
      const n=nomS(O.s),max=REF?REF.X.get(O.s).length:286;
      $("rcch").innerHTML=O.m==="sourate"?`<button class="msur" id="msur" type="button"><span class="ar" lang="ar">${n.ar}</span><span class="ml">${O.s}. ${esc(n.fr)}<svg viewBox="0 0 24 24"><path d="M6 9l6 6 6-6"/></svg></span></button><label>${L("à partir du verset","from verse")} <input id="rcv" type="number" inputmode="numeric" min="1" max="${max}" value="${O.v}"></label>`:"";
      if(O.m==="sourate"){$("msur").onclick=()=>choixSourate(x=>{O.s=x;O.v=1;refait()},O.s).catch(()=>dit(L("La liste des sourates n’a pas pu se charger.","The surah list couldn’t load.")));
        $("rcv").onchange=e=>{O.v=Math.max(1,Math.min(max,Math.round(+e.target.value)||1));refait()}}
      bouton()};
    const refait=()=>{garde();if(!ici())return;tete();vide()};
    $("rcm1").onclick=()=>{O.m="sourate";refait()};$("rcm2").onclick=()=>{O.m="libre";refait()};
    $("rctx").onclick=()=>{O.txt=!O.txt;garde();tete();$("rcp").classList.toggle("txt",O.txt)};
    $("rcgo").onclick=()=>etat==="ecoute"?arrete():TIL?ecoute():prepare();
    // l'indice : le prochain mot se montre un instant, sans compter comme récité
    $("rcind").onclick=()=>{const e=$("rcp").querySelectorAll(".rcm"),i=der?[...e].indexOf(der)+1:0,x=e[i];if(x){x.classList.add("aide");setTimeout(()=>x.classList.remove("aide"),2500)}};
    $("rcb").onclick=e=>{const b=e.target.closest("[data-k]"),x=b&&MOTS.get(b.dataset.k);if(x)x.scrollIntoView({block:"center",behavior:"smooth"})};
    tete();vide();dit("");
    Promise.allSettled([base(),chap().then(c=>{CH=c})]).then(([b])=>{if(!ici()||etat)return;
      if(b.status==="rejected"){dit(L("Le texte n’a pas pu se charger. Vérifiez votre connexion.","The text couldn’t load. Check your connection."));return}
      O.v=Math.min(O.v,REF.X.get(O.s).length);tete();vide();if(O.pret&&!TIL)prepare()})}
  return{page,quitte,recoit,_:()=>({O,vus,fautes,TIL,etat})};
})();
