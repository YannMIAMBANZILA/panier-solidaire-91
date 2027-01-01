import { Router } from "express";
import { z } from "zod";
import { computeCertificate } from "../lib/certificates.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { parsePeriod } from "../schemas/period.js";
import { reviewDecisionSchema } from "../schemas/registration.js";
import { issueCertificate } from "../services/certificate-issue.js";
import {
  certificateSelect,
  collectedLines,
  donorOrThrow,
  serializeCertificate,
} from "../services/certificate-queries.js";
import {
  countPendingRegistrations,
  listPendingRegistrations,
  reviewRegistration,
} from "../services/registration.js";

/** Espace coordination : inscriptions (US-COORD-01) et attestations de dons (US-COORD-02). */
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
  const lines = await collectedLines(prisma, p);
  res.json({ donor, from: p.from, to: p.to, ...computeCertificate(lines, p.from, p.to) });
});

/** GET /api/v1/coordination/certificates : attestations émises, les plus récentes d'abord. */
coordinationRouter.get("/certificates", async (_req, res) => {
  const rows = await prisma.taxCertificate.findMany({
    select: certificateSelect,
    orderBy: { issuedAt: "desc" },
    take: 200,
  });
  res.json({ certificates: rows.map(serializeCertificate) });
});

/** POST /api/v1/coordination/certificates : émet l'attestation (201, 422 ou 409). */
coordinationRouter.post("/certificates", async (req, res) => {
  const certificate = await issueCertificate(parsePeriod(req.body), req.user!.id);
  res.status(201).json({ certificate });
});

/* Inscriptions à valider (US-COORD-01, écran E-COORD-01) */

const userIdOf = (raw: unknown) => {
  const id = z.uuid().safeParse(raw);
  if (!id.success) throw new HttpError(404, "NOT_FOUND", "Demande introuvable");
  return id.data;
};

/** GET /api/v1/coordination/registrations : demandes en attente, les plus anciennes d'abord. */
coordinationRouter.get("/registrations", async (_req, res) => {
  res.json({ registrations: await listPendingRegistrations() });
});

/** GET /api/v1/coordination/registrations/count : pastille du menu. */
coordinationRouter.get("/registrations/count", async (_req, res) => {
  res.json({ pending: await countPendingRegistrations() });
});

/** POST /api/v1/coordination/registrations/:id/approve : active le compte. */
coordinationRouter.post("/registrations/:id/approve", async (req, res) => {
  const result = await reviewRegistration(userIdOf(req.params.id), req.user!.id, {
    status: "ACTIVE",
  });
  res.json({ registration: result });
});

/** POST /api/v1/coordination/registrations/:id/reject : refuse avec un motif, envoyé par e-mail. */
coordinationRouter.post("/registrations/:id/reject", async (req, res) => {
  const id = userIdOf(req.params.id);
  const parsed = reviewDecisionSchema.safeParse(req.body);
  if (!parsed.success) {
    const message = z.flattenError(parsed.error).fieldErrors.reason?.[0] ?? "Motif invalide";
    throw new HttpError(400, "VALIDATION_ERROR", message);
  }
  const result = await reviewRegistration(id, req.user!.id, {
    status: "REJECTED",
    reason: parsed.data.reason,
  });
  res.json({ registration: result });
});
