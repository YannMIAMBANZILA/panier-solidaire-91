import { z } from "zod";

/** Saisie de la collecte sur place (US-ASSO-03) : code à 6 chiffres, poids et valeur constatés. */
export const collectSchema = z.object({
  code: z
    .string()
    .transform((v) => v.replace(/\s/g, ""))
    .pipe(z.string().regex(/^\d{6}$/, "Le code compte 6 chiffres")),
  weightKg: z.number().positive("Indiquez un poids supérieur à 0").max(9999.99).optional(),
  marketValueEur: z
    .number()
    .min(0, "La valeur ne peut pas être négative")
    .max(99999999.99)
    .optional(),
});

export type CollectInput = z.infer<typeof collectSchema>;
