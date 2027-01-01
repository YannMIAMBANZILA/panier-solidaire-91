/**
 * Tri par urgence et indicateurs du suivi des lots (US-COORD-04, écran E-COORD-02).
 * Fonctions pures : testées sans base ni serveur.
 */
export type LotStatus =
  "AVAILABLE" | "RESERVED" | "COLLECTED" | "CANCELLED" | "EXPIRED" | "CERTIFIED";

export type UrgencyLot = {
  status: LotStatus;
  pickupEnd: Date;
  createdAt: Date;
  collectedAt: Date | null;
};

/** Un lot non réservé dont le créneau finit dans moins de 2 heures risque d'être perdu. */
export const AT_RISK_MS = 2 * 60 * 60 * 1000;
const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const isAtRisk = (lot: Pick<UrgencyLot, "status" | "pickupEnd">, now: Date) =>
  lot.status === "AVAILABLE" &&
  lot.pickupEnd.getTime() > now.getTime() &&
  lot.pickupEnd.getTime() - now.getTime() <= AT_RISK_MS;

/** Ordre d'affichage : ce qui demande une action d'abord, l'historique ensuite. */
const RANK: Record<LotStatus, number> = {
  AVAILABLE: 1,
  RESERVED: 2,
  EXPIRED: 3,
  COLLECTED: 4,
  CERTIFIED: 5,
  CANCELLED: 6,
};

export function urgencyRank(lot: UrgencyLot, now: Date): number {
  return isAtRisk(lot, now) ? 0 : RANK[lot.status];
}

/**
 * Lots à risque, puis disponibles et réservés par fin de créneau la plus proche,
 * puis expirés, collectés, attestés et annulés, du plus récent au plus ancien.
 */
export function sortByUrgency<T extends UrgencyLot>(lots: T[], now: Date): T[] {
  return [...lots].sort((a, b) => {
    const rank = urgencyRank(a, now) - urgencyRank(b, now);
    if (rank !== 0) return rank;
    const active = urgencyRank(a, now) <= 2;
    const diff = a.pickupEnd.getTime() - b.pickupEnd.getTime();
    return active ? diff : -diff;
  });
}

export type LotStats = {
  publishedLast7Days: number;
  collectedLast7Days: number;
  atRisk: number;
  expiredLast7Days: number;
};

/** Indicateurs des 7 derniers jours, indépendants des filtres de la liste. */
export function computeLotStats(lots: UrgencyLot[], now: Date): LotStats {
  const since = now.getTime() - WEEK_MS;
  return {
    publishedLast7Days: lots.filter((l) => l.createdAt.getTime() >= since).length,
    collectedLast7Days: lots.filter((l) => l.collectedAt && l.collectedAt.getTime() >= since)
      .length,
    atRisk: lots.filter((l) => isAtRisk(l, now)).length,
    expiredLast7Days: lots.filter((l) => l.status === "EXPIRED" && l.pickupEnd.getTime() >= since)
      .length,
  };
}
