import { Router } from "express";

export const healthRouter = Router();

/** GET /api/v1/health : sonde de vie utilisée par Docker et la CI. */
healthRouter.get("/", (_req, res) => {
  res.json({ status: "ok", service: "panier-solidaire-91-api", time: new Date().toISOString() });
});
