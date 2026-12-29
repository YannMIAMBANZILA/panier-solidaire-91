import { Router } from "express";
import { z } from "zod";
import type { FoodCategory, Prisma } from "../generated/prisma/client.js";
import { todayInParis } from "../lib/dates.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { newVoucherCode } from "../lib/voucher-code.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

/**
 * Parcours association (sprint 2) :
 * - US-ASSO-01 : lots disponibles, filtrés selon la chaîne du froid ;
 * - US-ASSO-02 : réservation univoque et bons de collecte.
 */

const COLD_CATEGORIES: FoodCategory[] = ["FRESH", "FROZEN"];

const offerSelect = {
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

function serializeOffer(lot: OfferRow) {
  return {
    ...lot,
    weightKg: Number(lot.weightKg),
    marketValueEur: Number(lot.marketValueEur),
    expirationDate: lot.expirationDate.toISOString().slice(0, 10),
  };
}

const reservationSelect = {
  id: true,
  code: true,
  reservedAt: true,
  collectedAt: true,
  cancelledAt: true,
  lot: { select: offerSelect },
} satisfies Prisma.CollectionVoucherSelect;

type ReservationRow = Prisma.CollectionVoucherGetPayload<{ select: typeof reservationSelect }>;

function serializeReservation(v: ReservationRow) {
  return { ...v, lot: serializeOffer(v.lot) };
}

/** L'association du bénévole connecté, avec sa capacité « froid » (relue en base à chaque appel). */
async function associationOf(organizationId: string | null) {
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
function claimableWhere(now: Date): Prisma.FoodLotWhereInput {
  return {
    status: "AVAILABLE",
    pickupEnd: { gt: now },
    expirationDate: { gte: new Date(`${todayInParis()}T00:00:00.000Z`) },
  };
}

const idParam = z.uuid();

/** Monté sur /api/v1/lots après lotsRouter : rôle vérifié route par route. */
export const associationLotsRouter = Router();
const asAssociation = [requireAuth, requireRole("ASSOCIATION")];

/**
 * GET /api/v1/lots/available : lots réservables, les plus urgents d'abord (US-ASSO-01).
 * Sans véhicule frigorifique, les lots frais et surgelés sont exclus côté API ;
 * `hiddenColdCount` permet à l'interface d'expliquer pourquoi.
 */
associationLotsRouter.get("/available", ...asAssociation, async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const base = claimableWhere(new Date());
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
  res.json({
    lots: lots.map(serializeOffer),
    hasColdVehicle: asso.hasColdVehicle,
    hiddenColdCount,
  });
});

/**
 * GET /api/v1/lots/:id/offer : détail d'un lot (E-ASSO-02), visible s'il est réservable
 * ou réservé par cette association.
 */
associationLotsRouter.get("/:id/offer", ...asAssociation, async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const id = idParam.safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "NOT_FOUND", "Lot introuvable");
  const lot = await prisma.foodLot.findFirst({
    where: {
      id: id.data,
      OR: [claimableWhere(new Date()), { voucher: { associationId: asso.id } }],
    },
    select: { ...offerSelect, voucher: { select: { id: true, associationId: true } } },
  });
  if (!lot) throw new HttpError(404, "NOT_FOUND", "Ce lot n'est plus disponible");
  const { voucher, ...offer } = lot;
  res.json({
    lot: serializeOffer(offer),
    coldBlocked: !asso.hasColdVehicle && COLD_CATEGORIES.includes(lot.category),
    reservationId: voucher?.associationId === asso.id ? voucher.id : null,
  });
});

/**
 * POST /api/v1/lots/:id/claim : réserver un lot (US-ASSO-02).
 * La mise à jour conditionnelle `WHERE status = 'AVAILABLE'` est atomique dans PostgreSQL :
 * sur deux demandes simultanées, une seule modifie la ligne, l'autre reçoit 409.
 */
associationLotsRouter.post("/:id/claim", ...asAssociation, async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const id = idParam.safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "NOT_FOUND", "Lot introuvable");

  const where: Prisma.FoodLotWhereInput = { id: id.data, ...claimableWhere(new Date()) };
  if (!asso.hasColdVehicle) where.category = { notIn: COLD_CATEGORIES };

  const reservation = await prisma.$transaction(async (tx) => {
    const { count } = await tx.foodLot.updateMany({ where, data: { status: "RESERVED" } });
    if (count === 0) return null;
    return tx.collectionVoucher.create({
      data: { code: newVoucherCode(), lotId: id.data, associationId: asso.id },
      select: reservationSelect,
    });
  });

  if (!reservation) {
    const lot = await prisma.foodLot.findUnique({
      where: { id: id.data },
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
  res.status(201).json({ reservation: serializeReservation(reservation) });
});

export const reservationsRouter = Router();
reservationsRouter.use(requireAuth, requireRole("ASSOCIATION"));

/** GET /api/v1/reservations : bons de collecte de l'association (E-ASSO-05). */
reservationsRouter.get("/", async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const rows = await prisma.collectionVoucher.findMany({
    where: { associationId: asso.id },
    select: reservationSelect,
    orderBy: { reservedAt: "desc" },
    take: 100,
  });
  res.json({ reservations: rows.map(serializeReservation) });
});

/** GET /api/v1/reservations/:id : un bon de collecte (E-ASSO-03), seulement le sien. */
reservationsRouter.get("/:id", async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const id = idParam.safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "NOT_FOUND", "Réservation introuvable");
  const row = await prisma.collectionVoucher.findFirst({
    where: { id: id.data, associationId: asso.id },
    select: reservationSelect,
  });
  if (!row) throw new HttpError(404, "NOT_FOUND", "Réservation introuvable");
  res.json({ reservation: serializeReservation(row) });
});
