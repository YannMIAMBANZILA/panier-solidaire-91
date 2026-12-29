import { NextResponse, type NextRequest } from "next/server";
import { readSessionToken, SESSION_COOKIE } from "@/lib/jwt";
import { HOME_BY_ROLE, roleForPath } from "@/lib/roles";

/**
 * Contrôle d'accès aux pages (US-AUTH-03) :
 * - page d'un profil sans session → /connexion?suite=… ;
 * - page d'un autre profil → accueil du profil connecté ;
 * - /connexion déjà connecté → accueil du profil.
 * L'API refait toujours ses propres contrôles : ceci ne protège que la navigation.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await readSessionToken(request.cookies.get(SESSION_COOKIE)?.value);
  const required = roleForPath(pathname);

  if (pathname === "/connexion") {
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
  matcher: ["/connexion", "/commerce/:path*", "/association/:path*", "/coordination/:path*"],
};
