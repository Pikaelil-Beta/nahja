const V = "nahja-shell-v315";
const MOTEUR = "moteur-tilawa-2";
const SHELL = ["./", "index.html", "basmala.png", "compte.js", "compte-config.js", "synchro.js", "theme.js", "enluminure.js", "noms.js", "neige.js", "manifest.json", "trace.js", "corriger.js", "patrons.json", "pratique.js", "reciter-juge.js", "reciter.js", "mushaf-pages.json", "hadith.js",
  "img/coran3d/plat.webp", "img/coran3d/dos-face.webp", "img/coran3d/dos.webp", "img/coran3d/dedans.webp"];   // (v283 : les images du Coran 3D, gardées dès l installation)
self.addEventListener("install", (e) => {
  self.skipWaiting();
  e.waitUntil(caches.open(V).then((c) => Promise.all(SHELL.map((f) => c.add(new Request(f, { cache: "no-cache" })).catch(() => {})))));
});
// supprime les anciennes versions, sinon l'ancien site resterait affiché
self.addEventListener("activate", (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => (k.startsWith("nahja-") && k !== V) || (k.startsWith("moteur-tilawa-") && k !== MOTEUR)).map((k) => caches.delete(k))))
    .then(() => self.clients.claim())
));
self.addEventListener("fetch", (e) => {
  const u = new URL(e.request.url);
  // (les corrections — envoi, et « est-ce fait ? » — vont toujours tout droit au serveur, jamais au cache)
  if (u.origin !== location.origin || e.request.method !== "GET" || u.pathname.startsWith("/corrections")) return;
  // (v304) le moteur de récitation (22 Mo : ONNX, le texte de référence ; v305 : oreille.js) : gardé à part, pour ne pas le retélécharger à chaque version du site. S'il change : monter le numéro.
  if (u.pathname.includes("/lib/tilawa/")) {
    e.respondWith(caches.open(MOTEUR).then((c) => c.match(e.request).then((r) => r || fetch(e.request).then((n) => { if (n.ok) c.put(e.request, n.clone()); return n; }))));
    return;
  }
  const keep = (n) => { if (n.ok) { const k = n.clone(); caches.open(V).then((c) => c.put(e.request, k)); } return n; };
  // la page, les scripts, les styles et les données : réseau d'abord (mises à jour visibles tout de suite,
  // même si un ancien service worker traîne encore), cache si hors ligne ; le reste (sons, images) : cache d'abord
  if (e.request.mode === "navigate" || /\.(html|js|css|json)$/.test(u.pathname))
    // (v309 : no-cache = toujours demander au serveur si le fichier a changé ; sinon le navigateur resservait sa copie pendant 10 minutes)
    e.respondWith(fetch(e.request, { cache: "no-cache" }).then(keep).catch(() => caches.match(e.request).then((r) => r || (e.request.mode === "navigate" ? caches.match("index.html") : Response.error()))));
  else
    e.respondWith(caches.match(e.request).then((r) => r || fetch(e.request).then(keep)));
});
