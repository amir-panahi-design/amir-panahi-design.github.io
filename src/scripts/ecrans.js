// Pose chaque affiche HTML sur son écran du rendu en vraie perspective (matrix3d),
// et met chaque scène à l'échelle « cover » de la fenêtre.

// Coins des écrans dans le rendu (haut-gauche, haut-droit, bas-droit, bas-gauche), copiés de
// chargement/ecrans.json et chargement/ecrans-mobile.json.
const ECRANS = {
  pc: [
    { coins: [[72.19, 35.54], [384.67, 95.12], [357.51, 272.67], [38.85, 220.25]], repos: "design", survol: "ok", bat: "2" },
    { coins: [[28.91, 536.56], [350.44, 495.32], [369.67, 658.28], [40.41, 708.68]], repos: "illu", survol: "ok", bat: "1" },
    { coins: [[1456.98, 381.63], [1579.77, 359.78], [1630.05, 618.23], [1504.54, 637.49]], repos: "d3", survol: "okP", bat: "4" },
    { coins: [[1745.63, 315.35], [1910.57, 318.5], [1880.2, 631.45], [1708.28, 613.44]], repos: "uiux", survol: "okP", bat: "3" },
  ],
  mobile: [
    { coins: [[45.44, 1434.51], [247.44, 1397.37], [265.61, 1511.21], [59.99, 1551.09]], repos: "design", survol: "ok", bat: "1" },
    { coins: [[626.24, 1360.0], [688.17, 1349.96], [710.11, 1486.63], [647.42, 1495.87]], repos: "d3", survol: "okP", bat: "4" },
    { coins: [[945.0, 1239.64], [1057.88, 1248.04], [1019.64, 1490.17], [903.48, 1471.99]], repos: "illuP", survol: "okP", bat: "3" },
  ],
};
const TAILLE = { paysage: [360, 200], portrait: [200, 400] };
const FORMAT = { design: "paysage", illu: "paysage", ok: "paysage", illuP: "portrait", uiux: "portrait", d3: "portrait", okP: "portrait" };
const RETRAIT = 2; // px du rendu : garde le liseré de l'écran visible

// Homographie qui envoie le rectangle (0,0)-(w,h) sur le quadrilatère q, en matrix3d CSS.
export function matrice(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  return [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
}

// Applique la matrice à un point (pour le contrôle ci-dessous).
export function projeter(m, x, y) {
  const X = m[0] * x + m[4] * y + m[12], Y = m[1] * x + m[5] * y + m[13], W = m[3] * x + m[7] * y + m[15];
  return [X / W, Y / W];
}

function retrait(q, r) {
  const cx = q.reduce((s, p) => s + p[0], 0) / 4, cy = q.reduce((s, p) => s + p[1], 0) / 4;
  return q.map(([x, y]) => { const l = Math.hypot(cx - x, cy - y); return [x + (cx - x) / l * r, y + (cy - y) / l * r]; });
}

// Trame de points de l'affiche Illustration : plus gros vers le bas à droite.
function trame(w, h) {
  let d = "";
  for (let x = 4; x < w; x += 9) for (let y = 4; y < h; y += 9) {
    const t = Math.min(1, Math.max(0, (x / w) * 0.7 + (y / h) * 0.7 - 0.45)), r = 4.3 * t;
    if (r > 0.4) d += `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
  }
  return d;
}

function grille(w, h) {
  let d = "";
  for (let x = 0; x <= w; x += 20) d += `M${x} 0V${h}`;
  for (let y = 0; y <= h; y += 20) d += `M0 ${y}H${w}`;
  return d;
}

function affiche(id) {
  const n = document.getElementById(`a-${id}`).content.firstElementChild.cloneNode(true);
  const [w, h] = TAILLE[FORMAT[id]];
  n.querySelector(".trame path")?.setAttribute("d", trame(w, h));
  const g = n.querySelector(".grille");
  if (g) g.innerHTML = `<path pathLength="1" d="${grille(w, h)}"/>`;
  return n;
}

function poser(scene) {
  ECRANS[scene.dataset.ecrans].forEach((cfg, i) => {
    const [w, h] = TAILLE[FORMAT[cfg.repos]];
    const m = matrice(w, h, retrait(cfg.coins, RETRAIT));
    // contrôle : les 4 coins de l'affiche tombent sur les coins de l'écran
    const q = retrait(cfg.coins, RETRAIT);
    [[0, 0], [w, 0], [w, h], [0, h]].forEach(([x, y], c) => {
      const [px, py] = projeter(m, x, y);
      console.assert(Math.hypot(px - q[c][0], py - q[c][1]) < 0.01, "coin mal placé", cfg.repos, c);
    });
    const ecran = document.createElement("div");
    ecran.className = "ecran";
    ecran.style.cssText = `width:${w}px;height:${h}px;transform:matrix3d(${m.join(",")});--i:${i};--decalage:${-i * 1.3}s`;
    geometrie.set(ecran, { w, h, q });
    for (const [etat, id] of [["repos", cfg.repos], ["survol", cfg.survol]]) {
      const face = document.createElement("div");
      face.className = `face face--${etat}`;
      face.append(affiche(id));
      ecran.append(face);
    }
    // l'écran va dans son immeuble (il tombe avec lui), sous le morceau de premier plan s'il y en a un
    const corps = scene.querySelector(`.immeuble[data-bat="${cfg.bat}"] .corps`);
    corps.insertBefore(ecran, corps.querySelector(".occultants"));
  });
}

// La scène est mise à l'échelle par zoom (hero.css). Safari et Chrome n'appliquent pas le zoom pareil à un matrix3d
// (perspective) : chaque écran annule donc le zoom (zoom 1/k) et reçoit une matrice calculée en px réels.
const geometrie = new WeakMap();
function echelle() {
  const vw = innerWidth, vh = document.querySelector(".hero").clientHeight;
  for (const s of document.querySelectorAll(".scene")) {
    const k = Math.max(vw / s.dataset.w, vh / s.dataset.h);
    s.style.setProperty("--k", k);
    for (const ecran of s.querySelectorAll(".ecran")) {
      const { w, h, q } = geometrie.get(ecran);
      ecran.style.zoom = 1 / k;
      ecran.style.transform = `matrix3d(${matrice(w, h, q.map(([x, y]) => [x * k, y * k])).join(",")})`;
    }
  }
}

// Chargement : la barre avance au rythme des images, mais prend au moins DUREE ms.
// À chaque palier, un immeuble tombe (ombre qui grandit, gravité), se plante dans le sol (dalles écrasées,
// secousse, éclats), puis ses écrans s'allument. Le logo arrive après le dernier, avec une courte pause.
const hero = document.querySelector(".hero");
const barre = hero.querySelector(".chargement__plein");
const etiquette = hero.querySelector(".chargement");
const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");
const calme = mouvementReduit.matches;
const DUREE = calme ? 0 : 3000;
const CHUTE = 900; // ms, comme --chute dans hero.css
const IMPACT = CHUTE * 0.8; // l'immeuble touche le sol à 80 % de la chute
// palier de chute et force de la secousse (px) : les grands immeubles tapent plus fort
// même écart qu'avant entre deux chutes (0,22 de barre ≈ 660 ms), le premier tombe tout de suite
const IMMEUBLES = { 2: { palier: 0.02, secousse: 10 }, 4: { palier: 0.24, secousse: 5 }, 1: { palier: 0.46, secousse: 7 }, 3: { palier: 0.68, secousse: 10 } };
const debut = performance.now();

document.querySelectorAll(".scene").forEach((scene) => poser(scene));
if (!calme) hero.classList.add("anime");

// Les images du décor sont en loading="lazy" dans le HTML : la scène cachée (display:none) n'est pas téléchargée.
// La scène affichée passe tout de suite en "eager" ; si l'écran tourne, la nouvelle scène aussi (l'ancienne finit son chargement).
// Mouvement réduit : les images de chute ne servent pas (display:none), on ne les attend pas.
const utiles = (scene) => [...scene.querySelectorAll("img")].filter((img) => !(calme && img.matches(".image-chute")));
const sceneAffichee = () => [...document.querySelectorAll(".scene")].find((s) => getComputedStyle(s).display !== "none");
const charger = (scene) => scene && utiles(scene).forEach((img) => { img.loading = "eager"; });
charger(sceneAffichee());
matchMedia("(max-aspect-ratio: 9/10)").addEventListener("change", () => charger(sceneAffichee()));
const images = sceneAffichee() ? utiles(sceneAffichee()) : [];
const chargee = (img) => new Promise((ok) => {
  if (img.complete) return ok();
  img.addEventListener("load", ok, { once: true });
  img.addEventListener("error", ok, { once: true }); // une image cassée ne bloque pas le site
});
let faits = 0;
let reel = 0;
images.forEach((i) => chargee(i).then(() => { faits += 1; reel = Math.max(reel, faits / images.length); }));
setTimeout(() => { reel = 1; }, 8000); // réseau très lent : on entre quand même

// le sol apparaît dès qu'il est chargé, les immeubles arrivent ensuite
document.querySelectorAll(".scene").forEach((scene) => {
  chargee(scene.querySelector(".calque")).then(() => scene.classList.add("pret"));
});

const hasard = (min, max) => min + Math.random() * (max - min);
const visible = (el) => getComputedStyle(el.closest(".scene")).display !== "none";

function impact(bat) {
  if (mouvementReduit.matches || !visible(bat)) return; // relu à chaque fois : la préférence peut changer
  const force = IMMEUBLES[bat.dataset.bat].secousse;
  // la scène tremble dans le cadre (overflow caché) avec un léger zoom qui couvre le décalage :
  // ses bords ne se décollent jamais, on ne voit pas le fond de la page
  const pas = [[0, force], [force * 0.3, -force * 0.45], [0, force * 0.25]];
  const zoom = 1 + 2 * Math.max(...pas.map(([x, y]) => Math.max((Math.abs(y) + 1) / hero.clientHeight, (Math.abs(x) + 1) / hero.clientWidth)));
  const scene = bat.closest(".scene");
  const k = Number(getComputedStyle(scene).getPropertyValue("--k")) || 1;
  // même transform que le CSS (centrée ; l'échelle k vient du zoom), plus le décalage et le zoom : le zoom part du centre de l'écran.
  // Les px d'un transform sont multipliés par le zoom de la scène : le décalage est donc divisé par k.
  const pose = (x, y, z) => ({ transform: `translate(${x / k}px, ${y / k}px) translate(-50%, -50%) scale(${z})` });
  scene.animate([pose(0, 0, 1), ...pas.map(([x, y]) => pose(x, y, zoom)), pose(0, 0, 1)], { duration: 380, easing: "ease-out" });
  const zone = bat.querySelector(".eclats");
  const largeur = parseFloat(zone.style.width); // largeur posée en unités de la scène (offsetWidth varie selon le navigateur avec zoom)
  const f = Math.min(1, Math.max(0.35, largeur / 550)); // éclats à l'échelle de l'immeuble
  // éclats de béton projetés en arc
  for (let n = 0; n < 7; n += 1) {
    const taille = hasard(10, 24) * f;
    const dx = hasard(-1, 1) * 220 * f;
    const eclat = document.createElement("span");
    eclat.className = "eclat";
    eclat.style.cssText = `left:${hasard(0.15, 0.85) * largeur}px;width:${taille}px;height:${taille * hasard(0.6, 1)}px`;
    zone.append(eclat);
    eclat.animate(
      [
        { transform: "translate(0, 0) rotate(0deg)", opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${-hasard(80, 180) * f}px) rotate(${hasard(90, 220)}deg)`, offset: 0.45, easing: "cubic-bezier(.5, 0, 1, 1)" },
        { transform: `translate(${dx}px, 12px) rotate(${hasard(240, 420)}deg)`, opacity: 1, offset: 0.92 },
        { opacity: 0 },
      ],
      { duration: hasard(650, 900), easing: "cubic-bezier(0, .5, .5, 1)", fill: "both" },
    ).finished.then(() => eclat.remove());
  }
}

// Chute : les images rendues en 3D à plusieurs hauteurs (on y voit le vrai dessous de l'immeuble).
// La hauteur suit la gravité ; on montre l'image rendue la plus proche, décalée le long de la trajectoire
// mesurée dans Blender (data-trajet : décalage du centre à l'écran, de tout en haut à 0 = posé).
function tomber(bat) {
  const vues = [...bat.querySelectorAll(".image-chute")].filter((img) => img.naturalWidth > 0); // une image cassée est sautée
  if (!vues.length || !bat.dataset.trajet) return;
  const trajet = JSON.parse(bat.dataset.trajet);
  const trames = vues.map((img) => ({ img, s: Number(img.dataset.s), dx: Number(img.dataset.dx), dy: Number(img.dataset.dy) }));
  const depart = performance.now();
  // même horloge que l'animation CSS du calque : la dernière image disparaît quand le calque apparaît
  const css = bat.querySelector(".corps").getAnimations().find((a) => a.animationName === "chute");
  let montree = null;
  const pas = (maintenant) => {
    const ecoule = css && css.currentTime !== null ? css.currentTime : maintenant - depart;
    const t = Math.min(1, ecoule / IMPACT);
    const s = 1 - t * t; // hauteur restante : lente au départ, de plus en plus vite
    const i = s * (trajet.length - 1);
    const i0 = Math.min(Math.floor(i), trajet.length - 2);
    const f = i - i0;
    const x = trajet[i0][0] + (trajet[i0 + 1][0] - trajet[i0][0]) * f;
    const y = trajet[i0][1] + (trajet[i0 + 1][1] - trajet[i0][1]) * f;
    const proche = trames.reduce((a, b) => (Math.abs(b.s - s) < Math.abs(a.s - s) ? b : a));
    if (montree !== proche) {
      if (montree) montree.img.style.visibility = "";
      proche.img.style.visibility = "visible";
      montree = proche;
    }
    proche.img.style.transform = `translate(${x - proche.dx}px, ${y - proche.dy}px)`;
    if (t < 1) requestAnimationFrame(pas);
    else montree.img.style.visibility = ""; // posé : le calque du site prend le relais
  };
  requestAnimationFrame(pas);
}

const immeubles = [...document.querySelectorAll(".immeuble")];
let dernierImpact = 0;
let fin = false;
function avancer() {
  const maintenant = performance.now();
  const p = Math.min(reel, DUREE ? (maintenant - debut) / DUREE : 1);
  barre.style.transform = `scaleX(${p})`;
  etiquette.setAttribute("aria-valuenow", Math.round(p * 100));
  for (const bat of immeubles) {
    if (bat.classList.contains("pose") || p < IMMEUBLES[bat.dataset.bat].palier) continue;
    if (![...bat.querySelectorAll(calme ? ".calque" : ".calque, .image-chute")].every((img) => img.complete)) continue;
    bat.classList.add("pose");
    if (!calme) tomber(bat);
    dernierImpact = Math.max(dernierImpact, maintenant + IMPACT);
    setTimeout(() => impact(bat), IMPACT);
    setTimeout(() => bat.classList.add("allume"), IMPACT + 350); // les écrans grésillent juste après l'impact
  }
  if (p >= 1 && !fin) {
    fin = true;
    // un immeuble resté en l'air (image très lente) se pose d'un coup ; les autres gardent leur allumage prévu
    immeubles.forEach((b) => { if (!b.classList.contains("pose")) b.classList.add("pose", "allume"); });
    document.querySelectorAll(".scene").forEach((s) => s.classList.add("pret"));
    // le logo arrive dès que le dernier immeuble est planté et a fini de trembler (380 ms) ; ses écrans continuent de s'allumer
    const attente = calme ? 0 : Math.max(0, dernierImpact + 450 - maintenant);
    setTimeout(() => hero.classList.add("charge"), attente);
    return;
  }
  requestAnimationFrame(avancer);
}
requestAnimationFrame(avancer);
echelle();
addEventListener("resize", echelle);

// Flèche du logo : au lieu de sauter à « À propos », la page part doucement, accélère, puis se pose.
// Un coup de molette ou un toucher pendant le trajet rend la main ; mouvement réduit : saut direct.
const DUREE_DEFILE = 1100;
let defileEnCours = false;
const accelere = (f) => (f < 0.5 ? 8 * f ** 4 : 1 - (-2 * f + 2) ** 4 / 2); // départ lent, arrivée douce
for (const lien of document.querySelectorAll(".entrer")) {
  lien.addEventListener("click", (e) => {
    const cible = document.querySelector(lien.hash);
    // Ctrl, Maj, Cmd ou clic du milieu : le navigateur garde la main (nouvel onglet, etc.)
    if (!cible || mouvementReduit.matches || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (defileEnCours) return; // double-clic : un seul trajet
    defileEnCours = true;
    const depart = scrollY;
    const ecart = cible.getBoundingClientRect().top;
    const t0 = performance.now();
    let image = 0;
    const finir = () => {
      history.pushState(null, "", lien.hash);
      cible.setAttribute("tabindex", "-1"); // le clavier repart de la section, comme avec le saut normal
      cible.focus({ preventScroll: true });
    };
    const arreter = () => {
      defileEnCours = false;
      cancelAnimationFrame(image);
      removeEventListener("wheel", arreter);
      removeEventListener("touchstart", arreter);
      removeEventListener("keydown", touche);
    };
    // Tab pendant le trajet : on arrive tout de suite, et la tabulation repart de la section
    const touche = (ev) => {
      arreter();
      if (ev.key !== "Tab") return;
      scrollTo(0, depart + ecart);
      finir();
    };
    addEventListener("wheel", arreter, { passive: true });
    addEventListener("touchstart", arreter, { passive: true });
    addEventListener("keydown", touche);
    const pas = (maintenant) => {
      const f = Math.min(1, (maintenant - t0) / DUREE_DEFILE);
      scrollTo(0, depart + ecart * accelere(f));
      if (f < 1) image = requestAnimationFrame(pas);
      else {
        arreter();
        finir();
      }
    };
    image = requestAnimationFrame(pas);
  });
}
