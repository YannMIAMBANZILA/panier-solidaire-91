import type { Metadata } from "next";
import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { StatusBadge } from "@/components/ui/status-badge";
import { apiGet } from "@/lib/api";
import { formatDay, urgency, type Reservation } from "@/lib/lots";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Réservations" };

/** E-ASSO-05 · Mes réservations : à venir puis passées (US-ASSO-02). */
export default async function ReservationsPage({
  searchParams,
}: PageProps<"/association/reservations">) {
  const { vue } = await searchParams;
  const { reservations } = await apiGet<{ reservations: Reservation[] }>("/reservations");
  const upcoming = reservations.filter((r) => r.lot.status === "RESERVED");
  const past = reservations.filter((r) => r.lot.status !== "RESERVED");
  const showPast = vue === "passees";
  const list = showPast ? past : upcoming;

  const tab = (href: string, label: string, current: boolean) => (
    <Link
      href={href}
      aria-current={current ? "page" : undefined}
      className={cn(
        "inline-flex min-h-touch items-center rounded-full border-2 border-primary px-5 font-bold",
        current ? "bg-primary text-white" : "bg-white text-primary hover:bg-bg",
      )}
    >
      {label}
    </Link>
  );

  return (
    <>
      <PageHeader title="Réservations" />
      <main id="contenu" className="flex flex-col gap-6 px-4 py-6">
        <nav aria-label="Période" className="flex gap-2">
          {tab("/association/reservations", `À venir (${upcoming.length})`, !showPast)}
          {tab("/association/reservations?vue=passees", "Passées", showPast)}
        </nav>
        {list.length === 0 ? (
          <p className="rounded-card bg-white p-6 text-muted">
            {showPast
              ? "Aucune réservation passée."
              : "Aucune réservation à venir. Réservez un lot depuis l'onglet Lots."}
          </p>
        ) : (
          <ul className="flex flex-col gap-4">
            {list.map((r) => {
              const { text, urgent } = urgency(r.lot);
              return (
                <li key={r.id}>
                  <article className="flex flex-col gap-2 rounded-card bg-white p-6 shadow-sm">
                    <div className="flex items-start justify-between gap-3">
                      <h2 className="font-heading text-title-22">{r.lot.donor.name}</h2>
                      <StatusBadge status={r.lot.status} />
                    </div>
                    <p>
                      {r.lot.title} · ≈ {r.lot.weightKg.toLocaleString("fr-FR")} kg
                    </p>
                    {showPast ? (
                      <p className="text-muted">Retrait prévu {formatDay(r.lot.pickupStart)}</p>
                    ) : (
                      <p
                        className={cn(
                          "flex items-center gap-1.5",
                          urgent ? "font-bold text-error" : "text-muted",
                        )}
                      >
                        {urgent ? (
                          <TriangleAlert aria-hidden="true" className="size-4 shrink-0" />
                        ) : null}
                        {text}
                      </p>
                    )}
                    <Link
                      href={`/association/reservations/${r.id}`}
                      className="mt-2 inline-flex min-h-touch items-center justify-center rounded-full bg-primary px-6 font-bold text-white"
                    >
                      Voir le bon de collecte
                      <span className="sr-only"> : {r.lot.title}</span>
                    </Link>
                  </article>
                </li>
              );
            })}
          </ul>
        )}
      </main>
    </>
  );
}
