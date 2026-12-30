import Link from "next/link";
import { TriangleAlert } from "lucide-react";
import { CategoryBadge } from "@/components/ui/category-badge";
import { urgency, type Offer } from "@/lib/lots";
import { cn } from "@/lib/utils";

/** Carte d'un lot disponible (E-ASSO-01), triée par urgence côté API. */
export function OfferCard({ lot }: { lot: Offer }) {
  const { text, urgent } = urgency(lot);
  return (
    <article className="flex flex-col gap-2 rounded-card bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-heading text-title-22">{lot.donor.name}</h3>
        <CategoryBadge category={lot.category} />
      </div>
      <p>
        {lot.title} · ≈ {lot.weightKg.toLocaleString("fr-FR")} kg
      </p>
      <p
        className={cn("flex items-center gap-1.5", urgent ? "font-bold text-error" : "text-muted")}
      >
        {urgent ? <TriangleAlert aria-hidden="true" className="size-4 shrink-0" /> : null}
        {text} · {lot.donor.city}
      </p>
      <Link
        href={`/association/lots/${lot.id}`}
        className={cn(
          "mt-2 inline-flex min-h-touch items-center justify-center rounded-full border-2 border-primary px-6 font-bold",
          urgent
            ? "bg-primary text-white hover:bg-primary/90"
            : "bg-white text-primary hover:bg-bg",
        )}
      >
        Réserver
        <span className="sr-only">
          {" "}
          : {lot.title}, {lot.donor.name}
        </span>
      </Link>
    </article>
  );
}
