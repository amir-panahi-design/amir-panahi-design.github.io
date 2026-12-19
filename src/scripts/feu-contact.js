// Section contact : le feu piéton est rouge, puis passe au vert quand on arrive sur la section (une seule fois).
// Sans JS ou en mouvement réduit, il reste vert (l'état final de la maquette).
const section = document.querySelector(".contact");
const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");

if (section && !mouvementReduit.matches && "IntersectionObserver" in window) {
  section.classList.add("attend");
  const observateur = new IntersectionObserver(
    ([entree]) => {
      if (!entree.isIntersecting) return;
      observateur.disconnect();
      // petit délai : on voit le rouge avant le changement
      setTimeout(() => section.classList.replace("attend", "passe"), 450);
    },
    { threshold: 0.45 },
  );
  observateur.observe(section);
}
