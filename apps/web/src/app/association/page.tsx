import type { Metadata } from "next";
import Link from "next/link";
import { Info } from "lucide-react";
import { OfferCard } from "@/components/association/offer-card";
import { PageHeader } from "@/components/page-header";
import { apiGet } from "@/lib/api";
import { CATEGORY_LABEL, type FoodCategory, type Offer } from "@/lib/lots";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Lots disponibles" };

type Available = { lots: Offer[]; hasColdVehicle: boolean; hiddenColdCount: number };

const CATEGORIES: FoodCategory[] = ["FRESH", "DRY", "FROZEN"];

/** E-ASSO-01 · Lots disponibles, les plus urgents d'abord (US-ASSO-01). */
export default async function AssociationHome({ searchParams }: PageProps<"/association">) {
  const { categorie } = await searchParams;
  const { lots, hiddenColdCount } = await apiGet<Available>("/lots/available");
  const active = CATEGORIES.find((c) => c === categorie) ?? null;
  const shown = active ? lots.filter((l) => l.category === active) : lots;
  const present = CATEGORIES.filter((c) => lots.some((l) => l.category === c));

  const chip = (href: string, label: string, current: boolean) => (
    <Link
      key={href}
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
      <PageHeader title="Lots disponibles" />
      <main id="contenu" className="flex flex-col gap-6 px-4 py-6">
        {present.length > 1 ? (
          <nav aria-label="Filtrer par catégorie" className="flex flex-wrap gap-2">
            {chip("/association", `Tous (${lots.length})`, active === null)}
            {present.map((c) =>
              chip(`/association?categorie=${c}`, CATEGORY_LABEL[c], active === c),
            )}
          </nav>
        ) : null}

        {hiddenColdCount > 0 ? (
          <p className="flex gap-2 rounded-card border-2 border-border bg-white p-4">
            <Info aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-primary" />
            <span>
              {hiddenColdCount === 1
                ? "1 lot frais ou surgelé est masqué"
                : `${hiddenColdCount} lots frais ou surgelés sont masqués`}{" "}
              : votre association n&apos;a pas de véhicule frigorifique validé. La coordination peut
              l&apos;enregistrer sur votre fiche.
            </span>
          </p>
        ) : null}

        <h2 className="sr-only">Lots disponibles à la réservation</h2>
        {shown.length === 0 ? (
          <p className="rounded-card bg-white p-6 text-muted">
            Aucun lot disponible pour le moment. Les nouveaux lots apparaissent ici dès leur
            déclaration par un commerce.
          </p>
        ) : (
          <ul className="flex flex-col gap-4" aria-label="Lots, du plus urgent au moins urgent">
            {shown.map((lot) => (
              <li key={lot.id}>
                <OfferCard lot={lot} />
              </li>
            ))}
          </ul>
        )}
      </main>
    </>
  );
}
