import { NextResponse, type NextRequest } from "next/server";
import { readSessionToken, SESSION_COOKIE } from "@/lib/jwt";
import { HOME_BY_ROLE, roleForPath } from "@/lib/roles";

/**
 * Contrôle d'accès aux pages (US-AUTH-03) :
 * - page d'un profil sans session → /connexion?suite=… ;
 * - page d'un autre profil → accueil du profil connecté ;
 * - /connexion ou /inscription déjà connecté → accueil du profil, sauf ?session=invalide.
 * L'API refait toujours ses propres contrôles : ceci ne protège que la navigation.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE)?.value;
  const session = await readSessionToken(token);
  const required = roleForPath(pathname);

  // Cookie présent mais refusé (expiré, falsifié, ou secret différent de l'API) :
  // on l'efface et on l'explique, au lieu de renvoyer en boucle vers /connexion (PS91-40).
  if (token && !session) {
    if (process.env.NODE_ENV !== "production") {
      console.warn(
        "[proxy] Jeton de session refusé : expiré, ou JWT_SECRET différent entre l'API et le site.",
      );
    }
    const url = new URL("/connexion", request.url);
    url.searchParams.set("session", "invalide");
    if (required) url.searchParams.set("suite", `${pathname}${search}`);
    const response = NextResponse.redirect(url);
    response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  // Jeton bien signé mais refusé par l'API (compte supprimé ou désactivé) : lib/api.ts
  // renvoie ici ; on efface le cookie au lieu de rediriger vers l'accueil du profil (PS91-42).
  if (pathname === "/connexion" && request.nextUrl.searchParams.get("session") === "invalide") {
    const response = NextResponse.next();
    if (token) response.cookies.delete(SESSION_COOKIE);
    return response;
  }

  if (pathname === "/connexion" || pathname === "/inscription") {
    return session
      ? NextResponse.redirect(new URL(HOME_BY_ROLE[session.role], request.url))
      : NextResponse.next();
  }

  if (!required) return NextResponse.next();

  if (!session) {
    const url = new URL("/connexion", request.url);
    url.searchParams.set("suite", `${pathname}${search}`);
    return NextResponse.redirect(url);
  }
  if (session.role !== required) {
    return NextResponse.redirect(new URL(HOME_BY_ROLE[session.role], request.url));
  }
  return NextResponse.next();
}

export const config = {
  matcher: [
    "/connexion",
    "/inscription",
    "/commerce/:path*",
    "/association/:path*",
    "/coordination/:path*",
  ],
};
