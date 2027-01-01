import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { HttpError } from "../lib/http-error.js";
import { requireAuth, requireRole } from "../middlewares/auth.js";
import { collectSchema } from "../schemas/collect.js";
import { getOffer, listAvailableOffers } from "../services/association-offers.js";
import { associationOf } from "../services/association-queries.js";
import {
  claimLot,
  confirmCollection,
  getReservation,
  listReservations,
} from "../services/reservation.js";

/**
 * Parcours association (sprint 2). Les routes ne font que le HTTP : rôle, lecture et
 * validation des paramètres ; les règles métier sont dans services/.
 * - US-ASSO-01 : lots disponibles, filtrés selon la chaîne du froid ;
 * - US-ASSO-02 : réservation univoque et bons de collecte ;
 * - US-ASSO-03 : confirmation de la collecte sur place.
 */

/** Identifiant de lot ou de bon : un identifiant mal formé est traité comme inconnu (404). */
function idOf(raw: unknown, message: string) {
  const id = z.uuid().safeParse(raw);
  if (!id.success) throw new HttpError(404, "NOT_FOUND", message);
  return id.data;
}

/** Monté sur /api/v1/lots après lotsRouter : rôle vérifié route par route. */
export const associationLotsRouter = Router();
const asAssociation = [requireAuth, requireRole("ASSOCIATION")];

/** GET /api/v1/lots/available : lots réservables, les plus urgents d'abord. */
associationLotsRouter.get("/available", ...asAssociation, async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  res.json(await listAvailableOffers(asso));
});

/** GET /api/v1/lots/:id/offer : détail d'un lot réservable ou réservé par l'association. */
associationLotsRouter.get("/:id/offer", ...asAssociation, async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  res.json(await getOffer(asso, idOf(req.params.id, "Lot introuvable")));
});

/** POST /api/v1/lots/:id/claim : réserver un lot (409 si une autre structure a été plus rapide). */
associationLotsRouter.post("/:id/claim", ...asAssociation, async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const reservation = await claimLot(asso, idOf(req.params.id, "Lot introuvable"));
  res.status(201).json({ reservation });
});

/** 10 codes faux par quart d'heure et par bénévole : 6 chiffres ne se devinent pas en 10 essais. */
const collectLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  keyGenerator: (req) => req.user!.id,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    error: "TOO_MANY_ATTEMPTS",
    message: "Trop de codes erronés. Réessayez dans un quart d'heure ou contactez la coordination.",
  },
});

/** POST /api/v1/lots/:id/collect : confirmer la collecte avec le code affiché chez le commerce. */
associationLotsRouter.post("/:id/collect", ...asAssociation, collectLimiter, async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const lotId = idOf(req.params.id, "Réservation introuvable");
  const parsed = collectSchema.safeParse(req.body);
  if (!parsed.success) {
    res.status(400).json({
      error: "VALIDATION_ERROR",
      message: "Certains champs sont à corriger",
      fields: z.flattenError(parsed.error).fieldErrors,
    });
    return;
  }
  res.json({ reservation: await confirmCollection(asso, lotId, parsed.data) });
});

export const reservationsRouter = Router();
reservationsRouter.use(requireAuth, requireRole("ASSOCIATION"));

/** GET /api/v1/reservations : bons de collecte de l'association. */
reservationsRouter.get("/", async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  res.json({ reservations: await listReservations(asso) });
});

/** GET /api/v1/reservations/:id : un bon de collecte, seulement le sien. */
reservationsRouter.get("/:id", async (req, res) => {
  const asso = await associationOf(req.user!.organizationId);
  const id = idOf(req.params.id, "Réservation introuvable");
  res.json({ reservation: await getReservation(asso, id) });
});
