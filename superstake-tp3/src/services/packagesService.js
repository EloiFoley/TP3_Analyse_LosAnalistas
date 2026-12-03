// US-04 — Voir les packages de ma région
// Responsable : Aleck Santiago Pinilla Pulido
// Logique de filtrage séparée de la page pour pouvoir la vérifier seule.
import { estOffert, estPackageValide } from './calculs.js'

// Liste des régions du jeu de données. Retourne [] si le champ est absent ou mal formé.
export function listerRegions(donnees) {
  if (!Array.isArray(donnees?.regions)) return []
  return donnees.regions.filter((r) => typeof r === 'string' && r.trim() !== '')
}

// Région affichée au départ : celle de l'URL si elle existe, sinon celle du joueur,
// sinon la première région de la liste.
export function regionInitiale(donnees, regionUrl) {
  if (regionUrl) return regionUrl
  const regions = listerRegions(donnees)
  const regionJoueur = donnees?.joueur?.region
  if (regions.includes(regionJoueur)) return regionJoueur
  return regions[0] ?? ''
}

// Packages offerts dans une région.
// Un package est affiché seulement si :
//   1. son champ regions est une liste qui contient la région;
//   2. ses données sont valides (vérifié AVANT estOffert, sinon un prix manquant ferait planter le calcul);
//   3. il est offert (publié et valeur moyenne >= prix payé aux deux niveaux).
export function packagesOfferts(donnees, region) {
  const packages = Array.isArray(donnees?.packages) ? donnees.packages : []
  return packages.filter(
    (pkg) =>
      Array.isArray(pkg?.regions) &&
      pkg.regions.includes(region) &&
      estPackageValide(pkg) &&
      estOffert(pkg),
  )
}
