import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Circle, Phone, TriangleAlert } from "lucide-react";
import { KpiCard, ScreenTitle } from "@/components/coordination/screen-title";
import { CategoryBadge } from "@/components/ui/category-badge";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiGetOptional } from "@/lib/api";
import { pdfHref } from "@/lib/certificates";
import { euro, formatDay, formatHour } from "@/lib/lots";
import type { NetworkLotDetail } from "@/lib/network-lots";
import { formatDate, formatDateTime } from "@/lib/network-lots";

export const metadata: Metadata = { title: "Fiche du lot" };

const CONSTRAINT = { DRY: "aucune", FRESH: "froid", FROZEN: "froid négatif" } as const;
const card = "flex flex-col gap-4 rounded-card bg-white p-6";
const action =
  "inline-flex min-h-14 w-full items-center justify-center gap-2 rounded-full border-2 border-primary px-6 font-bold text-primary hover:bg-bg";

/** E-COORD-05 · Fiche d'un lot et historique de ses statuts (US-COORD-04). */
export default async function CoordinationLotPage({
  params,
}: PageProps<"/coordination/lots/[id]">) {
  const { id } = await params;
  const data = await apiGetOptional<{ lot: NetworkLotDetail }>(`/coordination/lots/${id}`);
  if (!data) notFound();
  const { lot } = data;
  const v = lot.voucher;
  const waiting = !v && lot.status === "AVAILABLE";

  return (
    <main id="contenu" className="flex flex-col gap-8 px-6 py-10 lg:px-12">
      <ScreenTitle title={`${lot.title} · ${lot.donor.name}`} backHref="/coordination/lots" />

      <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
        <KpiCard label="Statut">
          <StatusBadge status={lot.status} className="font-sans text-[16px] leading-6" />
        </KpiCard>
        <KpiCard label="Retrait">
          {lot.atRisk ? (
            <span className="flex items-center gap-2 text-coral-text">
              <TriangleAlert aria-hidden="true" className="size-9 shrink-0 fill-coral text-white" />
              avant {formatHour(lot.pickupEnd)}
              <span className="sr-only">, non réservé</span>
            </span>
          ) : (
            <span className="text-title-22">
              {formatDay(lot.pickupStart)}, {formatHour(lot.pickupStart)}–
              {formatHour(lot.pickupEnd)}
            </span>
          )}
        </KpiCard>
        <KpiCard label="Quantité">
          {v?.collectedWeightKg != null ? "" : "≈ "}
          {(v?.collectedWeightKg ?? lot.weightKg).toLocaleString("fr-FR")} kg
        </KpiCard>
        <KpiCard label="Contrainte">
          <span className="flex items-center gap-2">
            <CategoryBadge category={lot.category} />
            <span className="text-title-22">{CONSTRAINT[lot.category]}</span>
          </span>
        </KpiCard>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section aria-labelledby="historique" className={card}>
          <h2 id="historique" className="text-title-22">
            Historique
          </h2>
          <ol className="flex flex-col gap-4">
            {lot.history.map((e) => (
              <li key={`${e.at}-${e.label}`} className="flex gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 size-6 shrink-0 rounded-full bg-primary"
                />
                <span>
                  <span className="font-bold">{e.label}</span>
                  <time dateTime={e.at} className="block text-caption text-muted">
                    {formatDateTime(e.at)}
                  </time>
                </span>
              </li>
            ))}
            {waiting ? (
              <li className="flex gap-3 text-muted">
                <Circle aria-hidden="true" className="size-6 shrink-0" strokeWidth={2.5} />
                Aucune réservation pour l&apos;instant
              </li>
            ) : null}
          </ol>
        </section>

        <section aria-labelledby="actions" className={card}>
          <h2 id="actions" className="text-title-22">
            Actions
          </h2>
          {lot.donor.phone ? (
            <a href={`tel:${lot.donor.phone.replace(/\s/g, "")}`} className={action}>
              <Phone aria-hidden="true" className="size-5" />
              Contacter le commerce
            </a>
          ) : null}
          {v?.association.phone ? (
            <a href={`tel:${v.association.phone.replace(/\s/g, "")}`} className={action}>
              <Phone aria-hidden="true" className="size-5" />
              Contacter l&apos;association
            </a>
          ) : null}
          {v?.certificate ? (
            <Link href={pdfHref(v.certificate.id)} className={action}>
              Attestation {v.certificate.number} (PDF)
            </Link>
          ) : null}
          <dl className="grid gap-3 border-t border-line pt-4 sm:grid-cols-2">
            <div>
              <dt className="text-caption text-muted">Commerce</dt>
              <dd>
                {lot.donor.address}, {lot.donor.postalCode} {lot.donor.city}
                {lot.donor.phone ? ` · ${lot.donor.phone}` : ""}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Association</dt>
              <dd>{v ? `${v.association.name} (${v.association.city}) · bon ${v.code}` : "—"}</dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Péremption</dt>
              <dd>
                {lot.expirationType} {formatDate(lot.expirationDate)}
              </dd>
            </div>
            <div>
              <dt className="text-caption text-muted">Valeur</dt>
              <dd>{euro(v?.collectedValueEur ?? lot.marketValueEur)}</dd>
            </div>
          </dl>
          {lot.notes ? <p className="text-muted">« {lot.notes} »</p> : null}
        </section>
      </div>
    </main>
  );
}
