// US-13 — Service de l'historique des tirages.
// Responsable : Anthony Jose Gonzalez Contreras
//
// L'historique combine deux sources :
//   1. les tirages du fichier JSON du jeu actif (donnees.historique), en lecture seule;
//   2. les tirages faits pendant la démo, ajoutés dans le navigateur (localStorage),
//      avec une clé séparée pour chaque jeu de données.
// Aucune fonction ne permet de modifier ou de supprimer un tirage précis : l'historique
// est non modifiable (TP1/TP2). Seule la réinitialisation des tirages de la démo existe,
// pour rendre les tests répétables.
//
// Contrat (README) :
//   lireHistorique(jeu, historiqueJson)  → tirages JSON + navigateur, du plus récent au plus ancien
//   ajouterTirage(jeu, tirage)           → ajoute un tirage (appelée par US-09 après un tirage)
//   reinitialiserHistorique(jeu)         → efface les tirages ajoutés dans le navigateur pour ce jeu

import { arrondirAuCent } from './calculs.js'

export const STATUTS =['Paye', 'QrEmis', 'Retire', 'Expire', 'Rembourse']

// Libellés affichés pour chaque StatutTirage du TP2.
export const NOMS_STATUTS = {
  Paye: 'Payé',
  QrEmis: 'QR émis',
  Retire: 'Retiré',
  Expire: 'Expiré',
  Rembourse: 'Remboursé',
}

function cleStockage(jeu) {
  return `superstake-historique-${jeu}`
}

// Lit les tirages ajoutés dans le navigateur. Si le contenu est absent, illisible
// ou n'est pas une liste, on repart d'une liste vide au lieu de planter.
function lireTiragesNavigateur(jeu) {
  try {
    const texte = localStorage.getItem(cleStockage(jeu))
    if (!texte) return []
    const liste = JSON.parse(texte)
    return Array.isArray(liste) ? liste : []
  } catch {
    return []
  }
}

// Nombre de tirages ajoutés pendant la démo pour ce jeu (ceux que la réinitialisation efface).
export function compterTiragesNavigateur(jeu) {
  return lireTiragesNavigateur(jeu).length
}

// Date en millisecondes, ou null si la date est absente ou invalide.
export function dateValide(tirage) {
  if (typeof tirage?.date !== 'string') return null
  const temps = new Date(tirage.date).getTime()
  return Number.isNaN(temps) ? null : temps
}

// Retourne tous les tirages du jeu, du plus récent au plus ancien.
// Les tirages dont la date est invalide sont placés à la fin.
export function lireHistorique(jeu, historiqueJson) {
  const tiragesJson = Array.isArray(historiqueJson) ? historiqueJson : []
  const tous = [...tiragesJson, ...lireTiragesNavigateur(jeu)].filter(
    (t) => t && typeof t === 'object',
  )

  return tous
    .map((tirage, ordre) => ({ tirage, ordre, temps: dateValide(tirage) }))
    .sort((a, b) => {
      if (a.temps === null && b.temps === null) return a.ordre - b.ordre
      if (a.temps === null) return 1
      if (b.temps === null) return -1
      // À date égale, le tirage ajouté en dernier passe en premier.
      return b.temps - a.temps || b.ordre - a.ordre
    })
    .map((e) => e.tirage)
}

function montantValide(montant) {
  return typeof montant === 'number' && Number.isFinite(montant) && montant >= 0
}

// Valeur reçue d'un tirage = prix régulier du produit obtenu (critère d'acceptation US-13).
// Si le tirage contient déjà sa valeur (champ valeurRecue), on la garde; sinon, on la calcule
// à partir du package du JSON : produit premium ou produit de base selon le champ premium.
// Retourne null si la valeur ne peut pas être établie (package introuvable, premium absent, prix manquant).
export function valeurRecue(tirage, packages) {
  if (montantValide(tirage?.valeurRecue)) return tirage.valeurRecue
  if (typeof tirage?.premium !== 'boolean') return null
  const pkg = (Array.isArray(packages) ? packages : []).find((p) => p?.id === tirage.packageId)
  const produit = tirage.premium ? pkg?.produitPremium : pkg?.produitBase
  return montantValide(produit?.prixRegulier) ? produit.prixRegulier : null
}

// Bilan de l'historique : total payé et valeur totale reçue.
// Un tirage n'est compté que si son prix payé ET sa valeur reçue sont valides,
// pour que les deux totaux portent sur les mêmes tirages.
export function calculerBilan(tirages, packages) {
  let totalPaye = 0
  let totalRecu = 0
  let nbComptes = 0
  for (const tirage of tirages) {
    const recu = valeurRecue(tirage, packages)
    if (montantValide(tirage?.prixPaye) && recu !== null) {
      totalPaye += tirage.prixPaye
      totalRecu += recu
      nbComptes++
    }
  }
  return {
    totalPaye: arrondirAuCent(totalPaye),
    totalRecu: arrondirAuCent(totalRecu),
    nbComptes,
    nbExclus: tirages.length - nbComptes,
  }
}

// Crée un identifiant unique pour un tirage ajouté pendant la démo (ex. T-D-1764612345678).
function nouvelIdentifiant(existants) {
  let id = `T-D-${Date.now()}`
  let n = 1
  while (existants.some((t) => t.id === id)) {
    id = `T-D-${Date.now()}-${n++}`
  }
  return id
}

// Ajoute un tirage à l'historique du jeu et le retourne (avec son id).
// L'id est créé ici si l'appelant n'en fournit pas.
export function ajouterTirage(jeu, tirage) {
  if (!tirage || typeof tirage !== 'object') {
    throw new Error('ajouterTirage : le tirage doit être un objet.')
  }
  const existants = lireTiragesNavigateur(jeu)
  const nouveau = {
    ...tirage,
    id: tirage.id ?? nouvelIdentifiant(existants),
    date: tirage.date ?? new Date().toISOString(),
  }
  try {
    localStorage.setItem(cleStockage(jeu), JSON.stringify([...existants, nouveau]))
  } catch {
    // Stockage indisponible : le tirage reste affiché sur la page Tirage, mais n'est pas conservé.
  }
  return nouveau
}

// Efface seulement les tirages ajoutés dans le navigateur pour ce jeu.
// Les tirages du fichier JSON ne sont jamais touchés.
export function reinitialiserHistorique(jeu) {
  try {
    localStorage.removeItem(cleStockage(jeu))
  } catch {
    // Stockage indisponible : rien à effacer.
  }
}

// Bonus : télécharge l'historique affiché dans un fichier JSON.
export function exporterHistorique(jeu, tirages) {
  const contenu = JSON.stringify({ jeu, exporteLe: new Date().toISOString(), tirages }, null, 2)
  const url = URL.createObjectURL(new Blob([contenu], { type: 'application/json' }))
  const lien = document.createElement('a')
  lien.href = url
  lien.download = `historique-${jeu}.json`
  lien.click()
  URL.revokeObjectURL(url)
}
