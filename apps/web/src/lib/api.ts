import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const API_URL = process.env.API_INTERNAL_URL ?? "http://localhost:4000";

/**
 * L'API refuse la session alors que le jeton est bien signé (compte supprimé ou désactivé,
 * base rechargée…) : /connexion?session=invalide efface le cookie dans proxy.ts, sinon
 * le proxy renverrait vers l'accueil du profil et la navigation bouclerait (PS91-42).
 */
const SESSION_REFUSED = "/connexion?session=invalide";

/** Appel GET de l'API depuis un composant serveur, en transmettant le cookie de session. */
export async function apiGet<T>(path: string): Promise<T> {
  const store = await cookies();
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    headers: { cookie: store.toString() },
    cache: "no-store",
  });
  if (res.status === 401) redirect(SESSION_REFUSED);
  if (!res.ok) throw new Error(`API ${path} : ${res.status}`);
  return res.json() as Promise<T>;
}

/** Comme apiGet, mais renvoie null si la ressource n'existe pas (404) : à suivre d'un notFound(). */
export async function apiGetOptional<T>(path: string): Promise<T | null> {
  const store = await cookies();
  const res = await fetch(`${API_URL}/api/v1${path}`, {
    headers: { cookie: store.toString() },
    cache: "no-store",
  });
  if (res.status === 401) redirect(SESSION_REFUSED);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path} : ${res.status}`);
  return res.json() as Promise<T>;
}
