import "dotenv/config";
import { z } from "zod";

const DEV_SECRET = "dev-secret-a-changer-absolument-en-production-32c";

const schema = z
  .object({
    NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
    API_PORT: z.coerce.number().int().positive().default(4000),
    CORS_ORIGIN: z.string().default("http://localhost:3000"),
    JWT_SECRET: z.string().min(32).default(DEV_SECRET),
    SESSION_HOURS: z.coerce.number().positive().default(8),
  })
  .refine((e) => e.NODE_ENV !== "production" || e.JWT_SECRET !== DEV_SECRET, {
    message: "JWT_SECRET doit être défini en production",
    path: ["JWT_SECRET"],
  });

export const env = schema.parse(process.env);
