import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import {
  type Association,
  COLD_CATEGORIES,
  claimableWhere,
  offerSelect,
  serializeOffer,
} from "./association-queries.js";

/**
 * Lots réservables, les plus urgents d'abord (US-ASSO-01).
 * Sans véhicule frigorifique, les lots frais et surgelés sont exclus ;
 * `hiddenColdCount` permet à l'interface d'expliquer pourquoi.
 */
export async function listAvailableOffers(asso: Association, now = new Date()) {
  const base = claimableWhere(now);
  const where: Prisma.FoodLotWhereInput = asso.hasColdVehicle
    ? base
    : { ...base, category: { notIn: COLD_CATEGORIES } };

  const [lots, hiddenColdCount] = await Promise.all([
    prisma.foodLot.findMany({
      where,
      select: offerSelect,
      orderBy: [{ pickupEnd: "asc" }, { expirationDate: "asc" }],
      take: 100,
    }),
    asso.hasColdVehicle
      ? Promise.resolve(0)
      : prisma.foodLot.count({ where: { ...base, category: { in: COLD_CATEGORIES } } }),
  ]);
  return { lots: lots.map(serializeOffer), hasColdVehicle: asso.hasColdVehicle, hiddenColdCount };
}

/** Détail d'un lot (E-ASSO-02), visible s'il est réservable ou réservé par cette association. */
export async function getOffer(asso: Association, lotId: string, now = new Date()) {
  const lot = await prisma.foodLot.findFirst({
    where: {
      id: lotId,
      OR: [claimableWhere(now), { voucher: { associationId: asso.id } }],
    },
    select: { ...offerSelect, voucher: { select: { id: true, associationId: true } } },
  });
  if (!lot) throw new HttpError(404, "NOT_FOUND", "Ce lot n'est plus disponible");
  const { voucher, ...offer } = lot;
  return {
    lot: serializeOffer(offer),
    coldBlocked: !asso.hasColdVehicle && COLD_CATEGORIES.includes(lot.category),
    reservationId: voucher?.associationId === asso.id ? voucher.id : null,
  };
}
