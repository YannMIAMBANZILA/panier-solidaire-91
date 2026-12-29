import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MapPin, Snowflake, TriangleAlert } from "lucide-react";
import { ClaimButton } from "@/components/association/claim-button";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiGetOptional } from "@/lib/api";
import { CATEGORY_LABEL, euro, formatExpiration, urgency, type Offer } from "@/lib/lots";

export const metadata: Metadata = { title: "Détail d'un lot" };

type OfferDetail = { lot: Offer; coldBlocked: boolean; reservationId: string | null };

/** E-ASSO-02 · Détail d'un lot avant réservation (US-ASSO-01 et 02). */
export default async function OfferPage({ params }: PageProps<"/association/lots/[id]">) {
  const { id } = await params;
  const data = await apiGetOptional<OfferDetail>(`/lots/${id}/offer`);
  if (!data) notFound();
  const { lot, coldBlocked, reservationId } = data;
  const address = `${lot.donor.address}, ${lot.donor.postalCode} ${lot.donor.city}`;
  const cold = lot.category !== "DRY";

  return (
    <>
      <PageHeader title={lot.title} backHref="/association" />
      <main id="contenu" className="flex flex-1 flex-col gap-4 px-4 py-6">
        <section className="flex flex-col gap-2 rounded-card bg-white p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-heading text-title-22">{lot.donor.name}</h2>
            <StatusBadge status={lot.status} />
          </div>
          <p className="flex items-start gap-1.5 text-muted">
            <MapPin aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
            {address}
          </p>
          <a
            className="self-start font-bold text-primary underline"
            href={`https://www.openstreetmap.org/search?query=${encodeURIComponent(address)}`}
            target="_blank"
            rel="noreferrer"
          >
            Ouvrir l&apos;itinéraire<span className="sr-only"> (nouvel onglet)</span>
          </a>
        </section>

        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-3 rounded-card bg-white p-6">
          <dt className="text-muted">Créneau</dt>
          <dd className="font-bold">{urgency(lot).text}</dd>
          <dt className="text-muted">Quantité</dt>
          <dd className="font-bold">
            ≈ {lot.weightKg.toLocaleString("fr-FR")} kg · {euro(lot.marketValueEur)}
          </dd>
          <dt className="text-muted">Catégorie</dt>
          <dd className="flex items-center gap-1.5 font-bold">
            {cold ? <Snowflake aria-hidden="true" className="size-4" /> : null}
            {CATEGORY_LABEL[lot.category]}
            {cold ? " · froid requis" : ""}
          </dd>
          <dt className="text-muted">{lot.expirationType}</dt>
          <dd className="font-bold">{formatExpiration(lot.expirationDate)}</dd>
          {lot.notes ? (
            <>
              <dt className="text-muted">Note</dt>
              <dd>{lot.notes}</dd>
            </>
          ) : null}
        </dl>

        <div className="mt-auto pt-4">
          {reservationId ? (
            <Link
              href={`/association/reservations/${reservationId}`}
              className="inline-flex min-h-touch w-full items-center justify-center rounded-full bg-primary px-6 font-bold text-white"
            >
              Voir mon bon de collecte
            </Link>
          ) : coldBlocked ? (
            <p
              role="alert"
              className="flex gap-2 rounded-card border-2 border-error bg-white p-4 font-bold text-error"
            >
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0" />
              Réservation impossible : ce lot demande un véhicule frigorifique, et votre association
              n&apos;en a pas de validé.
            </p>
          ) : (
            <ClaimButton lotId={lot.id} title={lot.title} />
          )}
        </div>
      </main>
    </>
  );
}
