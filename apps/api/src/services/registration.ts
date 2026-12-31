import bcrypt from "bcryptjs";
import { Prisma } from "../generated/prisma/client.js";
import { HttpError } from "../lib/http-error.js";
import { sendMail } from "../lib/mailer.js";
import { prisma } from "../lib/prisma.js";
import type { Registration } from "../schemas/registration.js";

const BCRYPT_ROUNDS = 12;

const DUPLICATE = {
  email:
    "Un compte existe déjà avec cette adresse e-mail. Connectez-vous ou contactez la coordination.",
  siret: "Ce SIRET est déjà inscrit. Contactez la coordination si vous pensez à une erreur.",
  rna: "Ce numéro RNA est déjà inscrit. Contactez la coordination si vous pensez à une erreur.",
};

/**
 * Crée la structure et son compte responsable, en attente de validation (US-AUTH-02).
 * Le compte ne peut pas se connecter tant que la coordination ne l'a pas validé (US-COORD-01).
 */
export async function registerOrganization(r: Registration) {
  const passwordHash = await bcrypt.hash(r.password, BCRYPT_ROUNDS);
  try {
    return await prisma.$transaction(async (tx) => {
      if (await tx.user.findUnique({ where: { email: r.email }, select: { id: true } })) {
        throw new HttpError(409, "EMAIL_TAKEN", DUPLICATE.email);
      }
      const legalId = r.kind === "COMMERCE" ? { siret: r.siret } : { rnaNumber: r.rnaNumber };
      if (await tx.organization.findFirst({ where: legalId, select: { id: true } })) {
        throw new HttpError(
          409,
          "ORGANIZATION_TAKEN",
          r.kind === "COMMERCE" ? DUPLICATE.siret : DUPLICATE.rna,
        );
      }
      const organization = await tx.organization.create({
        data: {
          name: r.organizationName,
          type: r.kind === "COMMERCE" ? "DONOR_COMMERCE" : "BENEFICIARY_ASSO",
          ...legalId,
          address: r.address,
          postalCode: r.postalCode,
          city: r.city,
          phone: r.phone,
          hasColdVehicle: r.kind === "ASSOCIATION" ? r.hasColdVehicle : false,
        },
        select: { id: true },
      });
      return tx.user.create({
        data: {
          email: r.email,
          passwordHash,
          firstName: r.firstName,
          lastName: r.lastName,
          role: r.kind,
          status: "PENDING",
          privacyConsentAt: new Date(),
          organizationId: organization.id,
        },
        select: { id: true, email: true, status: true },
      });
    });
  } catch (err) {
    // Deux demandes simultanées : l'index unique tranche, on renvoie le même message.
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      throw new HttpError(409, "ALREADY_REGISTERED", DUPLICATE.email);
    }
    throw err;
  }
}

/* ------------------------------------------------------------------ */
/* Instruction par la coordination (US-COORD-01)                        */
/* ------------------------------------------------------------------ */

const pendingSelect = {
  id: true,
  email: true,
  firstName: true,
  lastName: true,
  role: true,
  createdAt: true,
  organization: {
    select: {
      id: true,
      name: true,
      type: true,
      siret: true,
      rnaNumber: true,
      address: true,
      postalCode: true,
      city: true,
      phone: true,
      hasColdVehicle: true,
    },
  },
} satisfies Prisma.UserSelect;

export function listPendingRegistrations() {
  return prisma.user.findMany({
    where: { status: "PENDING", role: { in: ["COMMERCE", "ASSOCIATION"] } },
    select: pendingSelect,
    orderBy: { createdAt: "asc" },
  });
}

export const countPendingRegistrations = () =>
  prisma.user.count({ where: { status: "PENDING", role: { in: ["COMMERCE", "ASSOCIATION"] } } });

type Decision = { status: "ACTIVE" } | { status: "REJECTED"; reason: string };

/**
 * Valide ou refuse une demande en attente. Mise à jour conditionnelle (WHERE status = PENDING) :
 * deux coordinatrices qui traitent la même demande ne peuvent pas se contredire (409).
 */
export async function reviewRegistration(userId: string, reviewerId: string, decision: Decision) {
  const { count } = await prisma.user.updateMany({
    where: { id: userId, status: "PENDING", role: { in: ["COMMERCE", "ASSOCIATION"] } },
    data: {
      status: decision.status,
      reviewedAt: new Date(),
      reviewedById: reviewerId,
      reviewNote: decision.status === "REJECTED" ? decision.reason : null,
    },
  });
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: {
      email: true,
      firstName: true,
      status: true,
      organization: { select: { name: true } },
    },
  });
  if (!user) throw new HttpError(404, "NOT_FOUND", "Demande introuvable");
  if (count === 0) {
    throw new HttpError(409, "ALREADY_REVIEWED", "Cette demande a déjà été traitée.");
  }

  const structure = user.organization?.name ?? "votre structure";
  await sendMail(
    decision.status === "ACTIVE"
      ? {
          to: user.email,
          subject: "Votre inscription au Panier Solidaire 91 est validée",
          text: `Bonjour ${user.firstName},\n\nL'inscription de ${structure} est validée. Vous pouvez vous connecter dès maintenant.`,
        }
      : {
          to: user.email,
          subject: "Votre demande d'inscription au Panier Solidaire 91",
          text: `Bonjour ${user.firstName},\n\nLa demande d'inscription de ${structure} n'a pas pu être acceptée.\nMotif : ${decision.reason}\n\nVous pouvez répondre à ce message pour compléter votre dossier.`,
        },
  );
  return { id: userId, status: user.status };
}
