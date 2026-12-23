/* ----- les comptes en ligne (v302) ----- Firebase (Authentication et Firestore), branché sur compte.js (NJC) : NJC garde les données
   de chaque compte à part sur cet ordinateur ; ici, le mail et le mot de passe, le mail de confirmation, et la copie en ligne.
   Chargé avant le script de index.html : des définitions seulement ($, L, app, EDB… viennent de index.html, au moment de l'appel).
   La bibliothèque (lib/firebase/) ne se charge que sur #compte ou si un compte en ligne est ouvert. Sans compte-config.js rempli : rien.

   En ligne, comptes/{uid}/progres/{id} = {v : le texte (null : supprimé), n : nombre de morceaux, maj : heure du serveur} ; id :
     k:<clé localStorage> (CLES) ; une longue valeur (carnet) est coupée en morceaux k:…, k:…~1, k:…~2
     e:<sourate>:<verset>  un verset écrit (IndexedDB) ; le bilan « nahja-ecrit » n'est pas envoyé, il est refait à partir des versets.
   Ici, « nahja#synchro-<id> » = {last, h : {id : empreinte de la dernière version commune}, nt : notes de cette version, quand}.
   L'empreinte dit qui a changé depuis la dernière fois : cet ordinateur, le compte, ou les deux (alors fusion()).
   « nahja#attente » = {uid, nom, prendre, reste} : une inscription dont l'adresse n'est pas encore confirmée. */
const CPT=(()=>{
  const CLES=["nahja","nahja-notes","nahja-reprendre","nahja-epingles","nahja-mushaf","nahja-ecrit-der","nahja-noms-su","nahja-mots-su","nahja-profil"];
  const ATT="nahja#attente",BASE="nahja#synchro-"+NJC.id(),MORC=250000;
  const cfg=()=>window.NAHJA_FIREBASE||{},actif=()=>!!cfg().apiKey;
  let FB=null,pFB=null,sale=false,vus={},file=Promise.resolve(),attente=false,etat="",gele=false;

  const lisJ=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  const base=()=>lisJ(BASE,{});
  // une empreinte courte d'un texte (cyrb53)
  const emp=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
    a=Math.imul(a^a>>>16,2246822507)^Math.imul(b^b>>>13,3266489909);b=Math.imul(b^b>>>16,2246822507)^Math.imul(a^a>>>13,3266489909);return(4294967296*(2097151&b)+(a>>>0)).toString(36)};
  const he=s=>s===null?"":emp(s);

  /* ---- la bibliothèque et la session ---- */
  const charge=()=>pFB||(pFB=import("./lib/firebase/nahja-firebase.js").then(async m=>{const o=m.ouvre(cfg());await o.auth.authStateReady();return FB={...m,...o}}).catch(e=>{pFB=null;throw e}));
  const qui=()=>FB&&FB.auth.currentUser;
  const enLigne=()=>{const c=NJC.compte();return actif()&&!!(c&&c.uid)};
  // le compte ouvert ici est bien celui de la session en ligne
  const pret=()=>{const u=qui(),c=NJC.compte();return u&&u.emailVerified&&c&&c.uid===u.uid?u:null};

  /* ---- ce que ce navigateur garde ---- */
  async function local(){const M=new Map();
    for(const r of await EDB.tout())M.set("e:"+r.s+":"+r.v,JSON.stringify(r));
    for(const k of CLES){const v=localStorage.getItem(k);if(v!==null)M.set("k:"+k,v)}
    return M}
  // le site garde ses données en mémoire et les réécrit : après un remplacement, plus rien ne s'écrit jusqu'au rechargement
  function recharge(){gele=true;Storage.prototype.setItem=function(){};try{ntBr=null}catch(e){}location.reload()}

  /* ---- la même chose a changé des deux côtés ---- */
  function fusion(id,l,r,B){
    if(l===null)return r;if(r===null)return l;   // supprimé d'un côté, changé de l'autre : on garde
    try{const a=JSON.parse(l),b=JSON.parse(r);
      if(id[0]==="e"){const p=x=>x.n?x.b/x.n:0;return p(b)>p(a)?r:l}   // le verset le plus avancé
      if(/-su$/.test(id)){const u=[...new Set([...b,...a])];return u.length===b.length?r:JSON.stringify(u)}
      if(id==="k:nahja-notes"){
        // toutes les notes des deux côtés ; la plus récente gagne ; une note connue des deux et disparue d'un côté a été supprimée
        const av=new Map((B.nt||[]).map(x=>[x[0],x[1]])),A=new Map(a.l.map(n=>[n.id,n])),R=new Map(b.l.map(n=>[n.id,n])),l2=[];
        for(const i of new Set([...A.keys(),...R.keys()])){const x=A.get(i),y=R.get(i);
          if(x&&y)l2.push((x.m||0)>(y.m||0)?x:y);
          else{const z=x||y;if(!av.has(i)||(z.m||0)>av.get(i))l2.push(z)}}
        l2.sort((x,y)=>y.id-x.id);
        const f=new Map([...(a.f||[]),...(b.f||[])].map(x=>[x.id,x]));
        const o={...b,l:l2,f:[...f.values()]};return JSON.stringify(o)===JSON.stringify(b)?r:JSON.stringify(o)}
    }catch(e){return l}
    return B.h["k:nahja"]===undefined?r:l}   // réglages : à la première connexion ceux du compte, ensuite ceux d'ici

  /* ---- la synchronisation ---- */
  async function lisCompte(uid,last){const c=FB.collection(FB.db,"comptes",uid,"progres");
    const s=await FB.getDocs(last?FB.query(c,FB.where("maj",">",FB.Timestamp.fromMillis(last-12e4))):c),D=new Map(),R=new Map();let max=last||0;
    s.forEach(d=>{const x=d.data();D.set(d.id,x);if(x.maj)max=Math.max(max,x.maj.toMillis())});
    for(const[id,x]of D){if(id.includes("~"))continue;let v=x.v;
      for(let i=1;v!==null&&i<(x.n||1);i++){const m=D.get(id+"~"+i);if(!m)throw new Error("morceau absent");v+=m.v}
      R.set(id,v)}
    return{R,max}}
  async function envoie(uid,P){const maj=FB.serverTimestamp();let b=null,n=0,t=0;
    const met=async(id,x)=>{if(b&&(n>=100||t+(x.v||"").length>2e6)){await b.commit();b=null}
      if(!b){b=FB.writeBatch(FB.db);n=t=0}b.set(FB.doc(FB.db,"comptes",uid,"progres",id),x);n++;t+=(x.v||"").length};
    for(const[id,v]of P){
      if(v===null||v.length<=MORC){await met(id,{v,n:1,maj});continue}
      // les morceaux d'une même valeur partent ensemble, dans un seul envoi
      if(b){await b.commit();b=null}
      const k=Math.ceil(v.length/MORC),g=FB.writeBatch(FB.db);
      for(let i=0;i<k;i++)g.set(FB.doc(FB.db,"comptes",uid,"progres",i?id+"~"+i:id),{v:v.slice(i*MORC,(i+1)*MORC),n:k,maj});
      await g.commit()}
    if(b)await b.commit()}
  const calme=()=>/^(#|#compte)?$/.test(location.hash)&&!ntBr&&!document.getElementById("ntp")&&Date.now()-(+sessionStorage.getItem("nahja#rech")||0)>1e4;   // (pas pendant qu'on écrit : brouillon, ou carnet ouvert à gauche)

  // o.prend : appliquer tout de suite ce qui vient du compte ; o.ferme : seulement envoyer (avant de se déconnecter)
  async function passe(o){const u=pret();if(!u||gele)return;
    let B=base();B={last:B.last||0,h:B.h||{},nt:B.nt||[]};
    // un verset absent d'ici : supprimé par l'utilisateur seulement s'il a aussi quitté le bilan ; sinon il est perdu, on le reprend
    const perdu=(id,M)=>{if(M.has(id)||!B.h[id])return false;if(id[0]==="k")return true;const[,s,v]=id.split(":"),e=lisJ("nahja-ecrit",{});return!!(e[s]&&e[s][v])};
    const M0=await local(),tout=Object.keys(B.h).some(id=>perdu(id,M0));
    const{R,max}=await lisCompte(u.uid,tout?0:B.last);
    sale=false;const M=await local(),P=[],Q=[],N={};
    for(const id of new Set([...M.keys(),...R.keys(),...Object.keys(B.h)])){
      const l=M.has(id)?M.get(id):null,r=R.get(id),b=B.h[id],per=perdu(id,M);
      if(r!==undefined&&l===r){N[id]=he(l);continue}
      const lc=!per&&(b===undefined?l!==null:he(l)!==b),rc=r!==undefined&&(per||he(r)!==b);
      if(per&&!rc){N[id]=undefined;continue}
      if(!lc&&!rc)continue;
      const m=lc&&rc?fusion(id,l,r,B):lc?l:r;
      if(m!==(rc?r:null)||(lc&&!rc))P.push([id,m]);
      if(m!==l)Q.push([id,m]);else N[id]=he(m)}
    if(P.length)await envoie(u.uid,P);
    const prend=Q.length&&!o.ferme&&(o.prend||calme());
    if(gele||pret()!==u)return;
    if(prend){
      const ev=Q.filter(q=>q[0][0]==="e");if(ev.length)await EDB.lot(ev.map(([id,v])=>[id.slice(2),v===null?null:JSON.parse(v)]));
      // (le bilan des versets, d'après ce qui vient d'arriver)
      const E=lisJ("nahja-ecrit",{});for(const[id,v]of ev){const[,s,n]=id.split(":");if(v===null){if(E[s]){delete E[s][n];if(!Object.keys(E[s]).length)delete E[s]}}else{const x=JSON.parse(v);(E[s]||(E[s]={}))[n]=[x.b,x.n]}}
      if(ev.length)localStorage.setItem("nahja-ecrit",JSON.stringify(E));
      for(const[id,v]of Q){if(id[0]==="k"&&v!==null)localStorage.setItem(id.slice(2),v);N[id]=he(v)}}
    for(const id in N)if(N[id]===undefined)delete B.h[id];else B.h[id]=N[id];
    if(N["k:nahja-notes"]!==undefined)B.nt=(lisJ("nahja-notes",{l:[]}).l||[]).map(n=>[n.id,n.m||0]);
    if(!Q.length||prend)B.last=max;
    B.quand=Date.now();localStorage.setItem(BASE,JSON.stringify(B));
    vus=Object.fromEntries(CLES.map(k=>[k,localStorage.getItem(k)]));
    if(prend){sessionStorage.setItem("nahja#rech",Date.now());recharge();return}
    attente=Q.length>0&&!o.ferme;avis()}
  // une passe à la fois (et un onglet à la fois)
  const synchro=(o={})=>{const f=()=>passe(o);
    const p=file.then(()=>navigator.locks?navigator.locks.request("nahja-synchro",f):f());
    file=p.catch(()=>{});
    return p.then(()=>{etat="ok";affiche()},e=>{sale=true;etat="ko";affiche();throw e})};
  const doux=o=>{synchro(o).catch(()=>{})};

  // des progrès arrivés d'un autre appareil pendant qu'on travaille : on propose, sans rien couper
  function avis(){let a=$("synav");if(!attente){if(a)a.remove();return}if(a||$("cpet"))return;
    document.body.insertAdjacentHTML("beforeend",`<div class="synav" id="synav" role="status"><span>${L("Des progrès sont arrivés d’un autre appareil.","Progress has arrived from another device.")}</span><button type="button">${L("Mettre à jour","Update")}</button></div>`);
    $("synav").querySelector("button").onclick=()=>{
      // une note pas encore enregistrée se perdrait au rechargement ; un verset en cours d'écriture passe en brouillon
      if(ntBr){alert(L("Enregistrez d’abord votre note, puis mettez à jour.","Save your note first, then update."));return}
      try{if(brouillon)brouillon()}catch(e){}doux({prend:true})}}

  const change=()=>sale||CLES.some(k=>localStorage.getItem(k)!==vus[k]);
  function demarre(){if(!actif())return;
    setInterval(()=>{if(pret()&&!document.hidden&&change())doux()},15e3);
    let vu=Date.now();
    document.addEventListener("visibilitychange",()=>{if(!pret())return;if(document.hidden){if(change())doux();vu=Date.now()}else if(Date.now()-vu>3e5)doux()});
    addEventListener("online",()=>{if(pret())doux()});
    if(enLigne())charge().then(()=>{if(pret())doux();else{etat="fin";affiche()}}).catch(()=>{etat="ko";affiche()})}

  /* ---- la page #compte ---- */
  const chez=()=>location.hash==="#compte";
  const quand=()=>{const q=base().quand;return q?new Intl.DateTimeFormat(L("fr","en"),{dateStyle:"long",timeStyle:"short"}).format(q):""};
  // l'état de la sauvegarde, sur la carte du compte (cpOuvert, index.html)
  function affiche(){const e=$("cpet");if(!e)return;const q=quand();
    e.textContent=etat==="fin"?L("Reconnectez-vous pour reprendre la sauvegarde en ligne. Vos progrès sont toujours ici.","Sign in again to resume online saving. Your progress is still here.")
      :etat==="ko"?L("La sauvegarde en ligne n’a pas abouti : le site réessaiera. Vos progrès sont gardés ici.","The online save didn’t go through: the site will try again. Your progress is kept here.")
      :q?L("Sauvegardé en ligne : ","Saved online: ")+q:L("Première sauvegarde en ligne…","First online save…")}
  const cadre=h=>{app.innerHTML=`<div class="cpg"><div class="cpw"><div class="cpe" id="cpe" role="alert"><span class="cpei" aria-hidden="true">×</span><span id="cpem"></span></div><div class="cpc" id="cpc">${h}</div></div></div>`};
  const erreur=m=>{const E=$("cpe"),C=$("cpc");if(!E)return;$("cpem").textContent=m;E.classList.remove("on");C.classList.remove("err");E.style.setProperty("--h",`max(2.4rem,${$("cpem").scrollHeight+12}px)`);void E.offsetWidth;E.classList.add("on");C.classList.add("err")};
  const dit=e=>{const c=e&&e.code||"";return({
    "auth/email-already-in-use":L("Cette adresse a déjà un compte.","This address already has an account."),
    "auth/invalid-email":L("Adresse e-mail invalide","Invalid email address"),
    "auth/weak-password":L("Choisissez un mot de passe plus long.","Choose a longer password."),
    "auth/user-disabled":L("Ce compte a été désactivé.","This account has been disabled."),
    "auth/too-many-requests":L("Trop d’essais. Réessayez dans quelques minutes.","Too many attempts. Try again in a few minutes."),
    "auth/network-request-failed":L("Pas de connexion à Internet.","No internet connection."),
    "auth/popup-blocked":L("Le navigateur a bloqué la fenêtre Google.","The browser blocked the Google window."),
    "auth/operation-not-supported-in-this-environment":L("Avec Google, connectez-vous depuis le site dans votre navigateur.","To use Google, sign in from the site in your browser."),
    "auth/operation-not-allowed":L("Ce moyen de connexion n’est pas encore activé.","This sign-in method isn’t enabled yet.")})[c]
    ||(/invalid-credential|wrong-password|user-not-found/.test(c)?L("E-mail ou mot de passe incorrect","Incorrect email or password"):L("Un problème est survenu. Réessayez.","Something went wrong. Please try again."))};

  async function mail(u){FB.auth.languageCode=ST.lang;
    try{await FB.sendEmailVerification(u,/^http/.test(location.protocol)?{url:location.origin+location.pathname+"#compte"}:undefined)}
    catch(e){if(!/continue-uri/.test(e.code||""))throw e;await FB.sendEmailVerification(u)}}
  let sonde=0;
  function pageMail(u,ok){clearInterval(sonde);
    cadre(`<h1 class="cph">${L("Confirmez votre adresse","Confirm your address")}</h1>
      <p class="cptx">${ok===false?L("Votre compte est créé, mais le mail n’a pas pu partir. Demandez-en un autre ci-dessous.","Your account is created, but the email couldn’t be sent. Request another one below."):L(`Un mail a été envoyé à <b>${esc(u.email)}</b>. Ouvrez-le et cliquez sur le lien : cette page continuera toute seule.`,`We sent an email to <b>${esc(u.email)}</b>. Open it and click the link: this page will continue by itself.`)}</p>
      <p class="cptx mu">${L("Rien reçu ? Regardez dans les courriers indésirables.","Nothing yet? Check your spam folder.")}</p>
      <button class="cpgo" type="button" id="cpv">${L("J’ai confirmé","I’ve confirmed")}</button>
      <button class="cpgg" type="button" id="cprv">${L("Renvoyer le mail","Send the email again")}</button>
      <button class="cplk" type="button" id="cpan">${L("Utiliser une autre adresse","Use another address")}</button><p class="cpok" id="cpok" role="status"></p>`);
    const voir=async clic=>{try{await u.reload();if(!FB.auth.currentUser.emailVerified){if(clic)erreur(L("Votre adresse n’est pas encore confirmée.","Your address isn’t confirmed yet."));return}
        clearInterval(sonde);await u.getIdToken(true);ouvre(u)}
      catch(e){if(clic)erreur(dit(e))}};
    sonde=setInterval(()=>{if(!$("cpv"))clearInterval(sonde);else if(!document.hidden)voir()},5e3);
    $("cpv").onclick=()=>voir(true);
    $("cprv").onclick=async e=>{const b=e.currentTarget;b.disabled=true;try{await mail(u);$("cpok").textContent=L("Mail renvoyé.","Email sent again.")}catch(x){erreur(dit(x))}setTimeout(()=>{b.disabled=false},3e4)};
    $("cpan").onclick=async()=>{clearInterval(sonde);localStorage.removeItem(ATT);await FB.signOut(FB.auth);pageCompte()}}

  // l'adresse est confirmée : NJC ouvre le compte de cet ordinateur (nouveau, ou celui d'avant avec la même adresse), et la page se recharge
  function ouvre(u,o){const a=lisJ(ATT,null),x=a&&a.uid===u.uid?a:o||{};
    NJC.enligne({uid:u.uid,mail:u.email,nom:x.nom||u.displayName||"",prendre:x.prendre,reste:x.reste});
    localStorage.removeItem(ATT);cpRecharge(location.hash==="#compte"?"":location.hash)}
  async function entre(reste,f){await charge();await FB.setPersistence(FB.auth,reste?FB.browserLocalPersistence:FB.browserSessionPersistence);return(await f()).user}
  const suite=(u,o)=>{if(u.emailVerified){
      // (« Rester connecté » : le choix de cette connexion passe avant celui de l'inscription)
      const a=lisJ(ATT,null);if(a&&a.uid===u.uid)localStorage.setItem(ATT,JSON.stringify({...a,reste:o.reste}));ouvre(u,o)}
    else{const a=lisJ(ATT,null);localStorage.setItem(ATT,JSON.stringify({...(a&&a.uid===u.uid?a:{uid:u.uid}),reste:o.reste}));if(chez())pageMail(u)}};
  // o : {up, m : e-mail, p : mot de passe, nom, prendre, reste}
  async function envoi(o){
    if(!o.up)return suite(await entre(o.reste,()=>FB.signInWithEmailAndPassword(FB.auth,o.m,o.p)),o);
    const u=await entre(o.reste,()=>FB.createUserWithEmailAndPassword(FB.auth,o.m,o.p));let ok=true;
    localStorage.setItem(ATT,JSON.stringify({uid:u.uid,nom:o.nom,prendre:o.prendre,reste:o.reste}));
    if(o.nom)try{await FB.updateProfile(u,{displayName:o.nom})}catch(e){}
    try{await mail(u)}catch(e){ok=false}
    if(chez())pageMail(u,ok)}
  const google=async o=>suite(await entre(o.reste,()=>FB.signInWithPopup(FB.auth,new FB.GoogleAuthProvider())),o);
  const oubli=async m=>{await charge();FB.auth.languageCode=ST.lang;try{await FB.sendPasswordResetEmail(FB.auth,m)}catch(e){if(!/user-not-found/.test(e.code||""))throw e}};
  // la page #compte, sans compte ouvert : vrai si elle est prise (une adresse attend sa confirmation) ; sinon index.html montre le formulaire
  function page(){if(!actif())return false;
    if(lisJ(ATT,null)&&!FB){cadre(`<p class="cptx mu">${L("Un instant…","One moment…")}</p>`);
      charge().then(()=>{if(!qui())localStorage.removeItem(ATT);if(chez())pageCompte()},()=>{if(chez())cadre(`<p class="cptx">${L("Pas de connexion à Internet : réessayez plus tard.","No internet connection: try again later.")}</p>`)});return true}
    const u=qui();if(u&&lisJ(ATT,null)){u.emailVerified?ouvre(u):pageMail(u);return true}
    // (une session restée ouverte après une déconnexion sans Internet : on la ferme)
    if(!FB)charge().then(()=>{if(qui()&&!lisJ(ATT,null)&&!NJC.id())return FB.signOut(FB.auth)}).catch(()=>{});return false}
  // se déconnecter : envoyer ce qui reste (sinon, ce sera à la prochaine connexion : les progrès restent rangés dans ce compte, ici)
  async function sors(){try{await charge();if(pret())await Promise.race([synchro({ferme:true}),new Promise(ok=>setTimeout(ok,8e3))])}catch(e){}
    try{if(qui())await FB.signOut(FB.auth)}catch(e){}}
  // supprimer le compte en ligne : ses progrès, puis le compte. Firebase demande une connexion de moins de cinq minutes
  async function supprime(){await charge();const u=pret();
    if(!u||Date.now()-Date.parse(u.metadata.lastSignInTime)>24e4)throw new Error("ancien");
    await file;gele=true;
    try{const s=await FB.getDocs(FB.collection(FB.db,"comptes",u.uid,"progres")),D=s.docs;
      for(let i=0;i<D.length;i+=400){const b=FB.writeBatch(FB.db);D.slice(i,i+400).forEach(d=>b.delete(d.ref));await b.commit()}
      await FB.deleteUser(u)}catch(e){gele=false;localStorage.removeItem(BASE);throw e}}

  return{actif,enLigne,demarre,page,envoi,google,oubli,dit,sors,supprime,affiche,synchro:()=>synchro({prend:true}),modif:()=>{sale=true}};
})();
