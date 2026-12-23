// Chargement : la barre avance au rythme des images, mais prend au moins DUREE ms.
// À chaque palier, un immeuble tombe (ombre qui grandit, gravité), se plante dans le sol (dalles écrasées,
// secousse, éclats), puis ses écrans s'allument. Le logo arrive après le dernier, avec une courte pause.
// À lancer après ecrans.js : les images des affiches comptent dans le chargement.
const hero = document.querySelector(".hero");
const scenes = [...document.querySelectorAll(".scene")];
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

if (!calme) hero.classList.add("anime");

// Les images du décor sont en loading="lazy" dans le HTML : la scène cachée (display:none) n'est pas téléchargée.
// La scène affichée passe tout de suite en "eager" ; si l'écran tourne, la nouvelle scène aussi (l'ancienne finit son chargement).
// Mouvement réduit, ou site déjà chargé : les images de chute ne servent pas (display:none), on les laisse.
const sansChute = () => calme || hero.classList.contains("charge");
const utiles = (scene) => [...scene.querySelectorAll("img")].filter((img) => !(sansChute() && img.matches(".image-chute")));
const sceneAffichee = () => scenes.find((s) => getComputedStyle(s).display !== "none");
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
for (const scene of scenes) chargee(scene.querySelector(".calque")).then(() => scene.classList.add("pret"));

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
    for (const scene of scenes) scene.classList.add("pret");
    // le logo arrive dès que le dernier immeuble est planté et a fini de trembler (380 ms) ; ses écrans continuent de s'allumer
    const attente = calme ? 0 : Math.max(0, dernierImpact + 450 - maintenant);
    setTimeout(() => hero.classList.add("charge"), attente);
    return;
  }
  requestAnimationFrame(avancer);
}
requestAnimationFrame(avancer);
