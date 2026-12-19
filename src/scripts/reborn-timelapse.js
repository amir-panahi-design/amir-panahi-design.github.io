// Carte Reborn : le timelapse du dessin remplace le portrait.
// Avec une souris : il repart du début à chaque survol et le portrait revient en sortant.
// Sans survol (tactile) : il se lance quand la case entre à l'écran (à moitié visible), s'arrête quand elle en sort.
// Mouvement réduit : pas de vidéo.
const video = document.querySelector(".reborn__timelapse");
const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");
const survol = matchMedia("(hover: hover)");

if (video) {
  const casePortrait = video.closest(".reborn-case");
  let sourisDessus = false;
  let visible = false;
  let joue = false; // état voulu, comparé à chaque changement pour ne relancer qu'à l'entrée

  const mettreAJour = () => {
    const voulu = !mouvementReduit.matches && (survol.matches ? sourisDessus : visible);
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

  casePortrait.addEventListener("pointerenter", (e) => {
    if (e.pointerType !== "mouse") return;
    sourisDessus = true;
    mettreAJour();
  });
  casePortrait.addEventListener("pointerleave", (e) => {
    if (e.pointerType !== "mouse") return;
    sourisDessus = false;
    mettreAJour();
  });

  new IntersectionObserver(([entree]) => {
    visible = entree.intersectionRatio >= 0.5;
    mettreAJour();
  }, { threshold: [0, 0.5] }).observe(casePortrait);

  mouvementReduit.addEventListener("change", mettreAJour);
  survol.addEventListener("change", mettreAJour);
}
