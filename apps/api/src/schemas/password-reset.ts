import { z } from "zod";

/** Demande de lien : même normalisation de l'e-mail qu'à la connexion. */
export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().max(255).pipe(z.email("Adresse e-mail invalide")),
});

/** Jeton base64url de 32 octets (43 caractères) : on refuse tout autre format sans lire la base. */
export const resetTokenSchema = z.string().regex(/^[A-Za-z0-9_-]{43}$/);

/** Nouveau mot de passe : même règle qu'à l'inscription (12 caractères minimum). */
export const resetPasswordSchema = z.object({
  token: resetTokenSchema,
  password: z.string().min(12, "Le mot de passe compte au moins 12 caractères").max(200),
});
