import request from "supertest";
import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { createApp } from "../src/app.js";
import { passwordResetMail } from "../src/lib/mail-templates.js";
import { sentMails } from "../src/lib/mailer.js";
import { prisma } from "../src/lib/prisma.js";
import { RESET_MINUTES, requestPasswordReset } from "../src/services/password-reset.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000, resetLimit: 1000 });
const NEW_PASSWORD = "Nouveau91!motdepasse";
let active: Awaited<ReturnType<typeof createUser>>;
let pending: Awaited<ReturnType<typeof createUser>>;

beforeAll(async () => {
  active = await createUser("COMMERCE");
  pending = await createUser("ASSOCIATION", "PENDING");
});

beforeEach(() => {
  sentMails.length = 0;
});

afterAll(async () => {
  await cleanupUsers();
  await prisma.$disconnect();
});

const forgot = (email: string) => request(app).post("/api/v1/auth/password/forgot").send({ email });

/** Jeton en clair, repris du lien de l'e-mail comme le ferait l'utilisateur. */
function tokenFromLastMail() {
  const mail = sentMails.at(-1);
  const match = mail?.text.match(/jeton=([A-Za-z0-9_-]{43})/);
  if (!match) throw new Error("aucun lien dans l'e-mail");
  return match[1];
}

describe("POST /api/v1/auth/password/forgot (US-AUTH-04)", () => {
  it("envoie un e-mail avec un lien valable 30 minutes à un compte actif", async () => {
    const res = await forgot(` ${active.email.toUpperCase()} `);
    expect(res.status).toBe(202);
    expect(sentMails).toHaveLength(1);
    expect(sentMails[0].to).toBe(active.email);
    expect(sentMails[0].text).toContain("http://localhost:3000/mot-de-passe/nouveau?jeton=");
    expect(sentMails[0].html).toContain("30&nbsp;minutes");

    const row = await prisma.passwordResetToken.findFirstOrThrow({ where: { userId: active.id } });
    // Seul le hachage est stocké, jamais le jeton en clair.
    expect(row.tokenHash).toMatch(/^[0-9a-f]{64}$/);
    expect(row.tokenHash).not.toBe(tokenFromLastMail());
    const minutes = (row.expiresAt.getTime() - row.createdAt.getTime()) / 60000;
    expect(Math.round(minutes)).toBe(RESET_MINUTES);
  });

  it("répond pareil pour une adresse inconnue ou un compte en attente, sans e-mail", async () => {
    const known = await forgot(active.email);
    sentMails.length = 0;
    const unknown = await forgot("personne@test.panier91.test");
    const notActive = await forgot(pending.email);
    expect(unknown.status).toBe(202);
    expect(notActive.status).toBe(202);
    expect(unknown.body).toEqual(known.body);
    expect(notActive.body).toEqual(known.body);
    expect(sentMails).toHaveLength(0);
  });

  it("refuse une adresse mal formée", async () => {
    const res = await forgot("pas-une-adresse");
    expect(res.status).toBe(400);
    expect(res.body.fields.email).toBeDefined();
  });

  it("une nouvelle demande annule le lien précédent", async () => {
    await forgot(active.email);
    const first = tokenFromLastMail();
    await forgot(active.email);
    const second = tokenFromLastMail();
    expect(first).not.toBe(second);
    expect((await request(app).get(`/api/v1/auth/password/reset/${first}`)).status).toBe(400);
    expect((await request(app).get(`/api/v1/auth/password/reset/${second}`)).status).toBe(204);
  });

  it("limite les demandes par adresse IP", async () => {
    const limited = createApp({ resetLimit: 2 });
    const send = () =>
      request(limited).post("/api/v1/auth/password/forgot").send({ email: active.email });
    await send();
    await send();
    const res = await send();
    expect(res.status).toBe(429);
    expect(res.body.error).toBe("TOO_MANY_ATTEMPTS");
  });
});

describe("POST /api/v1/auth/password/reset", () => {
  it("change le mot de passe une seule fois, puis l'ancien ne marche plus", async () => {
    const user = await createUser("ASSOCIATION");
    await forgot(user.email);
    const token = tokenFromLastMail();

    const res = await request(app)
      .post("/api/v1/auth/password/reset")
      .send({ token, password: NEW_PASSWORD });
    expect(res.status).toBe(204);

    const login = (password: string) =>
      request(app).post("/api/v1/auth/login").send({ email: user.email, password });
    expect((await login(TEST_PASSWORD)).status).toBe(401);
    expect((await login(NEW_PASSWORD)).status).toBe(200);

    const again = await request(app)
      .post("/api/v1/auth/password/reset")
      .send({ token, password: "Encore91!unautre" });
    expect(again.status).toBe(400);
    expect(again.body.error).toBe("INVALID_RESET_LINK");
  });

  it("refuse un lien expiré", async () => {
    const user = await createUser("COMMERCE");
    const past = new Date(Date.now() - (RESET_MINUTES + 1) * 60 * 1000);
    await requestPasswordReset(user.email, past);
    const token = tokenFromLastMail();
    const check = await request(app).get(`/api/v1/auth/password/reset/${token}`);
    expect(check.status).toBe(400);
    const res = await request(app)
      .post("/api/v1/auth/password/reset")
      .send({ token, password: NEW_PASSWORD });
    expect(res.status).toBe(400);
    expect(res.body.error).toBe("INVALID_RESET_LINK");
  });

  it("refuse un jeton inventé ou mal formé", async () => {
    const fake = "A".repeat(43);
    for (const token of [fake, "court", "../../etc"]) {
      const res = await request(app)
        .post("/api/v1/auth/password/reset")
        .send({ token, password: NEW_PASSWORD });
      expect(res.status).toBe(400);
      expect(res.body.error).toBe("INVALID_RESET_LINK");
    }
    expect((await request(app).get("/api/v1/auth/password/reset/court")).status).toBe(400);
  });

  it("exige 12 caractères, sans consommer le lien", async () => {
    await forgot(active.email);
    const token = tokenFromLastMail();
    const res = await request(app)
      .post("/api/v1/auth/password/reset")
      .send({ token, password: "court" });
    expect(res.status).toBe(400);
    expect(res.body.fields.password).toBeDefined();
    expect((await request(app).get(`/api/v1/auth/password/reset/${token}`)).status).toBe(204);
  });

  it("deux envois simultanés du même lien ne passent qu'une fois", async () => {
    const user = await createUser("COMMERCE");
    await forgot(user.email);
    const token = tokenFromLastMail();
    const send = (password: string) =>
      request(app).post("/api/v1/auth/password/reset").send({ token, password });
    const results = await Promise.all([send(NEW_PASSWORD), send("Autre91!motdepasse")]);
    expect(results.map((r) => r.status).sort()).toEqual([204, 400]);
  });
});

describe("modèle d'e-mail", () => {
  it("échappe le prénom dans la version HTML", () => {
    const mail = passwordResetMail({
      firstName: "<script>",
      link: "http://localhost:3000/x?a=1&b=2",
      minutes: 30,
    });
    expect(mail.html).not.toContain("<script>");
    expect(mail.html).toContain("&lt;script&gt;");
    expect(mail.html).toContain("a=1&amp;b=2");
    expect(mail.text).toContain("http://localhost:3000/x?a=1&b=2");
  });
});
