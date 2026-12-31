import type { Metadata } from "next";
import { CertificateCard } from "@/components/certificate-card";
import { PageHeader } from "@/components/page-header";
import { apiGet } from "@/lib/api";
import type { Certificate } from "@/lib/certificates";
import { euro } from "@/lib/lots";

export const metadata: Metadata = { title: "Mes attestations" };

/** E-COM-07 · Mes attestations de dons, par année (US-COM-03). */
export default async function AttestationsPage() {
  const { certificates } = await apiGet<{ certificates: Certificate[] }>("/certificates");
  const byYear = new Map<string, Certificate[]>();
  for (const c of certificates) {
    const year = c.periodEnd.slice(0, 4);
    byYear.set(year, [...(byYear.get(year) ?? []), c]);
  }

  return (
    <>
      <PageHeader title="Mes attestations" />
      <main id="contenu" className="flex flex-col gap-6 px-4 py-6">
        {certificates.length === 0 ? (
          <p className="rounded-card bg-white p-6 text-muted">
            Aucune attestation pour l&apos;instant. La coordination les émet à partir de vos lots
            collectés ; elles apparaîtront ici, prêtes à transmettre à votre comptable.
          </p>
        ) : (
          [...byYear].map(([year, list]) => {
            const total = list.reduce((sum, c) => sum + c.valueEur, 0);
            return (
              <section key={year} aria-labelledby={`annee-${year}`} className="flex flex-col gap-3">
                <h2 id={`annee-${year}`} className="text-title-22">
                  {year} · {euro(total)} de dons attestés
                </h2>
                {list.map((c) => (
                  <CertificateCard key={c.id} certificate={c} />
                ))}
              </section>
            );
          })
        )}
      </main>
    </>
  );
}
