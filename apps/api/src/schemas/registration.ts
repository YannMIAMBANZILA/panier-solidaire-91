import { z } from "zod";
import { isValidRna, isValidSiret, normalizeIdentifier } from "../lib/identifiers.js";

/**
 * Demande d'inscription d'un commerce ou d'une association (US-AUTH-02, écran E-AUTH-03).
 * Mot de passe : 12 caractères minimum, recommandation CNIL pour un mot de passe seul.
 */
const text = (max: number, message: string) => z.string().trim().min(1, message).max(max);

const common = {
  organizationName: text(150, "Indiquez le nom de la structure"),
  address: text(255, "Indiquez l'adresse"),
  postalCode: z
    .string()
    .trim()
    .regex(/^91\d{3}$/, "Le Panier Solidaire 91 couvre l'Essonne : code postal en 91"),
  city: text(100, "Indiquez la commune"),
  phone: z
    .string()
    .trim()
    .max(20)
    .regex(/^[\d\s+().-]*$/, "Numéro de téléphone invalide")
    .optional()
    .transform((v) => v || undefined),
  firstName: text(80, "Indiquez votre prénom"),
  lastName: text(80, "Indiquez votre nom"),
  email: z.string().trim().toLowerCase().max(255).pipe(z.email("Adresse e-mail invalide")),
  password: z.string().min(12, "Le mot de passe compte au moins 12 caractères").max(200),
  privacyConsent: z.literal(true, "Acceptez la politique de confidentialité pour continuer"),
};

export const registrationSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("COMMERCE"),
    ...common,
    siret: z
      .string()
      .refine(isValidSiret, "SIRET invalide : 14 chiffres, vérifiez la saisie")
      .transform(normalizeIdentifier),
  }),
  z.object({
    kind: z.literal("ASSOCIATION"),
    ...common,
    rnaNumber: z
      .string()
      .refine(isValidRna, "Numéro RNA invalide : W suivi de 9 chiffres")
      .transform(normalizeIdentifier),
    hasColdVehicle: z.boolean().default(false),
  }),
]);

export type Registration = z.infer<typeof registrationSchema>;

export const reviewDecisionSchema = z.object({
  reason: z
    .string()
    .trim()
    .min(10, "Expliquez le motif du refus (10 caractères minimum)")
    .max(500, "500 caractères maximum"),
});
