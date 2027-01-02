import { z } from "zod";
import { todayInParis } from "../lib/dates.js";
import { HttpError } from "../lib/http-error.js";

/** Période d'un bilan (AAAA-MM-JJ), au plus un an et jamais dans le futur. */
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const rangeSchema = z
  .object({
    from: z.string().regex(ISO_DATE, "Date au format AAAA-MM-JJ"),
    to: z.string().regex(ISO_DATE, "Date au format AAAA-MM-JJ"),
  })
  .superRefine((p, ctx) => {
    if (p.from > p.to) {
      ctx.addIssue({ code: "custom", path: ["to"], message: "La fin doit suivre le début" });
    }
    if (p.to > todayInParis()) {
      ctx.addIssue({
        code: "custom",
        path: ["to"],
        message: "La période ne peut pas dépasser aujourd'hui",
      });
    }
    if ((Date.parse(p.to) - Date.parse(p.from)) / DAY_MS > 366) {
      ctx.addIssue({ code: "custom", path: ["from"], message: "Une période couvre au plus un an" });
    }
  });

export type DateRange = z.infer<typeof rangeSchema>;

/** Sans dates : les 12 derniers mois jusqu'à aujourd'hui (heure de Paris). */
export function parseDateRange(input: unknown, now = new Date()): DateRange {
  const raw = (input ?? {}) as Record<string, unknown>;
  const to = typeof raw.to === "string" && raw.to ? raw.to : todayInParis(now);
  const fallback = new Date(`${to}T12:00:00Z`);
  fallback.setUTCFullYear(fallback.getUTCFullYear() - 1);
  fallback.setUTCDate(fallback.getUTCDate() + 1);
  const from =
    typeof raw.from === "string" && raw.from ? raw.from : fallback.toISOString().slice(0, 10);
  const parsed = rangeSchema.safeParse({ from, to });
  if (!parsed.success) {
    const first = Object.values(z.flattenError(parsed.error).fieldErrors).flat()[0];
    throw new HttpError(400, "VALIDATION_ERROR", first ?? "Période invalide");
  }
  return parsed.data;
}
