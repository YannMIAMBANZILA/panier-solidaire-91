import { Snowflake, Thermometer, Wheat } from "lucide-react";
import { StatusBadge, type LotStatus } from "@/components/ui/status-badge";

export type FoodCategory = "DRY" | "FRESH" | "FROZEN";

const CATEGORY = {
  DRY: { label: "Sec", Icon: Wheat },
  FRESH: { label: "Frais", Icon: Thermometer },
  FROZEN: { label: "Surgelé", Icon: Snowflake },
} as const;

export type LotCardProps = {
  title: string;
  donor: string;
  category: FoodCategory;
  weightKg: number;
  pickup: string;
  status: LotStatus;
  urgent?: string;
};

/** Carte de lot (écrans E-ASSO-01 et E-COM-07). */
export function LotCard({
  title,
  donor,
  category,
  weightKg,
  pickup,
  status,
  urgent,
}: LotCardProps) {
  const { label, Icon } = CATEGORY[category];
  return (
    <article className="flex flex-col gap-3 rounded-card bg-white p-6 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-title-22 text-text">{title}</h3>
        <StatusBadge status={status} />
      </div>
      <p className="text-muted">{donor}</p>
      <ul className="flex flex-wrap gap-2 text-caption">
        <li className="inline-flex items-center gap-1 rounded-full border border-border px-3 py-1">
          <Icon aria-hidden="true" className="size-4" />
          {label}
        </li>
        <li className="inline-flex items-center rounded-full border border-border px-3 py-1">
          {weightKg.toLocaleString("fr-FR")} kg
        </li>
        <li className="inline-flex items-center rounded-full border border-border px-3 py-1">
          {pickup}
        </li>
      </ul>
      {urgent ? (
        <p className="font-bold text-coral-text">
          <span aria-hidden="true">⚠ </span>
          {urgent}
        </p>
      ) : null}
    </article>
  );
}
