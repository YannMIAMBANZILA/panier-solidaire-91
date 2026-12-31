import { Router } from "express";
import { computeCertificate } from "../lib/certificates.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { parsePeriod } from "../schemas/period.js";
import { issueCertificate } from "../services/certificate-issue.js";
import {
  certificateSelect,
  collectedLines,
  donorOrThrow,
  serializeCertificate,
} from "../services/certificate-queries.js";

/** Espace coordination : attestations de dons (US-COORD-02, écran E-COORD-03). */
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
