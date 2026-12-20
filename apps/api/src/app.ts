import cors from "cors";
import express, { type ErrorRequestHandler } from "express";
import helmet from "helmet";
import { env } from "./lib/env.js";
import { healthRouter } from "./routes/health.js";

export function createApp() {
  const app = express();

  app.disable("x-powered-by");
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGIN, credentials: true }));
  app.use(express.json({ limit: "100kb" }));

  app.use("/api/v1/health", healthRouter);

  app.use((_req, res) => {
    res.status(404).json({ error: "NOT_FOUND", message: "Ressource introuvable" });
  });

  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    void _next;
    console.error(err);
    res.status(500).json({ error: "INTERNAL_ERROR", message: "Erreur interne" });
  };
  app.use(onError);

  return app;
}
