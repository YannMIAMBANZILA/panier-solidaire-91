import { timingSafeEqual } from "node:crypto";
import type { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { newPickupCode, newVoucherCode } from "../lib/voucher-code.js";
import type { CollectInput } from "../schemas/collect.js";
import {
  type Association,
  COLD_CATEGORIES,
  claimableWhere,
  reservationSelect,
  serializeReservation,
} from "./association-queries.js";

/** Réservation (US-ASSO-02), collecte (US-ASSO-03) et bons de collecte de l'association. */

/**
 * Réserve un lot. La mise à jour conditionnelle `WHERE status = 'AVAILABLE'` est atomique dans
 * PostgreSQL : sur deux demandes simultanées, une seule modifie la ligne, l'autre reçoit 409.
 */
export async function claimLot(asso: Association, lotId: string, now = new Date()) {
  const where: Prisma.FoodLotWhereInput = { id: lotId, ...claimableWhere(now) };
  if (!asso.hasColdVehicle) where.category = { notIn: COLD_CATEGORIES };

  const reservation = await prisma.$transaction(async (tx) => {
    const { count } = await tx.foodLot.updateMany({ where, data: { status: "RESERVED" } });
    if (count === 0) return null;
    return tx.collectionVoucher.create({
      data: {
        code: newVoucherCode(),
        pickupCode: newPickupCode(),
        lotId,
        associationId: asso.id,
      },
      select: reservationSelect,
    });
  });
  if (reservation) return serializeReservation(reservation);

  // Échec : on relit le lot pour donner la vraie raison.
  const lot = await prisma.foodLot.findUnique({
    where: { id: lotId },
    select: { status: true, category: true },
  });
  if (!lot) throw new HttpError(404, "NOT_FOUND", "Lot introuvable");
  if (
    lot.status === "AVAILABLE" &&
    !asso.hasColdVehicle &&
    COLD_CATEGORIES.includes(lot.category)
  ) {
    throw new HttpError(
      403,
      "COLD_CHAIN_REQUIRED",
      "Ce lot demande un véhicule frigorifique : votre association n'en a pas de validé.",
    );
  }
  if (lot.status === "RESERVED") {
    throw new HttpError(
      409,
      "LOT_ALREADY_RESERVED",
      "Ce lot vient d'être réservé par une autre structure.",
    );
  }
  throw new HttpError(409, "LOT_NOT_AVAILABLE", "Ce lot n'est plus disponible.");
}

/** Comparaison à temps constant : la durée ne révèle pas combien de chiffres sont justes. */
function sameCode(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * Confirme la collecte sur place. Seule l'association qui a réservé peut le faire, avec le code
 * affiché chez le commerce. Le poids et la valeur constatés sont enregistrés sur le bon (les
 * valeurs déclarées restent sur le lot) ; ce sont eux qui servent à l'attestation de don.
 */
export async function confirmCollection(asso: Association, lotId: string, input: CollectInput) {
  const { code, weightKg, marketValueEur } = input;

  // Le bon d'une autre association reste invisible : 404, comme pour un lot inconnu.
  const voucher = await prisma.collectionVoucher.findFirst({
    where: { lotId, associationId: asso.id },
    select: {
      id: true,
      pickupCode: true,
      cancelledAt: true,
      lot: { select: { status: true, weightKg: true, marketValueEur: true } },
    },
  });
  if (!voucher) throw new HttpError(404, "NOT_FOUND", "Réservation introuvable");
  if (voucher.lot.status !== "RESERVED" || voucher.cancelledAt) {
    throw new HttpError(
      409,
      "LOT_NOT_RESERVED",
      voucher.lot.status === "COLLECTED" || voucher.lot.status === "CERTIFIED"
        ? "Cette collecte est déjà confirmée."
        : "Ce lot n'est plus réservé : la collecte ne peut pas être confirmée.",
    );
  }
  if (!sameCode(code, voucher.pickupCode)) {
    throw new HttpError(
      422,
      "WRONG_CODE",
      "Code incorrect. Demandez au commerçant le code affiché sur son écran « Mes lots ».",
    );
  }

  const reservation = await prisma.$transaction(async (tx) => {
    // Mise à jour conditionnelle : deux confirmations simultanées ne passent qu'une fois.
    const { count } = await tx.foodLot.updateMany({
      where: { id: lotId, status: "RESERVED" },
      data: { status: "COLLECTED" },
    });
    if (count === 0) return null;
    return tx.collectionVoucher.update({
      where: { id: voucher.id },
      data: {
        collectedAt: new Date(),
        collectedWeightKg: weightKg ?? voucher.lot.weightKg,
        collectedValueEur: marketValueEur ?? voucher.lot.marketValueEur,
      },
      select: reservationSelect,
    });
  });
  if (!reservation) {
    throw new HttpError(409, "LOT_NOT_RESERVED", "Cette collecte est déjà confirmée.");
  }
  return serializeReservation(reservation);
}

/** Bons de collecte de l'association, les plus récents d'abord (E-ASSO-05). */
export async function listReservations(asso: Association) {
  const rows = await prisma.collectionVoucher.findMany({
    where: { associationId: asso.id },
    select: reservationSelect,
    orderBy: { reservedAt: "desc" },
    take: 100,
  });
  return rows.map(serializeReservation);
}

/** Un bon de collecte (E-ASSO-03), seulement s'il appartient à l'association. */
export async function getReservation(asso: Association, id: string) {
  const row = await prisma.collectionVoucher.findFirst({
    where: { id, associationId: asso.id },
    select: reservationSelect,
  });
  if (!row) throw new HttpError(404, "NOT_FOUND", "Réservation introuvable");
  return serializeReservation(row);
}
