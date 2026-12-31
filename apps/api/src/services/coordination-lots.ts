import type { Prisma } from "../generated/prisma/client.js";
import { periodBounds } from "../lib/certificates.js";
import { HttpError } from "../lib/http-error.js";
import { computeLotStats, isAtRisk, sortByUrgency } from "../lib/lot-urgency.js";
import { prisma } from "../lib/prisma.js";
import type { LotFilters } from "../schemas/lot-filters.js";
import { expireOverdueLots } from "./lot-expiry.js";

/** Suivi de tous les lots du réseau par la coordination (US-COORD-04). */

const MAX_ROWS = 500;

const rowSelect = {
  id: true,
  title: true,
  category: true,
  weightKg: true,
  status: true,
  pickupStart: true,
  pickupEnd: true,
  expirationDate: true,
  createdAt: true,
  donor: { select: { id: true, name: true, city: true } },
  voucher: {
    select: { collectedAt: true, association: { select: { id: true, name: true } } },
  },
} satisfies Prisma.FoodLotSelect;

export async function listNetworkLots(filters: LotFilters, now: Date = new Date()) {
  await expireOverdueLots(now);

  const where: Prisma.FoodLotWhereInput = {
    status: filters.status,
    donorId: filters.donorId,
  };
  if (filters.from || filters.to) {
    const { start, end } = periodBounds(filters.from ?? "2000-01-01", filters.to ?? "2999-12-31");
    where.pickupStart = { gte: start, lt: end };
  }

  const since = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
  const [rows, recent] = await Promise.all([
    prisma.foodLot.findMany({ where, select: rowSelect, take: MAX_ROWS }),
    // Indicateurs sur 7 jours, quels que soient les filtres (bandeau E-COORD-02).
    prisma.foodLot.findMany({
      where: {
        OR: [
          { createdAt: { gte: since } },
          { pickupEnd: { gte: since } },
          { voucher: { collectedAt: { gte: since } } },
        ],
      },
      select: {
        status: true,
        pickupEnd: true,
        createdAt: true,
        voucher: { select: { collectedAt: true } },
      },
    }),
  ]);

  const flat = <T extends { voucher: { collectedAt: Date | null } | null }>(l: T) => ({
    ...l,
    collectedAt: l.voucher?.collectedAt ?? null,
  });
  const lots = sortByUrgency(rows.map(flat), now).map((l) => ({
    id: l.id,
    title: l.title,
    category: l.category,
    weightKg: Number(l.weightKg),
    status: l.status,
    pickupStart: l.pickupStart,
    pickupEnd: l.pickupEnd,
    expirationDate: l.expirationDate.toISOString().slice(0, 10),
    donor: l.donor,
    association: l.voucher?.association ?? null,
    atRisk: isAtRisk(l, now),
  }));
  return {
    lots,
    truncated: rows.length === MAX_ROWS,
    stats: computeLotStats(recent.map(flat), now),
  };
}

/** Fiche d'un lot (E-COORD-05) avec l'historique reconstitué à partir des dates enregistrées. */
export async function getNetworkLot(id: string, now: Date = new Date()) {
  await expireOverdueLots(now);
  const lot = await prisma.foodLot.findUnique({
    where: { id },
    select: {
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
      donor: {
        select: { id: true, name: true, address: true, postalCode: true, city: true, phone: true },
      },
      voucher: {
        select: {
          code: true,
          reservedAt: true,
          collectedAt: true,
          collectedWeightKg: true,
          collectedValueEur: true,
          cancelledAt: true,
          cancelReason: true,
          association: { select: { id: true, name: true, city: true, phone: true } },
          certificate: { select: { id: true, number: true, issuedAt: true } },
        },
      },
    },
  });
  if (!lot) throw new HttpError(404, "NOT_FOUND", "Lot introuvable");

  const v = lot.voucher;
  const history = [
    { at: lot.createdAt, label: `Déclaré par ${lot.donor.name}` },
    v && { at: v.reservedAt, label: `Réservé par ${v.association.name} (bon ${v.code})` },
    v?.collectedAt && { at: v.collectedAt, label: "Collecte confirmée avec le code de retrait" },
    v?.cancelledAt && {
      at: v.cancelledAt,
      label: `Réservation annulée${v.cancelReason ? ` : ${v.cancelReason}` : ""}`,
    },
    v?.certificate && { at: v.certificate.issuedAt, label: `Attesté (${v.certificate.number})` },
    lot.status === "EXPIRED" && {
      at: lot.pickupEnd,
      label: "Expiré : créneau terminé sans réservation",
    },
  ]
    .filter((e): e is { at: Date; label: string } => Boolean(e))
    .sort((a, b) => a.at.getTime() - b.at.getTime());

  return {
    ...lot,
    weightKg: Number(lot.weightKg),
    marketValueEur: Number(lot.marketValueEur),
    expirationDate: lot.expirationDate.toISOString().slice(0, 10),
    voucher: v && {
      ...v,
      collectedWeightKg: v.collectedWeightKg === null ? null : Number(v.collectedWeightKg),
      collectedValueEur: v.collectedValueEur === null ? null : Number(v.collectedValueEur),
    },
    atRisk: isAtRisk(lot, now),
    history,
  };
}
