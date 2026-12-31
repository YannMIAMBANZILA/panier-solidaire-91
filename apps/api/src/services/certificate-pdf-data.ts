import type { CertificatePdfData } from "../lib/certificate-pdf.js";
import { prisma } from "../lib/prisma.js";

type Viewer = { role: string; organizationId: string | null };

/**
 * Données du PDF d'une attestation, ou null si elle n'existe pas ou n'appartient pas au commerce.
 * La coordination voit toutes les attestations.
 */
export async function findCertificatePdfData(
  id: string,
  viewer: Viewer,
): Promise<CertificatePdfData | null> {
  const cert = await prisma.taxCertificate.findFirst({
    where: {
      id,
      ...(viewer.role === "COMMERCE" ? { donorId: viewer.organizationId ?? "-" } : {}),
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
  if (!cert) return null;
  return {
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
  };
}
