import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { prisma } from "../src/lib/prisma.js";
import { SESSION_COOKIE } from "../src/lib/token.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000 });
let commerce: Awaited<ReturnType<typeof createUser>>;
let association: Awaited<ReturnType<typeof createUser>>;
let coordination: Awaited<ReturnType<typeof createUser>>;
let pending: Awaited<ReturnType<typeof createUser>>;
let suspended: Awaited<ReturnType<typeof createUser>>;

beforeAll(async () => {
  commerce = await createUser("COMMERCE");
  association = await createUser("ASSOCIATION");
  coordination = await createUser("COORDINATION");
  pending = await createUser("ASSOCIATION", "PENDING");
  suspended = await createUser("COMMERCE", "SUSPENDED");
});

afterAll(async () => {
  await cleanupUsers();
  await prisma.$disconnect();
});

function login(email: string, password = TEST_PASSWORD) {
  return request(app).post("/api/v1/auth/login").send({ email, password });
}

describe("POST /api/v1/auth/login (US-AUTH-01)", () => {
  it.each([
    ["commerce", () => commerce, "/commerce"],
    ["association", () => association, "/association"],
    ["coordination", () => coordination, "/coordination"],
  ])("connecte un compte %s et renvoie l'accueil de son profil", async (_l, user, home) => {
    const res = await login(user().email);
    expect(res.status).toBe(200);
    expect(res.body.home).toBe(home);
    expect(res.body.user).not.toHaveProperty("passwordHash");
    const cookie = String(res.headers["set-cookie"]);
    expect(cookie).toContain(`${SESSION_COOKIE}=`);
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
  });

  it("accepte l'e-mail en majuscules et avec espaces", async () => {
    const res = await login(`  ${commerce.email.toUpperCase()} `);
    expect(res.status).toBe(200);
  });

  it("refuse un mauvais mot de passe avec un message générique", async () => {
    const res = await login(commerce.email, "mauvais");
    expect(res.status).toBe(401);
    expect(res.body).toEqual({
      error: "INVALID_CREDENTIALS",
      message: "E-mail ou mot de passe incorrect.",
    });
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("donne le même message pour un e-mail inconnu (pas d'énumération)", async () => {
    const res = await login("inconnu@test.panier91.test");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("INVALID_CREDENTIALS");
  });

  it("refuse un compte en attente de validation avec un message explicite", async () => {
    const res = await login(pending.email);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("ACCOUNT_PENDING");
    expect(res.headers["set-cookie"]).toBeUndefined();
  });

  it("refuse un compte suspendu", async () => {
    const res = await login(suspended.email);
    expect(res.status).toBe(403);
    expect(res.body.error).toBe("ACCOUNT_SUSPENDED");
  });

  it("ne révèle pas le statut d'un compte en attente sans le bon mot de passe", async () => {
    const res = await login(pending.email, "mauvais");
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("INVALID_CREDENTIALS");
  });

  it("rejette un corps invalide sans planter", async () => {
    const res = await request(app).post("/api/v1/auth/login").send({ email: "pas-un-email" });
    expect(res.status).toBe(401);
  });
});

describe("Session : /me et /logout", () => {
  it("GET /me répond 401 sans cookie", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
  });

  it("GET /me répond 401 avec un jeton falsifié", async () => {
    const res = await request(app)
      .get("/api/v1/auth/me")
      .set("Cookie", `${SESSION_COOKIE}=eyJhbGciOiJIUzI1NiJ9.e30.faux`);
    expect(res.status).toBe(401);
  });

  it("GET /me renvoie l'utilisateur connecté, puis /logout efface le cookie", async () => {
    const agent = request.agent(app);
    await agent.post("/api/v1/auth/login").send({ email: commerce.email, password: TEST_PASSWORD });
    const me = await agent.get("/api/v1/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.user.id).toBe(commerce.id);
    expect(me.body.home).toBe("/commerce");

    const out = await agent.post("/api/v1/auth/logout");
    expect(out.status).toBe(204);
    expect(String(out.headers["set-cookie"])).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect((await agent.get("/api/v1/auth/me")).status).toBe(401);
  });

  it("coupe l'accès d'un compte suspendu après sa connexion", async () => {
    const user = await createUser("ASSOCIATION");
    const agent = request.agent(app);
    await agent.post("/api/v1/auth/login").send({ email: user.email, password: TEST_PASSWORD });
    await prisma.user.update({ where: { id: user.id }, data: { status: "SUSPENDED" } });
    expect((await agent.get("/api/v1/auth/me")).status).toBe(401);
  });
});

describe("Limitation des essais de connexion (OWASP A07)", () => {
  it("répond 429 au-delà de la limite par minute", async () => {
    const limited = createApp({ loginLimit: 2 });
    const send = () =>
      request(limited)
        .post("/api/v1/auth/login")
        .send({ email: "x@test.panier91.test", password: "x" });
    await send();
    await send();
    const res = await send();
    expect(res.status).toBe(429);
    expect(res.body.error).toBe("TOO_MANY_ATTEMPTS");
  });
});
