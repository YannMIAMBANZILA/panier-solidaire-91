import { parisOffset } from "./dates.js";

/**
 * Calcul d'une attestation de dons (US-COORD-02). Logique pure, sans base de données :
 * c'est elle que visent les tests unitaires (période, lots exclus, arrondis).
 */

/** Une collecte candidate, telle que lue en base (décimaux Prisma déjà convertis). */
export type CollectedLine = {
  voucherId: string;
  lotId: string;
  title: string;
  category: string;
  status: string;
  certificateId: string | null;
  collectedAt: Date | null;
  /** Poids et valeur constatés au retrait (null : bons antérieurs à PS91-20). */
  collectedWeightKg: number | null;
  collectedValueEur: number | null;
  /** Valeurs déclarées par le commerce, en repli. */
  declaredWeightKg: number;
  declaredValueEur: number;
  associationName: string;
};

export type CertificateLine = {
  voucherId: string;
  lotId: string;
  title: string;
  category: string;
  collectedAt: Date;
  associationName: string;
  weightKg: number;
  valueEur: number;
};

export type CertificateTotals = {
  lines: CertificateLine[];
  weightKg: number;
  valueEur: number;
};

/** Bornes UTC d'une période de dates de Paris, fin incluse : [début 00:00, lendemain de fin 00:00[. */
export function periodBounds(from: string, to: string): { start: Date; end: Date } {
  const start = new Date(`${from}T00:00:00${parisOffset(new Date(`${from}T12:00:00Z`))}`);
  const next = new Date(`${to}T12:00:00Z`);
  next.setUTCDate(next.getUTCDate() + 1);
  const nextDay = next.toISOString().slice(0, 10);
  const end = new Date(`${nextDay}T00:00:00${parisOffset(next)}`);
  return { start, end };
}

/** Arrondi au centime, sans les erreurs de virgule flottante (0,1 + 0,2). */
const toCents = (v: number) => Math.round(v * 100);

/**
 * Retient les collectes éligibles et calcule les totaux :
 * lot COLLECTED, collecté dans la période, pas déjà attesté ; valeurs réelles d'abord.
 */
export function computeCertificate(
  candidates: CollectedLine[],
  from: string,
  to: string,
): CertificateTotals {
  const { start, end } = periodBounds(from, to);
  const lines = candidates
    .filter(
      (c) =>
        c.status === "COLLECTED" &&
        c.certificateId === null &&
        c.collectedAt !== null &&
        c.collectedAt >= start &&
        c.collectedAt < end,
    )
    .map((c) => ({
      voucherId: c.voucherId,
      lotId: c.lotId,
      title: c.title,
      category: c.category,
      collectedAt: c.collectedAt as Date,
      associationName: c.associationName,
      weightKg: toCents(c.collectedWeightKg ?? c.declaredWeightKg) / 100,
      valueEur: toCents(c.collectedValueEur ?? c.declaredValueEur) / 100,
    }))
    .sort((a, b) => a.collectedAt.getTime() - b.collectedAt.getTime());

  const weightCents = lines.reduce((sum, l) => sum + toCents(l.weightKg), 0);
  const valueCents = lines.reduce((sum, l) => sum + toCents(l.valueEur), 0);
  return { lines, weightKg: weightCents / 100, valueEur: valueCents / 100 };
}

/** Numéro lisible : ATT-2027-0001 (séquence annuelle). */
export function certificateNumber(year: number, sequence: number): string {
  return `ATT-${year}-${String(sequence).padStart(4, "0")}`;
}
