import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { todayInParis } from "../src/lib/dates.js";
import { prisma } from "../src/lib/prisma.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000 });
const ORG_TAG = "[test-lots]";

type Agent = ReturnType<typeof request.agent>;
let commerceA: Agent;
let commerceB: Agent;
let association: Agent;
let orgA: string;

async function loginAs(email: string): Promise<Agent> {
  const agent = request.agent(app);
  const res = await agent.post("/api/v1/auth/login").send({ email, password: TEST_PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

async function commerceWithOrg(name: string) {
  const org = await prisma.organization.create({
    data: {
      name: `${ORG_TAG} ${name}`,
      type: "DONOR_COMMERCE",
      address: "1 rue du Test",
      postalCode: "91000",
      city: "Évry",
    },
  });
  const user = await createUser("COMMERCE");
  await prisma.user.update({ where: { id: user.id }, data: { organizationId: org.id } });
  return { org, user };
}

function validLot(overrides: Record<string, unknown> = {}) {
  const start = new Date(Date.now() + 60 * 60 * 1000);
  const end = new Date(Date.now() + 3 * 60 * 60 * 1000);
  return {
    category: "DRY",
    title: "Pain, baguettes",
    weightKg: 8,
    marketValueEur: 24,
    expirationType: "DDM",
    expirationDate: todayInParis(),
    pickupStart: start.toISOString(),
    pickupEnd: end.toISOString(),
    ...overrides,
  };
}

beforeAll(async () => {
  const a = await commerceWithOrg("A");
  const b = await commerceWithOrg("B");
  orgA = a.org.id;
  commerceA = await loginAs(a.user.email);
  commerceB = await loginAs(b.user.email);
  association = await loginAs((await createUser("ASSOCIATION")).email);
});

afterAll(async () => {
  const orgs = await prisma.organization.findMany({
    where: { name: { startsWith: ORG_TAG } },
    select: { id: true },
  });
  const ids = orgs.map((o) => o.id);
  await prisma.foodLot.deleteMany({ where: { donorId: { in: ids } } });
  await cleanupUsers();
  await prisma.organization.deleteMany({ where: { id: { in: ids } } });
  await prisma.$disconnect();
});

describe("POST /api/v1/lots (US-COM-01)", () => {
  it("crée un lot disponible et renvoie 201", async () => {
    const res = await commerceA.post("/api/v1/lots").send(validLot());
    expect(res.status).toBe(201);
    expect(res.body.lot).toMatchObject({
      status: "AVAILABLE",
      title: "Pain, baguettes",
      weightKg: 8,
      marketValueEur: 24,
      expirationDate: todayInParis(),
    });
    const inDb = await prisma.foodLot.findUnique({ where: { id: res.body.lot.id } });
    expect(inDb?.donorId).toBe(orgA);
  });

  it("refuse les champs manquants avec le détail par champ", async () => {
    const res = await commerceA.post("/api/v1/lots").send({ category: "DRY" });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
    expect(Object.keys(res.body.fields)).toEqual(
      expect.arrayContaining(["title", "weightKg", "marketValueEur", "expirationDate"]),
    );
  });

  it.each([
    ["un poids nul", { weightKg: 0 }, "weightKg"],
    ["une valeur négative", { marketValueEur: -5 }, "marketValueEur"],
    ["une date limite passée", { expirationDate: "2020-01-01" }, "expirationDate"],
    [
      "un créneau inversé",
      {
        pickupStart: new Date(Date.now() + 7200e3).toISOString(),
        pickupEnd: new Date(Date.now() + 3600e3).toISOString(),
      },
      "pickupEnd",
    ],
  ])("refuse %s", async (_l, override, field) => {
    const res = await commerceA.post("/api/v1/lots").send(validLot(override));
    expect(res.status).toBe(400);
    expect(res.body.fields).toHaveProperty(field);
  });

  it("refuse une association (403) et un visiteur (401)", async () => {
    expect((await association.post("/api/v1/lots").send(validLot())).status).toBe(403);
    expect((await request(app).post("/api/v1/lots").send(validLot())).status).toBe(401);
  });
});

describe("GET /api/v1/lots/mine et annulation (US-COM-02)", () => {
  it("ne liste que les lots du commerce connecté", async () => {
    await commerceB.post("/api/v1/lots").send(validLot({ title: "Lot du commerce B" }));
    const res = await commerceA.get("/api/v1/lots/mine");
    expect(res.status).toBe(200);
    expect(res.body.lots.length).toBeGreaterThan(0);
    expect(res.body.lots.map((l: { title: string }) => l.title)).not.toContain("Lot du commerce B");
  });

  it("valide le paramètre scope avec Zod (400 si inconnu)", async () => {
    expect((await commerceA.get("/api/v1/lots/mine?scope=all")).status).toBe(200);
    const res = await commerceA.get("/api/v1/lots/mine?scope=tout");
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("VALIDATION_ERROR");
  });

  it("annule un lot disponible", async () => {
    const created = await commerceA.post("/api/v1/lots").send(validLot());
    const res = await commerceA.post(`/api/v1/lots/${created.body.lot.id}/cancel`);
    expect(res.status).toBe(200);
    expect(res.body.lot.status).toBe("CANCELLED");
  });

  it("refuse d'annuler un lot réservé avec un message", async () => {
    const created = await commerceA.post("/api/v1/lots").send(validLot());
    await prisma.foodLot.update({
      where: { id: created.body.lot.id },
      data: { status: "RESERVED" },
    });
    const res = await commerceA.post(`/api/v1/lots/${created.body.lot.id}/cancel`);
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("LOT_NOT_CANCELLABLE");
  });

  it("ne laisse pas un commerce annuler le lot d'un autre (404)", async () => {
    const created = await commerceA.post("/api/v1/lots").send(validLot());
    const res = await commerceB.post(`/api/v1/lots/${created.body.lot.id}/cancel`);
    expect(res.status).toBe(404);
    const inDb = await prisma.foodLot.findUnique({ where: { id: created.body.lot.id } });
    expect(inDb?.status).toBe("AVAILABLE");
  });
});
