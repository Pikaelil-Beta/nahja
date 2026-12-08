let ST={theme:"green",lang:"fr"};
try{Object.assign(ST,JSON.parse(localStorage.getItem("nahja")||"{}"))}catch(e){}
window.applyTheme?applyTheme(ST):(document.documentElement.dataset.theme=ST.theme);
const L=(fr,en)=>ST.lang==="fr"?fr:en;
const esc=s=>s.replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
const $=i=>document.getElementById(i);
// Échap = bouton retour de la page
addEventListener("keydown",e=>{if(e.key==="Escape"&&$("ret")){e.preventDefault();location.href=$("ret").href}});
const charger=()=>fetch("prophetes.json").then(x=>{if(!x.ok)throw 0;return x.json()});
const fiche=(p,i,balise,attr)=>{const m=/^(.*?)(?: \((.*)\))?$/.exec(p.nom);
  return `<${balise} class="card" ${attr}><span class="dia"><span>${i+1}</span></span><span class="nm"><b>${esc(m[1])}</b><small>${esc(m[2]||"")}</small></span><span class="rt"><span class="ar">${p.ar}</span></span></${balise}>`};
