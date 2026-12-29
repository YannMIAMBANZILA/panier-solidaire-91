import type { Metadata } from "next";
import Link from "next/link";
import { CircleCheck, Plus } from "lucide-react";
import { MyLotCard } from "@/components/commerce/my-lot-card";
import { PageHeader } from "@/components/page-header";
import { apiGet } from "@/lib/api";
import type { Lot } from "@/lib/lots";
import { requireRole } from "@/lib/session";

export const metadata: Metadata = { title: "Accueil commerce" };

/** E-COM-01 · Accueil commerce (US-COM-01 point d'entrée, US-COM-02 lots du jour). */
export default async function CommerceHome({ searchParams }: PageProps<"/commerce">) {
  const session = await requireRole("COMMERCE");
  const { publie } = await searchParams;
  const { lots } = await apiGet<{ lots: Lot[] }>("/lots/mine?scope=today");

  return (
    <>
      <PageHeader title={`Bonjour ${session.firstName}`} />
      <main id="contenu" className="flex flex-col gap-6 px-4 py-6">
        <div role="status" className="empty:hidden">
          {publie ? (
            <p className="flex items-center gap-2 rounded-card bg-status-collecte-bg p-4 font-bold text-status-collecte">
              <CircleCheck aria-hidden="true" className="size-5 shrink-0" />
              Lot publié : les associations habilitées le voient dès maintenant.
            </p>
          ) : null}
        </div>

        <section aria-labelledby="declarer" className="flex flex-col gap-4">
          <h2 id="declarer" className="text-title-22">
            Déclarer un lot
          </h2>
          <Link
            href="/commerce/nouveau-lot"
            className="flex min-h-28 items-center justify-center gap-2 rounded-card border-2 border-dashed border-primary bg-white font-heading text-title-22 text-primary hover:bg-bg"
          >
            <Plus aria-hidden="true" className="size-6" />
            Nouveau lot
          </Link>
        </section>

        <section aria-labelledby="du-jour" className="flex flex-col gap-4">
          <h2 id="du-jour" className="text-title-22">
            Mes lots du jour
          </h2>
          {lots.length === 0 ? (
            <p className="rounded-card bg-white p-6 text-muted">
              Aucun lot en cours. Déclarez vos invendus en moins d&apos;une minute.
            </p>
          ) : (
            <ul className="flex flex-col gap-4">
              {lots.map((lot) => (
                <li key={lot.id}>
                  <MyLotCard lot={lot} />
                </li>
              ))}
            </ul>
          )}
        </section>
      </main>
    </>
  );
}
