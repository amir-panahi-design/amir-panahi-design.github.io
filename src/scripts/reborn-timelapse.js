// Carte Reborn : le timelapse du dessin remplace le portrait.
// Il se lance quand la case est à moitié visible (souris ou tactile), joue une fois et reste sur le dessin fini ;
// il repart du début quand on revient sur la case. Mouvement réduit : pas de vidéo.
// La vidéo se télécharge dès que la page a fini de charger, pour démarrer sans attente.
const video = document.querySelector(".reborn__timelapse");
const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");

if (video) {
  const casePortrait = video.closest(".reborn-case");
  let visible = false;
  let joue = false; // état voulu, comparé à chaque changement pour ne relancer qu'à l'entrée

  const mettreAJour = () => {
    const voulu = !mouvementReduit.matches && visible;
    if (voulu === joue) return;
    joue = voulu;
    casePortrait.classList.remove("joue");
    if (voulu) {
      video.currentTime = 0;
      video.play().catch(() => {}); // lecture refusée : le portrait reste affiché
    } else {
      video.pause();
    }
  };

  // la vidéo ne s'affiche qu'une fois les images vraiment là (pas d'écran noir), et seulement si elle doit jouer
  video.addEventListener("playing", () => {
    if (joue && !video.paused) casePortrait.classList.add("joue");
  });

  // préchargement après le chargement de la page (n'entre pas dans la barre de chargement) ; pas en mode économie de données
  const precharger = () => {
    if (joue || mouvementReduit.matches || navigator.connection?.saveData) return; // déjà lancée : load() la couperait
    video.preload = "auto";
    video.load();
  };
  if (document.readyState === "complete") precharger();
  else addEventListener("load", precharger, { once: true });

  new IntersectionObserver(([entree]) => {
    visible = entree.intersectionRatio >= 0.5;
    mettreAJour();
  }, { threshold: [0, 0.5] }).observe(casePortrait);

  mouvementReduit.addEventListener("change", mettreAJour);
}
