// US-13 — Voir l'historique de mes tirages
// Responsable : Anthony Jose Gonzalez Contreras
// Page en lecture seule : aucun tirage ne peut être modifié ou supprimé individuellement.
// Le bouton « Réinitialiser » efface seulement les tirages ajoutés pendant la démo (précondition des tests).
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useDonnees } from '../context/DonneesContext.jsx'
import { NOMS_NIVEAUX, formaterArgent } from '../services/calculs.js'
import {
  NOMS_STATUTS,
  calculerBilan,
  compterTiragesNavigateur,
  dateValide,
  exporterHistorique,
  lireHistorique,
  reinitialiserHistorique,
  valeurRecue,
} from '../services/historiqueService.js'
import '../styles/historique.css'

const VIDE = '—'

function formaterDate(tirage) {
  const temps = dateValide(tirage)
  if (temps === null) return 'Date invalide'
  return new Date(temps).toLocaleString('fr-CA', { dateStyle: 'long', timeStyle: 'short' })
}

function formaterPrix(montant) {
  if (typeof montant !== 'number' || !Number.isFinite(montant)) return VIDE
  return montant < 0 ? 'Prix invalide' : formaterArgent(montant)
}

function texte(valeur) {
  return typeof valeur === 'string' && valeur.trim() !== '' ? valeur : VIDE
}

function LigneTirage({ tirage, packages }) {
  const statutConnu = Object.hasOwn(NOMS_STATUTS, tirage.statut)
  const niveauConnu = Object.hasOwn(NOMS_NIVEAUX, tirage.niveau)

  return (
    <li className="carte tirage">
      <div className="tirage-entete">
        <span className="tirage-date">{formaterDate(tirage)}</span>
        <span className={`statut ${statutConnu ? `statut-${tirage.statut}` : 'statut-inconnu'}`}>
          {statutConnu ? NOMS_STATUTS[tirage.statut] : 'Statut inconnu'}
        </span>
      </div>
      <h2 className="tirage-package">{texte(tirage.packageNom)}</h2>
      <dl>
        <dt>Niveau</dt>
        <dd>{niveauConnu ? NOMS_NIVEAUX[tirage.niveau] : 'Niveau inconnu'}</dd>
        <dt>Prix payé</dt>
        <dd>{formaterPrix(tirage.prixPaye)}</dd>
        <dt>Valeur reçue</dt>
        <dd>{formaterPrix(valeurRecue(tirage, packages) ?? undefined)}</dd>
        <dt>Produit obtenu</dt>
        <dd>
          {texte(tirage.produitObtenu)}{' '}
          {tirage.premium === true && <span className="badge-premium">Premium</span>}
          {tirage.premium === false && <span className="badge-base">De base</span>}
        </dd>
        <dt>N° de tirage</dt>
        <dd>{texte(tirage.id)}</dd>
      </dl>
    </li>
  )
}

function HistoriqueContenu() {
  const { donnees, jeu } = useDonnees()
  // Sert seulement à relire l'historique après une réinitialisation.
  const [, setVersion] = useState(0)
  const [message, setMessage] = useState('')

  const tirages = lireHistorique(jeu, donnees?.historique)
  const nbDemo = compterTiragesNavigateur(jeu)
  const bilan = calculerBilan(tirages, donnees?.packages)

  function reinitialiser() {
    reinitialiserHistorique(jeu)
    setMessage(`${nbDemo} tirage(s) de la démo effacé(s) pour le jeu « ${jeu} ».`)
    setVersion((v) => v + 1)
  }

  return (
    <section className="historique">
      <h1>Historique de mes tirages</h1>

      <div className="historique-actions">
        <p className="historique-compte">
          {tirages.length} tirage(s) · du plus récent au plus ancien
        </p>
        <button type="button" className="secondaire" onClick={reinitialiser} disabled={nbDemo === 0}>
          Réinitialiser l'historique
        </button>
        <button
          type="button"
          className="secondaire"
          onClick={() => exporterHistorique(jeu, tirages)}
          disabled={tirages.length === 0}
        >
          Exporter l'historique (JSON)
        </button>
      </div>

      {message && (
        <p className="message-succes" role="status">
          {message}
        </p>
      )}

      {tirages.length === 0 ? (
        <div className="carte historique-vide">
          <p>Vous n'avez encore fait aucun tirage.</p>
          <Link to="/packages">Voir les packages offerts</Link>
        </div>
      ) : (
        <>
          <div className="carte bilan" aria-label="Bilan de mes tirages">
            <p>
              <strong>{formaterArgent(bilan.totalPaye)}</strong> payés
            </p>
            <p>
              <strong>{formaterArgent(bilan.totalRecu)}</strong> de valeur reçue
            </p>
            {bilan.nbExclus > 0 && (
              <p className="bilan-note">
                {bilan.nbExclus} tirage(s) non compté(s) : prix payé ou valeur reçue invalide.
              </p>
            )}
          </div>
          <ol className="liste-tirages">
            {tirages.map((tirage, index) => (
              <LigneTirage
                key={`${tirage.id ?? 'sans-id'}-${index}`}
                tirage={tirage}
                packages={donnees?.packages}
              />
            ))}
          </ol>
        </>
      )}
    </section>
  )
}

// Le key remet la page à zéro (message compris) quand on change de jeu de données.
function HistoriquePage() {
  const { jeu } = useDonnees()
  return <HistoriqueContenu key={jeu} />
}

export default HistoriquePage
