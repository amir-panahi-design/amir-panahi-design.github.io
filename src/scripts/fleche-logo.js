// Flèche du logo : au lieu de sauter à « À propos », la page part doucement, accélère, puis se pose.
// Un coup de molette ou un toucher pendant le trajet rend la main ; mouvement réduit : saut direct.
const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");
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
