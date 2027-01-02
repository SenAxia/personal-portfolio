// Tout est dans une fonction pour ne pas gêner les autres scripts de la page
(() => {

// Les pages du menu, dans le MÊME ordre que .nav-pages
const FR = document.documentElement.lang === 'fr';   // les pages -fr.html sont en lang="fr"
const PAGES = FR ? [
  ['PROJETS', 'index-fr.html'],
  ['EXPLORATIONS', 'exploration-fr.html'],
  ['À PROPOS', 'apropos-fr.html'],
  ['CONTACT', 'contact-fr.html'],
] : [
  ['WORK', 'index.html'],
  ['EXPLORATIONS', 'exploration.html'],
  ['ABOUT', 'apropos.html'],
  ['CONTACT', 'contact.html'],
];
const FERMER = FR ? 'FERMER' : 'CLOSE';
const FILTRER = FR ? 'FILTRES' : 'FILTERS';

// EN et FR : les mêmes liens qu'en haut de la page, vers cette page dans l'autre langue
const [lienEN, lienFR] = [...document.querySelectorAll('.nav-languages a')].map((a) => a.getAttribute('href'));

const DUREE = 900;                                  // durée totale, en ms
const COURBE = 'cubic-bezier(0.65, 0, 0.35, 1)';

const titre = document.querySelector('h1');         // le même mot que dans le menu
const liensNav = [...document.querySelectorAll('.nav-pages a')];
const pageActuelle = liensNav.findIndex((a) => a.hasAttribute('aria-current'));
const petitEcran = window.matchMedia('(max-width: 1024px)');
const mouvementReduit = window.matchMedia('(prefers-reduced-motion: reduce)');

// 1. Crée le bouton MENU et le menu
document.documentElement.classList.add('avec-menu');
document.body.insertAdjacentHTML('beforeend', `
  <button type="button" class="menu-bouton" aria-haspopup="dialog">MENU</button>
  <div class="barre-safari" aria-hidden="true"></div>
  <div class="menu-fond" aria-hidden="true"></div>
  <dialog class="menu" aria-label="Menu" tabindex="-1" data-lenis-prevent>
    <button type="button" class="menu-fermer">${FERMER}</button>
    <ul class="menu-pages">
      ${PAGES.map(([nom, url], i) => `
        <li><a href="${url}" ${i === pageActuelle ? 'aria-current="page"' : ''}>${nom}</a></li>
      `).join('')}
    </ul>
    <div class="menu-bas">
      <p>DAGBA PRÉCIEUX ©2026</p>
      <div class="menu-langues">
        <a href="${lienFR}" lang="fr">FR</a>
        <a href="${lienEN}" lang="en">EN</a>
      </div>
    </div>
  </dialog>
`);

const menu = document.querySelector('.menu');
const fond = document.querySelector('.menu-fond');   // gris sous les barres de Safari
const DEBORD = 150;                                 // de combien il dépasse de l'écran, en px
const liens = [...menu.querySelectorAll('.menu-pages a')];
const lienActuel = liens[pageActuelle];
let animations = [];
let ouvert = false;

// 2. Position de la ligne sur laquelle les lettres sont posées
function ligneDeBase(element) {
  const repere = document.createElement('span');
  repere.style.cssText = 'display:inline-block;width:0;height:0';
  element.append(repere);
  const y = repere.getBoundingClientRect().bottom;
  repere.remove();
  return y;
}

// 3. Prépare toutes les animations ; elles finissent en même temps, donc on peut les inverser
function animer(element, images, delai, duree, courbe = COURBE) {
  animations.push(element.animate(images, {
    delay: delai,
    duration: duree,
    endDelay: DUREE - delai - duree,
    easing: courbe,
    fill: 'both',
  }));
}

function preparer() {
  animations.forEach((a) => a.cancel());
  animations = [];

  // le panneau gris monte depuis le bas
  animer(menu, { clipPath: ['inset(100% 0 0 0)', 'inset(0 0 0 0)'] }, 0, 700);

  // le fond de page monte exactement au même rythme, et dépasse en haut et en bas
  fond.style.top = `${window.scrollY - DEBORD}px`;
  animer(fond, { clipPath: [`inset(${DEBORD + menu.offsetHeight}px 0 0 0)`, `inset(${DEBORD}px 0 0 0)`] }, 0, 700);

  // les autres liens apparaissent de bas en haut, après le passage du titre
  liens.filter((lien) => lien !== lienActuel || !titre).reverse().forEach((lien, i) => {
    animer(lien, { opacity: [0, 1], transform: ['translateY(20px)', 'none'] }, 540 + i * 40, 240, 'ease-out');
  });
  animer(menu.querySelector('.menu-bas'), { opacity: [0, 1] }, 450, 400, 'ease-out');

  if (!titre || !lienActuel) return;

  // le lien de la page part de la place exacte du titre
  const echelle = parseFloat(getComputedStyle(titre).fontSize) / parseFloat(getComputedStyle(lienActuel).fontSize);
  const cadreTitre = titre.getBoundingClientRect();
  const cadreLien = lienActuel.getBoundingClientRect();
  const baseLien = ligneDeBase(lienActuel);
  const x = cadreTitre.right - cadreLien.right;
  const y = ligneDeBase(titre) - baseLien;

  lienActuel.style.transformOrigin = `100% ${baseLien - cadreLien.top}px`;

  animer(lienActuel, { transform: [`translate(${x}px, ${y}px) scale(${echelle})`, 'none'] }, 120, 780);
}

// 4. Ouvrir et fermer
// une fois le menu entièrement ouvert, le fond de la page devient gris aussi
async function remplirFond() {
  const enCours = animations;
  try {
    await Promise.all(enCours.map((a) => a.finished));
    if (!ouvert || enCours !== animations) return;
    document.documentElement.classList.add('menu-plein');
    // tout est en place : on retire les animations pour que Safari voie un gris normal
    enCours.forEach((a) => a.cancel());
    animations = [];
  } catch { /* animation annulée : rien à faire */ }
}

function ouvrir() {
  document.documentElement.classList.add('menu-ouvert');
  menu.showModal();
  menu.focus();                 // pas de contour sur CLOSE à l'ouverture
  ouvert = true;
  preparer();
  if (mouvementReduit.matches) animations.forEach((a) => a.finish());
  remplirFond();
}

function terminer() {
  ouvert = false;
  document.documentElement.classList.remove('menu-plein', 'menu-ouvert');
  animations.forEach((a) => a.cancel());
  animations = [];
  if (menu.open) menu.close();
}

async function basculer() {
  if (mouvementReduit.matches) return terminer();

  // menu bien ouvert : on remesure, au cas où l'écran a changé de taille
  if (ouvert && animations.every((a) => a.playState === 'finished')) {
    preparer();
    animations.forEach((a) => a.finish());
  }

  ouvert = !ouvert;
  document.documentElement.classList.remove('menu-plein');
  const enCours = animations;
  enCours.forEach((a) => a.reverse());
  if (ouvert) remplirFond();
  try {
    await Promise.all(enCours.map((a) => a.finished));
    if (!ouvert && enCours === animations) terminer();
  } catch { /* animation annulée : rien à faire */ }
}

// la page ne défile pas derrière le menu
['touchmove', 'wheel'].forEach((geste) => {
  menu.addEventListener(geste, (e) => e.preventDefault(), { passive: false });
});

document.querySelector('.menu-bouton').addEventListener('click', ouvrir);
menu.querySelector('.menu-fermer').addEventListener('click', basculer);

// touche Échap : ferme avec la même animation
menu.addEventListener('cancel', (e) => {
  e.preventDefault();
  if (ouvert) basculer();
});

// lien vers une autre page : on la prévient qu'on arrive depuis le menu
let viaMenu = false;
liens.forEach((lien) => {
  lien.addEventListener('click', (e) => {
    if (lien === lienActuel || e.metaKey || e.ctrlKey || e.shiftKey) return;
    sessionStorage.setItem('depuis-menu', '1');
    viaMenu = true;
  });
});

// menu.css demande au navigateur de garder l'ancienne page à l'écran le temps que
// la nouvelle s'affiche ; ici on le refuse pour tous les liens qui ne sont pas dans le menu
window.addEventListener('pageswap', (e) => {
  if (!viaMenu) e.viewTransition?.skipTransition();
});

// lien de la page où l'on est déjà : on ferme simplement
lienActuel?.addEventListener('click', (e) => {
  e.preventDefault();
  if (ouvert) basculer();
});

// écran redevenu large, ou retour arrière du navigateur : menu fermé
petitEcran.addEventListener('change', (e) => {
  if (!e.matches) terminer();
});
window.addEventListener('pageshow', (e) => {
  viaMenu = false;
  if (e.persisted) terminer();
});

// 5. Arrivée depuis le menu d'une autre page : il est déjà ouvert, puis se referme ici
async function arriver() {
  sessionStorage.removeItem('depuis-menu');
  const racine = document.documentElement;
  if (!racine.classList.contains('depuis-menu')) return;

  if (petitEcran.matches && !mouvementReduit.matches) {
    // les lettres du menu sont dans menu.css : on les attend (quelques ms) avant d'afficher,
    // sinon les mots disparaissent pendant une image
    await Promise.race([
      Promise.all([document.fonts.load('48px MenuTitre'), document.fonts.load('14px MenuTexte')]),
      new Promise((fin) => setTimeout(fin, 400)),
    ]).catch(() => {});

    // le menu ouvert, identique à la page précédente
    ouvrir();
    animations.forEach((a) => a.finish());
    document.activeElement.blur();
    racine.classList.remove('depuis-menu');

    // un instant d'attente : le menu ouvert est affiché avant de bouger
    setTimeout(() => {
      if (ouvert) basculer();
    }, 60);
  } else {
    racine.classList.remove('depuis-menu');
  }
}
arriver();

// 6. Bouton FILTERS sur mobile, seulement si la page a de vrais filtres
const filtres = document.querySelector('.main-filter');
if (filtres?.querySelector('button')) {
  const boutonFiltres = document.createElement('button');
  boutonFiltres.type = 'button';
  boutonFiltres.className = 'filtres-bouton';
  boutonFiltres.textContent = FILTRER;
  filtres.before(boutonFiltres);

  const montrer = (visible) => {
    filtres.classList.toggle('ouvert', visible);
    boutonFiltres.setAttribute('aria-expanded', String(visible));
    boutonFiltres.textContent = visible ? FERMER : FILTRER;
  };
  montrer(false);

  boutonFiltres.addEventListener('click', () => {
    montrer(!filtres.classList.contains('ouvert'));
  });

  // toucher en dehors du panneau le referme
  document.addEventListener('click', (e) => {
    if (!filtres.contains(e.target) && e.target !== boutonFiltres) montrer(false);
  });
}

})();
