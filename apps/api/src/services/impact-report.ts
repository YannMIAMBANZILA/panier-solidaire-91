import { periodBounds } from "../lib/certificates.js";
import { prisma } from "../lib/prisma.js";
import type { DateRange } from "../schemas/date-range.js";

/**
 * Bilan d'impact de la coordination (engagement RSE « bilan annuel ») : lots réellement collectés
 * sur la période, au poids constaté au retrait (à défaut, le poids déclaré).
 *
 * Équivalence repas : 500 g de denrées = 1 repas, convention des Banques Alimentaires
 * (leurs rapports annuels convertissent ainsi les tonnes distribuées en repas).
 */
export const GRAMS_PER_MEAL = 500;

type Total = { lots: number; weightKg: number; valueEur: number };
const empty = (): Total => ({ lots: 0, weightKg: 0, valueEur: 0 });
const round2 = (v: number) => Math.round(v * 100) / 100;
const meals = (kg: number) => Math.floor((kg * 1000) / GRAMS_PER_MEAL);

const monthOf = (d: Date) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" })
    .format(d)
    .slice(0, 7);

/** Mois de la période, du premier au dernier (AAAA-MM), pour un graphique sans trou. */
function monthsBetween(from: string, to: string): string[] {
  const out: string[] = [];
  let [y, m] = from.slice(0, 7).split("-").map(Number);
  const end = to.slice(0, 7);
  for (;;) {
    const key = `${y}-${String(m).padStart(2, "0")}`;
    out.push(key);
    if (key >= end) return out;
    m += 1;
    if (m > 12) {
      m = 1;
      y += 1;
    }
  }
}

function ranking(map: Map<string, Total & { name: string }>, limit = 5) {
  return [...map.values()]
    .sort((a, b) => b.weightKg - a.weightKg || a.name.localeCompare(b.name, "fr"))
    .slice(0, limit)
    .map((t) => ({ ...t, weightKg: round2(t.weightKg), valueEur: round2(t.valueEur) }));
}

export async function impactReport(range: DateRange) {
  const { start, end } = periodBounds(range.from, range.to);
  const rows = await prisma.collectionVoucher.findMany({
    where: {
      collectedAt: { gte: start, lt: end },
      lot: { status: { in: ["COLLECTED", "CERTIFIED"] } },
    },
    select: {
      collectedAt: true,
      collectedWeightKg: true,
      collectedValueEur: true,
      association: { select: { id: true, name: true } },
      lot: {
        select: {
          category: true,
          weightKg: true,
          marketValueEur: true,
          donor: { select: { id: true, name: true } },
        },
      },
    },
  });

  const totals = empty();
  const byMonth = new Map(monthsBetween(range.from, range.to).map((k) => [k, empty()]));
  const byCategory = new Map<string, Total>();
  const donors = new Map<string, Total & { name: string }>();
  const associations = new Map<string, Total & { name: string }>();

  for (const r of rows) {
    const kg = Number(r.collectedWeightKg ?? r.lot.weightKg);
    const eur = Number(r.collectedValueEur ?? r.lot.marketValueEur);
    const add = (t: Total) => {
      t.lots += 1;
      t.weightKg += kg;
      t.valueEur += eur;
    };
    add(totals);
    const month = byMonth.get(monthOf(r.collectedAt!));
    if (month) add(month);
    if (!byCategory.has(r.lot.category)) byCategory.set(r.lot.category, empty());
    add(byCategory.get(r.lot.category)!);
    const d = r.lot.donor;
    if (!donors.has(d.id)) donors.set(d.id, { name: d.name, ...empty() });
    add(donors.get(d.id)!);
    const a = r.association;
    if (!associations.has(a.id)) associations.set(a.id, { name: a.name, ...empty() });
    add(associations.get(a.id)!);
  }

  return {
    from: range.from,
    to: range.to,
    gramsPerMeal: GRAMS_PER_MEAL,
    totals: {
      lots: totals.lots,
      weightKg: round2(totals.weightKg),
      valueEur: round2(totals.valueEur),
      meals: meals(totals.weightKg),
      donors: donors.size,
      associations: associations.size,
    },
    byMonth: [...byMonth].map(([month, t]) => ({
      month,
      lots: t.lots,
      weightKg: round2(t.weightKg),
      meals: meals(t.weightKg),
    })),
    byCategory: [...byCategory].map(([category, t]) => ({
      category,
      lots: t.lots,
      weightKg: round2(t.weightKg),
    })),
    topDonors: ranking(donors),
    topAssociations: ranking(associations),
  };
}
