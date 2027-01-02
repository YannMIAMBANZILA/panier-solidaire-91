import type { Metadata } from "next";
import { FIELD, KpiCard, ScreenTitle, TABLE } from "@/components/coordination/screen-title";
import { Button } from "@/components/ui/button";
import { apiGet } from "@/lib/api";
import { CATEGORY_LABEL, euro, type FoodCategory } from "@/lib/lots";

export const metadata: Metadata = { title: "Bilan d'impact" };

type Row = { name: string; lots: number; weightKg: number; valueEur: number };
type Impact = {
  from: string;
  to: string;
  gramsPerMeal: number;
  totals: {
    lots: number;
    weightKg: number;
    valueEur: number;
    meals: number;
    donors: number;
    associations: number;
  };
  byMonth: { month: string; lots: number; weightKg: number; meals: number }[];
  byCategory: { category: FoodCategory; lots: number; weightKg: number }[];
  topDonors: Row[];
  topAssociations: Row[];
};

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const today = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Paris" }).format(new Date());
const num = (v: number, digits = 0) =>
  v.toLocaleString("fr-FR", { maximumFractionDigits: digits }).replace(/\u202f/g, " ");
const kg = (v: number) => `${num(v, 1)} kg`;
const monthLabel = (m: string) =>
  new Intl.DateTimeFormat("fr-FR", { month: "short", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${m}-15T12:00:00Z`),
  );
const dayLabel = (d: string) =>
  new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "UTC" }).format(
    new Date(`${d}T12:00:00Z`),
  );

/**
 * Bilan d'impact (engagement RSE « bilan annuel ») : kilos sauvés, équivalent repas, valeur,
 * évolution mensuelle, répartition et principaux commerces et associations.
 * Formulaire en GET : fonctionne sans JavaScript, période partageable par l'adresse.
 */
export default async function CoordinationImpactPage({
  searchParams,
}: PageProps<"/coordination/bilan">) {
  const sp = await searchParams;
  const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";
  const max = today();
  let from = one(sp.from);
  let to = one(sp.to);
  let error: string | null = null;
  if (from || to) {
    if (!ISO.test(from) || !ISO.test(to)) error = "Indiquez des dates valides.";
    else if (from > to) error = "La date de fin doit suivre la date de début.";
    else if (to > max) error = "La période ne peut pas dépasser aujourd'hui.";
    else if ((Date.parse(to) - Date.parse(from)) / 86_400_000 > 366)
      error = "Une période couvre au plus un an.";
  }
  const query = !error && from && to ? `?${new URLSearchParams({ from, to })}` : "";
  const data = await apiGet<Impact>(`/coordination/impact${query}`);
  from = data.from;
  to = data.to;
  const t = data.totals;
  const peak = Math.max(1, ...data.byMonth.map((m) => m.weightKg));

  return (
    <main id="contenu" className="flex flex-col gap-8 px-6 py-10 lg:px-12">
      <ScreenTitle title="Bilan d'impact" />

      <form method="get" aria-label="Choisir la période" className="flex flex-col gap-4">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-[1fr_1fr_auto] lg:items-end">
          {[
            { id: "from", label: "Du", value: from },
            { id: "to", label: "Au", value: to },
          ].map((f) => (
            <div key={f.id} className="flex min-w-0 flex-col gap-2">
              <label htmlFor={f.id} className="font-bold">
                {f.label}
              </label>
              <input
                id={f.id}
                name={f.id}
                type="date"
                defaultValue={f.value}
                max={max}
                required
                className={FIELD}
              />
            </div>
          ))}
          <Button type="submit" variant="secondary" className="self-start lg:self-end">
            Afficher le bilan
          </Button>
        </div>
        {error ? (
          <p role="alert" className="font-bold text-error">
            {error} Bilan des 12 derniers mois affiché.
          </p>
        ) : null}
      </form>

      <section aria-labelledby="chiffres" className="flex flex-col gap-4">
        <h2 id="chiffres" className="text-title-22">
          Du {dayLabel(from)} au {dayLabel(to)}
        </h2>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          <KpiCard label="Denrées sauvées">{kg(t.weightKg)}</KpiCard>
          <KpiCard label="Équivalent repas">{num(t.meals)}</KpiCard>
          <KpiCard label="Valeur des dons">{euro(t.valueEur)}</KpiCard>
          <KpiCard label="Lots collectés">{num(t.lots)}</KpiCard>
          <KpiCard label="Commerces donateurs">{num(t.donors)}</KpiCard>
          <KpiCard label="Associations bénéficiaires">{num(t.associations)}</KpiCard>
        </div>
        <p className="text-muted">
          Lots réellement collectés, au poids constaté au retrait. Équivalence : 1 repas ={" "}
          {data.gramsPerMeal} g de denrées (convention des Banques Alimentaires).
        </p>
      </section>

      <section aria-labelledby="mois" className="flex flex-col gap-4">
        <h2 id="mois" className="text-title-22">
          Évolution mensuelle
        </h2>
        {/* Barres en HTML : chaque mois porte sa valeur en texte, lisible sans le graphique. */}
        <ul className="flex flex-col gap-2 rounded-card bg-white p-6">
          {data.byMonth.map((m) => (
            <li
              key={m.month}
              className="grid grid-cols-[5.5rem_1fr] items-center gap-3 sm:grid-cols-[6.5rem_1fr_11rem]"
            >
              <span className="font-bold capitalize">{monthLabel(m.month)}</span>
              <span aria-hidden="true" className="h-6 rounded-full bg-line">
                <span
                  className="block h-6 rounded-full bg-teal"
                  style={{ width: `${(m.weightKg / peak) * 100}%` }}
                />
              </span>
              <span className="col-start-2 text-muted sm:col-start-3">
                {kg(m.weightKg)} · {num(m.meals)} repas
              </span>
            </li>
          ))}
        </ul>
      </section>

      <div className="grid gap-8 xl:grid-cols-2">
        {[
          { id: "commerces", title: "Principaux commerces donateurs", rows: data.topDonors },
          { id: "associations", title: "Principales associations", rows: data.topAssociations },
        ].map((block) => (
          <section key={block.id} aria-labelledby={block.id} className="flex flex-col gap-4">
            <h2 id={block.id} className="text-title-22">
              {block.title}
            </h2>
            {block.rows.length === 0 ? (
              <p className="rounded-card bg-white p-6 text-muted">
                Aucune collecte sur la période.
              </p>
            ) : (
              <div className={TABLE.wrap}>
                <table className={TABLE.table}>
                  <caption className="sr-only">{block.title}, classés par kilos</caption>
                  <thead>
                    <tr>
                      <th scope="col" className={TABLE.th}>
                        Structure
                      </th>
                      <th scope="col" className={`${TABLE.th} text-right`}>
                        Lots
                      </th>
                      <th scope="col" className={`${TABLE.th} text-right`}>
                        Kilos
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((r) => (
                      <tr key={r.name}>
                        <th scope="row" className={`${TABLE.td} font-normal`}>
                          {r.name}
                        </th>
                        <td className={`${TABLE.td} text-right`}>{num(r.lots)}</td>
                        <td className={`${TABLE.td} text-right whitespace-nowrap`}>
                          {kg(r.weightKg)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        ))}
      </div>

      {data.byCategory.length > 0 ? (
        <section aria-labelledby="categories" className="flex flex-col gap-4">
          <h2 id="categories" className="text-title-22">
            Par catégorie
          </h2>
          <ul className="grid gap-4 sm:grid-cols-3">
            {data.byCategory.map((c) => (
              <li key={c.category} className="rounded-card bg-white px-6 py-5">
                <span className="block text-muted">{CATEGORY_LABEL[c.category]}</span>
                <span className="font-heading text-[24px] leading-8">{kg(c.weightKg)}</span>
                <span className="block text-muted">{num(c.lots)} lot(s)</span>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </main>
  );
}
