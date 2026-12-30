import { Snowflake, Thermometer, Wheat } from "lucide-react";
import { CATEGORY_LABEL, type FoodCategory } from "@/lib/lots";

const ICON = { DRY: Wheat, FRESH: Thermometer, FROZEN: Snowflake } as const;

/** Catégorie d'un lot : icône + libellé (le froid se lit sans la couleur). */
export function CategoryBadge({ category }: { category: FoodCategory }) {
  const Icon = ICON[category];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border-2 border-border px-3 py-0.5 text-caption font-bold">
      <Icon aria-hidden="true" className="size-4" />
      {CATEGORY_LABEL[category]}
    </span>
  );
}
