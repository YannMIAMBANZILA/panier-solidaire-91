/** US-COORD-04 : suivi des lots du réseau, filtres, passage en EXPIRED, fiche d'un lot. */
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { todayInParis } from "../src/lib/dates.js";
import { prisma } from "../src/lib/prisma.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000 });
const TAG = "[test-suivi]";
const H = 3600 * 1000;
const coord = request.agent(app);
let donorA: string;
let donorB: string;
let assoId: string;

async function org(name: string, type: "DONOR_COMMERCE" | "BENEFICIARY_ASSO") {
  const o = await prisma.organization.create({
    data: { name: `${TAG} ${name}`, type, address: "1 rue", postalCode: "91000", city: "Évry" },
  });
  return o.id;
}

function lot(donorId: string, title: string, endInHours: number, status = "AVAILABLE" as const) {
  const end = new Date(Date.now() + endInHours * H);
  return prisma.foodLot.create({
    data: {
      title: `${TAG} ${title}`,
      category: "FRESH",
      weightKg: "4",
      marketValueEur: "12",
      expirationDate: new Date(`${todayInParis()}T00:00:00.000Z`),
      expirationType: "DLC",
      pickupStart: new Date(end.getTime() - 2 * H),
      pickupEnd: end,
      status,
      donorId,
    },
  });
}

const list = (query = "") => coord.get(`/api/v1/coordination/lots${query}`);
const mine = (body: { lots: { title: string }[] }) =>
  body.lots.filter((l) => l.title.startsWith(TAG));

beforeAll(async () => {
  donorA = await org("Primeur A", "DONOR_COMMERCE");
  donorB = await org("Épicerie B", "DONOR_COMMERCE");
  assoId = await org("Asso", "BENEFICIARY_ASSO");
  const user = await createUser("COORDINATION");
  const res = await coord
    .post("/api/v1/auth/login")
    .send({ email: user.email, password: TEST_PASSWORD });
  expect(res.status).toBe(200);
});

afterAll(async () => {
  await prisma.collectionVoucher.deleteMany({ where: { lot: { title: { startsWith: TAG } } } });
  await prisma.foodLot.deleteMany({ where: { title: { startsWith: TAG } } });
  await prisma.organization.deleteMany({ where: { name: { startsWith: TAG } } });
  await cleanupUsers();
  await prisma.$disconnect();
});

describe("GET /api/v1/coordination/lots (US-COORD-04)", () => {
  it("passe en EXPIRED un lot disponible dont le créneau est terminé, et seulement lui", async () => {
    const overdue = await lot(donorA, "créneau passé", -1);
    const reserved = await lot(donorA, "réservé passé", -1);
    await prisma.foodLot.update({ where: { id: reserved.id }, data: { status: "RESERVED" } });

    const res = await list(`?donorId=${donorA}`);
    expect(res.status).toBe(200);
    const byId = new Map(
      res.body.lots.map((l: { id: string; status: string }) => [l.id, l.status]),
    );
    expect(byId.get(overdue.id)).toBe("EXPIRED");
    expect(byId.get(reserved.id)).toBe("RESERVED");
    expect((await prisma.foodLot.findUniqueOrThrow({ where: { id: overdue.id } })).status).toBe(
      "EXPIRED",
    );
  });

  it("trie par urgence et signale les lots non réservés à moins de 2 h", async () => {
    const later = await lot(donorB, "dans 6 h", 6);
    const soon = await lot(donorB, "dans 1 h", 1);
    const res = await list(`?donorId=${donorB}`);
    const ids = mine(res.body).map((l) => (l as unknown as { id: string }).id);
    expect(ids.indexOf(soon.id)).toBeLessThan(ids.indexOf(later.id));
    const first = res.body.lots.find((l: { id: string }) => l.id === soon.id);
    expect(first.atRisk).toBe(true);
    expect(first.donor.name).toContain("Épicerie B");
    expect(res.body.stats.atRisk).toBeGreaterThanOrEqual(1);
  });

  it("filtre par statut, par commerce et par période de retrait", async () => {
    const byStatus = await list(`?status=EXPIRED&donorId=${donorA}`);
    expect(mine(byStatus.body).length).toBeGreaterThanOrEqual(1);
    expect(byStatus.body.lots.every((l: { status: string }) => l.status === "EXPIRED")).toBe(true);

    const byDonor = await list(`?donorId=${donorB}`);
    expect(byDonor.body.lots.every((l: { donor: { id: string } }) => l.donor.id === donorB)).toBe(
      true,
    );

    const future = await list(`?donorId=${donorB}&from=2099-01-01&to=2099-01-31`);
    expect(future.body.lots).toHaveLength(0);
  });

  it("refuse des filtres invalides (400)", async () => {
    expect((await list("?status=PERDU")).status).toBe(400);
    expect((await list("?from=2027-02-01&to=2027-01-01")).status).toBe(400);
  });
});

describe("GET /api/v1/coordination/lots/:id (E-COORD-05)", () => {
  it("renvoie la fiche et l'historique dans l'ordre chronologique", async () => {
    const l = await lot(donorA, "fiche", -3);
    await prisma.foodLot.update({
      where: { id: l.id },
      data: { status: "COLLECTED", createdAt: new Date(Date.now() - 5 * H) },
    });
    await prisma.collectionVoucher.create({
      data: {
        code: `T${Date.now().toString(36).toUpperCase()}`,
        pickupCode: "654321",
        lotId: l.id,
        associationId: assoId,
        reservedAt: new Date(Date.now() - 4 * H),
        collectedAt: new Date(Date.now() - 3 * H),
      },
    });
    const res = await coord.get(`/api/v1/coordination/lots/${l.id}`);
    expect(res.status).toBe(200);
    expect(res.body.lot.voucher.association.name).toContain("Asso");
    expect(res.body.lot.voucher).not.toHaveProperty("pickupCode");
    const labels = res.body.lot.history.map((e: { label: string }) => e.label);
    expect(labels[0]).toMatch(/^Déclaré/);
    expect(labels[1]).toMatch(/^Réservé/);
    expect(labels[2]).toMatch(/^Collecte confirmée/);
  });

  it("404 pour un lot inconnu", async () => {
    const res = await coord.get("/api/v1/coordination/lots/00000000-0000-4000-8000-000000000000");
    expect(res.status).toBe(404);
  });
});
