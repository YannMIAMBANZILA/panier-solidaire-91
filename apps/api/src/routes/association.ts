import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { timingSafeEqual } from "node:crypto";
import { z } from "zod";
import type { FoodCategory, Prisma } from "../generated/prisma/client.js";
import { todayInParis } from "../lib/dates.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { newPickupCode, newVoucherCode } from "../lib/voucher-code.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

/**
 * Parcours association (sprint 2) :
 * - US-ASSO-01 : lots disponibles, filtrés selon la chaîne du froid ;
 * - US-ASSO-02 : réservation univoque et bons de collecte ;
 * - US-ASSO-03 : confirmation de la collecte sur place.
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
  collectedWeightKg: true,
  collectedValueEur: true,
  cancelledAt: true,
  lot: { select: offerSelect },
} satisfies Prisma.CollectionVoucherSelect;

type ReservationRow = Prisma.CollectionVoucherGetPayload<{ select: typeof reservationSelect }>;

function serializeReservation(v: ReservationRow) {
  return {
    ...v,
    collectedWeightKg: v.collectedWeightKg === null ? null : Number(v.collectedWeightKg),
    collectedValueEur: v.collectedValueEur === null ? null : Number(v.collectedValueEur),
    lot: serializeOffer(v.lot),
  };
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
      data: {
        code: newVoucherCode(),
        pickupCode: newPickupCode(),
        lotId: id.data,
        associationId: asso.id,
      },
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

const collectSchema = z.object({
  code: z
    .string()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Le code compte 6 chiffres")),
  weightKg: z.number().positive("Indiquez un poids supérieur à 0").max(9999.99).optional(),
  marketValueEur: z
    .number()
    .min(0, "La valeur ne peut pas être négative")
    .max(99999999.99)
    .optional(),
});

/** 10 codes faux par quart d'heure et par bénévole : 6 chiffres ne se devinent pas en 10 essais. */
const collectLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => req.user!.id,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "TOO_MANY_ATTEMPTS",
    message: "Trop de codes erronés. Réessayez dans un quart d'heure ou contactez la coordination.",
  },
});

function sameCode(a: string, b: string) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

/**
 * POST /api/v1/lots/:id/collect : confirmer la collecte sur place (US-ASSO-03).
 * Seule l'association qui a réservé peut le faire, avec le code affiché chez le commerce.
 * Le poids et la valeur constatés sont enregistrés sur le bon (les valeurs déclarées restent
 * sur le lot) ; ce sont eux qui serviront à l'attestation de don.
 */
associationLotsRouter.post("/:id/collect", ...asAssociation, collectLimiter, async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const id = idParam.safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "NOT_FOUND", "Réservation introuvable");
  const parsed = collectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: "Certains champs sont à corriger",
      fields: z.flattenError(parsed.error).fieldErrors,
    });
    return;
  }
  const { code, weightKg, marketValueEur } = parsed.data;

  // Le bon d'une autre association reste invisible : 404, comme pour un lot inconnu.
  const voucher = await prisma.collectionVoucher.findFirst({
    where: { lotId: id.data, associationId: asso.id },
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
      where: { id: id.data, status: "RESERVED" },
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
  res.json({ reservation: serializeReservation(reservation) });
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
