// Visionneuse (composant Visionneuse.astro) : un clic sur un élément data-visio l'ouvre en grand.
// Flèches (ou ← →, ou glisser au doigt) : pages du projet s'il en a plusieurs, sinon projet suivant visible.
const dialogue = document.querySelector(".visio");
const source = document.getElementById("visio-donnees");

if (dialogue && source) {
  const projets = JSON.parse(source.textContent);
  const declencheurs = [...document.querySelectorAll("[data-visio]")];
  const titre = dialogue.querySelector(".visio__titre");
  const infos = dialogue.querySelector(".visio__infos");
  const oeuvre = dialogue.querySelector(".visio__oeuvre");
  const voir = dialogue.querySelector(".visio__voir");
  const compteur = dialogue.querySelector(".visio__compteur");
  const annonce = dialogue.querySelector(".visio__annonce");
  const fermer = dialogue.querySelector(".visio__fermer");
  const calme = matchMedia("(prefers-reduced-motion: reduce)");
  const deux = (n) => String(n).padStart(2, "0");
  let projet = 0;
  let page = 0;

  // projets dans l'ordre de la page ; ceux cachés par un filtre sont sautés
  const visibles = () => [...new Set(declencheurs.filter((d) => !d.closest("[hidden]")).map((d) => Number(d.dataset.visio)))];

  // Glissade : l'image actuelle part d'un côté pendant que la nouvelle arrive de l'autre (sens : 1 = suivante, -1 = précédente).
  // Une copie garde l'ancienne image à l'écran tant que la nouvelle n'est pas chargée.
  let sortante = null;
  let demande = 0;
  const glisser = async (sens, src) => {
    const moi = ++demande;
    if (!sortante) {
      const { left, top, width, height } = oeuvre.getBoundingClientRect();
      sortante = oeuvre.cloneNode();
      sortante.alt = "";
      sortante.decoding = "sync";
      sortante.style.cssText = `position:absolute;left:${left}px;top:${top}px;width:${width}px;height:${height}px;max-width:none;max-height:none`;
      oeuvre.before(sortante);
      oeuvre.style.visibility = "hidden";
    }
    oeuvre.src = src;
    await oeuvre.decode().catch(() => {}); // image introuvable : on affiche quand même son texte
    if (moi !== demande) return; // on est déjà passé à une autre image
    const distance = sens * dialogue.clientWidth;
    const reglages = { duration: 450, easing: "cubic-bezier(.22, 1, .36, 1)" };
    const copie = sortante;
    sortante = null;
    copie.animate({ translate: ["0px", `${-distance}px`] }, reglages).onfinish = () => copie.remove();
    oeuvre.style.visibility = "";
    oeuvre.animate({ translate: [`${distance}px`, "0px"] }, reglages);
  };
  // à l'ouverture : plus rien d'une glissade précédente (visionneuse fermée en plein mouvement)
  const arreterGlissade = () => {
    demande += 1;
    sortante = null;
    for (const image of dialogue.querySelectorAll(".visio__oeuvre")) if (image !== oeuvre) image.remove();
    for (const animation of oeuvre.getAnimations()) animation.cancel();
    oeuvre.style.visibility = "";
  };

  // image d'à côté : page suivante du projet, sinon projet suivant visible
  const voisine = (sens) => {
    if (projets[projet].vues[page + sens]) return { projet, page: page + sens };
    const liste = visibles();
    const autre = liste[(liste.indexOf(projet) + sens + liste.length) % liste.length];
    return { projet: autre, page: sens > 0 ? 0 : projets[autre].vues.length - 1 };
  };

  const afficher = (sens = 0) => {
    const p = projets[projet];
    const total = p.vues.length;
    titre.textContent = p.nom;
    infos.textContent = p.info;
    if (sens && !calme.matches) {
      glisser(sens, p.vues[page]);
    } else {
      arreterGlissade();
      oeuvre.src = p.vues[page];
      if (!calme.matches) oeuvre.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
    }
    oeuvre.alt = total > 1 ? `${p.nom}, ${page + 1} sur ${total}` : p.nom;
    // le lien porte le focus et va disparaître : le focus passe sur « Fermer »
    if (!p.voir && document.activeElement === voir) fermer.focus();
    voir.hidden = !p.voir;
    if (p.voir) voir.href = p.voir;
    if (total > 1) {
      compteur.textContent = `${p.prefixe}${page + 1} / ${total}`;
    } else {
      const liste = visibles();
      compteur.textContent = `${deux(liste.indexOf(projet) + 1)} / ${deux(liste.length)}`;
    }
    annonce.textContent = `${p.nom}, ${compteur.textContent}`;
    // les deux images d'à côté se chargent d'avance, pour que la glissade ne montre pas de vide
    for (const cote of [1, -1]) {
      const v = voisine(cote);
      new Image().src = projets[v.projet].vues[v.page];
    }
  };

  const changer = (sens) => {
    ({ projet, page } = voisine(sens));
    afficher(sens);
  };

  document.addEventListener("click", (e) => {
    const lien = e.target.closest("[data-visio]");
    // Ctrl/Cmd/Maj + clic garde le comportement du lien (ouvrir l'image dans un onglet)
    if (!lien || e.button !== 0 || e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    projet = Number(lien.dataset.visio);
    page = Number(lien.dataset.visioPage ?? 0);
    afficher();
    dialogue.showModal();
  });

  fermer.addEventListener("click", () => dialogue.close());
  for (const fleche of dialogue.querySelectorAll(".visio__fleche")) {
    fleche.addEventListener("click", () => changer(Number(fleche.dataset.sens)));
  }
  // clic sur le voile (hors de l'œuvre et des boutons) : fermer, sauf juste après un glissé
  let glisse = false;
  dialogue.addEventListener("click", (e) => {
    if (glisse) { glisse = false; return; }
    const fond = [dialogue, ...dialogue.querySelectorAll(".visio__haut, .visio__scene, .visio__bas")];
    if (fond.includes(e.target)) dialogue.close();
  });
  dialogue.addEventListener("keydown", (e) => {
    if (e.key === "ArrowRight") { e.preventDefault(); changer(1); }
    if (e.key === "ArrowLeft") { e.preventDefault(); changer(-1); }
  });

  // glisser au doigt (touch-action: pan-y laisse le défilement vertical au navigateur, le geste horizontal arrive ici)
  let depart = null;
  dialogue.addEventListener("pointerdown", (e) => {
    // un geste commencé sur un bouton ou le lien reste un simple appui
    depart = e.pointerType === "mouse" || e.target.closest("button, a") ? null : { x: e.clientX, y: e.clientY };
  });
  dialogue.addEventListener("pointerup", (e) => {
    if (!depart) return;
    const dx = e.clientX - depart.x;
    const dy = e.clientY - depart.y;
    depart = null;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) {
      glisse = true;
      setTimeout(() => { glisse = false; }, 400);
      changer(dx < 0 ? 1 : -1);
    }
  });
  dialogue.addEventListener("pointercancel", () => { depart = null; });
}
