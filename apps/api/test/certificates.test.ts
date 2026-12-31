import { describe, expect, it } from "vitest";
import {
  certificateNumber,
  computeCertificate,
  periodBounds,
  type CollectedLine,
} from "../src/lib/certificates.js";

let n = 0;
function line(over: Partial<CollectedLine> = {}): CollectedLine {
  n += 1;
  return {
    voucherId: `v${n}`,
    lotId: `l${n}`,
    title: `Lot ${n}`,
    category: "DRY",
    status: "COLLECTED",
    certificateId: null,
    collectedAt: new Date("2027-01-15T10:00:00Z"),
    collectedWeightKg: null,
    collectedValueEur: null,
    declaredWeightKg: 5,
    declaredValueEur: 15,
    associationName: "Asso",
    ...over,
  };
}

describe("periodBounds", () => {
  it("prend les jours entiers en heure de Paris (hiver, UTC+1)", () => {
    const { start, end } = periodBounds("2027-01-01", "2027-01-31");
    expect(start.toISOString()).toBe("2026-12-31T23:00:00.000Z");
    expect(end.toISOString()).toBe("2027-01-31T23:00:00.000Z");
  });

  it("gère le passage à l'heure d'été dans la période", () => {
    const { start, end } = periodBounds("2027-03-01", "2027-03-31");
    expect(start.toISOString()).toBe("2027-02-28T23:00:00.000Z");
    expect(end.toISOString()).toBe("2027-03-31T22:00:00.000Z"); // 1er avril 00:00 à UTC+2
  });
});

describe("computeCertificate", () => {
  it("additionne les valeurs réelles et reprend les valeurs déclarées à défaut", () => {
    const r = computeCertificate(
      [line({ collectedWeightKg: 4.2, collectedValueEur: 12.5 }), line()],
      "2027-01-01",
      "2027-01-31",
    );
    expect(r.lines).toHaveLength(2);
    expect(r.weightKg).toBe(9.2);
    expect(r.valueEur).toBe(27.5);
  });

  it("exclut les lots hors période, non collectés ou déjà attestés", () => {
    const r = computeCertificate(
      [
        line({ title: "ok" }),
        line({ collectedAt: new Date("2027-02-01T10:00:00Z") }), // après
        line({ collectedAt: new Date("2026-12-31T22:59:59Z") }), // 31/12 à 23 h 59 Paris
        line({ status: "RESERVED", collectedAt: null }),
        line({ status: "CERTIFIED", certificateId: "c1" }),
        line({ certificateId: "c2" }),
      ],
      "2027-01-01",
      "2027-01-31",
    );
    expect(r.lines.map((l) => l.title)).toEqual(["ok"]);
  });

  it("inclut les bornes : 1er janvier 0 h et 31 janvier 23 h 59 (Paris)", () => {
    const r = computeCertificate(
      [
        line({ title: "début", collectedAt: new Date("2026-12-31T23:00:00Z") }),
        line({ title: "fin", collectedAt: new Date("2027-01-31T22:59:00Z") }),
      ],
      "2027-01-01",
      "2027-01-31",
    );
    expect(r.lines.map((l) => l.title)).toEqual(["début", "fin"]);
  });

  it("arrondit au centime sans erreur de virgule flottante", () => {
    const r = computeCertificate(
      [
        line({ collectedValueEur: 0.1, collectedWeightKg: 0.1 }),
        line({ collectedValueEur: 0.2, collectedWeightKg: 0.2 }),
        line({ collectedValueEur: 10.005, collectedWeightKg: 1.333 }),
      ],
      "2027-01-01",
      "2027-01-31",
    );
    expect(r.valueEur).toBe(10.31); // 0,10 + 0,20 + 10,01
    expect(r.weightKg).toBe(1.63); // 0,10 + 0,20 + 1,33
  });

  it("trie les lignes par date de collecte et renvoie zéro sans collecte", () => {
    const r = computeCertificate(
      [
        line({ title: "b", collectedAt: new Date("2027-01-20T10:00:00Z") }),
        line({ title: "a", collectedAt: new Date("2027-01-05T10:00:00Z") }),
      ],
      "2027-01-01",
      "2027-01-31",
    );
    expect(r.lines.map((l) => l.title)).toEqual(["a", "b"]);
    expect(computeCertificate([], "2027-01-01", "2027-01-31")).toEqual({
      lines: [],
      weightKg: 0,
      valueEur: 0,
    });
  });

  it("numérote ATT-AAAA-NNNN", () => {
    expect(certificateNumber(2027, 7)).toBe("ATT-2027-0007");
  });
});
