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

  const afficher = () => {
    const p = projets[projet];
    const total = p.vues.length;
    titre.textContent = p.nom;
    infos.textContent = p.info;
    oeuvre.src = p.vues[page];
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
    if (!calme.matches) oeuvre.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 180, easing: "ease-out" });
  };

  const changer = (sens) => {
    const suivante = page + sens;
    if (suivante >= 0 && suivante < projets[projet].vues.length) {
      page = suivante;
    } else {
      const liste = visibles();
      const i = liste.indexOf(projet);
      projet = liste[(i + sens + liste.length) % liste.length];
      page = sens > 0 ? 0 : projets[projet].vues.length - 1;
    }
    afficher();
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
