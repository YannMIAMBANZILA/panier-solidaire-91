import { Router } from "express";
import { z } from "zod";
import { Prisma } from "../generated/prisma/client.js";
import { renderCertificatePdf } from "../lib/certificate-pdf.js";
import {
  certificateNumber,
  computeCertificate,
  periodBounds,
  type CollectedLine,
} from "../lib/certificates.js";
import { todayInParis } from "../lib/dates.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";

/**
 * Attestations de dons :
 * - US-COORD-02 : la coordination produit l'attestation d'un commerce sur une période ;
 * - US-COM-03 : le commerce consulte et télécharge les siennes.
 */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const periodSchema = z
  .object({
    donorId: z.uuid("Choisissez un commerce"),
    from: z.string().regex(ISO_DATE, "Date au format AAAA-MM-JJ"),
    to: z.string().regex(ISO_DATE, "Date au format AAAA-MM-JJ"),
  })
  .superRefine((p, ctx) => {
    if (p.from > p.to) {
      ctx.addIssue({ code: "custom", path: ["to"], message: "La fin doit suivre le début" });
    }
    if (p.to > todayInParis()) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "La période ne peut pas dépasser aujourd'hui",
      });
    }
    const span = (Date.parse(p.to) - Date.parse(p.from)) / DAY_MS;
    if (span > 366) {
      ctx.addIssue({ code: "custom", path: ["from"], message: "Une période couvre au plus un an" });
    }
  });

type Period = z.infer<typeof periodSchema>;

function parsePeriod(input: unknown): Period {
  const parsed = periodSchema.safeParse(input);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    const first = Object.values(fields).flat()[0] ?? "Période invalide";
    throw new HttpError(400, "VALIDATION_ERROR", first);
  }
  return parsed.data;
}

const dateOnly = (iso: string) => new Date(`${iso}T00:00:00.000Z`);

async function donorOrThrow(db: Prisma.TransactionClient, donorId: string) {
  const donor = await db.organization.findFirst({
    where: { id: donorId, type: "DONOR_COMMERCE" },
    select: { id: true, name: true, siret: true, address: true, postalCode: true, city: true },
  });
  if (!donor) throw new HttpError(404, "NOT_FOUND", "Commerce introuvable");
  return donor;
}

/** Collectes candidates d'un commerce sur la période, lues en base puis filtrées par le calcul. */
async function collectedLines(db: Prisma.TransactionClient, p: Period): Promise<CollectedLine[]> {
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

const certificateSelect = {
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

function serializeCertificate(c: CertificateRow) {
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

export const coordinationRouter = Router();
coordinationRouter.use(requireAuth, requireRole("COORDINATION"));

/** GET /api/v1/coordination/donors : commerces donateurs, pour le choix de l'attestation. */
coordinationRouter.get("/donors", async (_req, res) => {
  const donors = await prisma.organization.findMany({
    where: { type: "DONOR_COMMERCE" },
    select: { id: true, name: true, city: true, siret: true },
    orderBy: { name: "asc" },
  });
  res.json({ donors });
});

/** GET /api/v1/coordination/certificates/preview : lots inclus et totaux, avant génération. */
coordinationRouter.get("/certificates/preview", async (req, res) => {
  const p = parsePeriod(req.query);
  const donor = await donorOrThrow(prisma, p.donorId);
  const { lines, weightKg, valueEur } = computeCertificate(
    await collectedLines(prisma, p),
    p.from,
    p.to,
  );
  res.json({ donor, from: p.from, to: p.to, lines, weightKg, valueEur });
});

/** GET /api/v1/coordination/certificates : toutes les attestations émises, les plus récentes d'abord. */
coordinationRouter.get("/certificates", async (_req, res) => {
  const rows = await prisma.taxCertificate.findMany({
    select: certificateSelect,
    orderBy: { issuedAt: "desc" },
    take: 200,
  });
  res.json({ certificates: rows.map(serializeCertificate) });
});

/**
 * POST /api/v1/coordination/certificates : émet l'attestation.
 * Dans une transaction : lots COLLECTED → CERTIFIED (mise à jour conditionnelle), bons rattachés,
 * totaux figés. Une génération concurrente sur les mêmes lots échoue (409) sans rien écrire.
 */
coordinationRouter.post("/certificates", async (req, res) => {
  const p = parsePeriod(req.body);
  const year = Number(todayInParis().slice(0, 4));

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const certificate = await prisma.$transaction(async (tx) => {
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
        const sequence =
          (await tx.taxCertificate.count({ where: { number: { startsWith: `ATT-${year}-` } } })) +
          1;
        const created = await tx.taxCertificate.create({
          data: {
            number: certificateNumber(year, sequence + attempt),
            donorId: p.donorId,
            periodStart: dateOnly(p.from),
            periodEnd: dateOnly(p.to),
            valueEur: valueEur.toFixed(2),
            weightKg: weightKg.toFixed(2),
            issuedById: req.user!.id,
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
      });
      res.status(201).json({ certificate: serializeCertificate(certificate) });
      return;
    } catch (err) {
      // Numéro déjà pris par une émission simultanée : on retente avec le suivant.
      const duplicate = err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002";
      if (!duplicate || attempt === 2) throw err;
    }
  }
});

/* ------------------------------------------------------------------ */
/* Commerce (US-COM-03) et téléchargement                              */
/* ------------------------------------------------------------------ */

export const certificatesRouter = Router();
certificatesRouter.use(requireAuth);

/** GET /api/v1/certificates : attestations du commerce connecté (E-COM-07). */
certificatesRouter.get("/", requireRole("COMMERCE"), async (req, res) => {
  const donorId = req.user!.organizationId;
  if (!donorId)
    throw new HttpError(403, "NO_ORGANIZATION", "Votre compte n'est rattaché à aucun commerce");
  const rows = await prisma.taxCertificate.findMany({
    where: { donorId },
    select: certificateSelect,
    orderBy: { periodEnd: "desc" },
    take: 200,
  });
  res.json({ certificates: rows.map(serializeCertificate) });
});

/**
 * GET /api/v1/certificates/:id/pdf : le PDF, pour le commerce concerné ou la coordination.
 * Toute autre demande reçoit 404, pour ne pas révéler l'existence de l'attestation.
 */
certificatesRouter.get("/:id/pdf", requireRole("COMMERCE", "COORDINATION"), async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);
  if (!id.success) throw new HttpError(404, "NOT_FOUND", "Attestation introuvable");
  const user = req.user!;
  const cert = await prisma.taxCertificate.findFirst({
    where: {
      id: id.data,
      ...(user.role === "COMMERCE" ? { donorId: user.organizationId ?? "-" } : {}),
    },
    select: {
      number: true,
      issuedAt: true,
      periodStart: true,
      periodEnd: true,
      valueEur: true,
      weightKg: true,
      issuedBy: { select: { firstName: true, lastName: true } },
      donor: { select: { name: true, siret: true, address: true, postalCode: true, city: true } },
      vouchers: {
        orderBy: { collectedAt: "asc" },
        select: {
          collectedAt: true,
          collectedWeightKg: true,
          collectedValueEur: true,
          association: { select: { name: true } },
          lot: { select: { title: true, category: true, weightKg: true, marketValueEur: true } },
        },
      },
    },
  });
  if (!cert) throw new HttpError(404, "NOT_FOUND", "Attestation introuvable");

  const pdf = await renderCertificatePdf({
    number: cert.number,
    issuedAt: cert.issuedAt,
    periodStart: cert.periodStart,
    periodEnd: cert.periodEnd,
    valueEur: Number(cert.valueEur),
    weightKg: Number(cert.weightKg),
    issuedBy: cert.issuedBy ? `${cert.issuedBy.firstName} ${cert.issuedBy.lastName}` : null,
    donor: cert.donor,
    lines: cert.vouchers.map((v) => ({
      collectedAt: v.collectedAt ?? cert.periodStart,
      title: v.lot.title,
      category: v.lot.category,
      associationName: v.association.name,
      weightKg: Number(v.collectedWeightKg ?? v.lot.weightKg),
      valueEur: Number(v.collectedValueEur ?? v.lot.marketValueEur),
    })),
  });
  res
    .status(200)
    .type("application/pdf")
    .setHeader("Content-Disposition", `attachment; filename="${cert.number}.pdf"`)
    .setHeader("Cache-Control", "private, no-store")
    .send(pdf);
});
