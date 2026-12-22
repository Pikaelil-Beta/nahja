/* ----- les comptes (v301) ----- créer un compte, se connecter, se déconnecter. Sans serveur : les comptes restent sur cet
   ordinateur (dans ce navigateur, ou dans l'appli). Chargé en premier sur toutes les pages (avant theme.js). La page : #compte
   (pageCompte, dans index.html). (v302) Un compte peut aussi être en ligne (synchro.js, Firebase) : il porte alors « uid », et son
   mot de passe n'est plus ici. « Rester connecté » : « nahja#session » est dans localStorage ; sinon dans sessionStorage (cet onglet).
   - Chaque compte a ses données à lui. Tant qu'on est connecté, les clés localStorage « nahja… » du site sont lues et écrites
     sous « nahja@<id>/<clé> » : getItem, setItem et removeItem sont redirigés ici, le reste du site ne change pas. Sa base
     IndexedDB (l'écriture à la main de « Mon mushaf ») s'appelle « nahja@<id> ». Sans compte : les clés et la base de toujours.
   - « nahja#comptes » (la liste), « nahja#session » (le compte ouvert) et « nahja#effacer » ne sont jamais redirigés.
   - Le mot de passe n'est gardé nulle part : seulement son empreinte (PBKDF2-SHA-256, sel au hasard).
   - Changer de compte = écrire « nahja#session », puis recharger la page : ce qui est en mémoire reste à l'ancien compte jusqu'au
     départ de la page. Le reste se fait ici, au chargement suivant, avant que le site ne lise quoi que ce soit : prendre les
     progrès « sans compte » dans un nouveau compte (s'il l'a demandé), effacer un compte supprimé. Les autres onglets rechargent. */
const NJC=(()=>{
  const LISTE="nahja#comptes",SESS="nahja#session",EFF="nahja#effacer",BASE="nahja",TOURS=210000;
  let LS=null;try{LS=window.localStorage;LS.length}catch(e){LS=null}
  if(!LS){const non=()=>Promise.reject(new Error("stockage"));
    return{id:()=>"",compte:()=>null,base:()=>BASE,pret:Promise.resolve(),cles:()=>[],logique:k=>k,inscrire:non,connecter:non,enligne(){},seulIci:()=>false,deconnecter(){},supprimer(){}}}
  const P=Storage.prototype,g=P.getItem,s=P.setItem,r=P.removeItem;
  const lis=k=>{try{return JSON.parse(g.call(LS,k)||"null")}catch(e){return null}},ecris=(k,v)=>s.call(LS,k,JSON.stringify(v));
  const liste=()=>{const o=lis(LISTE);return Array.isArray(o)?o:[]};
  const majC=(i,f)=>{const L=liste(),c=L.find(x=>x.id===i);if(c){f(c);ecris(LISTE,L)}};
  const brut=()=>{const t=[];for(let i=0;i<LS.length;i++){const k=LS.key(i);if(k!=null)t.push(k)}return t};
  const duSite=k=>/^nahja/.test(k)&&!/^nahja[#@]/.test(k);   // une clé du site « sans compte » (ni la liste, ni celle d'un compte)
  const ouvreDB=n=>new Promise((ok,ko)=>{const q=indexedDB.open(n,1);q.onupgradeneeded=()=>q.result.createObjectStore("ecrit");q.onsuccess=()=>ok(q.result);q.onerror=()=>ko(q.error)});
  const fin=t=>new Promise((ok,ko)=>{t.oncomplete=ok;t.onerror=t.onabort=()=>ko(t.error)});

  // les comptes supprimés : leurs clés, puis leur base (l'id reste dans « nahja#effacer » tant que la base n'est pas effacée)
  try{const E=lis(EFF);if(Array.isArray(E)&&E.length){
    for(const k of brut()){const m=/^nahja@([^/]+)\//.exec(k);if(m&&E.includes(m[1]))r.call(LS,k)}
    E.forEach(i=>{const q=indexedDB.deleteDatabase(BASE+"@"+i);q.onsuccess=()=>{const e2=(lis(EFF)||[]).filter(x=>x!==i);e2.length?ecris(EFF,e2):r.call(LS,EFF)}})}}catch(e){}

  // le compte ouvert
  let SS=null;try{SS=window.sessionStorage;SS.length}catch(e){SS=null}
  const lisS=()=>{try{return JSON.parse(SS&&g.call(SS,SESS)||"null")||lis(SESS)}catch(e){return lis(SESS)}};
  const finS=()=>{r.call(LS,SESS);if(SS)r.call(SS,SESS)},ouvreS=(i,reste)=>{finS();s.call(reste===false&&SS?SS:LS,SESS,JSON.stringify({id:i}))};
  let C=null;{const S=lisS();if(S&&S.id)C=liste().find(c=>c.id===S.id)||null;if(S&&!C)finS()}
  const id=C?C.id:"",pre=id?`nahja@${id}/`:"";

  // un nouveau compte qui prend les progrès « sans compte » : les clés une à une (il ne faut que la place de la plus grosse) ;
  // si la place manque, tout revient « sans compte » (rien n'est perdu). Puis la base de l'écriture à la main (pret).
  let pret=Promise.resolve();
  if(C&&C.prendre){const fait=[];let ok=true;
    for(const k of brut().filter(duSite)){try{s.call(LS,pre+k,g.call(LS,k))}catch(e){ok=false;break}r.call(LS,k);fait.push(k)}
    if(!ok)for(const k of fait){try{s.call(LS,k,g.call(LS,pre+k));r.call(LS,pre+k)}catch(e){}}
    majC(id,c=>{delete c.prendre;if(ok)c.prendreDB=1;else c.souci=1});C=liste().find(c=>c.id===id)||C}
  if(C&&C.prendreDB)pret=(async()=>{try{
    const A=await ouvreDB(BASE),B=await ouvreDB(BASE+"@"+id),t=A.transaction("ecrit"),st=t.objectStore("ecrit"),qk=st.getAllKeys(),qv=st.getAll();await fin(t);
    if(qk.result.length){const t2=B.transaction("ecrit","readwrite"),s2=t2.objectStore("ecrit");qk.result.forEach((k,i)=>s2.put(qv.result[i],k));await fin(t2);
      const t3=A.transaction("ecrit","readwrite");t3.objectStore("ecrit").clear();await fin(t3)}
    A.close();B.close();majC(id,c=>{delete c.prendreDB})}catch(e){}})();

  // connecté : les clés du site vont dans celles du compte
  if(id){const vers=k=>typeof k==="string"&&duSite(k)?pre+k:k;
    P.getItem=function(k){return g.call(this,this===LS?vers(k):k)};
    P.setItem=function(k,v){return s.call(this,this===LS?vers(k):k,v)};
    P.removeItem=function(k){return r.call(this,this===LS?vers(k):k)}}
  // un autre onglet change de compte (ou efface tout) : celui-ci recharge
  addEventListener("storage",e=>{if(e.storageArea===LS&&(e.key===SESS||e.key===null))location.reload()});

  const b64=u=>btoa(String.fromCharCode(...new Uint8Array(u))),de64=t=>Uint8Array.from(atob(t),c=>c.charCodeAt(0));
  const norme=m=>String(m||"").trim().toLowerCase();
  async function empreinte(mdp,sel,tours){if(!(window.crypto&&crypto.subtle))throw new Error("crypto");
    const k=await crypto.subtle.importKey("raw",new TextEncoder().encode(mdp),"PBKDF2",false,["deriveBits"]);
    return b64(await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:sel,iterations:tours},k,256))}
  return{
    id:()=>id,
    compte:()=>C&&{id:C.id,mail:C.mail,nom:C.nom||"",cree:C.cree,uid:C.uid||"",souci:!!C.souci},
    base:()=>id?BASE+"@"+id:BASE,   // la base IndexedDB de l'écriture à la main (attendre pret avant de l'ouvrir)
    pret,
    // les clés du site de ce compte (ou « sans compte »), sans le préfixe : pour la sauvegarde dans un fichier
    cles:()=>brut().filter(k=>id?k.startsWith(pre):duSite(k)).map(k=>k.slice(pre.length)),
    // la clé d'un événement « storage » (venu d'un autre onglet) vue d'ici : null si elle est à un autre compte
    logique:k=>typeof k!=="string"?k:id?(k.startsWith(pre)?k.slice(pre.length):null):(duSite(k)?k:null),
    async inscrire({nom,mail,mdp,prendre,reste}){mail=norme(mail);if(liste().some(c=>c.mail===mail))throw new Error("pris");
      const sel=crypto.getRandomValues(new Uint8Array(16)),emp=await empreinte(mdp,sel,TOURS),L=liste();
      if(L.some(c=>c.mail===mail))throw new Error("pris");
      const c={id:[...crypto.getRandomValues(new Uint8Array(6))].map(b=>b.toString(16).padStart(2,"0")).join(""),mail,
        nom:String(nom||"").trim().slice(0,40),sel:b64(sel),tours:TOURS,emp,cree:Date.now()};
      if(prendre)c.prendre=1;
      L.push(c);ecris(LISTE,L);ouvreS(c.id,reste)},
    async connecter(mail,mdp,reste){const c=liste().find(x=>x.mail===norme(mail));if(!c||!c.emp)throw new Error("inconnu");
      if(await empreinte(mdp,de64(c.sel),c.tours||TOURS)!==c.emp)throw new Error("mdp");
      ouvreS(c.id,reste)},
    // (v302) ouvrir ici un compte en ligne, à l'adresse confirmée : le même qu'avant, sinon celui de cet ordinateur avec la même
    // adresse (il garde ses progrès et passe en ligne), sinon un nouveau (lui seul peut prendre les progrès « sans compte »)
    enligne({uid,mail,nom,prendre,reste}){mail=norme(mail);const L=liste();let c=L.find(x=>x.uid===uid)||L.find(x=>x.mail===mail&&!x.uid);
      if(!c){c={id:[...crypto.getRandomValues(new Uint8Array(6))].map(b=>b.toString(16).padStart(2,"0")).join(""),cree:Date.now()};if(prendre)c.prendre=1;L.push(c)}
      c.uid=uid;c.mail=mail;if(nom&&!c.nom)c.nom=String(nom).trim().slice(0,40);delete c.sel;delete c.tours;delete c.emp;
      ecris(LISTE,L);ouvreS(c.id,!!reste)},
    seulIci:mail=>liste().some(c=>c.mail===norme(mail)&&!c.uid),
    deconnecter(){finS()},
    supprimer(){if(!id)return;ecris(LISTE,liste().filter(c=>c.id!==id));const E=lis(EFF)||[];if(!E.includes(id))E.push(id);ecris(EFF,E);r.call(LS,"nahja#synchro-"+id);finS()}
  };
})();
