import { Prisma } from "../generated/prisma/client.js";
import { periodBounds, type CollectedLine } from "../lib/certificates.js";
import { HttpError } from "../lib/http-error.js";
import type { Period } from "../schemas/period.js";

/** Lectures en base des attestations : les routes et la génération s'appuient dessus. */

export async function donorOrThrow(db: Prisma.TransactionClient, donorId: string) {
  const donor = await db.organization.findFirst({
    where: { id: donorId, type: "DONOR_COMMERCE" },
    select: { id: true, name: true, siret: true, address: true, postalCode: true, city: true },
  });
  if (!donor) throw new HttpError(404, "NOT_FOUND", "Commerce introuvable");
  return donor;
}

/** Collectes candidates d'un commerce sur la période, lues en base puis filtrées par le calcul. */
export async function collectedLines(
  db: Prisma.TransactionClient,
  p: Period,
): Promise<CollectedLine[]> {
  const { start, end } = periodBounds(p.from, p.to);
  const rows = await db.collectionVoucher.findMany({
    where: {
      certificateId: null,
      collectedAt: { gte: start, lt: end },
      lot: { donorId: p.donorId, status: "COLLECTED" },
    },
    select: {
      id: true,
      certificateId: true,
      collectedAt: true,
      collectedWeightKg: true,
      collectedValueEur: true,
      association: { select: { name: true } },
      lot: {
        select: {
          id: true,
          title: true,
          category: true,
          status: true,
          weightKg: true,
          marketValueEur: true,
        },
      },
    },
  });
  return rows.map((r) => ({
    voucherId: r.id,
    lotId: r.lot.id,
    title: r.lot.title,
    category: r.lot.category,
    status: r.lot.status,
    certificateId: r.certificateId,
    collectedAt: r.collectedAt,
    collectedWeightKg: r.collectedWeightKg === null ? null : Number(r.collectedWeightKg),
    collectedValueEur: r.collectedValueEur === null ? null : Number(r.collectedValueEur),
    declaredWeightKg: Number(r.lot.weightKg),
    declaredValueEur: Number(r.lot.marketValueEur),
    associationName: r.association.name,
  }));
}

export const certificateSelect = {
  id: true,
  number: true,
  periodStart: true,
  periodEnd: true,
  valueEur: true,
  weightKg: true,
  issuedAt: true,
  donor: { select: { id: true, name: true, city: true } },
  _count: { select: { vouchers: true } },
} satisfies Prisma.TaxCertificateSelect;

type CertificateRow = Prisma.TaxCertificateGetPayload<{ select: typeof certificateSelect }>;

export function serializeCertificate(c: CertificateRow) {
  const { _count, ...rest } = c;
  return {
    ...rest,
    periodStart: c.periodStart.toISOString().slice(0, 10),
    periodEnd: c.periodEnd.toISOString().slice(0, 10),
    valueEur: Number(c.valueEur),
    weightKg: Number(c.weightKg),
    lotCount: _count.vouchers,
  };
}

/* ------------------------------------------------------------------ */
/* Coordination (US-COORD-02)                                          */
/* ------------------------------------------------------------------ */
