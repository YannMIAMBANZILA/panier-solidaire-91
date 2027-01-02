import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Engagements RSE" };

const LIST = "flex list-disc flex-col gap-1 pl-6";

/** Politique RSE : mission, cadre légal, impact, numérique responsable, inclusion, gouvernance. */
export default function EngagementsPage() {
  return (
    <LegalPage
      title="Engagements RSE"
      updated="2 janvier 2027"
      sections={[
        {
          title: "Notre mission",
          body: "Faire passer les invendus encore consommables des commerces de l'Essonne vers les associations d'aide alimentaire, avant qu'ils ne soient jetés. Le service contribue aux objectifs de développement durable de l'ONU n° 2 (« Faim zéro ») et n° 12.3 (réduire de moitié le gaspillage alimentaire).",
        },
        {
          title: "Cadre réglementaire",
          body: (
            <ul className={LIST}>
              <li>
                Loi Garot (2016) : les commerces alimentaires de plus de 400 m² ne peuvent plus
                détruire leurs invendus consommables et doivent proposer une convention de don à une
                association habilitée.
              </li>
              <li>
                Loi EGalim (2018) et ordonnance de 2019 : obligation étendue à la restauration
                collective et à l&apos;industrie agroalimentaire.
              </li>
              <li>
                Loi AGEC (2020) : objectif de réduire de 50 % le gaspillage alimentaire par rapport
                à 2015, d&apos;ici 2025 dans la distribution et la restauration collective.
              </li>
              <li>
                Article 238 bis du Code général des impôts : le don ouvre droit à une réduction
                d&apos;impôt, justifiée par le reçu que l&apos;application produit à chaque
                collecte.
              </li>
            </ul>
          ),
        },
        {
          title: "Impact mesuré",
          body: "Chaque lot déclaré enregistre son poids et sa valeur. La coordination suit ainsi les kilos redistribués, par commerce, par association et par période, et chaque commerce retrouve ses dons dans ses attestations. L'écran « Bilan d'impact » de la coordination en tire, pour toute période, les kilos sauvés, l'équivalent en repas (500 g par repas, convention des Banques Alimentaires) et les principaux donateurs : des chiffres réels, et non des estimations.",
        },
        {
          title: "Numérique responsable",
          body: (
            <ul className={LIST}>
              <li>
                Écoconception inspirée du référentiel RGESN : pages rendues côté serveur, peu de
                JavaScript, logo en SVG, polices auto-hébergées et compressées.
              </li>
              <li>
                Score Lighthouse mobile de 99 à 100 en performance : l&apos;application reste
                utilisable sur un smartphone ancien ou une connexion lente.
              </li>
              <li>
                Aucun traceur, aucune publicité, aucun appel à un service tiers de mesure
                d&apos;audience.
              </li>
              <li>
                EcoIndex mesuré à chaque version par l&apos;intégration continue : 88/100 (note A)
                en moyenne sur les 8 écrans principaux.
              </li>
              <li>Hébergement en France, sur un seul petit serveur dimensionné au besoin.</li>
              <li>
                Sobriété des données : seules les informations utiles au don sont collectées, et
                elles sont supprimées à la fin de leur durée de conservation.
              </li>
            </ul>
          ),
        },
        {
          title: "Accessibilité et inclusion",
          body: "Les bénévoles des associations ont tous les âges et tous les équipements. L'application vise le niveau AA des WCAG 2.2 : police très lisible, contrastes élevés, grandes zones tactiles, navigation au clavier. Aucune donnée n'est demandée sur les bénéficiaires de l'aide alimentaire, pour préserver leur dignité.",
        },
        {
          title: "Gouvernance et transparence",
          body: "Le code source est public. Les comptes des structures sont validés par la coordination avant tout don, pour garantir que les denrées vont à des associations habilitées. Les mots de passe sont stockés sous forme de hash, jamais en clair, et les accès limités à chaque profil.",
        },
        {
          title: "Prochaines étapes",
          body: (
            <ul className={LIST}>
              <li>Publier chaque année ce bilan d&apos;impact sur le site.</li>
            </ul>
          ),
        },
      ]}
    />
  );
}
