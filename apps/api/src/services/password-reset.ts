import bcrypt from "bcryptjs";
import { createHash, randomBytes } from "node:crypto";
import { env } from "../lib/env.js";
import { HttpError } from "../lib/http-error.js";
import { passwordResetMail } from "../lib/mail-templates.js";
import { sendMail } from "../lib/mailer.js";
import { prisma } from "../lib/prisma.js";

/**
 * Mot de passe oublié (US-AUTH-04, écran E-AUTH-02).
 * - Le jeton (32 octets aléatoires) n'existe en clair que dans l'e-mail ; la base ne garde que
 *   son hachage SHA-256 : une fuite de la table ne permet pas de réinitialiser un compte.
 * - Usage unique, valable 30 minutes ; une nouvelle demande annule les liens précédents.
 * - La réponse est la même que le compte existe ou non (pas d'énumération des adresses).
 */

export const RESET_MINUTES = 30;
const BCRYPT_ROUNDS = 12;

const hashToken = (token: string) => createHash("sha256").update(token).digest("hex");

/** Crée le lien et envoie l'e-mail si un compte actif correspond ; sinon ne fait rien. */
export async function requestPasswordReset(email: string, now = new Date()) {
  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, firstName: true, email: true, status: true },
  });
  // Seuls les comptes actifs : un compte en attente ou refusé n'a pas encore d'accès.
  if (!user || user.status !== "ACTIVE") return;

  const token = randomBytes(32).toString("base64url");
  await prisma.$transaction([
    prisma.passwordResetToken.deleteMany({ where: { userId: user.id, usedAt: null } }),
    prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        tokenHash: hashToken(token),
        expiresAt: new Date(now.getTime() + RESET_MINUTES * 60 * 1000),
      },
    }),
  ]);

  const link = `${env.APP_URL}/mot-de-passe/nouveau?jeton=${token}`;
  // Envoi sans attendre le serveur SMTP : le temps de réponse ne trahit pas l'existence du
  // compte. sendMail ne rejette jamais (erreurs journalisées).
  void sendMail({
    to: user.email,
    ...passwordResetMail({ firstName: user.firstName, link, minutes: RESET_MINUTES }),
  });
}

const INVALID_LINK = new HttpError(
  400,
  "INVALID_RESET_LINK",
  "Ce lien n'est plus valable : il a déjà servi ou a expiré. Faites une nouvelle demande.",
);

/** Vérifie le jeton sans le consommer (affichage de la page « nouveau mot de passe »). */
export async function checkResetToken(token: string, now = new Date()) {
  const row = await prisma.passwordResetToken.findUnique({
    where: { tokenHash: hashToken(token) },
    select: { expiresAt: true, usedAt: true, user: { select: { status: true } } },
  });
  if (!row || row.usedAt || row.expiresAt <= now || row.user.status !== "ACTIVE") {
    throw INVALID_LINK;
  }
}

/** Change le mot de passe et consomme le jeton, en une transaction. */
export async function resetPassword(token: string, password: string, now = new Date()) {
  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
  await prisma.$transaction(async (tx) => {
    // Consommation conditionnelle : deux envois simultanés du même lien ne passent qu'une fois.
    const row = await tx.passwordResetToken.findUnique({
      where: { tokenHash: hashToken(token) },
      select: { id: true, userId: true, user: { select: { status: true } } },
    });
    if (!row || row.user.status !== "ACTIVE") throw INVALID_LINK;
    const { count } = await tx.passwordResetToken.updateMany({
      where: { id: row.id, usedAt: null, expiresAt: { gt: now } },
      data: { usedAt: now },
    });
    if (count === 0) throw INVALID_LINK;
    await tx.user.update({ where: { id: row.userId }, data: { passwordHash } });
    // Les autres liens encore ouverts pour ce compte deviennent inutiles.
    await tx.passwordResetToken.deleteMany({ where: { userId: row.userId, usedAt: null } });
  });
}
