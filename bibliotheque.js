// bibliotheque.js — la bibliothèque 3D de NAHJĀ (v285), en three.js (lib/three, r170, licence MIT).
// Une pièce le soir : une bibliothèque en bois sous une lampe suspendue, une fenêtre en arc sur la ville, un tapis. Sur le rang du
// haut, les livres de NAHJĀ : cinq Corans (le Coran 3D fait dans Blender : modeles/coran3d.glb), Ṣaḥīḥ al-Bukhārī en 4 tomes et
// Ṣaḥīḥ Muslim en 2. Survol : le livre sort du rang, sa légende s'affiche dessous, reliée par un fil. Clic : il vient devant, se
// tourne, s'ouvre ; la pièce s'assombrit ; ses deux pages (du HTML posé sur les pages 3D par une matrice de perspective) montrent
// le livre, et « Ouvrir » y entre. Façon library.jjangik.kr (voir Notes/Analyse - Interaction Library) ; tout le reste est fait
// en code : bois, plâtre, cuir, dorures, ciel et tapis sont dessinés au canvas.
// index.html → bibliotheque() : monte(el, hote) → { fin, pret } (pret : promesse, rejetée si le modèle ne se charge pas).
import * as THREE from "three";
import { GLTFLoader } from "./lib/three/addons/loaders/GLTFLoader.js";
import { mergeGeometries } from "./lib/three/addons/utils/BufferGeometryUtils.js";

const PI = Math.PI, TAU = PI * 2, V3 = THREE.Vector3, Q4 = THREE.Quaternion;
const borne = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const plage = (a, b, t) => borne((t - a) / (b - a));
const lisse = t => t * t * (3 - 2 * t);
const doux = t => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2;
const suit = (k, dt) => 1 - Math.exp(-k * dt);
const nAr = n => String(n).replace(/\d/g, d => "٠١٢٣٤٥٦٧٨٩"[d]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const ORD = ["", "الأول", "الثاني", "الثالث", "الرابع"];
function hasard(s) { return () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

const CUIR = "#1d1a16", OR = "#c9a24a";
// la pièce, en mètres : le mur du fond en z = 0, la pièce vers +z, le sol en y = 0
const BX = 1.0, BP = .36;                          // la bibliothèque : demi-largeur, profondeur
const R3 = .80;                                    // le rang des livres de NAHJĀ : dessus de sa planche (hauteur libre .305)
const SEP = [.30, .335];                           // la séparation verticale (x)
const DEB = -.80;                                  // x du premier livre de NAHJĀ
const EP = .003;                                   // épaisseur des plats
const FEN = { x: -2.05, bas: .95, res: 1.85, r: .42, prof: .18 };        // la fenêtre en arc
const AMP = new V3(-.32, 1.47, .72);              // l'ampoule de la lampe
// les deux vues : de loin (toute la pièce) et de près (le rang des livres) ; la molette passe de l'une à l'autre
const VUE = { loin: { p: new V3(-.15, 1.30, 6.3), c: new V3(-.15, 1.10, 0) }, pres: { p: new V3(-.40, .99, 1.78), c: new V3(-.40, .945, .12) } };
// le profil du dos du Coran 3D au milieu (mesuré sur le modèle : z → x, en mm), pour y poser le titre doré
const PROFIL = [[-31, 5.44], [-27.1, 8.51], [-23.2, 9.81], [-19.4, 10.41], [-15.5, 10.74], [-11.6, 10.93], [-7.8, 10.98], [-3.9, 11], [0, 11]];

/* ----- toiles (canvas) ----- */
let ANISO = 4;
function toile(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return [c, c.getContext("2d")]; }
function tex(c, couleur = true, rep = false) { const t = new THREE.CanvasTexture(c); if (couleur) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = ANISO; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }
function bruit(x, w, h, k, r) { const d = x.getImageData(0, 0, w, h), p = d.data; for (let i = 0; i < p.length; i += 4) { const n = (r() - .5) * k; p[i] += n; p[i + 1] += n; p[i + 2] += n; } x.putImageData(d, 0, 0); }
function orGrad(x, y0, y1) { const g = x.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, "#f2dc9c"); g.addColorStop(.45, "#cfa94f"); g.addColorStop(1, "#8f6c2d"); return g; }
// une toile de cuir et sa carte métal / rugosité (vert = rugosité, bleu = métal) : or() dessine deux fois, en or et dans la carte
function paire(w, h, fond, rug = .62) {
  const [c, x] = toile(w, h), [m, y] = toile(w, h);
  x.fillStyle = fond; x.fillRect(0, 0, w, h); y.fillStyle = `rgb(0,${Math.round(rug * 255)},0)`; y.fillRect(0, 0, w, h);
  return { c, m, x, y, w, h,
    or(f, y0 = 0, y1 = h) {
      x.save(); x.fillStyle = x.strokeStyle = orGrad(x, y0, y1); x.shadowColor = "rgba(0,0,0,.6)"; x.shadowOffsetY = 1.6; x.shadowBlur = 1.4; f(x); x.restore();
      y.save(); y.fillStyle = y.strokeStyle = "rgb(0,70,255)"; f(y); y.restore(); } };
}
function matPaire(P, plus = {}) { const m = tex(P.m, false); return new THREE.MeshStandardMaterial({ map: tex(P.c), roughnessMap: m, metalnessMap: m, roughness: 1, metalness: 1, ...plus }); }
function fleuron(P, cx, cy, s) {
  P.or(c => { for (let k = 0; k < 4; k++) { const a = k * PI / 2; c.beginPath(); c.ellipse(cx + Math.cos(a) * s * .55, cy + Math.sin(a) * s * .55, s * .5, s * .2, a, 0, TAU); c.fill(); }
    c.beginPath(); c.arc(cx, cy, s * .17, 0, TAU); c.fill(); });
}
function losange(x, X, Y, w, h) { x.beginPath(); x.moveTo(X, Y - h); x.lineTo(X + w, Y); x.lineTo(X, Y + h); x.lineTo(X - w, Y); x.closePath(); x.fill(); }
function etoile8(x, X, Y, R0, k = .72) { x.beginPath(); for (let i = 0; i < 16; i++) { const a = i / 16 * TAU - PI / 2, rr = i % 2 ? R0 * k : R0; x.lineTo(X + Math.cos(a) * rr, Y + Math.sin(a) * rr); } x.closePath(); }
function medaillon(c, cx, cy, rx, ry) {   // une amande à lobes, pointue en haut et en bas
  const n = 22, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * TAU, e = Math.abs(Math.cos(a)) ** 6 * .16; pts.push([cx + Math.sin(a) * rx * (1 - e), cy - Math.cos(a) * ry]); }
  c.beginPath(); c.moveTo(...pts[0]);
  for (let i = 0; i < n; i++) { const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % n], mx = (x0 + x1) / 2, my = (y0 + y1) / 2, dx = mx - cx, dy = my - cy, l = Math.hypot(dx, dy) || 1;
    c.quadraticCurveTo(mx + dx / l * 13, my + dy / l * 13, x1, y1); }
  c.closePath();
}

function texBois(r) {
  const W = 1024, H = 512, [c, x] = toile(W, H);
  x.fillStyle = "#7a5236"; x.fillRect(0, 0, W, H);
  for (let i = 0; i < 12; i++) { const y = r() * H, hh = 30 + r() * 90, a = .06 + r() * .12, col = r() < .55 ? "40,20,8" : "150,105,65";
    for (const dy of [-H, 0, H]) { const g = x.createLinearGradient(0, y + dy - hh, 0, y + dy + hh); g.addColorStop(0, `rgba(${col},0)`); g.addColorStop(.5, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(0, y + dy - hh, W, hh * 2); } }
  for (let i = 0; i < 300; i++) {   // les veines, périodiques en largeur (la texture se répète sans couture)
    const y0 = r() * H, a = .04 + r() * .14, k1 = 1 + (r() * 3 | 0), k2 = 3 + (r() * 5 | 0), p1 = r() * TAU, p2 = r() * TAU, am = 1.5 + r() * 9;
    x.strokeStyle = r() < .72 ? `rgba(30,14,5,${a})` : `rgba(175,125,80,${a * .7})`; x.lineWidth = .5 + r() * 1.6;
    for (const dy of [-H, 0, H]) { if (y0 + dy < -20 || y0 + dy > H + 20) continue; x.beginPath(); for (let X = 0; X <= W; X += 8) { const Y = y0 + dy + Math.sin(X / W * TAU * k1 + p1) * am + Math.sin(X / W * TAU * k2 + p2) * am * .3; X ? x.lineTo(X, Y) : x.moveTo(X, Y); } x.stroke(); }
  }
  for (let i = 0; i < 2200; i++) { x.fillStyle = `rgba(25,10,3,${.12 + r() * .22})`; x.fillRect(r() * W, r() * H, 2 + r() * 7, .9); }
  bruit(x, W, H, 12, r);
  return tex(c, true, true);
}
function texPlatre(r) {
  const W = 1024, [c, x] = toile(W, W);
  x.fillStyle = "#9a8f80"; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 70; i++) { const X = r() * W, Y = r() * W, R0 = 40 + r() * 200, a = .03 + r() * .06, col = r() < .5 ? "60,50,40" : "190,180,165";
    for (const dx of [-W, 0, W]) for (const dy of [-W, 0, W]) { const cx = X + dx, cy = Y + dy; if (cx + R0 < 0 || cx - R0 > W || cy + R0 < 0 || cy - R0 > W) continue;
      const g = x.createRadialGradient(cx, cy, 0, cx, cy, R0); g.addColorStop(0, `rgba(${col},${a})`); g.addColorStop(1, `rgba(${col},0)`); x.fillStyle = g; x.fillRect(cx - R0, cy - R0, R0 * 2, R0 * 2); } }
  bruit(x, W, W, 16, r);
  return tex(c, true, true);
}
function texParquet(r) {
  const W = 1024, [c, x] = toile(W, W), n = 8, lh = W / n;
  for (let i = 0; i < n; i++) {
    let X = -r() * 400;
    while (X < W) { const lw = 300 + r() * 500, v = .8 + r() * .35;
      x.fillStyle = `rgb(${110 * v | 0},${74 * v | 0},${48 * v | 0})`; x.fillRect(X, i * lh, lw, lh);
      for (let k = 0; k < 14; k++) { const y = i * lh + r() * lh; x.strokeStyle = `rgba(40,20,8,${.05 + r() * .12})`; x.lineWidth = .6 + r(); x.beginPath(); x.moveTo(X, y); for (let s = 0; s <= lw; s += 16) x.lineTo(X + s, y + Math.sin(s * .01 + k) * 2.5); x.stroke(); }
      x.fillStyle = "rgba(15,8,4,.8)"; x.fillRect(X + lw - 1.5, i * lh, 1.5, lh);
      X += lw; }
    x.fillStyle = "rgba(15,8,4,.85)"; x.fillRect(0, i * lh, W, 2);
  }
  bruit(x, W, W, 10, r);
  return tex(c, true, true);
}
function texTapis(r) {
  const W = 640, H = 960, [c, x] = toile(W, H);
  x.fillStyle = "#1a2238"; x.fillRect(0, 0, W, H); x.fillStyle = "#4a1416"; x.fillRect(70, 70, W - 140, H - 140);
  const bord = (m, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.strokeRect(m, m, W - 2 * m, H - 2 * m); };
  bord(14, "#b88a3e", 3); bord(62, "#b88a3e", 3); bord(76, "#c9a24a", 1.5);
  x.fillStyle = "#8c2a22";
  for (let X = 44; X < W - 30; X += 40) for (const Y of [38, H - 38]) losange(x, X, Y, 12, 16);
  for (let Y = 84; Y < H - 70; Y += 40) for (const X of [38, W - 38]) losange(x, X, Y, 12, 16);
  x.save(); x.translate(W / 2, H / 2);
  x.fillStyle = "#1a2238"; etoile8(x, 0, 0, 160); x.fill(); x.fillStyle = "#b88a3e"; etoile8(x, 0, 0, 118); x.fill();
  x.fillStyle = "#4a1416"; etoile8(x, 0, 0, 98); x.fill(); x.fillStyle = "#c9a24a"; x.beginPath(); x.arc(0, 0, 24, 0, TAU); x.fill();
  x.restore();
  x.fillStyle = "rgba(201,162,74,.45)";
  for (let i = 0; i < 60; i++) { const X = 110 + r() * (W - 220), Y = 110 + r() * (H - 220); if (Math.hypot(X - W / 2, Y - H / 2) < 200) continue; losange(x, X, Y, 6, 9); }
  bruit(x, W, H, 24, r);
  return tex(c);
}
function texCiel(r, h) {
  const W = 1024, H = 1024, [c, x] = toile(W, H);
  const T = h >= 20 || h < 5 ? 0 : h < 7 ? 1 : h < 17 ? 2 : 3;   // nuit, aube, jour, soir
  const CI = [["#03060f", "#0a1430", "#16244a", "#2a3a66"], ["#1b2346", "#5a4a78", "#c77d6e", "#f2b48a"], ["#3f6fa8", "#6f9ccc", "#a9c8e2", "#dbe7ee"], ["#1d2348", "#6b3f6a", "#d0645a", "#f6a35f"]][T];
  const g = x.createLinearGradient(0, 0, 0, H * .82); CI.forEach((k, i) => g.addColorStop(i / 3, k)); x.fillStyle = g; x.fillRect(0, 0, W, H);
  if (T !== 2) for (let i = 0; i < (T ? 60 : 320); i++) { x.fillStyle = `rgba(255,248,230,${(.25 + r() * .75) * (T ? .4 : 1)})`; x.beginPath(); x.arc(r() * W, r() * H * .65, .4 + r() * 1.3, 0, TAU); x.fill(); }
  if (T !== 2) {   // le croissant
    const [m, y] = toile(200, 200); y.fillStyle = "#fff6dc"; y.beginPath(); y.arc(100, 100, 44, 0, TAU); y.fill();
    y.globalCompositeOperation = "destination-out"; y.beginPath(); y.arc(122, 88, 40, 0, TAU); y.fill();
    const X = 610, Y = 250, gl = x.createRadialGradient(X, Y, 20, X, Y, 190); gl.addColorStop(0, "rgba(255,240,205,.22)"); gl.addColorStop(1, "rgba(255,240,205,0)");
    x.fillStyle = gl; x.fillRect(X - 190, Y - 190, 380, 380); x.drawImage(m, X - 100, Y - 100); }
  // au loin, la ville : collines, coupoles, minarets ; quelques fenêtres allumées
  const V = ["#0b1226", "#3a2a46", "#5b6f84", "#2a2036"][T], V2 = ["#070b18", "#241a2e", "#3f5163", "#18121f"][T];
  x.fillStyle = V; x.beginPath(); x.moveTo(0, H); for (let X = 0; X <= W; X += 32) x.lineTo(X, H * .74 + Math.sin(X * .006) * 22 + Math.sin(X * .017) * 9); x.lineTo(W, H); x.fill();
  let X = -20;
  while (X < W) { const w = 40 + r() * 90, hb = 50 + r() * 70, yb = H * .83 - hb; x.fillStyle = V2; x.fillRect(X, yb, w, H - yb);
    if (r() < .35) { x.beginPath(); x.arc(X + w / 2, yb, w * .38, PI, 0); x.fill(); x.fillRect(X + w / 2 - 1.5, yb - w * .38 - 14, 3, 14); }
    if (r() < .2) { const mx = X + w * r(), mh = 120 + r() * 110; x.fillRect(mx - 6, yb - mh, 12, mh); x.fillRect(mx - 9, yb - mh * .72, 18, 5); x.beginPath(); x.moveTo(mx - 7, yb - mh); x.lineTo(mx, yb - mh - 26); x.lineTo(mx + 7, yb - mh); x.fill(); }
    if (T !== 2) for (let k = 0; k < 3; k++) if (r() < .5) { x.fillStyle = `rgba(255,${190 + r() * 40 | 0},120,${.5 + r() * .4})`; x.fillRect(X + 6 + r() * (w - 14), yb + 10 + r() * (hb - 20), 3, 4); }
    X += w + r() * 12; }
  return [tex(c), T];
}
function texCalli() {
  const W = 512, H = 640, [c, x] = toile(W, H);
  x.fillStyle = "#14281f"; x.fillRect(0, 0, W, H);
  x.strokeStyle = OR; x.lineWidth = 3; x.strokeRect(28, 28, W - 56, H - 56); x.lineWidth = 1; x.strokeRect(40, 40, W - 80, H - 80);
  x.fillStyle = orGrad(x, 170, 470); x.textAlign = "center"; x.textBaseline = "middle"; x.font = `200px "Amiri Quran"`; x.fillText("ٱقْرَأْ", W / 2, H / 2 + 6);
  return tex(c);
}
function texHalo() { const [c, x] = toile(128, 128), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, "rgba(255,236,205,1)"); g.addColorStop(.18, "rgba(255,212,150,.5)"); g.addColorStop(.5, "rgba(255,180,110,.12)"); g.addColorStop(1, "rgba(255,170,100,0)"); x.fillStyle = g; x.fillRect(0, 0, 128, 128); return tex(c); }
function texGrain(r) {   // le grain du cuir (carte de relief)
  const W = 512, [c, x] = toile(W, W); x.fillStyle = "#808080"; x.fillRect(0, 0, W, W);
  for (let i = 0; i < 7000; i++) { const s = .7 + r() * 2.4; x.fillStyle = r() < .5 ? `rgba(0,0,0,${.06 + r() * .12})` : `rgba(255,255,255,${.05 + r() * .1})`; x.beginPath(); x.ellipse(r() * W, r() * W, s, s * (.4 + r() * .6), r() * PI, 0, TAU); x.fill(); }
  bruit(x, W, W, 26, r); return tex(c, false, true);
}
function texTranche(r, tourne) {   // la tranche : les feuillets serrés
  const W = 128, [c, x] = toile(W, W); x.fillStyle = "#efe4c8"; x.fillRect(0, 0, W, W);
  for (let X = 0; X < W; X += 1 + (r() < .3)) { x.fillStyle = `rgba(110,85,50,${.06 + r() * .16})`; x.fillRect(X, 0, .7, W); }
  const t = tex(c); if (tourne) { t.center.set(.5, .5); t.rotation = PI / 2; } return t;
}
// les dos des livres de décor : une planche de 7 motifs (colonnes de 256 px ; en bas de chacune, du cuir uni pour les plats), et la tranche
const COULEURS = ["#4b1d1b", "#1e3a2d", "#1c2742", "#3d2a1d", "#2b2522", "#5b3a20", "#3b1f30"];
function texAtlas(r) {
  const W = 2048, H = 1024, P = paire(W, H, "#000");
  const motifs = [
    x0 => P.or(c => { for (const [y, e] of [[70, 6], [82, 3], [836, 3], [846, 6]]) c.fillRect(x0 + 16, y, 224, e); }),
    x0 => { P.or(c => [150, 300, 450, 600, 750].forEach(y => { c.fillRect(x0 + 14, y - 9, 228, 4); c.fillRect(x0 + 14, y + 5, 228, 4); })); [75, 225, 525, 675, 835].forEach(y => fleuron(P, x0 + 128, y, 22)); },
    x0 => { P.x.fillStyle = "rgba(0,0,0,.35)"; P.x.fillRect(x0 + 30, 190, 196, 170); P.or(c => { c.lineWidth = 4; c.strokeRect(x0 + 34, 194, 188, 162); [[240, 120], [275, 96], [310, 110]].forEach(([y, w]) => c.fillRect(x0 + 128 - w / 2, y, w, 7)); }); },
    x0 => { P.x.fillStyle = "rgba(0,0,0,.3)"; P.x.fillRect(x0, 0, 256, 110); P.x.fillRect(x0, 800, 256, 120); P.or(c => { c.fillRect(x0 + 10, 108, 236, 3); c.fillRect(x0 + 10, 798, 236, 3); }); },
    x0 => P.or(c => { c.fillRect(x0 + 20, 40, 216, 3); c.fillRect(x0 + 20, 880, 216, 3); }),
    x0 => { const ys = [100, 260, 420, 580, 740, 860]; P.or(c => { c.lineWidth = 3; for (let i = 0; i < ys.length - 1; i++) c.strokeRect(x0 + 22, ys[i] + 8, 212, ys[i + 1] - ys[i] - 16); }); [180, 340, 500, 660, 800].forEach(y => fleuron(P, x0 + 128, y, 26)); },
    x0 => P.or(c => { c.fillRect(x0 + 20, 60, 216, 4); c.fillRect(x0 + 20, 860, 216, 4); for (let y = 300; y < 620; y += 42) c.fillRect(x0 + 118, y, 20, 30); }),
  ];
  COULEURS.forEach((col, k) => { P.x.fillStyle = col; P.x.fillRect(k * 256, 0, 256, H); });
  bruit(P.x, W, H, 14, r);
  motifs.forEach((f, k) => f(k * 256));
  P.x.fillStyle = "#e9dec2"; P.x.fillRect(1792, 0, 256, H);
  for (let X = 1792; X < 2048; X += 2) { P.x.fillStyle = `rgba(110,85,50,${.06 + r() * .14})`; P.x.fillRect(X, 0, .8, H); }
  P.y.fillStyle = "rgb(0,230,0)"; P.y.fillRect(1792, 0, 256, H);
  return P;
}
// le dos d'un tome de hadiths : cuir, filets dorés autour des nerfs, le titre (2e caisson), le numéro du tome (4e), des fleurons
const NERFS = [.13, .31, .49, .67, .85];   // (fractions de la hauteur, depuis la tête)
function texDosHadith(x, r) {
  const W = 192, H = 768, P = paire(W, H, CUIR), B = NERFS.map(f => f * H);
  bruit(P.x, W, H, 16, r);
  P.or(c => { for (const y of B) { c.fillRect(8, y - 15, W - 16, 2); c.fillRect(8, y + 13, W - 16, 2); } c.fillRect(8, 16, W - 16, 3); c.fillRect(8, 22, W - 16, 1.2); c.fillRect(8, H - 19, W - 16, 3); c.fillRect(8, H - 24, W - 16, 1.2); });
  const y2 = (B[0] + B[1]) / 2, y4 = (B[2] + B[3]) / 2;
  P.or(c => { c.textAlign = "center"; c.textBaseline = "middle"; c.font = `40px "Amiri Quran"`; c.fillText("صحيح", W / 2, y2 - 22); c.font = `46px "Amiri Quran"`; c.fillText(x.k === "hb" ? "البخاري" : "مسلم", W / 2, y2 + 26); }, y2 - 50, y2 + 50);
  P.or(c => { c.lineWidth = 2.5; c.beginPath(); c.arc(W / 2, y4, 34, 0, TAU); c.stroke(); c.textAlign = "center"; c.textBaseline = "middle"; c.font = `50px "Amiri Quran"`; c.fillText(nAr(x.tome), W / 2, y4 + 6); }, y4 - 36, y4 + 36);
  for (const [a, b] of [[24, B[0]], [B[1], B[2]], [B[3], B[4]], [B[4], H - 24]]) fleuron(P, W / 2, (a + b) / 2, 15);
  return P;
}
function texPlatHadith(x, r) {   // le plat d'un tome : double filet, fleurons aux coins, médaillon et titre
  const W = 600, H = 880, P = paire(W, H, CUIR);
  bruit(P.x, W, H, 14, r);
  P.or(c => { c.lineWidth = 5; c.strokeRect(26, 26, W - 52, H - 52); c.lineWidth = 2; c.strokeRect(42, 42, W - 84, H - 84); });
  for (const [X, Y] of [[42, 42], [W - 42, 42], [42, H - 42], [W - 42, H - 42]]) fleuron(P, X, Y, 24);
  P.or(c => { c.lineWidth = 3.5; medaillon(c, W / 2, H / 2, 170, 260); c.stroke(); c.lineWidth = 1.5; medaillon(c, W / 2, H / 2, 150, 236); c.stroke(); });
  P.or(c => { c.textAlign = "center"; c.textBaseline = "middle"; c.font = `66px "Amiri Quran"`; c.fillText("صحيح", W / 2, H / 2 - 70); c.font = `80px "Amiri Quran"`; c.fillText(x.k === "hb" ? "البخاري" : "مسلم", W / 2, H / 2 + 30);
    c.font = `34px "Amiri Quran"`; c.fillText("الجزء " + ORD[x.tome], W / 2, H / 2 + 140); }, H / 2 - 120, H / 2 + 170);
  return P;
}
// le titre doré posé sur le dos d'un Coran (entre ses nerfs) : en long au milieu, une étoile en haut, un mot en bas
function texTitreCoran(x) {
  const W = 128, H = 1024, [c, g] = toile(W, H), K = H / .236, Y = y => (.118 - y) * K;   // y : hauteur sur le dos (m)
  const [t1, t2] = x.k === "moi" ? ["مصحفي", "بخطّ يدي"] : x.k === "trace" ? ["القرآن الكريم", "للتتبّع"] : ["القرآن الكريم", { medine: "حفص", warsh: "ورش", ancien: "كوفي" }[x.t] || ""];
  g.fillStyle = orGrad(g, 0, H); g.strokeStyle = g.fillStyle;
  for (const y of [Y(.0645), Y(-.0645)]) g.fillRect(14, y - 1, W - 28, 2.2);
  for (const y of [Y(.0755), Y(-.0755)]) g.fillRect(14, y - 1, W - 28, 1.4);
  g.save(); g.translate(W / 2, Y(0)); g.rotate(-PI / 2); g.fillStyle = orGrad(g, -38, 38); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${x.k === "moi" ? 70 : 62}px "Amiri Quran"`; g.fillText(t1, 0, 6); g.restore();
  g.fillStyle = orGrad(g, Y(.1), Y(.09)); etoile8(g, W / 2, Y(.095), 22, .62); g.fill(); g.fillStyle = "rgba(0,0,0,1)"; g.globalCompositeOperation = "destination-out"; etoile8(g, W / 2, Y(.095), 12, .62); g.fill(); g.globalCompositeOperation = "source-over";
  g.fillStyle = orGrad(g, Y(-.085), Y(-.105)); g.textAlign = "center"; g.textBaseline = "middle"; g.font = `${t2.length > 5 ? 26 : 34}px "Amiri Quran"`; g.fillText(t2, W / 2, Y(-.095));
  return tex(c);
}

/* ----- formes ----- */
// une boîte aux arêtes arrondies (rayon r ; s segments par arrondi)
function boite(w, h, d, r = 0, s = 2) {
  if (!r) return new THREE.BoxGeometry(w, h, d);
  const n = s * 2 + 1, g = new THREE.BoxGeometry(1, 1, 1, n, n, n), p = g.attributes.position, nn = g.attributes.normal;
  const demi = .5 / n, B = new V3(w / 2 - r, h / 2 - r, d / 2 - r), v = new V3(), q = new V3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); q.copy(v);
    q.x -= Math.sign(q.x) * demi; q.y -= Math.sign(q.y) * demi; q.z -= Math.sign(q.z) * demi; q.normalize();
    p.setXYZ(i, B.x * Math.sign(v.x) + q.x * r, B.y * Math.sign(v.y) + q.y * r, B.z * Math.sign(v.z) + q.z * r); nn.setXYZ(i, q.x, q.y, q.z);
  }
  return g;
}
// coordonnées de texture du bois prises sur la forme : le fil suit l'axe « long » ; .9 m × .45 m par répétition
function uvBois(g, long, dx = 0, dy = 0) {
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv, L = { x: 0, y: 1, z: 2 }[long];
  for (let i = 0; i < p.count; i++) {
    const P = [p.getX(i), p.getY(i), p.getZ(i)], N = [Math.abs(n.getX(i)), Math.abs(n.getY(i)), Math.abs(n.getZ(i))];
    const f = N[0] >= N[1] && N[0] >= N[2] ? 0 : N[1] >= N[2] ? 1 : 2, A = [0, 1, 2].filter(k => k !== f);
    const [a, b] = A.includes(L) ? [L, A.find(k => k !== L)] : A;
    uv.setXY(i, (P[a] + dx) / .9, (P[b] + dy) / .45);
  }
  return g;
}
// le dos rond d'un tome : une demi-ellipse de z = +t/2 (côté plat avant) à -t/2, bombée jusqu'à x = b ; u le long du dos rond
function geoDos(t, h, b, n = 18) {
  const pos = [], nor = [], uv = [], idx = [], A = b + .003, Bz = t / 2, L = [0];
  const P = i => { const a = PI * i / n; return [-.003 + A * Math.sin(a), Bz * Math.cos(a), Bz * Math.sin(a), A * Math.cos(a)]; };
  for (let i = 1; i <= n; i++) { const p0 = P(i - 1), p1 = P(i); L.push(L[i - 1] + Math.hypot(p1[0] - p0[0], p1[1] - p0[1])); }
  for (let i = 0; i <= n; i++) { const [x, z, nx, nz] = P(i), l = Math.hypot(nx, nz);
    for (const [y, v] of [[-h / 2, 0], [h / 2, 1]]) { pos.push(x, y, z); nor.push(nx / l, 0, nz / l); uv.push(L[i] / L[n], v); } }
  for (let i = 0; i < n; i++) { const a = i * 2, b2 = a + 2; idx.push(a, b2, b2 + 1, a, b2 + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  return g;
}
function geoBoutDos(t, b, haut, n = 18) {   // la tête (ou la queue) du dos rond : une demi-ellipse plate
  const s = new THREE.Shape(); s.moveTo(-.003, t / 2);
  for (let i = 1; i <= n; i++) { const a = PI * i / n; s.lineTo(-.003 + (b + .003) * Math.sin(a), t / 2 * Math.cos(a)); }
  const g = new THREE.ShapeGeometry(s); g.rotateX(haut ? -PI / 2 : PI / 2); return g;   // (x, y) de la forme → (x, z)
}
function geoNerfs(t, h, b) {   // les nerfs du dos rond : de petits tubes sur l'ellipse
  const gs = NERFS.map(f => { const y = h / 2 - f * h, pts = [];
    for (let i = 0; i <= 16; i++) { const a = PI * i / 16; pts.push(new V3(-.0025 + (b + .0028) * Math.sin(a), y, (t / 2 + .0004) * Math.cos(a))); }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, .0019, 6, false); });
  return mergeGeometries(gs);
}
// le titre doré du Coran : un ruban qui suit le dos du modèle (profil mesuré), de z = -17 à +17 mm, sur toute la hauteur
function geoTitre() {
  const prof = z => { const a = Math.abs(z * 1000); for (let i = PROFIL.length - 1; i > 0; i--) { const [z0, x0] = PROFIL[i - 1], [z1, x1] = PROFIL[i]; if (-a >= z0 && -a <= z1) return (x0 + (x1 - x0) * ((-a - z0) / (z1 - z0))) / 1000; } return .011; };
  const g = new THREE.PlaneGeometry(.034, .236, 12, 1), p = g.attributes.position, n = g.attributes.normal;
  for (let i = 0; i < p.count; i++) { const u = p.getX(i), y = p.getY(i), z = -u;   // (u vers la droite de la toile → z vers l'arrière)
    p.setXYZ(i, prof(z) + .0003, y, z); n.setXYZ(i, 1, 0, 0); }
  g.computeVertexNormals(); return g;
}
// un livre de décor (épaisseur t en x, hauteur h en y, profondeur d en z ; dos vers +z), ses UV dans la planche des motifs
function geoDeco(t, h, d, k) {
  const g = boite(t, h, d, Math.min(.0016, t * .12), 1), uv = g.attributes.uv, ix = g.index;
  const R = { dos: [k / 8 + .003, (k + 1) / 8 - .003, .1016, .998], uni: [k / 8 + .01, (k + 1) / 8 - .01, .015, .08], tr: [7 / 8 + .01, 1 - .01, .12, .98] };
  for (const gr of g.groups) {
    const [u0, u1, v0, v1] = gr.materialIndex === 4 ? R.dos : gr.materialIndex === 2 || gr.materialIndex === 3 ? R.tr : R.uni, vus = new Set();
    for (let i = gr.start; i < gr.start + gr.count; i++) vus.add(ix.getX(i));
    for (const j of vus) uv.setXY(j, u0 + uv.getX(j) * (u1 - u0), v0 + uv.getY(j) * (v1 - v0));
  }
  g.clearGroups(); return g;
}
// HTML posé sur un quadrilatère de l'écran : la matrice de perspective qui envoie le rectangle W × H sur les coins q (haut-gauche,
// haut-droite, bas-droite, bas-gauche), en matrix3d (calcul classique du carré vers un quadrilatère)
function matrice(W, H, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q, sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  let a, b, c = x0, d, e, f = y0, g = 0, h = 0;
  if (Math.abs(sx) < 1e-9 && Math.abs(sy) < 1e-9) { a = x1 - x0; b = x2 - x1; d = y1 - y0; e = y2 - y1; }
  else { const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2, den = dx1 * dy2 - dx2 * dy1;
    g = (sx * dy2 - dx2 * sy) / den; h = (dx1 * sy - sx * dy1) / den;
    a = x1 - x0 + g * x1; b = x3 - x0 + h * x3; d = y1 - y0 + g * y1; e = y3 - y0 + h * y3; }
  return `matrix3d(${[a / W, d / W, 0, g / W, b / H, e / H, 0, h / H, 0, 0, 1, 0, c, f, 0, 1].map(v => +v.toFixed(8)).join(",")})`;
}
async function polices() {
  if (!document.fonts) return;
  const att = ms => new Promise(r => setTimeout(r, ms));
  await Promise.race([Promise.all(['60px "Amiri Quran"'].map(f => document.fonts.load(f, "القرآن الكريم صحيح البخاري مسلم ٱقْرَأْ").catch(() => {}))), att(2500)]);
}

/* ----- la bibliothèque ----- */
export function monte(el, hote) {
  const t0Mont = performance.now(), L = hote.L, reduit = matchMedia("(prefers-reduced-motion:reduce)").matches;
  const cv = document.createElement("canvas"); cv.className = "b3c";
  let R; try { R = new THREE.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: "high-performance" }); } catch (e) { throw new Error("webgl"); }
  if (!R.getContext()) throw new Error("webgl");
  el.classList.add("b3");
  el.innerHTML = `<div class="b3v"></div><div class="b3v2"></div><div class="b3gr"></div>
<svg class="b3fil" aria-hidden="true"><line/></svg>
<div class="b3leg" aria-hidden="true"><b></b><span></span></div>
<div class="b3ouv livre b3l" aria-hidden="true"><div class="pp b3pd"></div><div class="pp b3pg"></div></div>
<div class="b3inf"><p class="b3k"></p><h2></h2><p class="b3s"></p><button class="b3go" type="button"></button><small>${esc(L("← → : un autre livre · Échap : fermer", "← → : another book · Esc: close"))}</small></div>
<button class="ib b3x" type="button" aria-label="${esc(L("Fermer le livre", "Close the book"))}" title="${esc(L("Fermer", "Close"))}"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
<h1 class="b3tit"><span>${esc(L("La bibliothèque", "The library"))}</span><span class="ar" lang="ar">ٱلْمَكْتَبَة</span></h1>
<p class="b3aide">${esc(L("Survolez un livre · cliquez pour l’ouvrir · molette : reculer, ou remonter", "Hover a book · click to open it · wheel: step back, or go back up"))}</p>
<ul class="b3liste" aria-label="${esc(L("Les livres", "The books"))}">${hote.livres.map((x, i) => `<li><button type="button" data-i="${i}">${esc(x.b + " — " + x.n)}</button></li>`).join("")}</ul>
<div class="b3rid"></div>${hote.conseil || `<p class="b3chg">${esc(L("La lampe s’allume…", "The lamp is coming on…"))}</p>`}`;   // (v289 : un conseil du Coran, donné par la page)
  el.prepend(cv);
  const $ = s => el.querySelector(s), fil = $(".b3fil line"), leg = $(".b3leg"), ouv = $(".b3ouv"), pD = $(".b3pd"), pG = $(".b3pg"), inf = $(".b3inf"), go = $(".b3go");

  R.setPixelRatio(Math.min(devicePixelRatio || 1, 1.5));
  R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap;
  R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1;
  ANISO = Math.min(8, R.capabilities.getMaxAnisotropy());
  const S = new THREE.Scene(); S.background = new THREE.Color("#0b0908");
  const C = new THREE.PerspectiveCamera(27, 1, .05, 40), CR = new THREE.PerspectiveCamera(27, 1, .05, 40);   // (CR : la caméra au repos, sans parallaxe)
  const r = hasard(20260617);
  let fini = false;

  // l'environnement (reflets de l'or et du cuir) : une pièce sombre, la lampe chaude au-dessus, la fenêtre froide à gauche
  { const E = new THREE.Scene(), mb = (col, k) => new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(k), side: THREE.DoubleSide });
    E.add(new THREE.Mesh(new THREE.SphereGeometry(6, 24, 12), new THREE.MeshBasicMaterial({ color: "#120d0a", side: THREE.BackSide })));
    const l = new THREE.Mesh(new THREE.CircleGeometry(.8, 32), mb("#ffd39a", 8)); l.position.set(-.3, 4.2, 1.6); l.lookAt(0, 1, 0); E.add(l);
    const f = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.2), mb("#7f95c8", 1.1)); f.position.set(-5, 1.8, -1); f.lookAt(0, 1, 0); E.add(f);
    const pm = new THREE.PMREMGenerator(R); S.environment = pm.fromScene(E, .03).texture; pm.dispose();
    E.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); }

  /* les lumières */
  const spot = new THREE.SpotLight("#ffd6a0", 0, 0, .92, .85, 2);
  spot.position.copy(AMP).y -= .015; spot.target.position.set(-.30, .84, .18);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -.0004; spot.shadow.normalBias = .012;
  spot.shadow.camera.near = .12; spot.shadow.camera.far = 4.5; spot.shadow.autoUpdate = false; spot.shadow.needsUpdate = true;
  S.add(spot, spot.target);
  const lueur = new THREE.PointLight("#ffc98a", 0, 1.4, 2); lueur.position.copy(AMP).y += .05; S.add(lueur);
  const hemi = new THREE.HemisphereLight("#33405e", "#1d140c", 0); S.add(hemi);
  const rebond = new THREE.PointLight("#ff9f5a", 0, 4, 2); rebond.position.set(-.3, .3, 1.3); S.add(rebond);
  const lect = new THREE.PointLight("#fff0da", 0, 2.4, 2); S.add(lect);
  const [ciel, moment] = texCiel(r, new Date().getHours());
  const lune = new THREE.DirectionalLight(["#8fa8e0", "#ffc9a0", "#fff1dc", "#ffb27a"][moment], 0);
  { const dir = new V3(.35, -.8, .5).normalize(), cib = new V3(-1.35, 0, 1.0); lune.target.position.copy(cib); lune.position.copy(cib).addScaledVector(dir, -5);
    lune.castShadow = true; lune.shadow.mapSize.set(1024, 1024); const sc = lune.shadow.camera; sc.left = -1.8; sc.right = 1.8; sc.top = 1.8; sc.bottom = -1.8; sc.near = .5; sc.far = 9;
    lune.shadow.bias = -.0006; lune.shadow.autoUpdate = false; lune.shadow.needsUpdate = true; S.add(lune, lune.target); }
  const LUNE = [.9, .8, 1.6, 1.0][moment];

  /* les matières */
  const tBois = texBois(r), tPlatre = texPlatre(r), tGrain = texGrain(r);
  const bois = new THREE.MeshStandardMaterial({ map: tBois, color: "#a98466", roughness: .58, metalness: 0 });
  const boisFond = new THREE.MeshStandardMaterial({ map: tBois, color: "#5d4636", roughness: .7 });
  const papier = new THREE.MeshStandardMaterial({ color: "#efe5cc", roughness: .9 });
  const trA = new THREE.MeshStandardMaterial({ map: texTranche(r), roughness: .85 }), trB = new THREE.MeshStandardMaterial({ map: texTranche(r, true), roughness: .85 });
  const BLOC = [papier, trA, trB, trB, papier, papier];
  const cuirH = new THREE.MeshStandardMaterial({ color: CUIR, roughness: .6, bumpMap: tGrain, bumpScale: 1.4 });

  /* la pièce : le mur (plâtre en haut, soubassement plus sombre, une cimaise), la fenêtre, le sol, le tapis */
  const ombre = (m, porte = true, recoit = true) => { m.castShadow = porte; m.receiveShadow = recoit; return m; };
  { const sh = new THREE.Shape(); sh.moveTo(-4.6, .9); sh.lineTo(4.6, .9); sh.lineTo(4.6, 3.3); sh.lineTo(-4.6, 3.3); sh.closePath();
    const tr = new THREE.Path(), x0 = FEN.x - FEN.r, x1 = FEN.x + FEN.r; tr.moveTo(x0, FEN.bas); tr.lineTo(x1, FEN.bas); tr.lineTo(x1, FEN.res); tr.absarc(FEN.x, FEN.res, FEN.r, 0, PI, false); tr.lineTo(x0, FEN.bas); sh.holes.push(tr);
    const g = new THREE.ShapeGeometry(sh, 24), uv = g.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / 1.6, uv.getY(i) / 1.6);
    const mur = new THREE.MeshStandardMaterial({ map: tPlatre, color: "#6a5c4e", roughness: .95 });
    S.add(ombre(new THREE.Mesh(g, mur)));
    const gb = new THREE.PlaneGeometry(9.2, .9); gb.translate(0, .45, 0); const ub = gb.attributes.uv; for (let i = 0; i < ub.count; i++) ub.setXY(i, ub.getX(i) * 9.2 / 1.6, ub.getY(i) * .9 / 1.6);
    S.add(ombre(new THREE.Mesh(gb, new THREE.MeshStandardMaterial({ map: tPlatre, color: "#3a302a", roughness: .9 }))));
    const cim = uvBois(boite(9.2, .04, .03, .006), "x"); cim.translate(0, .9, .015); const plin = uvBois(boite(9.2, .11, .02, .004), "x", .3); plin.translate(0, .055, .01);
    S.add(ombre(new THREE.Mesh(mergeGeometries([cim, plin]), boisFond)));
    // l'embrasure : le tour de l'arc, sur l'épaisseur du mur
    const pts = []; for (let i = 0; i <= 6; i++) pts.push([x1, FEN.bas + (FEN.res - FEN.bas) * i / 6, -1, 0]);
    for (let i = 1; i <= 24; i++) { const a = PI * i / 24; pts.push([FEN.x + Math.cos(a) * FEN.r, FEN.res + Math.sin(a) * FEN.r, -Math.cos(a), -Math.sin(a)]); }
    for (let i = 1; i <= 6; i++) pts.push([x0, FEN.res - (FEN.res - FEN.bas) * i / 6, 1, 0]);
    const pos = [], nor = [], uvs = [], idx = []; let l = 0;
    pts.forEach(([x, y, nx, ny], i) => { if (i) l += Math.hypot(x - pts[i - 1][0], y - pts[i - 1][1]); for (const z of [0, -FEN.prof]) { pos.push(x, y, z); nor.push(nx, ny, 0); uvs.push(l / 1.6, -z / 1.6); } });
    for (let i = 0; i < pts.length - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
    const ge = new THREE.BufferGeometry(); ge.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3)); ge.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3)); ge.setAttribute("uv", new THREE.Float32BufferAttribute(uvs, 2)); ge.setIndex(idx);
    S.add(ombre(new THREE.Mesh(ge, new THREE.MeshStandardMaterial({ map: tPlatre, color: "#5a4d41", roughness: .95, side: THREE.DoubleSide }))));
    // le châssis (bois sombre), ses petits bois en soleil, l'appui
    const fo = new THREE.Shape(); fo.moveTo(x0, FEN.bas); fo.lineTo(x1, FEN.bas); fo.lineTo(x1, FEN.res); fo.absarc(FEN.x, FEN.res, FEN.r, 0, PI, false); fo.closePath();
    const e = .045, fi = new THREE.Path(); fi.moveTo(x0 + e, FEN.bas + e); fi.lineTo(x1 - e, FEN.bas + e); fi.lineTo(x1 - e, FEN.res); fi.absarc(FEN.x, FEN.res, FEN.r - e, 0, PI, false); fi.closePath(); fo.holes.push(fi);
    const gc = new THREE.ExtrudeGeometry(fo, { depth: .035, bevelEnabled: false, curveSegments: 32 }); gc.translate(0, 0, -.13);
    const barres = [uvBois(boite(.026, FEN.res + FEN.r - FEN.bas - .06, .026, .004), "y"), uvBois(boite(2 * FEN.r - .06, .026, .026, .004), "x")];
    barres[0].translate(FEN.x, (FEN.bas + FEN.res + FEN.r) / 2, -.11); barres[1].translate(FEN.x, FEN.res, -.11);
    for (const a of [PI / 4, PI / 2 * 1.5]) { const gb2 = uvBois(boite(FEN.r - .05, .02, .02, .003), "x"); gb2.translate((FEN.r - .05) / 2, 0, 0); gb2.rotateZ(a); gb2.translate(FEN.x, FEN.res, -.11); barres.push(gb2); }
    const cad = new THREE.Mesh(gc, new THREE.MeshStandardMaterial({ color: "#2a1d14", roughness: .6 })); S.add(ombre(cad));
    S.add(ombre(new THREE.Mesh(mergeGeometries(barres), boisFond)));
    const ap = uvBois(boite(2 * FEN.r + .14, .035, .26, .006), "x"); ap.translate(FEN.x, FEN.bas - .0175, -.06); S.add(ombre(new THREE.Mesh(ap, bois)));
    // le ciel, derrière le mur
    const cp = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 2.8), new THREE.MeshBasicMaterial({ map: ciel })); cp.position.set(FEN.x + .15, 1.75, -1.1); S.add(cp);
    // le sol (parquet) et le tapis
    const tP = texParquet(r); tP.repeat.set(9.2 / 1.4, 8 / 1.4);
    const sol = new THREE.Mesh(new THREE.PlaneGeometry(9.2, 8), new THREE.MeshStandardMaterial({ map: tP, color: "#7d6250", roughness: .62 })); sol.rotation.x = -PI / 2; sol.position.set(0, 0, 4); S.add(ombre(sol, false));
    const tap = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.25), new THREE.MeshStandardMaterial({ map: texTapis(r), roughness: .95, color: "#cfc6bb" })); tap.rotation.x = -PI / 2; tap.position.set(-.25, .003, 1.85); S.add(ombre(tap, false));
  }

  /* la bibliothèque : côtés, dessus et corniche, socle, planches (rangs à .11, .455 et .80), séparation, fond */
  const PL = [];   // les planches, pour poser les livres : [x0, x1, y]
  { const g = [], add = (geo, x, y, z) => { geo.translate(x, y, z); g.push(geo); }, o = () => r() * 3;
    add(uvBois(boite(.04, 1.105, BP, .004), "y", o(), o()), -BX + .02, .5525, BP / 2); add(uvBois(boite(.04, 1.105, BP, .004), "y", o(), o()), BX - .02, .5525, BP / 2);
    add(uvBois(boite(2 * BX + .04, .035, BP + .025, .005), "x", o()), 0, 1.1225, (BP + .025) / 2);
    add(uvBois(boite(2 * BX + .08, .025, BP + .05, .006), "x", o()), 0, 1.1525, (BP + .05) / 2);
    add(uvBois(boite(2 * BX - .08, .03, BP - .01, .003), "x", o()), 0, .095, (BP - .01) / 2);
    add(uvBois(boite(2 * BX - .08, .08, .022, .003), "x", o()), 0, .04, BP - .035);
    for (const y of [.4425, .7875]) { add(uvBois(boite(SEP[0] + BX - .04, .025, BP - .015, .003), "x", o()), (SEP[0] - BX + .04) / 2, y, (BP - .015) / 2 + .0075);
      add(uvBois(boite(BX - .04 - SEP[1], .025, BP - .015, .003), "x", o()), (SEP[1] + BX - .04) / 2, y, (BP - .015) / 2 + .0075); }
    add(uvBois(boite(SEP[1] - SEP[0], .995, BP - .015, .003), "y", o()), (SEP[0] + SEP[1]) / 2, .6075, (BP - .015) / 2 + .0075);
    S.add(ombre(new THREE.Mesh(mergeGeometries(g), bois)));
    const fond = uvBois(boite(2 * BX - .08, .995, .012), "y", o()); fond.translate(0, .6075, .006); S.add(ombre(new THREE.Mesh(fond, boisFond), false));
    for (const y of [.11, .455, R3]) { PL.push([-BX + .04, SEP[0], y]); PL.push([SEP[1], BX - .04, y]); } }

  /* la lampe : le fil, l'abat-jour en laiton (une cloche), l'ampoule, son halo ; et sa tirette */
  const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: texHalo(), color: "#ffd9a8", transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0 }));
  const ampoule = new THREE.Mesh(new THREE.SphereGeometry(.024, 20, 12), new THREE.MeshBasicMaterial({ color: "#1a1712" }));
  const tirette = new THREE.Group();
  { const yA = AMP.y + .175, pr = [[.0, .03], [.014, .02], [.018, 0], [.035, -.014], [.065, -.04], [.098, -.078], [.126, -.122], [.142, -.158], [.148, -.172], [.145, -.177]].map(([x, y]) => new THREE.Vector2(x, y));
    const laiton = new THREE.MeshStandardMaterial({ color: "#b58f52", metalness: 1, roughness: .32, side: THREE.DoubleSide });
    const cloche = new THREE.Mesh(new THREE.LatheGeometry(pr, 48), laiton); cloche.position.set(AMP.x, yA, AMP.z); S.add(cloche);
    const dedans = new THREE.Mesh(new THREE.LatheGeometry(pr.map(v => new THREE.Vector2(v.x * .985, v.y - .002)), 48), new THREE.MeshStandardMaterial({ color: "#3a2c1c", emissive: "#ffcf8f", emissiveIntensity: 0, side: THREE.BackSide, roughness: .8 }));
    dedans.position.copy(cloche.position); S.add(dedans); S.userData.dedans = dedans.material;
    const filG = new THREE.Mesh(new THREE.CylinderGeometry(.0025, .0025, 3.2 - yA, 6), new THREE.MeshStandardMaterial({ color: "#1b1714", roughness: .7 })); filG.position.set(AMP.x, yA + (3.2 - yA) / 2 + .03, AMP.z); S.add(filG);
    const douille = new THREE.Mesh(new THREE.CylinderGeometry(.016, .018, .04, 16), laiton); douille.position.set(AMP.x, AMP.y + .035, AMP.z); S.add(douille);
    ampoule.position.copy(AMP); S.add(ampoule); halo.position.copy(AMP); halo.scale.set(.42, .42, 1); S.add(halo);
    const c = new THREE.Mesh(new THREE.CylinderGeometry(.0009, .0009, .26, 4), new THREE.MeshStandardMaterial({ color: "#d9cfbd", roughness: .9 })); c.position.y = -.13;
    const perle = new THREE.Mesh(new THREE.SphereGeometry(.0075, 14, 10), laiton); perle.position.y = -.265;
    const gland = new THREE.Mesh(new THREE.ConeGeometry(.007, .03, 10), new THREE.MeshStandardMaterial({ color: "#7a1f1c", roughness: .9 })); gland.position.y = -.29;
    tirette.add(c, perle, gland); tirette.position.set(AMP.x + .12, AMP.y + .005, AMP.z + .03); S.add(tirette);
    [cloche, dedans, douille, ampoule, filG].forEach(m => { m.castShadow = false; m.receiveShadow = false; }); }

  /* la poussière dans la lumière */
  const poussiere = (() => {
    const n = 420, p = new Float32Array(n * 3), s = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) { p.set([-.95 + r() * 1.4, .72 + r() * .7, .2 + r() * 1.1], i * 3); s.set([r(), r(), r(), r()], i * 4); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.BufferAttribute(p, 3)); g.setAttribute("graine", new THREE.BufferAttribute(s, 4));
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      uniforms: { uT: { value: 0 }, uA: { value: 0 }, uTaille: { value: 1 }, uL: { value: AMP.clone() }, uD: { value: new V3().subVectors(spot.target.position, spot.position).normalize() } },
      vertexShader: `attribute vec4 graine; uniform float uT, uTaille; uniform vec3 uL, uD; varying float vA;
        void main(){ vec3 p = position; p.y = .72 + mod(p.y - .72 + uT * (.006 + .012 * graine.x), .7);
          p.x += sin(uT * .21 + graine.y * 6.283) * .035; p.z += cos(uT * .17 + graine.z * 6.283) * .035;
          vec4 mv = modelViewMatrix * vec4(p, 1.); gl_Position = projectionMatrix * mv;
          gl_PointSize = uTaille * (.5 + 1.3 * graine.w) / -mv.z;
          float c = dot(normalize(p - uL), uD);
          vA = smoothstep(.62, .92, c) * (.3 + .7 * graine.y) * smoothstep(.72, .78, p.y) * (1. - smoothstep(1.36, 1.42, p.y)); }`,
      fragmentShader: `uniform float uA; varying float vA;
        void main(){ float d = length(gl_PointCoord - .5) * 2.; float a = 1. - smoothstep(0., 1., d); gl_FragColor = vec4(1., .86, .64, 1.) * a * a * vA * uA; }` });
    const o = new THREE.Points(g, m); o.frustumCulled = false; S.add(o); return m; })();

  /* le décor : livres de décor (une seule forme, tous ensemble), un cadre « ٱقْرَأْ », une boîte, un vase et un brûle-encens sur le dessus */
  function decor(fins) {
    const g = [], m4 = new THREE.Matrix4(), q = new Q4(), e = new THREE.Euler();
    const met = (t, h, d, k, x, y, z, rz = 0, ry = 0) => { const geo = geoDeco(t, h, d, k); e.set(0, ry, rz); q.setFromEuler(e); m4.compose(new V3(x, y, z), q, new V3(1, 1, 1)); geo.applyMatrix4(m4); g.push(geo); };
    // une rangée de livres debout (et parfois une pile couchée), de x0 à x1, sur la planche y ; hauteur libre hm
    const rangee = (x0, x1, y, hm, pile = .16) => {
      let x = x0 + .004;
      while (x < x1 - .02) {
        if (r() < pile && x1 - x > .3) {   // une pile couchée
          const n = 2 + (r() * 3 | 0), w = .19 + r() * .07; let yy = y;
          for (let i = 0; i < n && yy < y + hm - .06; i++) { const t = .022 + r() * .03, d = .15 + r() * .06, k = r() * 7 | 0; met(t, w - r() * .03, d, k, x + w / 2, yy + t / 2, BP - .02 - d / 2, PI / 2, (r() - .5) * .08); yy += t; }
          x += w + .012; continue; }
        const t = .02 + r() * .036, h = Math.min(hm - .012, hm * (.62 + r() * .33)), d = .14 + r() * .09, k = r() * 7 | 0;
        if (x + t > x1 - .004) break;
        met(t, h, d, k, x + t / 2, y + h / 2 + .0004, BP - .022 - d / 2, (r() - .5) * .012, (r() - .5) * .02); x += t + .0015 + (r() < .1 ? .02 + r() * .04 : 0);
      }
    };
    rangee(PL[0][0], PL[0][1], .11, .32, .2); rangee(PL[1][0], .54, .11, .32, 0); rangee(.865, PL[1][1], .11, .32, 0);
    rangee(PL[2][0], PL[2][1], .455, .32); rangee(PL[3][0] + .02, PL[3][1], .455, .32, .3);
    rangee(-BX + .04, DEB - .006, R3, .305, 0);                 // à gauche des livres de NAHJĀ
    rangee(fins + .008, fins + .10, R3, .305, 0);               // à droite, quelques volumes
    { let yy = R3; const x = fins + .24; for (const [t, w, k] of [[.045, .25, 2], [.03, .23, 0], [.038, .24, 5], [.026, .21, 1]]) { met(t, w, .19, k, x, yy + t / 2, BP - .12, PI / 2, (r() - .5) * .1); yy += t; } }   // une pile couchée
    const mat = matPaire(texAtlas(r)); mat.bumpMap = tGrain; mat.bumpScale = .8;
    S.add(ombre(new THREE.Mesh(mergeGeometries(g), mat)));
    // le cadre « ٱقْرَأْ », posé contre le fond, dans le rang des livres (à droite)
    const cad = new THREE.Group(), cb = uvBois(boite(.25, .31, .02, .004), "y", 1.3); cad.add(ombre(new THREE.Mesh(cb, boisFond)));
    const tc = new THREE.Mesh(new THREE.PlaneGeometry(.21, .27), new THREE.MeshStandardMaterial({ map: texCalli(), roughness: .55, metalness: .25 })); tc.position.z = .0102; cad.add(ombre(tc, false));
    cad.position.set(.62, R3 + .153, .065); cad.rotation.x = -.13; S.add(cad);
    // une boîte en bois, en bas à droite
    const bx = uvBois(boite(.3, .16, .24, .008), "x", 2.1); bx.translate(.70, .11 + .08, BP - .16); const cv2 = uvBois(boite(.31, .025, .25, .008), "x", 2.6); cv2.translate(.70, .11 + .16 + .012, BP - .16);
    S.add(ombre(new THREE.Mesh(mergeGeometries([bx, cv2]), new THREE.MeshStandardMaterial({ map: tBois, color: "#7b5a43", roughness: .5 }))));
    // sur le dessus : un vase (et ses branches sèches), un brûle-encens en laiton
    const vase = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.05, 0], [.066, .04], [.07, .09], [.055, .15], [.028, .2], [.026, .235], [.034, .25]].map(([a, b]) => new THREE.Vector2(a, b)), 40),
      new THREE.MeshStandardMaterial({ color: "#2f4a52", roughness: .35, metalness: .1 })); vase.position.set(-.72, 1.165, .17); S.add(ombre(vase));
    for (let i = 0; i < 5; i++) { const h = .32 + r() * .22, b = new THREE.Mesh(new THREE.CylinderGeometry(.0012, .002, h, 4), new THREE.MeshStandardMaterial({ color: "#5a4632", roughness: .9 }));
      b.position.set(-.72 + (r() - .5) * .02, 1.165 + .22 + h / 2, .17 + (r() - .5) * .02); b.rotation.set((r() - .5) * .5, 0, (r() - .5) * .6); S.add(ombre(b)); }
    const enc = new THREE.Mesh(new THREE.LatheGeometry([[0, 0], [.045, 0], [.05, .012], [.028, .03], [.02, .045], [.062, .07], [.066, .095], [.06, .1], [.03, .135], [.008, .17], [.012, .18], [0, .185]].map(([a, b]) => new THREE.Vector2(a, b)), 40),
      new THREE.MeshStandardMaterial({ color: "#b0894c", metalness: 1, roughness: .38 })); enc.position.set(.55, 1.165, .2); S.add(ombre(enc));
  }

  /* les livres de NAHJĀ */
  const LIVRES = [], CIBLES = [], formes = {};
  function corpsLivre(T, H, cuir) {   // repère du Coran 3D : dos en x ≈ 0, tranche en x = -.160, plat avant vers +z, tête vers +y
    const k = T + "|" + H, zP = T / 2 - EP / 2, zI = T / 2 - EP, hB = H - .005, zF = zI - .0024;
    const F = formes[k] || (formes[k] = { pl: boite(.156, H, EP, .0011, 1), bloc: new THREE.BoxGeometry(.154, hB, zF + zI - .0003), fe: new THREE.BoxGeometry(.154, hB, .002) });
    const corps = new THREE.Group(), charn = new THREE.Group();
    const ar = ombre(new THREE.Mesh(F.pl, cuir)); ar.position.set(-.082, 0, -zP); corps.add(ar);
    const av = ombre(new THREE.Mesh(F.pl, cuir)); av.position.set(-.078, 0, 0); charn.add(av);
    charn.position.set(-.004, 0, zP); corps.add(charn);
    const bloc = ombre(new THREE.Mesh(F.bloc, BLOC)); bloc.position.set(-.08, 0, (zF - zI + .0003) / 2); corps.add(bloc);
    const fe = ombre(new THREE.Mesh(F.fe, BLOC)); fe.position.set(-.076, 0, zF + .0012 - zP); charn.add(fe);
    const yh = hB / 2 - .002, zg = zF + .0001, zd = zF + .0001 - zP;
    return { corps, charn, zP,
      pageG: [[-.155, yh, zg], [-.006, yh, zg], [-.006, -yh, zg], [-.155, -yh, zg]].map(p => new V3(...p)),
      pageD: [[-.002, yh, zd], [-.151, yh, zd], [-.151, -yh, zd], [-.002, -yh, zd]].map(p => new V3(...p)) };
  }
  function livreCoran(x, G) {
    const T = .058, H = .236, b = corpsLivre(T, H, G.noir);
    const dos = ombre(new THREE.Mesh(G.dos.geometry, G.noir)); b.corps.add(dos);
    const pa = ombre(new THREE.Mesh(G.platAr.geometry, G.or)); b.corps.add(pa);
    const pv = ombre(new THREE.Mesh(G.platAv.geometry, G.or)); pv.position.set(.004, 0, -b.zP); b.charn.add(pv);
    const ti = new THREE.Mesh(G.geoTitre, new THREE.MeshStandardMaterial({ map: texTitreCoran(x), transparent: true, alphaTest: .04, metalness: .9, roughness: .3, emissive: "#ffffff", emissiveIntensity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 }));
    ti.material.emissiveMap = ti.material.map; ti.receiveShadow = true; b.corps.add(ti);
    return Object.assign(b, { T: .0616, H, apex: .0118, dosM: [dos, ti] });
  }
  function livreHadith(x) {
    const T = .05, H = .226, bb = .007, b = corpsLivre(T, H, cuirH);
    const PD = texDosHadith(x, r), dos = ombre(new THREE.Mesh(geoDos(T + .001, H + .001, bb), matPaire(PD, { bumpMap: tGrain, bumpScale: 1.2 }))); b.corps.add(dos);
    const dosM = [dos, ombre(new THREE.Mesh(geoNerfs(T + .001, H, bb), cuirH))]; b.corps.add(dosM[1]);
    for (const h of [1, -1]) { const g = geoBoutDos(T + .001, bb, h > 0); g.translate(0, h * (H + .001) / 2, 0); const m = ombre(new THREE.Mesh(g, cuirH)); dosM.push(m); b.corps.add(m); }
    b.dosM = dosM;
    const PP = texPlatHadith(x, r), pv = ombre(new THREE.Mesh(new THREE.PlaneGeometry(.15, .22), matPaire(PP, { bumpMap: tGrain, bumpScale: 1 })), false); pv.position.set(-.077, 0, EP / 2 + .0002); b.charn.add(pv);
    return Object.assign(b, { T: .051, H, apex: bb + .0019 });
  }
  function rangeLivres(G) {
    let xs = DEB; G.geoTitre = geoTitre();
    hote.livres.forEach((x, i) => {
      const b = x.q ? livreCoran(x, G) : livreHadith(x), g = new THREE.Group(); g.add(b.corps);
      const cx = xs + b.T / 2; xs += b.T + .0022;
      const cib = new THREE.Mesh(new THREE.BoxGeometry(.18, b.H + .006, b.T + .004), new THREE.MeshBasicMaterial()); cib.position.set(-.07, 0, 0); cib.visible = false; cib.userData.i = i; g.add(cib); CIBLES.push(cib);
      const p = new V3(cx, R3 + b.H / 2 + .0006, .335 - b.apex), lean = (r() - .5) * .014, yaw = (r() - .5) * .02;
      Object.assign(b, { i, x, g, p, lean, yaw, o: 0, oV: 0, pen: 0, penV: 0, cote: 0, coteV: 0, haut: new V3(b.apex, b.H * .46, 0), bas: new V3(b.apex, -b.H * .46, 0) });
      g.position.copy(p); g.quaternion.setFromEuler(new THREE.Euler(0, -PI / 2 + yaw, lean, "ZXY")); S.add(g); LIVRES.push(b);
    });
    return xs;
  }

  /* la caméra : de loin → de près (molette), parallaxe à la souris */
  let vue = 1, vueC = 1, touche = false;   // (v287 : on arrive tout près des livres ; la molette recule)
  const par = { x: 0, y: 0, cx: 0, cy: 0 }, camP = new V3(), camC = new V3(), tmp = new V3(), tmp2 = new V3();
  function majCamera(dt, tl) {
    vue += (vueC - vue) * suit(reduit ? 99 : 2.6, dt);
    const e = doux(borne(vue)), k = C.aspect < 1.45 ? 1.45 / C.aspect : 1;
    tmp.copy(VUE.pres.p).sub(VUE.pres.c).multiplyScalar(k).add(VUE.pres.c);
    camP.lerpVectors(VUE.loin.p, tmp, e); camC.lerpVectors(VUE.loin.c, VUE.pres.c, e);
    if (reduit) par.x = par.y = 0; else { par.x += (par.cx - par.x) * suit(3.5, dt); par.y += (par.cy - par.y) * suit(3.5, dt); }
    const a = 1 - lisse(tl);
    C.position.set(camP.x + par.x * .07 * a, camP.y + par.y * .035 * a, camP.z); C.lookAt(camC.x + par.x * .015 * a, camC.y + par.y * .01 * a, camC.z);
    C.updateMatrixWorld(); CR.position.copy(camP); CR.lookAt(camC); CR.updateMatrixWorld();
    return Math.abs(vueC - vue) > .0005 || Math.abs(par.cx - par.x) > .001 || Math.abs(par.cy - par.y) > .001;
  }

  /* survol, ouverture */
  let survol = -1, clavier = false, ouvert = -1, suivant = -1, tl = 0, tlC = 0, ombreN = 2, tIntro = -1, lampe = reduit ? 1 : 0, pageOK = false;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(9, 9), sourisPx = [-1e4, -1e4];
  let vw = 1, vh = 1;
  const proj = v => { tmp2.copy(v).project(C); return [(tmp2.x + 1) / 2 * vw, (1 - tmp2.y) / 2 * vh]; };
  function choisit() {
    if (ndc.x > 2) return -1;
    ray.setFromCamera(ndc, C); const h = ray.intersectObjects(CIBLES, false)[0]; if (h) return h.object.userData.i;
    let best = -1, bd = 18 * 18; const [px, py] = sourisPx;
    for (const b of LIVRES) { b.g.updateMatrixWorld(); const [ax, ay] = proj(tmp.copy(b.haut).applyMatrix4(b.g.matrixWorld)), [bx, by] = proj(tmp.copy(b.bas).applyMatrix4(b.g.matrixWorld));
      const dx = bx - ax, dy = by - ay, t = borne(((px - ax) * dx + (py - ay) * dy) / (dx * dx + dy * dy || 1)), ex = ax + dx * t - px, ey = ay + dy * t - py, d2 = ex * ex + ey * ey;
      if (d2 < bd) { bd = d2; best = b.i; } }
    return best;
  }
  const ressort = (b, k, cible, dt) => { const n = Math.max(1, Math.ceil(dt / (1 / 120))), h = dt / n;
    for (let i = 0; i < n; i++) { b[k + "V"] += (190 * (cible - b[k]) - 22 * b[k + "V"]) * h; b[k] += b[k + "V"] * h; }
    return Math.abs(cible - b[k]) > .0008 || Math.abs(b[k + "V"]) > .002; };
  const qa = new Q4(), qb = new Q4(), qL = new Q4(), eu = new THREE.Euler(), pOut = new V3(), pL = new V3();
  // (v298) livre ouvert, le dos passe sous le pli (sinon son bord, à la hauteur du livre fermé, dépassait entre les pages) : il
  // s'aplatit depuis son bord arrière, qui ne bouge pas ; nervures, coiffes et titre avec lui
  // (v299) la couverture roule autour du pli, pas autour d'une charnière fixe : le bord de la page de droite, au pli, reste sur celui
  // de la page de gauche (sinon, ouverte, la page de droite était ~8 mm plus haut, et le flanc de sa pile faisait un mur au milieu)
  function charnPose(b) { const th = b.charn.rotation.y, p = b.pageD[0], gx = b.pageG[1].x, gz = b.pageG[0].z, c = Math.cos(th), s = Math.sin(th);
    b.charn.position.set(gx - (p.x * c + p.z * s), 0, gz - (-p.x * s + p.z * c)); }
  function dosOuvre(b, c) { if (!b.dosM) return; const T = 2 * b.zP + EP, s = 1 - (1 - (b.pageG[0].z - .0012 + T / 2) / T) * c;
    if (b.dosS === s) return; b.dosS = s; for (const m of b.dosM) { m.scale.z = s; m.position.z = -T / 2 * (1 - s); } }
  function majLivres(dt) {
    let bouge = false; const sv = ouvert >= 0 ? -1 : survol;
    for (const b of LIVRES) {
      const d = sv >= 0 && b.i !== sv ? b.i - sv : 0;
      if (ressort(b, "o", b.i === sv || b.i === ouvert ? 1 : 0, dt)) bouge = true;
      if (ressort(b, "pen", d ? Math.sign(d) * -.022 / Math.abs(d) ** 1.3 : 0, dt)) bouge = true;
      if (ressort(b, "cote", d ? Math.sign(d) * .0035 / Math.abs(d) ** 1.2 : 0, dt)) bouge = true;
      // sur l'étagère : sorti de o × 7,5 cm, un peu soulevé et basculé vers soi ; les voisins s'écartent et penchent
      eu.set(b.o * .07, -PI / 2 + b.yaw, b.lean + b.pen, "ZXY"); qa.setFromEuler(eu);
      pOut.set(b.p.x + b.cote, b.p.y + b.o * .004, b.p.z + b.o * .075);
      if (b.i === ouvert && tl > 0) {
        // l'ouverture : il sort du rang (a), vole devant la caméra en se tournant (v), s'ouvre (c)
        const a = lisse(plage(0, .3, tl)), v = doux(plage(.16, .74, tl)), c = doux(plage(.55, 1, tl));
        pOut.z += a * .2; pOut.y += a * .02; eu.set(b.o * .07 + a * .12, -PI / 2 + b.yaw, b.lean, "ZXY"); qa.setFromEuler(eu);
        const tanV = Math.tan(C.fov * PI / 360), dist = Math.max(.37 / (2 * tanV * C.aspect * .74), .25 / (2 * tanV * .6));
        pL.set(0, .022, -dist).applyQuaternion(CR.quaternion).add(CR.position);
        qL.copy(CR.quaternion).multiply(qb.setFromAxisAngle(tmp.set(1, 0, 0), -.3));
        b.g.position.lerpVectors(pOut, pL, v); b.g.position.y += Math.sin(PI * v) * .05;
        b.g.quaternion.slerpQuaternions(qa, qL, v);
        b.charn.rotation.y = c * 2.86; charnPose(b); dosOuvre(b, c);
        bouge = true;
      } else { b.g.position.copy(pOut); b.g.quaternion.copy(qa); b.charn.rotation.y = 0; charnPose(b); dosOuvre(b, 0); }
    }
    return bouge;
  }
  function prepare(i) {
    const x = LIVRES[i].x; pageOK = false; pD.innerHTML = pG.innerHTML = ""; ouv.classList.remove("on");
    tFeu = 0; feuPret = false; departs = []; nDep = 0; pool = []; txt0 = txt1 = sigTxt = ""; videCache(); FEU.visible = PG.visible = PD.visible = false; PG.removeFromParent(); ouv.classList.toggle("cache", !reduit);   // (v290 : pages HTML cachées dès l'ouverture)
    inf.querySelector(".b3k").textContent = x.b; inf.querySelector("h2").textContent = x.n; inf.querySelector(".b3s").textContent = x.s || "";
    go.textContent = x.k === "lire" ? L("Lire ce mushaf", "Read this mushaf") : x.k === "trace" ? L("Retracer les lettres", "Trace the letters") : x.k === "moi" ? L("Ouvrir mon mushaf", "Open my mushaf") : L("Ouvrir le recueil", "Open the collection");
    Promise.resolve().then(() => hote.pages(x, pD, pG)).catch(() => {});
    const jt = ++jeton;   // (v290 : la suite du livre, pour les feuilles)
    Promise.resolve().then(() => hote.feuillets && hote.feuillets(x)).then(p => { if (jt === jeton && p && p.length) { pool = p; CACHE.forEach((c, k) => { if (k >= 2) c.ok = false; }); } }).catch(() => {});
  }
  function ouvre(i) {
    if (!LIVRES[i]) return;
    if (ouvert === i) { tlC = 1; reveille(); return; }
    if (ouvert >= 0) { suivant = i; tlC = 0; }
    else { ouvert = i; suivant = -1; tlC = 1; prepare(i); }
    el.classList.add("ouv"); inf.classList.add("on"); reveille();
  }
  function ferme() { if (ouvert < 0) return; suivant = -1; tlC = 0; el.classList.remove("ouv"); inf.classList.remove("on"); reveille(); }
  const entre = () => { if (ouvert >= 0) hote.va(LIVRES[ouvert].x); };
  go.onclick = entre; pD.onclick = pG.onclick = entre;
  $(".b3x").onclick = ferme;
  el.querySelectorAll(".b3liste button").forEach(b => { const i = +b.dataset.i;
    b.addEventListener("focus", () => { if (ouvert < 0) { survol = i; clavier = true; reveille(); } });
    b.addEventListener("blur", () => { if (clavier && survol === i) { survol = -1; reveille(); } });
    b.onclick = () => ouvre(i); });

  /* (v287) les feuilles qui tournent, comme les pages du mushaf (la « feuille souple » de index.html) : une feuille quitte la page
     de gauche et se pose à droite ; le pli part devant, le bout traîne (NS bandes, en arc). (v288) Le livre ouvert reste en 3D,
     ses pages tournent tant qu'il est ouvert. (v291) Papier, bordure, texte et rythme de la page des mushafs (livreVie) : rafale de
     NRAF feuilles de RDUR s, puis une lente (2,6 à 4 s), la suivante 0,7 à 3,5 s après.
     (v292) Les deux pages sont des surfaces bombées (PG, PD : `bombe`) : elles plongent dans le pli, et c'est la lumière, sur ce
     relief, qui fait l'ombre du creux (pas une texture). Les feuilles partent du fond du pli et épousent le bombé, à plat comme
     posées ; leur bout se tord un peu (le coin du haut part avant). Chaque page est peinte une fois (CACHE : sa texture, et la
     même en miroir pour le verso), d'avance, une par image pendant l'ouverture : la rafale ne peint plus rien (plus d'à-coups).
     Page i : 0 et 1 = les pages HTML, puis hote.feuillets (la suite du livre) ; la feuille j montre la page 2j+1 au recto, 2j+2 au
     verso. Les pages HTML restent là, invisibles (.b3ouv.cache), pour le clic et les lecteurs d'écran. Mouvement réduit : les pages HTML. */
  const NF = 6, NRAF = 5, NS = 28, NR = 3, RDUR = .42, RPAS = .07, AOUV = 2.86, PW = 512, PH = 780;
  const HG = .008, HD = .0068, SG = .011;   // le bombé des pages : sa hauteur à gauche, à droite ; la longueur du creux, au pli
  const bombe = (s, h) => h * (1 - Math.exp(-s / SG)) * (1 - .28 * (s / .15) ** 2);   // (s : la distance au pli)
  // l'occlusion du creux : près du pli, les deux pages se font face et reçoivent moins de lumière (calculée sur le relief, par sommet)
  const occ = s => 1 - .5 * Math.exp(-s / .012);
  let departs = [], nDep = 0, posee = -1, sigTxt = "", tSig = 0, txt0 = "", txt1 = "", pool = [], famP = "serif", jeton = 0, fond = null;
  const fPLe = u => (1 - Math.cos(PI * u)) / 2, fRac = u => Math.sqrt(fPLe(u)), fBout = u => fPLe(u) ** 2;
  let tFeu = 0, feuPret = false;
  const CACHE = new Map();   // clé de page → { g, t, tM, ok }
  const cle = i => i < 2 ? i : pool.length ? 2 + (i - 2) % pool.length : i % 2;
  const page = k => k === 0 ? txt0 : k === 1 ? txt1 : pool[k - 2] || "";
  const VIDE = tex(toile(4, 4)[0]), grain = tGrain.clone(); grain.repeat.set(5, 7.5);
  const matPg = cote => new THREE.MeshStandardMaterial({ map: VIDE, emissive: "#ffffff", emissiveMap: VIDE, emissiveIntensity: .22, roughness: .9, bumpMap: grain, bumpScale: .35, vertexColors: true, side: cote });
  const tranche = new THREE.MeshStandardMaterial({ color: "#e6dabd", roughness: .92, side: THREE.DoubleSide });
  function peinsFond() {
    const [c, g] = toile(PW, PH);
    if (!(hote.peintFond && hote.peintFond(g, PW, PH))) { g.fillStyle = "#f1e7cf"; g.fillRect(0, 0, PW, PH); g.strokeStyle = "#a8823a"; g.lineWidth = 2; g.strokeRect(28, 28, PW - 56, PH - 56); }
    const gr = g.createRadialGradient(PW / 2, PH / 2, PH * .32, PW / 2, PH / 2, PH * .64); gr.addColorStop(0, "rgba(110,80,35,0)"); gr.addColorStop(1, "rgba(110,80,35,.1)"); g.fillStyle = gr; g.fillRect(0, 0, PW, PH);
    return c;
  }
  function peins(k) {   // la page k, peinte une fois (texture, et la même en miroir pour un verso)
    let c = CACHE.get(k); if (c && c.ok) return c;
    if (!c) { const [cv, g] = toile(PW, PH), t = tex(cv), tM = t.clone(); tM.repeat.x = -1; tM.offset.x = 1; c = { g, t, tM }; CACHE.set(k, c); }
    if (!fond) fond = peinsFond();
    c.g.setTransform(1, 0, 0, 1, 0, 0);
    const cv = k < 2 && (k ? pG : pD).querySelector("canvas[data-pleine]");   // (Mon mushaf : sa page est déjà peinte, moiPage)
    if (cv && cv.width > 1) c.g.drawImage(cv, 0, 0, PW, PH); else { c.g.drawImage(fond, 0, 0); texte(c.g, page(k), PW, PH); }
    c.t.needsUpdate = c.tM.needsUpdate = true; c.ok = true; try { R.initTexture(c.t); } catch (e) {}
    return c;
  }
  const pose_ = (m, t) => { if (m.map !== t) { m.map = m.emissiveMap = t; } };
  const videCache = () => { CACHE.forEach(c => { c.t.dispose(); c.tM.dispose(); }); CACHE.clear(); fond = null; };
  // le texte comme sur une page de mushaf (.livre .ph / .px) : le titre dans son cadre (hote.peintTitre), le texte centré, interligne 2,05 ; plus petit s'il le faut
  function texte(g, txt, W, H) {
    const tx = (txt || "").replace(/[ \t]*\n\s*/g, "\n").trim(); if (!tx) return;
    const [ti, ...rs] = tx.split("\n"), u = W / 100, m = hote.marges ? hote.marges() : { x: 13.5, t: 13.5, b: 13.5 }, mx = m.x * u, my = m.t * u, bas = H - m.b * u, larg = W - 2 * mx, th = larg / 8, y0 = my + th + 2.4 * u, haut = bas - y0;
    g.textAlign = "center"; g.direction = "rtl"; g.textBaseline = "middle";
    let fs = W * .064, Ls = [];
    for (let n = 0; n < 14; n++) {
      g.font = `${fs}px ${famP}`; Ls = [];
      for (const par of rs) { let l = ""; for (const w of par.split(/\s+/).filter(Boolean)) { const s = l ? l + " " + w : w; if (g.measureText(s).width > larg && l) { Ls.push(l); l = w; } else l = s; } if (l) Ls.push(l); }
      if (Ls.length * fs * 2.05 <= haut) break; fs *= .93;
    }
    if (hote.peintTitre) hote.peintTitre(g, ti, mx, my, larg, th); else { g.fillStyle = "#5b4318"; g.font = `${W * .056}px ${famP}`; g.fillText(ti, W / 2, my + th / 2); }
    g.fillStyle = "#22190f"; g.font = `${fs}px ${famP}`;
    let y = y0 + fs * 1.02;
    for (const l of Ls) { if (y > bas) break; g.fillText(l, W / 2, y); y += fs * 2.05; }
    g.textBaseline = "alphabetic";
  }
  // une page bombée : le dessus (groupe 0, la page peinte) et ses tranches (tête, pied, gouttière ; groupe 1). xP : au pli,
  // xT : à la tranche ; sens : +1, le bombé monte vers +z (page de gauche), -1 vers -z (page de droite, dans la charnière)
  function geoPage(xP, xT, yh, h, sens) {
    const N = 44, L = Math.abs(xT - xP), sg = Math.sign(xT - xP), P = [], U = [], I = [], Co = [];
    const pt = (s, y, haut) => { P.push(xP + sg * s, y, haut ? sens * (.00012 + bombe(s, h)) : 0); const o = haut ? occ(s) : .8; Co.push(o, o, o); };
    for (let i = 0; i <= N; i++) { const s = L * (i / N) ** 1.7, u = sens > 0 ? 1 - s / L : s / L; pt(s, yh, 1); pt(s, -yh, 1); U.push(u, 1, u, 0); }
    for (let i = 0; i < N; i++) { const a = i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const n0 = I.length, b0 = P.length / 3;
    for (const y of [yh, -yh]) { const d = P.length / 3; for (let i = 0; i <= N; i++) { const s = L * (i / N) ** 1.7; pt(s, y, 1); pt(s, y, 0); U.push(0, 0, 0, 0); } for (let i = 0; i < N; i++) { const a = d + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    { const d = P.length / 3; pt(L, yh, 1); pt(L, yh, 0); pt(L, -yh, 1); pt(L, -yh, 0); U.push(0, 0, 0, 0, 0, 0, 0, 0); I.push(d, d + 2, d + 1, d + 1, d + 2, d + 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(Co, 3)); g.setIndex(I);
    g.addGroup(0, n0, 0); g.addGroup(n0, I.length - n0, 1); g.computeVertexNormals(); return g;
  }
  const mG = matPg(THREE.DoubleSide), mD = matPg(THREE.DoubleSide);
  const PG = new THREE.Mesh(undefined, [mG, tranche]), PD = new THREE.Mesh(undefined, [mD, tranche]); PG.visible = PD.visible = false; PG.receiveShadow = PD.receiveShadow = true;
  function accroche(b) {   // les pages bombées et les feuilles, sur le livre ouvert
    if (!b.geoPG) { const yh = b.pageG[0].y; b.geoPG = geoPage(b.pageG[1].x, b.pageG[0].x, yh, HG, 1); b.geoPD = geoPage(b.pageD[0].x, b.pageD[1].x, yh, HD, -1); }
    PG.geometry = b.geoPG; PG.position.set(0, 0, b.pageG[0].z); b.corps.add(PG);
    PD.geometry = b.geoPD; PD.position.set(0, 0, b.pageD[0].z); b.charn.add(PD);
    b.corps.add(FEU); FEU.position.set(b.pageG[1].x, 0, b.pageG[0].z); FEU.rotation.set(0, 0, 0);   // (v299 : au pli)
  }
  const FEU = new THREE.Group(); FEU.visible = false;
  const slots = [];
  const feuilles = Array.from({ length: NF }, () => {
    const g = new THREE.BufferGeometry(), n = (NS + 1) * NR, uv = new Float32Array(n * 2), ix = [];
    for (let i = 0; i <= NS; i++) for (let q = 0; q < NR; q++) uv.set([1 - i / NS, 1 - q / (NR - 1)], (i * NR + q) * 2);
    for (let i = 0; i < NS; i++) for (let q = 0; q < NR - 1; q++) { const t0 = i * NR + q, t1 = t0 + NR; ix.push(t0, t1, t0 + 1, t0 + 1, t1, t1 + 1); }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute("uv", new THREE.BufferAttribute(uv, 2)); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); g.setIndex(ix);
    const S = { j: -1, rec: matPg(THREE.FrontSide), ver: matPg(THREE.BackSide) }; slots.push(S);
    const m = new THREE.Group(); m.add(new THREE.Mesh(g, S.rec), new THREE.Mesh(g, S.ver)); m.visible = false; FEU.add(m); return g; });
  function feuilleAu(g, u, k, b) {   // u : 0 → 1 ; la feuille va de la page de gauche (angle 0) à droite (AOUV), en arc ;
    // (son petit écart à la page passe de « au-dessus » à gauche à « devant » à droite : sinon, posée, elle passe sous la garde)
    // posée, elle épouse le bombé de sa page (à gauche, puis à droite) ; en l'air, le coin du haut va un peu devant celui du bas
    // (v294 : la rafale part avec la couverture : les feuilles vont jusqu'à son angle du moment, th, et suivent sa page de droite)
    // (v295 : tant qu'elle s'ouvre, les feuilles restent un peu sous son angle : elles ne la traversent pas)
    const tc = b.charn.rotation.y, ch = tc / AOUV, th = tc - .07 * (1 - ch), nR = [-Math.sin(th), -Math.cos(th)], A = th * fRac(u), w = fPLe(u), yh = b.pageG[0].y, of = .0005 * (k + 1.5), ox = w * of * nR[0], oz = (1 - w) * of + w * of * nR[1], Lg = .149 / NS, p = g.attributes.position.array, co = g.attributes.color.array, pr = 1 - Math.sin(PI * u);
    for (let q = 0; q < NR; q++) {
      const f = q / (NR - 1), uq = Math.min(1, Math.max(0, u + (.5 - f) * .09 * Math.sin(PI * u))), B = th * fBout(uq), y = yh * (1 - 2 * f);
      let x = ox, z = oz;   // (v299 : la feuille part du pli, l'origine de FEU ; un petit écart au-dessus de sa page à gauche, devant à droite)
      for (let i = 0; i <= NS; i++) {
        const s = i * Lg, hg = (1 - w) * bombe(s, HG), hd = w * ch * bombe(s, HD);
        p.set([x + hd * nR[0], y, z + hg + hd * nR[1]], (i * NR + q) * 3); const o = 1 - (1 - occ(s)) * pr; co.fill(o, (i * NR + q) * 3, (i * NR + q) * 3 + 3);
        const a = A + (B - A) * (i + .5) / NS; x -= Lg * Math.cos(a); z += Lg * Math.sin(a);
      }
    }
    g.attributes.position.needsUpdate = g.attributes.color.needsUpdate = true; g.computeVertexNormals(); g.computeBoundingSphere();
  }
  // (le titre : le numéro d'une sourate, .ph[data-t], ou un texte ; une page déjà peinte : le numéro de sa toile)
  const lisP = p => { const cv = p.querySelector("canvas[data-pleine]"), t = p.querySelector("[data-t]"), x = p.querySelector(".px"); return cv ? "#" + cv.dataset.pleine : t ? t.dataset.t + "\n" + (x ? x.innerText : "") : p.innerText; };
  const lisTxt = () => { const a = lisP(pD), bb = lisP(pG); if (a !== txt0 || bb !== txt1) { txt0 = a; txt1 = bb; const e = pD.querySelector(".px") || pD; famP = getComputedStyle(e).fontFamily || "serif"; } return txt0 + "|" + txt1; };
  const repeint = () => CACHE.forEach((c, k) => { if (k < 2 || !pool.length) { c.ok = false; peins(k); } });
  function majFeuilles(dt) {
    const b = ouvert >= 0 ? LIVRES[ouvert] : null;
    if (!b || reduit) { PG.visible = PD.visible = FEU.visible = false; return false; }
    if (PG.parent !== b.corps) { accroche(b); pose_(mD, peins(0).t); pose_(mG, peins(1).t); }
    // les pages bombées suivent l'ouverture (rien quand le livre est fermé : les deux bombés se toucheraient)
    const c = Math.min(1, b.charn.rotation.y / AOUV), vis = c > .05;
    PG.visible = PD.visible = vis; PG.scale.z = PD.scale.z = Math.max(c, .01);
    // les pages HTML se remplissent après (et Warsh, Mon mushaf… plus tard) : on repeint quand leur texte change
    if ((tSig += dt) > .3) { tSig = 0; const s = lisTxt(); if (s !== sigTxt) { sigTxt = s; repeint(); } }
    // d'avance, deux pages par image : celles de la rafale, puis les suivantes
    for (let i = 0, n = 2 * Math.max(nDep, NRAF) + 6, p = 0; i < n && p < 2; i++) { const k = cle(i), e = CACHE.get(k); if (!e || !e.ok) { peins(k); p++; } }
    if (!tlC || b.charn.rotation.y < .6) { FEU.visible = false; return false; }   // (v294 : la rafale part dès que la couverture se lève)
    if (!feuPret) {   // le livre vient de s'ouvrir : la rafale
      posee = -1; slots.forEach(S => S.j = -1); FEU.children.forEach(m => m.visible = false);
      FEU.visible = true; feuPret = true; tFeu = 0;
      departs = Array.from({ length: NRAF }, (_, j) => ({ s: j * RPAS, d: RDUR, j })); nDep = NRAF;
    }
    tFeu += dt;
    const der = departs[departs.length - 1];
    if (tFeu > der.s + der.d) departs.push({ s: der.s + der.d + (der.j < NRAF ? .6 : .7 + r() * 2.8), d: 2.6 + r() * 1.4, j: nDep++ });   // (la suivante, lente)
    for (const D of departs) {
      if (D.k === undefined && tFeu >= D.s && tFeu < D.s + D.d) {   // une feuille se lève : ses deux faces, et la page qu'elle découvre
        const k = slots.findIndex(S => S.j < 0); D.k = k;
        if (k >= 0) { const S = slots[k]; S.j = D.j; const a = peins(cle(2 * D.j + 1)), v = peins(cle(2 * D.j + 2)); pose_(S.rec, a.t); pose_(S.ver, v.tM); pose_(mG, peins(cle(2 * D.j + 3)).t); }
      }
      if (D.k >= 0 && tFeu >= D.s + D.d) {   // elle se pose : la page de droite prend son verso
        slots[D.k].j = -1; FEU.children[D.k].visible = false; D.k = -1;
        if (D.j > posee) { posee = D.j; pose_(mD, peins(cle(2 * D.j + 2)).t); }
      }
    }
    departs = departs.filter(D => tFeu < D.s + D.d || D === departs[departs.length - 1]);
    const actifs = departs.filter(D => D.k >= 0);
    actifs.forEach((D, i) => { FEU.children[D.k].visible = true; feuilleAu(feuilles[D.k], (tFeu - D.s) / D.d, actifs.length - 1 - i, b); });
    return true;
  }

  /* les pages HTML sur les pages 3D, et la légende sous le livre survolé */
  const vq = new V3();
  function pose(elp, pts, obj) {
    const q = pts.map(p => proj(vq.copy(p).applyMatrix4(obj.matrixWorld)));
    elp.style.transform = matrice(360, 548, q);   // (la taille des pages, fixée par le CSS : .b3ouv .pp)
  }
  let legX = -1, legY = 0, ombreS = -1;   // (legY : le haut de la légende, mesuré au redimensionnement)
  function majDom(dt) {
    const b = ouvert >= 0 ? LIVRES[ouvert] : null;
    if (b && tl > .86 && tlC) { b.g.updateMatrixWorld(true); pose(pG, b.pageG, b.corps); pose(pD, b.pageD, b.charn); if (!pageOK) { pageOK = true; ouv.classList.add("on"); } }
    else if (pageOK) { pageOK = false; ouv.classList.remove("on"); }
    const s3 = +lisse(plage(.1, .75, tl)).toFixed(3); if (s3 !== ombreS) { ombreS = s3; el.style.setProperty("--b3s", s3); }
    const s = ouvert < 0 && survol >= 0 ? LIVRES[survol] : null;
    if (s) { s.g.updateMatrixWorld(); const [bx, by] = proj(tmp.copy(s.bas).applyMatrix4(s.g.matrixWorld)), lx = borne(bx, 150, vw - 150);
      legX = legX < 0 ? lx : legX + (lx - legX) * suit(10, dt);
      if (leg.dataset.i != s.i) { leg.dataset.i = s.i; leg.querySelector("b").textContent = s.x.n; leg.querySelector("span").textContent = s.x.b; }
      leg.style.transform = `translateX(${legX.toFixed(1)}px) translateX(-50%)`; leg.classList.add("on");
      const ly = legY - 8; fil.setAttribute("x1", bx.toFixed(1)); fil.setAttribute("y1", (by + 6).toFixed(1)); fil.setAttribute("x2", legX.toFixed(1)); fil.setAttribute("y2", ly.toFixed(1)); fil.style.opacity = by + 30 < ly ? 1 : 0;
      el.classList.add("sur"); }
    else { leg.classList.remove("on"); fil.style.opacity = 0; legX = -1; el.classList.remove("sur"); }
  }

  /* la lumière : la lampe (avec l'intro), la pièce qui s'assombrit quand un livre est ouvert */
  function majLumiere(sombre) {
    const k = lampe, d = 1 - .62 * sombre;
    spot.intensity = 5.2 * k * d; lueur.intensity = .35 * k; rebond.intensity = .12 * k * d;
    hemi.intensity = (.3 + .12 * k) * (1 - .55 * sombre); lune.intensity = LUNE * (1 - .5 * sombre); lect.intensity = 1.1 * sombre;
    S.environmentIntensity = (.2 + .22 * k) * (1 - .4 * sombre);
    halo.material.opacity = .9 * k; ampoule.material.color.setRGB(.1 + 3.2 * k, .09 + 2.7 * k, .07 + 1.9 * k); S.userData.dedans.emissiveIntensity = .55 * k;
    poussiere.uniforms.uA.value = k * (1 - .7 * sombre);
    lect.position.set(0, .12, .25).applyQuaternion(CR.quaternion).add(CR.position);
  }
  const allume = t => t < .25 ? 0 : t < .31 ? .55 : t < .38 ? .08 : t < .46 ? .85 : t < .52 ? .3 : Math.min(1, .3 + (t - .52) * 2.4);

  /* la boucle : on ne dessine que si quelque chose bouge (et la poussière à 20 images/s au repos) */
  let raf = 0, tPrec = 0, calme = 0, dernier = 0;
  function maj(dt, T) {
    let bouge = false;
    if (attente && plein) { attente = false; tIntro = 0; }   // (v286 : la lampe s'allume quand on arrive dans la pièce)
    if (tIntro >= 0) { tIntro += dt; if (!reduit) { lampe = allume(tIntro); if (tIntro > 1.9 && !touche && vueC < 1) vueC = 1; } if (tIntro > 2) tIntro = -2; bouge = true; }
    if (ouvert >= 0) {
      const dur = reduit ? .001 : tlC ? 1.7 : suivant >= 0 ? .55 : 1.1;
      tl = tlC ? Math.min(1, tl + dt / dur) : Math.max(0, tl - dt / dur);
      if (!tlC && tl === 0) { const s = suivant; ouvert = -1; suivant = -1; if (s >= 0) { ouvert = s; tlC = 1; prepare(s); } else { el.classList.remove("ouv"); inf.classList.remove("on"); } }
      bouge = true;
    }
    if (majCamera(dt, ouvert >= 0 ? tl : 0)) bouge = true;
    if (ndc.x < 2 && ouvert < 0 && !clavier) { const s = choisit(); if (s !== survol) survol = s; }
    const lv = majLivres(dt); if (lv) ombreN = 2;
    if (majFeuilles(dt)) bouge = true;
    if (ombreN > 0) { spot.shadow.needsUpdate = true; ombreN--; bouge = true; }
    majLumiere(ouvert >= 0 ? lisse(plage(.1, .75, tl)) : 0);
    if (!reduit) { poussiere.uniforms.uT.value = T; tirette.rotation.z = Math.sin(T * 1.3) * .018; tirette.rotation.x = Math.cos(T * .9) * .01; }
    majDom(dt);
    return bouge || lv;
  }
  function boucle(t) {
    raf = 0; if (fini) return;
    if (t - tPrec < 12) { raf = requestAnimationFrame(boucle); return; }   // (v286 : écrans à 120-240 Hz : de 60 à 80 images/s suffisent)
    const dt = Math.min(.05, Math.max(0, (t - tPrec) / 1000)); tPrec = t;
    const actif = maj(dt, t / 1000);
    calme = actif ? 0 : calme + dt;
    if (actif || calme < 1.5 || (!reduit && t - dernier > 48)) { R.render(S, C); dernier = t; }
    if (!vu || (reduit && calme > 1.5)) return;   // (hors de vue, ou rien ne bouge sous « moins d'animations » : la boucle dort jusqu'au prochain geste)
    raf = requestAnimationFrame(boucle);
  }
  function reveille() { calme = 0; if (!raf && !fini) { tPrec = performance.now(); raf = requestAnimationFrame(boucle); } }

  /* (v286) la pièce est sous l'accueil : vu = on en voit un peu (la boucle tourne), plein = plus de la moitié (la lampe peut
     s'allumer, le clavier agit) */
  let vu = false, plein = false, attente = false;
  const io = new IntersectionObserver(es => { for (const x of es) { vu = x.isIntersecting && x.intersectionRatio > .02; plein = x.intersectionRatio >= .55; } if (vu) reveille(); },
    { threshold: [0, .03, .55] });
  io.observe(el);

  /* taille */
  const taille = () => { const w = el.clientWidth || innerWidth, h = el.clientHeight || innerHeight; vw = w; vh = h;
    R.setSize(w, h, false); legY = leg.offsetTop; C.aspect = CR.aspect = w / h; C.updateProjectionMatrix(); CR.updateProjectionMatrix();
    poussiere.uniforms.uTaille.value = h * R.getPixelRatio() / (2 * Math.tan(C.fov * PI / 360)) * .0011; reveille(); };
  const ro = new ResizeObserver(taille); ro.observe(el); taille();

  /* souris, molette, clavier */
  let bas = null;
  const deplace = e => { const rc = cv.getBoundingClientRect(); sourisPx[0] = e.clientX - rc.left; sourisPx[1] = e.clientY - rc.top;
    ndc.set(sourisPx[0] / rc.width * 2 - 1, -(sourisPx[1] / rc.height) * 2 + 1); par.cx = ndc.x; par.cy = ndc.y; clavier = false; reveille(); };
  cv.addEventListener("pointermove", deplace);
  cv.addEventListener("pointerleave", () => { ndc.set(9, 9); par.cx = par.cy = 0; if (!clavier) survol = -1; reveille(); });
  cv.addEventListener("pointerdown", e => { bas = { x: e.clientX, y: e.clientY, t: performance.now() }; deplace(e); });
  cv.addEventListener("pointerup", e => { if (!bas) return; const ok = Math.hypot(e.clientX - bas.x, e.clientY - bas.y) < 7 && performance.now() - bas.t < 700; bas = null; if (!ok) return;
    if (ouvert >= 0) { ferme(); return; }
    const i = choisit(); if (i >= 0) { touche = true; vueC = 1; ouvre(i); } });
  let tMol = 0;   // (v286) l'heure du dernier cran de molette sur la pièce : voir bord()
  cv.addEventListener("wheel", e => { e.preventDefault(); if (ouvert >= 0) return; tMol = performance.now(); touche = true; vueC = borne(vueC - e.deltaY * .0011); reveille(); }, { passive: false });
  const clef = e => {
    if (fini || !plein || e.defaultPrevented || (e.target.closest && e.target.closest("input,textarea,select,[contenteditable]"))) return;
    const n = LIVRES.length; if (!n) return;
    if (e.key === "Escape" && ouvert >= 0) { ferme(); e.preventDefault(); }
    else if (e.key === "ArrowRight" || e.key === "ArrowLeft") { const s = e.key === "ArrowRight" ? 1 : -1;
      if (ouvert >= 0) ouvre(((suivant >= 0 ? suivant : ouvert) + s + n) % n); else { clavier = true; survol = survol < 0 ? (s > 0 ? 0 : n - 1) : (survol + s + n) % n; touche = true; vueC = 1; } e.preventDefault(); reveille(); }
    else if ((e.key === "Enter" || e.key === " ") && ouvert < 0 && survol >= 0 && !(e.target.closest && e.target.closest("button,a"))) { ouvre(survol); e.preventDefault(); }
  };
  addEventListener("keydown", clef);

  /* chargement : polices (pour les titres dessinés), le Coran 3D, puis tout le reste ; la lampe s'allume */
  const pret = (async () => {
    await polices(); if (fini) return;
    const glb = await new GLTFLoader().loadAsync("modeles/coran3d.glb"); if (fini) return;
    const n = s => glb.scene.getObjectByName(s.replace(/ /g, "_")) || glb.scene.getObjectByName(s);   // (three.js change les espaces des noms en « _ »)
    const G = { dos: n("Dos"), platAv: n("Plat avant"), platAr: n("Plat arriere") }; G.noir = G.dos.material; G.or = G.platAv.material;
    G.noir.color.multiplyScalar(.7); G.noir.roughness = .64;   // (sous la lampe, le cuir du modèle paraissait gris : plus sombre, plus mat)
    const fins = rangeLivres(G); decor(fins);
    if (hote.conseil) await new Promise(ok => setTimeout(ok, Math.max(0, 2800 - (performance.now() - t0Mont))));   // (v289 : le conseil reste au moins 2,8 s, le temps de le lire)
    if (fini) return;
    S.traverse(o => { if (o.isMesh && o.material && o.material.map) o.material.map.anisotropy = ANISO; });
    el.classList.add("pret"); attente = true; if (reduit) { lampe = 1; vue = vueC = 1; }
    reveille();
  })();
  pret.catch(() => {});
  reveille();
  let tEssai = 0;   // (pour les essais : pas(n) avance de n images, même quand le navigateur ne dessine pas)
  el._b3 = { S, C, R, LIVRES, VUE, ouvre, ferme, etat: () => ({ vu, plein, attente, tIntro, lampe, vue, vueC, touche, ouvert }),
    voir(v = true, p = v) { vu = v; plein = p; if (v) reveille(); }, pas(n = 1, dt = 1 / 60) { for (let i = 0; i < n; i++) { tEssai += dt; maj(dt, tEssai); } R.render(S, C); } };

  function fin() {
    if (fini) return; fini = true; cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); removeEventListener("keydown", clef);
    const vus = new Set();
    S.traverse(o => { if (o.geometry && !vus.has(o.geometry)) { vus.add(o.geometry); o.geometry.dispose(); }
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) { if (vus.has(m)) continue; vus.add(m); for (const k in m) { const v = m[k]; if (v && v.isTexture && !vus.has(v)) { vus.add(v); v.dispose(); } } m.dispose(); } });
    S.environment?.dispose(); R.dispose(); R.forceContextLoss(); el.innerHTML = ""; el.classList.remove("b3", "pret", "ouv", "sur");
  }
  /* (v286) bord : la molette vers le haut peut remonter à l'accueil (aucun livre ouvert ; on n'a pas reculé, ou l'on est revenu
     tout près ; et ce n'est pas la suite d'un geste qui vient d'avancer la caméra) */
  const bord = () => ouvert < 0 && (vueC >= .999 || !touche) && performance.now() - tMol > 300;
  return { fin, pret, bord, livreOuvert: () => ouvert >= 0 };
}
