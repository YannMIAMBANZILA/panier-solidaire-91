import type { FoodCategory, Prisma } from "../generated/prisma/client.js";
import { todayInParis } from "../lib/dates.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";

/** Sélections, sérialisation et règles de visibilité communes au parcours association. */

export const COLD_CATEGORIES: FoodCategory[] = ["FRESH", "FROZEN"];

export const offerSelect = {
  id: true,
  title: true,
  category: true,
  weightKg: true,
  marketValueEur: true,
  expirationDate: true,
  expirationType: true,
  pickupStart: true,
  pickupEnd: true,
  notes: true,
  status: true,
  donor: { select: { name: true, address: true, postalCode: true, city: true } },
} satisfies Prisma.FoodLotSelect;

type OfferRow = Prisma.FoodLotGetPayload<{ select: typeof offerSelect }>;

export function serializeOffer(lot: OfferRow) {
  return {
    ...lot,
    weightKg: Number(lot.weightKg),
    marketValueEur: Number(lot.marketValueEur),
    expirationDate: lot.expirationDate.toISOString().slice(0, 10),
  };
}

export const reservationSelect = {
  id: true,
  code: true,
  reservedAt: true,
  collectedAt: true,
  collectedWeightKg: true,
  collectedValueEur: true,
  cancelledAt: true,
  lot: { select: offerSelect },
} satisfies Prisma.CollectionVoucherSelect;

type ReservationRow = Prisma.CollectionVoucherGetPayload<{ select: typeof reservationSelect }>;

export function serializeReservation(v: ReservationRow) {
  return {
    ...v,
    collectedWeightKg: v.collectedWeightKg === null ? null : Number(v.collectedWeightKg),
    collectedValueEur: v.collectedValueEur === null ? null : Number(v.collectedValueEur),
    lot: serializeOffer(v.lot),
  };
}

export type Association = { id: string; hasColdVehicle: boolean };

/** L'association du bénévole connecté, avec sa capacité « froid » (relue en base à chaque appel). */
export async function associationOf(organizationId: string | null): Promise<Association> {
  const org = organizationId
    ? await prisma.organization.findFirst({
        where: { id: organizationId, type: "BENEFICIARY_ASSO" },
        select: { id: true, hasColdVehicle: true },
      })
    : null;
  if (!org) {
    throw new HttpError(403, "NO_ORGANIZATION", "Votre compte n'est rattaché à aucune association");
  }
  return org;
}

/** Lots réservables maintenant : disponibles, créneau non terminé, date limite non dépassée. */
export function claimableWhere(now: Date): Prisma.FoodLotWhereInput {
  return {
    status: "AVAILABLE",
    pickupEnd: { gt: now },
    expirationDate: { gte: new Date(`${todayInParis()}T00:00:00.000Z`) },
  };
}
