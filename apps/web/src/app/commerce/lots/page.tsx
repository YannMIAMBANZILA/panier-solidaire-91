import type { Metadata } from "next";
import { MyLotCard } from "@/components/commerce/my-lot-card";
import { PageHeader } from "@/components/page-header";
import { apiGet } from "@/lib/api";
import type { Lot } from "@/lib/lots";

export const metadata: Metadata = { title: "Mes lots" };

/** E-COM-07 · Mes lots (historique) : US-COM-02. */
export default async function MesLotsPage() {
  const { lots } = await apiGet<{ lots: Lot[] }>("/lots/mine?scope=all");
  return (
    <>
      <PageHeader title="Mes lots" />
      <main id="contenu" className="flex flex-col gap-4 px-4 py-6">
        <p className="text-muted">
          {lots.length} lot{lots.length > 1 ? "s" : ""} déclaré{lots.length > 1 ? "s" : ""}, du plus
          récent au plus ancien.
        </p>
        <h2 className="sr-only">Lots déclarés</h2>
        <ul className="flex flex-col gap-4">
          {lots.map((lot) => (
            <li key={lot.id}>
              <MyLotCard lot={lot} />
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
