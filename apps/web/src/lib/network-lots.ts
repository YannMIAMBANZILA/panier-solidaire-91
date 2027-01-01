import type { FoodCategory } from "@/lib/lots";
import type { LotStatus } from "@/components/ui/status-badge";

/** Suivi des lots du réseau par la coordination (US-COORD-04). */
export type NetworkLot = {
  id: string;
  title: string;
  category: FoodCategory;
  weightKg: number;
  status: LotStatus;
  pickupStart: string;
  pickupEnd: string;
  expirationDate: string;
  donor: { id: string; name: string; city: string };
  association: { id: string; name: string } | null;
  atRisk: boolean;
};

export type LotStats = {
  publishedLast7Days: number;
  collectedLast7Days: number;
  atRisk: number;
  expiredLast7Days: number;
};

export type NetworkLotDetail = {
  id: string;
  title: string;
  category: FoodCategory;
  weightKg: number;
  marketValueEur: number;
  expirationDate: string;
  expirationType: "DLC" | "DDM";
  pickupStart: string;
  pickupEnd: string;
  notes: string | null;
  status: LotStatus;
  donor: { name: string; address: string; postalCode: string; city: string; phone: string | null };
  voucher: {
    code: string;
    collectedWeightKg: number | null;
    collectedValueEur: number | null;
    association: { name: string; city: string; phone: string | null };
    certificate: { id: string; number: string } | null;
  } | null;
  atRisk: boolean;
  history: { at: string; label: string }[];
};

export const STATUS_OPTIONS: { value: LotStatus; label: string }[] = [
  { value: "AVAILABLE", label: "Disponible" },
  { value: "RESERVED", label: "Réservé" },
  { value: "COLLECTED", label: "Collecté" },
  { value: "CERTIFIED", label: "Attesté" },
  { value: "EXPIRED", label: "Expiré" },
  { value: "CANCELLED", label: "Annulé" },
];

/** « 31/12/2026 à 18 h 40 » */
export function formatDateTime(iso: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: "Europe/Paris",
    dateStyle: "short",
    timeStyle: "short",
  })
    .format(new Date(iso))
    .replace(" ", " à ")
    .replace(":", " h ");
}

export const formatDate = (isoDay: string) =>
  new Intl.DateTimeFormat("fr-FR", { timeZone: "UTC", dateStyle: "short" }).format(
    new Date(`${isoDay}T00:00:00Z`),
  );
