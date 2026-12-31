import { describe, expect, it } from "vitest";
import { isValidRna, isValidSiret, normalizeIdentifier } from "../src/lib/identifiers.js";

describe("isValidSiret (US-AUTH-02)", () => {
  it.each(["73282932000074", "552 341 678 00019", "123.456.789.00015"])(
    "accepte un SIRET dont la clé de Luhn est juste : %s",
    (siret) => expect(isValidSiret(siret)).toBe(true),
  );

  it.each([
    ["clé fausse", "73282932000075"],
    ["13 chiffres", "7328293200007"],
    ["lettres", "7328293200007A"],
    ["vide", ""],
  ])("refuse un SIRET invalide (%s)", (_label, siret) => expect(isValidSiret(siret)).toBe(false));

  it("applique l'exception de La Poste (somme des chiffres multiple de 5)", () => {
    expect(isValidSiret("35600000000048")).toBe(true); // siège, clé de Luhn
    expect(isValidSiret("35600000049837")).toBe(true); // 3+5+6+4+9+8+3+7 = 45
    expect(isValidSiret("35600000049838")).toBe(false);
  });
});

describe("isValidRna (US-AUTH-02)", () => {
  it("accepte W suivi de 9 chiffres, en minuscules ou avec espaces", () => {
    expect(isValidRna("W913000045")).toBe(true);
    expect(isValidRna("w 913 000 045")).toBe(true);
  });

  it.each(["913000045", "W91300004", "W9130000450", "X913000045"])("refuse %s", (rna) =>
    expect(isValidRna(rna)).toBe(false),
  );

  it("normalise la saisie", () =>
    expect(normalizeIdentifier(" w 913.000 045 ")).toBe("W913000045"));
});
