import { describe, expect, it } from "vitest";
import { parisOffset, startOfTodayInParis, todayInParis } from "../src/lib/dates.js";

describe("Dates à l'heure de Paris", () => {
  it("donne le jour parisien même quand il est déjà le lendemain à Paris mais pas en UTC", () => {
    // 31/12 à 23 h 30 UTC = 1er janvier 0 h 30 à Paris
    expect(todayInParis(new Date("2026-12-31T23:30:00Z"))).toBe("2027-01-01");
  });

  it("gère l'heure d'hiver et l'heure d'été", () => {
    expect(parisOffset(new Date("2027-01-15T12:00:00Z"))).toBe("+01:00");
    expect(parisOffset(new Date("2027-07-15T12:00:00Z"))).toBe("+02:00");
  });

  it("calcule minuit à Paris en instant UTC", () => {
    expect(startOfTodayInParis(new Date("2027-07-15T12:00:00Z")).toISOString()).toBe(
      "2027-07-14T22:00:00.000Z",
    );
    expect(startOfTodayInParis(new Date("2027-01-15T12:00:00Z")).toISOString()).toBe(
      "2027-01-14T23:00:00.000Z",
    );
  });
});
