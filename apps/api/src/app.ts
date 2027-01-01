import cookieParser from "cookie-parser";
import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { env } from "./lib/env.js";
import { HttpError } from "./lib/http-error.js";
import { createAuthRouter } from "./routes/auth.js";
import { certificatesRouter } from "./routes/certificates.js";
import { coordinationRouter } from "./routes/coordination.js";
import { healthRouter } from "./routes/health.js";
import { associationLotsRouter, reservationsRouter } from "./routes/association.js";
import { lotsRouter } from "./routes/lots.js";
import { createLookupRouter } from "./routes/lookup.js";

export type AppOptions = {
  /** Essais de connexion autorisés par minute et par IP (5 par défaut). */
  loginLimit?: number;
  registerLimit?: number;
  /** Recherches SIRET / RNA par minute et par IP (20 par défaut). */
  lookupLimit?: number;
  /** Demandes « mot de passe oublié » par quart d'heure et par IP (5 par défaut). */
  resetLimit?: number;
};

export function createApp(options: AppOptions = {}) {
  const app = express();

  app.disable("x-powered-by");
  // Derrière un seul proxy (réécriture Next.js ou Caddy) : IP réelle pour le rate limiting.
  app.set("trust proxy", 1);
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "100kb" }));
  app.use(cookieParser());

  app.use("/api/v1/health", healthRouter);
  app.use(
    "/api/v1/auth",
    createAuthRouter({
      loginLimit: options.loginLimit,
      registerLimit: options.registerLimit,
      resetLimit: options.resetLimit,
    }),
  );
  app.use("/api/v1/lookup", createLookupRouter({ limit: options.lookupLimit }));
  app.use("/api/v1/lots", lotsRouter, associationLotsRouter);
  app.use("/api/v1/reservations", reservationsRouter);
  app.use("/api/v1/coordination", coordinationRouter);
  app.use("/api/v1/certificates", certificatesRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "NOT_FOUND", message: "Ressource introuvable" });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    void _next;
    if (err instanceof HttpError) {
      res.status(err.status).json({ error: err.code, message: err.message });
      return;
    }
    if (err?.type === "entity.parse.failed") {
      res.status(400).json({ error: "BAD_REQUEST", message: "Corps de requête invalide" });
      return;
    }
    console.error(err);
    res.status(500).json({ error: "INTERNAL_ERROR", message: "Erreur interne" });
  };
  app.use(onError);

  return app;
}
