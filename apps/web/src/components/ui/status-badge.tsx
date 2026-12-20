import { Ban, CheckCircle2, Clock, FileCheck2, PackageOpen, TriangleAlert } from "lucide-react";
import { cn } from "@/lib/utils";

export type LotStatus =
  "AVAILABLE" | "RESERVED" | "COLLECTED" | "CANCELLED" | "EXPIRED" | "CERTIFIED";

const STATUS = {
  AVAILABLE: {
    label: "Disponible",
    Icon: PackageOpen,
    cls: "bg-status-disponible-bg text-status-disponible",
  },
  RESERVED: { label: "Réservé", Icon: Clock, cls: "bg-status-reserve-bg text-status-reserve" },
  COLLECTED: {
    label: "Collecté",
    Icon: CheckCircle2,
    cls: "bg-status-collecte-bg text-status-collecte",
  },
  CANCELLED: { label: "Annulé", Icon: Ban, cls: "bg-status-annule-bg text-status-annule" },
  EXPIRED: { label: "Expiré", Icon: TriangleAlert, cls: "bg-status-expire-bg text-status-expire" },
  CERTIFIED: {
    label: "Attesté",
    Icon: FileCheck2,
    cls: "bg-status-atteste-bg text-status-atteste",
  },
} as const;

/** Statut d'un lot : toujours icône + libellé (RGAA 3.1, information non portée par la couleur seule). */
export function StatusBadge({ status, className }: { status: LotStatus; className?: string }) {
  const { label, Icon, cls } = STATUS[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-caption font-bold",
        cls,
        className,
      )}
    >
      <Icon aria-hidden="true" className="size-4" />
      {label}
    </span>
  );
}
