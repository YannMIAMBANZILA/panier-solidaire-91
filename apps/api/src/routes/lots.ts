import { Router } from "express";
import { z } from "zod";
import type { Prisma } from "../generated/prisma/client.js";
import { startOfTodayInParis, todayInParis } from "../lib/dates.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { expireOverdueLots } from "../services/lot-expiry.js";

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Schéma de déclaration d'un lot (US-COM-01, critères d'acceptation). */
export const createLotSchema = z
  .object({
    category: z.enum(["DRY", "FRESH", "FROZEN"]),
    title: z.string().trim().min(2, "Décrivez le lot en 2 caractères minimum").max(120),
    weightKg: z.coerce.number().positive("Le poids doit être supérieur à 0").max(9999),
    marketValueEur: z.coerce.number().positive("La valeur doit être supérieure à 0").max(99999),
    expirationType: z.enum(["DLC", "DDM"]),
    expirationDate: z.string().regex(ISO_DATE, "Date au format AAAA-MM-JJ"),
    pickupStart: z.coerce.date(),
    pickupEnd: z.coerce.date(),
    notes: z.string().trim().max(500).optional(),
  })
  .superRefine((lot, ctx) => {
    // Comparaison de chaînes AAAA-MM-JJ : sûre et indépendante du fuseau du serveur.
    if (lot.expirationDate < todayInParis()) {
      ctx.addIssue({
        code: "custom",
        path: ["expirationDate"],
        message: "La date limite est déjà passée",
      });
    }
    if (lot.pickupEnd <= lot.pickupStart) {
      ctx.addIssue({
        code: "custom",
        path: ["pickupEnd"],
        message: "La fin du créneau doit être après le début",
      });
    }
    if (lot.pickupEnd <= new Date()) {
      ctx.addIssue({ code: "custom", path: ["pickupEnd"], message: "Ce créneau est déjà passé" });
    }
  });

const lotSelect = {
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
  createdAt: true,
  voucher: {
    select: {
      reservedAt: true,
      collectedAt: true,
      pickupCode: true,
      collectedWeightKg: true,
      collectedValueEur: true,
      association: { select: { name: true, city: true } },
    },
  },
} satisfies Prisma.FoodLotSelect;

type LotRow = Prisma.FoodLotGetPayload<{ select: typeof lotSelect }>;

/** Décimaux Prisma → nombres, date limite → AAAA-MM-JJ. */
export function serializeLot(lot: LotRow) {
  return {
    ...lot,
    weightKg: Number(lot.weightKg),
    marketValueEur: Number(lot.marketValueEur),
    expirationDate: lot.expirationDate.toISOString().slice(0, 10),
    voucher: lot.voucher && {
      ...lot.voucher,
      collectedWeightKg:
        lot.voucher.collectedWeightKg === null ? null : Number(lot.voucher.collectedWeightKg),
      collectedValueEur:
        lot.voucher.collectedValueEur === null ? null : Number(lot.voucher.collectedValueEur),
    },
  };
}

function donorIdOf(organizationId: string | null): string {
  if (!organizationId) {
    throw new HttpError(403, "NO_ORGANIZATION", "Votre compte n'est rattaché à aucun commerce");
  }
  return organizationId;
}

export const lotsRouter = Router();

lotsRouter.use(requireAuth);

/** POST /api/v1/lots : déclarer un lot (COMMERCE uniquement). */
lotsRouter.post("/", requireRole("COMMERCE"), async (req, res) => {
  const donorId = donorIdOf(req.user!.organizationId);
  const parsed = createLotSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: "Certains champs sont à corriger",
      fields: z.flattenError(parsed.error).fieldErrors,
    });
    return;
  }
  const { expirationDate, ...data } = parsed.data;
  const lot = await prisma.foodLot.create({
    data: {
      ...data,
      expirationDate: new Date(`${expirationDate}T00:00:00.000Z`),
      status: "AVAILABLE",
      donorId,
    },
    select: lotSelect,
  });
  res.status(201).json({ lot: serializeLot(lot) });
});

/**
 * GET /api/v1/lots/mine?scope=today|all : lots du commerce connecté (US-COM-02).
 * « today » = lots encore actifs (disponibles ou réservés) et ceux dont le créneau est aujourd'hui.
 */
const mineQuerySchema = z.object({ scope: z.enum(["today", "all"]).default("today") });

lotsRouter.get("/mine", requireRole("COMMERCE"), async (req, res) => {
  const donorId = donorIdOf(req.user!.organizationId);
  const query = mineQuerySchema.safeParse(req.query);
  if (!query.success) {
    throw new HttpError(400, "VALIDATION_ERROR", "Paramètre scope invalide (today ou all)");
  }
  const { scope } = query.data;
  await expireOverdueLots();
  const startOfDay = startOfTodayInParis();
  const where: Prisma.FoodLotWhereInput =
    scope === "all"
      ? { donorId }
      : {
          donorId,
          OR: [{ status: { in: ["AVAILABLE", "RESERVED"] } }, { pickupEnd: { gte: startOfDay } }],
        };
  const lots = await prisma.foodLot.findMany({
    where,
    select: lotSelect,
    orderBy: [{ pickupStart: "desc" }],
    take: scope === "all" ? 200 : 50,
  });
  res.json({ lots: lots.map(serializeLot) });
});

/** POST /api/v1/lots/:id/cancel : annuler un lot tant qu'il n'est pas réservé (US-COM-02). */
lotsRouter.post("/:id/cancel", requireRole("COMMERCE"), async (req, res) => {
  const donorId = donorIdOf(req.user!.organizationId);
  const id = z.uuid().safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "NOT_FOUND", "Lot introuvable");

  // Mise à jour conditionnelle : atomique même si une association réserve au même instant.
  const { count } = await prisma.foodLot.updateMany({
    where: { id: id.data, donorId, status: "AVAILABLE" },
    data: { status: "CANCELLED" },
  });
  if (count === 0) {
    const lot = await prisma.foodLot.findFirst({
      where: { id: id.data, donorId },
      select: { status: true },
    });
    if (!lot) throw new HttpError(404, "NOT_FOUND", "Lot introuvable");
    throw new HttpError(
      409,
      "LOT_NOT_CANCELLABLE",
      lot.status === "RESERVED"
        ? "Ce lot est déjà réservé par une association : contactez-la ou la coordination."
        : "Ce lot ne peut plus être annulé.",
    );
  }
  const lot = await prisma.foodLot.findUniqueOrThrow({ where: { id: id.data }, select: lotSelect });
  res.json({ lot: serializeLot(lot) });
});
