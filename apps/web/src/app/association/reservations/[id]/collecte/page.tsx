import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { CollectForm } from "@/components/association/collect-form";
import { PageHeader } from "@/components/page-header";
import { apiGetOptional } from "@/lib/api";
import type { Reservation } from "@/lib/lots";

export const metadata: Metadata = { title: "Confirmer la collecte" };

/** E-ASSO-06 / 07 · Confirmer la collecte sur place (US-ASSO-03). */
export default async function CollectPage({
  params,
}: PageProps<"/association/reservations/[id]/collecte">) {
  const { id } = await params;
  const data = await apiGetOptional<{ reservation: Reservation }>(`/reservations/${id}`);
  if (!data) notFound();
  const { reservation } = data;
  if (reservation.lot.status !== "RESERVED") redirect(`/association/reservations/${id}`);

  return (
    <>
      <PageHeader title="Confirmer la collecte" backHref={`/association/reservations/${id}`} />
      <main id="contenu" className="flex flex-col gap-4 px-4 py-6">
        <CollectForm reservation={reservation} />
      </main>
    </>
  );
}
