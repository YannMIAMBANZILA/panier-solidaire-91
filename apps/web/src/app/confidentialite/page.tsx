import type { Metadata } from "next";
import { LegalPage } from "@/components/legal-page";

export const metadata: Metadata = { title: "Politique de confidentialité" };

/** Politique de confidentialité (RGPD, art. 13) : à faire valider par le DPO de la structure. */
export default function ConfidentialitePage() {
  return (
    <LegalPage
      title="Politique de confidentialité"
      updated="2 janvier 2027"
      sections={[
        {
          title: "Responsable du traitement",
          body: "Le Panier Solidaire 91, coordination départementale de redistribution alimentaire en Essonne.",
        },
        {
          title: "Données collectées",
          body: "Pour la structure : nom, SIRET ou numéro RNA, adresse, téléphone, équipement frigorifique. Pour le responsable du compte : prénom, nom, adresse e-mail professionnelle, mot de passe (conservé sous forme de hash, jamais en clair). Aucune donnée sur les bénéficiaires finaux de l'aide alimentaire.",
        },
        {
          title: "Finalités et base légale",
          body: "Vérifier l'habilitation des structures, organiser les dons et les collectes, produire les reçus fiscaux des dons (art. 238 bis du CGI). Base légale : exécution du service demandé et obligation légale pour les reçus fiscaux.",
        },
        {
          title: "Destinataires",
          body: "La coordination départementale, et, pour un lot donné, le commerce et l'association concernés. Aucune donnée n'est vendue ni transmise à des fins publicitaires. Hébergement en France.",
        },
        {
          title: "Sous-traitants",
          body: "OVH SAS (hébergement du serveur et de la base, en France) et Brevo (envoi des e-mails de service, comme le lien de mot de passe oublié, depuis des serveurs situés dans l'Union européenne). Tous deux agissent sur instruction et sont soumis au RGPD.",
        },
        {
          title: "Durée de conservation",
          body: "Le compte et ses données sont conservés tant que la structure est partenaire, puis supprimés 3 ans après le dernier usage. Les reçus fiscaux sont conservés 6 ans (obligation comptable). Une demande refusée est supprimée après 1 an.",
        },
        {
          title: "Vos droits",
          body: "Vous pouvez accéder à vos données, les rectifier, les effacer ou vous opposer à leur traitement en écrivant à la coordination. Vous pouvez aussi saisir la CNIL (cnil.fr).",
        },
      ]}
    />
  );
}
