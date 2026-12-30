import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { FoodCategory } from "../src/generated/prisma/client.js";
import { createApp } from "../src/app.js";
import { todayInParis } from "../src/lib/dates.js";
import { prisma } from "../src/lib/prisma.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000 });
const ORG_TAG = "[test-asso]";
const HOUR = 60 * 60 * 1000;

type Agent = ReturnType<typeof request.agent>;
let donorId: string;
let commerce: Agent;
let coldAsso: Agent; // avec véhicule frigorifique
let dryAsso: Agent; // sans véhicule frigorifique
let others: Agent[] = []; // pour le test de concurrence

async function loginAs(email: string): Promise<Agent> {
  const agent = request.agent(app);
  const res = await agent.post("/api/v1/auth/login").send({ email, password: TEST_PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

async function org(name: string, type: "DONOR_COMMERCE" | "BENEFICIARY_ASSO", cold = false) {
  return prisma.organization.create({
    data: {
      name: `${ORG_TAG} ${name}`,
      type,
      address: "1 rue du Test",
      postalCode: "91000",
      city: "Évry",
      hasColdVehicle: cold,
    },
  });
}

async function member(role: "COMMERCE" | "ASSOCIATION", organizationId: string) {
  const user = await createUser(role);
  await prisma.user.update({ where: { id: user.id }, data: { organizationId } });
  return loginAs(user.email);
}

/** Lot de test ; par défaut disponible, retrait dans 1 à 3 h. */
async function lot(over: { category?: FoodCategory; endInHours?: number; title?: string } = {}) {
  const end = new Date(Date.now() + (over.endInHours ?? 3) * HOUR);
  return prisma.foodLot.create({
    data: {
      title: over.title ?? `${ORG_TAG} lot`,
      category: over.category ?? "DRY",
      weightKg: "5",
      marketValueEur: "15",
      expirationDate: new Date(`${todayInParis()}T00:00:00.000Z`),
      expirationType: "DDM",
      pickupStart: new Date(end.getTime() - 2 * HOUR),
      pickupEnd: end,
      donorId,
    },
  });
}

beforeAll(async () => {
  const shop = await org("Commerce", "DONOR_COMMERCE");
  donorId = shop.id;
  commerce = await member("COMMERCE", shop.id);
  coldAsso = await member("ASSOCIATION", (await org("Asso froid", "BENEFICIARY_ASSO", true)).id);
  dryAsso = await member("ASSOCIATION", (await org("Asso sec", "BENEFICIARY_ASSO")).id);
  others = await Promise.all(
    [1, 2, 3, 4].map(async (i) =>
      member("ASSOCIATION", (await org(`Asso ${i}`, "BENEFICIARY_ASSO", true)).id),
    ),
  );
});

afterAll(async () => {
  const where = { name: { startsWith: ORG_TAG } };
  await prisma.collectionVoucher.deleteMany({ where: { association: where } });
  await prisma.foodLot.deleteMany({ where: { donor: where } });
  await cleanupUsers();
  await prisma.organization.deleteMany({ where });
});

const ids = (res: request.Response) => (res.body.lots as { id: string }[]).map((l) => l.id);

describe("GET /api/v1/lots/available (US-ASSO-01)", () => {
  it("sans véhicule frigorifique, masque les lots frais et surgelés et le signale", async () => {
    const dry = await lot({ category: "DRY" });
    const fresh = await lot({ category: "FRESH" });
    const frozen = await lot({ category: "FROZEN" });

    const res = await dryAsso.get("/api/v1/lots/available");
    expect(res.status).toBe(200);
    expect(ids(res)).toContain(dry.id);
    expect(ids(res)).not.toContain(fresh.id);
    expect(ids(res)).not.toContain(frozen.id);
    expect(res.body.hasColdVehicle).toBe(false);
    expect(res.body.hiddenColdCount).toBeGreaterThanOrEqual(2);

    const cold = await coldAsso.get("/api/v1/lots/available");
    expect(ids(cold)).toEqual(expect.arrayContaining([dry.id, fresh.id, frozen.id]));
    expect(cold.body.hiddenColdCount).toBe(0);
  });

  it("exclut les lots dont le créneau est passé ou qui ne sont plus disponibles", async () => {
    const past = await lot({ endInHours: -1 });
    const cancelled = await lot();
    await prisma.foodLot.update({ where: { id: cancelled.id }, data: { status: "CANCELLED" } });
    const res = await coldAsso.get("/api/v1/lots/available");
    expect(ids(res)).not.toContain(past.id);
    expect(ids(res)).not.toContain(cancelled.id);
  });

  it("trie par urgence : le créneau qui se termine le plus tôt d'abord", async () => {
    const later = await lot({ endInHours: 6 });
    const sooner = await lot({ endInHours: 1 });
    const list = ids(await coldAsso.get("/api/v1/lots/available"));
    expect(list.indexOf(sooner.id)).toBeLessThan(list.indexOf(later.id));
  });

  it("est refusé au commerce (403)", async () => {
    expect((await commerce.get("/api/v1/lots/available")).status).toBe(403);
  });
});

describe("POST /api/v1/lots/:id/claim (US-ASSO-02)", () => {
  it("réserve le lot, crée un bon horodaté et le commerce voit l'association", async () => {
    const target = await lot();
    const res = await coldAsso.post(`/api/v1/lots/${target.id}/claim`);
    expect(res.status).toBe(201);
    expect(res.body.reservation.code).toMatch(/^PS91-[2-9A-HJKMNP-Z]{5}$/);
    expect(res.body.reservation.reservedAt).toBeTruthy();
    expect(res.body.reservation.lot.status).toBe("RESERVED");

    const mine = await commerce.get("/api/v1/lots/mine");
    const seen = mine.body.lots.find((l: { id: string }) => l.id === target.id);
    expect(seen.status).toBe("RESERVED");
    expect(seen.voucher.association.name).toBe(`${ORG_TAG} Asso froid`);
  });

  it("refuse une seconde réservation avec le message prévu (409)", async () => {
    const target = await lot();
    expect((await coldAsso.post(`/api/v1/lots/${target.id}/claim`)).status).toBe(201);
    const res = await dryAsso.post(`/api/v1/lots/${target.id}/claim`);
    expect(res.status).toBe(409);
    expect(res.body.message).toBe("Ce lot vient d'être réservé par une autre structure.");
  });

  it("concurrence : 5 réservations simultanées, une seule réussit", async () => {
    const target = await lot();
    const agents = [coldAsso, ...others];
    const results = await Promise.all(
      agents.map((agent) => agent.post(`/api/v1/lots/${target.id}/claim`)),
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses).toEqual([201, 409, 409, 409, 409]);
    expect(await prisma.collectionVoucher.count({ where: { lotId: target.id } })).toBe(1);
  });

  it("refuse un lot frais à une association sans véhicule frigorifique (403)", async () => {
    const fresh = await lot({ category: "FRESH" });
    const res = await dryAsso.post(`/api/v1/lots/${fresh.id}/claim`);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("COLD_CHAIN_REQUIRED");
    const after = await prisma.foodLot.findUniqueOrThrow({ where: { id: fresh.id } });
    expect(after.status).toBe("AVAILABLE");
  });

  it("refuse un lot dont le créneau est passé (409) et un lot inconnu (404)", async () => {
    const past = await lot({ endInHours: -1 });
    expect((await coldAsso.post(`/api/v1/lots/${past.id}/claim`)).status).toBe(409);
    const unknown = "00000000-0000-4000-8000-000000000000";
    expect((await coldAsso.post(`/api/v1/lots/${unknown}/claim`)).status).toBe(404);
  });
});

describe("Bons de collecte (E-ASSO-03 / E-ASSO-05)", () => {
  it("chaque association ne voit que ses propres réservations", async () => {
    const target = await lot();
    const claim = await coldAsso.post(`/api/v1/lots/${target.id}/claim`);
    const reservationId = claim.body.reservation.id;

    const own = await coldAsso.get("/api/v1/reservations");
    expect(own.body.reservations.map((r: { id: string }) => r.id)).toContain(reservationId);
    expect((await coldAsso.get(`/api/v1/reservations/${reservationId}`)).status).toBe(200);

    const other = await dryAsso.get("/api/v1/reservations");
    expect(other.body.reservations.map((r: { id: string }) => r.id)).not.toContain(reservationId);
    expect((await dryAsso.get(`/api/v1/reservations/${reservationId}`)).status).toBe(404);
  });

  it("détail d'un lot : visible s'il est réservable, signale le froid requis", async () => {
    const fresh = await lot({ category: "FRESH" });
    const res = await dryAsso.get(`/api/v1/lots/${fresh.id}/offer`);
    expect(res.status).toBe(200);
    expect(res.body.coldBlocked).toBe(true);
    expect(res.body.lot.donor.name).toBe(`${ORG_TAG} Commerce`);
  });
});

describe("POST /api/v1/lots/:id/collect (US-ASSO-03)", () => {
  /** Lot réservé par coldAsso ; renvoie le lot et le code que le commerce voit. */
  async function reserved() {
    const target = await lot();
    const claim = await coldAsso.post(`/api/v1/lots/${target.id}/claim`);
    expect(claim.status).toBe(201);
    const mine = await commerce.get("/api/v1/lots/mine");
    const seen = mine.body.lots.find((l: { id: string }) => l.id === target.id);
    return { target, pickupCode: seen.voucher.pickupCode as string, claim };
  }

  it("le commerce voit un code à 6 chiffres que l'association ne voit pas", async () => {
    const { pickupCode, claim } = await reserved();
    expect(pickupCode).toMatch(/^\d{6}$/);
    expect(JSON.stringify(claim.body)).not.toContain("pickupCode");
    const list = await coldAsso.get("/api/v1/reservations");
    expect(JSON.stringify(list.body)).not.toContain("pickupCode");
  });

  it("avec le bon code : lot COLLECTED, bon horodaté, poids et valeur réels enregistrés", async () => {
    const { target, pickupCode } = await reserved();
    const res = await coldAsso
      .post(`/api/v1/lots/${target.id}/collect`)
      .send({ code: `${pickupCode.slice(0, 3)} ${pickupCode.slice(3)}`, weightKg: 4.2 });
    expect(res.status).toBe(200);
    expect(res.body.reservation.collectedAt).toBeTruthy();
    expect(res.body.reservation.collectedWeightKg).toBe(4.2);
    expect(res.body.reservation.collectedValueEur).toBe(15); // valeur déclarée reprise
    const saved = await prisma.foodLot.findUniqueOrThrow({ where: { id: target.id } });
    expect(saved.status).toBe("COLLECTED");
    expect(Number(saved.weightKg)).toBe(5); // la déclaration du commerce n'est pas écrasée

    const again = await coldAsso
      .post(`/api/v1/lots/${target.id}/collect`)
      .send({ code: pickupCode });
    expect(again.status).toBe(409);
    expect(again.body.message).toBe("Cette collecte est déjà confirmée.");
  });

  it("refuse un code faux (422) et laisse le lot réservé", async () => {
    const { target, pickupCode } = await reserved();
    const wrong = pickupCode === "000000" ? "111111" : "000000";
    const res = await coldAsso.post(`/api/v1/lots/${target.id}/collect`).send({ code: wrong });
    expect(res.status).toBe(422);
    expect(res.body.error).toBe("WRONG_CODE");
    const saved = await prisma.foodLot.findUniqueOrThrow({ where: { id: target.id } });
    expect(saved.status).toBe("RESERVED");
  });

  it("refuse une autre association (404), même avec le bon code", async () => {
    const { target, pickupCode } = await reserved();
    const res = await dryAsso.post(`/api/v1/lots/${target.id}/collect`).send({ code: pickupCode });
    expect(res.status).toBe(404);
    const saved = await prisma.foodLot.findUniqueOrThrow({ where: { id: target.id } });
    expect(saved.status).toBe("RESERVED");
  });

  it("refuse un lot non réservé (404) et un code mal formé (400)", async () => {
    const free = await lot();
    expect(
      (await coldAsso.post(`/api/v1/lots/${free.id}/collect`).send({ code: "123456" })).status,
    ).toBe(404);
    const { target } = await reserved();
    const bad = await coldAsso.post(`/api/v1/lots/${target.id}/collect`).send({ code: "12ab" });
    expect(bad.status).toBe(400);
    expect(bad.body.fields.code).toBeDefined();
  });

  it("refuse un lot réservé puis annulé (409)", async () => {
    const { target, pickupCode } = await reserved();
    await prisma.foodLot.update({ where: { id: target.id }, data: { status: "CANCELLED" } });
    const res = await coldAsso.post(`/api/v1/lots/${target.id}/collect`).send({ code: pickupCode });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("LOT_NOT_RESERVED");
  });

  it("bloque après 10 codes faux par bénévole (429)", async () => {
    const target = await lot();
    const agent = others[0];
    expect((await agent.post(`/api/v1/lots/${target.id}/claim`)).status).toBe(201);
    await prisma.collectionVoucher.update({
      where: { lotId: target.id },
      data: { pickupCode: "111111" },
    });
    const statuses: number[] = [];
    for (let i = 0; i < 11; i += 1) {
      const res = await agent.post(`/api/v1/lots/${target.id}/collect`).send({ code: "999999" });
      statuses.push(res.status);
    }
    expect(statuses.slice(0, 10).every((s) => s === 422)).toBe(true);
    expect(statuses[10]).toBe(429);
  });
});
