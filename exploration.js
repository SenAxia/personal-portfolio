// Page Explorations : la grille et les filtres, comme sur la page Projects
(() => {

// ---------- GRILLE ----------
const grille = document.querySelector('.main-middle');
grille.style.gridAutoRows = '1px';

// Chaque image occupe autant de lignes de 1px que sa hauteur
const observer = new ResizeObserver((entries) => {
  for (const { target } of entries) {
    target.style.gridRowEnd = `span ${Math.ceil(target.getBoundingClientRect().height)}`;
  }
});

grille.querySelectorAll('li').forEach((li) => observer.observe(li));

// ---------- FILTRES ----------
const groupe = document.querySelector('.main-filter');
const boutons = [...groupe.querySelectorAll('button')];
const images = document.querySelectorAll('.main-middle > li');

let survole = null;      // tag sous la souris
let focus = null;        // tag atteint au clavier
let selectionne = null;  // tag cliqué

// A. Crée les couches de chaque tag à partir de son texte
boutons.forEach((bouton) => {
  const texte = bouton.textContent.trim();
  bouton.setAttribute('aria-label', texte);
  bouton.replaceChildren(...['taille', 'base', 'fill'].map((nom) => {
    const couche = document.createElement('span');
    couche.className = nom;
    couche.textContent = texte;
    couche.setAttribute('aria-hidden', 'true');
    return couche;
  }));
});

// B. Déplace le bloc noir vers le tag survolé, sinon focus clavier, sinon sélectionné
function afficher() {
  const porteur = survole || focus || selectionne;
  const cadres = boutons.map((bouton) => bouton.getBoundingClientRect());

  // aucun porteur : le bloc recouvre tous les tags, même ceux qui dépassent
  const bloc = porteur ? porteur.getBoundingClientRect() : {
    top: Math.min(...cadres.map((c) => c.top)),
    right: Math.max(...cadres.map((c) => c.right)),
    bottom: Math.max(...cadres.map((c) => c.bottom)),
    left: Math.min(...cadres.map((c) => c.left)),
  };

  boutons.forEach((bouton, i) => {
    const tag = cadres[i];
    const haut = bloc.top - tag.top;
    const droite = tag.right - bloc.right;
    const bas = tag.bottom - bloc.bottom;
    const gauche = bloc.left - tag.left;
    bouton.querySelector('.fill').style.clipPath =
      `inset(${haut}px ${droite}px ${bas}px ${gauche}px round 5px)`;
    bouton.setAttribute('aria-pressed', String(bouton === selectionne));
  });
}

// C. Survol à la souris : on ignore le tactile
groupe.addEventListener('pointerover', (e) => {
  const bouton = e.target.closest('button');
  if (e.pointerType === 'touch' || !bouton || bouton === survole) return;
  survole = bouton;
  afficher();
});

// Remise à zéro seulement quand la souris quitte tout le groupe
groupe.addEventListener('pointerleave', () => {
  survole = null;
  afficher();
});

// D. Clavier
groupe.addEventListener('focusin', (e) => {
  if (!e.target.matches(':focus-visible')) return;
  focus = e.target;
  afficher();
});

groupe.addEventListener('focusout', () => {
  focus = null;
  afficher();
});

// E. Clic : sélectionne et filtre ; recliquer réaffiche tout
groupe.addEventListener('click', (e) => {
  const bouton = e.target.closest('button');
  if (!bouton) return;
  selectionne = selectionne === bouton ? null : bouton;
  images.forEach((image) => {
    const tags = (image.dataset.tags || '').split(' ');
    image.hidden = selectionne !== null && !tags.includes(selectionne.dataset.filtre);
  });
  afficher();
});

// Recalcule la position du bloc si la largeur du groupe change
new ResizeObserver(afficher).observe(groupe);

})();
