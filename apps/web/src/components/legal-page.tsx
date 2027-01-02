import type { ReactNode } from "react";
import { PageHeader } from "@/components/page-header";
import { LegalFooter } from "@/components/legal-footer";

export type LegalSection = { title: string; body: ReactNode };

/**
 * Gabarit des pages d'information publiques (mentions légales, confidentialité,
 * accessibilité, engagements RSE) : en-tête avec retour, bandeau « projet fictif »,
 * sections titrées en h2, pied de page commun.
 */
export function LegalPage({
  title,
  sections,
  backHref = "/connexion",
  updated,
}: {
  title: string;
  sections: LegalSection[];
  backHref?: string;
  updated?: string;
}) {
  return (
    <>
      <PageHeader title={title} backHref={backHref} />
      <main id="contenu" className="mx-auto flex w-full max-w-2xl flex-col gap-6 px-4 py-6">
        <p className="rounded-card bg-white p-4 text-muted">
          Projet fictif réalisé dans le cadre d&apos;un titre professionnel : ce texte décrit
          l&apos;application, il n&apos;engage aucune structure réelle.
        </p>
        {sections.map((s) => (
          <section key={s.title} className="flex flex-col gap-2">
            <h2 className="text-title-22">{s.title}</h2>
            {typeof s.body === "string" ? <p>{s.body}</p> : s.body}
          </section>
        ))}
        {updated ? <p className="text-muted">Dernière mise à jour : {updated}</p> : null}
      </main>
      <LegalFooter />
    </>
  );
}
