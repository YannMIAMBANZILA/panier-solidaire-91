import { z } from "zod";
import { HttpError } from "../lib/http-error.js";

/** Filtres du suivi des lots (US-COORD-04) : statut, commerce, période de retrait. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const empty = (v: unknown) => (v === "" ? undefined : v);

export const lotFiltersSchema = z
  .object({
    status: z.preprocess(
      empty,
      z
        .enum(["AVAILABLE", "RESERVED", "COLLECTED", "CANCELLED", "EXPIRED", "CERTIFIED"])
        .optional(),
    ),
    donorId: z.preprocess(empty, z.uuid("Commerce inconnu").optional()),
    from: z.preprocess(empty, z.string().regex(ISO_DATE, "Date au format AAAA-MM-JJ").optional()),
    to: z.preprocess(empty, z.string().regex(ISO_DATE, "Date au format AAAA-MM-JJ").optional()),
  })
  .refine((f) => !f.from || !f.to || f.from <= f.to, {
    path: ["to"],
    message: "La fin doit suivre le début",
  });

export type LotFilters = z.infer<typeof lotFiltersSchema>;

export function parseLotFilters(input: unknown): LotFilters {
  const parsed = lotFiltersSchema.safeParse(input);
  if (!parsed.success) {
    const first = Object.values(z.flattenError(parsed.error).fieldErrors).flat()[0];
    throw new HttpError(400, "VALIDATION_ERROR", first ?? "Filtres invalides");
  }
  return parsed.data;
}
