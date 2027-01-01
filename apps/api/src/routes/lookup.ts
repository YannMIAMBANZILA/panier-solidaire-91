import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { HttpError } from "../lib/http-error.js";
import { isValidRna, isValidSiret, normalizeIdentifier } from "../lib/identifiers.js";
import { lookupByRna, lookupBySiret } from "../services/company-lookup.js";

const querySchema = z.union([
  z.object({
    siret: z.string().refine(isValidSiret).transform(normalizeIdentifier),
  }),
  z.object({
    rna: z.string().refine(isValidRna).transform(normalizeIdentifier),
  }),
]);

/**
 * GET /api/v1/lookup/company?siret=… ou ?rna=… : pré-remplit l'inscription (E-AUTH-03).
 * Public (le demandeur n'a pas encore de compte), donc limité en débit.
 * Numéro inconnu de l'annuaire : 200 avec `company: null` (ce n'est pas une erreur, la
 * saisie manuelle prend le relais).
 */
export function createLookupRouter({ limit = 20 }: { limit?: number } = {}) {
  const router = Router();
  const limiter = rateLimit({
    windowMs: 60 * 1000,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: {
      error: "TOO_MANY_ATTEMPTS",
      message: "Trop de recherches. Réessayez dans une minute.",
    },
  });

  router.get("/company", limiter, async (req, res) => {
    const parsed = querySchema.safeParse(req.query);
    if (!parsed.success) {
      throw new HttpError(
        400,
        "VALIDATION_ERROR",
        "Numéro invalide : SIRET à 14 chiffres, ou RNA (W suivi de 9 chiffres).",
      );
    }
    const company =
      "siret" in parsed.data
        ? await lookupBySiret(parsed.data.siret)
        : await lookupByRna(parsed.data.rna);
    res.json({ company });
  });

  return router;
}
