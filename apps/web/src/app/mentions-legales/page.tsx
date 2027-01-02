import type { Metadata } from "next";
import Link from "next/link";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Mentions légales" };

/** Mentions légales (loi n° 2004-575 du 21 juin 2004, LCEN, art. 6 III). */
export default function MentionsLegalesPage() {
  return (
    <LegalPage
      title="Mentions légales"
      updated="2 janvier 2027"
      sections={[
        {
          title: "Éditeur du site",
          body: (
            <p>
              Le Panier Solidaire 91, coordination départementale de redistribution alimentaire en
              Essonne (association loi 1901, structure fictive).
              <br />
              Siège : Évry-Courcouronnes (91), France.
              <br />
              Contact : la coordination, depuis l&apos;espace coordination de l&apos;application.
            </p>
          ),
        },
        {
          title: "Directeur de la publication",
          body: "La présidence de l'association Le Panier Solidaire 91.",
        },
        {
          title: "Hébergeur",
          body: (
            <p>
              OVH SAS, 2 rue Kellermann, 59100 Roubaix, France. RCS Lille Métropole 424 761 419.
              Site : ovhcloud.com. Serveur et données hébergés en France.
            </p>
          ),
        },
        {
          title: "Conception et développement",
          body: "Application réalisée dans le cadre du titre professionnel Concepteur Développeur de Solutions Digitales (RNCP 36146). Code source public sur GitHub.",
        },
        {
          title: "Propriété intellectuelle",
          body: "Les textes, le logo et les illustrations sont propres au projet. Les polices Nunito et Atkinson Hyperlegible Next sont distribuées sous licence SIL Open Font License et auto-hébergées. Les icônes proviennent de Lucide (licence ISC).",
        },
        {
          title: "Données personnelles et cookies",
          body: (
            <p>
              Le traitement des données est décrit dans la{" "}
              <Link href="/confidentialite" className="text-primary underline">
                politique de confidentialité
              </Link>
              . Le site ne dépose qu&apos;un seul cookie, strictement nécessaire : le cookie de
              session, créé à la connexion et supprimé à la déconnexion ou après 8 heures. Aucun
              cookie de mesure d&apos;audience ni de publicité : aucun bandeau de consentement
              n&apos;est donc requis.
            </p>
          ),
        },
        {
          title: "Données publiques utilisées",
          body: "Le pré-remplissage de l'inscription interroge l'API Recherche d'entreprises (annuaire-entreprises.data.gouv.fr), diffusée sous Licence Ouverte 2.0 par la Direction interministérielle du numérique.",
        },
      ]}
    />
  );
}
