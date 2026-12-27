import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { readSessionToken, SESSION_COOKIE, type Session } from "./jwt";
import { HOME_BY_ROLE, type Role } from "./roles";

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return readSessionToken(store.get(SESSION_COOKIE)?.value);
}

/** À appeler en tête des pages d'un profil (défense en profondeur, en plus de proxy.ts). */
export async function requireRole(role: Role): Promise<Session> {
  const session = await getSession();
  if (!session) redirect("/connexion");
  if (session.role !== role) redirect(HOME_BY_ROLE[session.role]);
  return session;
}
