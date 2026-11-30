// US-09 — Service de tirage.
// Le tirage utilise crypto.getRandomValues() (aléa de qualité cryptographique), jamais Math.random().

// Nombre aléatoire uniforme dans [0, 1) : 0 est possible, 1 ne l'est jamais.
export function nombreAleatoire() {
  const tampon = new Uint32Array(1)
  crypto.getRandomValues(tampon)
  return tampon[0] / 2 ** 32
}

// Retourne true si le tirage donne le produit premium.
// p = 0 → jamais premium ; p = 1 → toujours premium (car tirage < 1 est toujours vrai).
// Le générateur est injectable pour rendre les tests prévisibles.
export function tirerPremium(probabilitePremium, generateur = nombreAleatoire) {
  if (
    typeof probabilitePremium !== 'number' ||
    Number.isNaN(probabilitePremium) ||
    probabilitePremium < 0 ||
    probabilitePremium > 1
  ) {
    throw new RangeError('La probabilité doit être un nombre entre 0 et 1.')
  }
  return generateur() < probabilitePremium
}

// Effectue le tirage d'un package pour un niveau et retourne le produit obtenu.
export function effectuerTirage(pkg, niveau, generateur = nombreAleatoire) {
  const infoNiveau = pkg?.niveaux?.[niveau]
  if (!infoNiveau) {
    throw new Error(`Niveau de mise inconnu : « ${niveau} ».`)
  }
  const premium = tirerPremium(infoNiveau.probabilitePremium, generateur)
  const produit = premium ? pkg.produitPremium : pkg.produitBase
  return { premium, produitObtenu: produit.nom, prixRegulierObtenu: produit.prixRegulier }
}
