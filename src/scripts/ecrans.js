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
function matrice(w, h, q) {
  const [[x0, y0], [x1, y1], [x2, y2], [x3, y3]] = q;
  const dx1 = x1 - x2, dx2 = x3 - x2, dy1 = y1 - y2, dy2 = y3 - y2;
  const sx = x0 - x1 + x2 - x3, sy = y0 - y1 + y2 - y3;
  const det = dx1 * dy2 - dx2 * dy1;
  const g = (sx * dy2 - dx2 * sy) / det, k = (dx1 * sy - sx * dy1) / det;
  const a = x1 - x0 + g * x1, b = x3 - x0 + k * x3, d = y1 - y0 + g * y1, e = y3 - y0 + k * y3;
  return [a / w, d / w, 0, g / w, b / h, e / h, 0, k / h, 0, 0, 1, 0, x0, y0, 0, 1];
}

// Applique la matrice à un point (contrôle en développement).
function projeter(m, x, y) {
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

const scenes = document.querySelectorAll(".scene");
const geometrie = new WeakMap(); // écran -> { w, h, q } : taille du dessin et coins dans le rendu

function poser(scene) {
  ECRANS[scene.dataset.ecrans].forEach((cfg, i) => {
    const [w, h] = TAILLE[FORMAT[cfg.repos]];
    const q = retrait(cfg.coins, RETRAIT);
    if (import.meta.env.DEV) {
      // contrôle : les 4 coins de l'affiche tombent sur les coins de l'écran
      const m = matrice(w, h, q);
      [[0, 0], [w, 0], [w, h], [0, h]].forEach(([x, y], c) => {
        const [px, py] = projeter(m, x, y);
        console.assert(Math.hypot(px - q[c][0], py - q[c][1]) < 0.01, "coin mal placé", cfg.repos, c);
      });
    }
    const ecran = document.createElement("div");
    ecran.className = "ecran";
    ecran.style.cssText = `width:${w}px;height:${h}px;--i:${i};--decalage:${-i * 1.3}s`;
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
const hero = document.querySelector(".hero");
function echelle() {
  const vw = innerWidth, vh = hero.clientHeight;
  for (const scene of scenes) {
    const k = Math.max(vw / scene.dataset.w, vh / scene.dataset.h);
    scene.style.setProperty("--k", k);
    for (const ecran of scene.querySelectorAll(".ecran")) {
      const { w, h, q } = geometrie.get(ecran);
      ecran.style.zoom = 1 / k;
      ecran.style.transform = `matrix3d(${matrice(w, h, q.map(([x, y]) => [x * k, y * k])).join(",")})`;
    }
  }
}

scenes.forEach(poser);
echelle();
addEventListener("resize", echelle);

// hero sorti de l'écran : ses affiches animées s'arrêtent (hero.css), le reste de la page défile mieux
new IntersectionObserver(([entree]) => hero.classList.toggle("hors-champ", !entree.isIntersecting)).observe(hero);
