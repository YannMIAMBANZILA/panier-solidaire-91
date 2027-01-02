import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { parseDateRange } from "../src/schemas/date-range.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000 });
const TAG = "[test-impact]";
// Fenêtre ancienne sans donnée du jeu de démo : les totaux ne dépendent que de ce test.
const RANGE = "from=2020-03-01&to=2020-04-30";
let coord: ReturnType<typeof request.agent>;
let shop: ReturnType<typeof request.agent>;

async function agentFor(role: "COMMERCE" | "COORDINATION") {
  const user = await createUser(role);
  const agent = request.agent(app);
  await agent.post("/api/v1/auth/login").send({ email: user.email, password: TEST_PASSWORD });
  return agent;
}

async function org(name: string, type: "DONOR_COMMERCE" | "BENEFICIARY_ASSO") {
  return prisma.organization.create({
    data: { name: `${TAG} ${name}`, type, address: "1 rue", postalCode: "91000", city: "Évry" },
  });
}

async function lot(
  donorId: string,
  associationId: string,
  at: string,
  o: { kg: string; eur: string; realKg?: string; status?: "COLLECTED" | "CERTIFIED" | "RESERVED" },
) {
  const when = new Date(at);
  const created = await prisma.foodLot.create({
    data: {
      title: `${TAG} lot`,
      category: "FRESH",
      weightKg: o.kg,
      marketValueEur: o.eur,
      expirationDate: when,
      expirationType: "DLC",
      pickupStart: when,
      pickupEnd: when,
      status: o.status ?? "COLLECTED",
      donorId,
    },
  });
  await prisma.collectionVoucher.create({
    data: {
      code: `I${Math.random().toString(36).slice(2, 11).toUpperCase()}`,
      pickupCode: "123456",
      lotId: created.id,
      associationId,
      collectedAt: o.status === "RESERVED" ? null : when,
      collectedWeightKg: o.realKg,
    },
  });
}

beforeAll(async () => {
  coord = await agentFor("COORDINATION");
  shop = await agentFor("COMMERCE");
  const a = await org("Boulangerie A", "DONOR_COMMERCE");
  const b = await org("Primeur B", "DONOR_COMMERCE");
  const asso = await org("Épicerie solidaire", "BENEFICIARY_ASSO");
  await lot(a.id, asso.id, "2020-03-10T10:00:00Z", { kg: "10", eur: "30", realKg: "12" });
  await lot(a.id, asso.id, "2020-04-05T10:00:00Z", { kg: "3", eur: "9", status: "CERTIFIED" });
  await lot(b.id, asso.id, "2020-04-20T10:00:00Z", { kg: "20.5", eur: "40" });
  // Réservé mais pas collecté : exclu du bilan.
  await lot(b.id, asso.id, "2020-04-21T10:00:00Z", { kg: "99", eur: "99", status: "RESERVED" });
});

afterAll(async () => {
  const lots = await prisma.foodLot.findMany({ where: { title: { startsWith: TAG } } });
  await prisma.collectionVoucher.deleteMany({ where: { lotId: { in: lots.map((l) => l.id) } } });
  await prisma.foodLot.deleteMany({ where: { id: { in: lots.map((l) => l.id) } } });
  await prisma.organization.deleteMany({ where: { name: { startsWith: TAG } } });
  await cleanupUsers();
});

describe("GET /api/v1/coordination/impact", () => {
  it("additionne les lots collectés au poids constaté et convertit en repas (500 g)", async () => {
    const res = await coord.get(`/api/v1/coordination/impact?${RANGE}`);
    expect(res.status).toBe(200);
    // 12 (poids constaté, pas 10) + 3 + 20,5 = 35,5 kg → 71 repas
    expect(res.body.totals).toEqual({
      lots: 3,
      weightKg: 35.5,
      valueEur: 79,
      meals: 71,
      donors: 2,
      associations: 1,
    });
    expect(res.body.byMonth).toEqual([
      { month: "2020-03", lots: 1, weightKg: 12, meals: 24 },
      { month: "2020-04", lots: 2, weightKg: 23.5, meals: 47 },
    ]);
    expect(res.body.topDonors.map((d: { name: string }) => d.name)).toEqual([
      `${TAG} Primeur B`,
      `${TAG} Boulangerie A`,
    ]);
    expect(res.body.byCategory).toEqual([{ category: "FRESH", lots: 3, weightKg: 35.5 }]);
  });

  it("refuse une période invalide (400) et réserve le bilan à la coordination (403)", async () => {
    expect(
      (await coord.get("/api/v1/coordination/impact?from=2020-05-01&to=2020-04-01")).status,
    ).toBe(400);
    expect(
      (await coord.get("/api/v1/coordination/impact?from=2019-01-01&to=2020-04-01")).status,
    ).toBe(400);
    expect((await shop.get(`/api/v1/coordination/impact?${RANGE}`)).status).toBe(403);
  });
});

describe("parseDateRange", () => {
  it("prend par défaut les 12 derniers mois", () => {
    expect(parseDateRange({}, new Date("2027-01-02T10:00:00Z"))).toEqual({
      from: "2026-01-03",
      to: "2027-01-02",
    });
  });
});
