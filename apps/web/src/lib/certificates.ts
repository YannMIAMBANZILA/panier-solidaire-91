/** Attestation de dons sur une période (US-COORD-02 / US-COM-03). */
export type Certificate = {
  id: string;
  number: string;
  periodStart: string;
  periodEnd: string;
  valueEur: number;
  weightKg: number;
  issuedAt: string;
  lotCount: number;
  donor: { id: string; name: string; city: string };
};

/** Ligne de l'aperçu avant génération. */
export type CertificateLine = {
  voucherId: string;
  lotId: string;
  title: string;
  category: "DRY" | "FRESH" | "FROZEN";
  collectedAt: string;
  associationName: string;
  weightKg: number;
  valueEur: number;
};

export type CertificatePreview = {
  donor: { id: string; name: string; siret: string | null; city: string };
  from: string;
  to: string;
  lines: CertificateLine[];
  weightKg: number;
  valueEur: number;
};

const dateOnly = (iso: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${iso}T00:00:00Z`),
  );

/** « du 1 décembre 2026 au 31 décembre 2026 », ou « le 28 décembre 2026 » sur un seul jour. */
export function formatPeriod(start: string, end: string): string {
  return start === end ? `le ${dateOnly(start)}` : `du ${dateOnly(start)} au ${dateOnly(end)}`;
}

/** Lien de téléchargement : passe par la réécriture /api/v1, le cookie de session suit. */
export const pdfHref = (id: string) => `/api/v1/certificates/${id}/pdf`;
