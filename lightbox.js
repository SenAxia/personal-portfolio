// lightbox.js
const lightbox = document.querySelector(".lightbox");
const grandeImage = lightbox.querySelector("img");
const compteurLightbox = lightbox.querySelector(".lightbox-compteur");
const liens = [...document.querySelectorAll(".lightbox-lien")];   // toutes les images de la galerie   // MODIF EXPLO
let visibles = liens;   // seulement celles que le filtre affiche   // MODIF EXPLO

let actuelle = 0;   // le numéro de l'image affichée (0 pour la première)

// afficher l'image numéro… dans la lightbox
function afficher(numero) {
  if (numero < 0) numero = visibles.length - 1;   // MODIF EXPLO - avant la première : on va à la dernière
  if (numero >= visibles.length) numero = 0;      // MODIF EXPLO - après la dernière : on revient à la première
  actuelle = numero;
  grandeImage.src = visibles[numero].href;   // MODIF EXPLO
  grandeImage.alt = visibles[numero].querySelector("img").alt;   // MODIF EXPLO
  compteurLightbox.textContent = (numero + 1) + " / " + visibles.length;   // MODIF EXPLO
}

// clic sur une image de la galerie : on ouvre la lightbox sur cette image
liens.forEach(function (lien) {   // MODIF EXPLO
  lien.addEventListener("click", function (event) {
    event.preventDefault();         // on n'ouvre pas l'image seule…
    visibles = liens.filter((l) => !l.closest("li").hidden);   // MODIF EXPLO - on respecte le filtre
    lightbox.classList.toggle("seule", visibles.length < 2);   // MODIF EXPLO
    afficher(visibles.indexOf(lien));   // MODIF EXPLO - …on la met dans la lightbox
    lightbox.showModal();           // et on ouvre la lightbox
    lightbox.focus();               // MODIF EXPLO - pas de contour sur CLOSE à l'ouverture
    cacherPage();                   // MODIF EXPLO
  });
});

// les flèches à l'écran
lightbox.querySelector(".lightbox-precedent").addEventListener("click", function () {
  afficher(actuelle - 1);
});

lightbox.querySelector(".lightbox-suivant").addEventListener("click", function () {
  afficher(actuelle + 1);
});

// les flèches du clavier
lightbox.addEventListener("keydown", function (event) {
  if (event.key === "ArrowLeft") afficher(actuelle - 1);
  if (event.key === "ArrowRight") afficher(actuelle + 1);
});

// fermer en cliquant à côté de l'image (pour Safari, qui ne connaît pas closedby)
lightbox.addEventListener("click", function (event) {
  if (event.target === lightbox) lightbox.close();
});

// ---------- MODIF EXPLO : tout ce qui suit est nouveau ----------

// sur tablette et mobile, un fond blanc cache la page sous les barres de Safari
function cacherPage() {
  const fond = document.querySelector(".menu-fond");
  if (fond) fond.style.top = (window.scrollY - 150) + "px";
  document.documentElement.classList.add("lightbox-ouverte");
}

lightbox.addEventListener("close", function () {
  document.documentElement.classList.remove("lightbox-ouverte");
});

// glisser vers la gauche ou la droite pour changer d'image
let departX = null;
let departY = null;

lightbox.addEventListener("touchstart", function (event) {
  const unDoigt = event.touches.length === 1;   // deux doigts : on zoome, on ne change pas d'image
  departX = unDoigt ? event.touches[0].clientX : null;
  departY = unDoigt ? event.touches[0].clientY : null;
}, { passive: true });

lightbox.addEventListener("touchend", function (event) {
  if (departX === null || visibles.length < 2) return;
  const x = event.changedTouches[0].clientX - departX;
  const y = event.changedTouches[0].clientY - departY;
  departX = null;
  if (Math.abs(x) < 50 || Math.abs(x) < Math.abs(y)) return;   // trop court, ou plutôt vertical
  afficher(x < 0 ? actuelle + 1 : actuelle - 1);
});

// la page ne défile pas derrière la lightbox
lightbox.addEventListener("wheel", function (event) {
  event.preventDefault();
}, { passive: false });

lightbox.addEventListener("touchmove", function (event) {
  if (event.touches.length === 1 && window.visualViewport.scale === 1) event.preventDefault();
}, { passive: false });
