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

/**
 * GET vers l'API avec le cookie de session. Si l'API ne répond pas, l'erreur remonte
 * jusqu'à error.tsx, qui affiche « Service momentanément indisponible » (PS91-43).
 */
async function fetchApi(path: string): Promise<Response> {
  const store = await cookies();
  try {
    return await fetch(`${API_URL}/api/v1${path}`, {
      headers: { cookie: store.toString() },
      cache: "no-store",
    });
  } catch (cause) {
    throw new Error(`API injoignable sur ${API_URL} (GET ${path})`, { cause });
  }
}

/** Appel GET de l'API depuis un composant serveur, en transmettant le cookie de session. */
export async function apiGet<T>(path: string): Promise<T> {
  const res = await fetchApi(path);
  if (res.status === 401) redirect(SESSION_REFUSED);
  if (!res.ok) throw new Error(`API ${path} : ${res.status}`);
  return res.json() as Promise<T>;
}

/** Comme apiGet, mais renvoie null si la ressource n'existe pas (404) : à suivre d'un notFound(). */
export async function apiGetOptional<T>(path: string): Promise<T | null> {
  const res = await fetchApi(path);
  if (res.status === 401) redirect(SESSION_REFUSED);
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`API ${path} : ${res.status}`);
  return res.json() as Promise<T>;
}

/**
 * Lien « mot de passe oublié » encore valable ? (US-AUTH-04). Sans cookie : la page est
 * publique, le jeton est la seule preuve. Vérifié côté serveur pour afficher tout de suite
 * « lien expiré » au lieu d'un formulaire qui échouerait à l'envoi.
 */
export async function isResetLinkValid(token: string): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/password/reset/${encodeURIComponent(token)}`, {
      cache: "no-store",
    });
    if (res.status >= 500) throw new Error(`API : ${res.status}`);
    return res.ok;
  } catch (cause) {
    throw new Error(`API injoignable sur ${API_URL} (lien de réinitialisation)`, { cause });
  }
}
