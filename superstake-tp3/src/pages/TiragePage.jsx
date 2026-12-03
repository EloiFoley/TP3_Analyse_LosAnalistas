// US-09 — Tirage après paiement confirmé
// Page développée par Facundo Alejandro Saenz Figueroa.
// Règles : le tirage part uniquement du clic (jamais d'un useEffect) ; le bouton est désactivé dès
// le premier clic ; un paiement refusé ne produit aucun tirage.
import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useDonnees } from '../context/DonneesContext.jsx'
import {
  NIVEAUX,
  NOMS_NIVEAUX,
  estOffert,
  estPackageValide,
  formaterArgent,
  formaterPourcentage,
  prixPaye,
} from '../services/calculs.js'
import { effectuerTirage } from '../services/tirageService.js'
import { payerSimule } from '../services/paiementSimule.js'
import { ajouterTirage } from '../services/historiqueService.js'

function TirageContenu({ packageId, niveau }) {
  const { donnees, jeu } = useDonnees()
  const [etat, setEtat] = useState('attente') // attente | paiement | termine | refuse
  const [resultat, setResultat] = useState(null)
  const [raisonRefus, setRaisonRefus] = useState('')
  const [simulerRefus, setSimulerRefus] = useState(false)
  const verrou = useRef(false) // bloque les doubles clics avant même le re-rendu

  const pkg = (donnees?.packages ?? []).find((p) => p.id === packageId)

  if (!pkg) {
    return (
      <section>
        <h1>Tirage</h1>
        <p className="message-erreur" role="alert">
          Package introuvable : « {packageId} ».
        </p>
        <Link to="/packages">Retour aux packages</Link>
      </section>
    )
  }

  if (!NIVEAUX.includes(niveau)) {
    return (
      <section>
        <h1>Tirage — {pkg.nom}</h1>
        <p className="message-erreur" role="alert">
          Niveau de mise inconnu : « {niveau} ». Niveaux possibles : Standard ou Boosté.
        </p>
        <Link to={`/chances/${pkg.id}`}>Choisir un niveau</Link>
      </section>
    )
  }

  if (!estPackageValide(pkg) || !estOffert(pkg)) {
    return (
      <section>
        <h1>Tirage — {pkg.nom}</h1>
        <p className="message-erreur" role="alert">
          Ce package n'est pas disponible pour un tirage.
        </p>
        <Link to="/packages">Retour aux packages</Link>
      </section>
    )
  }

  const prix = prixPaye(pkg, niveau)
  const probabilite = pkg.niveaux[niveau].probabilitePremium

  async function lancer() {
    if (verrou.current) return
    verrou.current = true
    setEtat('paiement')
    setRaisonRefus('')

    const paiement = await payerSimule(prix, { forcerRefus: simulerRefus })
    if (!paiement.accepte) {
      setRaisonRefus(paiement.raison ?? 'Paiement refusé.')
      setEtat('refuse')
      verrou.current = false // aucun tirage n'a eu lieu : on peut réessayer
      return
    }

    const tirage = effectuerTirage(pkg, niveau)
    setResultat({ ...tirage, prix })
    setEtat('termine')
    if (typeof ajouterTirage === 'function') {
      ajouterTirage(jeu, {
        date: new Date().toISOString(),
        packageId: pkg.id,
        packageNom: pkg.nom,
        niveau,
        prixPaye: prix,
        produitObtenu: tirage.produitObtenu,
        premium: tirage.premium,
        statut: 'QrEmis',
      })
    }
  }

  const bloque = etat === 'paiement' || etat === 'termine'

  return (
    <section>
      <h1>Tirage — {pkg.nom}</h1>
      <p>
        Niveau {NOMS_NIVEAUX[niveau]} · Prix : {formaterArgent(prix)} · Chance de produit premium :{' '}
        {formaterPourcentage(probabilite)}
      </p>

      {etat !== 'termine' && (
        <>
          <label>
            <input
              type="checkbox"
              checked={simulerRefus}
              disabled={bloque}
              onChange={(e) => setSimulerRefus(e.target.checked)}
            />{' '}
            Simuler un paiement refusé
          </label>
          <p>
            <button type="button" onClick={lancer} disabled={bloque}>
              {etat === 'paiement' ? 'Paiement en cours…' : `Payer ${formaterArgent(prix)} et tirer`}
            </button>
          </p>
        </>
      )}

      {etat === 'refuse' && (
        <p className="message-erreur" role="alert">
          {raisonRefus} Aucun tirage n'a été effectué.
        </p>
      )}

      {etat === 'termine' && resultat && (
        <div role="status">
          <h2>{resultat.premium ? 'Félicitations, produit premium !' : 'Produit de base obtenu'}</h2>
          <p>{resultat.produitObtenu}</p>
          <p>
            <Link to="/historique">Voir mon historique</Link>
          </p>
        </div>
      )}
    </section>
  )
}

// Le key remet l'état à zéro quand l'URL change (autre package ou autre niveau).
function TiragePage() {
  const { packageId, niveau } = useParams()
  return <TirageContenu key={`${packageId}/${niveau}`} packageId={packageId} niveau={niveau} />
}

export default TiragePage
