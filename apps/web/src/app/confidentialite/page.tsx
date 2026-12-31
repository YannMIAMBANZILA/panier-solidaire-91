import type { Metadata } from "next";
import { PageHeader } from "@/components/page-header";

export const metadata: Metadata = { title: "Politique de confidentialité" };

/** Politique de confidentialité (RGPD, art. 13) : à faire valider par le DPO de la structure. */
export default function ConfidentialitePage() {
  return (
    <>
      <PageHeader title="Politique de confidentialité" backHref="/inscription" />
      <main id="contenu" className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
        <p className="rounded-card bg-white p-4 text-muted">
          Projet fictif réalisé dans le cadre d&apos;un titre professionnel : ce texte décrit les
          traitements de l&apos;application, il n&apos;engage aucune structure réelle.
        </p>
        {[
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
            title: "Durée de conservation",
            body: "Le compte et ses données sont conservés tant que la structure est partenaire, puis supprimés 3 ans après le dernier usage. Les reçus fiscaux sont conservés 6 ans (obligation comptable). Une demande refusée est supprimée après 1 an.",
          },
          {
            title: "Vos droits",
            body: "Vous pouvez accéder à vos données, les rectifier, les effacer ou vous opposer à leur traitement en écrivant à la coordination. Vous pouvez aussi saisir la CNIL (cnil.fr).",
          },
        ].map((s) => (
          <section key={s.title} className="flex flex-col gap-2">
            <h2 className="text-title-22">{s.title}</h2>
            <p>{s.body}</p>
          </section>
        ))}
      </main>
    </>
  );
}
