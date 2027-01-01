/**
 * PS91-15 (US-AUTH-03) : matrice de contrôle d'accès (OWASP A01).
 * Pour chaque route protégée : 401 sans session, 401 avec un jeton falsifié,
 * 403 pour chaque rôle non autorisé. Ajouter ici chaque nouveau groupe de routes.
 */
import request from "supertest";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Role } from "../src/generated/prisma/client.js";
import { createApp } from "../src/app.js";
import { SESSION_COOKIE } from "../src/lib/token.js";
import { TEST_PASSWORD, cleanupUsers, createUser } from "./helpers.js";

const app = createApp({ loginLimit: 1000 });
const ROLES: Role[] = ["COMMERCE", "ASSOCIATION", "COORDINATION"];
const SAMPLE_ID = "00000000-0000-4000-8000-000000000000";

type Route = { method: "get" | "post"; path: string; allowed: Role[] };

const ROUTES: Route[] = [
  { method: "get", path: "/api/v1/auth/me", allowed: ROLES },
  { method: "post", path: "/api/v1/lots", allowed: ["COMMERCE"] },
  { method: "get", path: "/api/v1/lots/mine", allowed: ["COMMERCE"] },
  { method: "post", path: `/api/v1/lots/${SAMPLE_ID}/cancel`, allowed: ["COMMERCE"] },
  { method: "get", path: "/api/v1/lots/available", allowed: ["ASSOCIATION"] },
  { method: "get", path: `/api/v1/lots/${SAMPLE_ID}/offer`, allowed: ["ASSOCIATION"] },
  { method: "post", path: `/api/v1/lots/${SAMPLE_ID}/claim`, allowed: ["ASSOCIATION"] },
  { method: "post", path: `/api/v1/lots/${SAMPLE_ID}/collect`, allowed: ["ASSOCIATION"] },
  { method: "get", path: "/api/v1/reservations", allowed: ["ASSOCIATION"] },
  { method: "get", path: `/api/v1/reservations/${SAMPLE_ID}`, allowed: ["ASSOCIATION"] },
  { method: "get", path: "/api/v1/coordination/donors", allowed: ["COORDINATION"] },
  { method: "get", path: "/api/v1/coordination/certificates", allowed: ["COORDINATION"] },
  { method: "get", path: "/api/v1/coordination/certificates/preview", allowed: ["COORDINATION"] },
  { method: "post", path: "/api/v1/coordination/certificates", allowed: ["COORDINATION"] },
  { method: "get", path: "/api/v1/coordination/registrations", allowed: ["COORDINATION"] },
  { method: "get", path: "/api/v1/coordination/registrations/count", allowed: ["COORDINATION"] },
  {
    method: "post",
    path: `/api/v1/coordination/registrations/${SAMPLE_ID}/approve`,
    allowed: ["COORDINATION"],
  },
  {
    method: "post",
    path: `/api/v1/coordination/registrations/${SAMPLE_ID}/reject`,
    allowed: ["COORDINATION"],
  },
  { method: "get", path: "/api/v1/coordination/lots", allowed: ["COORDINATION"] },
  { method: "get", path: `/api/v1/coordination/lots/${SAMPLE_ID}`, allowed: ["COORDINATION"] },
  { method: "get", path: "/api/v1/certificates", allowed: ["COMMERCE"] },
  {
    method: "get",
    path: `/api/v1/certificates/${SAMPLE_ID}/pdf`,
    allowed: ["COMMERCE", "COORDINATION"],
  },
];

const agents = new Map<Role, ReturnType<typeof request.agent>>();

beforeAll(async () => {
  for (const role of ROLES) {
    const user = await createUser(role);
    const agent = request.agent(app);
    const res = await agent
      .post("/api/v1/auth/login")
      .send({ email: user.email, password: TEST_PASSWORD });
    expect(res.status).toBe(200);
    agents.set(role, agent);
  }
});

afterAll(cleanupUsers);

describe.each(ROUTES)("$method $path", ({ method, path, allowed }) => {
  it("401 sans session", async () => {
    const res = await request(app)[method](path).send({});
    expect(res.status).toBe(401);
  });

  it("401 avec un jeton falsifié", async () => {
    const call = request(app)[method](path);
    const res = await call
      .set("Cookie", `${SESSION_COOKIE}=eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiJ4In0.faux`)
      .send({});
    expect(res.status).toBe(401);
  });

  const refused = ROLES.filter((role) => !allowed.includes(role));
  if (refused.length > 0) {
    it.each(refused)("403 pour le rôle %s", async (role) => {
      const res = await agents.get(role)![method](path).send({});
      expect(res.status).toBe(403);
      expect(res.body.error).toBe("FORBIDDEN");
    });
  }

  it.each(allowed)("le rôle %s passe le contrôle d'accès", async (role) => {
    const res = await agents.get(role)![method](path).send({});
    expect(res.status).not.toBe(401);
    expect(res.body?.error).not.toBe("FORBIDDEN");
  });
});
