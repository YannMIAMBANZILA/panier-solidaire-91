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
    /** API publique Recherche d'entreprises (annuaire-entreprises.data.gouv.fr), sans clé. */
    COMPANY_API_URL: z.url().default("https://recherche-entreprises.api.gouv.fr"),
    /** Adresse publique du site, pour les liens envoyés par e-mail. */
    APP_URL: z.url().default("http://localhost:3000"),
    /** SMTP : sans SMTP_HOST, les e-mails sont seulement journalisés (développement). */
    SMTP_HOST: z.string().optional(),
    SMTP_PORT: z.coerce.number().int().positive().default(1025),
    SMTP_SECURE: z
      .enum(["true", "false"])
      .default("false")
      .transform((v) => v === "true"),
    SMTP_USER: z.string().optional(),
    SMTP_PASS: z.string().optional(),
    MAIL_FROM: z
      .string()
      .default("Le Panier Solidaire 91 <ne-pas-repondre@panier-solidaire-91.fr>"),
  })
  .refine((e) => e.NODE_ENV !== "production" || e.JWT_SECRET !== DEV_SECRET, {
    message: "JWT_SECRET doit être défini en production",
    path: ["JWT_SECRET"],
  });

export const env = schema.parse(process.env);
