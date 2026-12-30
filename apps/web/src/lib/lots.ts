import type { LotStatus } from "@/components/ui/status-badge";

export type FoodCategory = "DRY" | "FRESH" | "FROZEN";

export type Lot = {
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
  createdAt: string;
  voucher: {
    reservedAt: string;
    collectedAt: string | null;
    /** Code de retrait à donner au bénévole (visible du seul commerce). */
    pickupCode: string;
    collectedWeightKg: number | null;
    collectedValueEur: number | null;
    association: { name: string; city: string };
  } | null;
};

export const CATEGORY_LABEL: Record<FoodCategory, string> = {
  DRY: "Sec",
  FRESH: "Frais",
  FROZEN: "Surgelé",
};

/** Prix indicatif au kilo pour proposer une valeur marchande (modifiable). */
export const SUGGESTED_EUR_PER_KG: Record<FoodCategory, number> = {
  DRY: 3,
  FRESH: 4,
  FROZEN: 5,
};

const TZ = "Europe/Paris";

/** « 19 h 30 », « 9 h » : format horaire français des maquettes. */
export function formatHour(iso: string | Date): string {
  const parts = new Intl.DateTimeFormat("fr-FR", {
    timeZone: TZ,
    hour: "numeric",
    minute: "2-digit",
  }).formatToParts(new Date(iso));
  const h = parts.find((p) => p.type === "hour")?.value ?? "";
  const m = parts.find((p) => p.type === "minute")?.value ?? "00";
  return m === "00" ? `${Number(h)} h` : `${Number(h)} h ${m}`;
}

/** « aujourd'hui », « demain » ou « lun. 4 janv. ». */
export function formatDay(iso: string | Date): string {
  const fmt = (d: Date) =>
    new Intl.DateTimeFormat("en-CA", { timeZone: TZ, dateStyle: "short" }).format(d);
  const day = fmt(new Date(iso));
  const now = new Date();
  if (day === fmt(now)) return "aujourd'hui";
  if (day === fmt(new Date(now.getTime() + 86400000))) return "demain";
  return new Intl.DateTimeFormat("fr-FR", {
    timeZone: TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(new Date(iso));
}

export function formatSlot(start: string, end: string): string {
  return `${formatDay(start)} ${formatHour(start)} – ${formatHour(end)}`;
}

/** Date limite AAAA-MM-JJ → « 28 décembre ». */
export function formatExpiration(isoDate: string): string {
  return new Intl.DateTimeFormat("fr-FR", {
    day: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(`${isoDate}T00:00:00Z`));
}

export const euro = (v: number) =>
  v.toLocaleString("fr-FR", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });

/** Lot vu par une association (US-ASSO-01) : avec le commerce donateur. */
export type Offer = Omit<Lot, "createdAt" | "voucher"> & {
  donor: { name: string; address: string; postalCode: string; city: string };
};

/** Bon de collecte (US-ASSO-02). */
export type Reservation = {
  id: string;
  code: string;
  reservedAt: string;
  collectedAt: string | null;
  collectedWeightKg: number | null;
  collectedValueEur: number | null;
  cancelledAt: string | null;
  lot: Offer;
};

/** Urgence écrite en toutes lettres : « À récupérer avant 18 h aujourd'hui ». */
export function urgency(lot: Pick<Lot, "pickupStart" | "pickupEnd">): {
  text: string;
  urgent: boolean;
} {
  if (formatDay(lot.pickupEnd) === "aujourd'hui") {
    return { text: `À récupérer avant ${formatHour(lot.pickupEnd)} aujourd'hui`, urgent: true };
  }
  return { text: `Retrait ${formatSlot(lot.pickupStart, lot.pickupEnd)}`, urgent: false };
}

/** « 482915 » → « 482 915 » : plus facile à lire à voix haute. */
export const formatPickupCode = (code: string) => `${code.slice(0, 3)} ${code.slice(3)}`;
