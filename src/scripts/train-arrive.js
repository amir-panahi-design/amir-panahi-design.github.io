// Section « Autres projets » épinglée : au défilement, la rame arrive depuis la gauche et ralentit jusqu'à sa place.
// --arrivee (0 à 1) est posée sur la section ; le CSS en fait le décalage de la rame et des reflets.
// --roue (0 à 7) choisit l'image des encoches : la roue tourne d'un cran chaque fois que la rame avance de --pas-roue.
// Mouvement réduit, ou écran trop bas pour la scène (téléphone à l'horizontale) : pas d'épinglage, rame à sa place.
const section = document.querySelector(".autres");
const mouvementReduit = matchMedia("(prefers-reduced-motion: reduce)");
const IMAGES_ROUE = 8;
const PC = matchMedia("(min-width: 1100px)");
const FIN = 0.92; // la rame est arrivée à 92 % du défilement épinglé : courte pause, puis la page continue (on voit qu'il y a une suite)

if (section) {
  // images du train téléchargées dès la fin du chargement de la page (hors barre de chargement) :
  // en défilant vite, la rame arrivait parfois avant ses images. Celles cachées à cette taille d'écran restent en attente.
  const precharger = () => {
    for (const img of section.querySelectorAll("img[loading=lazy]")) {
      if (getComputedStyle(img).display === "none") continue;
      img.loading = "eager";
      img.decode().catch(() => {}); // image cassée : rien de plus
    }
  };
  if (document.readyState === "complete") precharger();
  else addEventListener("load", precharger, { once: true });

  let image = 0;
  let pas = 0.01; // avance de la rame pour un cran de roue (--pas-roue), relu quand l'écran change
  let derniere = -1;

  const mettreAJour = () => {
    image = 0;
    const { top, height } = section.getBoundingClientRect();
    const course = height - section.firstElementChild.offsetHeight; // durée de l'épinglage
    const avance = course > 0 ? Math.min(1, Math.max(0, -top / course)) : 1;
    const q = Math.min(1, avance / FIN);
    const arrivee = 1 - (1 - q) ** 3; // ralentit en arrivant
    if (arrivee === derniere) return; // rame pas encore partie ou déjà arrivée : rien à redessiner
    derniere = arrivee;
    section.style.setProperty("--arrivee", arrivee.toFixed(4));
    section.style.setProperty("--roue", Math.floor(arrivee / pas) % IMAGES_ROUE);
  };
  const demander = () => {
    if (!image) image = requestAnimationFrame(mettreAJour);
  };

  // hauteur minimale de la scène épinglée : même valeur que --mini en CSS (650 px du cadre 375, 730 du cadre 1280)
  const tient = () => section.clientWidth * (PC.matches ? 730 / 1280 : 650 / 375) <= innerHeight * 1.2;

  const activer = () => {
    const actif = !mouvementReduit.matches && tient();
    section.classList.toggle("roule", actif);
    derniere = -1;
    pas = parseFloat(getComputedStyle(section).getPropertyValue("--pas-roue")) || 0.01;
    if (actif) {
      addEventListener("scroll", demander, { passive: true });
      mettreAJour();
    } else {
      removeEventListener("scroll", demander);
      cancelAnimationFrame(image);
      image = 0;
      section.style.removeProperty("--arrivee");
      section.style.removeProperty("--roue");
    }
  };

  mouvementReduit.addEventListener("change", activer);
  addEventListener("resize", activer); // réévalue aussi si la scène tient dans l'écran
  activer();
}
