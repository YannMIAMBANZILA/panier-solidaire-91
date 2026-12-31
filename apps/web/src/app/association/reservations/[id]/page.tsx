import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiGetOptional } from "@/lib/api";
import { euro, formatHour, urgency, type Reservation } from "@/lib/lots";

export const metadata: Metadata = { title: "Ma réservation" };

/** E-ASSO-03 · Bon de collecte numérique horodaté (US-ASSO-02). */
export default async function ReservationPage({
  params,
  searchParams,
}: PageProps<"/association/reservations/[id]">) {
  const { id } = await params;
  const { nouvelle, collecte } = await searchParams;
  const data = await apiGetOptional<{ reservation: Reservation }>(`/reservations/${id}`);
  if (!data) notFound();
  const { code, reservedAt, collectedAt, collectedWeightKg, collectedValueEur, lot } =
    data.reservation;
  const longDate = (iso: string) =>
    new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", dateStyle: "long" }).format(
      new Date(iso),
    );
  const reservedOn = longDate(reservedAt);

  return (
    <>
      <PageHeader title="Ma réservation" backHref="/association/reservations" />
      <main id="contenu" className="flex flex-col gap-4 px-4 py-6">
        <div role="status" className="empty:hidden">
          {nouvelle ? (
            <p className="flex items-center gap-2 rounded-card bg-status-collecte-bg p-4 font-bold text-status-collecte">
              <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
              Lot réservé pour votre association. Le commerce est prévenu.
            </p>
          ) : null}
          {collecte ? (
            <p className="flex items-center gap-2 rounded-card bg-status-collecte-bg p-4 font-bold text-status-collecte">
              <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
              Collecte confirmée, merci ! Le lot apparaît comme collecté chez le commerce.
            </p>
          ) : null}
        </div>

        <section
          aria-labelledby="bon"
          className="flex flex-col items-center gap-3 rounded-card bg-white p-6 text-center"
        >
          <h2 id="bon" className="font-heading text-title-22">
            Bon de collecte
          </h2>
          <p className="font-heading text-[2.5rem] leading-tight tracking-widest">{code}</p>
          {collectedAt ? null : <p className="text-muted">À montrer au commerce lors du retrait</p>}
          <p className="text-caption text-muted">
            Réservé le {reservedOn} à {formatHour(reservedAt)}
          </p>
          {collectedAt ? (
            <p className="text-caption text-muted">
              Collecté le {longDate(collectedAt)} à {formatHour(collectedAt)}
              {collectedWeightKg !== null
                ? ` · ${collectedWeightKg.toLocaleString("fr-FR")} kg`
                : ""}
              {collectedValueEur !== null ? ` · ${euro(collectedValueEur)}` : ""}
            </p>
          ) : null}
        </section>

        {lot.status === "RESERVED" ? (
          <Link
            href={`/association/reservations/${data.reservation.id}/collecte`}
            className={buttonVariants({ block: true })}
          >
            J&apos;ai collecté ce lot
          </Link>
        ) : null}

        <section className="flex flex-col gap-2 rounded-card bg-white p-6">
          <div className="flex items-start justify-between gap-3">
            <h2 className="font-heading text-title-22">{lot.donor.name}</h2>
            <StatusBadge status={lot.status} />
          </div>
          <p>
            {lot.title} · ≈ {lot.weightKg.toLocaleString("fr-FR")} kg
          </p>
          <p className="text-muted">
            {urgency(lot).text} · {lot.donor.address}, {lot.donor.city}
          </p>
        </section>
      </main>
    </>
  );
}
