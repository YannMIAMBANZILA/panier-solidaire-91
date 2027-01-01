import bcrypt from "bcryptjs";
import { Router, type CookieOptions } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import type { Role } from "../generated/prisma/client.js";
import { env } from "../lib/env.js";
import { HttpError } from "../lib/http-error.js";
import { prisma } from "../lib/prisma.js";
import { SESSION_COOKIE, signSession } from "../lib/token.js";
import { requireAuth } from "../middlewares/auth.js";
import {
  forgotPasswordSchema,
  resetPasswordSchema,
  resetTokenSchema,
} from "../schemas/password-reset.js";
import { registrationSchema } from "../schemas/registration.js";
import {
  checkResetToken,
  requestPasswordReset,
  resetPassword,
} from "../services/password-reset.js";
import { registerOrganization } from "../services/registration.js";

/** Accueil de chaque profil côté front (E-COM-01, E-ASSO-01, E-COORD-01). */
export const HOME_BY_ROLE: Record<Role, string> = {
  COMMERCE: "/commerce",
  ASSOCIATION: "/association",
  COORDINATION: "/coordination",
};

const loginSchema = z.object({
  // Normaliser AVANT de valider : z.email() rejette les espaces copiés-collés.
  email: z.string().trim().toLowerCase().max(255).pipe(z.email()),
  password: z.string().min(1).max(200),
});

// Hash factice comparé quand le compte n'existe pas : même temps de réponse,
// donc pas d'indice sur l'existence d'un e-mail.
const DUMMY_HASH = bcrypt.hashSync("mot-de-passe-factice", 12);

const INVALID = new HttpError(401, "INVALID_CREDENTIALS", "E-mail ou mot de passe incorrect.");

function cookieOptions(): CookieOptions {
  return {
    httpOnly: true,
    secure: env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: env.SESSION_HOURS * 60 * 60 * 1000,
  };
}

export function createAuthRouter({
  loginLimit = 5,
  registerLimit = 5,
  resetLimit = 5,
}: { loginLimit?: number; registerLimit?: number; resetLimit?: number } = {}) {
  const router = Router();

  // 5 demandes d'inscription par heure et par adresse IP : freine les inscriptions en masse.
  const registerLimiter = rateLimit({
    windowMs: 60 * 60 * 1000,
    limit: registerLimit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: "TOO_MANY_ATTEMPTS",
      message: "Trop de demandes d'inscription. Réessayez dans une heure.",
    },
  });

  /** POST /api/v1/auth/register : demande d'inscription, compte en attente (US-AUTH-02). */
  router.post("/register", registerLimiter, async (req, res) => {
    const parsed = registrationSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Certains champs sont à corriger",
        fields: z.flattenError(parsed.error).fieldErrors,
      });
      return;
    }
    const user = await registerOrganization(parsed.data);
    res.status(201).json({ user });
  });

  const loginLimiter = rateLimit({
    windowMs: 60 * 1000,
    limit: loginLimit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: "TOO_MANY_ATTEMPTS",
      message: "Trop de tentatives. Réessayez dans une minute.",
    },
  });

  /** POST /api/v1/auth/login : US-AUTH-01. */
  router.post("/login", loginLimiter, async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) throw INVALID;
    const { email, password } = parsed.data;

    const user = await prisma.user.findUnique({
      where: { email },
      include: { organization: { select: { id: true, name: true } } },
    });
    const ok = await bcrypt.compare(password, user?.passwordHash ?? DUMMY_HASH);
    if (!user || !ok) throw INVALID;

    // Le statut n'est révélé qu'au titulaire du bon mot de passe.
    if (user.status === "PENDING") {
      throw new HttpError(
        403,
        "ACCOUNT_PENDING",
        "Votre inscription est en cours de validation par la coordination.",
      );
    }
    if (user.status === "REJECTED") {
      throw new HttpError(
        403,
        "ACCOUNT_REJECTED",
        "Votre demande d'inscription n'a pas été acceptée. Le motif vous a été envoyé par e-mail.",
      );
    }
    if (user.status === "SUSPENDED") {
      throw new HttpError(
        403,
        "ACCOUNT_SUSPENDED",
        "Votre compte est suspendu. Contactez la coordination du Panier Solidaire 91.",
      );
    }

    await prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const token = await signSession({ sub: user.id, role: user.role, firstName: user.firstName });
    res.cookie(SESSION_COOKIE, token, cookieOptions());
    res.json({
      user: {
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        role: user.role,
        organization: user.organization,
      },
      home: HOME_BY_ROLE[user.role],
    });
  });

  /** POST /api/v1/auth/logout : efface le cookie de session. */
  router.post("/logout", (_req, res) => {
    const { maxAge: _maxAge, ...opts } = cookieOptions();
    void _maxAge;
    res.clearCookie(SESSION_COOKIE, opts);
    res.status(204).end();
  });

  // 5 demandes de lien par quart d'heure et par IP : freine l'envoi massif d'e-mails.
  const resetLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: resetLimit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: "TOO_MANY_ATTEMPTS",
      message: "Trop de demandes. Réessayez dans un quart d'heure.",
    },
  });

  /**
   * POST /api/v1/auth/password/forgot : envoie un lien de réinitialisation (US-AUTH-04).
   * Réponse 202 identique que le compte existe ou non.
   */
  router.post("/password/forgot", resetLimiter, async (req, res) => {
    const parsed = forgotPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Certains champs sont à corriger",
        fields: z.flattenError(parsed.error).fieldErrors,
      });
      return;
    }
    // sendMail ne lève pas d'erreur en cas de panne SMTP : la réponse reste la même.
    await requestPasswordReset(parsed.data.email);
    res.status(202).json({
      message: "Si un compte existe, un e-mail vient d'être envoyé.",
    });
  });

  /** GET /api/v1/auth/password/reset/:token : le lien est-il encore valable ? */
  router.get("/password/reset/:token", resetLimiter, async (req, res) => {
    const token = resetTokenSchema.safeParse(req.params.token);
    if (!token.success) {
      throw new HttpError(
        400,
        "INVALID_RESET_LINK",
        "Ce lien n'est plus valable : il a déjà servi ou a expiré. Faites une nouvelle demande.",
      );
    }
    await checkResetToken(token.data);
    res.status(204).end();
  });

  /** POST /api/v1/auth/password/reset : enregistre le nouveau mot de passe. */
  router.post("/password/reset", resetLimiter, async (req, res) => {
    const parsed = resetPasswordSchema.safeParse(req.body);
    if (!parsed.success) {
      const fields = z.flattenError(parsed.error).fieldErrors;
      if (fields.token) {
        throw new HttpError(
          400,
          "INVALID_RESET_LINK",
          "Ce lien n'est plus valable : il a déjà servi ou a expiré. Faites une nouvelle demande.",
        );
      }
      res.status(400).json({
        error: "VALIDATION_ERROR",
        message: "Certains champs sont à corriger",
        fields,
      });
      return;
    }
    await resetPassword(parsed.data.token, parsed.data.password);
    res.status(204).end();
  });

  /** GET /api/v1/auth/me : utilisateur connecté. */
  router.get("/me", requireAuth, async (req, res) => {
    const user = req.user!;
    const organization = user.organizationId
      ? await prisma.organization.findUnique({
          where: { id: user.organizationId },
          select: { id: true, name: true, type: true },
        })
      : null;
    res.json({ user: { ...user, organization }, home: HOME_BY_ROLE[user.role] });
  });

  return router;
}
