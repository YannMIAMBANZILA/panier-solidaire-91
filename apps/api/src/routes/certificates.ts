import { Router } from "express";
import { z } from "zod";
import { renderCertificatePdf } from "../lib/certificate-pdf.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { findCertificatePdfData } from "../services/certificate-pdf-data.js";
import { certificateSelect, serializeCertificate } from "../services/certificate-queries.js";

/** Attestations côté commerce (US-COM-03, écran E-COM-07) et téléchargement du PDF. */
export const certificatesRouter = Router();
certificatesRouter.use(requireAuth);

/** GET /api/v1/certificates : attestations du commerce connecté. */
certificatesRouter.get("/", requireRole("COMMERCE"), async (req, res) => {
  const donorId = req.user!.organizationId;
  if (!donorId) {
    throw new HttpError(403, "NO_ORGANIZATION", "Votre compte n'est rattaché à aucun commerce");
  }
  const rows = await prisma.taxCertificate.findMany({
    where: { donorId },
    select: certificateSelect,
    orderBy: { periodEnd: "desc" },
    take: 200,
  });
  res.json({ certificates: rows.map(serializeCertificate) });
});

/**
 * GET /api/v1/certificates/:id/pdf : pour le commerce concerné ou la coordination.
 * Toute autre demande reçoit 404, pour ne pas révéler l'existence de l'attestation.
 */
certificatesRouter.get("/:id/pdf", requireRole("COMMERCE", "COORDINATION"), async (req, res) => {
  const id = z.uuid().safeParse(req.params.id);
  const data = id.success ? await findCertificatePdfData(id.data, req.user!) : null;
  if (!data) throw new HttpError(404, "NOT_FOUND", "Attestation introuvable");

  res
    .status(200)
    .type("application/pdf")
    .setHeader("Content-Disposition", `attachment; filename="${data.number}.pdf"`)
    .setHeader("Cache-Control", "private, no-store")
    .send(await renderCertificatePdf(data));
});
