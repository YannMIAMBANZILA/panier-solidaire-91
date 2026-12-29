import { jwtVerify } from "jose";
import type { Role } from "./roles";

/** Doit correspondre à apps/api/src/lib/token.ts. */
export const SESSION_COOKIE = "ps91_session";

const DEV_SECRET = "dev-secret-a-changer-absolument-en-production-32c";
const key = new TextEncoder().encode(process.env.JWT_SECRET ?? DEV_SECRET);

export type Session = { userId: string; role: Role; firstName: string };

/** Vérifie la signature et l'expiration du jeton émis par l'API. */
export async function readSessionToken(token: string | undefined): Promise<Session | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string") return null;
    return {
      userId: payload.sub,
      role: payload.role as Role,
      firstName: String(payload.firstName ?? ""),
    };
  } catch {
    return null;
  }
}
