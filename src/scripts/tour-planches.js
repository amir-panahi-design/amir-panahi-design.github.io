// Carte Kamakura épinglée : au défilement, les planches tournent en boucle, toutes au même rythme.
// Boucle = les places de la maquette (du fond, en haut à gauche, jusqu'à la couverture devant, en bas à gauche).
// Celle de devant glisse vers la gauche jusqu'à sortir, puis revient par la gauche en haut, derrière les autres,
// le tout en un cran. Chaque cran de défilement = une place pour tout le monde.
// Places = positions de la maquette (variables --x, --y, --w, --h, --r, --o des .feuille, suffixe m sur mobile).
const carte = document.querySelector(".projet--kamakura");
const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");
const pc = matchMedia("(min-width: 1100px)");
const proprietes = ["--tx", "--ty", "--s", "--rr", "--oo", "--op", "--z"];

if (carte) {
  const collant = carte.querySelector(".projet__collant");
  const toutes = [...carte.querySelectorAll(".feuille")];
  let feuilles = [];
  let places = [];
  let haut = 0;
  let gauche = 0; // bord gauche de l'écran, en unités de maquette (repère de la cascade)
  let course = 0;
  let dernier = -1;
  let image = 0;

  const nombre = (el, nom) => parseFloat(getComputedStyle(el).getPropertyValue(nom));

  const melange = (a, b, f) => a + (b - a) * f;

  const mesurer = () => {
    const m = pc.matches ? "" : "m";
    feuilles = toutes.filter((f) => getComputedStyle(f).display !== "none");
    places = feuilles.map((f) => {
      const [x, y, w, h, r, o] = ["x", "y", "w", "h", "r", "o"].map((k) => nombre(f, `--${k}${m}`));
      return { cx: x + w / 2, cy: y + h / 2, w, h, taille: Math.sqrt(w * h), r, o };
    });
    haut = parseFloat(getComputedStyle(collant).top) || 0;
    const cadre = carte.querySelector(".cascade").getBoundingClientRect();
    const unite = carte.querySelector(".projet__scene").offsetWidth / (pc.matches ? 1280 : 375);
    gauche = unite > 0 ? -cadre.left / unite : 0;
    // course de l'épinglage, limitée à ce qui reste défilable (si la carte est en bas de page)
    const debut = carte.getBoundingClientRect().top + scrollY - haut;
    const reste = document.documentElement.scrollHeight - innerHeight - debut;
    course = Math.max(0, Math.min(carte.offsetHeight - collant.offsetHeight, reste));
    tour = feuilles.length ? boucle() : [];
    dernier = -1;
  };

  // la boucle n'a que les places de la maquette : toutes restent occupées, pas de trou dans la pile.
  // Le passage de devant au fond se fait dans un seul cran, par deux points hors de l'écran à gauche.
  const boucle = () => {
    const devant = places[places.length - 1];
    const fond = places[0];
    // demi-diagonale d'une planche de taille T (rotation comprise) : au plus 0,73 T pour ces formats
    const dehors = (p) => gauche - 0.73 * p.taille - 40;
    sortie = { cx: dehors(devant), cy: devant.cy - 60, taille: devant.taille, r: devant.r - 6, o: devant.o };
    retour = { cx: dehors(fond), cy: fond.cy - 40, taille: fond.taille, r: fond.r, o: fond.o };
    return places.map((p, j) => ({ ...p, z: j + 1 }));
  };
  let tour = [];
  let sortie = null;
  let retour = null;

  // courbe de Catmull-Rom : passe par chaque place, sans à-coup d'une place à l'autre
  const courbe = (a, b, c, d, f) =>
    0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f * f * f);

  const vers = (p, q, f) => ({ cx: melange(p.cx, q.cx, f), cy: melange(p.cy, q.cy, f), taille: melange(p.taille, q.taille, f), r: melange(p.r, q.r, f), o: melange(p.o, q.o, f) });
  const SORT = 0.4; // fraction du cran où la planche de devant atteint le point de sortie
  const REVIENT = 0.6; // fraction où elle repart du point de retour

  // état de la planche i quand le tour en est à t (0 à m places parcourues)
  const etat = (i, t) => {
    const m = tour.length;
    const pos = (i + t) % m;
    const k = Math.floor(pos);
    const f = pos - k;
    const moi = places[i];
    let p;
    let z;
    if (k === m - 1) {
      // devant -> sortie (accélère), sortie -> retour (hors champ), retour -> fond (ralentit), toujours derrière dès la sortie
      if (f < SORT) p = vers(tour[m - 1], sortie, (f / SORT) ** 2);
      else if (f < REVIENT) p = vers(sortie, retour, (f - SORT) / (REVIENT - SORT));
      else p = vers(retour, tour[0], 1 - (1 - (f - REVIENT) / (1 - REVIENT)) ** 2);
      z = f < SORT ? m : 1;
    } else {
      const pt = (j) => (j < 0 ? retour : j >= m ? sortie : tour[j]);
      const [a, b, c, d] = [k - 1, k, k + 1, k + 2].map(pt);
      p = { cx: courbe(a.cx, b.cx, c.cx, d.cx, f), cy: courbe(a.cy, b.cy, c.cy, d.cy, f), taille: melange(b.taille, c.taille, f), r: melange(b.r, c.r, f), o: melange(b.o, c.o, f) };
      z = f < 0.5 ? b.z : c.z; // l'ordre change à mi-chemin, en même temps pour toutes
    }
    return { tx: p.cx - moi.cx, ty: p.cy - moi.cy, s: p.taille / moi.taille, rr: p.r, oo: p.o, op: 1, z };
  };

  // Lissage : le tour affiché (vu) rattrape le tour voulu par le défilement, image par image.
  // Toutes les propriétés, ordre de pile compris, viennent du même instant du tour : pas de planche
  // qui coupe en ligne droite ni qui passe devant en retard quand on défile vite.
  const LISSAGE = 0.11; // s : constante de temps du rattrapage
  let vu = -1;
  let avantImage = 0;

  const voulu = () => {
    const avance = course > 0 ? Math.min(1, Math.max(0, (haut - carte.getBoundingClientRect().top) / course)) : 0;
    return avance * tour.length;
  };

  const dessiner = (t) => {
    if (t === dernier) return;
    dernier = t;
    feuilles.forEach((feuille, i) => {
      const e = etat(i, t);
      feuille.style.setProperty("--tx", e.tx.toFixed(2));
      feuille.style.setProperty("--ty", e.ty.toFixed(2));
      feuille.style.setProperty("--s", e.s.toFixed(4));
      feuille.style.setProperty("--rr", `${e.rr.toFixed(2)}deg`);
      feuille.style.setProperty("--oo", e.oo.toFixed(3));
      feuille.style.setProperty("--op", e.op.toFixed(3));
      feuille.style.setProperty("--z", String(e.z));
    });
  };

  const mettreAJour = (maintenant) => {
    image = 0;
    if (!feuilles.length) return;
    const cible = voulu();
    const { top, bottom } = carte.getBoundingClientRect();
    if (bottom < 0 || top > innerHeight) vu = cible; // hors de l'écran : inutile de rejouer le tour
    const dt = avantImage ? Math.min(0.1, (maintenant - avantImage) / 1000) : 0;
    avantImage = maintenant;
    vu = vu < 0 ? cible : vu + (cible - vu) * (1 - Math.exp(-dt / LISSAGE));
    if (Math.abs(cible - vu) < 0.0005) vu = cible;
    dessiner(vu);
    if (vu !== cible) image = requestAnimationFrame(mettreAJour);
    else avantImage = 0;
  };

  // mesure ou redimensionnement : on se place directement, sans lissage
  const placer = () => {
    if (!feuilles.length) return;
    vu = voulu();
    dessiner(vu);
  };

  const demander = () => {
    if (!image) image = requestAnimationFrame(mettreAJour);
  };

  const reinitialiser = () => {
    cancelAnimationFrame(image);
    image = 0;
    avantImage = 0;
    for (const feuille of toutes) for (const p of proprietes) feuille.style.removeProperty(p);
  };

  const activer = () => {
    const actif = !mouvementReduit.matches;
    carte.classList.toggle("tourne", actif);
    reinitialiser();
    if (actif) {
      mesurer();
      placer();
      addEventListener("scroll", demander, { passive: true });
    } else {
      removeEventListener("scroll", demander);
    }
  };

  const remesurer = () => {
    if (!carte.classList.contains("tourne")) return;
    reinitialiser();
    mesurer();
    placer();
  };

  activer();
  mouvementReduit.addEventListener("change", activer);
  pc.addEventListener("change", remesurer);
  addEventListener("resize", remesurer);
  addEventListener("load", remesurer); // les images chargées peuvent décaler la page
}
