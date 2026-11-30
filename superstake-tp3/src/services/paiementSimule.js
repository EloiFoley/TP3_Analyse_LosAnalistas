// US-09 — Paiement simulé (aucun vrai paiement n'est effectué).
// Retourne toujours une promesse { accepte, raison? } ; elle ne rejette jamais.
// Un paiement refusé ne doit JAMAIS produire de tirage : l'appelant doit vérifier `accepte`.

const DELAI_MS = 800

export function payerSimule(montant, { forcerRefus = false, delai = DELAI_MS } = {}) {
  return new Promise((resolve) => {
    setTimeout(() => {
      if (typeof montant !== 'number' || !Number.isFinite(montant) || montant <= 0) {
        resolve({ accepte: false, raison: 'Montant invalide.' })
      } else if (forcerRefus) {
        resolve({ accepte: false, raison: 'Paiement refusé par la banque (simulation).' })
      } else {
        resolve({ accepte: true })
      }
    }, delai)
  })
}
