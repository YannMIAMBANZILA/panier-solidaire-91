import { z } from "zod";
import { todayInParis } from "../lib/dates.js";
import { HttpError } from "../lib/http-error.js";

/** Commerce + période d'une attestation (US-COORD-02), contrôlés avant toute lecture en base. */

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

const periodSchema = z
  .object({
    donorId: z.uuid("Choisissez un commerce"),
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
    const span = (Date.parse(p.to) - Date.parse(p.from)) / DAY_MS;
    if (span > 366) {
      ctx.addIssue({ code: "custom", path: ["from"], message: "Une période couvre au plus un an" });
    }
  });

export type Period = z.infer<typeof periodSchema>;

export function parsePeriod(input: unknown): Period {
  const parsed = periodSchema.safeParse(input);
  if (!parsed.success) {
    const fields = z.flattenError(parsed.error).fieldErrors;
    const first = Object.values(fields).flat()[0] ?? "Période invalide";
    throw new HttpError(400, "VALIDATION_ERROR", first);
  }
  return parsed.data;
}

export const dateOnly = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
