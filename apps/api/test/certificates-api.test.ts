import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { todayInParis } from "../src/lib/dates.js";
import { prisma } from "../src/lib/prisma.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000 });
const TAG = "[test-attest]";
type Agent = ReturnType<typeof request.agent>;
let coord: Agent;
let shop: Agent;
let otherShop: Agent;
let asso: Agent;
let donorId: string;
let otherDonorId: string;
let assoId: string;
const today = todayInParis();
const HOUR = 3600 * 1000;
// Période d'hier à aujourd'hui : un lot collecté « il y a 1 h » peut tomber la veille quand
// les tests tournent juste après minuit (heure de Paris).
const since = todayInParis(new Date(Date.now() - 24 * HOUR));

async function loginAs(role: "COMMERCE" | "ASSOCIATION" | "COORDINATION", organizationId?: string) {
  const user = await createUser(role);
  if (organizationId)
    await prisma.user.update({ where: { id: user.id }, data: { organizationId } });
  const agent = request.agent(app);
  const res = await agent
    .post("/api/v1/auth/login")
    .send({ email: user.email, password: TEST_PASSWORD });
  expect(res.status).toBe(200);
  return agent;
}

async function org(name: string, type: "DONOR_COMMERCE" | "BENEFICIARY_ASSO") {
  return prisma.organization.create({
    data: {
      name: `${TAG} ${name}`,
      type,
      address: "1 rue du Test",
      postalCode: "91000",
      city: "Évry",
    },
  });
}

/** Lot collecté il y a `hoursAgo` heures, avec valeurs réelles éventuelles. */
async function collected(
  donor: string,
  over: {
    hoursAgo?: number;
    weight?: string;
    value?: string;
    status?: "COLLECTED" | "RESERVED";
  } = {},
) {
  const at = new Date(Date.now() - (over.hoursAgo ?? 1) * HOUR);
  const lot = await prisma.foodLot.create({
    data: {
      title: `${TAG} lot`,
      category: "DRY",
      weightKg: "5",
      marketValueEur: "15",
      expirationDate: new Date(`${today}T00:00:00.000Z`),
      expirationType: "DDM",
      pickupStart: new Date(at.getTime() - HOUR),
      pickupEnd: at,
      status: over.status ?? "COLLECTED",
      donorId: donor,
    },
  });
  await prisma.collectionVoucher.create({
    data: {
      code: `T${Math.random().toString(36).slice(2, 11).toUpperCase()}`,
      pickupCode: "123456",
      lotId: lot.id,
      associationId: assoId,
      collectedAt: over.status === "RESERVED" ? null : at,
      collectedWeightKg: over.weight,
      collectedValueEur: over.value,
    },
  });
  return lot;
}

beforeAll(async () => {
  const d = await org("Boulangerie", "DONOR_COMMERCE");
  const d2 = await org("Autre commerce", "DONOR_COMMERCE");
  const a = await org("Asso", "BENEFICIARY_ASSO");
  donorId = d.id;
  otherDonorId = d2.id;
  assoId = a.id;
  coord = await loginAs("COORDINATION");
  shop = await loginAs("COMMERCE", donorId);
  otherShop = await loginAs("COMMERCE", otherDonorId);
  asso = await loginAs("ASSOCIATION", assoId);
});

afterAll(async () => {
  const where = { name: { startsWith: TAG } };
  await prisma.collectionVoucher.deleteMany({ where: { association: where } });
  await prisma.taxCertificate.deleteMany({ where: { donor: where } });
  await prisma.foodLot.deleteMany({ where: { donor: where } });
  await cleanupUsers();
  await prisma.organization.deleteMany({ where });
});

describe("Attestations (US-COORD-02 / US-COM-03)", () => {
  let certificateId: string;

  it("aperçu : lots collectés non attestés de la période, totaux sur les valeurs réelles", async () => {
    await collected(donorId, { weight: "4.25", value: "12.10" });
    await collected(donorId); // valeurs déclarées : 5 kg, 15 €
    await collected(donorId, { status: "RESERVED" }); // pas collecté : exclu
    await collected(otherDonorId); // autre commerce : exclu
    const res = await coord
      .get("/api/v1/coordination/certificates/preview")
      .query({ donorId, from: since, to: today });
    expect(res.status).toBe(200);
    expect(res.body.lines).toHaveLength(2);
    expect(res.body.weightKg).toBe(9.25);
    expect(res.body.valueEur).toBe(27.1);
  });

  it("refuse une période invalide (400) et un commerce inconnu (404)", async () => {
    const future = await coord
      .get("/api/v1/coordination/certificates/preview")
      .query({ donorId, from: since, to: "2999-01-01" });
    expect(future.status).toBe(400);
    const reversed = await coord
      .get("/api/v1/coordination/certificates/preview")
      .query({ donorId, from: since, to: "2020-01-01" });
    expect(reversed.status).toBe(400);
    const unknown = await coord
      .get("/api/v1/coordination/certificates/preview")
      .query({ donorId: "00000000-0000-4000-8000-000000000000", from: since, to: today });
    expect(unknown.status).toBe(404);
  });

  it("génère l'attestation : lots CERTIFIED, totaux figés, numéro ATT-AAAA-NNNN", async () => {
    const res = await coord
      .post("/api/v1/coordination/certificates")
      .send({ donorId, from: since, to: today });
    expect(res.status).toBe(201);
    const c = res.body.certificate;
    certificateId = c.id;
    expect(c.number).toMatch(/^ATT-\d{4}-\d{4}$/);
    expect(c.lotCount).toBe(2);
    expect(c.valueEur).toBe(27.1);
    const lots = await prisma.foodLot.findMany({
      where: { donorId, voucher: { certificateId: c.id } },
    });
    expect(lots.map((l) => l.status)).toEqual(["CERTIFIED", "CERTIFIED"]);
  });

  it("ne réatteste jamais un lot : seconde génération sur la même période refusée (422)", async () => {
    const res = await coord
      .post("/api/v1/coordination/certificates")
      .send({ donorId, from: since, to: today });
    expect(res.status).toBe(422);
    expect(res.body.error).toBe("NO_COLLECTED_LOTS");
  });

  it("deux générations simultanées : une seule réussit", async () => {
    await collected(otherDonorId, { hoursAgo: 2 });
    const results = await Promise.all(
      [1, 2].map(() =>
        coord
          .post("/api/v1/coordination/certificates")
          .send({ donorId: otherDonorId, from: since, to: today }),
      ),
    );
    const statuses = results.map((r) => r.status).sort();
    expect(statuses[0]).toBe(201);
    expect([409, 422]).toContain(statuses[1]);
    expect(await prisma.taxCertificate.count({ where: { donorId: otherDonorId } })).toBe(1);
  });

  it("le commerce voit ses attestations et télécharge le PDF", async () => {
    const list = await shop.get("/api/v1/certificates");
    expect(list.status).toBe(200);
    expect(list.body.certificates.map((c: { id: string }) => c.id)).toContain(certificateId);

    const pdf = await shop.get(`/api/v1/certificates/${certificateId}/pdf`).buffer(true);
    expect(pdf.status).toBe(200);
    expect(pdf.headers["content-type"]).toContain("application/pdf");
    expect(pdf.headers["content-disposition"]).toMatch(/ATT-\d{4}-\d{4}\.pdf/);
    expect(pdf.body.subarray(0, 4).toString()).toBe("%PDF");
    // PDF balisé et lisible par un lecteur d'écran : arbre de structure, langue, marquage.
    const raw = pdf.body.toString("latin1");
    expect(raw).toContain("/StructTreeRoot");
    expect(raw).toContain("/Lang (fr-FR)");
    expect(raw).toContain("/Marked true");
  });

  it("un autre commerce ne voit ni ne télécharge l'attestation (404) ; la coordination si", async () => {
    const list = await otherShop.get("/api/v1/certificates");
    expect(list.body.certificates.map((c: { id: string }) => c.id)).not.toContain(certificateId);
    expect((await otherShop.get(`/api/v1/certificates/${certificateId}/pdf`)).status).toBe(404);
    expect((await coord.get(`/api/v1/certificates/${certificateId}/pdf`)).status).toBe(200);
    expect((await asso.get(`/api/v1/certificates/${certificateId}/pdf`)).status).toBe(403);
  });
});
