// Apparition au défilement : chaque [data-apparait] glisse en place quand il entre à l'écran
// (délai optionnel via la variable CSS --delai, posée dans le HTML).
const elements = document.querySelectorAll("[data-apparait]");

if (elements.length) {
  const observateur = new IntersectionObserver((entrees) => {
    for (const entree of entrees) {
      if (!entree.isIntersecting) continue;
      entree.target.classList.add("vu");
      observateur.unobserve(entree.target);
    }
  }, { rootMargin: "0px 0px -8% 0px" });

  document.documentElement.classList.add("apparition");
  for (const element of elements) observateur.observe(element);
}
