/**
 * US-AUTH-02 (demande d'inscription) et US-COORD-01 (instruction par la coordination).
 */
import { randomUUID } from "node:crypto";
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000, registerLimit: 1000 });
const NAME_PREFIX = "Test inscription";
const coordination = request.agent(app);

/** SIRET valide (Luhn) et unique : 13 chiffres aléatoires + clé calculée. */
function uniqueSiret(): string {
  const base = String(Math.floor(Math.random() * 1e13)).padStart(13, "0");
  for (let d = 0; d < 10; d += 1) {
    const candidate = base + d;
    const sum = [...candidate].reverse().reduce((acc, c, i) => {
      const v = i % 2 === 1 ? Number(c) * 2 : Number(c);
      return acc + (v > 9 ? v - 9 : v);
    }, 0);
    if (sum % 10 === 0) return candidate;
  }
  throw new Error("inatteignable");
}
const uniqueRna = () => `W${String(Math.floor(Math.random() * 1e9)).padStart(9, "0")}`;
const email = () => `test-${randomUUID()}@test.panier91.test`;

function commerce(overrides: Record<string, unknown> = {}) {
  return {
    kind: "COMMERCE",
    organizationName: `${NAME_PREFIX} boulangerie`,
    siret: uniqueSiret(),
    address: "1 rue de test",
    postalCode: "91000",
    city: "Évry-Courcouronnes",
    firstName: "Léa",
    lastName: "Test",
    email: email(),
    password: "MotDePasse-Assez-Long",
    privacyConsent: true,
    ...overrides,
  };
}

function association(overrides: Record<string, unknown> = {}) {
  const { siret: _s, ...rest } = commerce();
  void _s;
  return {
    ...rest,
    kind: "ASSOCIATION",
    organizationName: `${NAME_PREFIX} association`,
    rnaNumber: uniqueRna(),
    hasColdVehicle: true,
    ...overrides,
  };
}

const register = (body: object) => request(app).post("/api/v1/auth/register").send(body);
const login = (e: string, password = "MotDePasse-Assez-Long") =>
  request(app).post("/api/v1/auth/login").send({ email: e, password });

beforeAll(async () => {
  const coord = await createUser("COORDINATION");
  const res = await coordination
    .post("/api/v1/auth/login")
    .send({ email: coord.email, password: TEST_PASSWORD });
  expect(res.status).toBe(200);
});

afterAll(async () => {
  await cleanupUsers();
  await prisma.organization.deleteMany({ where: { name: { startsWith: NAME_PREFIX } } });
  await prisma.$disconnect();
});

describe("POST /api/v1/auth/register (US-AUTH-02)", () => {
  it("crée un commerce et son compte en attente, avec la date du consentement", async () => {
    const body = commerce({ siret: "" });
    body.siret = uniqueSiret().replace(/(\d{3})(\d{3})(\d{3})(\d{5})/, "$1 $2 $3 $4");
    const res = await register(body);
    expect(res.status).toBe(201);
    expect(res.body.user.status).toBe("PENDING");

    const user = await prisma.user.findUniqueOrThrow({
      where: { email: body.email as string },
      include: { organization: true },
    });
    expect(user.role).toBe("COMMERCE");
    expect(user.privacyConsentAt).toBeInstanceOf(Date);
    expect(user.passwordHash).not.toContain("MotDePasse");
    expect(user.organization?.type).toBe("DONOR_COMMERCE");
    expect(user.organization?.siret).toMatch(/^\d{14}$/); // espaces retirés
  });

  it("crée une association avec son RNA et son véhicule frigorifique", async () => {
    const body = association();
    const res = await register(body);
    expect(res.status).toBe(201);
    const org = await prisma.organization.findFirstOrThrow({
      where: { rnaNumber: body.rnaNumber as string },
    });
    expect(org.type).toBe("BENEFICIARY_ASSO");
    expect(org.hasColdVehicle).toBe(true);
  });

  it.each([
    ["SIRET à la clé fausse", { siret: "73282932000075" }, "siret"],
    ["code postal hors Essonne", { postalCode: "75001" }, "postalCode"],
    ["mot de passe trop court", { password: "court" }, "password"],
    ["consentement absent", { privacyConsent: false }, "privacyConsent"],
    ["e-mail invalide", { email: "pas-un-email" }, "email"],
  ])("refuse la demande : %s", async (_label, overrides, field) => {
    const res = await register(commerce(overrides));
    expect(res.status).toBe(400);
    expect(res.body.fields[field]).toBeDefined();
  });

  it("refuse un RNA mal formé", async () => {
    const res = await register(association({ rnaNumber: "913000045" }));
    expect(res.status).toBe(400);
    expect(res.body.fields.rnaNumber).toBeDefined();
  });

  it("refuse un SIRET déjà inscrit (409)", async () => {
    const first = commerce();
    expect((await register(first)).status).toBe(201);
    const res = await register(commerce({ siret: first.siret }));
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("ORGANIZATION_TAKEN");
  });

  it("refuse un RNA déjà inscrit (409)", async () => {
    const first = association();
    expect((await register(first)).status).toBe(201);
    const res = await register(association({ rnaNumber: first.rnaNumber }));
    expect(res.status).toBe(409);
  });

  it("refuse un e-mail déjà utilisé (409)", async () => {
    const first = commerce();
    expect((await register(first)).status).toBe(201);
    const res = await register(commerce({ email: first.email }));
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("EMAIL_TAKEN");
  });

  it("empêche la connexion avant validation", async () => {
    const body = commerce();
    await register(body);
    const res = await login(body.email as string);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("ACCOUNT_PENDING");
  });

  it("limite le nombre de demandes par adresse IP", async () => {
    const limited = createApp({ registerLimit: 1 });
    await request(limited).post("/api/v1/auth/register").send({});
    const res = await request(limited).post("/api/v1/auth/register").send({});
    expect(res.status).toBe(429);
  });
});

describe("Instruction des inscriptions (US-COORD-01)", () => {
  async function pendingUser(body: { email: unknown } = commerce()) {
    await register(body);
    return prisma.user.findUniqueOrThrow({ where: { email: body.email as string } });
  }

  it("liste les demandes en attente avec SIRET, RNA et équipement", async () => {
    const asso = association();
    const user = await pendingUser(asso);
    const res = await coordination.get("/api/v1/coordination/registrations");
    expect(res.status).toBe(200);
    const found = res.body.registrations.find((r: { id: string }) => r.id === user.id);
    expect(found.organization.rnaNumber).toBe(asso.rnaNumber);
    expect(found.organization.hasColdVehicle).toBe(true);
    expect(found).not.toHaveProperty("passwordHash");

    const count = await coordination.get("/api/v1/coordination/registrations/count");
    expect(count.body.pending).toBeGreaterThanOrEqual(1);
  });

  it("valider active le compte, qui peut alors se connecter", async () => {
    const user = await pendingUser();
    const res = await coordination.post(`/api/v1/coordination/registrations/${user.id}/approve`);
    expect(res.status).toBe(200);
    expect(res.body.registration.status).toBe("ACTIVE");

    const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(saved.reviewedAt).toBeInstanceOf(Date);
    expect(saved.reviewedById).not.toBeNull();
    expect((await login(user.email)).status).toBe(200);
  });

  it("refuser exige un motif, le conserve et bloque la connexion", async () => {
    const user = await pendingUser();
    const path = `/api/v1/coordination/registrations/${user.id}/reject`;
    const noReason = await coordination.post(path).send({ reason: "non" });
    expect(noReason.status).toBe(400);

    const res = await coordination.post(path).send({ reason: "SIRET radié au répertoire Sirene." });
    expect(res.status).toBe(200);
    expect(res.body.registration.status).toBe("REJECTED");
    const saved = await prisma.user.findUniqueOrThrow({ where: { id: user.id } });
    expect(saved.reviewNote).toBe("SIRET radié au répertoire Sirene.");

    const denied = await login(user.email);
    expect(denied.status).toBe(403);
    expect(denied.body.error).toBe("ACCOUNT_REJECTED");
  });

  it("une demande déjà traitée ne peut pas l'être une seconde fois (409)", async () => {
    const user = await pendingUser();
    await coordination.post(`/api/v1/coordination/registrations/${user.id}/approve`);
    const again = await coordination
      .post(`/api/v1/coordination/registrations/${user.id}/reject`)
      .send({ reason: "Changement d'avis tardif" });
    expect(again.status).toBe(409);
  });

  it("404 pour une demande inconnue, et jamais sur un compte coordination", async () => {
    const res = await coordination.post(
      "/api/v1/coordination/registrations/00000000-0000-4000-8000-000000000000/approve",
    );
    expect(res.status).toBe(404);
    const coord = await createUser("COORDINATION", "PENDING");
    const other = await coordination.post(`/api/v1/coordination/registrations/${coord.id}/approve`);
    expect(other.status).toBe(409);
  });
});
