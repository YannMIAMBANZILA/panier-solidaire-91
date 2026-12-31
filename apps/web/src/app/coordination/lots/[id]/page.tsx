import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TriangleAlert } from "lucide-react";
import { CategoryBadge } from "@/components/ui/category-badge";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiGetOptional } from "@/lib/api";
import { pdfHref } from "@/lib/certificates";
import { euro, formatDay, formatHour } from "@/lib/lots";
import type { NetworkLotDetail } from "@/lib/network-lots";
import { formatDate, formatDateTime } from "@/lib/network-lots";

export const metadata: Metadata = { title: "Fiche du lot" };

/** E-COORD-05 · Fiche d'un lot et historique de ses statuts (US-COORD-04). */
export default async function CoordinationLotPage({
  params,
}: PageProps<"/coordination/lots/[id]">) {
  const { id } = await params;
  const data = await apiGetOptional<{ lot: NetworkLotDetail }>(`/coordination/lots/${id}`);
  if (!data) notFound();
  const { lot } = data;
  const v = lot.voucher;

  return (
    <>
      <PageHeader title="Fiche du lot" backHref="/coordination/lots" />
      <main id="contenu" className="mx-auto flex w-full max-w-4xl flex-col gap-6 px-4 py-6">
        <section className="flex flex-col gap-4 rounded-card bg-white p-6">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-title-22">{lot.title}</h2>
            <StatusBadge status={lot.status} />
            <CategoryBadge category={lot.category} />
          </div>
          {lot.atRisk ? (
            <p className="flex items-center gap-2 rounded-card bg-status-expire-bg p-3 font-bold text-status-expire">
              <TriangleAlert aria-hidden="true" className="size-5 shrink-0" />
              Non réservé et le créneau se termine dans moins de 2 heures.
            </p>
          ) : null}
          <dl className="grid gap-x-6 gap-y-3 sm:grid-cols-2">
            <div>
              <dt className="text-caption text-muted">Poids et valeur déclarés</dt>
              <dd>
                {lot.weightKg.toLocaleString("fr-FR")} kg · {euro(lot.marketValueEur)}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Retrait</dt>
              <dd>
                {formatDay(lot.pickupStart)}, {formatHour(lot.pickupStart)} à{" "}
                {formatHour(lot.pickupEnd)}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Péremption</dt>
              <dd>
                {lot.expirationType} {formatDate(lot.expirationDate)}
              </dd>
            </div>
            {v?.collectedWeightKg != null ? (
              <div>
                <dt className="text-caption text-muted">Poids et valeur réels</dt>
                <dd>
                  {v.collectedWeightKg.toLocaleString("fr-FR")} kg
                  {v.collectedValueEur != null ? ` · ${euro(v.collectedValueEur)}` : ""}
                </dd>
              </div>
            ) : null}
            <div>
              <dt className="text-caption text-muted">Commerce</dt>
              <dd>
                {lot.donor.name}
                <span className="block text-caption text-muted">
                  {lot.donor.address}, {lot.donor.postalCode} {lot.donor.city}
                  {lot.donor.phone ? ` · ${lot.donor.phone}` : ""}
                </span>
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Association</dt>
              <dd>
                {v ? (
                  <>
                    {v.association.name}
                    <span className="block text-caption text-muted">
                      {v.association.city}
                      {v.association.phone ? ` · ${v.association.phone}` : ""} · bon {v.code}
                    </span>
                  </>
                ) : (
                  <span className="text-muted">Aucune réservation</span>
                )}
              </dd>
            </div>
          </dl>
          {lot.notes ? <p className="text-muted">« {lot.notes} »</p> : null}
          {v?.certificate ? (
            <Link href={pdfHref(v.certificate.id)} className="self-start font-bold underline">
              Attestation {v.certificate.number} (PDF)
            </Link>
          ) : null}
        </section>

        <section
          aria-labelledby="historique"
          className="flex flex-col gap-4 rounded-card bg-white p-6"
        >
          <h2 id="historique" className="text-title-22">
            Historique
          </h2>
          <ol className="flex flex-col gap-4 border-l-2 border-border pl-6">
            {lot.history.map((e) => (
              <li key={`${e.at}-${e.label}`} className="relative">
                <span
                  aria-hidden="true"
                  className="absolute -left-[33px] top-1.5 size-4 rounded-full border-2 border-white bg-primary"
                />
                <time dateTime={e.at} className="block text-caption text-muted">
                  {formatDateTime(e.at)}
                </time>
                {e.label}
              </li>
            ))}
          </ol>
        </section>
      </main>
    </>
  );
}
