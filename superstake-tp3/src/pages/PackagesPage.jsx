// US-04 — Voir les packages de ma région
// Responsable : Aleck Santiago Pinilla Pulido
// La page affiche seulement les packages offerts dans la région choisie.
// Chaque package mène à /chances/:packageId (US-05).
import { Link, useSearchParams } from 'react-router-dom'
import { useDonnees } from '../context/DonneesContext.jsx'
import { prixPaye, formaterArgent } from '../services/calculs.js'
import { listerRegions, regionInitiale, packagesOfferts } from '../services/packagesService.js'
import '../styles/packages.css'

// Carte d'un package. Le prix « à partir de » est le prix payé au niveau standard, calculé par calculs.js.
function CartePackage({ pkg }) {
  return (
    <li className="carte">
      <h2>{pkg.nom}</h2>
      <p>Catégorie : {pkg.categorie}</p>
      <p>
        Produit de base : {pkg.produitBase.nom}
        <br />
        Produit premium possible : {pkg.produitPremium.nom}
      </p>
      <p>À partir de {formaterArgent(prixPaye(pkg, 'standard'))}</p>
      <Link className="bouton" to={`/chances/${pkg.id}`}>
        Voir les chances
      </Link>
    </li>
  )
}

function PackagesPage() {
  const { donnees } = useDonnees()
  // La région est gardée dans l'URL (?region=Brossard) pour qu'un test puisse ouvrir la page directement.
  const [parametres, setParametres] = useSearchParams()

  const regions = listerRegions(donnees)
  const region = regionInitiale(donnees, parametres.get('region'))

  // Aucune région dans le jeu de données : message clair au lieu d'une page blanche.
  if (regions.length === 0) {
    return (
      <section>
        <h1>Packages de ma région</h1>
        <div className="message-erreur" role="alert">
          <p>Aucune région n'est disponible pour le moment.</p>
        </div>
      </section>
    )
  }

  const regionConnue = regions.includes(region)
  const packages = regionConnue ? packagesOfferts(donnees, region) : []

  function changerRegion(nouvelleRegion) {
    setParametres({ region: nouvelleRegion })
  }

  let contenu
  if (!regionConnue) {
    contenu = (
      <div className="message-erreur" role="alert">
        <p>La région « {region} » n'est pas desservie. Choisissez une région dans la liste.</p>
      </div>
    )
  } else if (packages.length === 0) {
    contenu = <p>Aucun package n'est offert à {region} pour le moment.</p>
  } else {
    contenu = (
      <>
        <p>
          {packages.length} {packages.length === 1 ? 'package offert' : 'packages offerts'} à {region}
        </p>
        <ul className="liste-packages">
          {packages.map((pkg) => (
            <CartePackage key={pkg.id} pkg={pkg} />
          ))}
        </ul>
      </>
    )
  }

  return (
    <section>
      <h1>Packages de ma région</h1>
      <label>
        Région :{' '}
        <select value={regionConnue ? region : ''} onChange={(e) => changerRegion(e.target.value)}>
          {!regionConnue && (
            <option value="" disabled>
              Choisir une région
            </option>
          )}
          {regions.map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </select>
      </label>
      {contenu}
    </section>
  )
}

export default PackagesPage
