import type { NextFunction, Request, Response } from "express";
import type { Role } from "../generated/prisma/client.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { SESSION_COOKIE, verifySession } from "../lib/token.js";

export type AuthUser = {
  id: string;
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  organizationId: string | null;
};

declare module "express-serve-static-core" {
  interface Request {
    user?: AuthUser;
  }
}

/**
 * Vérifie le jeton du cookie de session puis relit l'utilisateur en base :
 * un compte suspendu après sa connexion perd l'accès immédiatement.
 */
export async function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const token: unknown = req.cookies?.[SESSION_COOKIE];
  const session = typeof token === "string" ? await verifySession(token) : null;
  if (!session) {
    return next(new HttpError(401, "UNAUTHENTICATED", "Connexion requise"));
  }
  const user = await prisma.user.findUnique({
    where: { id: session.sub },
    select: {
      id: true,
      role: true,
      firstName: true,
      lastName: true,
      email: true,
      organizationId: true,
      status: true,
    },
  });
  if (!user || user.status !== "ACTIVE") {
    return next(new HttpError(401, "UNAUTHENTICATED", "Connexion requise"));
  }
  const { status: _status, ...authUser } = user;
  void _status;
  req.user = authUser;
  next();
}

/** À placer après requireAuth : 403 si le rôle n'est pas autorisé. */
export function requireRole(...roles: Role[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return next(new HttpError(403, "FORBIDDEN", "Accès réservé à un autre profil"));
    }
    next();
  };
}
