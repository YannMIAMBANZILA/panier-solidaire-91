import { Prisma } from "../generated/prisma/client.js";
import { certificateNumber, computeCertificate } from "../lib/certificates.js";
import { todayInParis } from "../lib/dates.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { dateOnly, type Period } from "../schemas/period.js";
import {
  certificateSelect,
  collectedLines,
  donorOrThrow,
  serializeCertificate,
} from "./certificate-queries.js";

const MAX_ATTEMPTS = 3;

/**
 * Émet l'attestation d'un commerce sur une période (US-COORD-02).
 * Dans une transaction : lots COLLECTED → CERTIFIED (mise à jour conditionnelle), bons rattachés,
 * totaux figés. Une génération concurrente sur les mêmes lots échoue (409) sans rien écrire.
 */
export async function issueCertificate(p: Period, issuedById: string) {
  const year = Number(todayInParis().slice(0, 4));
  for (let attempt = 0; ; attempt += 1) {
    try {
      return serializeCertificate(
        await prisma.$transaction((tx) => createInTransaction(tx, p, issuedById, year, attempt)),
      );
    } catch (err) {
      // Numéro déjà pris par une émission simultanée : on retente avec le suivant.
      const duplicate = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!duplicate || attempt === MAX_ATTEMPTS - 1) throw err;
    }
  }
}

async function createInTransaction(
  tx: Prisma.TransactionClient,
  p: Period,
  issuedById: string,
  year: number,
  attempt: number,
) {
  await donorOrThrow(tx, p.donorId);
  const { lines, weightKg, valueEur } = computeCertificate(
    await collectedLines(tx, p),
    p.from,
    p.to,
  );
  if (lines.length === 0) {
    throw new HttpError(
      422,
      "NO_COLLECTED_LOTS",
      "Aucun lot collecté et non attesté pour ce commerce sur cette période.",
    );
  }
  const { count } = await tx.foodLot.updateMany({
    where: { id: { in: lines.map((l) => l.lotId) }, status: "COLLECTED" },
    data: { status: "CERTIFIED" },
  });
  if (count !== lines.length) {
    throw new HttpError(
      409,
      "ALREADY_CERTIFIED",
      "Certains lots viennent d'être attestés par ailleurs. Rechargez l'aperçu.",
    );
  }
  const issuedThisYear = await tx.taxCertificate.count({
    where: { number: { startsWith: `ATT-${year}-` } },
  });
  const created = await tx.taxCertificate.create({
    data: {
      number: certificateNumber(year, issuedThisYear + 1 + attempt),
      donorId: p.donorId,
      periodStart: dateOnly(p.from),
      periodEnd: dateOnly(p.to),
      valueEur: valueEur.toFixed(2),
      weightKg: weightKg.toFixed(2),
      issuedById,
    },
    select: { id: true },
  });
  await tx.collectionVoucher.updateMany({
    where: { id: { in: lines.map((l) => l.voucherId) } },
    data: { certificateId: created.id },
  });
  return tx.taxCertificate.findUniqueOrThrow({
    where: { id: created.id },
    select: certificateSelect,
  });
}
