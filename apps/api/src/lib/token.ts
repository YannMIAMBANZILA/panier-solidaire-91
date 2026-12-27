import { SignJWT, jwtVerify } from "jose";
import type { Role } from "../generated/prisma/client.js";
import { env } from "./env.js";

/** Nom du cookie de session, partagé avec le front (apps/web/src/lib/session.ts). */
export const SESSION_COOKIE = "ps91_session";

export type SessionPayload = { sub: string; role: Role; firstName: string };

const key = new TextEncoder().encode(env.JWT_SECRET);

export async function signSession(payload: SessionPayload): Promise<string> {
  return new SignJWT({ role: payload.role, firstName: payload.firstName })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.sub)
    .setIssuedAt()
    .setExpirationTime(`${env.SESSION_HOURS}h`)
    .sign(key);
}

export async function verifySession(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string" || typeof payload.role !== "string") return null;
    return {
      sub: payload.sub,
      role: payload.role as Role,
      firstName: String(payload.firstName ?? ""),
    };
  } catch {
    return null;
  }
}
