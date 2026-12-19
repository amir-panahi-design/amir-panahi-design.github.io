// Page « Tous les projets » : mosaïque façon Pinterest et filtres par métier.
// La grille a des lignes de 1 px ; chaque tuile en couvre autant que sa hauteur (plus l'écart),
// et grid-auto-flow: dense la pose dans la première place libre, colonne la plus haute d'abord.
const grille = document.querySelector(".mosaique");
const boutons = document.querySelectorAll(".filtre");

if (grille) {
  const tuiles = [...grille.querySelectorAll(".tuile")];

  const ranger = (tuile) => {
    if (tuile.hidden) return;
    const ecart = parseFloat(getComputedStyle(tuile).marginBottom) || 0;
    tuile.style.gridRowEnd = `span ${Math.ceil(tuile.getBoundingClientRect().height + ecart)}`;
  };

  grille.classList.add("rangee");
  // la hauteur d'une tuile change avec la largeur de l'écran et le chargement des polices
  const observateur = new ResizeObserver((entrees) => {
    for (const entree of entrees) ranger(entree.target);
  });
  for (const tuile of tuiles) observateur.observe(tuile);

  for (const bouton of boutons) {
    bouton.addEventListener("click", () => {
      const filtre = bouton.dataset.filtre;
      for (const autre of boutons) autre.setAttribute("aria-pressed", String(autre === bouton));
      for (const tuile of tuiles) {
        tuile.hidden = filtre !== "tout" && tuile.dataset.metier !== filtre;
        tuile.classList.add("vu"); // une tuile qui revient ne refait pas son apparition
      }
    });
  }
}
