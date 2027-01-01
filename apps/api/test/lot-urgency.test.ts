import { describe, expect, it } from "vitest";
import {
  computeLotStats,
  isAtRisk,
  sortByUrgency,
  type UrgencyLot,
} from "../src/lib/lot-urgency.js";

const NOW = new Date("2027-01-05T15:00:00.000Z");
const H = 3600 * 1000;
const lot = (over: Partial<UrgencyLot> & { id: string }): UrgencyLot & { id: string } => ({
  status: "AVAILABLE",
  pickupEnd: new Date(NOW.getTime() + 5 * H),
  createdAt: new Date(NOW.getTime() - H),
  collectedAt: null,
  ...over,
});

describe("isAtRisk (US-COORD-04)", () => {
  it("signale un lot disponible dont le créneau finit dans 2 h ou moins", () => {
    expect(isAtRisk(lot({ id: "a", pickupEnd: new Date(NOW.getTime() + 2 * H) }), NOW)).toBe(true);
    expect(isAtRisk(lot({ id: "b", pickupEnd: new Date(NOW.getTime() + 2 * H + 1) }), NOW)).toBe(
      false,
    );
  });

  it("ne signale ni un lot réservé, ni un créneau déjà terminé", () => {
    const soon = new Date(NOW.getTime() + H);
    expect(isAtRisk(lot({ id: "c", status: "RESERVED", pickupEnd: soon }), NOW)).toBe(false);
    expect(isAtRisk(lot({ id: "d", pickupEnd: new Date(NOW.getTime() - H) }), NOW)).toBe(false);
  });
});

describe("sortByUrgency (US-COORD-04)", () => {
  it("met les lots à risque d'abord, puis disponibles, réservés, expirés, collectés, attestés, annulés", () => {
    const sorted = sortByUrgency(
      [
        lot({ id: "annule", status: "CANCELLED" }),
        lot({ id: "atteste", status: "CERTIFIED" }),
        lot({ id: "reserve", status: "RESERVED" }),
        lot({ id: "dispo", pickupEnd: new Date(NOW.getTime() + 6 * H) }),
        lot({ id: "collecte", status: "COLLECTED" }),
        lot({ id: "expire", status: "EXPIRED", pickupEnd: new Date(NOW.getTime() - H) }),
        lot({ id: "risque", pickupEnd: new Date(NOW.getTime() + H) }),
      ],
      NOW,
    );
    expect(sorted.map((l) => l.id)).toEqual([
      "risque",
      "dispo",
      "reserve",
      "expire",
      "collecte",
      "atteste",
      "annule",
    ]);
  });

  it("trie les lots actifs par fin de créneau la plus proche, l'historique du plus récent au plus ancien", () => {
    const sorted = sortByUrgency(
      [
        lot({ id: "dispo-tard", pickupEnd: new Date(NOW.getTime() + 9 * H) }),
        lot({ id: "dispo-tot", pickupEnd: new Date(NOW.getTime() + 4 * H) }),
        lot({
          id: "collecte-vieux",
          status: "COLLECTED",
          pickupEnd: new Date(NOW.getTime() - 48 * H),
        }),
        lot({
          id: "collecte-recent",
          status: "COLLECTED",
          pickupEnd: new Date(NOW.getTime() - 2 * H),
        }),
      ],
      NOW,
    );
    expect(sorted.map((l) => l.id)).toEqual([
      "dispo-tot",
      "dispo-tard",
      "collecte-recent",
      "collecte-vieux",
    ]);
  });
});

describe("computeLotStats (US-COORD-04)", () => {
  it("compte sur les 7 derniers jours les lots publiés, collectés, expirés, et les lots à risque", () => {
    const old = new Date(NOW.getTime() - 8 * 24 * H);
    const stats = computeLotStats(
      [
        lot({ id: "1" }),
        lot({ id: "2", pickupEnd: new Date(NOW.getTime() + H) }),
        lot({
          id: "3",
          createdAt: old,
          status: "COLLECTED",
          collectedAt: new Date(NOW.getTime() - H),
        }),
        lot({ id: "4", createdAt: old, status: "COLLECTED", collectedAt: old }),
        lot({ id: "5", status: "EXPIRED", pickupEnd: new Date(NOW.getTime() - H) }),
        lot({ id: "6", createdAt: old, status: "EXPIRED", pickupEnd: old }),
      ],
      NOW,
    );
    expect(stats).toEqual({
      publishedLast7Days: 3,
      collectedLast7Days: 1,
      atRisk: 1,
      expiredLast7Days: 1,
    });
  });
});
