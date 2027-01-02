import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Déclaration d'accessibilité" };

const LIST = "flex list-disc flex-col gap-1 pl-6";

/** Déclaration d'accessibilité, sur le modèle du RGAA 4.1.2 (art. 47 de la loi du 11 février 2005). */
export default function AccessibilitePage() {
  return (
    <LegalPage
      title="Accessibilité"
      updated="2 janvier 2027"
      sections={[
        {
          title: "Engagement",
          body: "Le Panier Solidaire 91 s'engage à rendre son application accessible à toutes et à tous, quel que soit le handicap ou l'équipement utilisé. Le design system vise le niveau AA des WCAG 2.2 : contrastes vérifiés, cibles tactiles de 48 px, police Atkinson Hyperlegible Next conçue pour les personnes malvoyantes.",
        },
        {
          title: "État de conformité",
          body: "L'application est partiellement conforme au RGAA 4.1.2 : l'audit interne porte sur une sélection de 20 critères (et non sur les 106 du référentiel), tous respectés après correction.",
        },
        {
          title: "Résultats des tests",
          body: (
            <ul className={LIST}>
              <li>18 écrans contrôlés, sur les trois profils et les pages publiques.</li>
              <li>0 défaut détecté par axe-core (règles WCAG 2.2 A et AA) après correction.</li>
              <li>Navigation complète au clavier, focus visible, lien d&apos;évitement.</li>
              <li>Affichage à 320 px de large sans défilement horizontal de la page.</li>
              <li>6 non-conformités relevées puis corrigées et tracées (fiches PS91-44 à 46).</li>
            </ul>
          ),
        },
        {
          title: "Contenus non accessibles",
          body: (
            <ul className={LIST}>
              <li>
                Les tableaux de la coordination défilent horizontalement sur petit écran (exception
                admise pour les tableaux de données).
              </li>
              <li>
                Les reçus fiscaux PDF ne sont pas encore balisés (PDF non tagué) : leurs
                informations restent consultables dans l&apos;application.
              </li>
              <li>
                Le parcours n&apos;a pas encore été vérifié avec un lecteur d&apos;écran réel (NVDA,
                TalkBack).
              </li>
            </ul>
          ),
        },
        {
          title: "Établissement de cette déclaration",
          body: (
            <ul className={LIST}>
              <li>Déclaration établie le 2 janvier 2027, audit interne du 1er janvier 2027.</li>
              <li>Technologies : HTML5, CSS, JavaScript (Next.js, React), WAI-ARIA.</li>
              <li>
                Outils : axe-core 4.14 piloté par Playwright, Lighthouse, contrôles manuels au
                clavier et à 320 px.
              </li>
              <li>Environnement : Chromium sur ordinateur (1366 px) et mobile (390 px).</li>
            </ul>
          ),
        },
        {
          title: "Retour d'information et contact",
          body: "Si vous ne parvenez pas à accéder à un contenu ou à un service, contactez la coordination : elle vous proposera une alternative accessible ou vous transmettra l'information sous une autre forme.",
        },
        {
          title: "Voies de recours",
          body: "Si vous constatez un défaut d'accessibilité qui vous empêche d'accéder à un service, et que vous n'obtenez pas de réponse satisfaisante, vous pouvez saisir le Défenseur des droits : formulaire en ligne sur defenseurdesdroits.fr, un délégué de votre région, ou par courrier gratuit, sans affranchissement, à Défenseur des droits, Libre réponse 71120, 75342 Paris CEDEX 07.",
        },
      ]}
    />
  );
}
